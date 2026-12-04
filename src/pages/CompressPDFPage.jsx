import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PDFDocument } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Image,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react'

GlobalWorkerOptions.workerSrc = workerUrl

const compressionPresets = {
  low: { label: 'Low Compression', quality: 0.9, resolution: 180 },
  recommended: { label: 'Recommended Compression', quality: 0.76, resolution: 144 },
  high: { label: 'High Compression', quality: 0.55, resolution: 96 },
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function downloadFile(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function CompressPDFPage() {
  const inputRef = useRef(null)
  const previewCanvasRef = useRef(null)
  const resultRef = useRef(null)
  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [preset, setPreset] = useState('recommended')
  const [quality, setQuality] = useState(compressionPresets.recommended.quality)
  const [resolution, setResolution] = useState(
    compressionPresets.recommended.resolution
  )
  const [optimizeImages, setOptimizeImages] = useState(true)
  const [removeMetadata, setRemoveMetadata] = useState(true)
  const [confirmedFlattening, setConfirmedFlattening] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [processingPage, setProcessingPage] = useState(0)
  const [resolutionCapped, setResolutionCapped] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(
    () => () => {
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url)
    },
    []
  )

  useEffect(() => {
    if (!file) return undefined

    let cancelled = false
    let loadingTask
    let renderTask

    async function renderPreview() {
      try {
        const data = await file.arrayBuffer()
        if (cancelled) return
        loadingTask = getDocument({ data: new Uint8Array(data) })
        const pdf = await loadingTask.promise
        if (cancelled) return

        const page = await pdf.getPage(1)
        const canvas = previewCanvasRef.current
        const context = canvas?.getContext('2d', { alpha: false })
        if (!canvas || !context) {
          throw new Error('Your browser could not create the PDF preview.')
        }

        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.min(1, 520 / baseViewport.width)
        const viewport = page.getViewport({ scale })
        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        renderTask = page.render({
          canvasContext: context,
          viewport,
          background: 'rgb(255, 255, 255)',
        })
        await renderTask.promise
      } catch (previewFailure) {
        if (!cancelled) {
          console.error(previewFailure)
          setPreviewError('The first page preview could not be rendered.')
        }
      } finally {
        if (!cancelled) setPreviewLoading(false)
      }
    }

    void renderPreview()

    return () => {
      cancelled = true
      renderTask?.cancel()
      loadingTask?.destroy()
    }
  }, [file])

  function clearResult() {
    if (resultRef.current) URL.revokeObjectURL(resultRef.current.url)
    resultRef.current = null
    setResult(null)
  }

  async function handleSelectedFile(selectedFile) {
    if (!selectedFile) return
    clearResult()
    setFile(null)
    setPageCount(0)
    setPreviewLoading(false)
    setPreviewError('')
    setError('')
    setConfirmedFlattening(false)
    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = 0
      previewCanvasRef.current.height = 0
    }

    if (
      selectedFile.type !== 'application/pdf' &&
      !selectedFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please select a PDF file.')
      return
    }

    try {
      const source = await PDFDocument.load(await selectedFile.arrayBuffer())
      const count = source.getPageCount()
      if (!count) throw new Error('This PDF does not contain any pages.')
      setPageCount(count)
      setPreviewLoading(true)
      setFile(selectedFile)
    } catch (uploadFailure) {
      console.error(uploadFailure)
      setError(
        uploadFailure.message ||
          'Unable to open this PDF. It may be damaged or password-protected.'
      )
    }
  }

  function handleUpload(event) {
    const selectedFile = event.target.files?.[0]
    event.target.value = ''
    void handleSelectedFile(selectedFile)
  }

  function reset() {
    clearResult()
    setFile(null)
    setPageCount(0)
    setPreviewLoading(false)
    setPreviewError('')
    setConfirmedFlattening(false)
    setProcessingPage(0)
    setResolutionCapped(false)
    setError('')
    setPreset('recommended')
    setQuality(compressionPresets.recommended.quality)
    setResolution(compressionPresets.recommended.resolution)
    setOptimizeImages(true)
    setRemoveMetadata(true)
    if (previewCanvasRef.current) {
      previewCanvasRef.current.width = 0
      previewCanvasRef.current.height = 0
    }
  }

  function choosePreset(nextPreset) {
    const settings = compressionPresets[nextPreset]
    setPreset(nextPreset)
    setQuality(settings.quality)
    setResolution(settings.resolution)
    setError('')
    clearResult()
  }

  function changeQuality(value) {
    setQuality(Number(value))
    setPreset('custom')
    clearResult()
  }

  function changeResolution(value) {
    setResolution(Number(value))
    setPreset('custom')
    clearResult()
  }

  async function compressPDF() {
    if (!file) {
      setError('Upload a PDF before starting compression.')
      return
    }
    if (!confirmedFlattening) {
      setError('Confirm that you understand the page-flattening limitation.')
      return
    }

    setProcessing(true)
    setProcessingPage(0)
    setError('')
    clearResult()
    setResolutionCapped(false)
    let loadingTask
    let canvas
    let resolutionWasCapped = false

    try {
      const sourceBytes = new Uint8Array(await file.arrayBuffer())
      const sourceDocument = await PDFDocument.load(sourceBytes)
      loadingTask = getDocument({ data: sourceBytes.slice() })
      const renderedDocument = await loadingTask.promise
      const optimizedDocument = await PDFDocument.create()

      if (!removeMetadata) {
        const title = sourceDocument.getTitle()
        const author = sourceDocument.getAuthor()
        const subject = sourceDocument.getSubject()
        const keywords = sourceDocument.getKeywords()
        const creator = sourceDocument.getCreator()
        const producer = sourceDocument.getProducer()
        const creationDate = sourceDocument.getCreationDate()
        const modificationDate = sourceDocument.getModificationDate()

        if (title) optimizedDocument.setTitle(title)
        if (author) optimizedDocument.setAuthor(author)
        if (subject) optimizedDocument.setSubject(subject)
        if (keywords) {
          optimizedDocument.setKeywords(
            keywords.split(/[,;]+/).map((keyword) => keyword.trim()).filter(Boolean)
          )
        }
        if (creator) optimizedDocument.setCreator(creator)
        if (producer) optimizedDocument.setProducer(producer)
        if (creationDate) optimizedDocument.setCreationDate(creationDate)
        if (modificationDate) {
          optimizedDocument.setModificationDate(modificationDate)
        }
      }

      canvas = document.createElement('canvas')
      const context = canvas.getContext('2d', { alpha: false })
      if (!context) throw new Error('Your browser could not create a render canvas.')

      for (let pageNumber = 1; pageNumber <= renderedDocument.numPages; pageNumber += 1) {
        setProcessingPage(pageNumber)
        const sourcePage = await renderedDocument.getPage(pageNumber)
        const baseViewport = sourcePage.getViewport({ scale: 1 })
        const targetScale = resolution / 72
        const maxPixels = 16_000_000
        const pixelLimitScale = Math.sqrt(
          maxPixels / (baseViewport.width * baseViewport.height)
        )
        const scale = Math.min(targetScale, pixelLimitScale)
        if (scale < targetScale) resolutionWasCapped = true
        const viewport = sourcePage.getViewport({ scale })
        canvas.width = Math.max(1, Math.ceil(viewport.width))
        canvas.height = Math.max(1, Math.ceil(viewport.height))
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)

        await sourcePage.render({
          canvasContext: context,
          viewport,
          background: 'rgb(255, 255, 255)',
        }).promise

        const imageBlob = await new Promise((resolve) => {
          canvas.toBlob(
            resolve,
            optimizeImages ? 'image/jpeg' : 'image/png',
            optimizeImages ? quality : undefined
          )
        })
        if (!imageBlob) {
          throw new Error(`Could not optimize page ${pageNumber}.`)
        }

        const imageBytes = await imageBlob.arrayBuffer()
        const embeddedImage = optimizeImages
          ? await optimizedDocument.embedJpg(imageBytes)
          : await optimizedDocument.embedPng(imageBytes)
        const outputPage = optimizedDocument.addPage([
          baseViewport.width,
          baseViewport.height,
        ])
        outputPage.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: baseViewport.width,
          height: baseViewport.height,
        })
        await sourcePage.cleanup()
        canvas.width = 0
        canvas.height = 0
      }

      const outputBytes = await optimizedDocument.save({
        addDefaultPage: false,
        useObjectStreams: true,
      })
      const outputBlob = new Blob([outputBytes], { type: 'application/pdf' })
      const outputUrl = URL.createObjectURL(outputBlob)
      const nextResult = { url: outputUrl, size: outputBlob.size }
      resultRef.current = nextResult
      setResult(nextResult)
      setResolutionCapped(resolutionWasCapped)
    } catch (processingFailure) {
      console.error(processingFailure)
      setError(
        processingFailure.message ||
          'Unable to compress this PDF in your browser. Try a smaller document or lower resolution.'
      )
    } finally {
      if (canvas) {
        canvas.width = 0
        canvas.height = 0
        canvas.remove()
      }
      loadingTask?.destroy()
      setProcessing(false)
      setProcessingPage(0)
    }
  }

  const resultDifference = result ? file.size - result.size : 0
  const reductionPercentage = result
    ? (resultDifference / file.size) * 100
    : 0
  const resultIsSmaller = result && result.size < file.size
  const resultIsLarger = result && result.size > file.size
  const selectedPresetLabel =
    preset === 'custom' ? 'Custom settings' : compressionPresets[preset].label

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <header className="border-b border-[#eeeaf4] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7041d8] text-white">
              <FileText size={22} />
            </span>
            <span className="text-xl font-bold tracking-tight">
              Docu<span className="text-[#7041d8]">Flow</span>
            </span>
          </Link>
          <Link
            to="/tools"
            className="text-sm font-semibold text-[#716782] hover:text-[#7041d8]"
          >
            PDF Tools
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
        <Link
          to="/tools"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#716782] hover:text-[#7041d8]"
        >
          <ArrowLeft size={16} />
          Back to Tools Hub
        </Link>

        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#7041d8]">
            Optimize PDF
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#251b37] sm:text-4xl">
            Compress PDF
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#766d84] sm:text-base">
            Re-render pages locally as optimized images, then compare the real
            file sizes before choosing what to download.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
          <section className="rounded-2xl border border-[#eeeaf4] bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#30253e]">1. Choose a PDF</h2>
                <p className="mt-1 text-sm text-[#81788e]">
                  Your file stays in this browser.
                </p>
              </div>
              {file && (
                <button
                  type="button"
                  onClick={reset}
                  disabled={processing}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#7041d8] hover:bg-[#f5f0ff] disabled:opacity-50"
                >
                  <RotateCcw size={16} />
                  Reset
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => !processing && inputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                if (!processing) void handleSelectedFile(event.dataTransfer.files[0])
              }}
              className="flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d6c6f4] bg-[#fbf9ff] px-5 py-8 text-center transition hover:border-[#8c66df] hover:bg-[#f7f2ff] disabled:cursor-not-allowed"
              disabled={processing}
            >
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#eee6ff] text-[#7041d8]">
                <Upload size={23} />
              </span>
              <span className="font-semibold text-[#30253e]">
                {file ? 'Choose a different PDF' : 'Drop a PDF here or browse'}
              </span>
              <span className="mt-1 text-xs text-[#81788e]">PDF files only</span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleUpload}
              className="hidden"
              disabled={processing}
            />

            {file && (
              <div className="mt-5 grid gap-4 rounded-xl border border-[#eeeaf4] bg-[#fcfbfe] p-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                <div className="min-w-0">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500">
                      <FileText size={21} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#30253e]">
                        {file.name}
                      </p>
                      <p className="mt-1 text-xs text-[#81788e]">
                        {formatBytes(file.size)} · {pageCount}{' '}
                        {pageCount === 1 ? 'page' : 'pages'}
                      </p>
                    </div>
                  </div>
                  {previewError && (
                    <p className="mt-3 text-xs text-amber-700">{previewError}</p>
                  )}
                  {previewLoading && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-[#7041d8]">
                      <Loader2 size={14} className="animate-spin" />
                      Rendering first page preview…
                    </p>
                  )}
                </div>
                <div className="flex min-h-36 items-center justify-center overflow-hidden rounded-lg bg-[#f2eff7] p-2">
                  <canvas
                    ref={previewCanvasRef}
                    aria-label="Preview of the first PDF page"
                    className="max-h-52 max-w-full object-contain shadow-sm"
                  />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <div className="mt-7 border-t border-[#eeeaf4] pt-6">
              <h2 className="text-lg font-bold text-[#30253e]">
                2. Set compression level
              </h2>
              <p className="mt-1 text-sm text-[#81788e]">
                Presets control the render resolution and JPEG quality.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {Object.entries(compressionPresets).map(([key, options]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={preset === key}
                    disabled={processing}
                    onClick={() => choosePreset(key)}
                    className={`rounded-xl border p-4 text-left transition disabled:opacity-50 ${
                      preset === key
                        ? 'border-[#7041d8] bg-[#f7f2ff] ring-2 ring-[#7041d8]/10'
                        : 'border-[#eeeaf4] hover:border-[#c5b2eb]'
                    }`}
                  >
                    <span className="block text-sm font-bold text-[#30253e]">
                      {options.label}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#81788e]">
                      {key === 'low'
                        ? 'Higher visual quality; gentler size reduction.'
                        : key === 'high'
                          ? 'Smaller output; more visible quality loss.'
                          : 'A practical balance of size and quality.'}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs font-medium text-[#7041d8]">
                Selected: {selectedPresetLabel}
              </p>
            </div>

            <details className="mt-5 rounded-xl border border-[#eeeaf4] p-4">
              <summary className="cursor-pointer text-sm font-bold text-[#453a53]">
                Advanced image and metadata options
              </summary>
              <div className="mt-4 space-y-5">
                <label className="flex items-start gap-3 text-sm text-[#51465f]">
                  <input
                    type="checkbox"
                    checked={optimizeImages}
                    disabled={processing}
                    onChange={(event) => {
                      setOptimizeImages(event.target.checked)
                      clearResult()
                    }}
                    className="mt-0.5 accent-[#7041d8]"
                  />
                  <span>
                    <span className="block font-semibold">Optimize page images</span>
                    <span className="mt-1 block text-xs leading-5 text-[#81788e]">
                      Use JPEG compression. Turn off to embed lossless PNG pages
                      instead (often larger).
                    </span>
                  </span>
                </label>

                <label className="block text-sm font-semibold text-[#51465f]">
                  Image quality: {Math.round(quality * 100)}%
                  <input
                    type="range"
                    min="45"
                    max="95"
                    step="1"
                    value={Math.round(quality * 100)}
                    disabled={processing || !optimizeImages}
                    onChange={(event) => changeQuality(Number(event.target.value) / 100)}
                    className="mt-2 block w-full accent-[#7041d8]"
                  />
                </label>

                <label className="block text-sm font-semibold text-[#51465f]">
                  Page image resolution
                  <select
                    value={resolution}
                    disabled={processing}
                    onChange={(event) => changeResolution(event.target.value)}
                    className="mt-2 block w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c66df] focus:ring-2 focus:ring-[#7041d8]/10"
                  >
                    {[72, 96, 120, 144, 180, 240].map((dpi) => (
                      <option key={dpi} value={dpi}>
                        {dpi} DPI
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-start gap-3 text-sm text-[#51465f]">
                  <input
                    type="checkbox"
                    checked={removeMetadata}
                    disabled={processing}
                    onChange={(event) => {
                      setRemoveMetadata(event.target.checked)
                      clearResult()
                    }}
                    className="mt-0.5 accent-[#7041d8]"
                  />
                  <span>
                    <span className="block font-semibold">
                      Remove source document metadata
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#81788e]">
                      Do not copy the title, author, subject, keywords, creator
                      or source dates into the output.
                    </span>
                  </span>
                </label>
              </div>
            </details>

            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <Image size={19} className="mt-0.5 shrink-0 text-amber-700" />
                <p className="text-xs leading-5 text-amber-900 sm:text-sm">
                  Compression recreates each page as an image. This can remove
                  selectable text, links, forms, annotations, signatures, layers
                  and accessibility structure. Your original PDF is never changed.
                </p>
              </div>
              <label className="mt-3 flex items-start gap-2.5 text-xs font-semibold leading-5 text-amber-950 sm:text-sm">
                <input
                  type="checkbox"
                  checked={confirmedFlattening}
                  disabled={processing || !file}
                  onChange={(event) => {
                    setConfirmedFlattening(event.target.checked)
                    setError('')
                  }}
                  className="mt-1 accent-[#7041d8]"
                />
                I understand that the compressed PDF will have flattened pages.
              </label>
            </div>

            <button
              type="button"
              onClick={compressPDF}
              disabled={!file || !confirmedFlattening || processing}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7041d8] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#5d31c0] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Processing page {processingPage} of {pageCount}…
                </>
              ) : (
                <>
                  <Image size={18} />
                  Compress PDF
                </>
              )}
            </button>
            {processing && (
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-[#eeeaf4]"
                role="progressbar"
                aria-label="PDF compression progress"
                aria-valuemin={0}
                aria-valuemax={pageCount}
                aria-valuenow={processingPage}
              >
                <div
                  className="h-full rounded-full bg-[#8c66df] transition-all"
                  style={{
                    width: `${pageCount ? (processingPage / pageCount) * 100 : 0}%`,
                  }}
                />
              </div>
            )}
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#eeeaf4] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-[#30253e]">3. Compare results</h2>
              {!result && !processing && (
                <div className="mt-5 rounded-xl bg-[#faf9fc] p-5 text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0e9ff] text-[#7041d8]">
                    <FileText size={21} />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-[#51465f]">
                    Your size comparison will appear here.
                  </p>
                </div>
              )}
              {processing && (
                <p className="mt-5 flex items-center gap-2 text-sm text-[#7041d8]" aria-live="polite">
                  <Loader2 size={16} className="animate-spin" />
                  Rendering page {processingPage} of {pageCount}.
                </p>
              )}
              {result && file && (
                <>
                  <div
                    className={`mt-5 rounded-xl p-4 ${
                      resultIsSmaller
                        ? 'bg-green-50 text-green-800'
                        : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      {resultIsSmaller ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <AlertCircle size={18} />
                      )}
                      {resultIsSmaller
                        ? `Reduced by ${reductionPercentage.toFixed(2)}%`
                        : resultIsLarger
                          ? 'Output is larger than the original'
                          : 'No size reduction'}
                    </div>
                    <p className="mt-1 text-xs leading-5">
                      {resultIsSmaller
                        ? `${formatBytes(resultDifference)} saved.`
                        : resultIsLarger
                          ? `The output is ${formatBytes(-resultDifference)} larger. Keep the original if you prefer the smaller file.`
                          : 'The processed file has the same size as the original.'}
                    </p>
                  </div>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#81788e]">Original size</dt>
                      <dd className="font-semibold">{formatBytes(file.size)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#81788e]">Processed size</dt>
                      <dd className="font-semibold">{formatBytes(result.size)}</dd>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-[#eeeaf4] pt-3">
                      <dt className="text-[#81788e]">
                        {resultDifference >= 0 ? 'Space saved' : 'Size increase'}
                      </dt>
                      <dd className="font-bold">
                        {formatBytes(Math.abs(resultDifference))} (
                        {Math.abs(reductionPercentage).toFixed(2)}%)
                      </dd>
                    </div>
                  </dl>
                  {resolutionCapped && (
                    <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                      One or more unusually large pages were rendered below the
                      selected DPI to stay within browser canvas limits.
                    </p>
                  )}
                  <div className="mt-5 space-y-2">
                    {resultIsSmaller && (
                      <a
                        href={result.url}
                        download={`${file.name.replace(/\.pdf$/i, '')}-compressed.pdf`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7041d8] px-4 py-3 text-sm font-bold text-white hover:bg-[#5d31c0]"
                      >
                        <Download size={17} />
                        Download compressed PDF
                      </a>
                    )}
                    {resultIsLarger && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadFile(file, file.name.replace(/\.pdf$/i, '-original.pdf'))
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7041d8] px-4 py-3 text-sm font-bold text-white hover:bg-[#5d31c0]"
                      >
                        <Download size={17} />
                        Keep original (recommended)
                      </button>
                    )}
                    {!resultIsSmaller && (
                      <a
                        href={result.url}
                        download={`${file.name.replace(/\.pdf$/i, '')}-processed.pdf`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e6e0ed] px-4 py-3 text-sm font-semibold text-[#51465f] hover:bg-[#faf9fc]"
                      >
                        <Download size={17} />
                        Download processed PDF anyway
                      </a>
                    )}
                  </div>
                </>
              )}
            </section>

            <div className="flex items-start gap-3 rounded-2xl border border-[#e7dcfa] bg-[#f7f2ff] p-5">
              <ShieldCheck size={21} className="mt-0.5 shrink-0 text-[#7041d8]" />
              <div>
                <h3 className="text-sm font-bold text-[#453a53]">
                  Private browser processing
                </h3>
                <p className="mt-1 text-xs leading-5 text-[#766d84]">
                  Pages are rendered and rebuilt on your device. The source file
                  is not sent to a DocuFlow server.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
