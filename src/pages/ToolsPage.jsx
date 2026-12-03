
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Files,
  Scissors,
  RotateCw,
  FileImage,
  FileText,
  Minimize2,
  Lock,
  FilePlus2,
  FileType,
  Image,
  ShieldCheck,
  Zap,
} from 'lucide-react'

const tools = [
  {
    icon: Files,
    title: 'Merge PDF',
    description: 'Combine multiple PDF files into one document.',
    color: 'bg-purple-100 text-purple-700',
    status: 'Available',
  },
  {
    icon: Scissors,
    title: 'Split PDF',
    description: 'Separate selected pages into individual PDF files.',
    color: 'bg-blue-100 text-blue-700',
    status: 'Coming soon',
  },
  {
    icon: RotateCw,
    title: 'Rotate PDF',
    description: 'Rotate PDF pages to the correct direction.',
    color: 'bg-orange-100 text-orange-700',
    status: 'Coming soon',
  },
  {
    icon: FileImage,
    title: 'PDF to Image',
    description: 'Convert PDF pages into image files.',
    color: 'bg-pink-100 text-pink-700',
    status: 'Coming soon',
  },
  {
    icon: Minimize2,
    title: 'Compress PDF',
    description: 'Reduce PDF file size for easier sharing.',
    color: 'bg-green-100 text-green-700',
    status: 'Coming soon',
  },
  {
    icon: FileText,
    title: 'PDF to Word',
    description: 'Convert PDF documents into editable formats.',
    color: 'bg-indigo-100 text-indigo-700',
    status: 'Coming soon',
  },
  {
    icon: Image,
    title: 'Image to PDF',
    description: 'Create PDF documents from your images.',
    color: 'bg-yellow-100 text-yellow-700',
    status: 'Coming soon',
  },
  {
    icon: FileType,
    title: 'Organize PDF',
    description: 'Manage and arrange your PDF pages.',
    color: 'bg-cyan-100 text-cyan-700',
    status: 'Coming soon',
  },
]

export default function ToolsPage() {
  return (
    <div className="min-h-screen bg-[#faf9fc]">

      {/* Navbar */}
      <header className="flex h-16 items-center justify-between border-b border-[#eeeaf4] bg-white px-5 md:px-10">
        <Link to="/" className="text-xl font-bold text-[#7041d8]">
          DocuFlow
        </Link>

        <div className="flex items-center gap-5">
          <Link
            to="/dashboard"
            className="hidden text-sm font-medium text-[#70677c] hover:text-[#7041d8] sm:block"
          >
            Dashboard
          </Link>

          <Link
            to="/login"
            className="rounded-lg bg-[#7041d8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#6032c5]"
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* Page Heading */}
      <main className="mx-auto max-w-7xl px-5 py-12 md:px-8">

        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#81788e] hover:text-[#7041d8]"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="mb-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#f1ebff] px-4 py-2 text-xs font-bold text-[#7041d8]">
            <Zap size={15} />
            ALL PDF TOOLS
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#251b37] md:text-4xl">
            Everything you need for your PDFs
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-[#81788e]">
            Discover simple tools to manage, organize and work with your
            PDF documents in one convenient workspace.
          </p>
        </div>

        {/* Quick Editor Banner */}
        <div className="mb-10 flex flex-col justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#7041d8] to-[#9570ed] p-7 text-white md:flex-row md:items-center md:p-9">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium text-purple-100">
              <FilePlus2 size={18} />
              PDF WORKSPACE
            </div>

            <h2 className="text-2xl font-bold">
              Ready to work on a PDF?
            </h2>

            <p className="mt-2 text-sm leading-6 text-purple-100">
              Upload a document and start using your PDF workspace.
            </p>
          </div>

          <Link
            to="/editor"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-[#7041d8] hover:bg-purple-50"
          >
            Open PDF Editor
            <ArrowRight size={18} />
          </Link>
        </div>

        {/* Tools Grid */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#30253e]">
            Explore PDF Tools
          </h2>

          <span className="text-sm text-[#9a91a6]">
            {tools.length} tools
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((tool) => {
            const Icon = tool.icon

            return (
              <div
                key={tool.title}
                className="group flex flex-col rounded-2xl border border-[#eeeaf4] bg-white p-6 transition hover:-translate-y-1 hover:border-[#d8c8f5] hover:shadow-xl hover:shadow-purple-900/5"
              >
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl ${tool.color}`}>
                  <Icon size={23} />
                </div>

                <h3 className="text-lg font-bold text-[#30253e]">
                  {tool.title}
                </h3>

                <p className="mt-2 min-h-12 text-sm leading-6 text-[#81788e]">
                  {tool.description}
                </p>

                <div className="mt-5 flex items-center justify-between">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      tool.status === 'Available'
                        ? 'bg-green-50 text-green-700'
                        : 'bg-[#f5f2f8] text-[#8c8299]'
                    }`}
                  >
                    {tool.status}
                  </span>

                  {tool.status === 'Available' ? (
                    <Link
                      to="/editor"
                      className="flex items-center gap-1 text-sm font-semibold text-[#7041d8] hover:gap-2"
                    >
                      Open <ArrowRight size={15} />
                    </Link>
                  ) : (
                    <span className="text-xs text-[#a59bb3]">
                      Coming soon
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Benefits */}
        <div className="mt-14 grid gap-5 rounded-2xl border border-[#eeeaf4] bg-white p-7 sm:grid-cols-3 md:p-9">

          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#f1ebff] p-3 text-[#7041d8]">
              <ShieldCheck size={23} />
            </div>
            <div>
              <h3 className="font-bold text-[#30253e]">
                Simple Experience
              </h3>
              <p className="mt-1 text-sm leading-6 text-[#81788e]">
                Easy-to-use document workspace.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#eaf2ff] p-3 text-blue-600">
              <Zap size={23} />
            </div>
            <div>
              <h3 className="font-bold text-[#30253e]">
                Quick Workflow
              </h3>
              <p className="mt-1 text-sm leading-6 text-[#81788e]">
                Access useful PDF tools in one place.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-[#eaf8ef] p-3 text-green-600">
              <Lock size={23} />
            </div>
            <div>
              <h3 className="font-bold text-[#30253e]">
                Browser-based
              </h3>
              <p className="mt-1 text-sm leading-6 text-[#81788e]">
                Work with supported files in your browser.
              </p>
            </div>
          </div>

        </div>

      </main>
    </div>
  )
}
