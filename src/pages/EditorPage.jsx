
import { useEffect, useRef, useState } from 'react'
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  Upload,
  Download,
  FileText,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CopyPlus,
  GripVertical,
  RotateCw,
  Undo2,
  Redo2,
  Bold,
  Minus,
  ArrowLeft,
  X,
  Type,
  Highlighter,
  Pencil,
  ImagePlus,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

GlobalWorkerOptions.workerSrc = workerUrl

const editorTools = [
  { id: 'text', name: 'Add Text', icon: Type },
  { id: 'highlight', name: 'Highlight', icon: Highlighter },
  { id: 'draw', name: 'Draw', icon: Pencil },
  { id: 'image', name: 'Add Image', icon: ImagePlus },
  { id: 'rotate', name: 'Rotate Page', icon: RotateCw },
  { id: 'delete', name: 'Delete Page', icon: Trash2 },
]

const pdfFonts = {
  Helvetica: StandardFonts.Helvetica,
  TimesRoman: StandardFonts.TimesRoman,
  Courier: StandardFonts.Courier,
}

const pdfBoldFonts = {
  Helvetica: StandardFonts.HelveticaBold,
  TimesRoman: StandardFonts.TimesRomanBold,
  Courier: StandardFonts.CourierBold,
}

const cssFonts = {
  Helvetica: 'Arial, sans-serif',
  TimesRoman: 'Georgia, serif',
  Courier: 'monospace',
}

function getColor(hex) {
  const value = hex.replace('#', '')
  const r = parseInt(value.substring(0, 2), 16) / 255
  const g = parseInt(value.substring(2, 4), 16) / 255
  const b = parseInt(value.substring(4, 6), 16) / 255

  return rgb(r, g, b)
}

function getPdfPoint(viewport, point) {
  const [x, y] = viewport.convertToPdfPoint(
    point.x * viewport.width,
    point.y * viewport.height
  )
  return { x, y }
}

function rotatePDFPages(document, pageNumbers, angle = 90) {
  const pages = document.getPages()

  pageNumbers.forEach((pageNumber) => {
    const page = pages[pageNumber - 1]
    if (!page) throw new Error('Selected page was not found.')
    page.setRotation(degrees((page.getRotation().angle + angle) % 360))
  })
}

function PageThumbnail({
  pdfDocument,
  pageNumber,
  isCurrent,
  isChecked,
  isDragging,
  isDropTarget,
  scrollRoot,
  onSelect,
  onToggle,
  onDragStart,
  onDragEnter,
  onDrop,
  onDragEnd,
}) {
  const wrapperRef = useRef(null)
  const canvasRef = useRef(null)
  const [isVisible, setIsVisible] = useState(
    () => typeof IntersectionObserver === 'undefined'
  )

  useEffect(() => {
    const element = wrapperRef.current
    if (!element) return

    if (typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { root: scrollRoot.current, rootMargin: '120px' }
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [scrollRoot])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!pdfDocument || !canvas || !isVisible) return

    let cancelled = false
    let renderTask
    const context = canvas.getContext('2d', { alpha: false })

    if (!context) return

    pdfDocument
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return

        const baseViewport = page.getViewport({ scale: 1 })
        const scale = Math.min(104 / baseViewport.width, 132 / baseViewport.height)
        const viewport = page.getViewport({ scale })

        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        canvas.style.width = `${Math.ceil(viewport.width)}px`
        canvas.style.height = `${Math.ceil(viewport.height)}px`

        renderTask = page.render({ canvasContext: context, viewport })
        return renderTask.promise
      })
      .catch((renderError) => {
        if (!cancelled && renderError?.name !== 'RenderingCancelledException') {
          console.error(renderError)
        }
      })

    return () => {
      cancelled = true
      renderTask?.cancel()
    }
  }, [pdfDocument, pageNumber, isVisible])

  return (
    <article
      ref={wrapperRef}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', String(pageNumber))
        onDragStart(pageNumber)
      }}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }}
      onDragEnter={(event) => {
        event.preventDefault()
        onDragEnter(pageNumber)
      }}
      onDrop={(event) => {
        event.preventDefault()
        const sourcePage = Number(event.dataTransfer.getData('text/plain'))
        onDrop(sourcePage, pageNumber)
      }}
      onDragEnd={onDragEnd}
      className={`group relative rounded-xl border p-2 transition ${
        isDropTarget
          ? 'border-[#7041d8] bg-[#f3edff] ring-2 ring-[#d9c8ff]'
          : isCurrent
            ? 'border-[#7041d8] bg-[#f8f4ff] shadow-sm'
            : 'border-[#eeeaf4] bg-white hover:border-[#d9c8ff]'
      } ${isDragging ? 'opacity-45' : ''}`}
      aria-label={`Page ${pageNumber}${isCurrent ? ', selected for preview' : ''}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#716782]">
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => onToggle(pageNumber)}
            onClick={(event) => event.stopPropagation()}
            aria-label={`Select page ${pageNumber} for page actions`}
            className="h-3.5 w-3.5 accent-[#7041d8]"
          />
          Page {pageNumber}
        </label>
        <GripVertical
          size={15}
          aria-hidden="true"
          className="text-[#b8afc4] transition group-hover:text-[#7041d8]"
        />
      </div>
      <button
        type="button"
        onClick={() => onSelect(pageNumber)}
        aria-current={isCurrent ? 'page' : undefined}
        aria-label={`Show page ${pageNumber}`}
        className="flex h-[140px] w-full items-center justify-center overflow-hidden rounded-lg bg-[#f5f3f8] p-1"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="max-h-full max-w-full bg-white shadow-sm"
        />
      </button>
    </article>
  )
}

export default function EditorPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTool = searchParams.get('tool')
  const initialTool = editorTools.some((tool) => tool.id === requestedTool)
    ? requestedTool
    : 'text'

  const [file, setFile] = useState(null)
  const [pdfBytes, setPdfBytes] = useState(null)
  const [previewDocument, setPreviewDocument] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [previewWidth, setPreviewWidth] = useState(0)
  const [renderedSize, setRenderedSize] = useState({ width: 0, height: 0 })
  const [previewScale, setPreviewScale] = useState(1)
  const [pageCount, setPageCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [documentRevision, setDocumentRevision] = useState(0)
  const [selectedPages, setSelectedPages] = useState([])
  const [pagesExpanded, setPagesExpanded] = useState(true)
  const [draggedPage, setDraggedPage] = useState(null)
  const [dropTargetPage, setDropTargetPage] = useState(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [zoom, setZoom] = useState(100)
  const [fitToWidth, setFitToWidth] = useState(true)

  const [activeTool, setActiveTool] = useState(initialTool)
  const [rotationAngle, setRotationAngle] = useState(90)
  const [textValue, setTextValue] = useState('Your text here')
  const [fontSize, setFontSize] = useState(18)
  const [selectedColor, setSelectedColor] = useState('#7041d8')
  const [fontFamily, setFontFamily] = useState('Helvetica')
  const [boldText, setBoldText] = useState(false)
  const [highlightColor, setHighlightColor] = useState('#ffe66d')
  const [strokeWidth, setStrokeWidth] = useState(3)
  const [imageSource, setImageSource] = useState(null)
  const [elements, setElements] = useState([])
  const [selectedElementId, setSelectedElementId] = useState(null)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const [drawDraft, setDrawDraft] = useState(null)

  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const previewContainerRef = useRef(null)
  const thumbnailListRef = useRef(null)
  const renderTaskRef = useRef(null)
  const elementsRef = useRef([])
  const undoStackRef = useRef([])
  const redoStackRef = useRef([])
  const interactionStartRef = useRef(null)
  const textEditStartRef = useRef(null)
  const selectedElement = elements.find(
    (element) => element.id === selectedElementId
  )

  useEffect(() => {
    const container = previewContainerRef.current
    if (!container) return

    const updateWidth = () => setPreviewWidth(container.clientWidth)
    updateWidth()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth)
      return () => window.removeEventListener('resize', updateWidth)
    }

    const observer = new ResizeObserver(updateWidth)
    observer.observe(container)

    return () => {
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!pdfBytes) return

    let cancelled = false

    const loadingTask = getDocument({ data: new Uint8Array(pdfBytes) })

    loadingTask.promise
      .then((document) => {
        if (cancelled) {
          document.destroy()
          return
        }

        setPreviewDocument(document)
        setPreviewLoading(false)
      })
      .catch((previewLoadError) => {
        if (cancelled) return

        console.error(previewLoadError)
        setPreviewError('Unable to render this PDF preview.')
        setPreviewLoading(false)
      })

    return () => {
      cancelled = true
      renderTaskRef.current?.cancel()
      renderTaskRef.current = null
      loadingTask.destroy()
    }
  }, [pdfBytes])

  useEffect(() => {
    if (!previewDocument || !canvasRef.current || previewWidth <= 0) return

    let cancelled = false
    const canvas = canvasRef.current
    const context = canvas.getContext('2d', { alpha: false })

    if (!context) {
      setPreviewError('Your browser could not create a PDF preview canvas.')
      setPreviewLoading(false)
      return
    }

    setPreviewLoading(true)
    setPreviewError('')

    previewDocument
      .getPage(currentPage)
      .then((page) => {
        if (cancelled) return

        const baseViewport = page.getViewport({ scale: 1 })
        const availableWidth = Math.max(200, previewWidth - 40)
        const fitScale = availableWidth / baseViewport.width
        const viewport = page.getViewport({
          scale: fitScale * (zoom / 100),
        })
        setPreviewScale(viewport.scale)
        const pixelRatio = window.devicePixelRatio || 1
        const outputScale = Math.min(
          pixelRatio,
          4096 / viewport.width,
          4096 / viewport.height,
          Math.sqrt(16_000_000 / (viewport.width * viewport.height))
        )

        canvas.width = Math.ceil(viewport.width * outputScale)
        canvas.height = Math.ceil(viewport.height * outputScale)
        canvas.style.width = `${Math.ceil(viewport.width)}px`
        canvas.style.height = `${Math.ceil(viewport.height)}px`
        setRenderedSize({
          width: Math.ceil(viewport.width),
          height: Math.ceil(viewport.height),
        })
        context.clearRect(0, 0, canvas.width, canvas.height)

        const renderTask = page.render({
          canvasContext: context,
          viewport,
          transform:
            outputScale === 1
              ? null
              : [outputScale, 0, 0, outputScale, 0, 0],
        })
        renderTaskRef.current = renderTask

        return renderTask.promise
      })
      .then(() => {
        if (!cancelled) setPreviewLoading(false)
      })
      .catch((renderError) => {
        if (cancelled || renderError?.name === 'RenderingCancelledException') {
          return
        }

        console.error(renderError)
        setPreviewError('Unable to render this PDF page.')
        setPreviewLoading(false)
      })

    return () => {
      cancelled = true
      renderTaskRef.current?.cancel()
      renderTaskRef.current = null
    }
  }, [previewDocument, currentPage, previewWidth, zoom])

  async function updatePreview(document, originalFile) {
    const savedBytes = await document.save()
    const newBytes = new Uint8Array(savedBytes)

    setPreviewDocument(null)
    setPreviewLoading(true)
    setPreviewError('')
    setPdfBytes(newBytes)
    setDocumentRevision((revision) => revision + 1)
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

      setPreviewDocument(null)
      setPreviewLoading(true)
      setPreviewError('')
      setFile(selectedFile)
      setPdfBytes(newBytes)
      setDocumentRevision((revision) => revision + 1)
      setPageCount(document.getPageCount())
      setCurrentPage(1)
      setSelectedPages([])
      elementsRef.current = []
      setElements([])
      setSelectedElementId(null)
      undoStackRef.current = []
      redoStackRef.current = []
      setCanUndo(false)
      setCanRedo(false)
      setZoom(100)
      setFitToWidth(true)
      setPreviewError('')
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
    setPreviewDocument(null)
    setPreviewLoading(false)
    setPreviewError('')
    setPageCount(0)
    setCurrentPage(1)
    setSelectedPages([])
    elementsRef.current = []
    setElements([])
    setSelectedElementId(null)
    undoStackRef.current = []
    redoStackRef.current = []
    setCanUndo(false)
    setCanRedo(false)
    setError('')
    setSuccess('')
    setZoom(100)
    setFitToWidth(true)
  }

  function publishElements(nextElements) {
    elementsRef.current = nextElements
    setElements(nextElements)
  }

  function commitElements(nextElements, previousElements = elementsRef.current) {
    undoStackRef.current = [
      ...undoStackRef.current.slice(-99),
      previousElements,
    ]
    redoStackRef.current = []
    setCanUndo(true)
    setCanRedo(false)
    publishElements(nextElements)
  }

  function undoEdit() {
    if (undoStackRef.current.length === 0) return
    const previous = undoStackRef.current.at(-1)
    undoStackRef.current = undoStackRef.current.slice(0, -1)
    redoStackRef.current = [...redoStackRef.current, elementsRef.current]
    publishElements(previous)
    setCanUndo(undoStackRef.current.length > 0)
    setCanRedo(true)
    setSelectedElementId(null)
  }

  function redoEdit() {
    if (redoStackRef.current.length === 0) return
    const next = redoStackRef.current.at(-1)
    redoStackRef.current = redoStackRef.current.slice(0, -1)
    undoStackRef.current = [...undoStackRef.current, elementsRef.current]
    publishElements(next)
    setCanUndo(true)
    setCanRedo(redoStackRef.current.length > 0)
    setSelectedElementId(null)
  }

  function updateSelectedElement(changes) {
    if (!elementsRef.current.some((element) => element.id === selectedElementId)) {
      return
    }

    const next = elementsRef.current.map((element) =>
      element.id === selectedElementId ? { ...element, ...changes } : element
    )
    commitElements(next)
  }

  function removeSelectedElement() {
    if (!selectedElementId) return
    commitElements(
      elementsRef.current.filter((element) => element.id !== selectedElementId)
    )
    setSelectedElementId(null)
  }

  function normalizedPoint(event) {
    const bounds = overlayRef.current?.getBoundingClientRect()
    if (!bounds || bounds.width <= 0 || bounds.height <= 0) return null
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    }
  }

  function handleSurfacePointerDown(event) {
    if (loading || !file || !['highlight', 'draw'].includes(activeTool)) return
    if (event.button !== 0) return
    const point = normalizedPoint(event)
    if (!point) return

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setSelectedElementId(null)
    setDrawDraft(
      activeTool === 'draw'
        ? { type: 'draw', points: [point] }
        : { type: 'highlight', start: point, end: point }
    )
  }

  function handleSurfacePointerMove(event) {
    if (!drawDraft) return
    const point = normalizedPoint(event)
    if (!point) return

    if (drawDraft.type === 'draw') {
      setDrawDraft((draft) =>
        draft ? { ...draft, points: [...draft.points, point] } : draft
      )
    } else {
      setDrawDraft((draft) => (draft ? { ...draft, end: point } : draft))
    }
  }

  function finishSurfacePointer() {
    if (!drawDraft) return

    let element
    if (drawDraft.type === 'draw' && drawDraft.points.length > 1) {
      element = {
        id: crypto.randomUUID(),
        type: 'draw',
        page: currentPage,
        points: drawDraft.points,
        color: selectedColor,
        strokeWidth: Number(strokeWidth),
      }
    } else if (drawDraft.type === 'highlight') {
      const x = Math.min(drawDraft.start.x, drawDraft.end.x)
      const y = Math.min(drawDraft.start.y, drawDraft.end.y)
      const width = Math.abs(drawDraft.end.x - drawDraft.start.x)
      const height = Math.abs(drawDraft.end.y - drawDraft.start.y)
      if (width > 0.005 && height > 0.005) {
        element = {
          id: crypto.randomUUID(),
          type: 'highlight',
          page: currentPage,
          x,
          y,
          width,
          height,
          color: highlightColor,
        }
      }
    }

    if (element) {
      commitElements([...elementsRef.current, element])
      setSelectedElementId(element.id)
    }
    setDrawDraft(null)
  }

  function addTextAtPoint(event) {
    if (activeTool !== 'text' || event.target !== overlayRef.current) return
    const point = normalizedPoint(event)
    if (!point) return

    const element = {
      id: crypto.randomUUID(),
      type: 'text',
      page: currentPage,
      x: Math.min(point.x, 0.56),
      y: Math.min(point.y, 0.9),
      width: 0.44,
      height: 0.08,
      text: textValue,
      fontSize: Number(fontSize),
      fontFamily,
      bold: boldText,
      color: selectedColor,
    }
    commitElements([...elementsRef.current, element])
    setSelectedElementId(element.id)
    setTextValue(element.text)
  }

  function handleElementPointerDown(event, element, mode = 'move') {
    if (event.button !== 0 || loading) return
    event.preventDefault()
    event.stopPropagation()
    const point = normalizedPoint(event)
    if (!point) return

    selectElement(element)
    interactionStartRef.current = {
      id: element.id,
      mode,
      point,
      elements: elementsRef.current,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handleElementPointerMove(event) {
    const interaction = interactionStartRef.current
    if (!interaction) return
    const point = normalizedPoint(event)
    if (!point) return

    const dx = point.x - interaction.point.x
    const dy = point.y - interaction.point.y
    const nextElements = elementsRef.current.map((element) => {
      if (element.id !== interaction.id) return element

      if (interaction.mode === 'resize') {
        return {
          ...element,
          width: Math.max(0.02, Math.min(1 - element.x, element.width + dx)),
          height: Math.max(0.02, Math.min(1 - element.y, element.height + dy)),
        }
      }

      if (element.type === 'draw') {
        return {
          ...element,
          points: element.points.map((pathPoint) => ({
            x: Math.max(0, Math.min(1, pathPoint.x + dx)),
            y: Math.max(0, Math.min(1, pathPoint.y + dy)),
          })),
        }
      }

      return {
        ...element,
        x: Math.max(0, Math.min(1 - element.width, element.x + dx)),
        y: Math.max(0, Math.min(1 - element.height, element.y + dy)),
      }
    })
    publishElements(nextElements)
    interactionStartRef.current = { ...interaction, point }
  }

  function finishElementPointer() {
    const interaction = interactionStartRef.current
    if (!interaction) return
    interactionStartRef.current = null
    const changed = elementsRef.current.some((element, index) => {
      const original = interaction.elements[index]
      return (
        element.id === interaction.id &&
        JSON.stringify(element) !== JSON.stringify(original)
      )
    })
    if (changed) {
      commitElements(elementsRef.current, interaction.elements)
    }
  }

  function updateTextElement(elementId, text) {
    const next = elementsRef.current.map((element) =>
      element.id === elementId ? { ...element, text } : element
    )
    publishElements(next)
  }

  function finishTextEdit() {
    const previous = textEditStartRef.current
    textEditStartRef.current = null
    if (!previous) return

    const currentText = elementsRef.current.find(
      (element) => element.id === selectedElementId
    )?.text
    const previousText = previous.find(
      (element) => element.id === selectedElementId
    )?.text
    if (currentText !== previousText) {
      commitElements(elementsRef.current, previous)
    }
  }

  function selectElement(element) {
    setSelectedElementId(element.id)
    if (element.type === 'text') {
      setTextValue(element.text)
      setFontSize(element.fontSize)
      setFontFamily(element.fontFamily)
      setBoldText(element.bold)
      setSelectedColor(element.color)
    } else if (element.type === 'highlight') {
      setHighlightColor(element.color)
    } else if (element.type === 'draw') {
      setSelectedColor(element.color)
      setStrokeWidth(element.strokeWidth)
    }
  }

  function handleEditorKeyDown(event) {
    const target = event.target
    const isEditingText =
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      if (isEditingText) return
      event.preventDefault()
      if (event.shiftKey) redoEdit()
      else undoEdit()
      return
    }
    if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      selectedElementId &&
      !isEditingText
    ) {
      event.preventDefault()
      removeSelectedElement()
    }
  }

  useEffect(() => {
    window.addEventListener('keydown', handleEditorKeyDown)
    return () => window.removeEventListener('keydown', handleEditorKeyDown)
  })

  function loadImageFile(event) {
    const selectedFile = event.target.files?.[0]
    if (!selectedFile) return
    if (!['image/png', 'image/jpeg'].includes(selectedFile.type)) {
      setError('Choose a JPG or PNG image.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () =>
        setImageSource({
          dataUrl: String(reader.result),
          name: selectedFile.name,
          aspectRatio: image.naturalWidth / image.naturalHeight,
        })
      image.onerror = () => setError('Unable to read this image.')
      image.src = String(reader.result)
    }
    reader.onerror = () => setError('Unable to read this image.')
    reader.readAsDataURL(selectedFile)
    event.target.value = ''
  }

  function placeImage(event) {
    if (!imageSource || activeTool !== 'image' || event.target !== overlayRef.current) {
      return
    }
    const point = normalizedPoint(event)
    if (!point) return
    const width = Math.min(0.3, 1 - point.x)
    const height = Math.min(
      0.35,
      1 - point.y,
      (width * renderedSize.width) /
        (renderedSize.height * imageSource.aspectRatio)
    )
    const element = {
      id: crypto.randomUUID(),
      type: 'image',
      page: currentPage,
      x: point.x,
      y: point.y,
      width,
      height,
      dataUrl: imageSource.dataUrl,
      name: imageSource.name,
    }
    commitElements([...elementsRef.current, element])
    setSelectedElementId(element.id)
  }

  async function downloadPDF() {
    if (!pdfBytes || !file) return

    setLoading(true)
    setError('')
    try {
      const pdfDocument = await PDFDocument.load(pdfBytes)
      for (const element of elements) {
        const page = pdfDocument.getPage(element.page - 1)
        const previewPage = await previewDocument.getPage(element.page)
        const viewport = previewPage.getViewport({ scale: 1 })

        if (element.type === 'text') {
          const fontKey = element.bold ? pdfBoldFonts[element.fontFamily] : pdfFonts[element.fontFamily]
          const font = await pdfDocument.embedFont(fontKey || StandardFonts.Helvetica)
          const baseline = getPdfPoint(viewport, {
            x: element.x,
            y: element.y + (element.fontSize * 1.2) / viewport.height,
          })
          page.drawText(element.text, {
            x: baseline.x,
            y: baseline.y,
            size: element.fontSize,
            font,
            color: getColor(element.color),
          })
        } else if (element.type === 'highlight') {
          const corners = [
            getPdfPoint(viewport, { x: element.x, y: element.y }),
            getPdfPoint(viewport, {
              x: element.x + element.width,
              y: element.y + element.height,
            }),
          ]
          page.drawRectangle({
            x: Math.min(corners[0].x, corners[1].x),
            y: Math.min(corners[0].y, corners[1].y),
            width: Math.abs(corners[1].x - corners[0].x),
            height: Math.abs(corners[1].y - corners[0].y),
            color: getColor(element.color),
            opacity: 0.38,
            borderWidth: 0,
          })
        } else if (element.type === 'draw') {
          for (let index = 1; index < element.points.length; index += 1) {
            page.drawLine({
              start: getPdfPoint(viewport, element.points[index - 1]),
              end: getPdfPoint(viewport, element.points[index]),
              thickness: element.strokeWidth,
              color: getColor(element.color),
              opacity: 1,
            })
          }
        } else if (element.type === 'image') {
          const imageBytes = Uint8Array.from(
            atob(element.dataUrl.split(',')[1]),
            (character) => character.charCodeAt(0)
          )
          const image = element.dataUrl.startsWith('data:image/png')
            ? await pdfDocument.embedPng(imageBytes)
            : await pdfDocument.embedJpg(imageBytes)
          const corners = [
            getPdfPoint(viewport, { x: element.x, y: element.y }),
            getPdfPoint(viewport, {
              x: element.x + element.width,
              y: element.y + element.height,
            }),
          ]
          page.drawImage(image, {
            x: Math.min(corners[0].x, corners[1].x),
            y: Math.min(corners[0].y, corners[1].y),
            width: Math.abs(corners[1].x - corners[0].x),
            height: Math.abs(corners[1].y - corners[0].y),
          })
        }
      }

      const bytes = await pdfDocument.save()
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `edited-${file.name}`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setSuccess('Your edited PDF is ready to download.')
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to export the edited PDF.')
    } finally {
      setLoading(false)
    }
  }

  function togglePageSelection(pageNumber) {
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > pageCount) {
      return
    }

    setSelectedPages((selected) =>
      selected.includes(pageNumber)
        ? selected.filter((number) => number !== pageNumber)
        : [...selected, pageNumber].sort((a, b) => a - b)
    )
  }

  function getReorderedPageNumber(pageNumber, fromPage, toPage) {
    const index = pageNumber - 1
    const fromIndex = fromPage - 1
    const toIndex = toPage - 1
    let nextIndex = index

    if (index === fromIndex) {
      nextIndex = toIndex
    } else if (fromIndex < toIndex && index > fromIndex && index <= toIndex) {
      nextIndex -= 1
    } else if (fromIndex > toIndex && index >= toIndex && index < fromIndex) {
      nextIndex += 1
    }

    return nextIndex + 1
  }

  async function reorderPages(fromPage, toPage) {
    setDraggedPage(null)
    setDropTargetPage(null)

    if (!pdfBytes || !file) {
      setError('Please upload a PDF first.')
      return
    }

    if (
      !Number.isInteger(fromPage) ||
      !Number.isInteger(toPage) ||
      fromPage < 1 ||
      fromPage > pageCount ||
      toPage < 1 ||
      toPage > pageCount
    ) {
      setError('That page position is not valid.')
      return
    }

    if (fromPage === toPage) return

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const document = await PDFDocument.load(pdfBytes)
      if (fromPage > document.getPageCount() || toPage > document.getPageCount()) {
        throw new Error('That page position is not valid.')
      }

      const [page] = document.getPages().slice(fromPage - 1, fromPage)
      document.removePage(fromPage - 1)
      document.insertPage(toPage - 1, page)

      const nextCurrentPage = getReorderedPageNumber(
        currentPage,
        fromPage,
        toPage
      )
      const nextSelectedPages = selectedPages
        .map((pageNumber) =>
          getReorderedPageNumber(pageNumber, fromPage, toPage)
        )
        .sort((a, b) => a - b)

      await updatePreview(document, file)
      publishElements(
        elementsRef.current.map((element) => ({
          ...element,
          page: getReorderedPageNumber(element.page, fromPage, toPage),
        }))
      )
      setCurrentPage(nextCurrentPage)
      setSelectedPages(nextSelectedPages)
      setSuccess(`Page ${fromPage} moved to position ${toPage}.`)
    } catch (actionError) {
      setError(actionError.message || 'Unable to reorder these PDF pages.')
    } finally {
      setLoading(false)
    }
  }

  async function runPageManagementAction(action) {
    if (!pdfBytes || !file) {
      setError('Please upload a PDF first.')
      return
    }

    const targetPages =
      selectedPages.length > 0 ? [...selectedPages] : [currentPage]
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const document = await PDFDocument.load(pdfBytes)
      const pages = document.getPages()
      const validPages = targetPages.filter(
        (pageNumber) =>
          Number.isInteger(pageNumber) &&
          pageNumber >= 1 &&
          pageNumber <= pages.length
      )

      if (validPages.length === 0) {
        throw new Error('Select a valid page to continue.')
      }

      if (action === 'duplicate') {
        const pageIndex = currentPage - 1
        if (pageIndex < 0 || pageIndex >= pages.length) {
          throw new Error('Select a valid page to duplicate.')
        }

        const [copy] = await document.copyPages(document, [pageIndex])
        document.insertPage(pageIndex + 1, copy)
        await updatePreview(document, file)
        const duplicateElements = elementsRef.current
          .filter((element) => element.page === currentPage)
          .map((element) => ({
            ...element,
            id: crypto.randomUUID(),
            page: currentPage + 1,
          }))
        publishElements([
          ...elementsRef.current.map((element) =>
            element.page > currentPage
              ? { ...element, page: element.page + 1 }
              : element
          ),
          ...duplicateElements,
        ])
        setCurrentPage(currentPage + 1)
        setSelectedPages([])
        setSuccess(`Page ${currentPage} duplicated.`)
      } else if (action === 'rotate') {
        rotatePDFPages(document, validPages, rotationAngle)

        await updatePreview(document, file)
        setSuccess(
          validPages.length === 1
            ? `Page ${validPages[0]} rotated by ${rotationAngle} degrees.`
            : `${validPages.length} pages rotated by ${rotationAngle} degrees.`
        )
      } else if (action === 'delete') {
        if (validPages.length >= pages.length) {
          throw new Error('A PDF must contain at least one page.')
        }

        const pageLabel =
          validPages.length === 1
            ? `page ${validPages[0]}`
            : `${validPages.length} selected pages`
        if (!window.confirm(`Permanently delete ${pageLabel}?`)) return

        const removedIndexes = new Set(validPages.map((number) => number - 1))
        const pagesBeforeCurrent = [...removedIndexes].filter(
          (index) => index < currentPage - 1
        ).length
        validPages
          .map((number) => number - 1)
          .sort((a, b) => b - a)
          .forEach((index) => document.removePage(index))

        const nextCount = document.getPageCount()
        const nextIndex = currentPage - 1 - pagesBeforeCurrent
        const nextCurrentPage = Math.min(Math.max(1, nextIndex + 1), nextCount)

        await updatePreview(document, file)
        publishElements(
          elementsRef.current.flatMap((element) => {
            if (removedIndexes.has(element.page - 1)) return []
            const removedBeforeElement = [...removedIndexes].filter(
              (index) => index < element.page - 1
            ).length
            return [{ ...element, page: element.page - removedBeforeElement }]
          })
        )
        setCurrentPage(nextCurrentPage)
        setSelectedPages([])
        setSuccess(
          validPages.length === 1
            ? 'Selected page deleted.'
            : `${validPages.length} selected pages deleted.`
        )
      }
    } catch (actionError) {
      setError(actionError.message || 'Unable to update these PDF pages.')
    } finally {
      setLoading(false)
    }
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

      if (!Number.isInteger(pageIndex) || pageIndex < 0 || !page) {
        throw new Error('Selected page was not found.')
      }

      if (action === 'rotate') {
        const targetPages = selectedPages.length > 0 ? selectedPages : [currentPage]
        const validTargetPages = targetPages.filter(
          (pageNumber) =>
            Number.isInteger(pageNumber) &&
            pageNumber >= 1 &&
            pageNumber <= pages.length
        )
        if (validTargetPages.length === 0) {
          throw new Error('Select a valid page to rotate.')
        }
        rotatePDFPages(document, validTargetPages, rotationAngle)

        await updatePreview(document, file)
        setSuccess(
          `${validTargetPages.length === 1 ? 'Page' : `${validTargetPages.length} pages`} rotated by ${rotationAngle} degrees.`
        )
      }

      else if (action === 'delete') {
        if (pages.length <= 1) {
          throw new Error('A PDF must contain at least one page.')
        }

        document.removePage(pageIndex)

        const newCount = document.getPageCount()
        setCurrentPage(Math.min(currentPage, newCount))
        setSelectedPages([])

        await updatePreview(document, file)
        publishElements(
          elementsRef.current.flatMap((element) => {
            if (element.page === currentPage) return []
            return [
              {
                ...element,
                page: element.page > currentPage ? element.page - 1 : element.page,
              },
            ]
          })
        )
        setSuccess('Selected page deleted successfully.')
      }

    } catch (err) {
      setError(err.message || 'Something went wrong while editing the PDF.')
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
          <p className="text-sm leading-6 text-[#81788e]">
            Click the page to place text, edit it there, and drag its top handle to move it.
          </p>
          <label className="block text-xs font-semibold text-[#51465f]">New text</label>
          <input
            value={textValue}
            onChange={(event) => setTextValue(event.target.value)}
            placeholder="Text to place"
            className="w-full rounded-lg border border-[#eeeaf4] px-3 py-2 text-sm outline-none focus:border-[#7041d8]"
          />
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <label className="text-xs font-semibold text-[#51465f]">
              Font size
              <input
                type="number"
                min="6"
                max="96"
                value={fontSize}
                onChange={(event) => {
                  const size = Math.max(6, Math.min(96, Number(event.target.value)))
                  setFontSize(size)
                  if (selectedElement?.type === 'text') {
                    updateSelectedElement({ fontSize: size })
                  }
                }}
                className="mt-1 w-full rounded-lg border border-[#eeeaf4] px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="text-xs font-semibold text-[#51465f]">
              Family
              <select
                value={fontFamily}
                onChange={(event) => {
                  setFontFamily(event.target.value)
                  if (selectedElement?.type === 'text') {
                    updateSelectedElement({ fontFamily: event.target.value })
                  }
                }}
                className="mt-1 w-full rounded-lg border border-[#eeeaf4] bg-white px-2 py-2 text-sm font-normal"
              >
                <option value="Helvetica">Helvetica</option>
                <option value="TimesRoman">Times</option>
                <option value="Courier">Courier</option>
              </select>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={selectedColor}
              onChange={(event) => {
                setSelectedColor(event.target.value)
                if (selectedElement?.type === 'text') {
                  updateSelectedElement({ color: event.target.value })
                }
              }}
              aria-label="Text color"
              className="h-10 w-12 cursor-pointer rounded-lg border border-[#eeeaf4] p-1"
            />
            <button
              type="button"
              onClick={() => {
                const nextBold = !boldText
                setBoldText(nextBold)
                if (selectedElement?.type === 'text') {
                  updateSelectedElement({ bold: nextBold })
                }
              }}
              aria-pressed={boldText}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${
                boldText
                  ? 'border-[#d9c8ff] bg-[#f3edff] text-[#7041d8]'
                  : 'border-[#eeeaf4] text-[#625970]'
              }`}
            >
              <Bold size={16} />
              Bold
            </button>
          </div>
          {!selectedElementId && (
            <p className="text-xs text-[#93899f]">Click on the PDF to add text.</p>
          )}
        </div>
      )
    }

    if (activeTool === 'highlight') {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-[#81788e]">
            Drag across the PDF to highlight an area. Select a highlight to move or resize it.
          </p>
          <label className="block text-xs font-semibold text-[#51465f]">
            Highlight color
            <input
              type="color"
              value={highlightColor}
              onChange={(event) => {
                setHighlightColor(event.target.value)
                if (selectedElement?.type === 'highlight') {
                  updateSelectedElement({ color: event.target.value })
                }
              }}
              className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-[#eeeaf4] p-1"
            />
          </label>
          <button
            type="button"
            onClick={removeSelectedElement}
            disabled={selectedElement?.type !== 'highlight'}
            className="w-full rounded-lg border border-[#eeeaf4] px-4 py-2.5 text-sm font-semibold text-[#625970] hover:bg-[#faf8ff] disabled:opacity-40"
          >
            Remove selected highlight
          </button>
        </div>
      )
    }

    if (activeTool === 'draw') {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-[#81788e]">
            Draw directly on the page. Select a stroke to move it or use clear to remove drawings.
          </p>

          <label className="block text-xs font-semibold text-[#51465f]">
            Pen color
          </label>

          <input
            type="color"
            value={selectedColor}
            onChange={(event) => {
              setSelectedColor(event.target.value)
              if (selectedElement?.type === 'draw') {
                updateSelectedElement({ color: event.target.value })
              }
            }}
            className="h-10 w-full cursor-pointer rounded-lg border border-[#eeeaf4] p-1"
          />
          <label className="block text-xs font-semibold text-[#51465f]">
            Stroke size: {strokeWidth} pt
            <input
              type="range"
              min="1"
              max="12"
              value={strokeWidth}
              onChange={(event) => {
                setStrokeWidth(Number(event.target.value))
                if (selectedElement?.type === 'draw') {
                  updateSelectedElement({ strokeWidth: Number(event.target.value) })
                }
              }}
              className="mt-2 w-full accent-[#7041d8]"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              const next = elementsRef.current.filter(
                (element) => element.type !== 'draw' || element.page !== currentPage
              )
              if (next.length !== elementsRef.current.length) {
                commitElements(next)
                setSelectedElementId(null)
              }
            }}
            disabled={!elements.some((element) => element.type === 'draw' && element.page === currentPage)}
            className="w-full rounded-lg border border-[#eeeaf4] px-4 py-2.5 text-sm font-semibold text-[#625970] hover:bg-[#faf8ff] disabled:opacity-40"
          >
            Clear drawings on this page
          </button>
        </div>
      )
    }

    if (activeTool === 'image') {
      return (
        <div className="space-y-3">
          <p className="text-sm text-[#81788e]">
            Upload a JPG or PNG, then click the page to place it. Drag to move and use its corner to resize.
          </p>

          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={loadImageFile}
            className="w-full text-xs text-[#81788e]"
          />

          {imageSource && (
            <p className="break-all text-xs text-[#7041d8]">
              Ready to place: {imageSource.name}
            </p>
          )}
          <button
            type="button"
            onClick={removeSelectedElement}
            disabled={selectedElement?.type !== 'image'}
            className="w-full rounded-lg border border-[#eeeaf4] px-4 py-2.5 text-sm font-semibold text-[#625970] hover:bg-[#faf8ff] disabled:opacity-40"
          >
            Remove selected image
          </button>
        </div>
      )
    }

    if (activeTool === 'rotate') {
      return (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-[#81788e]">
            Rotate the current page or selected pages clockwise.
          </p>

          <label className="block text-xs font-semibold text-[#51465f]">
            Rotation angle
            <select
              value={rotationAngle}
              onChange={(event) => setRotationAngle(Number(event.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#eeeaf4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a98be8]"
            >
              <option value={90}>90° clockwise</option>
              <option value={180}>180°</option>
              <option value={270}>270° clockwise</option>
            </select>
          </label>

          <button
            onClick={() => runPDFAction('rotate')}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#7041d8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6032c5] disabled:opacity-50"
          >
            <RotateCw size={17} />
            {selectedPages.length > 0 ? 'Rotate selected' : `Rotate ${rotationAngle}°`}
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
    <div className="min-h-screen bg-[#f6f4fa] text-[#30253e]">
      <header className="sticky top-0 z-30 border-b border-[#eeeaf4] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/tools"
              className="flex items-center gap-2 text-sm font-medium text-[#766d84] transition hover:text-[#7041d8]"
            >
              <ArrowLeft size={17} />
              <span className="hidden sm:inline">Tools Hub</span>
            </Link>
            <span className="h-6 w-px bg-[#e9e3f0]" />
            <Link to="/tools" className="flex items-center gap-2 font-bold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7041d8] text-white">
                <FileText size={18} />
              </span>
              <span>
                Docu<span className="text-[#7041d8]">Flow</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {(loading || previewLoading) && (
              <span className="flex items-center gap-2 text-xs font-medium text-[#81788e]">
                <Loader2 size={17} className="animate-spin text-[#7041d8]" />
                <span className="hidden sm:inline">
                  {loading ? 'Updating PDF' : 'Rendering page'}
                </span>
              </span>
            )}
            {file && (
              <>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={undoEdit}
                    disabled={!canUndo || loading}
                    aria-label="Undo"
                    title="Undo (Ctrl+Z)"
                    className="rounded-lg border border-[#eeeaf4] p-2 text-[#625970] transition hover:bg-[#faf8ff] hover:text-[#7041d8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Undo2 size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={redoEdit}
                    disabled={!canRedo || loading}
                    aria-label="Redo"
                    title="Redo (Ctrl+Shift+Z)"
                    className="rounded-lg border border-[#eeeaf4] p-2 text-[#625970] transition hover:bg-[#faf8ff] hover:text-[#7041d8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Redo2 size={17} />
                  </button>
                </div>
                {selectedElementId && (
                  <button
                    type="button"
                    onClick={removeSelectedElement}
                    disabled={loading}
                    aria-label="Remove selected element"
                    title="Remove selected element"
                    className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-40"
                  >
                    <Minus size={17} />
                  </button>
                )}
                <button
                  onClick={downloadPDF}
                  disabled={loading}
                  className="flex items-center gap-2 rounded-lg bg-[#7041d8] px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6032c5] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
                >
                  <Download size={17} />
                  <span>Download PDF</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7041d8]">
            Document workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            PDF Editor
          </h1>
          <p className="mt-1 text-sm text-[#81788e]">
            Make precise changes to your document, right in your browser.
          </p>
        </div>

        <section
          aria-label="Document and page controls"
          className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eeeaf4] bg-white p-3 shadow-sm sm:p-4"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1ebff] text-[#7041d8]">
              <FileText size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {file ? file.name : 'No document selected'}
              </p>
              <p className="text-xs text-[#93899f]">
                {file ? `${pageCount} pages` : 'Upload a PDF to get started'}
              </p>
            </div>
            {file && (
              <button
                onClick={removePDF}
                aria-label="Close document"
                className="ml-1 rounded-lg p-2 text-[#93899f] transition hover:bg-red-50 hover:text-red-500"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-[#f0edf5] pt-3 sm:w-auto sm:justify-end sm:border-0 sm:pt-0">
            <div className="flex items-center gap-1.5 rounded-xl bg-[#faf9fc] p-1">
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={!file || currentPage <= 1 || loading}
                aria-label="Previous page"
                className="rounded-lg p-2 text-[#625970] transition hover:bg-white hover:text-[#7041d8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={19} />
              </button>
              <span
                aria-live="polite"
                className="min-w-24 text-center text-xs font-semibold text-[#51465f] sm:text-sm"
              >
                Page {file ? currentPage : '–'} of {pageCount || '–'}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.min(pageCount, page + 1))
                }
                disabled={!file || currentPage >= pageCount || loading}
                aria-label="Next page"
                className="rounded-lg p-2 text-[#625970] transition hover:bg-white hover:text-[#7041d8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={19} />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setFitToWidth(false)
                  setZoom((currentZoom) => Math.max(50, currentZoom - 10))
                }}
                disabled={!file || zoom <= 50 || loading}
                aria-label="Zoom out"
                title="Zoom out"
                className="rounded-lg border border-[#eeeaf4] p-2 text-[#625970] transition hover:bg-[#faf8ff] hover:text-[#7041d8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomOut size={18} />
              </button>
              <span className="min-w-12 text-center text-xs font-semibold text-[#51465f]">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => {
                  setFitToWidth(false)
                  setZoom((currentZoom) => Math.min(200, currentZoom + 10))
                }}
                disabled={!file || zoom >= 200 || loading}
                aria-label="Zoom in"
                title="Zoom in"
                className="rounded-lg border border-[#eeeaf4] p-2 text-[#625970] transition hover:bg-[#faf8ff] hover:text-[#7041d8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ZoomIn size={18} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(100)
                  setFitToWidth(true)
                }}
                disabled={!file || (fitToWidth && zoom === 100) || loading}
                aria-label="Fit to width"
                aria-pressed={fitToWidth}
                title="Fit to width"
                className={`ml-1 flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                  fitToWidth
                    ? 'border-[#d9c8ff] bg-[#f3edff] text-[#7041d8]'
                    : 'border-[#eeeaf4] text-[#625970] hover:bg-[#faf8ff] hover:text-[#7041d8]'
                }`}
              >
                <Maximize2 size={16} />
                <span className="hidden sm:inline">Fit width</span>
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            {success}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
          <section
            aria-label="PDF page preview"
            className="order-1 flex min-h-[470px] min-w-0 flex-col rounded-2xl border border-[#e9e4f0] bg-white p-3 shadow-sm sm:min-h-[590px] sm:p-4 lg:order-2"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <h2 className="text-sm font-bold text-[#30253e]">
                  Page preview
                </h2>
                <p className="mt-0.5 text-xs text-[#93899f]">
                  {file ? `Page ${currentPage} of ${pageCount}` : 'Your document appears here'}
                </p>
              </div>
              {file && (
                <span className="rounded-full bg-[#f6f3fb] px-2.5 py-1 text-[11px] font-semibold text-[#716782]">
                  {zoom}% zoom
                </span>
              )}
            </div>

            <div
              ref={previewContainerRef}
              className="relative flex min-h-[410px] flex-1 items-start justify-center overflow-auto rounded-xl bg-[#eae7f0] p-4 sm:min-h-[520px] sm:p-6"
            >
              {!file ? (
                <div className="my-auto w-full max-w-md rounded-2xl border-2 border-dashed border-[#d9c9f4] bg-white p-7 text-center sm:p-10">
                  <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1ebff] text-[#7041d8]">
                    <Upload size={27} />
                  </div>
                  <h3 className="text-lg font-bold text-[#30253e]">
                    Start with a PDF
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[#81788e]">
                    Choose a document from your device. It stays in your browser
                    while you work.
                  </p>
                  <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#7041d8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#6032c5]">
                    <Upload size={17} />
                    Choose PDF
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                  {loading && (
                    <p className="mt-4 flex items-center justify-center gap-2 text-sm text-[#7041d8]">
                      <Loader2 size={16} className="animate-spin" />
                      Opening your document…
                    </p>
                  )}
                </div>
              ) : (
                <>
                  {previewDocument && (
                    <div
                      className="relative shrink-0"
                      style={{
                        width: renderedSize.width,
                        height: renderedSize.height,
                      }}
                    >
                      <canvas
                        ref={canvasRef}
                        aria-label={`PDF page ${currentPage} of ${pageCount}`}
                        className="absolute inset-0 block max-w-none bg-white shadow-[0_8px_32px_rgba(47,32,70,0.18)]"
                      />
                      <div
                        ref={overlayRef}
                        onClick={(event) => {
                          addTextAtPoint(event)
                          placeImage(event)
                        }}
                        onPointerDown={handleSurfacePointerDown}
                        onPointerMove={(event) => {
                          handleSurfacePointerMove(event)
                          handleElementPointerMove(event)
                        }}
                        onPointerUp={(event) => {
                          finishSurfacePointer()
                          finishElementPointer()
                          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                            event.currentTarget.releasePointerCapture(event.pointerId)
                          }
                        }}
                        onPointerCancel={() => {
                          finishSurfacePointer()
                          finishElementPointer()
                        }}
                        className={`pointer-events-auto absolute inset-0 overflow-hidden ${
                          activeTool === 'draw' || activeTool === 'highlight'
                            ? 'touch-none cursor-crosshair'
                            : activeTool === 'text'
                              ? 'cursor-text'
                              : activeTool === 'image' && imageSource
                                ? 'cursor-copy'
                                : 'cursor-default'
                        }`}
                        aria-label={`Editing surface for page ${currentPage}`}
                      >
                        {elements
                          .filter((element) => element.page === currentPage)
                          .map((element) => {
                            const selected = element.id === selectedElementId
                            if (element.type === 'draw') {
                              const points = element.points
                                .map((point) => `${point.x},${point.y}`)
                                .join(' ')
                              const stroke = element.strokeWidth * previewScale
                              return (
                                <svg
                                  key={element.id}
                                  viewBox="0 0 1 1"
                                  preserveAspectRatio="none"
                                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                                  aria-label="Drawing"
                                >
                                  <polyline
                                    points={points}
                                    fill="none"
                                    stroke={element.color}
                                    strokeWidth={stroke}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    vectorEffect="non-scaling-stroke"
                                    opacity="0.92"
                                  />
                                  <polyline
                                    points={points}
                                    fill="none"
                                    stroke="transparent"
                                    strokeWidth={Math.max(14, stroke + 10)}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    vectorEffect="non-scaling-stroke"
                                    className="pointer-events-auto cursor-move"
                                    onPointerDown={(event) =>
                                      handleElementPointerDown(event, element)
                                    }
                                    aria-label={selected ? 'Selected drawing' : 'Drawing; select to move'}
                                  />
                                  {selected && (
                                    <polyline
                                      points={points}
                                      fill="none"
                                      stroke="#7041d8"
                                      strokeWidth={stroke + 5}
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeDasharray="0.01 0.008"
                                      vectorEffect="non-scaling-stroke"
                                      className="pointer-events-none opacity-60"
                                    />
                                  )}
                                </svg>
                              )
                            }

                            const baseStyle = {
                              left: `${element.x * 100}%`,
                              top: `${element.y * 100}%`,
                              width:
                                element.type === 'text'
                                  ? 'min(44%, 420px)'
                                  : `${element.width * 100}%`,
                              height:
                                element.type === 'text'
                                  ? 'auto'
                                  : `${element.height * 100}%`,
                            }
                            const commonPointerProps = {
                              onPointerDown: (event) =>
                                handleElementPointerDown(event, element),
                            }

                            if (element.type === 'text') {
                              return (
                                <div
                                  key={element.id}
                                  style={baseStyle}
                                  className={`pointer-events-auto absolute z-10 rounded-sm ${
                                    selected
                                      ? 'outline outline-1 outline-[#7041d8]'
                                      : 'hover:outline hover:outline-1 hover:outline-[#b99af4]'
                                  }`}
                                  {...commonPointerProps}
                                >
                                  <div className="flex h-4 cursor-move items-center justify-between bg-[#7041d8]/10 px-1 text-[9px] text-[#7041d8]">
                                    <GripVertical size={11} />
                                    {selected && (
                                      <button
                                        type="button"
                                        onClick={removeSelectedElement}
                                        onPointerDown={(event) => event.stopPropagation()}
                                        aria-label="Remove text"
                                        className="rounded bg-white/80 px-1 font-bold"
                                      >
                                        ×
                                      </button>
                                    )}
                                  </div>
                                  <textarea
                                    value={element.text}
                                    onFocus={() => {
                                      selectElement(element)
                                      textEditStartRef.current = elementsRef.current
                                    }}
                                    onChange={(event) =>
                                      updateTextElement(element.id, event.target.value)
                                    }
                                    onBlur={finishTextEdit}
                                    onPointerDown={(event) => event.stopPropagation()}
                                    rows={Math.max(1, element.text.split('\n').length)}
                                    aria-label="Edit placed text"
                                    className="block min-h-6 w-full resize bg-transparent px-1 text-left leading-tight text-[#30253e] outline-none"
                                    style={{
                                      fontFamily: cssFonts[element.fontFamily] || cssFonts.Helvetica,
                                      fontSize: `${element.fontSize * previewScale}px`,
                                      fontWeight: element.bold ? 700 : 400,
                                      color: element.color,
                                      resize: 'none',
                                    }}
                                  />
                                </div>
                              )
                            }

                            if (element.type === 'highlight') {
                              return (
                                <div
                                  key={element.id}
                                  style={{
                                    ...baseStyle,
                                    backgroundColor: element.color,
                                    opacity: 0.38,
                                  }}
                                  className={`pointer-events-auto absolute z-[5] cursor-move ${
                                    selected ? 'outline outline-2 outline-[#7041d8]' : ''
                                  }`}
                                  aria-label="Highlight area"
                                  {...commonPointerProps}
                                >
                                  {selected && (
                                    <button
                                      type="button"
                                      onPointerDown={(event) =>
                                        handleElementPointerDown(event, element, 'resize')
                                      }
                                      aria-label="Resize highlight"
                                      className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border-2 border-white bg-[#7041d8] shadow"
                                    />
                                  )}
                                </div>
                              )
                            }

                            return (
                              <div
                                key={element.id}
                                style={baseStyle}
                                className={`pointer-events-auto absolute z-10 ${
                                  selected ? 'outline outline-2 outline-[#7041d8]' : ''
                                }`}
                                aria-label={`Placed image ${element.name}`}
                                {...commonPointerProps}
                              >
                                <img
                                  src={element.dataUrl}
                                  alt={element.name}
                                  draggable="false"
                                  className="pointer-events-none h-full w-full select-none object-fill"
                                />
                                {selected && (
                                  <button
                                    type="button"
                                    onPointerDown={(event) =>
                                      handleElementPointerDown(event, element, 'resize')
                                    }
                                    aria-label="Resize image"
                                    className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border-2 border-white bg-[#7041d8] shadow"
                                  />
                                )}
                              </div>
                            )
                          })}

                        {drawDraft?.type === 'draw' && (
                          <svg
                            viewBox="0 0 1 1"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute inset-0 h-full w-full"
                          >
                            <polyline
                              points={drawDraft.points
                                .map((point) => `${point.x},${point.y}`)
                                .join(' ')}
                              fill="none"
                              stroke={selectedColor}
                              strokeWidth={Number(strokeWidth) * previewScale}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        )}
                        {drawDraft?.type === 'highlight' && (
                          <div
                            className="pointer-events-none absolute border border-[#7041d8]"
                            style={{
                              left: `${Math.min(drawDraft.start.x, drawDraft.end.x) * 100}%`,
                              top: `${Math.min(drawDraft.start.y, drawDraft.end.y) * 100}%`,
                              width: `${Math.abs(drawDraft.end.x - drawDraft.start.x) * 100}%`,
                              height: `${Math.abs(drawDraft.end.y - drawDraft.start.y) * 100}%`,
                              backgroundColor: highlightColor,
                              opacity: 0.38,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  )}
                  {previewLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/75 text-sm font-medium text-[#625970] backdrop-blur-[1px]">
                      <Loader2
                        size={24}
                        className="animate-spin text-[#7041d8]"
                      />
                      {previewDocument
                        ? `Rendering page ${currentPage}…`
                        : 'Preparing PDF preview…'}
                    </div>
                  )}
                  {previewError && (
                    <div
                      role="alert"
                      className="absolute inset-3 flex flex-col items-center justify-center rounded-xl border border-red-200 bg-white p-6 text-center"
                    >
                      <AlertCircle size={25} className="text-red-500" />
                      <p className="mt-3 font-semibold text-[#30253e]">
                        Preview unavailable
                      </p>
                      <p className="mt-1 max-w-sm text-sm leading-6 text-[#81788e]">
                        {previewError} You can still try downloading the
                        document.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          <aside className="order-2 min-w-0 space-y-4 rounded-2xl sm:p-0 lg:order-1">
            <section
              aria-label="Page management"
              className="overflow-hidden rounded-2xl border border-[#eeeaf4] bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#30253e]">Pages</h2>
                  <p className="mt-0.5 text-xs text-[#93899f]">
                    {file
                      ? `${pageCount} ${pageCount === 1 ? 'page' : 'pages'} · drag to reorder`
                      : 'Page previews and controls'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPagesExpanded((expanded) => !expanded)}
                  aria-expanded={pagesExpanded}
                  aria-label={pagesExpanded ? 'Collapse page sidebar' : 'Expand page sidebar'}
                  className="rounded-lg border border-[#eeeaf4] p-2 text-[#716782] transition hover:bg-[#faf8ff] hover:text-[#7041d8]"
                >
                  <ChevronDown
                    size={17}
                    className={`transition-transform ${pagesExpanded ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>

              {pagesExpanded && (
                <div className="mt-4">
                  {!file ? (
                    <p className="rounded-xl bg-[#faf8ff] px-3 py-4 text-center text-xs leading-5 text-[#81788e]">
                      Upload a PDF to see and manage its pages.
                    </p>
                  ) : (
                    <>
                      <div
                        ref={thumbnailListRef}
                        className="grid max-h-[360px] grid-cols-2 gap-2 overflow-y-auto overscroll-contain rounded-xl bg-[#faf9fc] p-2"
                      >
                        {previewDocument
                          ? Array.from({ length: pageCount }, (_, index) => {
                              const pageNumber = index + 1
                              return (
                                <PageThumbnail
                                  key={`${documentRevision}-${pageNumber}`}
                                  pdfDocument={previewDocument}
                                  pageNumber={pageNumber}
                                  isCurrent={currentPage === pageNumber}
                                  isChecked={selectedPages.includes(pageNumber)}
                                  isDragging={draggedPage === pageNumber}
                                  isDropTarget={dropTargetPage === pageNumber}
                                  scrollRoot={thumbnailListRef}
                                  onSelect={(nextPage) => {
                                    if (
                                      Number.isInteger(nextPage) &&
                                      nextPage >= 1 &&
                                      nextPage <= pageCount
                                    ) {
                                      setCurrentPage(nextPage)
                                      setError('')
                                    }
                                  }}
                                  onToggle={togglePageSelection}
                                  onDragStart={(pageNumberToMove) => {
                                    setDraggedPage(pageNumberToMove)
                                    setDropTargetPage(null)
                                  }}
                                  onDragEnter={setDropTargetPage}
                                  onDrop={reorderPages}
                                  onDragEnd={() => {
                                    setDraggedPage(null)
                                    setDropTargetPage(null)
                                  }}
                                />
                              )
                            })
                          : (
                              <p className="col-span-2 py-6 text-center text-xs text-[#81788e]">
                                Preparing page previews…
                              </p>
                            )}
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p aria-live="polite" className="text-[11px] text-[#81788e]">
                          {selectedPages.length > 0
                            ? `${selectedPages.length} selected`
                            : `Page ${currentPage} selected`}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedPages(
                                Array.from({ length: pageCount }, (_, index) => index + 1)
                              )
                            }
                            disabled={loading || selectedPages.length === pageCount}
                            className="text-[11px] font-semibold text-[#7041d8] hover:underline disabled:opacity-40"
                          >
                            Select all
                          </button>
                          {selectedPages.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedPages([])}
                              disabled={loading}
                              className="text-[11px] font-semibold text-[#716782] hover:underline disabled:opacity-40"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => runPageManagementAction('duplicate')}
                          disabled={loading}
                          title="Duplicate the page shown in the preview"
                          className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[#eeeaf4] px-1.5 py-2 text-[10px] font-semibold text-[#625970] transition hover:border-[#d9c8ff] hover:bg-[#faf8ff] hover:text-[#7041d8] disabled:opacity-45 sm:text-[11px]"
                        >
                          <CopyPlus size={16} />
                          <span className="truncate">Duplicate</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => runPageManagementAction('rotate')}
                          disabled={loading}
                          title={
                            selectedPages.length
                              ? 'Rotate selected pages'
                              : 'Rotate the page shown in the preview'
                          }
                          className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[#eeeaf4] px-1.5 py-2 text-[10px] font-semibold text-[#625970] transition hover:border-[#d9c8ff] hover:bg-[#faf8ff] hover:text-[#7041d8] disabled:opacity-45 sm:text-[11px]"
                        >
                          <RotateCw size={16} />
                          <span className="truncate">
                            {selectedPages.length ? 'Rotate selected' : 'Rotate'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => runPageManagementAction('delete')}
                          disabled={loading || pageCount <= 1}
                          title={
                            selectedPages.length
                              ? 'Delete selected pages'
                              : 'Delete the page shown in the preview'
                          }
                          className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[#f4dada] px-1.5 py-2 text-[10px] font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-45 sm:text-[11px]"
                        >
                          <Trash2 size={16} />
                          <span className="truncate">
                            {selectedPages.length ? 'Delete selected' : 'Delete'}
                          </span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#eeeaf4] bg-white p-4 shadow-sm sm:p-5">
            <h2 className="mb-3 text-sm font-bold text-[#30253e]">
              Editing tools
            </h2>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
              {editorTools.map((tool) => {
                const Icon = tool.icon

                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setActiveTool(tool.id)
                      setSearchParams({ tool: tool.id }, { replace: true })
                      setError('')
                      setSuccess('')
                    }}
                    className={`flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-3 text-left text-xs font-semibold transition sm:text-sm ${
                      activeTool === tool.id
                        ? 'border-[#d9c8ff] bg-[#f3edff] text-[#7041d8]'
                        : 'border-[#f0edf5] text-[#70677c] hover:bg-[#faf8ff]'
                    }`}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span className="truncate">{tool.name}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 border-t border-[#eeeaf4] pt-4">
              <h3 className="mb-3 text-sm font-bold text-[#30253e]">
                Tool settings
              </h3>
              {renderToolPanel()}
            </div>

            <div className="mt-5 rounded-xl bg-[#faf8ff] p-4">
              <p className="text-sm font-semibold text-[#7041d8]">
                Document information
              </p>
              <div className="mt-3 space-y-2.5 text-xs text-[#81788e]">
                <div className="flex justify-between gap-3">
                  <span>File name</span>
                  <span className="max-w-36 truncate font-medium text-[#51465f]">
                    {file?.name || '–'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Pages</span>
                  <span className="font-medium text-[#51465f]">
                    {pageCount || '–'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>File size</span>
                  <span className="font-medium text-[#51465f]">
                    {file ? `${(file.size / 1024).toFixed(1)} KB` : '–'}
                  </span>
                </div>
              </div>
            </div>
            </section>
          </aside>
        </div>

        <p className="mt-5 text-center text-xs leading-5 text-[#93899f]">
          PDF editing and preview are processed locally in your browser. Your
          file is not uploaded to a backend server.
        </p>
      </main>
    </div>
  )
}
