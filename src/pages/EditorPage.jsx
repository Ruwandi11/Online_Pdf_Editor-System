
import { useEffect, useState } from 'react'
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib'
import {
  Upload,
  Download,
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ArrowLeft,
  X,
  Type,
  Highlighter,
  Pencil,
  ImagePlus,
  Trash2,
  Loader2,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const editorTools = [
  { id: 'text', name: 'Add Text', icon: Type },
  { id: 'highlight', name: 'Highlight', icon: Highlighter },
  { id: 'draw', name: 'Draw', icon: Pencil },
  { id: 'image', name: 'Add Image', icon: ImagePlus },
  { id: 'rotate', name: 'Rotate Page', icon: RotateCw },
  { id: 'delete', name: 'Delete Page', icon: Trash2 },
]

function getColor(hex) {
  const value = hex.replace('#', '')
  const r = parseInt(value.substring(0, 2), 16) / 255
  const g = parseInt(value.substring(2, 4), 16) / 255
  const b = parseInt(value.substring(4, 6), 16) / 255

  return rgb(r, g, b)
}

export default function EditorPage() {
  const [file, setFile] = useState(null)
  const [pdfBytes, setPdfBytes] = useState(null)
  const [pdfUrl, setPdfUrl] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [zoom, setZoom] = useState(100)

  const [activeTool, setActiveTool] = useState('text')
  const [textValue, setTextValue] = useState('Your text here')
  const [fontSize, setFontSize] = useState(18)
  const [selectedColor, setSelectedColor] = useState('#7041d8')

  const [imageFile, setImageFile] = useState(null)

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl)
    }
  }, [pdfUrl])

  async function updatePreview(document, originalFile) {
    const savedBytes = await document.save()
    const newBytes = new Uint8Array(savedBytes)
    const blob = new Blob([newBytes], { type: 'application/pdf' })
    const newUrl = URL.createObjectURL(blob)

    setPdfBytes(newBytes)
    setPdfUrl(newUrl)
    setPageCount(document.getPageCount())
    setFile(originalFile)

    return newBytes
  }

  async function handleFileUpload(event) {
    const selectedFile = event.target.files?.[0]

    if (!selectedFile) return

    setError('')
    setSuccess('')
    setLoading(true)

    if (
      selectedFile.type !== 'application/pdf' &&
      !selectedFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please select a valid PDF file.')
      setLoading(false)
      event.target.value = ''
      return
    }

    try {
      const buffer = await selectedFile.arrayBuffer()
      const document = await PDFDocument.load(buffer)

      const newBytes = new Uint8Array(buffer)
      const blob = new Blob([newBytes], { type: 'application/pdf' })
      const newUrl = URL.createObjectURL(blob)

      setFile(selectedFile)
      setPdfBytes(newBytes)
      setPdfUrl(newUrl)
      setPageCount(document.getPageCount())
      setCurrentPage(1)
      setZoom(100)
      setSuccess('PDF uploaded successfully.')
    } catch {
      setError('Unable to open this PDF. Please try another file.')
    } finally {
      setLoading(false)
      event.target.value = ''
    }
  }

  function removePDF() {
    setFile(null)
    setPdfBytes(null)
    setPdfUrl(null)
    setPageCount(0)
    setCurrentPage(1)
    setError('')
    setSuccess('')
    setZoom(100)
  }

  function downloadPDF() {
    if (!pdfUrl || !file) return

    const link = document.createElement('a')
    link.href = pdfUrl
    link.download = `edited-${file.name}`
    link.click()
  }

  async function runPDFAction(action) {
    if (!pdfBytes || !file) {
      setError('Please upload a PDF first.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const document = await PDFDocument.load(pdfBytes)
      const pages = document.getPages()
      const pageIndex = currentPage - 1
      const page = pages[pageIndex]

      if (!page) {
        throw new Error('Selected page was not found.')
      }

      const { width, height } = page.getSize()

      if (action === 'text') {
        if (!textValue.trim()) {
          throw new Error('Please enter some text first.')
        }

        const font = await document.embedFont(StandardFonts.Helvetica)

        page.drawText(textValue, {
          x: 50,
          y: height - 100,
          size: Number(fontSize),
          font,
          color: getColor(selectedColor),
        })

        await updatePreview(document, file)
        setSuccess('Text added to the selected page.')
      }

      else if (action === 'highlight') {
        page.drawRectangle({
          x: 50,
          y: height - 130,
          width: Math.min(250, width - 100),
          height: 28,
          color: rgb(1, 0.9, 0.2),
          opacity: 0.4,
          borderWidth: 0,
        })

        await updatePreview(document, file)
        setSuccess('Highlight added to the selected page.')
      }

      else if (action === 'draw') {
        page.drawLine({
          start: { x: 50, y: height - 160 },
          end: { x: Math.min(300, width - 30), y: height - 160 },
          thickness: 3,
          color: getColor(selectedColor),
        })

        await updatePreview(document, file)
        setSuccess('Drawing added to the selected page.')
      }

      else if (action === 'rotate') {
        const currentRotation = page.getRotation().angle

        page.setRotation(
          degrees((currentRotation + 90) % 360)
        )

        await updatePreview(document, file)
        setSuccess('Selected page rotated by 90 degrees.')
      }

      else if (action === 'delete') {
        if (pages.length <= 1) {
          throw new Error('A PDF must contain at least one page.')
        }

        document.removePage(pageIndex)

        const newCount = document.getPageCount()
        setCurrentPage(Math.min(currentPage, newCount))

        await updatePreview(document, file)
        setSuccess('Selected page deleted successfully.')
      }

    } catch (err) {
      setError(err.message || 'Something went wrong while editing the PDF.')
    } finally {
      setLoading(false)
    }
  }

  async function handleAddImage() {
    if (!pdfBytes || !file) {
      setError('Please upload a PDF first.')
      return
    }

    if (!imageFile) {
      setError('Please choose a JPG or PNG image.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const document = await PDFDocument.load(pdfBytes)
      const page = document.getPages()[currentPage - 1]

      if (!page) {
        throw new Error('Selected page was not found.')
      }

      const imageBytes = await imageFile.arrayBuffer()
      const imageName = imageFile.name.toLowerCase()

      let image

      if (imageFile.type === 'image/png' || imageName.endsWith('.png')) {
        image = await document.embedPng(imageBytes)
      } else if (
        imageFile.type === 'image/jpeg' ||
        imageFile.type === 'image/jpg' ||
        imageName.endsWith('.jpg') ||
        imageName.endsWith('.jpeg')
      ) {
        image = await document.embedJpg(imageBytes)
      } else {
        throw new Error('Only JPG and PNG images are supported.')
      }

      const { width, height } = page.getSize()

      const scale = Math.min(
        180 / image.width,
        140 / image.height,
        1
      )

      page.drawImage(image, {
        x: 50,
        y: height - image.height * scale - 100,
        width: image.width * scale,
        height: image.height * scale,
      })

      await updatePreview(document, file)

      setImageFile(null)
      setSuccess('Image added to the selected page.')
    } catch (err) {
      setError(err.message || 'Unable to add this image.')
    } finally {
      setLoading(false)
    }
  }

  function renderToolPanel() {
    if (!file) {
      return (
        <p className="text-sm text-[#81788e]">
          Upload a PDF to use the editing tools.
        </p>
      )
    }

    if (activeTool === 'text') {
      return (
        <div className="space-y-3">
          <label className="block text-sm font-medium text-[#51465f]">
            Text to add
          </label>

          <input
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder="Enter your text"
            className="w-full rounded-lg border border-[#eeeaf4] px-3 py-2 text-sm outline-none focus:border-[#7041d8]"
          />

          <label className="block text-sm font-medium text-[#51465f]">
            Font size
          </label>

          <input
            type="number"
            min="8"
            max="60"
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value)}
            className="w-full rounded-lg border border-[#eeeaf4] px-3 py-2 text-sm"
          />

          <label className="block text-sm font-medium text-[#51465f]">
            Text colour
          </label>

          <input
            type="color"
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-lg border border-[#eeeaf4] p-1"
          />

          <button
            onClick={() => runPDFAction('text')}
            disabled={loading}
            className="w-full rounded-lg bg-[#7041d8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6032c5] disabled:opacity-50"
          >
            Add Text
          </button>
        </div>
      )
    }

    if (activeTool === 'highlight') {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-[#81788e]">
            Add a yellow highlight rectangle to the selected PDF page.
          </p>

          <button
            onClick={() => runPDFAction('highlight')}
            disabled={loading}
            className="w-full rounded-lg bg-[#7041d8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6032c5] disabled:opacity-50"
          >
            Add Highlight
          </button>
        </div>
      )
    }

    if (activeTool === 'draw') {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-[#81788e]">
            Add a straight line to the selected PDF page.
          </p>

          <label className="block text-sm font-medium text-[#51465f]">
            Line colour
          </label>

          <input
            type="color"
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-lg border border-[#eeeaf4] p-1"
          />

          <button
            onClick={() => runPDFAction('draw')}
            disabled={loading}
            className="w-full rounded-lg bg-[#7041d8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6032c5] disabled:opacity-50"
          >
            Add Line
          </button>
        </div>
      )
    }

    if (activeTool === 'image') {
      return (
        <div className="space-y-3">
          <p className="text-sm text-[#81788e]">
            Select a JPG or PNG image to add to the PDF.
          </p>

          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-[#81788e]"
          />

          {imageFile && (
            <p className="break-all text-xs text-[#7041d8]">
              {imageFile.name}
            </p>
          )}

          <button
            onClick={handleAddImage}
            disabled={loading || !imageFile}
            className="w-full rounded-lg bg-[#7041d8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6032c5] disabled:opacity-50"
          >
            Add Image
          </button>
        </div>
      )
    }

    if (activeTool === 'rotate') {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-[#81788e]">
            Rotate the selected page 90 degrees clockwise.
          </p>

          <button
            onClick={() => runPDFAction('rotate')}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#7041d8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6032c5] disabled:opacity-50"
          >
            <RotateCw size={17} />
            Rotate 90°
          </button>
        </div>
      )
    }

    if (activeTool === 'delete') {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-[#81788e]">
            Permanently remove the selected page from this PDF.
          </p>

          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to delete this page?')) {
                runPDFAction('delete')
              }
            }}
            disabled={loading || pageCount <= 1}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
          >
            <Trash2 size={17} />
            Delete Page
          </button>

          {pageCount <= 1 && (
            <p className="text-xs text-red-500">
              A PDF must have at least one page.
            </p>
          )}
        </div>
      )
    }

    return null
  }

  return (
    <div className="min-h-screen bg-[#f6f4fa]">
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
          {loading && (
            <Loader2 size={19} className="animate-spin text-[#7041d8]" />
          )}

          {file && (
            <button
              onClick={downloadPDF}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-[#7041d8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6032c5] disabled:opacity-50"
            >
              <Download size={17} />
              <span className="hidden sm:inline">Download PDF</span>
            </button>
          )}
        </div>
      </header>

      <div className="border-b border-[#eeeaf4] bg-white px-5 py-5 md:px-8">
        <h1 className="text-xl font-bold text-[#30253e]">
          PDF Editor
        </h1>
        <p className="mt-1 text-sm text-[#81788e]">
          Upload, edit and download your PDF documents.
        </p>
      </div>

      <main className="mx-auto max-w-[1500px] p-4 md:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eeeaf4] bg-white p-3 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f1ebff] text-[#7041d8]">
              <FileText size={19} />
            </div>

            <div className="min-w-0">
              <p className="max-w-[220px] truncate text-sm font-semibold text-[#30253e]">
                {file ? file.name : 'No document selected'}
              </p>
              <p className="text-xs text-[#9a91a6]">
                {file ? `${pageCount} pages` : 'Upload a PDF to get started'}
              </p>
            </div>
          </div>

          {file && (
            <div className="flex flex-wrap items-center gap-2">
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

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="grid min-h-[550px] gap-5 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-xl border border-[#eeeaf4] bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-bold text-[#30253e]">
              Editor Tools
            </h2>

            <div className="space-y-2">
              {editorTools.map((tool) => {
                const Icon = tool.icon

                return (
                  <button
                    key={tool.id}
                    onClick={() => {
                      setActiveTool(tool.id)
                      setError('')
                      setSuccess('')
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium transition ${
                      activeTool === tool.id
                        ? 'border-[#d9c8ff] bg-[#f3edff] text-[#7041d8]'
                        : 'border-[#f0edf5] text-[#70677c] hover:bg-[#faf8ff]'
                    }`}
                  >
                    <Icon size={18} />
                    {tool.name}
                  </button>
                )
              })}
            </div>

            <div className="mt-6 border-t border-[#eeeaf4] pt-5">
              <h3 className="mb-4 text-sm font-bold text-[#30253e]">
                Tool Settings
              </h3>

              {renderToolPanel()}
            </div>

            <div className="mt-6 rounded-xl bg-[#faf8ff] p-4">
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
                  <span>Current page</span>
                  <span className="font-medium text-[#51465f]">
                    {file ? currentPage : '-'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>File size</span>
                  <span className="font-medium text-[#51465f]">
                    {file ? `${(file.size / 1024).toFixed(1)} KB` : '-'}
                  </span>
                </div>
              </div>
            </div>
          </aside>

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
                  Select a PDF document from your device to preview and edit it.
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

                {loading && (
                  <p className="mt-4 text-sm text-[#7041d8]">
                    Opening your document...
                  </p>
                )}
              </div>
            ) : (
              <div className="flex w-full flex-col items-center">
                <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-3 text-sm text-[#70677c]">
                  <span>PDF Preview</span>

                  <div className="flex items-center gap-2">
                    <label htmlFor="pageSelect">Page:</label>

                    <select
                      id="pageSelect"
                      value={currentPage}
                      onChange={(e) => setCurrentPage(Number(e.target.value))}
                      className="rounded-md border border-[#eeeaf4] bg-white px-2 py-1"
                    >
                      {Array.from({ length: pageCount }, (_, index) => (
                        <option key={index + 1} value={index + 1}>
                          {index + 1}
                        </option>
                      ))}
                    </select>

                    <span>of {pageCount}</span>
                  </div>
                </div>

                <div className="w-full overflow-auto rounded-lg bg-[#dcd8e5] p-4">
                  <iframe
                    key={pdfUrl}
                    src={`${pdfUrl}#toolbar=0&navpanes=0&page=${currentPage}`}
                    title="PDF Preview"
                    className="mx-auto block h-[650px] bg-white shadow-lg"
                    style={{
                      width: `${zoom}%`,
                      minWidth: '300px',
                      maxWidth: '100%',
                    }}
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        <p className="mt-5 text-center text-xs text-[#9a91a6]">
          PDF editing is processed locally in your browser. Your file is not uploaded to a backend server.
        </p>
      </main>
    </div>
  )
}
