import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PDFDocument } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { AlertCircle, ArrowLeft, Download, PenLine, Shield, Upload } from 'lucide-react'

GlobalWorkerOptions.workerSrc = workerUrl

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function SignProtectPage() {
  const [params] = useSearchParams()
  const initialMode = params.get('tool') === 'redact' ? 'redact' : params.get('tool') === 'protect' ? 'protect' : 'sign'
  const [mode, setMode] = useState(initialMode)
  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [signatureUrl, setSignatureUrl] = useState('')
  const [signatureMime, setSignatureMime] = useState('')
  const [signatureSize, setSignatureSize] = useState(180)
  const [signaturePosition, setSignaturePosition] = useState({ x: 0.55, y: 0.18 })
  const [redactionRects, setRedactionRects] = useState([])
  const [dragStart, setDragStart] = useState(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [processing, setProcessing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const previewRef = useRef(null)
  const signatureRef = useRef(null)
  const drawingRef = useRef(false)

  useEffect(() => () => {
    if (signatureUrl && signatureUrl.startsWith('blob:')) URL.revokeObjectURL(signatureUrl)
  }, [signatureUrl])

  useEffect(() => {
    if (!file) return
    let cancelled = false
    let loadingTask
    async function renderPreview() {
      try {
        const bytes = await file.arrayBuffer()
        loadingTask = getDocument({ data: new Uint8Array(bytes) })
        const pdf = await loadingTask.promise
        if (cancelled) return
        const page = await pdf.getPage(currentPage)
        const base = page.getViewport({ scale: 1 })
        const scale = Math.min(1.2, 620 / base.width, 760 / base.height)
        const viewport = page.getViewport({ scale })
        const canvas = previewRef.current
        const context = canvas?.getContext('2d', { alpha: false })
        if (!canvas || !context) throw new Error('Preview could not be created.')
        canvas.width = viewport.width
        canvas.height = viewport.height
        await page.render({ canvasContext: context, viewport }).promise
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to preview this PDF.')
      }
    }
    renderPreview()
    return () => { cancelled = true; loadingTask?.destroy() }
  }, [file, currentPage])

  async function handleFile(event) {
    const selected = event.target.files?.[0]
    if (!selected) return
    setError('')
    setMessage('')
    if (!selected.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.')
      return
    }
    try {
      const pdf = await PDFDocument.load(await selected.arrayBuffer())
      setPageCount(pdf.getPageCount())
      setFile(selected)
      setCurrentPage(1)
      setRedactionRects([])
    } catch {
      setError('Unable to open this PDF. It may be damaged or password-protected.')
    }
  }

  function beginSignature(event) {
    const canvas = signatureRef.current
    drawingRef.current = true
    const rect = canvas.getBoundingClientRect()
    const context = canvas.getContext('2d')
    context.beginPath()
    context.moveTo(event.clientX - rect.left, event.clientY - rect.top)
  }

  function drawSignature(event) {
    if (!drawingRef.current) return
    const canvas = signatureRef.current
    const rect = canvas.getBoundingClientRect()
    const context = canvas.getContext('2d')
    context.lineWidth = 2.5
    context.lineCap = 'round'
    context.strokeStyle = '#30253e'
    context.lineTo(event.clientX - rect.left, event.clientY - rect.top)
    context.stroke()
  }

  function finishSignature() {
    drawingRef.current = false
    const canvas = signatureRef.current
    setSignatureUrl(canvas.toDataURL('image/png'))
    setSignatureMime('image/png')
  }

  function clearSignature() {
    const canvas = signatureRef.current
    canvas?.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    setSignatureUrl('')
    setSignatureMime('')
  }

  function uploadSignature(event) {
    const image = event.target.files?.[0]
    if (!image) return
    if (!['image/png', 'image/jpeg'].includes(image.type)) {
      setError('Please upload a PNG or JPG signature image.')
      return
    }
    setSignatureUrl(URL.createObjectURL(image))
    setSignatureMime(image.type)
  }

  function previewPoint(event) {
    const rect = previewRef.current.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    }
  }

  function startRedaction(event) {
    setDragStart(previewPoint(event))
  }

  function finishRedaction(event) {
    if (!dragStart) return
    const end = previewPoint(event)
    const rect = {
      page: currentPage,
      x: Math.min(dragStart.x, end.x),
      y: Math.min(dragStart.y, end.y),
      width: Math.abs(end.x - dragStart.x),
      height: Math.abs(end.y - dragStart.y),
    }
    if (rect.width > 0.01 && rect.height > 0.01) setRedactionRects((old) => [...old, rect])
    setDragStart(null)
  }

  async function applySign() {
    if (!file || !signatureUrl) {
      setError('Upload or draw a signature and choose a PDF first.')
      return
    }
    setProcessing(true)
    setError('')
    try {
      const pdf = await PDFDocument.load(await file.arrayBuffer())
      const page = pdf.getPage(currentPage - 1)
      const imageBytes = signatureUrl.startsWith('blob:')
        ? await fetch(signatureUrl).then((response) => response.arrayBuffer())
        : await (await fetch(signatureUrl)).arrayBuffer()
      const image = signatureMime === 'image/png' || signatureUrl.startsWith('data:image/png')
        ? await pdf.embedPng(imageBytes)
        : await pdf.embedJpg(imageBytes)
      const { width, height } = page.getSize()
      const drawnWidth = Math.min(signatureSize, width * 0.6)
      const drawnHeight = drawnWidth * (image.height / image.width)
      page.drawImage(image, {
        x: signaturePosition.x * width - drawnWidth / 2,
        y: (1 - signaturePosition.y) * height - drawnHeight / 2,
        width: drawnWidth,
        height: drawnHeight,
      })
      const bytes = await pdf.save()
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'docuflow-signed.pdf')
      setMessage('Signature added and the PDF downloaded.')
    } catch (err) {
      setError(err.message || 'Unable to add the signature.')
    } finally {
      setProcessing(false)
    }
  }

  async function applyRedaction() {
    if (!file || redactionRects.length === 0) {
      setError('Draw at least one redaction area on the PDF preview.')
      return
    }
    setProcessing(true)
    setError('')
    try {
      const source = await PDFDocument.load(await file.arrayBuffer())
      const output = await PDFDocument.create()
      for (let index = 0; index < source.getPageCount(); index += 1) {
        const bytes = await file.arrayBuffer()
        const pdf = await getDocument({ data: new Uint8Array(bytes) }).promise
        const page = await pdf.getPage(index + 1)
        const scale = 1.8
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
        const context = canvas.getContext('2d')
        redactionRects.filter((rect) => rect.page === index + 1).forEach((rect) => {
          context.fillStyle = '#000000'
          context.fillRect(rect.x * canvas.width, rect.y * canvas.height, rect.width * canvas.width, rect.height * canvas.height)
        })
        const imageBytes = await new Promise((resolve) => canvas.toBlob((blob) => blob.arrayBuffer().then(resolve), 'image/png'))
        const image = await output.embedPng(imageBytes)
        const outputPage = output.addPage([viewport.width, viewport.height])
        outputPage.drawImage(image, { x: 0, y: 0, width: viewport.width, height: viewport.height })
      }
      const bytes = await output.save()
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'docuflow-redacted.pdf')
      setMessage('The selected areas were flattened into an output PDF.')
    } catch (err) {
      setError(err.message || 'Unable to redact this PDF.')
    } finally {
      setProcessing(false)
    }
  }

  function protectUnavailable() {
    if (!file) return setError('Upload a PDF first.')
    if (password.length < 4) return setError('Enter a password of at least 4 characters.')
    if (password !== confirmPassword) return setError('Passwords do not match.')
    setError('Password encryption is not supported by the current browser-only PDF library. No encrypted file was generated.')
  }

  return (
    <main className="min-h-screen bg-[#faf9fc] px-5 py-8 text-[#30253e]">
      <div className="mx-auto max-w-5xl">
        <Link to="/tools" className="inline-flex items-center gap-2 text-sm text-gray-500"><ArrowLeft size={16} /> PDF Tools</Link>
        <h1 className="mt-5 text-3xl font-bold">{mode === 'redact' ? 'Redact PDF' : mode === 'protect' ? 'Protect PDF' : 'Sign PDF'}</h1>
        <div className="mt-5 flex gap-2">
          {['sign', 'redact', 'protect'].map((item) => (
            <button key={item} onClick={() => { setMode(item); setError(''); setMessage('') }} className={`rounded-lg px-4 py-2 text-sm font-semibold ${mode === item ? 'bg-purple-600 text-white' : 'bg-white text-gray-500'}`}>
              {item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
        <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
          <div className="rounded-2xl border border-gray-100 bg-white p-5">
            {!file ? (
              <label className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/40">
                <Upload className="mb-3 text-purple-600" />
                <b>Upload PDF</b><input type="file" accept=".pdf,application/pdf" onChange={handleFile} className="hidden" />
              </label>
            ) : (
              <div>
                <div className="mb-3 flex items-center justify-between gap-3"><span className="truncate text-sm font-semibold">{file.name}</span><label className="cursor-pointer text-sm text-purple-600">Replace<input type="file" accept=".pdf" onChange={handleFile} className="hidden" /></label></div>
                <div className="relative mx-auto w-fit overflow-hidden rounded bg-gray-100">
                  <canvas ref={previewRef} onMouseDown={mode === 'redact' ? startRedaction : undefined} onMouseUp={mode === 'redact' ? finishRedaction : undefined} className="max-h-[70vh] max-w-full" />
                  {mode === 'redact' && redactionRects.filter((rect) => rect.page === currentPage).map((rect, index) => (
                    <div key={index} className="pointer-events-none absolute bg-black" style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.width * 100}%`, height: `${rect.height * 100}%` }} />
                  ))}
                </div>
                <div className="mt-4 flex justify-center gap-3 text-sm">
                  <button disabled={currentPage === 1} onClick={() => setCurrentPage((page) => page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Previous</button>
                  <span className="py-2">Page {currentPage} of {pageCount}</span>
                  <button disabled={currentPage === pageCount} onClick={() => setCurrentPage((page) => page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </div>
          <aside className="rounded-2xl border border-gray-100 bg-white p-5">
            {mode === 'sign' && (
              <>
                <h2 className="font-bold"><PenLine className="mr-2 inline" size={18} />Signature</h2>
                <canvas ref={signatureRef} width={240} height={130} onPointerDown={(event) => { event.currentTarget.setPointerCapture?.(event.pointerId); beginSignature(event) }} onPointerMove={drawSignature} onPointerUp={finishSignature} onPointerLeave={finishSignature} className="mt-4 w-full touch-none rounded-lg border border-gray-200" />
                <div className="mt-3 flex gap-2"><button onClick={clearSignature} className="secondary-button !px-3 !py-2 text-xs">Clear</button><label className="secondary-button cursor-pointer !px-3 !py-2 text-xs">Upload<input type="file" accept="image/png,image/jpeg" onChange={uploadSignature} className="hidden" /></label></div>
                <label className="mt-5 block text-sm font-semibold">Signature size</label>
                <input type="range" min="80" max="300" value={signatureSize} onChange={(event) => setSignatureSize(Number(event.target.value))} className="mt-2 w-full accent-purple-600" />
                <label className="mt-4 block text-sm font-semibold">Position</label>
                <div className="mt-2 grid grid-cols-2 gap-2"><input type="number" min="0" max="1" step=".05" value={signaturePosition.x} onChange={(event) => setSignaturePosition((old) => ({ ...old, x: Number(event.target.value) }))} className="rounded-lg border px-3 py-2" placeholder="Horizontal" /><input type="number" min="0" max="1" step=".05" value={signaturePosition.y} onChange={(event) => setSignaturePosition((old) => ({ ...old, y: Number(event.target.value) }))} className="rounded-lg border px-3 py-2" placeholder="Vertical" /></div>
                <button onClick={applySign} disabled={processing} className="primary-button mt-5 w-full"><Download size={17} />{processing ? 'Applying...' : 'Sign & Download'}</button>
              </>
            )}
            {mode === 'redact' && (
              <>
                <h2 className="font-bold">Redaction areas</h2>
                <p className="mt-2 text-xs text-gray-500">Drag over text or images to mark them. Applying creates a flattened page image for each page, removing underlying page objects.</p>
                <div className="mt-4 space-y-2">{redactionRects.map((rect, index) => <button key={index} onClick={() => setRedactionRects((old) => old.filter((_, i) => i !== index))} className="w-full rounded-lg bg-red-50 px-3 py-2 text-left text-xs text-red-700">Page {rect.page} · Remove area</button>)}</div>
                <button onClick={applyRedaction} disabled={processing} className="primary-button mt-5 w-full"><Shield size={17} />{processing ? 'Processing...' : 'Apply Redaction'}</button>
              </>
            )}
            {mode === 'protect' && (
              <>
                <h2 className="font-bold"><Shield className="mr-2 inline" size={18} />Password Protection</h2>
                <div className="mt-4 space-y-3"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" className="w-full rounded-lg border px-3 py-2" /><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm password" className="w-full rounded-lg border px-3 py-2" /></div>
                <button onClick={protectUnavailable} className="primary-button mt-5 w-full">Check Protection</button>
                <p className="mt-3 text-xs text-amber-700">Browser-side encryption is not available in the installed PDF library, so this page safely reports the limitation instead of generating an unprotected file.</p>
              </>
            )}
          </aside>
        </section>
        {error && <div className="mt-5 flex gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} />{error}</div>}
        {message && <div className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">{message}</div>}
      </div>
    </main>
  )
}
