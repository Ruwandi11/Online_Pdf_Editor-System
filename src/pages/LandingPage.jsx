import { Link } from 'react-router-dom'
import {
  ArrowRight,
  FileText,
  Files,
  Scissors,
  RotateCw,
  FileImage,
  ShieldCheck,
  Cloud,
  Zap,
  CheckCircle2,
  Upload,
  Pencil,
  Download,
  Sparkles,
  FilePlus2,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

const tools = [
  { icon: Files, title: 'Merge PDF', description: 'Combine multiple PDF files into one document.' },
  { icon: Scissors, title: 'Split PDF', description: 'Separate pages into individual PDF files.' },
  { icon: RotateCw, title: 'Rotate PDF', description: 'Rotate PDF pages in the right direction.' },
  { icon: FileImage, title: 'PDF to Image', description: 'Convert PDF pages into image files.' },
]

const features = [
  { icon: Pencil, title: 'Easy PDF Editing', description: 'Add text, highlights, drawings and images to your documents.' },
  { icon: ShieldCheck, title: 'Simple and Secure', description: 'Enjoy a straightforward document workflow and clear file controls.' },
  { icon: Cloud, title: 'Document Management', description: 'Keep your documents organized with folders and favourites.' },
  { icon: Zap, title: 'Quick Workflow', description: 'Access useful PDF tools from one convenient workspace.' },
]

export default function LandingPage() {
  return (
    <>
      <Navbar />

      <main>
        {/* Hero section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#faf8ff] via-white to-[#f3edff]">
          <div className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full bg-[#e8dcff] opacity-50 blur-3xl" />

          <div className="container-width relative grid items-center gap-14 py-20 md:grid-cols-2 md:py-28">
            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#e6dbfa] bg-white px-4 py-2 text-sm font-medium text-[#7041d8] shadow-sm">
                <Sparkles size={15} />
                Your all-in-one PDF workspace
              </div>

              <h1 className="max-w-xl text-5xl font-bold leading-[1.12] tracking-tight text-[#251b37] md:text-6xl">
                Work with PDFs.
                <span className="block text-[#7041d8]">Flow with ease.</span>
              </h1>

              <p className="mt-7 max-w-lg text-base leading-8 text-[#766d84] md:text-lg">
                Edit, organize and manage your PDF documents in one simple
                workspace. Everything you need to work smarter with documents.
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/editor" className="primary-button px-6 py-3.5">
                  Start Editing <ArrowRight size={18} />
                </Link>
                <a href="#tools" className="secondary-button px-6 py-3.5">
                  Explore PDF Tools
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-5 text-sm text-[#766d84]">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[#7041d8]" />
                  No account required for basic tools
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-[#7041d8]" />
                  Easy to use
                </span>
              </div>
            </div>

            {/* Hero preview illustration */}
            <div className="relative mx-auto w-full max-w-[510px]">
              <div className="absolute -left-5 top-12 h-24 w-24 rounded-full bg-[#d9c7ff] opacity-60 blur-2xl" />

              <div className="relative rounded-2xl border border-[#e9e2f3] bg-white p-4 shadow-[0_25px_80px_rgba(73,45,119,0.13)]">
                <div className="flex items-center justify-between border-b border-[#f0edf5] pb-4">
                  <div className="flex items-center gap-2">
                    <FileText className="text-[#7041d8]" size={20} />
                    <span className="text-sm font-semibold">Document Editor</span>
                  </div>
                  <span className="rounded-lg bg-[#f1ebff] px-3 py-1.5 text-xs font-semibold text-[#7041d8]">
                    Editing
                  </span>
                </div>

                <div className="grid grid-cols-[65px_1fr] gap-4 pt-4">
                  <div className="space-y-3">
                    {[1, 2, 3].map((page) => (
                      <div key={page} className="rounded-lg border border-[#eae5f0] bg-[#faf9fc] p-1.5">
                        <div className="flex aspect-[3/4] items-center justify-center rounded bg-white text-xs text-[#a59bb3]">
                          {page}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg bg-[#f6f4f9] p-3">
                    <div className="mx-auto min-h-[330px] max-w-[270px] bg-white p-6 shadow-sm">
                      <div className="mb-5 flex items-center gap-2">
                        <div className="h-7 w-7 rounded-md bg-[#7041d8]" />
                        <div>
                          <div className="h-2 w-24 rounded bg-[#393044]" />
                          <div className="mt-1.5 h-1.5 w-16 rounded bg-[#d7d1e0]" />
                        </div>
                      </div>
                      <div className="h-3 w-4/5 rounded bg-[#e4ddf0]" />
                      <div className="mt-3 h-2 w-full rounded bg-[#eeeaf4]" />
                      <div className="mt-2 h-2 w-full rounded bg-[#eeeaf4]" />
                      <div className="mt-2 h-2 w-3/4 rounded bg-[#eeeaf4]" />
                      <div className="mt-7 rounded-md border border-[#d8c7ff] bg-[#f5f0ff] p-3">
                        <div className="h-2 w-2/3 rounded bg-[#c8b5ee]" />
                        <div className="mt-2 h-2 w-full rounded bg-[#e3d9f7]" />
                        <div className="mt-2 h-2 w-4/5 rounded bg-[#e3d9f7]" />
                      </div>
                      <div className="mt-7 h-2 w-full rounded bg-[#eeeaf4]" />
                      <div className="mt-2 h-2 w-5/6 rounded bg-[#eeeaf4]" />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#faf8ff] px-4 py-3">
                  <span className="text-xs font-medium text-[#716782]">Document ready to edit</span>
                  <span className="flex items-center gap-1 text-xs font-semibold text-[#7041d8]">
                    <CheckCircle2 size={14} /> Ready
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tools */}
        <section id="tools" className="section-padding bg-white">
          <div className="container-width">
            <div className="mx-auto mb-12 max-w-xl text-center">
              <p className="mb-3 text-sm font-bold uppercase tracking-widest text-[#7041d8]">
                PDF Tools
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#251b37] md:text-4xl">
                Everything you need for your PDFs
              </h2>
              <p className="mt-4 leading-7 text-[#81788e]">
                Explore simple tools to edit, organize and work with your PDF documents.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {tools.map(({ icon: Icon, title, description }) => (
                <Link
                  to="/tools"
                  key={title}
                  className="group rounded-2xl border border-[#eeeaf4] bg-white p-6 transition hover:-translate-y-1 hover:border-[#d6c5fa] hover:shadow-xl hover:shadow-[#7041d8]/5"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f1ebff] text-[#7041d8] transition group-hover:bg-[#7041d8] group-hover:text-white">
                    <Icon size={23} />
                  </div>
                  <h3 className="text-lg font-bold text-[#30253e]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#81788e]">{description}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#7041d8]">
                    Explore tool <ArrowRight size={15} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="section-padding bg-[#faf9fc]">
          <div className="container-width">
            <div className="mb-12 max-w-xl">
              <p className="mb-3 text-sm font-bold uppercase tracking-widest text-[#7041d8]">
                Why DocuFlow
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#251b37] md:text-4xl">
                A better way to manage your documents
              </h2>
              <p className="mt-4 leading-7 text-[#81788e]">
                A simple and organized experience designed to make everyday PDF work easier.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {features.map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex gap-5 rounded-2xl border border-[#eeeaf4] bg-white p-6">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f1ebff] text-[#7041d8]">
                    <Icon size={23} />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#30253e]">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#81788e]">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="section-padding bg-white">
          <div className="container-width">
            <div className="mx-auto mb-12 max-w-xl text-center">
              <p className="mb-3 text-sm font-bold uppercase tracking-widest text-[#7041d8]">
                Simple workflow
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-[#251b37] md:text-4xl">
                Get things done in three steps
              </h2>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {[
                { icon: Upload, title: 'Upload your PDF', description: 'Choose a PDF document from your device.' },
                { icon: Pencil, title: 'Edit your document', description: 'Use the available tools to make your changes.' },
                { icon: Download, title: 'Download your file', description: 'Download your processed document when ready.' },
              ].map(({ icon: Icon, title, description }, index) => (
                <div key={title} className="text-center">
                  <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1ebff] text-[#7041d8]">
                    <Icon size={27} />
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#7041d8] text-xs font-bold text-white">
                      {index + 1}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#30253e]">{title}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-[#81788e]">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="section-padding bg-[#faf9fc]">
          <div className="container-width">
            <div className="mx-auto max-w-2xl rounded-3xl border border-[#e8def8] bg-white p-8 text-center shadow-xl shadow-[#7041d8]/5 md:p-12">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1ebff] text-[#7041d8]">
                <FilePlus2 size={28} />
              </div>
              <h2 className="text-3xl font-bold text-[#251b37]">
                Start working with your PDFs
              </h2>
              <p className="mx-auto mt-4 max-w-lg leading-7 text-[#81788e]">
                Try basic PDF tools as a guest or create an account to access your personal document workspace.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to="/editor" className="primary-button">
                  Try as Guest <ArrowRight size={17} />
                </Link>
                <Link to="/register" className="secondary-button">
                  Create Account
                </Link>
              </div>
              <p className="mt-5 text-xs text-[#9a91a6]">
                Pricing and subscription options can be configured later.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}