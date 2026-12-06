import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Crop,
  Diff,
  Expand,
  FileImage,
  FileLock2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  FileType,
  Files,
  Hash,
  Image,
  Languages,
  ListOrdered,
  LockKeyhole,
  Merge,
  Minimize2,
  PenLine,
  Presentation,
  RotateCw,
  ScanText,
  Scissors,
  Search,
  ShieldAlert,
  Stamp,
  Sparkles,
  WandSparkles,
} from 'lucide-react'

const categories = [
  'Organize PDF',
  'Convert PDF',
  'Edit PDF',
  'Optimize PDF',
  'PDF Security',
  'Advanced Tools',
]

const tools = [
  {
    name: 'Merge PDF',
    description: 'Bring several PDFs together into one file.',
    category: 'Organize PDF',
    icon: Merge,
    status: 'Available',
    to: '/pdf-tools?tool=merge',
  },
  {
    name: 'Split PDF',
    description: 'Split a document into separate PDF files.',
    category: 'Organize PDF',
    icon: Scissors,
    status: 'Available',
    to: '/pdf-tools?tool=split',
  },
  {
    name: 'Organize PDF',
    description: 'Arrange every page in a custom sequence.',
    category: 'Organize PDF',
    icon: ListOrdered,
    status: 'Available',
    to: '/organize-pdf',
  },
  {
    name: 'Rotate PDF',
    description: 'Rotate the current or selected pages by 90°, 180° or 270°.',
    category: 'Organize PDF',
    icon: RotateCw,
    status: 'Available',
    to: '/editor?tool=rotate',
  },
  {
    name: 'Extract Pages',
    description: 'Save selected pages as a separate PDF.',
    category: 'Organize PDF',
    icon: FileText,
    status: 'Available',
    to: '/pdf-tools?tool=extract',
  },
  {
    name: 'Remove Pages',
    description: 'Select and remove one or more PDF pages.',
    category: 'Organize PDF',
    icon: FileSearch,
    status: 'Available',
    to: '/pdf-tools?tool=remove',
  },
  {
    name: 'Image to PDF',
    description: 'Combine JPG and PNG images into a PDF.',
    category: 'Convert PDF',
    icon: Image,
    status: 'Available',
    to: '/image-to-pdf',
  },
  {
    name: 'PDF to Images',
    description: 'Render each PDF page as a downloadable PNG.',
    category: 'Convert PDF',
    icon: FileImage,
    status: 'Available',
    to: '/pdf-to-images',
  },
  {
    name: 'Word to PDF',
    description: 'Convert Word documents into PDF files.',
    category: 'Convert PDF',
    icon: FileType,
    status: 'Interface',
    to: '/office-conversions',
  },
  {
    name: 'PDF to Word',
    description: 'Export PDF content into an editable Word document.',
    category: 'Convert PDF',
    icon: FileText,
    status: 'Interface',
    to: '/office-conversions',
  },
  {
    name: 'Excel to PDF',
    description: 'Convert spreadsheets into PDF files.',
    category: 'Convert PDF',
    icon: FileSpreadsheet,
    status: 'Interface',
    to: '/office-conversions',
  },
  {
    name: 'PDF to Excel',
    description: 'Export PDF tables into an Excel spreadsheet.',
    category: 'Convert PDF',
    icon: FileSpreadsheet,
    status: 'Interface',
    to: '/office-conversions',
  },
  {
    name: 'PowerPoint to PDF',
    description: 'Convert presentations into PDF files.',
    category: 'Convert PDF',
    icon: Presentation,
    status: 'Interface',
    to: '/office-conversions',
  },
  {
    name: 'PDF to PowerPoint',
    description: 'Export PDF pages into a presentation.',
    category: 'Convert PDF',
    icon: Presentation,
    status: 'Interface',
    to: '/office-conversions',
  },
  {
    name: 'Edit PDF',
    description: 'Open the editor to make changes to a PDF.',
    category: 'Edit PDF',
    icon: FileText,
    status: 'Available',
    to: '/editor',
  },
  {
    name: 'Add Text',
    description: 'Place text on the selected PDF page.',
    category: 'Edit PDF',
    icon: PenLine,
    status: 'Available',
    to: '/editor?tool=text',
  },
  {
    name: 'Add Images',
    description: 'Place a JPG or PNG image on a PDF page.',
    category: 'Edit PDF',
    icon: Image,
    status: 'Available',
    to: '/editor?tool=image',
  },
  {
    name: 'Highlight PDF',
    description: 'Add a highlight mark to the selected page.',
    category: 'Edit PDF',
    icon: Stamp,
    status: 'Available',
    to: '/editor?tool=highlight',
  },
  {
    name: 'Add Watermark',
    description: 'Apply a watermark to your document pages.',
    category: 'Edit PDF',
    icon: Stamp,
    status: 'Available',
    to: '/pdf-customize?tool=watermark',
  },
  {
    name: 'Add Page Numbers',
    description: 'Number pages in your PDF automatically.',
    category: 'Edit PDF',
    icon: Hash,
    status: 'Available',
    to: '/pdf-customize?tool=page-numbers',
  },
  {
    name: 'Headers & Footers',
    description: 'Add aligned header or footer text to your pages.',
    category: 'Edit PDF',
    icon: FileText,
    status: 'Available',
    to: '/pdf-customize?tool=headers-footers',
  },
  {
    name: 'Crop PDF',
    description: 'Crop page bounds visually or with precise margins.',
    category: 'Edit PDF',
    icon: Crop,
    status: 'Available',
    to: '/pdf-layout?mode=crop',
  },
  {
    name: 'Resize PDF',
    description: 'Resize pages to standard or custom dimensions.',
    category: 'Edit PDF',
    icon: Expand,
    status: 'Available',
    to: '/pdf-layout?mode=resize',
  },
  {
    name: 'Sign PDF',
    description: 'Add a signature to a PDF document.',
    category: 'Edit PDF',
    icon: PenLine,
    status: 'Available',
    to: '/sign-pdf',
  },
  {
    name: 'Compress PDF',
    description: 'Rebuild PDF pages at a lower image size and compare results.',
    category: 'Optimize PDF',
    icon: Minimize2,
    status: 'Available',
    to: '/compress-pdf',
  },
  {
    name: 'Repair PDF',
    description: 'Try to recover a damaged or unreadable document.',
    category: 'Optimize PDF',
    icon: WandSparkles,
    status: 'Coming Soon',
  },
  {
    name: 'Optimize PDF',
    description: 'Improve document size and performance.',
    category: 'Optimize PDF',
    icon: Sparkles,
    status: 'Coming Soon',
  },
  {
    name: 'Protect PDF',
    description: 'Add password protection to a document.',
    category: 'PDF Security',
    icon: LockKeyhole,
    status: 'Limited',
    to: '/protect-pdf',
  },
  {
    name: 'Unlock PDF',
    description: 'Remove document restrictions when authorized.',
    category: 'PDF Security',
    icon: FileLock2,
    status: 'Coming Soon',
  },
  {
    name: 'Redact PDF',
    description: 'Permanently remove sensitive information.',
    category: 'PDF Security',
    icon: ShieldAlert,
    status: 'Available',
    to: '/redact-pdf',
  },
  {
    name: 'OCR PDF',
    description: 'Recognize text in scanned pages and images.',
    category: 'Advanced Tools',
    icon: ScanText,
    status: 'Available',
    to: '/ocr-pdf',
  },
  {
    name: 'Compare PDF',
    description: 'Review differences between two documents.',
    category: 'Advanced Tools',
    icon: Diff,
    status: 'Available',
    to: '/compare-pdf',
  },
  {
    name: 'Translate PDF',
    description: 'Translate document text into another language.',
    category: 'Advanced Tools',
    icon: Languages,
    status: 'Limited',
    to: '/translate-pdf',
  },
  {
    name: 'Extract Text',
    description: 'Export text content from a PDF document.',
    category: 'Advanced Tools',
    icon: FileSearch,
    status: 'Available',
    to: '/extract-text',
  },
  {
    name: 'Extract Images',
    description: 'Render page images and export available PDF page content.',
    category: 'Advanced Tools',
    icon: FileImage,
    status: 'Available',
    to: '/extract-images',
  },
  {
    name: 'HTML to PDF',
    description: 'Render HTML locally and download a PDF.',
    category: 'Convert PDF',
    icon: FileType,
    status: 'Available',
    to: '/html-to-pdf',
  },
  {
    name: 'Scan to PDF',
    description: 'Capture or upload pages and create a PDF.',
    category: 'Advanced Tools',
    icon: ScanText,
    status: 'Available',
    to: '/scan-to-pdf',
  },
]

const categoryStyles = {
  'Organize PDF': 'bg-violet-100 text-violet-700',
  'Convert PDF': 'bg-sky-100 text-sky-700',
  'Edit PDF': 'bg-fuchsia-100 text-fuchsia-700',
  'Optimize PDF': 'bg-amber-100 text-amber-700',
  'PDF Security': 'bg-emerald-100 text-emerald-700',
  'Advanced Tools': 'bg-indigo-100 text-indigo-700',
}

export default function ToolsPage() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All tools')

  const filteredTools = useMemo(() => {
    const query = search.trim().toLowerCase()

    return tools.filter((tool) => {
      const matchesCategory =
        activeCategory === 'All tools' || tool.category === activeCategory
      const matchesSearch =
        !query ||
        `${tool.name} ${tool.description} ${tool.category}`
          .toLowerCase()
          .includes(query)

      return matchesCategory && matchesSearch
    })
  }, [activeCategory, search])

  const visibleCategories =
    activeCategory === 'All tools'
      ? categories
      : categories.filter((category) => category === activeCategory)

  const availableCount = tools.filter(
    (tool) => tool.status === 'Available'
  ).length

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <header className="sticky top-0 z-30 border-b border-[#eeeaf4] bg-white/95 backdrop-blur">
        <div className="container-width flex h-[72px] items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7041d8] text-white">
              <FileText size={22} />
            </span>
            <span className="text-xl font-bold tracking-tight">
              Docu<span className="text-[#7041d8]">Flow</span>
            </span>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-6">
            <Link
              to="/dashboard"
              className="hidden text-sm font-medium text-[#716782] hover:text-[#7041d8] sm:block"
            >
              Dashboard
            </Link>
            <Link to="/editor" className="primary-button px-3 py-2 text-sm sm:px-4">
              Open editor <ArrowRight size={16} />
            </Link>
          </nav>
        </div>
      </header>

      <main className="container-width pb-16">
        <section className="relative mt-8 overflow-hidden rounded-[28px] border border-[#e9e1f4] bg-gradient-to-br from-white via-[#fbf9ff] to-[#f0e9ff] px-6 py-9 sm:mt-10 sm:px-10 sm:py-12 lg:px-14">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#dfd0ff]/60 blur-3xl" />

          <div className="relative max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e7dcfa] bg-white/80 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#7041d8]">
              <Sparkles size={15} />
              DocuFlow tool library
            </div>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-[#251b37] sm:text-5xl">
              The right tool for your next PDF task.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-[#766d84] sm:text-base">
              Browse by workflow, find a specific action, and see what works
              today. Available tools process supported files in your browser.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5 text-xs font-semibold sm:text-sm">
              <span className="rounded-full bg-white px-3.5 py-2 text-[#51465f] shadow-sm">
                {availableCount} tools available
              </span>
              <span className="rounded-full bg-white px-3.5 py-2 text-[#81788e] shadow-sm">
                Browser-based processing
              </span>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-0 right-8 hidden h-40 w-48 items-end justify-center sm:flex lg:right-16">
            <div className="absolute bottom-8 h-28 w-24 rotate-[-12deg] rounded-t-xl border border-[#e5dcf2] bg-white shadow-lg" />
            <div className="absolute bottom-5 h-32 w-24 rotate-[7deg] rounded-t-xl border border-[#dfd2f3] bg-[#f7f3ff] shadow-md" />
            <div className="relative bottom-0 flex h-36 w-24 flex-col items-center rounded-t-xl border border-[#d8c6f4] bg-white pt-5 shadow-xl">
              <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-[#7041d8] text-white">
                <FileText size={19} />
              </span>
              <span className="h-1 w-12 rounded bg-[#ded6eb]" />
              <span className="mt-2 h-1 w-14 rounded bg-[#eeeaf4]" />
              <span className="mt-2 h-1 w-10 rounded bg-[#eeeaf4]" />
              <span className="mt-4 h-6 w-14 rounded-md bg-[#f1ebff]" />
            </div>
          </div>
        </section>

        <section className="mt-7 rounded-2xl border border-[#eeeaf4] bg-white p-4 shadow-sm sm:mt-8 sm:p-5">
          <label
            htmlFor="tool-search"
            className="mb-2 block text-sm font-semibold text-[#453a53]"
          >
            Find a tool
          </label>
          <div className="flex items-center gap-3 rounded-xl border border-[#e9e3f0] bg-[#fcfbfe] px-4 focus-within:border-[#a98ce8] focus-within:ring-4 focus-within:ring-[#7041d8]/10">
            <Search size={19} className="shrink-0 text-[#93899f]" />
            <input
              id="tool-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by tool name or task..."
              className="min-w-0 flex-1 bg-transparent py-3.5 text-sm text-[#30253e] outline-none placeholder:text-[#a39aad]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="rounded-md px-2 py-1 text-xs font-semibold text-[#7041d8] hover:bg-[#f1ebff]"
              >
                Clear
              </button>
            )}
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {['All tools', ...categories].map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                  activeCategory === category
                    ? 'border-[#7041d8] bg-[#7041d8] text-white'
                    : 'border-[#eeeaf4] bg-white text-[#716782] hover:border-[#cbb8f0] hover:text-[#7041d8]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        <div className="mb-5 mt-8 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#30253e] sm:text-xl">
            {activeCategory === 'All tools' ? 'Browse by workflow' : activeCategory}
          </h2>
          <span className="shrink-0 text-xs font-medium text-[#93899f] sm:text-sm">
            {filteredTools.length} {filteredTools.length === 1 ? 'tool' : 'tools'}
          </span>
        </div>

        {filteredTools.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d9cbed] bg-white px-5 py-14 text-center">
            <Search size={28} className="mx-auto text-[#a99bb9]" />
            <h3 className="mt-4 font-bold text-[#30253e]">No matching tools</h3>
            <p className="mt-2 text-sm text-[#81788e]">
              Try another search or choose a different category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setActiveCategory('All tools')
              }}
              className="mt-4 text-sm font-semibold text-[#7041d8] hover:underline"
            >
              Show all tools
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {visibleCategories.map((category, index) => {
              const categoryTools = filteredTools.filter(
                (tool) => tool.category === category
              )

              if (categoryTools.length === 0) return null

              return (
                <section key={category} aria-labelledby={`category-${index}`}>
                  <div className="mb-4 flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${categoryStyles[category]}`}
                    >
                      {category === 'Organize PDF' && <Files size={19} />}
                      {category === 'Convert PDF' && <Image size={19} />}
                      {category === 'Edit PDF' && <FileText size={19} />}
                      {category === 'Optimize PDF' && <Minimize2 size={19} />}
                      {category === 'PDF Security' && <LockKeyhole size={19} />}
                      {category === 'Advanced Tools' && <Sparkles size={19} />}
                    </span>
                    <div>
                      <h3
                        id={`category-${index}`}
                        className="font-bold text-[#30253e]"
                      >
                        {category}
                      </h3>
                      <p className="text-xs text-[#93899f]">
                        {categoryTools.length}{' '}
                        {categoryTools.length === 1 ? 'tool' : 'tools'}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {categoryTools.map((tool) => {
                      const Icon = tool.icon
                      const cardClass =
                        'group flex min-h-48 flex-col rounded-2xl border border-[#eeeaf4] bg-white p-5 transition sm:p-6'
                      const availability = (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            tool.status === 'Available'
                              ? 'bg-[#eaf7ef] text-[#257246]'
                              : 'bg-[#f4f1f7] text-[#786e84]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              tool.status === 'Available'
                                ? 'bg-[#35a467]'
                                : 'bg-[#a39aad]'
                            }`}
                          />
                          {tool.status}
                        </span>
                      )

                      return tool.status === 'Available' ? (
                        <Link
                          key={tool.name}
                          to={tool.to}
                          className={`${cardClass} hover:-translate-y-0.5 hover:border-[#d8c8f5] hover:shadow-lg hover:shadow-[#7041d8]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7041d8]`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <span
                              className={`flex h-11 w-11 items-center justify-center rounded-xl ${categoryStyles[category]}`}
                            >
                              <Icon size={21} />
                            </span>
                            {availability}
                          </div>
                          <h4 className="mt-5 font-bold text-[#30253e]">
                            {tool.name}
                          </h4>
                          <p className="mt-1.5 flex-1 text-sm leading-6 text-[#81788e]">
                            {tool.description}
                          </p>
                          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#7041d8]">
                            Open tool
                            <ArrowRight
                              size={15}
                              className="transition-transform group-hover:translate-x-0.5"
                            />
                          </span>
                        </Link>
                      ) : (
                        <div
                          key={tool.name}
                          aria-disabled="true"
                          className={`${cardClass} bg-[#fdfcfe]`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <span
                              className={`flex h-11 w-11 items-center justify-center rounded-xl ${categoryStyles[category]}`}
                            >
                              <Icon size={21} />
                            </span>
                            {availability}
                          </div>
                          <h4 className="mt-5 font-bold text-[#51465f]">
                            {tool.name}
                          </h4>
                          <p className="mt-1.5 flex-1 text-sm leading-6 text-[#93899f]">
                            {tool.description}
                          </p>
                          <span className="mt-4 text-xs font-medium text-[#a39aad]">
                            This tool is not available yet.
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}

        <p className="mt-10 rounded-xl border border-[#e8def8] bg-[#f5f0ff] px-4 py-3 text-center text-xs leading-5 text-[#716782] sm:text-sm">
          Available tools process supported files locally in your browser. No
          document is sent to a DocuFlow backend.
        </p>
      </main>
    </div>
  )
}
