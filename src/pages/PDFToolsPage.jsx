
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PDFDocument, degrees } from 'pdf-lib'
import {
  FileText,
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
} from 'lucide-react'

export default function PDFToolsPage() {
  const [activeTool, setActiveTool] = useState('merge')
  const [files, setFiles] = useState([])
  const [pageRange, setPageRange] = useState('1')
  const [rotation, setRotation] = useState('90')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)
  const fileInputRef = useRef(null)

  function handleFiles(event) {
    const selected = Array.from(event.target.files || [])
    const validFiles = selected.filter(
      (file) =>
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf')
    )

    if (validFiles.length !== selected.length) {
      setError('Only PDF files are supported.')
    } else {
      setError('')
    }

    setFiles((previous) => [...previous, ...validFiles])
    setMessage('')
    event.target.value = ''
  }

  function removeFile(index) {
    setFiles((previous) => previous.filter((_, i) => i !== index))
    setMessage('')
    setError('')
  }

  function clearFiles() {
    setFiles([])
    setMessage('')
    setError('')
  }

  function downloadPDF(bytes, filename) {
    const blob = new Blob([bytes], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = filename
    link.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function mergePDFs() {
    if (files.length < 2) {
      setError('Please upload at least two PDF files to merge.')
      return
    }

    const mergedPDF = await PDFDocument.create()

    for (const file of files) {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes)
      const pages = await mergedPDF.copyPages(pdf, pdf.getPageIndices())

      pages.forEach((page) => mergedPDF.addPage(page))
    }

    const result = await mergedPDF.save()
    downloadPDF(result, 'docuflow-merged.pdf')
    setMessage('PDF files merged successfully. Your download has started.')
  }

  function parsePageRange(value, totalPages) {
    const pages = new Set()
    const parts = value.split(',').map((part) => part.trim())

    for (const part of parts) {
      if (!part) continue

      const range = part.split('-').map((item) => item.trim())

      if (range.length === 1) {
        const page = Number(range[0])

        if (!Number.isInteger(page) || page < 1 || page > totalPages) {
          throw new Error(`Page ${range[0]} is not valid. PDF has ${totalPages} pages.`)
        }

        pages.add(page - 1)
      } else if (range.length === 2) {
        const start = Number(range[0])
        const end = Number(range[1])

        if (
          !Number.isInteger(start) ||
          !Number.isInteger(end) ||
          start < 1 ||
          end > totalPages ||
          start > end
        ) {
          throw new Error('Please enter a valid page range.')
        }

        for (let page = start; page <= end; page++) {
          pages.add(page - 1)
        }
      } else {
        throw new Error('Invalid page range format.')
      }
    }

    if (pages.size === 0) {
      throw new Error('Please enter the pages you want to extract.')
    }

    return [...pages].sort((a, b) => a - b)
  }

  async function splitPDF() {
    if (files.length !== 1) {
      setError('Please upload exactly one PDF file to split.')
      return
    }

    const bytes = await files[0].arrayBuffer()
    const originalPDF = await PDFDocument.load(bytes)
    const selectedPages = parsePageRange(pageRange, originalPDF.getPageCount())

    const newPDF = await PDFDocument.create()
    const copiedPages = await newPDF.copyPages(originalPDF, selectedPages)

    copiedPages.forEach((page) => newPDF.addPage(page))

    const result = await newPDF.save()
    downloadPDF(result, 'docuflow-split.pdf')
    setMessage(`${selectedPages.length} page(s) extracted successfully.`)
  }

  async function rotatePDF() {
    if (files.length !== 1) {
      setError('Please upload exactly one PDF file to rotate.')
      return
    }

    const bytes = await files[0].arrayBuffer()
    const pdf = await PDFDocument.load(bytes)
    const pages = pdf.getPages()
    const angle = Number(rotation)

    pages.forEach((page) => {
      page.setRotation(degrees((page.getRotation().angle + angle) % 360))
    })

    const result = await pdf.save()
    downloadPDF(result, 'docuflow-rotated.pdf')
    setMessage(`All ${pages.length} pages rotated successfully.`)
  }

  async function processPDF() {
    setError('')
    setMessage('')
    setProcessing(true)

    try {
      if (activeTool === 'merge') {
        await mergePDFs()
      } else if (activeTool === 'split') {
        await splitPDF()
      } else {
        await rotatePDF()
      }
    } catch (err) {
      console.error(err)
      setError(err.message || 'Something went wrong while processing the PDF.')
    } finally {
      setProcessing(false)
    }
  }

  const tools = [
    { id: 'merge', name: 'Merge PDF', description: 'Combine multiple PDFs into one file.', icon: Merge },
    { id: 'split', name: 'Split PDF', description: 'Extract selected pages from a PDF.', icon: Scissors },
    { id: 'rotate', name: 'Rotate PDF', description: 'Rotate all pages of a PDF.', icon: RotateCw },
  ]

  const needsMultiple = activeTool === 'merge'

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
              <FileText size={22} />
            </div>
            <span className="text-xl font-bold">
              Docu<span className="text-purple-600">Flow</span>
            </span>
          </Link>
          <Link to="/dashboard" className="text-sm font-medium text-gray-500 hover:text-purple-600">
            Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <Link to="/tools" className="mb-5 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-600">
          <ArrowLeft size={16} />
          Back to PDF Tools
        </Link>

        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-4 py-2 text-xs font-semibold text-purple-600">
            <ShieldCheck size={15} />
            Browser-based PDF processing
          </span>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">PDF Tools</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-500">
            Merge, split and rotate your PDF documents directly in your browser.
          </p>
        </div>

        {/* Tool selection */}
        <div className="mb-7 grid gap-4 md:grid-cols-3">
          {tools.map((tool) => {
            const Icon = tool.icon
            return (
              <button
                key={tool.id}
                onClick={() => {
                  setActiveTool(tool.id)
                  setFiles([])
                  setMessage('')
                  setError('')
                }}
                className={`rounded-2xl border p-5 text-left transition ${
                  activeTool === tool.id
                    ? 'border-purple-400 bg-purple-50 ring-2 ring-purple-100'
                    : 'border-gray-100 bg-white hover:border-purple-200'
                }`}
              >
                <div className="mb-4 inline-flex rounded-xl bg-white p-3 text-purple-600 shadow-sm">
                  <Icon size={23} />
                </div>
                <h2 className="font-bold">{tool.name}</h2>
                <p className="mt-2 text-xs leading-5 text-gray-500">{tool.description}</p>
              </button>
            )
          })}
        </div>

        {/* Workspace */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold">
              {tools.find((tool) => tool.id === activeTool)?.name}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {activeTool === 'merge'
                ? 'Select two or more PDF files. They will be combined in the order shown below.'
                : activeTool === 'split'
                  ? 'Select one PDF and enter the page numbers you want to extract.'
                  : 'Select one PDF and choose the rotation angle for all its pages.'}
            </p>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-48 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/50 px-4 text-center transition hover:border-purple-400 hover:bg-purple-50"
          >
            <div className="mb-4 rounded-2xl bg-white p-4 text-purple-600 shadow-sm">
              <Upload size={28} />
            </div>
            <p className="font-semibold">Click to upload PDF files</p>
            <p className="mt-2 text-xs text-gray-400">
              {needsMultiple ? 'You can select multiple PDF files' : 'Select one PDF file'}
            </p>
            <span className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white">
              Browse Files
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple={needsMultiple}
            onChange={handleFiles}
            className="hidden"
          />

          {/* Selected files */}
          {files.length > 0 && (
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold">Selected Files ({files.length})</h3>
                <button onClick={clearFiles} className="text-xs font-medium text-red-500 hover:text-red-700">
                  Clear all
                </button>
              </div>

              <div className="space-y-3">
                {files.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="flex items-center gap-3 rounded-xl border border-gray-100 p-4">
                    <div className="rounded-lg bg-red-50 p-3 text-red-500">
                      <FileText size={21} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{file.name}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                    <button onClick={() => removeFile(index)} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500" title="Remove file">
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Split settings */}
          {activeTool === 'split' && (
            <div className="mt-6 rounded-xl bg-gray-50 p-5">
              <label className="mb-2 block text-sm font-semibold">Pages to extract</label>
              <input
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
                placeholder="Example: 1, 3-5, 8"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-purple-400"
              />
              <p className="mt-2 text-xs text-gray-400">
                Example: 1, 3-5 extracts page 1 and pages 3 to 5.
              </p>
            </div>
          )}

          {/* Rotation settings */}
          {activeTool === 'rotate' && (
            <div className="mt-6 rounded-xl bg-gray-50 p-5">
              <label className="mb-3 block text-sm font-semibold">Rotation angle</label>
              <div className="grid grid-cols-3 gap-3">
                {['90', '180', '270'].map((angle) => (
                  <button
                    key={angle}
                    onClick={() => setRotation(angle)}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
                      rotation === angle
                        ? 'border-purple-400 bg-purple-50 text-purple-600'
                        : 'border-gray-200 bg-white text-gray-500'
                    }`}
                  >
                    {angle}°
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          {message && (
            <div className="mt-5 flex items-start gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={18} className="shrink-0" />
              {message}
            </div>
          )}

          <button
            onClick={processPDF}
            disabled={processing || files.length === 0}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-4 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? 'Processing PDF...' : (
              <>
                <Download size={18} />
                {activeTool === 'merge'
                  ? 'Merge & Download PDF'
                  : activeTool === 'split'
                    ? 'Split & Download PDF'
                    : 'Rotate & Download PDF'}
              </>
            )}
          </button>

          <p className="mt-4 text-center text-xs text-gray-400">
            Your selected files are processed locally in this browser.
          </p>
        </section>
      </main>
    </div>
  )
}
