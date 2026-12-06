
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  LayoutDashboard,
  FileText,
  Folder,
  Star,
  Clock,
  Settings,
  LogOut,
  Upload,
  Grid2X2,
  List,
  Download,
  Trash2,
  File,
  FileImage,
  FileSpreadsheet,
  ArrowLeft,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  Files,
} from 'lucide-react'
import { addActivity, getStoredDocuments, getStoredFolders, saveStoredDocuments, saveStoredFolders } from '../data/documentStore'

const initialDocuments = [
  {
    id: 1,
    name: 'Project Proposal.pdf',
    type: 'PDF',
    size: '2.40 MB',
    date: 'Nov 20, 2026',
    createdAt: new Date('2026-11-20').getTime(),
    folder: 'Projects',
    favourite: true,
  },
  {
    id: 2,
    name: 'Research Document.pdf',
    type: 'PDF',
    size: '1.80 MB',
    date: 'Nov 18, 2026',
    createdAt: new Date('2026-11-18').getTime(),
    folder: 'University',
    favourite: false,
  },
  {
    id: 3,
    name: 'Monthly Report.pdf',
    type: 'PDF',
    size: '3.20 MB',
    date: 'Nov 15, 2026',
    createdAt: new Date('2026-11-15').getTime(),
    folder: 'Work',
    favourite: true,
  },
  {
    id: 4,
    name: 'Meeting Notes.docx',
    type: 'DOCX',
    size: '850 KB',
    date: 'Nov 12, 2026',
    createdAt: new Date('2026-11-12').getTime(),
    folder: 'Work',
    favourite: false,
  },
]

const folderColors = [
  'bg-purple-100 text-purple-600',
  'bg-blue-100 text-blue-600',
  'bg-orange-100 text-orange-600',
  'bg-green-100 text-green-600',
  'bg-pink-100 text-pink-600',
]

const allowedExtensions = [
  'pdf',
  'doc',
  'docx',
  'png',
  'jpg',
  'jpeg',
  'xlsx',
]

function getFileIcon(type) {
  if (type === 'PDF') return <FileText size={23} />
  if (type === 'DOCX' || type === 'DOC') return <File size={23} />
  if (type === 'XLSX') return <FileSpreadsheet size={23} />
  if (type === 'PNG' || type === 'JPG' || type === 'JPEG') {
    return <FileImage size={23} />
  }
  return <File size={23} />
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState(() => {
    const stored = getStoredDocuments()
    return stored.length ? stored : initialDocuments
  })
  const [customFolders, setCustomFolders] = useState(() => getStoredFolders())
  const [sortBy, setSortBy] = useState('newest')
  const [activeFilter, setActiveFilter] = useState('All Documents')
  const [search, setSearch] = useState('')
  const [selectedFolder, setSelectedFolder] = useState('All')
  const [view, setView] = useState('grid')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const fileInputRef = useRef(null)

  useEffect(() => saveStoredDocuments(documents), [documents])
  useEffect(() => saveStoredFolders(customFolders), [customFolders])

  // Dynamic folders and document counts
  const folders = useMemo(() => {
    const folderNames = [...customFolders]

    documents.forEach((doc) => {
      if (!folderNames.includes(doc.folder)) {
        folderNames.push(doc.folder)
      }
    })

    return folderNames.map((name, index) => ({
      name,
      count: documents.filter((doc) => doc.folder === name).length,
      color: folderColors[index % folderColors.length],
    }))
  }, [documents, customFolders])

  // Filter and sort documents
  const filteredDocuments = useMemo(() => {
    let result = [...documents]

    if (activeFilter === 'Favourites') {
      result = result.filter((doc) => doc.favourite)
    }

    if (selectedFolder !== 'All') {
      result = result.filter((doc) => doc.folder === selectedFolder)
    }

    if (search.trim()) {
      const query = search.toLowerCase()

      result = result.filter(
        (doc) =>
          doc.name.toLowerCase().includes(query) ||
          doc.type.toLowerCase().includes(query) ||
          doc.folder.toLowerCase().includes(query)
      )
    }

    result.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      if (sortBy === 'oldest') return (a.createdAt || 0) - (b.createdAt || 0)
      if (sortBy === 'size') return parseFloat(b.size) - parseFloat(a.size)
      return (b.createdAt || 0) - (a.createdAt || 0)
    })

    if (activeFilter === 'Recent') {
      result = result.slice(0, 5)
    }

    return result
  }, [documents, activeFilter, selectedFolder, search, sortBy])

  // Upload documents
  function handleUpload(fileList) {
    const selectedFiles = Array.from(fileList || [])

    if (selectedFiles.length === 0) return

    setMessage('')
    setError('')

    const validFiles = selectedFiles.filter((file) => {
      const extension = file.name.split('.').pop().toLowerCase()
      return allowedExtensions.includes(extension)
    })

    if (validFiles.length !== selectedFiles.length) {
      setError('Some files were not supported. Please upload PDF, DOC, DOCX, PNG, JPG or XLSX files.')
    }

    if (validFiles.length === 0) return

    const newDocuments = validFiles.map((file, index) => {
      const extension = file.name.split('.').pop().toUpperCase()

      return {
        id: `${Date.now()}-${index}-${Math.random()}`,
        name: file.name,
        type: extension,
        size: formatFileSize(file.size),
        date: new Date().toLocaleDateString(),
        createdAt: Date.now() + index,
        folder: 'My Uploads',
        favourite: false,
        file,
      }
    })

    setDocuments((previous) => [...newDocuments, ...previous])
    addActivity({ name: validFiles.length === 1 ? validFiles[0].name : `${validFiles.length} documents`, action: 'Uploaded', user: 'Demo User' })

    if (validFiles.length === 1) {
      setMessage('Document uploaded successfully!')
    } else {
      setMessage(`${validFiles.length} documents uploaded successfully!`)
    }

    setSelectedFolder('All')
    setActiveFilter('All Documents')
  }

  function toggleFavourite(id) {
    setDocuments((previous) =>
      previous.map((doc) =>
        doc.id === id
          ? { ...doc, favourite: !doc.favourite }
          : doc
      )
    )
  }

  function deleteDocument(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this document?'
    )

    if (!confirmed) return

    setDocuments((previous) =>
      previous.filter((doc) => doc.id !== id)
    )

    setMessage('Document deleted successfully!')
    setError('')
  }

  function downloadDocument(doc) {
    if (!doc.file) {
      window.alert(
        'This is a sample document. Upload a real file to download it.'
      )
      return
    }

    const url = URL.createObjectURL(doc.file)
    const link = document.createElement('a')

    link.href = url
    link.download = doc.name
    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function clearFilters() {
    setSearch('')
    setSelectedFolder('All')
    setActiveFilter('All Documents')
  }

  function renameDocument(id) {
    const doc = documents.find((item) => item.id === id)
    const nextName = window.prompt('Rename document', doc?.name)
    if (!nextName?.trim()) return
    setDocuments((previous) => previous.map((item) => item.id === id ? { ...item, name: nextName.trim() } : item))
  }

  function createFolder() {
    const name = window.prompt('Folder name')
    if (!name?.trim()) return
    if (customFolders.includes(name.trim())) return setError('A folder with this name already exists.')
    setCustomFolders((previous) => [...previous, name.trim()])
  }

  function renameFolder(oldName) {
    const nextName = window.prompt('Rename folder', oldName)
    if (!nextName?.trim() || nextName.trim() === oldName) return
    if (customFolders.includes(nextName.trim())) return setError('A folder with this name already exists.')
    setCustomFolders((previous) => previous.map((name) => name === oldName ? nextName.trim() : name))
    setDocuments((previous) => previous.map((doc) => doc.folder === oldName ? { ...doc, folder: nextName.trim() } : doc))
  }

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    handleUpload(event.dataTransfer.files)
  }

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-gray-100 bg-white p-6 lg:flex lg:flex-col">
          <Link to="/" className="mb-10 flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
              <FileText size={23} />
            </div>

            <span className="text-xl font-bold">
              Docu<span className="text-purple-600">Flow</span>
            </span>
          </Link>

          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Workspace
          </p>

          <nav className="space-y-2">
            <Link
              to="/dashboard"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 transition hover:bg-purple-50 hover:text-purple-600"
            >
              <LayoutDashboard size={19} />
              Dashboard
            </Link>

            <Link
              to="/documents"
              className="flex items-center gap-3 rounded-xl bg-purple-50 px-4 py-3 text-sm font-semibold text-purple-600"
            >
              <FileText size={19} />
              My Documents
            </Link>

            <button
              onClick={() => {
                setActiveFilter('Recent')
                setSelectedFolder('All')
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                activeFilter === 'Recent'
                  ? 'bg-purple-50 text-purple-600'
                  : 'text-gray-500 hover:bg-purple-50 hover:text-purple-600'
              }`}
            >
              <Clock size={19} />
              Recent
            </button>

            <button
              onClick={() => {
                setActiveFilter('Favourites')
                setSelectedFolder('All')
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                activeFilter === 'Favourites'
                  ? 'bg-purple-50 text-purple-600'
                  : 'text-gray-500 hover:bg-purple-50 hover:text-purple-600'
              }`}
            >
              <Star size={19} />
              Favourites
            </button>
          </nav>

          <div className="mt-auto border-t border-gray-100 pt-5">
            <Link
              to="/profile"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-purple-50"
            >
              <Settings size={19} />
              Settings
            </Link>

            <Link
              to="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-purple-50"
            >
              <LogOut size={19} />
              Back to Home
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">

          {/* Header */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link
                to="/dashboard"
                className="mb-3 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-600"
              >
                <ArrowLeft size={16} />
                Back to Dashboard
              </Link>

              <h1 className="text-2xl font-bold sm:text-3xl">
                My Documents
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                Manage and organize all your documents in one place.
              </p>
            </div>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-200 transition hover:bg-purple-700"
            >
              <Upload size={18} />
              Upload Document
            </button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.xlsx"
              onChange={(event) => {
                handleUpload(event.target.files)
                event.target.value = ''
              }}
              className="hidden"
            />
          </div>

          {/* Messages */}
          {message && (
            <div className="mb-5 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={19} />
              {message}
              <button
                onClick={() => setMessage('')}
                className="ml-auto"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} className="shrink-0" />
              <span>{error}</span>
              <button
                onClick={() => setError('')}
                className="ml-auto"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* Upload Drop Area */}
          <section
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`mb-9 cursor-pointer rounded-2xl border-2 border-dashed p-7 text-center transition ${
              dragging
                ? 'border-purple-600 bg-purple-100'
                : 'border-purple-200 bg-purple-50/50 hover:border-purple-400 hover:bg-purple-50'
            }`}
          >
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <Upload size={24} />
            </div>

            <h3 className="font-semibold text-gray-800">
              Drop your documents here
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              or click to browse files from your computer
            </p>

            <p className="mt-2 text-xs text-gray-400">
              Supported: PDF, DOC, DOCX, PNG, JPG, XLSX
            </p>
          </section>

          {/* Folder Section */}
          <section className="mb-9">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Folders</h2>
                <p className="mt-1 text-sm text-gray-400">
                  Organize your documents by category.
                </p>
              </div>

              <button onClick={createFolder} className="flex items-center gap-2 text-sm font-medium text-purple-600 hover:text-purple-800"><Plus size={16} /> New folder</button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {folders.map((folder) => (
                <button
                  key={folder.name}
                  onClick={() =>
                    setSelectedFolder(
                      selectedFolder === folder.name ? 'All' : folder.name
                    )
                  }
                  className={`flex items-center justify-between rounded-2xl border bg-white p-5 text-left transition hover:-translate-y-1 hover:shadow-md ${
                    selectedFolder === folder.name
                      ? 'border-purple-400 ring-2 ring-purple-100'
                      : 'border-gray-100'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`rounded-xl p-3 ${folder.color}`}>
                      <Folder size={23} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {folder.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {folder.count} documents
                      </p>
                    </div>
                  </div>

                  <button type="button" onClick={(event) => { event.stopPropagation(); renameFolder(folder.name) }} className="shrink-0 rounded-lg p-1 text-xs font-semibold text-gray-400 hover:text-purple-600" aria-label={`Rename ${folder.name}`}>Edit</button>
                </button>
              ))}
            </div>

            {selectedFolder !== 'All' && (
              <button
                onClick={() => setSelectedFolder('All')}
                className="mt-3 text-sm text-purple-600 hover:underline"
              >
                Clear folder filter
              </button>
            )}
          </section>

          {/* Documents Section */}
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">
                  {activeFilter === 'All Documents'
                    ? 'All Documents'
                    : activeFilter === 'Recent'
                      ? 'Recent Documents'
                      : 'Favourite Documents'}
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                  {filteredDocuments.length} documents found
                </p>
              </div>

              {/* Search */}
              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5">
                <Search size={17} className="text-gray-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search documents..."
                  className="w-36 bg-transparent text-sm outline-none sm:w-52"
                />

                {search && (
                  <button
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Filters and View */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {['All Documents', 'Recent', 'Favourites'].map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                      activeFilter === filter
                        ? 'bg-purple-600 text-white'
                        : 'bg-white text-gray-500 hover:bg-purple-50'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sort documents" className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-500">
                  <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name">Name</option><option value="size">Size</option>
                </select>
                <button
                  onClick={() => setView('grid')}
                  title="Grid view"
                  className={`rounded-lg p-2 ${
                    view === 'grid'
                      ? 'bg-purple-100 text-purple-600'
                      : 'bg-white text-gray-400'
                  }`}
                >
                  <Grid2X2 size={19} />
                </button>

                <button
                  onClick={() => setView('list')}
                  title="List view"
                  className={`rounded-lg p-2 ${
                    view === 'list'
                      ? 'bg-purple-100 text-purple-600'
                      : 'bg-white text-gray-400'
                  }`}
                >
                  <List size={19} />
                </button>
              </div>
            </div>

            {/* Document Cards */}
            {filteredDocuments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white py-16 text-center">
                <Files size={42} className="mx-auto text-gray-300" />

                <h3 className="mt-4 font-semibold text-gray-700">
                  No documents found
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  Try another search or upload a document.
                </p>

                <button
                  onClick={clearFilters}
                  className="mt-4 text-sm font-semibold text-purple-600 hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div
                className={
                  view === 'grid'
                    ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
                    : 'flex flex-col gap-3'
                }
              >
                {filteredDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className={`group rounded-2xl border border-gray-100 bg-white p-5 transition hover:border-purple-200 hover:shadow-md ${
                      view === 'list'
                        ? 'flex flex-wrap items-center justify-between gap-4'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                        {getFileIcon(doc.type)}
                      </div>

                      <button
                        onClick={() => toggleFavourite(doc.id)}
                        className="rounded-lg p-2 transition hover:bg-gray-50"
                        title={
                          doc.favourite
                            ? 'Remove from favourites'
                            : 'Add to favourites'
                        }
                      >
                        <Star
                          size={19}
                          className={
                            doc.favourite
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-gray-300'
                          }
                        />
                      </button>
                    </div>

                    <div className="mt-5 min-w-0">
                      <h3 className="truncate font-semibold text-gray-800">
                        {doc.name}
                      </h3>

                      <p className="mt-2 text-xs text-gray-400">
                        {doc.size} · {doc.date}
                      </p>

                      <span className="mt-3 inline-block rounded-md bg-gray-50 px-2.5 py-1 text-xs text-gray-500">
                        {doc.folder}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
                      <span className="text-xs font-medium text-gray-400">
                        {doc.type} File
                      </span>

                      <div className="flex items-center gap-2">
                        <button onClick={() => renameDocument(doc.id)} title="Rename" className="rounded-lg px-2 py-2 text-xs text-gray-400 hover:bg-purple-50 hover:text-purple-600">Rename</button>
                        <button
                          onClick={() => downloadDocument(doc)}
                          title="Download"
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-purple-50 hover:text-purple-600"
                        >
                          <Download size={17} />
                        </button>

                        <button
                          onClick={() => deleteDocument(doc.id)}
                          title="Delete"
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="mt-12 border-t border-gray-100 pt-6 text-center">
            <p className="text-xs text-gray-400">
              DocuFlow · Your documents, organized in one place.
            </p>
          </footer>
        </main>
      </div>
    </div>
  )
}
