import { Link, useNavigate } from 'react-router-dom'
import {
  FileText, LayoutDashboard, Files, Star, Clock, Settings,
  LogOut, Upload, Plus, MoreHorizontal, FolderOpen
} from 'lucide-react'
import { getStoredActivity, getStoredDocuments } from '../data/documentStore'

export default function DashboardPage() {
  const navigate = useNavigate()
  const name = localStorage.getItem('docuflow_demo_name') || 'there'
  const documents = getStoredDocuments()
  const activity = getStoredActivity()
  const recentDocuments = documents.length ? documents
    .slice()
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 5)
    .map((doc) => ({ name: doc.name, date: doc.date || 'Recently', size: doc.size || 'Browser file' }))
    : [
      { name: 'Business Proposal.pdf', date: 'Today', size: '2.4 MB' },
      { name: 'Project Report.pdf', date: 'Yesterday', size: '1.8 MB' },
    ]

  function logout() {
    localStorage.removeItem('docuflow_demo_user')
    localStorage.removeItem('docuflow_demo_name')
    navigate('/')
  }

  return (
    <div className="flex min-h-screen bg-[#faf9fc]">
      <aside className="hidden w-64 shrink-0 border-r border-[#eeeaf4] bg-white p-6 md:flex md:flex-col">
        <Link to="/" className="mb-10 flex items-center gap-2">
          <FileText className="text-[#7041d8]" size={27} />
          <span className="text-xl font-bold">Docu<span className="text-[#7041d8]">Flow</span></span>
        </Link>

        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#a39aad]">Workspace</p>

        <nav className="space-y-2">
          <Link to="/dashboard" className="flex items-center gap-3 rounded-xl bg-[#f2edff] px-4 py-3 text-sm font-semibold text-[#7041d8]">
            <LayoutDashboard size={18} /> Dashboard
          </Link>
          <Link to="/documents" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#716782] hover:bg-[#faf8ff]">
            <Files size={18} /> My Documents
          </Link>
          <Link to="/documents" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#716782] hover:bg-[#faf8ff]">
            <Star size={18} /> Favourites
          </Link>
          <Link to="/documents" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#716782] hover:bg-[#faf8ff]">
            <Clock size={18} /> Recent
          </Link>
          <Link to="/tools" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#716782] hover:bg-[#faf8ff]">
            <FolderOpen size={18} /> PDF Tools
          </Link>
        </nav>

        <div className="mt-auto space-y-2 border-t border-[#eeeaf4] pt-5">
          <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#716782] hover:bg-[#faf8ff]">
            <Settings size={18} /> Settings
          </button>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-500 hover:bg-red-50">
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-[#81788e]">Welcome back,</p>
            <h1 className="mt-1 text-2xl font-bold text-[#251b37] sm:text-3xl">
              Hello, {name}!
            </h1>
            <p className="mt-2 text-sm text-[#81788e]">Manage your documents from one place.</p>
          </div>

          <Link to="/editor" className="primary-button">
            <Plus size={18} /> New Document
          </Link>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { label: 'Total Documents', value: String(documents.length), icon: Files },
            { label: 'Favourites', value: String(documents.filter((doc) => doc.favourite).length), icon: Star },
            { label: 'Recent Activity', value: String(activity.length || documents.length), icon: Clock },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-[#eeeaf4] bg-white p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#81788e]">{label}</span>
                <span className="rounded-xl bg-[#f1ebff] p-3 text-[#7041d8]"><Icon size={20} /></span>
              </div>
              <p className="mt-4 text-3xl font-bold text-[#30253e]">{value}</p>
            </div>
          ))}
        </div>

        <div className="mb-8 rounded-2xl bg-gradient-to-r from-[#7041d8] to-[#9270e5] p-7 text-white sm:p-9">
          <div className="max-w-lg">
            <p className="text-sm font-medium text-white/80">Your workspace</p>
            <h2 className="mt-2 text-2xl font-bold">Ready to work on a document?</h2>
            <p className="mt-2 text-sm leading-6 text-white/80">
              Upload a PDF and start editing, organizing or managing your files.
            </p>
            <Link to="/editor" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#7041d8]">
              <Upload size={17} /> Upload PDF
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-[#eeeaf4] bg-white p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#30253e]">Recent Documents</h2>
              <p className="mt-1 text-sm text-[#81788e]">Your latest document activity</p>
            </div>
            <Link to="/documents" className="text-sm font-semibold text-[#7041d8]">View all</Link>
          </div>

          <div className="space-y-3">
            {recentDocuments.map((doc) => (
              <div key={doc.name} className="flex items-center justify-between gap-3 rounded-xl border border-[#f0edf5] p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-xl bg-[#f1ebff] p-3 text-[#7041d8]">
                    <FileText size={21} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#30253e]">{doc.name}</p>
                    <p className="mt-1 text-xs text-[#93899f]">{doc.date} · {doc.size}</p>
                  </div>
                </div>
                <button aria-label="Document options" className="rounded-lg p-2 text-[#93899f] hover:bg-[#f6f3fa]">
                  <MoreHorizontal size={20} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}