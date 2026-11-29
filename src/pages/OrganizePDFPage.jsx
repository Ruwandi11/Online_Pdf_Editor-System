
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PDFDocument } from 'pdf-lib'
import {
  FileText,
  Upload,
  Download,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Layers,
} from 'lucide-react'

export default function OrganizePDFPage() {
  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [order, setOrder] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [processing, setProcessing] = useState(false)

  async function handleUpload(event) {
    const selected = event.target.files?.[0]
    if (!selected) return

    setError('')
    setMessage('')

    try {
      if (
        selected.type !== 'application/pdf' &&
        !selected.name.toLowerCase().endsWith('.pdf')
      ) {
        throw new Error('Please select a PDF file.')
      }

      const pdf = await PDFDocument.load(await selected.arrayBuffer())
      const count = pdf.getPageCount()

      setFile(selected)
      setPageCount(count)
      setOrder(Array.from({ length: count }, (_, i) => i + 1).join(', '))
    } catch (err) {
      setFile(null)
      setPageCount(0)
      setError(err.message || 'Unable to read this PDF.')
    }

    event.target.value = ''
  }

  async function organizePDF() {
    if (!file) {
      setError('Please upload a PDF file.')
      return
    }

    setProcessing(true)
    setError('')
    setMessage('')

    try {
      const numbers = order.split(',').map((value) => Number(value.trim()))

      if (
        numbers.length !== pageCount ||
        numbers.some((number) => !Number.isInteger(number) || number < 1 || number > pageCount) ||
        new Set(numbers).size !== pageCount
      ) {
        throw new Error(`Enter every page number exactly once, from 1 to ${pageCount}.`)
      }

      const original = await PDFDocument.load(await file.arrayBuffer())
      const output = await PDFDocument.create()
      const copiedPages = await output.copyPages(
        original,
        numbers.map((number) => number - 1)
      )

      copiedPages.forEach((page) => output.addPage(page))

      const bytes = await output.save()
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = 'docuflow-organized.pdf'
      link.click()

      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage('Your organized PDF has been downloaded.')
    } catch (err) {
      setError(err.message || 'Unable to organize this PDF.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
              <FileText size={22} />
            </span>
            Docu<span className="text-purple-600">Flow</span>
          </Link>
          <Link to="/tools" className="text-sm text-gray-500 hover:text-purple-600">
            PDF Tools
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10">
        <Link to="/tools" className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-600">
          <ArrowLeft size={16} /> Back to PDF Tools
        </Link>

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
            <Layers size={30} />
          </div>
          <h1 className="text-3xl font-bold">Organize PDF Pages</h1>
          <p className="mt-3 text-sm text-gray-500">
            Rearrange your PDF pages by entering the order you want.
          </p>
        </div>

        <section className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8">
          <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/50 p-5 text-center hover:bg-purple-50">
            <Upload size={30} className="mb-3 text-purple-600" />
            <span className="font-semibold">Choose a PDF file</span>
            <span className="mt-2 text-xs text-gray-400">Select one PDF document</span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          {file && (
            <div className="mt-6 rounded-xl border border-gray-100 p-4">
              <p className="font-semibold">{file.name}</p>
              <p className="mt-1 text-xs text-gray-400">{pageCount} pages</p>

              <label className="mb-2 mt-6 block text-sm font-semibold">
                New page order
              </label>
              <input
                value={order}
                onChange={(event) => setOrder(event.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-400"
                placeholder="Example: 3, 1, 2, 4"
              />
              <p className="mt-2 text-xs text-gray-400">
                Enter every page number once, separated by commas. For example,
                3, 1, 2 moves the third page to the beginning.
              </p>
            </div>
          )}

          {error && (
            <div className="mt-5 flex gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          {message && (
            <div className="mt-5 flex gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={18} /> {message}
            </div>
          )}

          <button
            onClick={organizePDF}
            disabled={!file || processing}
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-4 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            <Download size={18} />
            {processing ? 'Organizing...' : 'Organize & Download PDF'}
          </button>
        </section>
      </main>
    </div>
  )
}
