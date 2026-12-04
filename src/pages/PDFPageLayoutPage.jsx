import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PDFDocument } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Crop,
  Download,
  Expand,
  FileText,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react'

GlobalWorkerOptions.workerSrc = workerUrl

const pageSizes = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28],
  Letter: [612, 792],
  Legal: [612, 1008],
}

const unitFactors = {
  mm: 72 / 25.4,
  cm: 72 / 2.54,
  in: 72,
}

function parsePageRange(value, pageCount) {
  const pages = new Set()
  const parts = value.split(',').map((part) => part.trim())

  if (!value.trim() || parts.some((part) => !part)) {
    throw new Error('Enter one or more page numbers, such as 1, 3-5.')
  }

  for (const part of parts) {
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!match) {
      throw new Error('Use page numbers and ranges such as 1, 3-5.')
    }

    const start = Number(match[1])
    const end = match[2] ? Number(match[2]) : start
    if (start < 1 || end > pageCount || start > end) {
      throw new Error(`Page numbers must be between 1 and ${pageCount}.`)
    }

    for (let page = start; page <= end; page += 1) pages.add(page)
  }

  return [...pages].sort((a, b) => a - b)
}

function getRectangleFromInsets(viewport, insets) {
  const left = Number(insets.left) || 0
  const top = Number(insets.top) || 0
  const right = viewport.width - (Number(insets.right) || 0)
  const bottom = viewport.height - (Number(insets.bottom) || 0)

  return {
    left: Math.max(0, Math.min(left, viewport.width)),
    top: Math.max(0, Math.min(top, viewport.height)),
    right: Math.max(0, Math.min(right, viewport.width)),
    bottom: Math.max(0, Math.min(bottom, viewport.height)),
  }
}

function getCropBoxFromViewport(viewport, rectangle) {
  const [firstX, firstY] = viewport.convertToPdfPoint(
    rectangle.left,
    rectangle.top
  )
  const [secondX, secondY] = viewport.convertToPdfPoint(
    rectangle.right,
    rectangle.bottom
  )

  return {
    x: Math.min(firstX, secondX),
    y: Math.min(firstY, secondY),
    width: Math.abs(secondX - firstX),
    height: Math.abs(secondY - firstY),
  }
}

function setPageBounds(page, bounds) {
  const { x, y, width, height } = bounds
  page.setMediaBox(x, y, width, height)
  page.setCropBox(x, y, width, height)
  page.setBleedBox(x, y, width, height)
  page.setTrimBox(x, y, width, height)
  page.setArtBox(x, y, width, height)
}

function getDisplayedPageSize(page) {
  const cropBox = page.getCropBox()
  const quarterTurn = Math.abs(page.getRotation().angle % 180) === 90
  return quarterTurn
    ? { width: cropBox.height, height: cropBox.width }
    : { width: cropBox.width, height: cropBox.height }
}

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum)
}

function formatPoints(value) {
  return `${Math.round(value * 100) / 100} pt`
}

export default function PDFPageLayoutPage() {
  const [searchParams] = useSearchParams()
  const initialMode = searchParams.get('mode') === 'resize' ? 'resize' : 'crop'
  const [mode, setMode] = useState(initialMode)
  const [file, setFile] = useState(null)
  const [pdfBytes, setPdfBytes] = useState(null)
  const [resultBytes, setResultBytes] = useState(null)
  const [downloadUrl, setDownloadUrl] = useState('')
  const [pageCount, setPageCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [preview, setPreview] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [scope, setScope] = useState('all')
  const [selectedPageRange, setSelectedPageRange] = useState('')
  const [cropInsets, setCropInsets] = useState({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  })
  const [dragState, setDragState] = useState(null)
  const [preset, setPreset] = useState('A4')
  const [orientation, setOrientation] = useState('portrait')
  const [customWidth, setCustomWidth] = useState('210')
  const [customHeight, setCustomHeight] = useState('297')
  const [unit, setUnit] = useState('mm')
  const [contentPlacement, setContentPlacement] = useState('fit')
  const [resultSummary, setResultSummary] = useState(null)
  const canvasRef = useRef(null)
  const uploadInputRef = useRef(null)

  useEffect(
    () => () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    },
    [downloadUrl]
  )

  const cropRectangle = useMemo(() => {
    if (!preview) return null
    if (Object.values(cropInsets).every((inset) => Number(inset) === 0)) {
      return null
    }
    return getRectangleFromInsets(preview.viewport, cropInsets)
  }, [cropInsets, preview])

  const targetSize = useMemo(() => {
    let width
    let height

    if (preset === 'Custom') {
      width = Number(customWidth) * unitFactors[unit]
      height = Number(customHeight) * unitFactors[unit]
    } else {
      const presetSize = pageSizes[preset]
      width = presetSize[0]
      height = presetSize[1]
    }

    if (orientation === 'landscape') {
      return { width: Math.max(width, height), height: Math.min(width, height) }
    }
    return { width: Math.min(width, height), height: Math.max(width, height) }
  }, [customHeight, customWidth, orientation, preset, unit])

  const displayTargetSize = useMemo(() => {
    if (!targetSize || !Number.isFinite(targetSize.width) || !Number.isFinite(targetSize.height)) {
      return null
    }

    return `${formatPoints(targetSize.width)} × ${formatPoints(targetSize.height)}`
  }, [targetSize])

  useEffect(() => {
    if (!pdfBytes) return undefined

    let cancelled = false
    const bytesToRender = resultBytes || pdfBytes
    const loadingTask = getDocument({ data: new Uint8Array(bytesToRender) })

    loadingTask.promise
      .then(async (document) => {
        const page = await document.getPage(currentPage)
        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.min(
          1.35,
          700 / baseViewport.width,
          820 / baseViewport.height
        )
        const viewport = page.getViewport({ scale })
        const canvas = canvasRef.current
        if (!canvas || cancelled) return

        const pixelRatio = window.devicePixelRatio || 1
        canvas.width = Math.ceil(viewport.width * pixelRatio)
        canvas.height = Math.ceil(viewport.height * pixelRatio)
        canvas.style.width = `${viewport.width}px`
        canvas.style.height = `${viewport.height}px`

        const context = canvas.getContext('2d')
        await page.render({
          canvasContext: context,
          viewport,
          transform: pixelRatio === 1 ? null : [pixelRatio, 0, 0, pixelRatio, 0, 0],
        }).promise

        if (!cancelled) {
          setPreview({
            viewport: baseViewport,
            width: viewport.width,
            height: viewport.height,
            pointWidth: baseViewport.width,
            pointHeight: baseViewport.height,
          })
          setPreviewLoading(false)
        }
      })
      .catch((previewRenderError) => {
        if (!cancelled) {
          setPreviewError(
            previewRenderError.message || 'Unable to render this PDF page.'
          )
          setPreviewLoading(false)
        }
      })

    return () => {
      cancelled = true
      loadingTask.destroy()
    }
  }, [currentPage, pdfBytes, resultBytes])

  function invalidateResult() {
    if (resultBytes) setPreviewLoading(true)
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    setDownloadUrl('')
    setResultBytes(null)
    setResultSummary(null)
    setMessage('')
  }

  async function handleUpload(event) {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return

    setError('')
    setMessage('')
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    setDownloadUrl('')
    setResultBytes(null)
    setResultSummary(null)

    try {
      if (
        selectedFile.type !== 'application/pdf' &&
        !selectedFile.name.toLowerCase().endsWith('.pdf')
      ) {
        throw new Error('Please select a PDF file.')
      }

      const buffer = await selectedFile.arrayBuffer()
      const document = await PDFDocument.load(buffer)
      if (!document.getPageCount()) {
        throw new Error('This PDF does not contain any pages.')
      }

      setFile(selectedFile)
      setPdfBytes(new Uint8Array(buffer))
      setPageCount(document.getPageCount())
      setCurrentPage(1)
      setPreviewLoading(true)
      setScope('all')
      setSelectedPageRange('')
      setCropInsets({ top: 0, bottom: 0, left: 0, right: 0 })
      setPreview(null)
    } catch (uploadError) {
      setFile(null)
      setPdfBytes(null)
      setPageCount(0)
      setPreviewLoading(false)
      setError(uploadError.message || 'Unable to read this PDF.')
    } finally {
      event.target.value = ''
    }
  }

  function resetAll() {
    setFile(null)
    setPdfBytes(null)
    setResultBytes(null)
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    setDownloadUrl('')
    setPageCount(0)
    setCurrentPage(1)
    setPreview(null)
    setPreviewLoading(false)
    setScope('all')
    setSelectedPageRange('')
    setCropInsets({ top: 0, bottom: 0, left: 0, right: 0 })
    setPreset('A4')
    setOrientation('portrait')
    setCustomWidth('210')
    setCustomHeight('297')
    setUnit('mm')
    setContentPlacement('fit')
    setResultSummary(null)
    setError('')
    setMessage('')
    if (uploadInputRef.current) uploadInputRef.current.value = ''
  }

  function handleCropPointerDown(event) {
    if (!preview || mode !== 'crop' || resultBytes) return

    const bounds = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) / bounds.width) * preview.viewport.width
    const y = ((event.clientY - bounds.top) / bounds.height) * preview.viewport.height
    const existing = cropRectangle
    const inside =
      existing &&
      x >= existing.left &&
      x <= existing.right &&
      y >= existing.top &&
      y <= existing.bottom
    const handle = event.target.dataset.handle
    const modeType = handle ? 'resize' : inside ? 'move' : 'create'

    event.currentTarget.setPointerCapture(event.pointerId)
    setDragState({
      mode: modeType,
      handle,
      startX: x,
      startY: y,
      initial: existing,
    })

    if (modeType === 'create') {
      setCropInsets({
        left: x,
        top: y,
        right: preview.viewport.width - x,
        bottom: preview.viewport.height - y,
      })
      invalidateResult()
    }
  }

  function handleCropPointerMove(event) {
    if (!dragState || !preview) return

    const bounds = event.currentTarget.getBoundingClientRect()
    const x = clamp(
      ((event.clientX - bounds.left) / bounds.width) * preview.viewport.width,
      0,
      preview.viewport.width
    )
    const y = clamp(
      ((event.clientY - bounds.top) / bounds.height) * preview.viewport.height,
      0,
      preview.viewport.height
    )
    let next

    if (dragState.mode === 'create') {
      next = {
        left: Math.min(dragState.startX, x),
        top: Math.min(dragState.startY, y),
        right: Math.max(dragState.startX, x),
        bottom: Math.max(dragState.startY, y),
      }
    } else if (dragState.mode === 'move') {
      const width = dragState.initial.right - dragState.initial.left
      const height = dragState.initial.bottom - dragState.initial.top
      const left = clamp(
        dragState.initial.left + x - dragState.startX,
        0,
        preview.viewport.width - width
      )
      const top = clamp(
        dragState.initial.top + y - dragState.startY,
        0,
        preview.viewport.height - height
      )
      next = { left, top, right: left + width, bottom: top + height }
    } else {
      next = { ...dragState.initial }
      const edge = dragState.handle
      if (edge.includes('w')) next.left = Math.min(x, next.right - 1)
      if (edge.includes('e')) next.right = Math.max(x, next.left + 1)
      if (edge.includes('n')) next.top = Math.min(y, next.bottom - 1)
      if (edge.includes('s')) next.bottom = Math.max(y, next.top + 1)
      next.left = clamp(next.left, 0, preview.viewport.width)
      next.right = clamp(next.right, 0, preview.viewport.width)
      next.top = clamp(next.top, 0, preview.viewport.height)
      next.bottom = clamp(next.bottom, 0, preview.viewport.height)
    }

    setCropInsets({
      left: next.left,
      top: next.top,
      right: preview.viewport.width - next.right,
      bottom: preview.viewport.height - next.bottom,
    })
    invalidateResult()
  }

  function updateCropInset(edge, value) {
    if (!preview) return
    const next = { ...cropInsets, [edge]: Math.max(0, Number(value) || 0) }
    setCropInsets(next)
    invalidateResult()
  }

  function getTargetPages() {
    if (scope === 'current') return [currentPage]
    if (scope === 'selected') return parsePageRange(selectedPageRange, pageCount)
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  function getResizeTargetSize() {
    const size = targetSize
    if (
      !Number.isFinite(size.width) ||
      !Number.isFinite(size.height) ||
      size.width <= 0 ||
      size.height <= 0
    ) {
      throw new Error('Enter positive page width and height values.')
    }
    return size
  }

  async function processPDF() {
    if (!file || !pdfBytes) {
      setError('Please upload a PDF first.')
      return
    }

    setProcessing(true)
    setError('')
    setMessage('')
    if (resultBytes) setPreviewLoading(true)
    if (downloadUrl) URL.revokeObjectURL(downloadUrl)
    setDownloadUrl('')
    setResultBytes(null)
    setResultSummary(null)

    try {
      const pageNumbers = getTargetPages()
      const document = await PDFDocument.load(new Uint8Array(pdfBytes))
      const sourceDimensions = document.getPages().map(getDisplayedPageSize)

      if (mode === 'crop') {
        const pdfjsTask = getDocument({ data: new Uint8Array(pdfBytes) })
        let renderDocument
        try {
          renderDocument = await pdfjsTask.promise
          for (const pageNumber of pageNumbers) {
            const renderPage = await renderDocument.getPage(pageNumber)
            const viewport = renderPage.getViewport({ scale: 1 })
            const left = Number(cropInsets.left) || 0
            const top = Number(cropInsets.top) || 0
            const right = viewport.width - (Number(cropInsets.right) || 0)
            const bottom = viewport.height - (Number(cropInsets.bottom) || 0)

            if (
              left < 0 ||
              top < 0 ||
              right > viewport.width ||
              bottom > viewport.height ||
              right - left < 1 ||
              bottom - top < 1
            ) {
              throw new Error(
                `The crop area is invalid for page ${pageNumber}. Adjust the crop margins.`
              )
            }

            const cropBox = getCropBoxFromViewport(viewport, {
              left,
              top,
              right,
              bottom,
            })
            const page = document.getPage(pageNumber - 1)
            setPageBounds(page, cropBox)
          }
        } finally {
          await pdfjsTask.destroy()
        }
      } else {
        const size = getResizeTargetSize()
        for (const pageNumber of pageNumbers) {
          const page = document.getPage(pageNumber - 1)
          const currentRotation = page.getRotation().angle
          const quarterTurn = Math.abs(currentRotation % 180) === 90
          const outputWidth = quarterTurn ? size.height : size.width
          const outputHeight = quarterTurn ? size.width : size.height
          const mediaBox = page.getMediaBox()
          const scale =
            contentPlacement === 'fit'
              ? Math.min(
                  outputWidth / mediaBox.width,
                  outputHeight / mediaBox.height
                )
              : 1

          page.scaleContent(scale, scale)
          page.scaleAnnotations(scale, scale)
          const offsetX =
            (outputWidth - mediaBox.width * scale) / 2 - mediaBox.x * scale
          const offsetY =
            (outputHeight - mediaBox.height * scale) / 2 - mediaBox.y * scale
          page.translateContent(offsetX, offsetY)
          setPageBounds(page, {
            x: 0,
            y: 0,
            width: outputWidth,
            height: outputHeight,
          })
        }
      }

      const nextBytes = new Uint8Array(await document.save())
      const nextBlob = new Blob([nextBytes], { type: 'application/pdf' })
      const nextDownloadUrl = URL.createObjectURL(nextBlob)
      setPreviewLoading(true)
      setResultBytes(nextBytes)
      setDownloadUrl(nextDownloadUrl)
      setResultSummary({
        pageNumbers,
        mode,
        size: mode === 'resize' ? getResizeTargetSize() : null,
        sourceDimensions,
      })
      setMessage(
        mode === 'crop'
          ? `Crop preview ready for ${pageNumbers.length} page${pageNumbers.length === 1 ? '' : 's'}.`
          : `Resize preview ready for ${pageNumbers.length} page${pageNumbers.length === 1 ? '' : 's'}.`
      )
    } catch (processingError) {
      setError(processingError.message || 'Unable to update this PDF.')
    } finally {
      setProcessing(false)
    }
  }

  function updateMode(nextMode) {
    setMode(nextMode)
    invalidateResult()
    setError('')
    setMessage('')
  }

  const displayRectangle = cropRectangle
  const handles = displayRectangle
    ? [
        ['nw', displayRectangle.left, displayRectangle.top],
        ['n', (displayRectangle.left + displayRectangle.right) / 2, displayRectangle.top],
        ['ne', displayRectangle.right, displayRectangle.top],
        ['e', displayRectangle.right, (displayRectangle.top + displayRectangle.bottom) / 2],
        ['se', displayRectangle.right, displayRectangle.bottom],
        ['s', (displayRectangle.left + displayRectangle.right) / 2, displayRectangle.bottom],
        ['sw', displayRectangle.left, displayRectangle.bottom],
        ['w', displayRectangle.left, (displayRectangle.top + displayRectangle.bottom) / 2],
      ]
    : []

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <header className="border-b border-[#eeeaf4] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7041d8] text-white">
              <FileText size={21} />
            </span>
            Docu<span className="text-[#7041d8]">Flow</span>
          </Link>
          <Link to="/tools" className="text-sm font-semibold text-[#716782] hover:text-[#7041d8]">
            PDF Tools
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
        <Link to="/tools" className="mb-6 inline-flex items-center gap-2 text-sm text-[#81788e] hover:text-[#7041d8]">
          <ArrowLeft size={16} /> Back to PDF Tools
        </Link>

        <div className="mb-7 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#f0eaff] px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#7041d8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7041d8]" />
              Page layout studio
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Crop & resize PDF pages</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#81788e]">
              Refine page bounds or change document dimensions locally in your browser.
            </p>
          </div>
          <div className="flex w-fit rounded-xl border border-[#e9e3f2] bg-white p-1">
            <button
              type="button"
              onClick={() => updateMode('crop')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${mode === 'crop' ? 'bg-[#7041d8] text-white' : 'text-[#716782] hover:bg-[#faf8ff]'}`}
            >
              <Crop size={16} /> Crop
            </button>
            <button
              type="button"
              onClick={() => updateMode('resize')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${mode === 'resize' ? 'bg-[#7041d8] text-white' : 'text-[#716782] hover:bg-[#faf8ff]'}`}
            >
              <Expand size={16} /> Resize
            </button>
          </div>
        </div>

        {!file ? (
          <section className="mx-auto max-w-3xl rounded-3xl border border-[#eeeaf4] bg-white p-5 shadow-sm sm:p-8">
            <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d9c8ff] bg-[#faf8ff] px-5 text-center transition hover:bg-[#f5f0ff]">
              <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#7041d8] shadow-sm">
                <Upload size={25} />
              </span>
              <span className="text-lg font-bold">Choose a PDF to get started</span>
              <span className="mt-2 max-w-sm text-sm leading-6 text-[#81788e]">
                Your document stays in this browser. You can apply the layout change to one page, selected pages or the full file.
              </span>
              <input
                ref={uploadInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleUpload}
                className="hidden"
              />
            </label>
          </section>
        ) : (
          <>
            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#eeeaf4] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0eaff] text-[#7041d8]">
                  <FileText size={20} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{file.name}</p>
                  <p className="mt-1 text-xs text-[#81788e]">
                    {pageCount} pages · {(file.size / (1024 * 1024)).toFixed(2)} MB · Processed locally
                  </p>
                </div>
              </div>
              <label className="cursor-pointer rounded-lg border border-[#e9e3f2] px-3 py-2 text-center text-xs font-semibold text-[#7041d8] hover:bg-[#faf8ff]">
                Replace PDF
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
              <section className="min-w-0 rounded-2xl border border-[#eeeaf4] bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold">Page preview</h2>
                    <p className="mt-1 text-xs text-[#81788e]">
                      Page {currentPage} of {pageCount}
                      {preview && ` · ${formatPoints(preview.pointWidth)} × ${formatPoints(preview.pointHeight)}`}
                    </p>
                    {resultBytes && resultSummary && preview && !previewLoading && (
                      <p className="mt-1 text-[11px] text-[#625970]">
                        Original {formatPoints(resultSummary.sourceDimensions[currentPage - 1].width)} × {formatPoints(resultSummary.sourceDimensions[currentPage - 1].height)}
                        {' → '}Updated {formatPoints(preview.pointWidth)} × {formatPoints(preview.pointHeight)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewLoading(true)
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }}
                      disabled={currentPage <= 1 || processing}
                      className="rounded-lg border border-[#e9e3f2] px-3 py-2 text-xs font-semibold text-[#625970] disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewLoading(true)
                        setCurrentPage((page) => Math.min(pageCount, page + 1))
                      }}
                      disabled={currentPage >= pageCount || processing}
                      className="rounded-lg border border-[#e9e3f2] px-3 py-2 text-xs font-semibold text-[#625970] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>

                <div className="flex min-h-[420px] items-center justify-center overflow-auto rounded-xl bg-[#f4f2f7] p-3 sm:p-5">
                  {previewError && (
                    <div className="flex items-center gap-2 text-sm text-red-600">
                      <AlertCircle size={18} /> {previewError}
                    </div>
                  )}
                  {!previewError && (
                    <div
                      className="relative max-w-full shadow-[0_8px_28px_rgba(46,34,65,0.12)]"
                      style={{
                        width: preview ? preview.width : 'min(100%, 520px)',
                        minHeight: preview ? undefined : 420,
                      }}
                    >
                      <canvas
                        ref={canvasRef}
                        className="block h-auto max-w-full bg-white"
                        aria-label={`Preview of page ${currentPage}`}
                      />
                      {previewLoading && (
                        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-white/75 text-sm font-semibold text-[#716782]">
                          <Loader2 className="animate-spin" size={18} /> Rendering page…
                        </div>
                      )}
                      {mode === 'crop' && preview && !resultBytes && (
                        <svg
                          viewBox={`0 0 ${preview.viewport.width} ${preview.viewport.height}`}
                          preserveAspectRatio="none"
                          className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
                          onPointerDown={handleCropPointerDown}
                          onPointerMove={handleCropPointerMove}
                          onPointerUp={() => setDragState(null)}
                          onPointerCancel={() => setDragState(null)}
                        >
                          <rect
                            width={preview.viewport.width}
                            height={preview.viewport.height}
                            fill="transparent"
                          />
                          {displayRectangle && (
                            <>
                              <path
                                d={`M0 0H${preview.viewport.width}V${preview.viewport.height}H0Z M${displayRectangle.left} ${displayRectangle.top}H${displayRectangle.right}V${displayRectangle.bottom}H${displayRectangle.left}Z`}
                                fill="rgba(34, 24, 49, 0.35)"
                                fillRule="evenodd"
                              />
                              <rect
                                x={displayRectangle.left}
                                y={displayRectangle.top}
                                width={Math.max(0, displayRectangle.right - displayRectangle.left)}
                                height={Math.max(0, displayRectangle.bottom - displayRectangle.top)}
                                fill="rgba(112, 65, 216, 0.04)"
                                stroke="#7041d8"
                                strokeWidth={2}
                                vectorEffect="non-scaling-stroke"
                              />
                              {handles.map(([handle, x, y]) => (
                                <circle
                                  key={handle}
                                  data-handle={handle}
                                  cx={x}
                                  cy={y}
                                  r={7}
                                  fill="white"
                                  stroke="#7041d8"
                                  strokeWidth={2}
                                  vectorEffect="non-scaling-stroke"
                                  className="cursor-move"
                                />
                              ))}
                            </>
                          )}
                        </svg>
                      )}
                    </div>
                  )}
                </div>
                {mode === 'crop' && (
                  <p className="mt-3 text-xs leading-5 text-[#81788e]">
                    Drag across the page to set a crop area. Drag inside the boundary to move it; use the handles to resize.
                  </p>
                )}
                {resultBytes && (
                  <div className="mt-4 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2 text-sm text-emerald-800">
                      <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
                      <div>
                        <p className="font-bold">Output preview is ready</p>
                        <p className="mt-1 text-xs leading-5">
                          The page above now shows the generated PDF. Review it before downloading.
                          {resultSummary && ` Updated ${resultSummary.pageNumbers.length} page${resultSummary.pageNumbers.length === 1 ? '' : 's'}.`}
                          {resultSummary?.size && ` Output size: ${formatPoints(resultSummary.size.width)} × ${formatPoints(resultSummary.size.height)}.`}
                        </p>
                      </div>
                    </div>
                    <a
                      href={downloadUrl}
                      download={`${file.name.replace(/\.pdf$/i, '')}-${mode === 'crop' ? 'cropped' : 'resized'}.pdf`}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#7041d8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6032c5]"
                    >
                      <Download size={16} /> Download PDF
                    </a>
                  </div>
                )}
              </section>

              <aside className="space-y-4">
                <section className="rounded-2xl border border-[#eeeaf4] bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-bold">{mode === 'crop' ? 'Crop settings' : 'Resize settings'}</h2>
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#81788e] hover:text-[#7041d8]"
                    >
                      <RotateCcw size={14} /> Reset
                    </button>
                  </div>

                  <label htmlFor="page-scope" className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#81788e]">
                    Apply to
                  </label>
                  <select
                    id="page-scope"
                    value={scope}
                    onChange={(event) => {
                      setScope(event.target.value)
                      invalidateResult()
                    }}
                    className="w-full rounded-xl border border-[#e9e3f2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a98be8]"
                  >
                    <option value="all">All pages</option>
                    <option value="current">Current page</option>
                    <option value="selected">Selected pages</option>
                  </select>

                  {scope === 'selected' && (
                    <div className="mt-3">
                      <label htmlFor="selected-pages-range" className="mb-1.5 block text-xs font-semibold text-[#625970]">
                        Page numbers or ranges
                      </label>
                      <input
                        id="selected-pages-range"
                        value={selectedPageRange}
                        onChange={(event) => {
                          setSelectedPageRange(event.target.value)
                          invalidateResult()
                        }}
                        placeholder="1, 3-5"
                        className="w-full rounded-xl border border-[#e9e3f2] px-3 py-2.5 text-sm outline-none focus:border-[#a98be8]"
                      />
                    </div>
                  )}

                  {mode === 'crop' ? (
                    <div className="mt-5">
                      <div className="mb-3">
                        <h3 className="text-sm font-bold">Crop margins</h3>
                        <p className="mt-1 text-xs leading-5 text-[#81788e]">
                          Values are PDF points measured from the displayed page edges.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {['top', 'bottom', 'left', 'right'].map((edge) => (
                          <label key={edge} className="text-xs font-semibold capitalize text-[#625970]">
                            {edge}
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={Math.round(cropInsets[edge] * 100) / 100}
                              onChange={(event) => updateCropInset(edge, event.target.value)}
                              className="mt-1.5 w-full rounded-lg border border-[#e9e3f2] px-3 py-2 text-sm outline-none focus:border-[#a98be8]"
                            />
                          </label>
                        ))}
                      </div>
                      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-800">
                        Cropping changes the visible page bounds. Content outside the crop remains in the PDF and can be restored in a PDF editor.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      <label className="block text-xs font-semibold text-[#625970]">
                        Page size
                        <select
                          value={preset}
                          onChange={(event) => {
                            setPreset(event.target.value)
                            invalidateResult()
                          }}
                          className="mt-1.5 w-full rounded-xl border border-[#e9e3f2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a98be8]"
                        >
                          {Object.keys(pageSizes).map((size) => (
                            <option key={size} value={size}>{size}</option>
                          ))}
                          <option value="Custom">Custom dimensions</option>
                        </select>
                      </label>

                      {preset === 'Custom' && (
                        <div className="grid grid-cols-[1fr_1fr_90px] gap-2">
                          <label className="text-xs font-semibold text-[#625970]">
                            Width
                            <input
                              type="number"
                              min="1"
                              step="any"
                              value={customWidth}
                              onChange={(event) => {
                                setCustomWidth(event.target.value)
                                invalidateResult()
                              }}
                              className="mt-1.5 w-full rounded-lg border border-[#e9e3f2] px-2.5 py-2 text-sm outline-none focus:border-[#a98be8]"
                            />
                          </label>
                          <label className="text-xs font-semibold text-[#625970]">
                            Height
                            <input
                              type="number"
                              min="1"
                              step="any"
                              value={customHeight}
                              onChange={(event) => {
                                setCustomHeight(event.target.value)
                                invalidateResult()
                              }}
                              className="mt-1.5 w-full rounded-lg border border-[#e9e3f2] px-2.5 py-2 text-sm outline-none focus:border-[#a98be8]"
                            />
                          </label>
                          <label className="text-xs font-semibold text-[#625970]">
                            Units
                            <select
                              value={unit}
                              onChange={(event) => {
                                setUnit(event.target.value)
                                invalidateResult()
                              }}
                              className="mt-1.5 w-full rounded-lg border border-[#e9e3f2] bg-white px-2 py-2 text-sm outline-none focus:border-[#a98be8]"
                            >
                              <option value="mm">mm</option>
                              <option value="cm">cm</option>
                              <option value="in">in</option>
                            </select>
                          </label>
                        </div>
                      )}

                      <label className="block text-xs font-semibold text-[#625970]">
                        Orientation
                        <select
                          value={orientation}
                          onChange={(event) => {
                            setOrientation(event.target.value)
                            invalidateResult()
                          }}
                          className="mt-1.5 w-full rounded-xl border border-[#e9e3f2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a98be8]"
                        >
                          <option value="portrait">Portrait</option>
                          <option value="landscape">Landscape</option>
                        </select>
                      </label>

                      <label className="block text-xs font-semibold text-[#625970]">
                        Content placement
                        <select
                          value={contentPlacement}
                          onChange={(event) => {
                            setContentPlacement(event.target.value)
                            invalidateResult()
                          }}
                          className="mt-1.5 w-full rounded-xl border border-[#e9e3f2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a98be8]"
                        >
                          <option value="fit">Fit content proportionally</option>
                          <option value="center">Center at original scale</option>
                        </select>
                      </label>

                      <div className="rounded-xl bg-[#faf8ff] p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#81788e]">Output page size</p>
                        <p className="mt-1 text-sm font-bold text-[#7041d8]">
                          {displayTargetSize || 'Enter valid dimensions'}
                        </p>
                        <p className="mt-1 text-[11px] leading-5 text-[#81788e]">
                          Fit scales content uniformly and centers it. Center keeps its original scale, which may clip content if the new page is smaller.
                        </p>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div role="alert" className="mt-4 flex gap-2 rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-700">
                      <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
                    </div>
                  )}
                  {message && !resultBytes && (
                    <div className="mt-4 flex gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> {message}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={processPDF}
                    disabled={processing || previewLoading}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7041d8] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#6032c5] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {processing ? (
                      <><Loader2 className="animate-spin" size={17} /> Processing PDF…</>
                    ) : (
                      <>{mode === 'crop' ? <Crop size={17} /> : <Expand size={17} />} Apply & preview</>
                    )}
                  </button>
                </section>

                <section className="rounded-2xl border border-[#eeeaf4] bg-white p-4">
                  <h3 className="text-sm font-bold">What happens to my file?</h3>
                  <p className="mt-2 text-xs leading-5 text-[#81788e]">
                    Processing runs in your browser. The generated document is a preview until you choose Download PDF. For page rotation, open the editor and select the pages to rotate.
                  </p>
                </section>
              </aside>
            </div>
          </>
        )}

        {error && !file && (
          <div role="alert" className="mx-auto mt-5 flex max-w-3xl gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="shrink-0" /> {error}
          </div>
        )}
      </main>
    </div>
  )
}
