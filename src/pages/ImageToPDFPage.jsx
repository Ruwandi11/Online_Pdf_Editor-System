
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PDFDocument } from 'pdf-lib'
import {
  FileText,
  Upload,
  Image,
  Download,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

export default function ImageToPDFPage() {
  const [files, setFiles] = useState([])
  const [processing, setProcessing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pageSize, setPageSize] = useState('A4')
  const [orientation, setOrientation] = useState('portrait')
  const inputRef = useRef(null)

  function handleUpload(event) {
    const selected = Array.from(event.target.files || [])
    const valid = selected.filter((file) =>
      ['image/jpeg', 'image/png'].includes(file.type)
    )

    if (valid.length !== selected.length) {
      setError('Please select JPG or PNG images only.')
    } else {
      setError('')
    }

    setFiles((previous) => [...previous, ...valid])
    setMessage('')
    event.target.value = ''
  }

  function removeFile(index) {
    setFiles((previous) => previous.filter((_, i) => i !== index))
  }

  function moveFile(index, direction) {
    setFiles((previous) => {
      const nextIndex = index + direction
      if (nextIndex < 0 || nextIndex >= previous.length) return previous
      const next = [...previous]
      ;[next[index], next[nextIndex]] = [next[nextIndex], next[index]]
      return next
    })
  }

  async function convertImages() {
    if (files.length === 0) {
      setError('Please upload at least one image.')
      return
    }

    setProcessing(true)
    setError('')
    setMessage('')

    try {
      const pdf = await PDFDocument.create()

      for (const file of files) {
        const bytes = await file.arrayBuffer()
        const image = file.type === 'image/png'
          ? await pdf.embedPng(bytes)
          : await pdf.embedJpg(bytes)

        const sizes = {
          A4: [595.28, 841.89],
          Letter: [612, 792],
          A3: [841.89, 1190.55],
        }
        let [width, height] = sizes[pageSize]
        if (orientation === 'landscape') [width, height] = [height, width]
        const page = pdf.addPage([width, height])
        const margin = 24
        const scale = Math.min((width - margin * 2) / image.width, (height - margin * 2) / image.height)
        const drawnWidth = image.width * scale
        const drawnHeight = image.height * scale
        page.drawImage(image, {
          x: (width - drawnWidth) / 2,
          y: (height - drawnHeight) / 2,
          width: drawnWidth,
          height: drawnHeight,
        })
      }

      const pdfBytes = await pdf.save()
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = 'docuflow-images.pdf'
      link.click()

      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage(`${files.length} image(s) converted into PDF successfully.`)
    } catch (err) {
      console.error(err)
      setError('Unable to convert images. Please try different JPG or PNG files.')
    } finally {
      setProcessing(false)
    }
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

      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link to="/tools" className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-600">
          <ArrowLeft size={16} />
          Back to PDF Tools
        </Link>

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
            <Image size={30} />
          </div>
          <h1 className="text-3xl font-bold">Image to PDF</h1>
          <p className="mt-3 text-sm text-gray-500">
            Convert your JPG and PNG images into a single PDF document.
          </p>
        </div>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8">
          <button
            onClick={() => inputRef.current?.click()}
            className="flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/50 p-5 text-center hover:bg-purple-50"
          >
            <Upload size={30} className="mb-4 text-purple-600" />
            <p className="font-semibold">Upload your images</p>
            <p className="mt-2 text-xs text-gray-400">JPG and PNG formats supported</p>
            <span className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white">
              Browse Images
            </span>
          </button>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png"
            multiple
            onChange={handleUpload}
            className="hidden"
          />

          {files.length > 0 && (
            <div className="mt-7">
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-gray-500">Page size
                  <select value={pageSize} onChange={(event) => setPageSize(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-[#30253e]">
                    <option>A4</option><option>Letter</option><option>A3</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-gray-500">Orientation
                  <select value={orientation} onChange={(event) => setOrientation(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-[#30253e]">
                    <option value="portrait">Portrait</option><option value="landscape">Landscape</option>
                  </select>
                </label>
              </div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Selected Images ({files.length})</h2>
                <button
                  onClick={() => setFiles([])}
                  className="text-xs font-medium text-red-500"
                >
                  Clear all
                </button>
              </div>

              <div className="space-y-3">
                {files.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
                    <div className="rounded-lg bg-purple-50 p-3 text-purple-600">
                      <Image size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{file.name}</p>
                      <p className="text-xs text-gray-400">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <button
                      onClick={() => removeFile(index)}
                      className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="flex flex-col gap-1">
                      <button aria-label={`Move ${file.name} up`} disabled={index === 0} onClick={() => moveFile(index, -1)} className="rounded px-2 text-xs text-gray-400 disabled:opacity-30">▲</button>
                      <button aria-label={`Move ${file.name} down`} disabled={index === files.length - 1} onClick={() => moveFile(index, 1)} className="rounded px-2 text-xs text-gray-400 disabled:opacity-30">▼</button>
                    </div>
                  </div>
                ))}
              </div>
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
            onClick={convertImages}
            disabled={processing || files.length === 0}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-4 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            <Download size={18} />
            {processing ? 'Converting...' : 'Convert & Download PDF'}
          </button>

          <p className="mt-4 text-center text-xs text-gray-400">
            Images are processed locally in your browser.
          </p>
        </section>
      </main>
    </div>
  )
}
