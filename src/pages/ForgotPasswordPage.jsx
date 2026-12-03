import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    if (email.trim()) setSubmitted(true)
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf8ff] px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#eee8f7] bg-white p-8 shadow-xl sm:p-10">
        <Link to="/" className="mb-9 flex items-center justify-center gap-2">
          <FileText size={30} className="text-[#7041d8]" />
          <span className="text-2xl font-bold">Docu<span className="text-[#7041d8]">Flow</span></span>
        </Link>

        <h1 className="text-center text-3xl font-bold text-[#251b37]">Forgot password?</h1>
        <p className="mt-3 text-center text-sm leading-6 text-[#81788e]">
          Enter your email address to continue with the password reset process.
        </p>

        {submitted ? (
          <div className="mt-8 rounded-xl bg-[#f4efff] p-5 text-center">
            <CheckCircle2 className="mx-auto text-[#7041d8]" size={32} />
            <p className="mt-3 font-semibold text-[#35294a]">Request received</p>
            <p className="mt-2 text-sm text-[#81788e]">
              This is a frontend demo. No reset email has been sent.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8">
            <label className="mb-2 block text-sm font-semibold text-[#453a53]">Email address</label>
            <div className="flex items-center gap-3 rounded-xl border border-[#e9e3f0] px-4 focus-within:border-[#9674df]">
              <Mail size={18} className="text-[#988ca8]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full py-3.5 text-sm outline-none"
              />
            </div>
            <button type="submit" className="primary-button mt-5 w-full py-3.5">
              Continue
            </button>
          </form>
        )}

        <Link to="/login" className="mt-7 flex items-center justify-center gap-2 text-sm font-semibold text-[#7041d8]">
          <ArrowLeft size={16} /> Back to login
        </Link>
      </div>
    </main>
  )
}