import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileText, User, Mail, Lock, ArrowRight } from 'lucide-react'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleRegister(e) {
    e.preventDefault()

    if (Object.values(form).some((value) => !value.trim())) {
      setError('Please complete all fields.')
      return
    }

    if (form.password.length < 6) {
      setError('Password must contain at least 6 characters.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    localStorage.setItem('docuflow_demo_user', form.email)
    localStorage.setItem('docuflow_demo_name', form.name)
    navigate('/dashboard')
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf8ff] px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#eee8f7] bg-white p-8 shadow-xl shadow-[#7041d8]/5 sm:p-10">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <FileText size={30} className="text-[#7041d8]" />
          <span className="text-2xl font-bold">Docu<span className="text-[#7041d8]">Flow</span></span>
        </Link>

        <div className="text-center">
          <h1 className="text-3xl font-bold text-[#251b37]">Create your account</h1>
          <p className="mt-2 text-sm text-[#81788e]">Start managing your documents with DocuFlow</p>
        </div>

        <form onSubmit={handleRegister} className="mt-8 space-y-4">
          {[
            { name: 'name', label: 'Full name', placeholder: 'Your name', type: 'text', icon: User },
            { name: 'email', label: 'Email address', placeholder: 'you@example.com', type: 'email', icon: Mail },
            { name: 'password', label: 'Password', placeholder: 'At least 6 characters', type: 'password', icon: Lock },
            { name: 'confirmPassword', label: 'Confirm password', placeholder: 'Re-enter password', type: 'password', icon: Lock },
          ].map(({ name, label, placeholder, type, icon: Icon }) => (
            <div key={name}>
              <label className="mb-2 block text-sm font-semibold text-[#453a53]">{label}</label>
              <div className="flex items-center gap-3 rounded-xl border border-[#e9e3f0] px-4 focus-within:border-[#9674df]">
                <Icon size={18} className="text-[#988ca8]" />
                <input
                  name={name}
                  type={type}
                  value={form[name]}
                  onChange={handleChange}
                  placeholder={placeholder}
                  className="w-full py-3 text-sm outline-none"
                />
              </div>
            </div>
          ))}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" className="primary-button w-full py-3.5">
            Create Account <ArrowRight size={17} />
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-[#81788e]">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#7041d8]">Log in</Link>
        </p>
      </div>
    </main>
  )
}