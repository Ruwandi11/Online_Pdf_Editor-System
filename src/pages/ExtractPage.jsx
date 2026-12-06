import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { AlertCircle, ArrowLeft, Copy, Download, FileSearch, Upload } from 'lucide-react'

GlobalWorkerOptions.workerSrc = workerUrl

function downloadText(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function ExtractPage() {
  const [params] = useSearchParams()
  const initialMode = params.get('kind') === 'images' ? 'images' : 'text'
  const [mode, setMode] = useState(initialMode)
  const [file, setFile] = useState(null)
  const [text, setText] = useState('')
  const [images, setImages] = useState([])
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  async function extract() {
    if (!file) return setError('Upload a PDF before extracting content.')
    setProcessing(true)
    setError('')
    setProgress(0)
    setText('')
    setImages((old) => { old.forEach((image) => URL.revokeObjectURL(image.url)); return [] })
    try {
      const loadingTask = getDocument({ data: await file.arrayBuffer() })
      const pdf = await loadingTask.promise
      let allText = ''
      const outputImages = []
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber)
        if (mode === 'text') {
          const content = await page.getTextContent()
          allText += `\n--- Page ${pageNumber} ---\n${content.items.map((item) => item.str).join(' ')}\n`
        } else {
          const canvas = document.createElement('canvas')
          const viewport = page.getViewport({ scale: 1.25 })
          canvas.width = viewport.width
          canvas.height = viewport.height
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
          if (blob) outputImages.push({ name: `page-${pageNumber}-content.png`, url: URL.createObjectURL(blob) })
          canvas.width = 0
          canvas.height = 0
        }
        setProgress(Math.round((pageNumber / pdf.numPages) * 100))
      }
      setText(allText.trim())
      setImages(outputImages)
      if (mode === 'images' && outputImages.length === 0) setError('No page images could be extracted.')
    } catch (err) {
      setError(err.message || 'Unable to extract content from this PDF.')
    } finally {
      setProcessing(false)
    }
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      setError('Clipboard access is unavailable in this browser.')
    }
  }

  return (
    <main className="min-h-screen bg-[#faf9fc] px-5 py-8 text-[#30253e]">
      <div className="mx-auto max-w-5xl">
        <Link to="/tools" className="inline-flex items-center gap-2 text-sm text-gray-500"><ArrowLeft size={16} /> PDF Tools</Link>
        <div className="mt-5 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-600"><FileSearch /></div><h1 className="mt-4 text-3xl font-bold">{mode === 'text' ? 'PDF to Text' : 'Extract PDF Images'}</h1></div>
        <div className="mx-auto mt-5 flex max-w-md gap-2">
          <button onClick={() => setMode('text')} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${mode === 'text' ? 'bg-purple-600 text-white' : 'bg-white'}`}>Text</button>
          <button onClick={() => setMode('images')} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${mode === 'images' ? 'bg-purple-600 text-white' : 'bg-white'}`}>Images</button>
        </div>
        <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6">
          <button onClick={() => inputRef.current?.click()} className="flex min-h-44 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/40"><Upload className="mb-3 text-purple-600" /><b>{file ? file.name : 'Upload PDF'}</b><span className="mt-2 text-xs text-gray-400">PDF document</span></button>
          <input ref={inputRef} type="file" accept=".pdf,application/pdf" onChange={(event) => { setFile(event.target.files?.[0] || null); setText(''); setError('') }} className="hidden" />
          {processing && <div className="mt-5"><div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full bg-purple-600 transition-all" style={{ width: `${progress}%` }} /></div><p className="mt-2 text-center text-xs text-gray-500">Processing {progress}%</p></div>}
          <button onClick={extract} disabled={!file || processing} className="primary-button mt-5 w-full">{processing ? 'Extracting...' : 'Extract Content'}</button>
          {error && <div className="mt-5 flex gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={18} />{error}</div>}
          {mode === 'text' && text && <div className="mt-6"><div className="mb-3 flex gap-2"><button onClick={copyText} className="secondary-button !px-3 !py-2 text-sm"><Copy size={16} />Copy</button><button onClick={() => downloadText(text, 'docuflow-extracted.txt')} className="secondary-button !px-3 !py-2 text-sm"><Download size={16} />Download TXT</button></div><textarea readOnly value={text} className="h-80 w-full rounded-xl border border-gray-200 p-4 text-sm leading-6" /></div>}
          {mode === 'images' && images.length > 0 && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{images.map((image) => <div key={image.name} className="overflow-hidden rounded-xl border"><img src={image.url} alt={image.name} className="h-56 w-full object-contain bg-gray-50" /><div className="flex justify-between p-3"><span className="text-xs">{image.name}</span><a href={image.url} download={image.name} className="text-purple-600"><Download size={17} /></a></div></div>)}</div>}
        </section>
      </div>
    </main>
  )
}
