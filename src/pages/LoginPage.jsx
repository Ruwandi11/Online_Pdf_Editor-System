import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { FileText, Mail, Lock, ArrowRight } from 'lucide-react'

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  function handleLogin(e) {
    e.preventDefault()

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.')
      return
    }

    localStorage.setItem('docuflow_demo_user', email)
    navigate('/dashboard')
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf8ff] px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#eee8f7] bg-white p-8 shadow-xl shadow-[#7041d8]/5 sm:p-10">
        <Link to="/" className="mb-9 flex items-center justify-center gap-2">
          <FileText size={30} className="text-[#7041d8]" />
          <span className="text-2xl font-bold">Docu<span className="text-[#7041d8]">Flow</span></span>
        </Link>

        <div className="text-center">
          <h1 className="text-3xl font-bold text-[#251b37]">Welcome back</h1>
          <p className="mt-2 text-sm text-[#81788e]">Log in to your DocuFlow workspace</p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#453a53]">Email address</label>
            <div className="flex items-center gap-3 rounded-xl border border-[#e9e3f0] px-4 focus-within:border-[#9674df]">
              <Mail size={18} className="text-[#988ca8]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full py-3.5 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#453a53]">Password</label>
            <div className="flex items-center gap-3 rounded-xl border border-[#e9e3f0] px-4 focus-within:border-[#9674df]">
              <Lock size={18} className="text-[#988ca8]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full py-3.5 text-sm outline-none"
              />
            </div>
          </div>

          <div className="text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-[#7041d8]">
              Forgot password?
            </Link>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" className="primary-button w-full py-3.5">
            Log In <ArrowRight size={17} />
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-[#81788e]">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold text-[#7041d8]">Create account</Link>
        </p>

        <Link to="/" className="mt-5 block text-center text-xs text-[#968ca2] hover:text-[#7041d8]">
          Back to homepage
        </Link>
      </div>
    </main>
  )
}