import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PDFDocument, degrees } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { AlertCircle, ArrowLeft, Camera, Download, RefreshCw, RotateCw, Trash2, Upload } from 'lucide-react'

GlobalWorkerOptions.workerSrc = workerUrl

async function extractPDFText(file, onProgress) {
  const pdf = await getDocument({ data: await file.arrayBuffer() }).promise
  const pages = []
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number)
    const content = await page.getTextContent()
    pages.push(content.items.map((item) => item.str).join(' '))
    onProgress?.(Math.round((number / pdf.numPages) * 100))
  }
  return pages
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function diffLines(a, b) {
  const oldSet = new Set(a.trim().split(/\s+/).filter(Boolean))
  const newSet = new Set(b.trim().split(/\s+/).filter(Boolean))
  return {
    removed: [...oldSet].filter((word) => !newSet.has(word)),
    added: [...newSet].filter((word) => !oldSet.has(word)),
  }
}

export default function AdvancedToolsPage({ tool }) {
  const [params] = useSearchParams()
  const activeTool = tool || params.get('tool') || 'ocr'
  const [file, setFile] = useState(null)
  const [fileB, setFileB] = useState(null)
  const [html, setHtml] = useState('<h1>DocuFlow</h1><p>Enter HTML content to create a PDF.</p>')
  const [text, setText] = useState('')
  const [textB, setTextB] = useState('')
  const [difference, setDifference] = useState(null)
  const [sourceLanguage, setSourceLanguage] = useState('en')
  const [targetLanguage, setTargetLanguage] = useState('es')
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [ocrText, setOcrText] = useState('')
  const [scans, setScans] = useState([])
  const [cameraOn, setCameraOn] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()) }, [])

  async function startCamera() {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) return setError('Camera access is not available in this browser.')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setCameraOn(true)
    } catch (err) {
      setError(err.message || 'Camera permission was denied.')
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraOn(false)
  }

  async function htmlToImage(htmlString) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '794')
    svg.setAttribute('height', '1123')
    const foreign = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject')
    foreign.setAttribute('width', '794')
    foreign.setAttribute('height', '1123')
    const container = document.createElement('div')
    container.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml')
    container.style.cssText = 'box-sizing:border-box;width:794px;height:1123px;padding:60px;background:white;color:#30253e;font-family:Arial,sans-serif;font-size:18px'
    container.innerHTML = htmlString
    foreign.appendChild(container)
    svg.appendChild(foreign)
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const image = new Image()
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url })
    const canvas = document.createElement('canvas')
    canvas.width = 794
    canvas.height = 1123
    canvas.getContext('2d').drawImage(image, 0, 0)
    URL.revokeObjectURL(url)
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  }

  async function generateHTMLPdf() {
    setProcessing(true)
    setError('')
    setMessage('')
    try {
      const blob = await htmlToImage(html)
      if (!blob) throw new Error('Could not render the HTML content.')
      const pdf = await PDFDocument.create()
      const image = await pdf.embedPng(await blob.arrayBuffer())
      const page = pdf.addPage([595.28, 841.89])
      page.drawImage(image, { x: 0, y: 0, width: 595.28, height: 841.89 })
      downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), 'docuflow-html.pdf')
      setMessage('HTML rendered locally and PDF downloaded.')
    } catch (err) {
      setError(err.message || 'Unable to convert HTML.')
    } finally {
      setProcessing(false)
    }
  }

  async function runOCR() {
    if (!file) return setError('Upload a PDF or image first.')
    setProcessing(true)
    setError('')
    setOcrText('')
    setProgress(0)
    try {
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker('eng', 1, { logger: (event) => {
        if (event.status === 'recognizing text' && typeof event.progress === 'number') setProgress(Math.round(event.progress * 100))
      } })
      let resultText = ''
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const pdf = await getDocument({ data: await file.arrayBuffer() }).promise
        for (let number = 1; number <= pdf.numPages; number += 1) {
          const page = await pdf.getPage(number)
          const viewport = page.getViewport({ scale: 1.5 })
          const canvas = document.createElement('canvas')
          canvas.width = viewport.width
          canvas.height = viewport.height
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
          const result = await worker.recognize(canvas)
          resultText += `\n--- Page ${number} ---\n${result.data.text}`
        }
      } else {
        const result = await worker.recognize(file)
        resultText = result.data.text
      }
      await worker.terminate()
      setOcrText(resultText.trim())
      setMessage('OCR completed in the browser.')
    } catch (err) {
      setError(err.message || 'OCR could not be completed.')
    } finally {
      setProcessing(false)
    }
  }

  async function comparePDFs() {
    if (!file || !fileB) return setError('Upload both PDF documents.')
    setProcessing(true)
    setError('')
    try {
      const pagesA = await extractPDFText(file, setProgress)
      const pagesB = await extractPDFText(fileB, setProgress)
      setText(pagesA.join('\n'))
      setTextB(pagesB.join('\n'))
      setDifference({
        pageCountA: pagesA.length,
        pageCountB: pagesB.length,
        ...diffLines(pagesA.join(' '), pagesB.join(' '))
      })
    } catch (err) {
      setError(err.message || 'Unable to compare these PDFs.')
    } finally {
      setProcessing(false)
    }
  }

  async function translateText() {
    if (!text.trim()) return setError('Extract PDF text first.')
    setProcessing(true)
    setError('')
    try {
      if (!window.Translator) throw new Error('No legitimate browser translation API is available here. This workspace does not send text to an external service.')
      const availability = await window.Translator.availability({ sourceLanguage, targetLanguage })
      if (availability === 'unavailable') throw new Error('Translation is unavailable for this language pair.')
      const translator = await window.Translator.create({ sourceLanguage, targetLanguage })
      setTextB(await translator.translate(text))
    } catch (err) {
      setError(err.message)
    } finally {
      setProcessing(false)
    }
  }

  async function extractForTranslate() {
    if (!file) return setError('Upload a PDF first.')
    setProcessing(true)
    setError('')
    try {
      const pages = await extractPDFText(file, setProgress)
      setText(pages.join('\n'))
    } catch (err) {
      setError(err.message || 'Unable to extract text.')
    } finally {
      setProcessing(false)
    }
  }

  function handleImages(event) {
    const selected = Array.from(event.target.files || []).filter((item) => item.type.startsWith('image/'))
    setScans((old) => [...old, ...selected.map((fileItem, index) => ({ id: `${Date.now()}-${index}-${fileItem.name}`, file: fileItem, url: URL.createObjectURL(fileItem), rotation: 0 }))])
  }

  function captureCamera() {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    canvas.toBlob((blob) => {
      if (!blob) return
      const fileItem = new File([blob], `scan-${Date.now()}.jpg`, { type: 'image/jpeg' })
      setScans((old) => [...old, { id: `${Date.now()}-${old.length}`, file: fileItem, url: URL.createObjectURL(fileItem), rotation: 0 }])
    }, 'image/jpeg', 0.92)
  }

  async function generateScanPDF() {
    if (!scans.length) return setError('Capture or upload at least one page.')
    setProcessing(true)
    setError('')
    try {
      const pdf = await PDFDocument.create()
      for (const scan of scans) {
        const bytes = await scan.file.arrayBuffer()
        const image = scan.file.type === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes)
        const page = pdf.addPage([image.width, image.height])
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height })
        if (scan.rotation) page.setRotation(degrees(scan.rotation))
      }
      downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), 'docuflow-scan.pdf')
      setMessage('Scanned pages converted to PDF.')
    } catch (err) {
      setError(err.message || 'Unable to create the scanned PDF.')
    } finally {
      setProcessing(false)
    }
  }

  const title = {
    html: 'HTML to PDF',
    ocr: 'OCR PDF',
    compare: 'Compare PDF',
    translate: 'Translate PDF',
    scan: 'Scan to PDF',
    office: 'Office Conversions',
  }[activeTool] || 'PDF Tool'

  return (
    <main className="min-h-screen bg-[#faf9fc] px-5 py-8 text-[#30253e]">
      <div className="mx-auto max-w-6xl">
        <Link to="/tools" className="inline-flex items-center gap-2 text-sm text-gray-500"><ArrowLeft size={16} /> PDF Tools</Link>
        <h1 className="mt-5 text-3xl font-bold">{title}</h1>
        <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 sm:p-7">
          {activeTool === 'html' && (
            <div className="grid gap-5 lg:grid-cols-2"><div><label className="mb-2 block text-sm font-semibold">HTML content</label><textarea value={html} onChange={(event) => setHtml(event.target.value)} className="h-96 w-full rounded-xl border p-4 font-mono text-sm" /><button onClick={generateHTMLPdf} disabled={processing} className="primary-button mt-4 w-full"><Download size={17} />{processing ? 'Rendering...' : 'Convert HTML to PDF'}</button></div><div><p className="mb-2 text-sm font-semibold">Preview</p><iframe title="HTML preview" srcDoc={html} className="h-96 w-full rounded-xl border bg-white" /></div></div>
          )}
          {activeTool === 'ocr' && (
            <><label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/40"><Upload className="mb-3 text-purple-600" /><b>{file ? file.name : 'Upload PDF or scanned image'}</b><input type="file" accept=".pdf,image/png,image/jpeg" onChange={(event) => setFile(event.target.files?.[0] || null)} className="hidden" /></label>{processing && <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full bg-purple-600" style={{ width: `${progress}%` }} /></div>}<button onClick={runOCR} disabled={processing} className="primary-button mt-5 w-full">{processing ? `Processing ${progress}%` : 'Run OCR'}</button>{ocrText && <textarea readOnly value={ocrText} className="mt-5 h-72 w-full rounded-xl border p-4" />}</>
          )}
          {activeTool === 'compare' && (
            <><div className="grid gap-4 sm:grid-cols-2"><label className="rounded-xl border p-4"><b>Document A</b><input type="file" accept=".pdf,application/pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-3 block w-full text-sm" /></label><label className="rounded-xl border p-4"><b>Document B</b><input type="file" accept=".pdf,application/pdf" onChange={(event) => setFileB(event.target.files?.[0] || null)} className="mt-3 block w-full text-sm" /></label></div><button onClick={comparePDFs} disabled={processing} className="primary-button mt-5 w-full">{processing ? 'Comparing...' : 'Compare PDFs'}</button>{difference && <div className="mt-5 rounded-xl bg-purple-50 p-4 text-sm"><b>{difference.pageCountA} vs {difference.pageCountB} pages.</b><div className="mt-3 grid gap-3 sm:grid-cols-2"><p><b className="text-red-600">Removed:</b> {difference.removed.slice(0, 30).join(', ') || 'None'}</p><p><b className="text-green-700">Added:</b> {difference.added.slice(0, 30).join(', ') || 'None'}</p></div></div>}<div className="mt-5 grid gap-4 md:grid-cols-2"><textarea readOnly value={text} className="h-72 rounded-xl border p-4" /><textarea readOnly value={textB} className="h-72 rounded-xl border p-4" /></div></>
          )}
          {activeTool === 'translate' && (
            <><label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-purple-200"><Upload className="mb-2 text-purple-600" /><b>{file ? file.name : 'Upload PDF'}</b><input type="file" accept=".pdf,application/pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} className="hidden" /></label><div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_180px]"><select value={sourceLanguage} onChange={(event) => setSourceLanguage(event.target.value)} className="rounded-lg border px-3 py-2"><option value="en">English</option><option value="es">Spanish</option><option value="fr">French</option><option value="de">German</option></select><select value={targetLanguage} onChange={(event) => setTargetLanguage(event.target.value)} className="rounded-lg border px-3 py-2"><option value="es">Spanish</option><option value="en">English</option><option value="fr">French</option><option value="de">German</option></select><button onClick={extractForTranslate} disabled={processing} className="secondary-button">Extract Text</button></div><div className="mt-4 grid gap-4 md:grid-cols-2"><textarea value={text} onChange={(event) => setText(event.target.value)} className="h-72 rounded-xl border p-4" /><textarea readOnly value={textB} className="h-72 rounded-xl border p-4" /></div><button onClick={translateText} disabled={processing} className="primary-button mt-4 w-full">{processing ? 'Translating...' : 'Translate with Browser API'}</button></>
          )}
          {activeTool === 'scan' && (
            <><div className="grid gap-5 lg:grid-cols-2"><div><video ref={videoRef} autoPlay playsInline muted className="h-72 w-full rounded-xl bg-gray-900 object-contain" /><div className="mt-3 flex gap-2"><button onClick={startCamera} className="secondary-button flex-1"><Camera size={17} />Start Camera</button><button onClick={captureCamera} disabled={!cameraOn} className="primary-button flex-1">Capture Page</button><button onClick={stopCamera} className="secondary-button !px-3"><RefreshCw size={17} /></button></div></div><div><label className="flex h-72 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-purple-200"><Upload className="mb-3 text-purple-600" /><b>Upload alternative images</b><input type="file" accept="image/png,image/jpeg" multiple onChange={handleImages} className="hidden" /></label></div></div>{scans.length > 0 && <><div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{scans.map((scan, index) => <div key={scan.id} className="rounded-xl border p-3"><img src={scan.url} alt={`Scan ${index + 1}`} className="h-44 w-full object-contain" style={{ transform: `rotate(${scan.rotation}deg)` }} /><div className="mt-2 flex items-center justify-between"><span className="text-xs">Page {index + 1}</span><div className="flex gap-1"><button onClick={() => setScans((old) => old.map((item, i) => i === index ? { ...item, rotation: (item.rotation + 90) % 360 } : item))} className="p-2"><RotateCw size={16} /></button><button onClick={() => setScans((old) => old.filter((_, i) => i !== index))} className="p-2 text-red-500"><Trash2 size={16} /></button></div></div></div>)}</div><button onClick={generateScanPDF} disabled={processing} className="primary-button mt-5 w-full"><Download size={17} />{processing ? 'Generating...' : 'Generate PDF'}</button></>}</>
          )}
          {activeTool === 'office' && (
            <><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[['Word to PDF', 'DOC/DOCX'], ['PDF to Word', 'PDF'], ['Excel to PDF', 'XLS/XLSX'], ['PDF to Excel', 'PDF'], ['PowerPoint to PDF', 'PPT/PPTX'], ['PDF to PowerPoint', 'PDF']].map(([name, formats]) => <div key={name} className="rounded-xl border p-5"><h2 className="font-bold">{name}</h2><p className="mt-2 text-xs text-gray-500">{formats}</p><input type="file" className="mt-4 block w-full text-xs" disabled /><p className="mt-3 text-xs text-amber-700">Browser-side conversion interface reserved. Full document-layout conversion requires a compatible conversion library or backend.</p></div>)}</div></>
          )}
          {error && <div className="mt-5 flex gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} />{error}</div>}
          {message && <div className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-700">{message}</div>}
        </section>
      </div>
    </main>
  )
}
