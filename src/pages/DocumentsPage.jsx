
import { useRef, useState } from 'react'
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
  Plus,
  Upload,
  Grid2X2,
  List,
  MoreVertical,
  Download,
  Trash2,
  File,
  FileImage,
  FileSpreadsheet,
  ChevronDown,
  ArrowLeft,
  X,
} from 'lucide-react'

const initialDocuments = [
  {
    id: 1,
    name: 'Project Proposal.pdf',
    type: 'PDF',
    size: '2.4 MB',
    date: 'Nov 20, 2026',
    folder: 'Projects',
    favourite: true,
  },
  {
    id: 2,
    name: 'Research Document.pdf',
    type: 'PDF',
    size: '1.8 MB',
    date: 'Nov 18, 2026',
    folder: 'University',
    favourite: false,
  },
  {
    id: 3,
    name: 'Monthly Report.pdf',
    type: 'PDF',
    size: '3.2 MB',
    date: 'Nov 15, 2026',
    folder: 'Work',
    favourite: true,
  },
  {
    id: 4,
    name: 'Meeting Notes.docx',
    type: 'DOCX',
    size: '850 KB',
    date: 'Nov 12, 2026',
    folder: 'Work',
    favourite: false,
  },
]

const folders = [
  { name: 'Projects', count: 8, color: 'bg-purple-100 text-purple-600' },
  { name: 'University', count: 12, color: 'bg-blue-100 text-blue-600' },
  { name: 'Work', count: 6, color: 'bg-orange-100 text-orange-600' },
]

function getFileIcon(type) {
  if (type === 'PDF') return <FileText size={22} />
  if (type === 'DOCX') return <File size={22} />
  if (type === 'XLSX') return <FileSpreadsheet size={22} />
  if (type === 'PNG' || type === 'JPG') return <FileImage size={22} />
  return <File size={22} />
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState(initialDocuments)
  const [activeFilter, setActiveFilter] = useState('All Documents')
  const [search, setSearch] = useState('')
  const [selectedFolder, setSelectedFolder] = useState('All')
  const [view, setView] = useState('grid')
  const fileInputRef = useRef(null)

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = doc.name.toLowerCase().includes(search.toLowerCase())
    const matchesFilter =
      activeFilter === 'All Documents' ||
      (activeFilter === 'Favourites' && doc.favourite) ||
      (activeFilter === 'Recent' && true)

    const matchesFolder =
      selectedFolder === 'All' || doc.folder === selectedFolder

    return matchesSearch && matchesFilter && matchesFolder
  })

  function handleUpload(event) {
    const files = Array.from(event.target.files || [])

    const newDocuments = files.map((file, index) => ({
      id: Date.now() + index,
      name: file.name,
      type: file.name.split('.').pop().toUpperCase(),
      size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      date: new Date().toLocaleDateString(),
      folder: 'My Uploads',
      favourite: false,
      file,
    }))

    setDocuments((previous) => [...newDocuments, ...previous])
    event.target.value = ''
  }

  function toggleFavourite(id) {
    setDocuments((previous) =>
      previous.map((doc) =>
        doc.id === id ? { ...doc, favourite: !doc.favourite } : doc
      )
    )
  }

  function deleteDocument(id) {
    setDocuments((previous) => previous.filter((doc) => doc.id !== id))
  }

  function downloadDocument(doc) {
    if (doc.file) {
      const url = URL.createObjectURL(doc.file)
      const link = document.createElement('a')
      link.href = url
      link.download = doc.name
      link.click()
      URL.revokeObjectURL(url)
    } else {
      alert('This is sample document data. Upload a real file to download it.')
    }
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
            <Link to="/dashboard" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-purple-50 hover:text-purple-600">
              <LayoutDashboard size={19} />
              Dashboard
            </Link>

            <Link to="/documents" className="flex items-center gap-3 rounded-xl bg-purple-50 px-4 py-3 text-sm font-semibold text-purple-600">
              <FileText size={19} />
              My Documents
            </Link>

            <button onClick={() => setActiveFilter('Recent')} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-purple-50 hover:text-purple-600">
              <Clock size={19} />
              Recent
            </button>

            <button onClick={() => setActiveFilter('Favourites')} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-purple-50 hover:text-purple-600">
              <Star size={19} />
              Favourites
            </button>
          </nav>

          <div className="mt-auto border-t border-gray-100 pt-5">
            <Link to="/dashboard" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-purple-50">
              <Settings size={19} />
              Settings
            </Link>
            <Link to="/" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-purple-50">
              <LogOut size={19} />
              Back to Home
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">

          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link to="/dashboard" className="mb-3 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-600">
                <ArrowLeft size={16} />
                Back to Dashboard
              </Link>
              <h1 className="text-2xl font-bold sm:text-3xl">My Documents</h1>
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
              onChange={handleUpload}
              className="hidden"
            />
          </div>

          {/* Folder Section */}
          <section className="mb-9">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Folders</h2>
              <button className="text-sm font-medium text-purple-600">
                View all
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                  <div className="flex items-center gap-4">
                    <div className={`rounded-xl p-3 ${folder.color}`}>
                      <Folder size={23} />
                    </div>
                    <div>
                      <p className="font-semibold">{folder.name}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {folder.count} documents
                      </p>
                    </div>
                  </div>
                  <MoreVertical size={19} className="text-gray-400" />
                </button>
              ))}
            </div>

            {selectedFolder !== 'All' && (
              <button
                onClick={() => setSelectedFolder('All')}
                className="mt-3 text-sm text-purple-600"
              >
                Clear folder filter
              </button>
            )}
          </section>

          {/* Documents Section */}
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">All Documents</h2>
                <p className="mt-1 text-sm text-gray-400">
                  {filteredDocuments.length} documents found
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5">
                <Search size={17} className="text-gray-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search documents..."
                  className="w-36 bg-transparent text-sm outline-none sm:w-52"
                />
                {search && (
                  <button onClick={() => setSearch('')}>
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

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
                <button
                  onClick={() => setView('grid')}
                  className={`rounded-lg p-2 ${view === 'grid' ? 'bg-purple-100 text-purple-600' : 'bg-white text-gray-400'}`}
                >
                  <Grid2X2 size={19} />
                </button>
                <button
                  onClick={() => setView('list')}
                  className={`rounded-lg p-2 ${view === 'list' ? 'bg-purple-100 text-purple-600' : 'bg-white text-gray-400'}`}
                >
                  <List size={19} />
                </button>
              </div>
            </div>

            {/* Document Cards */}
            {filteredDocuments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white py-16 text-center">
                <FileText size={38} className="mx-auto text-gray-300" />
                <h3 className="mt-4 font-semibold">No documents found</h3>
                <p className="mt-2 text-sm text-gray-400">
                  Try another search or upload a document.
                </p>
              </div>
            ) : (
              <div className={view === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-3'}>
                {filteredDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className={`group rounded-2xl border border-gray-100 bg-white p-5 transition hover:border-purple-200 hover:shadow-md ${
                      view === 'list' ? 'flex flex-wrap items-center justify-between gap-4' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                        {getFileIcon(doc.type)}
                      </div>

                      <button
                        onClick={() => toggleFavourite(doc.id)}
                        className="rounded-lg p-2 hover:bg-gray-50"
                        title="Toggle favourite"
                      >
                        <Star
                          size={19}
                          className={doc.favourite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                        />
                      </button>
                    </div>

                    <div className="mt-5 min-w-0">
                      <h3 className="truncate font-semibold">{doc.name}</h3>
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
                        <button
                          onClick={() => downloadDocument(doc)}
                          title="Download"
                          className="rounded-lg p-2 text-gray-400 hover:bg-purple-50 hover:text-purple-600"
                        >
                          <Download size={17} />
                        </button>
                        <button
                          onClick={() => deleteDocument(doc.id)}
                          title="Delete"
                          className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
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

          <p className="mt-10 text-center text-xs text-gray-400">
            DocuFlow · Your documents, organized in one place.
          </p>
        </main>
      </div>
    </div>
  )
}
