
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PDFDocument, degrees } from 'pdf-lib'
import {
  Merge,
  Scissors,
  RotateCw,
  Upload,
  Download,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  ShieldCheck,
  Image,
  Images,
  ListOrdered,
  FileText,
  Loader2,
} from 'lucide-react'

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
    description: 'Extract selected pages from a PDF document.',
    icon: Scissors,
  },
  {
    id: 'rotate',
    name: 'Rotate PDF',
    description: 'Rotate PDF pages by 90, 180 or 270 degrees.',
    icon: RotateCw,
  },
]

const additionalTools = [
  {
    name: 'Image to PDF',
    description: 'Convert JPG and PNG images into PDF documents.',
    path: '/image-to-pdf',
    icon: Image,
  },
  {
    name: 'PDF to Images',
    description: 'Convert PDF pages into downloadable images.',
    path: '/pdf-to-images',
    icon: Images,
  },
  {
    name: 'Organize PDF',
    description: 'Rearrange PDF pages in your preferred order.',
    path: '/organize-pdf',
    icon: ListOrdered,
  },
]

export default function PDFToolsPage() {
  const fileInputRef = useRef(null)

  const [activeTool, setActiveTool] = useState('merge')
  const [files, setFiles] = useState([])
  const [pageRange, setPageRange] = useState('')
  const [rotation, setRotation] = useState('90')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [downloadUrl, setDownloadUrl] = useState('')
  const [downloadName, setDownloadName] = useState('')

  const selectedTool = mainTools.find((tool) => tool.id === activeTool)

  const clearMessages = () => {
    setError('')
    setSuccess('')
  }

  const clearDownload = () => {
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl)
    }
    setDownloadUrl('')
    setDownloadName('')
  }

  const handleFiles = (event) => {
    const selectedFiles = Array.from(event.target.files || [])
    clearMessages()
    clearDownload()

    const validFiles = selectedFiles.filter(
      (file) =>
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf')
    )

    if (validFiles.length !== selectedFiles.length) {
      setError('Please select PDF files only.')
    }

    if (validFiles.length > 0) {
      setFiles((previous) => [...previous, ...validFiles])
    }

    event.target.value = ''
  }

  const removeFile = (index) => {
    setFiles((previous) => previous.filter((_, i) => i !== index))
    clearMessages()
    clearDownload()
  }

  const clearFiles = () => {
    setFiles([])
    setPageRange('')
    clearMessages()
    clearDownload()
  }

  const changeTool = (toolId) => {
    setActiveTool(toolId)
    setFiles([])
    setPageRange('')
    setRotation('90')
    clearMessages()
    clearDownload()
  }

  const downloadPDF = (bytes, fileName) => {
    const blob = new Blob([bytes], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)

    setDownloadUrl(url)
    setDownloadName(fileName)
    setSuccess('Your PDF has been processed successfully!')
  }

  const parsePageRange = (range, totalPages) => {
    if (!range.trim()) {
      throw new Error('Please enter the page numbers you want to extract.')
    }

    const pages = new Set()
    const parts = range.split(',')

    for (const part of parts) {
      const item = part.trim()

      if (!item) continue

      if (item.includes('-')) {
        const values = item.split('-')

        if (values.length !== 2) {
          throw new Error('Invalid page range. Example: 1, 3-5, 8')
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

        for (let page = start; page <= end; page++) {
          pages.add(page - 1)
        }
      } else {
        const page = Number(item)

        if (
          !Number.isInteger(page) ||
          page < 1 ||
          page > totalPages
        ) {
          throw new Error(`Enter valid page numbers between 1 and ${totalPages}.`)
        }

        pages.add(page - 1)
      }
    }

    if (pages.size === 0) {
      throw new Error('Please enter valid page numbers.')
    }

    return Array.from(pages).sort((a, b) => a - b)
  }

  const mergePDFs = async () => {
    if (files.length < 2) {
      throw new Error('Please upload at least two PDF files to merge.')
    }

    const mergedPDF = await PDFDocument.create()

    for (const file of files) {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      const copiedPages = await mergedPDF.copyPages(
        pdf,
        pdf.getPageIndices()
      )

      copiedPages.forEach((page) => mergedPDF.addPage(page))
    }

    const result = await mergedPDF.save()
    downloadPDF(result, 'merged-document.pdf')
  }

  const splitPDF = async () => {
    if (files.length !== 1) {
      throw new Error('Please upload one PDF file to extract pages.')
    }

    const bytes = await files[0].arrayBuffer()
    const sourcePDF = await PDFDocument.load(bytes)
    const totalPages = sourcePDF.getPageCount()

    const selectedPages = parsePageRange(pageRange, totalPages)

    const newPDF = await PDFDocument.create()
    const copiedPages = await newPDF.copyPages(sourcePDF, selectedPages)

    copiedPages.forEach((page) => newPDF.addPage(page))

    const result = await newPDF.save()
    downloadPDF(result, 'extracted-pages.pdf')
  }

  const rotatePDF = async () => {
    if (files.length !== 1) {
      throw new Error('Please upload one PDF file to rotate.')
    }

    const bytes = await files[0].arrayBuffer()
    const pdf = await PDFDocument.load(bytes)
    const angle = Number(rotation)

    pdf.getPages().forEach((page) => {
      const currentAngle = page.getRotation().angle
      page.setRotation(degrees((currentAngle + angle) % 360))
    })

    const result = await pdf.save()
    downloadPDF(result, 'rotated-document.pdf')
  }

  const processPDF = async () => {
    clearMessages()
    clearDownload()

    if (files.length === 0) {
      setError('Please upload a PDF file first.')
      return
    }

    setProcessing(true)

    try {
      if (activeTool === 'merge') {
        await mergePDFs()
      } else if (activeTool === 'split') {
        await splitPDF()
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
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-xl font-bold text-violet-700"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100">
              <FileText size={22} />
            </span>
            DocuFlow
          </Link>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-9">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-violet-600">
            PDF Management
          </p>

          <h1 className="text-3xl font-bold text-slate-900 md:text-4xl">
            PDF Tools
          </h1>

          <p className="mt-3 max-w-2xl text-slate-500">
            Manage your PDF documents easily. Merge, extract and rotate PDF
            files directly in your browser.
          </p>
        </div>

        {/* Main Tools */}
        <section className="mb-10">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Choose a PDF Tool
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            {mainTools.map((tool) => {
              const Icon = tool.icon
              const isActive = activeTool === tool.id

              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => changeTool(tool.id)}
                  className={`rounded-2xl border p-5 text-left transition ${
                    isActive
                      ? 'border-violet-500 bg-violet-50 shadow-md shadow-violet-100'
                      : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow-sm'
                  }`}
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
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              handleFiles({ target: { files: event.dataTransfer.files, value: '' } })
            }}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/50 px-5 py-10 text-center transition hover:border-violet-500 hover:bg-violet-50"
          >
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Upload size={30} />
            </div>

            <h3 className="text-lg font-bold text-slate-800">
              Upload your PDF files
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Drag and drop your files here or click to browse
            </p>

            <p className="mt-3 text-xs text-slate-400">
              PDF files only
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple={activeTool === 'merge'}
              onChange={handleFiles}
              className="hidden"
            />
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
                  className="flex items-center gap-1 text-sm font-medium text-red-500 hover:text-red-700"
                >
                  <Trash2 size={15} />
                  Clear All
                </button>
              </div>

              <div className="space-y-3">
                {files.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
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
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500"
                    >
                      <X size={19} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Split Options */}
          {activeTool === 'split' && (
            <div className="mt-7">
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Pages to Extract
              </label>

              <input
                type="text"
                value={pageRange}
                onChange={(event) => setPageRange(event.target.value)}
                placeholder="Example: 1, 3-5, 8"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />

              <p className="mt-2 text-xs text-slate-500">
                Enter page numbers or ranges separated by commas. Example:
                1, 3-5, 8.
              </p>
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
                    onClick={() => setRotation(angle)}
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
              disabled={processing}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3.5 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              {processing ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {selectedTool?.icon && (
                    <selectedTool.icon size={19} />
                  )}
                  Process PDF
                </>
              )}
            </button>

            {downloadUrl && (
              <a
                href={downloadUrl}
                download={downloadName}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3.5 font-semibold text-white transition hover:bg-green-700 sm:flex-none"
              >
                <Download size={19} />
                Download PDF
              </a>
            )}
          </div>
        </section>

        {/* Additional Tools */}
        <section className="mt-12">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              More PDF Tools
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Explore more document management features.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {additionalTools.map((tool) => {
              const Icon = tool.icon

              return (
                <Link
                  key={tool.name}
                  to={tool.path}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-md"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-700 transition group-hover:bg-violet-600 group-hover:text-white">
                    <Icon size={24} />
                  </div>

                  <h3 className="font-bold text-slate-900">
                    {tool.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {tool.description}
                  </p>

                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-violet-600">
                    Open Tool
                    <ArrowLeft
                      size={15}
                      className="rotate-180 transition group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              )
            })}
          </div>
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
