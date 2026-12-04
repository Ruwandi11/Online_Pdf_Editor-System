import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
} from 'pdf-lib'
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

const fontVariants = {
  Helvetica: {
    regular: StandardFonts.Helvetica,
    bold: StandardFonts.HelveticaBold,
    italic: StandardFonts.HelveticaOblique,
    boldItalic: StandardFonts.HelveticaBoldOblique,
  },
  'Times Roman': {
    regular: StandardFonts.TimesRoman,
    bold: StandardFonts.TimesRomanBold,
    italic: StandardFonts.TimesRomanItalic,
    boldItalic: StandardFonts.TimesRomanBoldItalic,
  },
  Courier: {
    regular: StandardFonts.Courier,
    bold: StandardFonts.CourierBold,
    italic: StandardFonts.CourierOblique,
    boldItalic: StandardFonts.CourierBoldOblique,
  },
}

const modes = [
  { id: 'watermark', label: 'Watermark' },
  { id: 'page-numbers', label: 'Page Numbers' },
  { id: 'headers-footers', label: 'Headers & Footers' },
]

const initialForm = {
  scope: 'all',
  pageRange: '',
  watermarkType: 'text',
  watermarkText: 'CONFIDENTIAL',
  watermarkFont: 'Helvetica',
  watermarkBold: false,
  watermarkItalic: false,
  watermarkFontSize: 44,
  watermarkColor: '#7041D8',
  watermarkOpacity: 0.22,
  watermarkRotation: -45,
  watermarkPosition: 'diagonal',
  watermarkImageSize: 35,
  pageNumberFormat: 'plain',
  pageNumberVertical: 'bottom',
  pageNumberAlignment: 'center',
  pageNumberStart: 1,
  pageNumberFontSize: 12,
  pageNumberColor: '#333333',
  headerText: '',
  footerText: '',
  headerAlignment: 'left',
  footerAlignment: 'center',
  headerFooterFontSize: 10,
  headerFooterColor: '#333333',
}

function parsePageRange(value, pageCount, allowEmpty = false) {
  const input = value.trim()
  if (!input) {
    if (allowEmpty) return []
    throw new Error('Enter pages or ranges, for example 1, 3-5, 8.')
  }

  const pages = new Set()
  for (const part of input.split(',')) {
    const item = part.trim()
    if (!item) throw new Error('Page ranges cannot contain empty entries.')

    if (item.includes('-')) {
      const endpoints = item.split('-')
      if (endpoints.length !== 2) {
        throw new Error('Use page ranges like 1-3.')
      }
      const start = Number(endpoints[0].trim())
      const end = Number(endpoints[1].trim())
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        end > pageCount ||
        start > end
      ) {
        throw new Error(`Enter valid pages between 1 and ${pageCount}.`)
      }
      for (let page = start; page <= end; page += 1) pages.add(page)
    } else {
      const page = Number(item)
      if (!Number.isInteger(page) || page < 1 || page > pageCount) {
        throw new Error(`Enter valid pages between 1 and ${pageCount}.`)
      }
      pages.add(page)
    }
  }

  return [...pages].sort((a, b) => a - b)
}

function getTargetPageNumbers(form, pageCount) {
  const allPages = Array.from({ length: pageCount }, (_, index) => index + 1)
  if (form.scope === 'all') return allPages

  const selectedPages = parsePageRange(
    form.pageRange,
    pageCount,
    form.scope === 'exclude'
  )
  const selected = new Set(selectedPages)
  const targetPages =
    form.scope === 'selected'
      ? selectedPages
      : allPages.filter((pageNumber) => !selected.has(pageNumber))

  if (!targetPages.length) {
    throw new Error('These page settings exclude every page. Choose at least one.')
  }
  return targetPages
}

function colorFromHex(hex) {
  return rgb(
    Number.parseInt(hex.slice(1, 3), 16) / 255,
    Number.parseInt(hex.slice(3, 5), 16) / 255,
    Number.parseInt(hex.slice(5, 7), 16) / 255
  )
}

function getFontVariant(family, bold, italic) {
  const variants = fontVariants[family] || fontVariants.Helvetica
  if (bold && italic) return variants.boldItalic
  if (bold) return variants.bold
  if (italic) return variants.italic
  return variants.regular
}

function textPosition(textWidth, fontSize, pageWidth, pageHeight, position) {
  const margin = 28
  if (position === 'top') {
    return { x: (pageWidth - textWidth) / 2, y: pageHeight - margin - fontSize }
  }
  if (position === 'bottom') {
    return { x: (pageWidth - textWidth) / 2, y: margin }
  }
  return {
    x: (pageWidth - textWidth) / 2,
    y: (pageHeight - fontSize) / 2,
  }
}

function alignedTextX(text, font, fontSize, pageWidth, alignment) {
  const margin = 28
  const textWidth = font.widthOfTextAtSize(text, fontSize)
  const maxWidth = Math.max(1, pageWidth - margin * 2)
  const adjustedSize =
    textWidth > maxWidth ? fontSize * (maxWidth / textWidth) : fontSize
  const adjustedWidth = font.widthOfTextAtSize(text, adjustedSize)
  const x =
    alignment === 'left'
      ? margin
      : alignment === 'right'
        ? pageWidth - margin - adjustedWidth
        : (pageWidth - adjustedWidth) / 2
  return { x: Math.max(8, x), size: adjustedSize }
}

async function customizePDF(file, mode, form, watermarkImageFile, pageCount) {
  const pdf = await PDFDocument.load(await file.arrayBuffer())
  const pages = pdf.getPages()
  const targetPageNumbers = getTargetPageNumbers(form, pageCount)
  const targetSet = new Set(targetPageNumbers)
  const fontCode =
    mode === 'watermark'
      ? getFontVariant(
          form.watermarkFont,
          form.watermarkBold,
          form.watermarkItalic
        )
      : StandardFonts.Helvetica
  const font = await pdf.embedFont(fontCode)
  let watermarkImage

  if (mode === 'watermark' && form.watermarkType === 'image') {
    if (!watermarkImageFile) {
      throw new Error('Upload a PNG or JPEG image to use as a watermark.')
    }
    const imageBytes = await watermarkImageFile.arrayBuffer()
    watermarkImage =
      watermarkImageFile.type === 'image/png'
        ? await pdf.embedPng(imageBytes)
        : await pdf.embedJpg(imageBytes)
  }

  if (
    mode === 'watermark' &&
    form.watermarkType === 'text' &&
    !form.watermarkText.trim()
  ) {
    throw new Error('Enter text for the watermark.')
  }

  if (
    mode === 'headers-footers' &&
    !form.headerText.trim() &&
    !form.footerText.trim()
  ) {
    throw new Error('Enter header text, footer text, or both.')
  }

  if (
    mode === 'page-numbers' &&
    (!Number.isInteger(Number(form.pageNumberStart)) ||
      Number(form.pageNumberStart) < 1)
  ) {
    throw new Error('The starting page number must be a positive whole number.')
  }

  if (mode === 'watermark') {
    const fontSize = Number(form.watermarkFontSize)
    const rotation = Number(form.watermarkRotation)
    const opacity = Number(form.watermarkOpacity)
    if (fontSize < 6 || fontSize > 144 || !Number.isFinite(fontSize)) {
      throw new Error('Watermark font size must be between 6 and 144 points.')
    }
    if (!Number.isFinite(rotation) || rotation < -180 || rotation > 180) {
      throw new Error('Rotation must be between -180 and 180 degrees.')
    }
    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
      throw new Error('Opacity must be between 0 and 100%.')
    }
  }

  if (mode === 'page-numbers') {
    const fontSize = Number(form.pageNumberFontSize)
    if (fontSize < 6 || fontSize > 48 || !Number.isFinite(fontSize)) {
      throw new Error('Page number font size must be between 6 and 48 points.')
    }
  }

  if (mode === 'headers-footers') {
    const fontSize = Number(form.headerFooterFontSize)
    if (fontSize < 6 || fontSize > 48 || !Number.isFinite(fontSize)) {
      throw new Error('Header and footer font size must be between 6 and 48 points.')
    }
  }

  for (const pageNumber of targetPageNumbers) {
    const page = pages[pageNumber - 1]
    if (!page) throw new Error(`Page ${pageNumber} was not found.`)
    const { width, height } = page.getSize()

    if (mode === 'watermark') {
      const position = form.watermarkPosition
      const rotation = Number(form.watermarkRotation)
      const opacity = Number(form.watermarkOpacity)
      if (watermarkImage) {
        const maxWidth = width * (Number(form.watermarkImageSize) / 100)
        const maxHeight = height * (Number(form.watermarkImageSize) / 100)
        const scale = Math.min(
          maxWidth / watermarkImage.width,
          maxHeight / watermarkImage.height
        )
        const imageWidth = watermarkImage.width * scale
        const imageHeight = watermarkImage.height * scale
        const x = (width - imageWidth) / 2
        const y =
          position === 'top'
            ? height - imageHeight - 28
            : position === 'bottom'
              ? 28
              : (height - imageHeight) / 2
        page.drawImage(watermarkImage, {
          x,
          y,
          width: imageWidth,
          height: imageHeight,
          opacity,
          rotate: degrees(rotation),
        })
      } else {
        const text = form.watermarkText.trim()
        const requestedFontSize = Number(form.watermarkFontSize)
        const requestedWidth = font.widthOfTextAtSize(text, requestedFontSize)
        const maxTextWidth = Math.max(1, width - 56)
        const fontSize =
          requestedWidth > maxTextWidth
            ? (requestedFontSize * maxTextWidth) / requestedWidth
            : requestedFontSize
        const textWidth = font.widthOfTextAtSize(text, fontSize)
        const { x, y } = textPosition(
          textWidth,
          fontSize,
          width,
          height,
          position
        )
        page.drawText(text, {
          x,
          y,
          size: fontSize,
          font,
          color: colorFromHex(form.watermarkColor),
          opacity,
          rotate: degrees(rotation),
        })
      }
    } else if (mode === 'page-numbers') {
      const number =
        Number(form.pageNumberStart) + pageNumber - 1
      const text =
        form.pageNumberFormat === 'page-of'
          ? `Page ${number} of ${pageCount}`
          : form.pageNumberFormat === 'padded'
            ? String(number).padStart(2, '0')
            : String(number)
      const fontSize = Number(form.pageNumberFontSize)
      const { x, size } = alignedTextX(
        text,
        font,
        fontSize,
        width,
        form.pageNumberAlignment
      )
      page.drawText(text, {
        x,
        y:
          form.pageNumberVertical === 'top'
            ? Math.max(12, height - size - 20)
            : 18,
        size,
        font,
        color: colorFromHex(form.pageNumberColor),
      })
    } else if (mode === 'headers-footers') {
      const fontSize = Number(form.headerFooterFontSize)
      const color = colorFromHex(form.headerFooterColor)
      if (form.headerText.trim()) {
        const { x, size } = alignedTextX(
          form.headerText,
          font,
          fontSize,
          width,
          form.headerAlignment
        )
        page.drawText(form.headerText, {
          x,
          y: Math.max(16, height - size - 16),
          size,
          font,
          color,
        })
      }
      if (form.footerText.trim()) {
        const { x, size } = alignedTextX(
          form.footerText,
          font,
          fontSize,
          width,
          form.footerAlignment
        )
        page.drawText(form.footerText, {
          x,
          y: 16,
          size,
          font,
          color,
        })
      }
    }
  }

  const bytes = await pdf.save()
  return {
    bytes,
    previewPageNumber: targetPageNumbers[0],
    appliedPageCount: targetSet.size,
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function PDFCustomizationPage() {
  const inputRef = useRef(null)
  const imageInputRef = useRef(null)
  const canvasRef = useRef(null)
  const resultUrlRef = useRef(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedMode = searchParams.get('tool')
  const initialMode = modes.some((mode) => mode.id === requestedMode)
    ? requestedMode
    : 'watermark'
  const [mode, setMode] = useState(initialMode)
  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [watermarkImageFile, setWatermarkImageFile] = useState(null)
  const [form, setForm] = useState(initialForm)
  const [previewOutput, setPreviewOutput] = useState(null)
  const [resultUrl, setResultUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyMessage, setBusyMessage] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(
    () => () => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    },
    []
  )

  function clearResult() {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    resultUrlRef.current = null
    setResultUrl('')
  }

  function invalidatePreview() {
    clearResult()
    setPreviewOutput(null)
    setError('')
    setSuccess('')
    if (canvasRef.current) {
      canvasRef.current.width = 0
      canvasRef.current.height = 0
    }
  }

  function updateForm(values) {
    setForm((current) => ({ ...current, ...values }))
    invalidatePreview()
  }

  function selectMode(nextMode) {
    setMode(nextMode)
    setSearchParams({ tool: nextMode }, { replace: true })
    invalidatePreview()
    setError('')
    setSuccess('')
  }

  async function handleSelectedPdf(selected) {
    if (!selected) return

    invalidatePreview()
    setFile(null)
    setPageCount(0)
    setWatermarkImageFile(null)
    setError('')

    if (
      selected.type !== 'application/pdf' &&
      !selected.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please choose a PDF file.')
      return
    }

    try {
      const pdf = await PDFDocument.load(await selected.arrayBuffer())
      const count = pdf.getPageCount()
      if (count < 1) throw new Error('The PDF does not contain any pages.')
      setFile(selected)
      setPageCount(count)
      setForm((current) => ({ ...current, scope: 'all', pageRange: '' }))
    } catch (uploadError) {
      console.error(uploadError)
      setError(
        uploadError.message ||
          'Unable to open this PDF. It may be damaged or password-protected.'
      )
    }
  }

  function handlePdfUpload(event) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    void handleSelectedPdf(selected)
  }

  function handleImageUpload(event) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return
    if (!['image/png', 'image/jpeg'].includes(selected.type)) {
      setError('Watermark images must be PNG or JPEG files.')
      return
    }
    setWatermarkImageFile(selected)
    invalidatePreview()
    setError('')
  }

  function reset() {
    invalidatePreview()
    setFile(null)
    setPageCount(0)
    setWatermarkImageFile(null)
    setForm(initialForm)
    if (inputRef.current) inputRef.current.value = ''
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  function getSettingsKey() {
    return JSON.stringify({
      mode,
      form,
      file: file ? [file.name, file.size, file.lastModified] : null,
      image: watermarkImageFile
        ? [
            watermarkImageFile.name,
            watermarkImageFile.size,
            watermarkImageFile.lastModified,
          ]
        : null,
    })
  }

  async function renderPreview(bytes, pageNumber) {
    const loadingTask = getDocument({ data: bytes.slice() })
    try {
      const pdf = await loadingTask.promise
      const page = await pdf.getPage(pageNumber)
      const canvas = canvasRef.current
      const context = canvas?.getContext('2d', { alpha: false })
      if (!canvas || !context) {
        throw new Error('Your browser could not create the PDF preview.')
      }
      const baseViewport = page.getViewport({ scale: 1 })
      const scale = Math.min(
        1,
        640 / baseViewport.width,
        780 / baseViewport.height
      )
      const viewport = page.getViewport({ scale })
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({
        canvasContext: context,
        viewport,
        background: 'rgb(255, 255, 255)',
      }).promise
    } finally {
      loadingTask.destroy()
    }
  }

  async function createPreview() {
    if (!file) {
      setError('Upload a PDF before creating a preview.')
      return
    }

    setBusy(true)
    setBusyMessage('Applying settings to a preview copy…')
    setError('')
    setSuccess('')
    clearResult()
    setPreviewOutput(null)

    try {
      const customized = await customizePDF(
        file,
        mode,
        form,
        watermarkImageFile,
        pageCount
      )
      await renderPreview(customized.bytes, customized.previewPageNumber)
      setPreviewOutput({
        ...customized,
        settingsKey: getSettingsKey(),
      })
      setSuccess(
        `Preview shows page ${customized.previewPageNumber} with changes applied to ${customized.appliedPageCount} page(s).`
      )
    } catch (previewError) {
      console.error(previewError)
      setError(previewError.message || 'Unable to create the PDF preview.')
    } finally {
      setBusy(false)
      setBusyMessage('')
    }
  }

  function applyAndDownload() {
    if (!previewOutput || previewOutput.settingsKey !== getSettingsKey()) {
      setError('Create a fresh preview before applying these settings.')
      return
    }
    clearResult()
    const blob = new Blob([previewOutput.bytes], { type: 'application/pdf' })
    const url = URL.createObjectURL(blob)
    resultUrlRef.current = url
    setResultUrl(url)
    setSuccess('Your customized PDF is ready to download.')
  }

  const titles = {
    watermark: 'Add a watermark',
    'page-numbers': 'Add page numbers',
    'headers-footers': 'Add headers and footers',
  }

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <header className="border-b border-[#eeeaf4] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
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

      <main className="mx-auto max-w-7xl px-5 py-8 sm:py-10">
        <Link
          to="/tools"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#716782] hover:text-[#7041d8]"
        >
          <ArrowLeft size={16} />
          Back to Tools Hub
        </Link>

        <div className="mb-7">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#7041d8]">
            PDF Customization
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#251b37] sm:text-4xl">
            {titles[mode]}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#766d84] sm:text-base">
            Add page elements directly to your PDF. Changes are applied locally
            and the preview uses the same PDF processing as the download.
          </p>
        </div>

        <nav
          aria-label="PDF customization tools"
          className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-[#eeeaf4] bg-white p-2"
        >
          {modes.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectMode(item.id)}
              aria-current={mode === item.id ? 'page' : undefined}
              disabled={busy}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                mode === item.id
                  ? 'bg-[#7041d8] text-white shadow-sm'
                  : 'text-[#716782] hover:bg-[#f5f0ff] hover:text-[#7041d8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)]">
          <section className="rounded-2xl border border-[#eeeaf4] bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">PDF and settings</h2>
                <p className="mt-1 text-sm text-[#81788e]">
                  Upload once, then preview before downloading.
                </p>
              </div>
              {file && (
                <button
                  type="button"
                  onClick={reset}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#7041d8] hover:bg-[#f5f0ff] disabled:opacity-50"
                >
                  <RotateCcw size={16} />
                  Reset
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => !busy && inputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                if (!busy) {
                  void handleSelectedPdf(event.dataTransfer.files[0])
                }
              }}
              disabled={busy}
              className="flex min-h-36 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d6c6f4] bg-[#fbf9ff] px-5 py-7 text-center transition hover:border-[#8c66df] hover:bg-[#f7f2ff] disabled:cursor-not-allowed"
            >
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#eee6ff] text-[#7041d8]">
                <Upload size={22} />
              </span>
              <span className="font-semibold">
                {file ? 'Choose a different PDF' : 'Drop a PDF here or browse'}
              </span>
              <span className="mt-1 text-xs text-[#81788e]">PDF files only</span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handlePdfUpload}
              className="hidden"
              disabled={busy}
            />

            {file && (
              <div className="mt-4 flex min-w-0 items-center gap-3 rounded-xl border border-[#eeeaf4] bg-[#fcfbfe] p-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500">
                  <FileText size={21} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{file.name}</p>
                  <p className="mt-1 text-xs text-[#81788e]">
                    {formatBytes(file.size)} · {pageCount}{' '}
                    {pageCount === 1 ? 'page' : 'pages'}
                  </p>
                </div>
              </div>
            )}

            {mode === 'watermark' && (
              <div className="mt-7 space-y-5">
                <fieldset>
                  <legend className="mb-2 text-sm font-bold">Watermark type</legend>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ['text', 'Text watermark'],
                      ['image', 'Image watermark'],
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={form.watermarkType === value}
                        disabled={busy}
                        onClick={() => updateForm({ watermarkType: value })}
                        className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                          form.watermarkType === value
                            ? 'border-[#7041d8] bg-[#f7f2ff] text-[#7041d8]'
                            : 'border-[#e8e2ef] text-[#716782]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {form.watermarkType === 'text' ? (
                  <>
                    <label className="block text-sm font-semibold">
                      Watermark text
                      <input
                        value={form.watermarkText}
                        maxLength={120}
                        disabled={busy}
                        onChange={(event) =>
                          updateForm({ watermarkText: event.target.value })
                        }
                        className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal outline-none focus:border-[#8c66df] focus:ring-2 focus:ring-[#7041d8]/10"
                      />
                    </label>
                    <p className="text-xs text-[#81788e]">
                      Long watermark text scales down to fit the page width.
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-sm font-semibold">
                        Font family
                        <select
                          value={form.watermarkFont}
                          disabled={busy}
                          onChange={(event) =>
                            updateForm({ watermarkFont: event.target.value })
                          }
                          className="mt-2 w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 font-normal"
                        >
                          {Object.keys(fontVariants).map((family) => (
                            <option key={family} value={family}>
                              {family}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-sm font-semibold">
                        Font size (pt)
                        <input
                          type="number"
                          min="6"
                          max="144"
                          value={form.watermarkFontSize}
                          disabled={busy}
                          onChange={(event) =>
                            updateForm({ watermarkFontSize: event.target.value })
                          }
                          className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={form.watermarkBold}
                          disabled={busy}
                          onChange={(event) =>
                            updateForm({ watermarkBold: event.target.checked })
                          }
                          className="accent-[#7041d8]"
                        />
                        Bold
                      </label>
                      <label className="flex items-center gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={form.watermarkItalic}
                          disabled={busy}
                          onChange={(event) =>
                            updateForm({ watermarkItalic: event.target.checked })
                          }
                          className="accent-[#7041d8]"
                        />
                        Italic
                      </label>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-sm font-semibold">
                      Watermark image (PNG or JPEG)
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/png,image/jpeg"
                        disabled={busy}
                        onChange={handleImageUpload}
                        className="mt-2 block w-full rounded-lg border border-[#e6e0ed] p-2 text-sm"
                      />
                    </label>
                    {watermarkImageFile && (
                      <p className="mt-2 truncate text-xs text-[#81788e]">
                        Selected: {watermarkImageFile.name}
                      </p>
                    )}
                    <label className="mt-4 block text-sm font-semibold">
                      Image size: {form.watermarkImageSize}% of page bounds
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={form.watermarkImageSize}
                        disabled={busy}
                        onChange={(event) =>
                          updateForm({
                            watermarkImageSize: Number(event.target.value),
                          })
                        }
                        className="mt-2 block w-full accent-[#7041d8]"
                      />
                    </label>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Position
                    <select
                      value={form.watermarkPosition}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ watermarkPosition: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 font-normal"
                    >
                      <option value="center">Center</option>
                      <option value="top">Top</option>
                      <option value="bottom">Bottom</option>
                      <option value="diagonal">Diagonal / center</option>
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    Rotation (degrees)
                    <input
                      type="number"
                      min="-180"
                      max="180"
                      value={form.watermarkRotation}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ watermarkRotation: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal"
                    />
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Watermark color
                    <input
                      type="color"
                      value={form.watermarkColor}
                      disabled={busy || form.watermarkType === 'image'}
                      onChange={(event) =>
                        updateForm({ watermarkColor: event.target.value })
                      }
                      className="mt-2 block h-10 w-full rounded-lg border border-[#e6e0ed] bg-white p-1"
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Opacity: {Math.round(form.watermarkOpacity * 100)}%
                    <input
                      type="range"
                      min="5"
                      max="100"
                      value={Math.round(form.watermarkOpacity * 100)}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({
                          watermarkOpacity: Number(event.target.value) / 100,
                        })
                      }
                      className="mt-2 block w-full accent-[#7041d8]"
                    />
                  </label>
                </div>
              </div>
            )}

            {mode === 'page-numbers' && (
              <div className="mt-7 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Number format
                    <select
                      value={form.pageNumberFormat}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ pageNumberFormat: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 font-normal"
                    >
                      <option value="plain">1, 2, 3…</option>
                      <option value="page-of">Page 1 of 10</option>
                      <option value="padded">01, 02, 03…</option>
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    Starting number
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.pageNumberStart}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ pageNumberStart: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal"
                    />
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block text-sm font-semibold">
                    Vertical position
                    <select
                      value={form.pageNumberVertical}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ pageNumberVertical: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 font-normal"
                    >
                      <option value="bottom">Bottom</option>
                      <option value="top">Top</option>
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    Alignment
                    <select
                      value={form.pageNumberAlignment}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ pageNumberAlignment: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 font-normal"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    Font size (pt)
                    <input
                      type="number"
                      min="6"
                      max="48"
                      value={form.pageNumberFontSize}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ pageNumberFontSize: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal"
                    />
                  </label>
                </div>
                <label className="block max-w-xs text-sm font-semibold">
                  Font color
                  <input
                    type="color"
                    value={form.pageNumberColor}
                    disabled={busy}
                    onChange={(event) =>
                      updateForm({ pageNumberColor: event.target.value })
                    }
                    className="mt-2 block h-10 w-full rounded-lg border border-[#e6e0ed] bg-white p-1"
                  />
                </label>
              </div>
            )}

            {mode === 'headers-footers' && (
              <div className="mt-7 space-y-5">
                <label className="block text-sm font-semibold">
                  Header text
                  <input
                    value={form.headerText}
                    maxLength={200}
                    disabled={busy}
                    onChange={(event) =>
                      updateForm({ headerText: event.target.value })
                    }
                    placeholder="Optional header"
                    className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal"
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Header alignment
                    <select
                      value={form.headerAlignment}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ headerAlignment: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 font-normal"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">
                    Footer alignment
                    <select
                      value={form.footerAlignment}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ footerAlignment: event.target.value })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] bg-white px-3 py-2.5 font-normal"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </label>
                </div>
                <label className="block text-sm font-semibold">
                  Footer text
                  <input
                    value={form.footerText}
                    maxLength={200}
                    disabled={busy}
                    onChange={(event) =>
                      updateForm({ footerText: event.target.value })
                    }
                    placeholder="Optional footer"
                    className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal"
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Font size (pt)
                    <input
                      type="number"
                      min="6"
                      max="48"
                      value={form.headerFooterFontSize}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({
                          headerFooterFontSize: event.target.value,
                        })
                      }
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal"
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    Font color
                    <input
                      type="color"
                      value={form.headerFooterColor}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ headerFooterColor: event.target.value })
                      }
                      className="mt-2 block h-10 w-full rounded-lg border border-[#e6e0ed] bg-white p-1"
                    />
                  </label>
                </div>
                <p className="text-xs leading-5 text-[#81788e]">
                  Text is placed in the top and bottom page margins. Long labels
                  shrink to fit the available width where possible.
                </p>
              </div>
            )}

            {file && (
              <div className="mt-7 border-t border-[#eeeaf4] pt-6">
                <h3 className="text-sm font-bold">Pages to customize</h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {[
                    ['all', 'All pages'],
                    ['selected', 'Selected pages'],
                    ['exclude', 'All except'],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={form.scope === value}
                      disabled={busy}
                      onClick={() => updateForm({ scope: value })}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                        form.scope === value
                          ? 'border-[#7041d8] bg-[#f7f2ff] text-[#7041d8]'
                          : 'border-[#e8e2ef] text-[#716782]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {form.scope !== 'all' && (
                  <label className="mt-4 block text-sm font-semibold">
                    {form.scope === 'selected'
                      ? 'Pages to include'
                      : 'Pages to exclude'}
                    <input
                      value={form.pageRange}
                      disabled={busy}
                      onChange={(event) =>
                        updateForm({ pageRange: event.target.value })
                      }
                      placeholder="Example: 1, 3-5, 8"
                      className="mt-2 w-full rounded-lg border border-[#e6e0ed] px-3 py-2.5 font-normal outline-none focus:border-[#8c66df]"
                    />
                    <span className="mt-1 block text-xs font-normal text-[#81788e]">
                      Enter page numbers or inclusive ranges from 1 to {pageCount}.
                    </span>
                  </label>
                )}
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
            {success && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <p>{success}</p>
              </div>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={createPreview}
                disabled={!file || busy}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#d8c9f3] px-4 py-3 text-sm font-bold text-[#7041d8] hover:bg-[#f7f2ff] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Image size={17} />
                )}
                {busy ? busyMessage : 'Preview changes'}
              </button>
              <button
                type="button"
                onClick={applyAndDownload}
                disabled={!previewOutput || busy}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#7041d8] px-4 py-3 text-sm font-bold text-white hover:bg-[#5d31c0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={17} />
                Apply changes
              </button>
            </div>
            {resultUrl && (
              <a
                href={resultUrl}
                download={`customized-${file?.name || 'document.pdf'}`}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white hover:bg-green-700"
              >
                <Download size={17} />
                Download customized PDF
              </a>
            )}
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-[#eeeaf4] bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold">Preview</h2>
                  <p className="mt-1 text-xs text-[#81788e]">
                    {previewOutput
                      ? `Customized page ${previewOutput.previewPageNumber}`
                      : 'Generate a preview to inspect the final placement.'}
                  </p>
                </div>
                {previewOutput && (
                  <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                    Ready
                  </span>
                )}
              </div>
              <div
                className={`min-h-72 items-center justify-center overflow-auto rounded-xl bg-[#f2eff7] p-3 ${
                  previewOutput ? 'flex' : 'hidden'
                }`}
              >
                <canvas
                  ref={canvasRef}
                  aria-label={`Customized PDF page ${previewOutput?.previewPageNumber || 1} preview`}
                  className="max-h-[70vh] max-w-full bg-white shadow-md"
                />
              </div>
              {!previewOutput && (
                <div className="flex min-h-72 flex-col items-center justify-center rounded-xl bg-[#faf9fc] px-6 text-center">
                  {busy ? (
                    <Loader2 size={26} className="animate-spin text-[#7041d8]" />
                  ) : (
                    <FileText size={28} className="text-[#b0a7bc]" />
                  )}
                  <p className="mt-3 text-sm font-semibold text-[#716782]">
                    {busy ? 'Preparing your preview…' : 'No preview yet'}
                  </p>
                  {file && !busy && (
                    <p className="mt-1 text-xs text-[#93899f]">
                      Preview output updates after you select “Preview changes”.
                    </p>
                  )}
                </div>
              )}
            </section>

            <div className="flex items-start gap-3 rounded-2xl border border-[#e7dcfa] bg-[#f7f2ff] p-5">
              <ShieldCheck size={21} className="mt-0.5 shrink-0 text-[#7041d8]" />
              <div>
                <h3 className="text-sm font-bold">Original pages are preserved</h3>
                <p className="mt-1 text-xs leading-5 text-[#766d84]">
                  Text and image elements are drawn onto the existing PDF pages.
                  Page dimensions and original page content are retained.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
