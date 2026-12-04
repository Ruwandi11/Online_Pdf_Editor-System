
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PDFDocument, degrees } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  Merge,
  Scissors,
  RotateCw,
  FileOutput,
  Upload,
  Download,
  Trash2,
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  AlertCircle,
  X,
  ShieldCheck,
  FileText,
  Loader2,
} from 'lucide-react'

GlobalWorkerOptions.workerSrc = workerUrl

const mainTools = [
  {
    id: 'merge',
    name: 'Merge PDF',
    description: 'Combine multiple PDF files into one document.',
    icon: Merge,
  },
  {
    id: 'split',
    name: 'Split PDF',
    description: 'Create separate PDFs by page, range or fixed page count.',
    icon: Scissors,
  },
  {
    id: 'extract',
    name: 'Extract Pages',
    description: 'Save selected pages together as a new PDF.',
    icon: FileOutput,
  },
  {
    id: 'remove',
    name: 'Remove Pages',
    description: 'Select and remove pages from a PDF document.',
    icon: Trash2,
  },
  {
    id: 'rotate',
    name: 'Rotate PDF',
    description: 'Rotate PDF pages by 90, 180 or 270 degrees.',
    icon: RotateCw,
  },
]

function parsePageRange(range, totalPages) {
  if (!range.trim()) {
    throw new Error('Enter page numbers or ranges, for example 1, 3-5, 8.')
  }

  const pages = new Set()
  for (const part of range.split(',')) {
    const item = part.trim()
    if (!item) throw new Error('Page ranges cannot contain empty entries.')

    if (item.includes('-')) {
      const values = item.split('-')
      if (values.length !== 2) {
        throw new Error('Invalid page range. Use a format like 1-3.')
      }

      const start = Number(values[0].trim())
      const end = Number(values[1].trim())
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        end > totalPages ||
        start > end
      ) {
        throw new Error(`Enter valid page numbers between 1 and ${totalPages}.`)
      }
      for (let page = start; page <= end; page += 1) pages.add(page)
    } else {
      const page = Number(item)
      if (!Number.isInteger(page) || page < 1 || page > totalPages) {
        throw new Error(`Enter valid page numbers between 1 and ${totalPages}.`)
      }
      pages.add(page)
    }
  }

  return [...pages].sort((a, b) => a - b)
}

function parsePageRangeGroups(value, totalPages) {
  if (!value.trim()) {
    throw new Error('Enter one or more page ranges to split.')
  }
  const groups = value
    .split(/[;\n]+/)
    .map((group) => group.trim())
    .filter(Boolean)

  if (groups.length === 0) throw new Error('Enter valid page ranges.')
  return groups.map((group) => parsePageRange(group, totalPages))
}

function PageThumbnail({ pdfDocument, pageNumber, selected, disabled, onToggle }) {
  const canvasRef = useRef(null)
  const wrapperRef = useRef(null)
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === 'undefined'
  )

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        setVisible(entries.some((entry) => entry.isIntersecting))
      },
      { rootMargin: '100px' }
    )
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!pdfDocument || !canvas) return
    if (!visible) {
      canvas.width = 0
      canvas.height = 0
      return
    }

    let cancelled = false
    let renderTask
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) return

    pdfDocument
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return
        const base = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({
          scale: Math.min(120 / base.width, 140 / base.height),
        })
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        renderTask = page.render({ canvasContext: context, viewport })
        return renderTask.promise
      })
      .catch((error) => {
        if (!cancelled && error?.name !== 'RenderingCancelledException') {
          console.error(error)
        }
      })

    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [pdfDocument, pageNumber, visible])

  return (
    <button
      ref={wrapperRef}
      type="button"
      onClick={() => onToggle(pageNumber)}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${selected ? 'Deselect' : 'Select'} page ${pageNumber}`}
      className={`flex min-h-44 flex-col items-center justify-between rounded-xl border p-3 transition ${
        selected
          ? 'border-violet-500 bg-violet-50 ring-2 ring-violet-200'
          : 'border-slate-200 bg-white hover:border-violet-300'
      } disabled:cursor-not-allowed disabled:opacity-60`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="max-h-36 max-w-full bg-white shadow-sm"
      />
      <span className="mt-2 text-xs font-semibold text-slate-600">
        Page {pageNumber}{selected ? ' · Selected' : ''}
      </span>
    </button>
  )
}

export default function PDFToolsPage() {
  const fileInputRef = useRef(null)
  const previewTaskRef = useRef(null)
  const resultsRef = useRef([])
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTool = searchParams.get('tool')
  const initialTool = mainTools.some((tool) => tool.id === requestedTool)
    ? requestedTool
    : 'merge'

  const [activeTool, setActiveTool] = useState(initialTool)
  const [files, setFiles] = useState([])
  const [pageRange, setPageRange] = useState('')
  const [splitMode, setSplitMode] = useState('every')
  const [splitRanges, setSplitRanges] = useState('')
  const [pagesPerFile, setPagesPerFile] = useState('2')
  const [selectedPages, setSelectedPages] = useState([])
  const [previewDocument, setPreviewDocument] = useState(null)
  const [rotation, setRotation] = useState('90')
  const [processing, setProcessing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [processingStep, setProcessingStep] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [results, setResults] = useState([])

  const selectedTool = mainTools.find((tool) => tool.id === activeTool)
  const sourceFile = files[0]?.file || null
  const sourcePageCount = files[0]?.pageCount || 0

  useEffect(() => {
    if (activeTool !== 'remove' || !sourceFile) {
      previewTaskRef.current?.destroy()
      previewTaskRef.current = null
      return
    }

    let cancelled = false
    let loadingTask
    async function loadPreview() {
      try {
        const bytes = await sourceFile.arrayBuffer()
        if (cancelled) return
        loadingTask = getDocument({ data: new Uint8Array(bytes) })
        previewTaskRef.current = loadingTask
        const pdf = await loadingTask.promise
        if (cancelled) {
          await pdf.destroy()
          return
        }
        setPreviewDocument(pdf)
      } catch (previewError) {
        if (!cancelled) {
          console.error(previewError)
          setError('Unable to render the uploaded PDF page previews.')
        }
      }
    }
    loadPreview()

    return () => {
      cancelled = true
      loadingTask?.destroy()
      if (previewTaskRef.current === loadingTask) {
        previewTaskRef.current = null
      }
    }
  }, [activeTool, sourceFile])

  useEffect(
    () => () => {
      resultsRef.current.forEach((result) => URL.revokeObjectURL(result.url))
    },
    []
  )

  const clearMessages = () => {
    setError('')
    setSuccess('')
  }

  const clearDownload = () => {
    resultsRef.current.forEach((result) => URL.revokeObjectURL(result.url))
    resultsRef.current = []
    setResults([])
  }

  const handleFiles = async (fileList) => {
    const selectedFiles = Array.from(fileList || [])
    clearMessages()
    clearDownload()
    setUploading(true)
    if (activeTool !== 'merge') {
      setFiles([])
      setSelectedPages([])
      setPreviewDocument(null)
    }

    const validFiles = selectedFiles.filter(
      (file) =>
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf')
    )

    if (validFiles.length !== selectedFiles.length) {
      setError('Please select PDF files only.')
    }

    const parsedFiles = []
    for (const file of validFiles) {
      try {
        const pdf = await PDFDocument.load(await file.arrayBuffer())
        const pageCount = pdf.getPageCount()
        if (pageCount < 1) throw new Error('The PDF contains no pages.')
        parsedFiles.push({ file, pageCount })
      } catch (uploadError) {
        setError(
          uploadError.message
            ? `${file.name}: ${uploadError.message}`
            : `Unable to open ${file.name}.`
        )
      }
    }

    if (parsedFiles.length > 0) {
      setFiles((previous) =>
        activeTool === 'merge'
          ? [...previous, ...parsedFiles]
          : [parsedFiles[0]]
      )
      setSelectedPages([])
    }
    if (activeTool !== 'merge' && parsedFiles.length > 1) {
      setError('This tool uses one PDF at a time; only the first valid file was added.')
    }
    setUploading(false)
  }

  const removeFile = (index) => {
    setFiles((previous) => previous.filter((_, i) => i !== index))
    setSelectedPages([])
    setPreviewDocument(null)
    clearMessages()
    clearDownload()
  }

  const clearFiles = () => {
    setFiles([])
    setPreviewDocument(null)
    setPageRange('')
    setSplitRanges('')
    setSelectedPages([])
    setSplitMode('every')
    clearMessages()
    clearDownload()
  }

  const changeTool = (toolId) => {
    setActiveTool(toolId)
    setSearchParams({ tool: toolId }, { replace: true })
    setFiles([])
    setPreviewDocument(null)
    setPageRange('')
    setSplitRanges('')
    setSelectedPages([])
    setRotation('90')
    clearMessages()
    clearDownload()
  }

  const publishResults = (generated, message) => {
    clearDownload()
    const nextResults = generated.map(({ bytes, fileName, pages }) => ({
      fileName,
      pages,
      url: URL.createObjectURL(
        new Blob([bytes], { type: 'application/pdf' })
      ),
    }))
    resultsRef.current = nextResults
    setResults(nextResults)
    setSuccess(message)
  }

  const mergePDFs = async () => {
    if (files.length < 2) {
      throw new Error('Please upload at least two PDF files to merge.')
    }

    const mergedPDF = await PDFDocument.create()

    for (const { file } of files) {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      const copiedPages = await mergedPDF.copyPages(
        pdf,
        pdf.getPageIndices()
      )

      copiedPages.forEach((page) => mergedPDF.addPage(page))
    }

    const result = await mergedPDF.save()
    publishResults(
      [{ bytes: result, fileName: 'merged-document.pdf', pages: mergedPDF.getPageCount() }],
      'PDFs merged successfully.'
    )
  }

  const splitPDF = async () => {
    if (files.length !== 1) {
      throw new Error('Please upload one PDF file to split.')
    }

    const { file } = files[0]
    const bytes = await file.arrayBuffer()
    const sourcePDF = await PDFDocument.load(bytes)
    const totalPages = sourcePDF.getPageCount()
    let groups
    if (splitMode === 'every') {
      groups = Array.from({ length: totalPages }, (_, index) => [index + 1])
    } else if (splitMode === 'ranges') {
      groups = parsePageRangeGroups(splitRanges, totalPages)
    } else {
      const count = Number(pagesPerFile)
      if (!Number.isInteger(count) || count < 1 || count > totalPages) {
        throw new Error(`Pages per file must be between 1 and ${totalPages}.`)
      }
      groups = []
      for (let start = 1; start <= totalPages; start += count) {
        groups.push(
          Array.from(
            { length: Math.min(count, totalPages - start + 1) },
            (_, index) => start + index
          )
        )
      }
    }

    const safeBaseName = file.name.replace(/\.pdf$/i, '').replace(/[^\w-]+/g, '-') || 'document'
    const generated = []
    for (const [index, pages] of groups.entries()) {
      setProcessingStep(`Creating file ${index + 1} of ${groups.length}`)
      const output = await PDFDocument.create()
      const copiedPages = await output.copyPages(
        sourcePDF,
        pages.map((page) => page - 1)
      )
      copiedPages.forEach((page) => output.addPage(page))
      generated.push({
        bytes: await output.save(),
        fileName: `split-${safeBaseName}-${index + 1}.pdf`,
        pages: copiedPages.length,
      })
    }
    publishResults(generated, `Created ${generated.length} split PDF files.`)
  }

  const extractPDF = async () => {
    if (files.length !== 1) {
      throw new Error('Please upload one PDF file to extract pages.')
    }
    const { file } = files[0]
    const sourcePDF = await PDFDocument.load(await file.arrayBuffer())
    const pages = parsePageRange(pageRange, sourcePDF.getPageCount())
    const output = await PDFDocument.create()
    const copiedPages = await output.copyPages(
      sourcePDF,
      pages.map((page) => page - 1)
    )
    copiedPages.forEach((page) => output.addPage(page))
    publishResults(
      [
        {
          bytes: await output.save(),
          fileName: 'extracted-pages.pdf',
          pages: copiedPages.length,
        },
      ],
      `Extracted ${copiedPages.length} pages successfully.`
    )
  }

  const removePDF = async () => {
    if (files.length !== 1) {
      throw new Error('Please upload one PDF file to remove pages.')
    }
    const { file, pageCount } = files[0]
    if (selectedPages.length === 0) {
      throw new Error('Select at least one page to remove.')
    }
    if (selectedPages.length >= pageCount) {
      throw new Error('A PDF must contain at least one page.')
    }
    if (
      !window.confirm(
        `Remove ${selectedPages.length} selected ${selectedPages.length === 1 ? 'page' : 'pages'}?`
      )
    ) {
      return
    }

    const sourcePDF = await PDFDocument.load(await file.arrayBuffer())
    const removed = new Set(selectedPages)
    const remainingPages = Array.from(
      { length: sourcePDF.getPageCount() },
      (_, index) => index + 1
    ).filter((page) => !removed.has(page))
    const output = await PDFDocument.create()
    const copiedPages = await output.copyPages(
      sourcePDF,
      remainingPages.map((page) => page - 1)
    )
    copiedPages.forEach((page) => output.addPage(page))
    publishResults(
      [
        {
          bytes: await output.save(),
          fileName: 'pages-removed.pdf',
          pages: copiedPages.length,
        },
      ],
      `Removed ${selectedPages.length} pages. ${copiedPages.length} pages remain.`
    )
  }

  const rotatePDF = async () => {
    if (files.length !== 1) {
      throw new Error('Please upload one PDF file to rotate.')
    }

    const bytes = await files[0].file.arrayBuffer()
    const pdf = await PDFDocument.load(bytes)
    const angle = Number(rotation)

    pdf.getPages().forEach((page) => {
      const currentAngle = page.getRotation().angle
      page.setRotation(degrees((currentAngle + angle) % 360))
    })

    const result = await pdf.save()
    publishResults(
      [{ bytes: result, fileName: 'rotated-document.pdf', pages: pdf.getPageCount() }],
      'PDF rotated successfully.'
    )
  }

  const processPDF = async () => {
    clearMessages()
    clearDownload()

    if (files.length === 0) {
      setError('Please upload a PDF file first.')
      return
    }

    if (activeTool === 'merge' && files.length < 2) {
      setError('Upload at least two PDFs to merge.')
      return
    }
    if (activeTool !== 'merge' && files.length !== 1) {
      setError('Upload exactly one PDF for this operation.')
      return
    }

    setProcessing(true)
    setProcessingStep('Preparing your PDF')

    try {
      if (activeTool === 'merge') {
        await mergePDFs()
      } else if (activeTool === 'split') {
        await splitPDF()
      } else if (activeTool === 'extract') {
        await extractPDF()
      } else if (activeTool === 'remove') {
        await removePDF()
      } else if (activeTool === 'rotate') {
        await rotatePDF()
      }
    } catch (err) {
      console.error(err)
      setError(
        err.message ||
          'Something went wrong while processing your PDF. Please try again.'
      )
    } finally {
      setProcessing(false)
      setProcessingStep('')
    }
  }

  const moveFile = (fromIndex, toIndex) => {
    if (toIndex < 0 || toIndex >= files.length) return
    setFiles((current) => {
      const reordered = [...current]
      const [moved] = reordered.splice(fromIndex, 1)
      reordered.splice(toIndex, 0, moved)
      return reordered
    })
    clearDownload()
    clearMessages()
  }

  const togglePageSelection = (pageNumber) => {
    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > sourcePageCount
    ) {
      return
    }
    setSelectedPages((current) =>
      current.includes(pageNumber)
        ? current.filter((page) => page !== pageNumber)
        : [...current, pageNumber].sort((a, b) => a - b)
    )
    clearDownload()
    clearMessages()
  }

  let extractPreviewPages = []
  if (activeTool === 'extract' && pageRange.trim()) {
    try {
      extractPreviewPages = parsePageRange(pageRange, sourcePageCount)
    } catch {
      extractPreviewPages = []
    }
  }

  const splitOutputCount = () => {
    if (!sourcePageCount) return 0
    if (splitMode === 'every') return sourcePageCount
    if (splitMode === 'fixed') {
      const count = Number(pagesPerFile)
      return Number.isInteger(count) && count > 0
        ? Math.ceil(sourcePageCount / count)
        : 0
    }
    try {
      return parsePageRangeGroups(splitRanges, sourcePageCount).length
    } catch {
      return 0
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link
            to="/tools"
            className="flex items-center gap-2 text-xl font-bold text-violet-700"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100">
              <FileText size={22} />
            </span>
            DocuFlow
          </Link>

          <Link
            to="/tools"
            className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Tools Hub
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-9">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-violet-600">
            PDF Management
          </p>

          <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">
            PDF Page Management
          </h1>

          <p className="mt-3 max-w-2xl text-slate-500">
            Merge, split, extract, remove and rotate pages locally in your browser.
          </p>
        </div>

        {/* Main Tools */}
        <section className="mb-10">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Choose a PDF Tool
          </h2>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {mainTools.map((tool) => {
              const Icon = tool.icon
              const isActive = activeTool === tool.id

              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => changeTool(tool.id)}
                  disabled={processing || uploading}
                  className={`rounded-2xl border p-5 text-left transition ${
                    isActive
                      ? 'border-violet-500 bg-violet-50 shadow-md shadow-violet-100'
                      : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow-sm'
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                      <Icon size={24} />
                    </span>

                    {isActive && (
                      <CheckCircle2 className="text-violet-600" size={21} />
                    )}
                  </div>

                  <h3 className="font-bold text-slate-900">
                    {tool.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {tool.description}
                  </p>
                </button>
              )
            })}
          </div>
        </section>

        {/* Workspace */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-8">
          <div className="mb-7">
            <div className="flex items-center gap-3">
              {selectedTool && (
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <selectedTool.icon size={23} />
                </span>
              )}

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {selectedTool?.name}
                </h2>

                <p className="text-sm text-slate-500">
                  {selectedTool?.description}
                </p>
              </div>
            </div>
          </div>

          {/* Upload Area */}
          <div
            onClick={() => {
              if (!uploading && !processing) fileInputRef.current?.click()
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              if (!uploading && !processing) void handleFiles(event.dataTransfer.files)
            }}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/50 px-5 py-10 text-center transition hover:border-violet-500 hover:bg-violet-50"
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                if (!uploading && !processing) fileInputRef.current?.click()
              }
            }}
            role="button"
            tabIndex={0}
          >
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Upload size={30} />
            </div>

            <h3 className="text-lg font-bold text-slate-800">
              {activeTool === 'merge' ? 'Add PDFs to merge' : 'Upload a PDF'}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {activeTool === 'merge'
                ? 'Add multiple PDFs, then arrange them in the order you want.'
                : 'Drag and drop a PDF here or click to browse.'}
            </p>

            <p className="mt-3 text-xs text-slate-400">
              PDF files only
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple={activeTool === 'merge'}
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => {
                void handleFiles(event.target.files)
                event.target.value = ''
              }}
              className="hidden"
            />
            {uploading && (
              <p className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-violet-700">
                <Loader2 size={17} className="animate-spin" />
                Reading PDF file information…
              </p>
            )}
          </div>

          {/* Selected Files */}
          {files.length > 0 && (
            <div className="mt-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-bold text-slate-800">
                  Selected Files ({files.length})
                </h3>

                <button
                  type="button"
                  onClick={clearFiles}
                  disabled={processing || uploading}
                  className="flex items-center gap-1 text-sm font-medium text-red-500 hover:text-red-700"
                >
                  <Trash2 size={15} />
                  Clear All
                </button>
              </div>

              <div className="space-y-3">
                {files.map(({ file, pageCount }, index) => (
                  <div
                    key={`${file.name}-${file.lastModified}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500">
                        <FileText size={23} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {file.name}
                        </p>

                        <p className="text-xs text-slate-400">
                          {pageCount} pages · {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {activeTool === 'merge' && (
                        <>
                          <button
                            type="button"
                            onClick={() => moveFile(index, index - 1)}
                            disabled={index === 0 || processing}
                            aria-label={`Move ${file.name} up`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-30"
                          >
                            <ArrowUp size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFile(index, index + 1)}
                            disabled={index === files.length - 1 || processing}
                            aria-label={`Move ${file.name} down`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-30"
                          >
                            <ArrowDown size={17} />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        disabled={processing || uploading}
                        aria-label={`Remove ${file.name}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <X size={19} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'split' && (
            <div className="mt-7">
              <p className="mb-3 text-sm font-semibold text-slate-700">Split method</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  ['every', 'Every page'],
                  ['ranges', 'Custom ranges'],
                  ['fixed', 'Pages per file'],
                ].map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setSplitMode(mode)
                      clearDownload()
                      clearMessages()
                    }}
                    disabled={processing}
                    aria-pressed={splitMode === mode}
                    className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                      splitMode === mode
                        ? 'border-violet-500 bg-violet-50 text-violet-700'
                        : 'border-slate-200 text-slate-600 hover:border-violet-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {splitMode === 'ranges' && (
                <label className="mt-5 block text-sm font-semibold text-slate-700">
                  Page ranges (one output per line or semicolon)
                  <textarea
                    value={splitRanges}
                    disabled={processing}
                    onChange={(event) => {
                      setSplitRanges(event.target.value)
                      clearDownload()
                      clearMessages()
                    }}
                    placeholder={'1-3\n4-6'}
                    rows={3}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                  />
                </label>
              )}
              {splitMode === 'fixed' && (
                <label className="mt-5 block max-w-xs text-sm font-semibold text-slate-700">
                  Pages in each output PDF
                  <input
                    type="number"
                    min="1"
                    max={sourcePageCount || undefined}
                    step="1"
                    value={pagesPerFile}
                    disabled={processing}
                    onChange={(event) => {
                      setPagesPerFile(event.target.value)
                      clearDownload()
                      clearMessages()
                    }}
                    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                  />
                </label>
              )}
              {sourcePageCount > 0 && (
                <p className="mt-3 text-xs text-slate-500">
                  This will create {splitOutputCount()} PDF file(s). Split outputs are available as individual downloads; ZIP packaging is not included in the installed frontend dependencies.
                </p>
              )}
            </div>
          )}

          {activeTool === 'extract' && (
            <div className="mt-7">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Pages to extract
                <input
                  type="text"
                  value={pageRange}
                  disabled={processing}
                  onChange={(event) => {
                    setPageRange(event.target.value)
                    clearDownload()
                  }}
                  placeholder="Example: 1, 3-5, 8"
                  className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </label>
              <p className="mt-2 text-xs text-slate-500">
                Enter page numbers or inclusive ranges separated by commas.
              </p>
              {pageRange.trim() && (
                <div className="mt-3 rounded-xl bg-violet-50 p-3">
                  <p className="text-xs font-semibold text-violet-800">
                    Pages in extraction {extractPreviewPages.length > 0
                      ? `(${extractPreviewPages.length})`
                      : '(check the range)'}
                  </p>
                  {extractPreviewPages.length > 0 && (
                    <p className="mt-1 break-words text-sm text-violet-700">
                      {extractPreviewPages.join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTool === 'remove' && files.length === 1 && (
            <div className="mt-7 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-800">Choose pages to remove</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedPages.length} selected · {sourcePageCount - selectedPages.length} of {sourcePageCount} pages will remain
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={selectedPages.length === 0 || processing}
                    onClick={() => {
                      setSelectedPages([])
                      clearDownload()
                      clearMessages()
                    }}
                    className="text-xs font-semibold text-violet-700 hover:underline disabled:opacity-40"
                  >
                    Clear selection
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPages(
                        Array.from({ length: Math.max(0, sourcePageCount - 1) }, (_, index) => index + 1)
                      )
                      clearDownload()
                      clearMessages()
                    }}
                    disabled={sourcePageCount <= 1 || selectedPages.length === sourcePageCount - 1 || processing}
                    className="text-xs font-semibold text-violet-700 hover:underline disabled:opacity-40"
                  >
                    Select all but one
                  </button>
                </div>
              </div>
              {previewDocument ? (
                <div className="grid max-h-[480px] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {Array.from({ length: sourcePageCount }, (_, index) => {
                    const pageNumber = index + 1
                    return (
                      <PageThumbnail
                        key={pageNumber}
                        pdfDocument={previewDocument}
                        pageNumber={pageNumber}
                        selected={selectedPages.includes(pageNumber)}
                        disabled={processing}
                        onToggle={togglePageSelection}
                      />
                    )
                  })}
                </div>
              ) : (
                <p className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
                  <Loader2 size={17} className="animate-spin text-violet-600" />
                  Preparing page thumbnails…
                </p>
              )}
              {selectedPages.length >= sourcePageCount && sourcePageCount > 0 && (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  Keep at least one page in the PDF.
                </p>
              )}
            </div>
          )}

          {/* Rotate Options */}
          {activeTool === 'rotate' && (
            <div className="mt-7">
              <label className="mb-3 block text-sm font-semibold text-slate-700">
                Select Rotation Angle
              </label>

              <div className="grid grid-cols-3 gap-3">
                {['90', '180', '270'].map((angle) => (
                  <button
                    key={angle}
                    type="button"
                    onClick={() => {
                      setRotation(angle)
                      clearDownload()
                      clearMessages()
                    }}
                    disabled={processing}
                    className={`rounded-xl border py-3 text-sm font-semibold transition ${
                      rotation === angle
                        ? 'border-violet-500 bg-violet-50 text-violet-700'
                        : 'border-slate-200 text-slate-600 hover:border-violet-300'
                    }`}
                  >
                    {angle}°
                  </button>
                ))}
              </div>

              <p className="mt-2 text-xs text-slate-500">
                This will rotate all pages in the uploaded PDF.
              </p>
            </div>
          )}

          {/* Messages */}
          {error && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {success && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
              <p>{success}</p>
            </div>
          )}

          {/* Process Button */}
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={processPDF}
              disabled={processing || uploading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3.5 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {processing ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  {processingStep || 'Processing…'}
                </>
              ) : (
                <>
                  {selectedTool?.icon && (
                    <selectedTool.icon size={19} />
                  )}
                  {activeTool === 'merge'
                    ? 'Merge PDFs'
                    : activeTool === 'split'
                      ? 'Split PDF'
                      : activeTool === 'extract'
                        ? 'Extract pages'
                        : activeTool === 'remove'
                          ? 'Remove selected pages'
                          : 'Rotate PDF'}
                </>
              )}
            </button>
          </div>

          {processing && (
            <p aria-live="polite" className="mt-4 flex items-center gap-2 text-sm text-violet-700">
              <Loader2 size={16} className="animate-spin" />
              {processingStep}
            </p>
          )}

          {results.length > 0 && (
            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4">
              <h3 className="font-bold text-green-900">
                Generated PDF{results.length === 1 ? '' : 's'}
              </h3>
              <div className="mt-3 space-y-2">
                {results.map((result) => (
                  <div
                    key={result.url}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {result.fileName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {result.pages} {result.pages === 1 ? 'page' : 'pages'}
                      </p>
                    </div>
                    <a
                      href={result.url}
                      download={result.fileName}
                      className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700"
                    >
                      <Download size={16} />
                      Download
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Privacy Notice */}
        <div className="mt-10 flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50 p-5">
          <ShieldCheck
            size={24}
            className="mt-0.5 shrink-0 text-violet-700"
          />

          <div>
            <h3 className="font-bold text-slate-800">
              Your files stay in your browser
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-600">
              These PDF operations are performed locally in your browser
              using JavaScript PDF libraries. This frontend demo does not
              upload your files to a backend server.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
