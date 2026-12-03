import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Menu, X, ArrowRight } from 'lucide-react'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-[#f0edf5] bg-white/95 backdrop-blur">
      <div className="container-width flex h-[76px] items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7041d8] text-white">
            <FileText size={23} />
          </div>
          <span className="text-[23px] font-bold tracking-tight text-[#241b35]">
            Docu<span className="text-[#7041d8]">Flow</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium text-[#655d72] md:flex">
          <a href="/#features" className="hover:text-[#7041d8]">Features</a>
          <a href="/#tools" className="hover:text-[#7041d8]">PDF Tools</a>
          <a href="/#how-it-works" className="hover:text-[#7041d8]">How it works</a>
          <a href="/#pricing" className="hover:text-[#7041d8]">Pricing</a>
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          <Link to="/login" className="text-sm font-semibold text-[#51465f] hover:text-[#7041d8]">
            Log in
          </Link>
          <Link to="/register" className="primary-button text-sm">
            Get Started <ArrowRight size={16} />
          </Link>
        </div>

        <button
          className="rounded-lg p-2 text-[#35294a] md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-[#f0edf5] bg-white px-5 py-5 md:hidden">
          <nav className="flex flex-col gap-5 text-sm font-medium text-[#51465f]">
            <a href="/#features" onClick={() => setMenuOpen(false)}>Features</a>
            <a href="/#tools" onClick={() => setMenuOpen(false)}>PDF Tools</a>
            <a href="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="/#pricing" onClick={() => setMenuOpen(false)}>Pricing</a>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="primary-button w-full">Get Started</Link>
          </nav>
        </div>
      )}
    </header>
  )
}