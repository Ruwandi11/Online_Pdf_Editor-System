
import { useEffect, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import {
  Upload,
  Download,
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EditorPage() {
  const [file, setFile] = useState(null)
  const [pdfUrl, setPdfUrl] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(100)

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    }
  }, [pdfUrl])

  async function handleFileUpload(event) {
    const selectedFile = event.target.files?.[0]

    if (!selectedFile) return

    setError('')

    if (
      selectedFile.type !== 'application/pdf' &&
      !selectedFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please select a valid PDF file.')
      event.target.value = ''
      return
    }

    setLoading(true)

    try {
      const buffer = await selectedFile.arrayBuffer()
      const pdfDocument = await PDFDocument.load(buffer)
      const pages = pdfDocument.getPageCount()

      const newUrl = URL.createObjectURL(selectedFile)

      setFile(selectedFile)
      setPdfUrl(newUrl)
      setPageCount(pages)
      setZoom(100)
    } catch (err) {
      setError('Unable to open this PDF. Please try another file.')
      setFile(null)
      setPdfUrl(null)
      setPageCount(0)
    } finally {
      setLoading(false)
      event.target.value = ''
    }
  }

  function downloadPDF() {
    if (!pdfUrl || !file) return

    const link = document.createElement('a')
    link.href = pdfUrl
    link.download = file.name
    link.click()
  }

  function removePDF() {
    setFile(null)
    setPdfUrl(null)
    setPageCount(0)
    setError('')
    setZoom(100)
  }

  return (
    <div className="min-h-screen bg-[#f6f4fa]">

      {/* Top Navbar */}
      <header className="flex h-16 items-center justify-between border-b border-[#eeeaf4] bg-white px-5 md:px-8">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-medium text-[#81788e] hover:text-[#7041d8]"
          >
            <ArrowLeft size={18} />
            Back
          </Link>

          <div className="h-6 w-px bg-[#e9e3f0]" />

          <Link to="/" className="text-xl font-bold text-[#7041d8]">
            DocuFlow
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {file && (
            <button
              onClick={downloadPDF}
              className="flex items-center gap-2 rounded-lg bg-[#7041d8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6032c5]"
            >
              <Download size={17} />
              <span className="hidden sm:inline">Download PDF</span>
            </button>
          )}
        </div>
      </header>

      {/* Editor Heading */}
      <div className="border-b border-[#eeeaf4] bg-white px-5 py-5 md:px-8">
        <h1 className="text-xl font-bold text-[#30253e]">
          PDF Editor
        </h1>
        <p className="mt-1 text-sm text-[#81788e]">
          Upload and preview your PDF documents.
        </p>
      </div>

      {/* Main Editor */}
      <main className="mx-auto max-w-[1500px] p-4 md:p-8">

        {/* Toolbar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eeeaf4] bg-white p-3 shadow-sm">

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f1ebff] text-[#7041d8]">
              <FileText size={19} />
            </div>

            <div>
              <p className="text-sm font-semibold text-[#30253e]">
                {file ? file.name : 'No document selected'}
              </p>
              <p className="text-xs text-[#9a91a6]">
                {file ? `${pageCount} pages` : 'Upload a PDF to get started'}
              </p>
            </div>
          </div>

          {file && (
            <div className="flex items-center gap-2">

              <button
                onClick={() => setZoom(Math.max(50, zoom - 10))}
                className="rounded-lg border border-[#eeeaf4] p-2 text-[#70677c] hover:bg-[#f7f4fc]"
                title="Zoom out"
              >
                <ZoomOut size={18} />
              </button>

              <span className="min-w-12 text-center text-sm font-medium text-[#51465f]">
                {zoom}%
              </span>

              <button
                onClick={() => setZoom(Math.min(150, zoom + 10))}
                className="rounded-lg border border-[#eeeaf4] p-2 text-[#70677c] hover:bg-[#f7f4fc]"
                title="Zoom in"
              >
                <ZoomIn size={18} />
              </button>

              <button
                onClick={removePDF}
                className="ml-2 rounded-lg border border-[#eeeaf4] p-2 text-red-500 hover:bg-red-50"
                title="Close document"
              >
                <X size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Workspace */}
        <div className="grid min-h-[550px] gap-5 lg:grid-cols-[250px_1fr]">

          {/* Left Sidebar */}
          <aside className="rounded-xl border border-[#eeeaf4] bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-sm font-bold text-[#30253e]">
              Editor Tools
            </h2>

            <div className="space-y-3">

              {[
                'Add Text',
                'Highlight',
                'Draw',
                'Add Image',
                'Rotate Page',
                'Delete Page',
              ].map((tool) => (
                <button
                  key={tool}
                  disabled
                  className="flex w-full cursor-not-allowed items-center justify-between rounded-lg border border-[#f0edf5] px-4 py-3 text-sm text-[#9a91a6]"
                  title="This editing tool will be implemented later"
                >
                  {tool}
                  <span className="text-[10px]">Coming soon</span>
                </button>
              ))}

            </div>

            <div className="mt-8 rounded-xl bg-[#faf8ff] p-4">
              <p className="text-sm font-semibold text-[#7041d8]">
                Document Information
              </p>

              <div className="mt-4 space-y-3 text-xs text-[#81788e]">
                <div className="flex justify-between gap-2">
                  <span>File name</span>
                  <span className="max-w-28 truncate font-medium text-[#51465f]">
                    {file?.name || '-'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Pages</span>
                  <span className="font-medium text-[#51465f]">
                    {pageCount || '-'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>File size</span>
                  <span className="font-medium text-[#51465f]">
                    {file
                      ? `${(file.size / 1024).toFixed(1)} KB`
                      : '-'}
                  </span>
                </div>
              </div>
            </div>
          </aside>

          {/* PDF Preview Area */}
          <section className="flex min-h-[550px] flex-col items-center justify-center overflow-hidden rounded-xl border border-[#eeeaf4] bg-[#eae7f0] p-4 shadow-sm">

            {!file ? (
              <div className="w-full max-w-md rounded-2xl border-2 border-dashed border-[#d9c9f4] bg-white p-8 text-center md:p-12">

                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1ebff] text-[#7041d8]">
                  <Upload size={30} />
                </div>

                <h2 className="text-xl font-bold text-[#30253e]">
                  Upload your PDF
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#81788e]">
                  Select a PDF document from your device to preview it in the editor.
                </p>

                <label className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#7041d8] px-6 py-3 font-semibold text-white transition hover:bg-[#6032c5]">
                  <Upload size={18} />
                  Choose PDF File

                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                <p className="mt-4 text-xs text-[#a59bb3]">
                  PDF files only
                </p>

                {error && (
                  <p className="mt-4 text-sm text-red-500">{error}</p>
                )}

                {loading && (
                  <p className="mt-4 text-sm text-[#7041d8]">
                    Opening your document...
                  </p>
                )}
              </div>
            ) : (
              <div className="flex w-full flex-col items-center">

                <div className="mb-4 flex w-full items-center justify-between rounded-lg bg-white px-4 py-3 text-sm text-[#70677c]">
                  <span>PDF Preview</span>
                  <span>{pageCount} pages</span>
                </div>

                <div className="w-full overflow-auto rounded-lg bg-[#dcd8e5] p-4">
                  <iframe
                    key={pdfUrl}
                    src={`${pdfUrl}#toolbar=0&navpanes=0`}
                    title="PDF Preview"
                    className="mx-auto block h-[650px] bg-white shadow-lg"
                    style={{
                      width: `${zoom}%`,
                      minWidth: '300px',
                      maxWidth: '100%',
                    }}
                  />
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-lg bg-white px-4 py-3 text-sm text-[#81788e]">
                  <ChevronLeft size={17} />
                  <span>PDF preview</span>
                  <ChevronRight size={17} />
                </div>

              </div>
            )}

          </section>
        </div>

        {/* Bottom Note */}
        <p className="mt-5 text-center text-xs text-[#9a91a6]">
          Your PDF preview is handled in your browser. Editing tools will be added in upcoming steps.
        </p>

      </main>
    </div>
  )
}
