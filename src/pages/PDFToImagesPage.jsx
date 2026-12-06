
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  FileText,
  Upload,
  Image,
  Download,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from 'lucide-react'

GlobalWorkerOptions.workerSrc = workerUrl

export default function PDFToImagesPage() {
  const [file, setFile] = useState(null)
  const [processing, setProcessing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [images, setImages] = useState([])
  const [format, setFormat] = useState('png')
  const [quality, setQuality] = useState(0.92)
  const [scale, setScale] = useState(1.5)
  const inputRef = useRef(null)

  function handleUpload(event) {
    const selected = event.target.files?.[0]

    if (!selected) return

    if (
      selected.type !== 'application/pdf' &&
      !selected.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please select a PDF file.')
      return
    }

    setFile(selected)
    setImages([])
    setMessage('')
    setError('')
    event.target.value = ''
  }

  function downloadImage(image) {
    const link = document.createElement('a')
    link.href = image.url
    link.download = image.name
    link.click()
  }

  async function convertPDF() {
    if (!file) {
      setError('Please upload a PDF file.')
      return
    }

    setProcessing(true)
    setError('')
    setMessage('')

    const generatedImages = []

    try {
      const data = await file.arrayBuffer()
      const pdf = await getDocument({ data }).promise

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d')

        canvas.width = viewport.width
        canvas.height = viewport.height

        await page.render({
          canvasContext: context,
          viewport,
        }).promise

        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, format === 'jpg' ? 'image/jpeg' : 'image/png', quality)
        )

        if (!blob) {
          throw new Error(`Could not convert page ${pageNumber}.`)
        }

        generatedImages.push({
          name: `page-${pageNumber}.${format}`,
          url: URL.createObjectURL(blob),
        })

        canvas.width = 0
        canvas.height = 0
      }

      setImages(generatedImages)
      setMessage(`${generatedImages.length} pages converted successfully.`)
    } catch (err) {
      generatedImages.forEach((image) => URL.revokeObjectURL(image.url))
      console.error(err)
      setError(err.message || 'Unable to convert this PDF.')
    } finally {
      setProcessing(false)
    }
  }

  function clearAll() {
    images.forEach((image) => URL.revokeObjectURL(image.url))
    setImages([])
    setFile(null)
    setMessage('')
    setError('')
  }

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
              <FileText size={22} />
            </div>
            <span className="text-xl font-bold">
              Docu<span className="text-purple-600">Flow</span>
            </span>
          </Link>
          <Link to="/tools" className="text-sm text-gray-500 hover:text-purple-600">
            PDF Tools
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <Link to="/tools" className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-600">
          <ArrowLeft size={16} />
          Back to PDF Tools
        </Link>

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
            <Image size={30} />
          </div>
          <h1 className="text-3xl font-bold">PDF to Images</h1>
          <p className="mt-3 text-sm text-gray-500">
            Convert every page of your PDF into a PNG image.
          </p>
        </div>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8">
          <button
            onClick={() => inputRef.current?.click()}
            className="flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/50 p-5 hover:bg-purple-50"
          >
            <Upload size={30} className="mb-4 text-purple-600" />
            <p className="font-semibold">Upload your PDF</p>
            <p className="mt-2 text-xs text-gray-400">Choose one PDF document</p>
            <span className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white">
              Browse PDF
            </span>
          </button>

          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleUpload}
            className="hidden"
          />

          {file && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-gray-100 p-4">
              <div className="rounded-lg bg-red-50 p-3 text-red-500">
                <FileText size={22} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{file.name}</p>
                <p className="text-xs text-gray-400">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
              <button onClick={clearAll} className="p-2 text-gray-400 hover:text-red-500">
                <Trash2 size={18} />
              </button>
            </div>
          )}
          {file && (
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-semibold text-gray-500">Format
                <select value={format} onChange={(event) => setFormat(event.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm text-[#30253e]"><option value="png">PNG</option><option value="jpg">JPG</option></select>
              </label>
              <label className="text-xs font-semibold text-gray-500">Resolution
                <select value={scale} onChange={(event) => setScale(Number(event.target.value))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm text-[#30253e]"><option value="1">Standard</option><option value="1.5">High</option><option value="2">Very High</option></select>
              </label>
              <label className="text-xs font-semibold text-gray-500">JPG quality: {Math.round(quality * 100)}%
                <input type="range" min="0.4" max="1" step="0.05" value={quality} onChange={(event) => setQuality(Number(event.target.value))} className="mt-2 w-full accent-purple-600" />
              </label>
            </div>
          )}

          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {message && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={18} />
              {message}
            </div>
          )}

          <button
            onClick={convertPDF}
            disabled={!file || processing}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-4 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            <Image size={18} />
            {processing ? 'Converting pages...' : 'Convert PDF to Images'}
          </button>

          {images.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-4 font-bold">Converted Pages ({images.length})</h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {images.map((image) => (
                  <div key={image.name} className="overflow-hidden rounded-xl border border-gray-100">
                    <img src={image.url} alt={image.name} className="max-h-80 w-full bg-gray-50 object-contain" />
                    <div className="flex items-center justify-between p-3">
                      <span className="text-sm font-medium">{image.name}</span>
                      <button onClick={() => downloadImage(image)} className="rounded-lg bg-purple-50 p-2 text-purple-600 hover:bg-purple-100">
                        <Download size={17} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
