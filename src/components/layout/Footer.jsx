import { Link } from 'react-router-dom'
import { FileText, Heart } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-[#eeeaf4] bg-[#faf9fc]">
      <div className="container-width flex flex-col justify-between gap-6 py-9 sm:flex-row sm:items-center">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <FileText className="text-[#7041d8]" size={23} />
            <span className="text-xl font-bold">
              Docu<span className="text-[#7041d8]">Flow</span>
            </span>
          </Link>
          <p className="mt-2 text-sm text-[#81788e]">
            Your documents. Simplified.
          </p>
        </div>

        <p className="flex items-center gap-1 text-sm text-[#81788e]">
          © {new Date().getFullYear()} DocuFlow. Made with
          <Heart size={14} className="fill-[#7041d8] text-[#7041d8]" />
        </p>
      </div>
    </footer>
  )
}