
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  User,
  Settings,
  Bell,
  Shield,
  LogOut,
  Camera,
  Save,
  ArrowLeft,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react'

export default function ProfilePage() {
  const [name, setName] = useState(
    localStorage.getItem('docuflow_name') || 'Alex Johnson'
  )
  const [email, setEmail] = useState(
    localStorage.getItem('docuflow_email') ||
    localStorage.getItem('docuflow_user') ||
    'alex@example.com'
  )
  const [phone, setPhone] = useState(
    localStorage.getItem('docuflow_phone') || ''
  )
  const [bio, setBio] = useState(
    localStorage.getItem('docuflow_bio') ||
    'I use DocuFlow to manage and organize my documents.'
  )

  const [photo, setPhoto] = useState(
    localStorage.getItem('docuflow_photo') || ''
  )

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [emailNotifications, setEmailNotifications] = useState(
    localStorage.getItem('docuflow_email_notifications') !== 'false'
  )
  const [productUpdates, setProductUpdates] = useState(
    localStorage.getItem('docuflow_product_updates') === 'true'
  )
  const [theme, setTheme] = useState(localStorage.getItem('docuflow_theme') || 'light')

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('success')

  useEffect(() => {
    localStorage.setItem(
      'docuflow_email_notifications',
      String(emailNotifications)
    )
    localStorage.setItem(
      'docuflow_product_updates',
      String(productUpdates)
    )
  }, [emailNotifications, productUpdates])

  useEffect(() => {
    localStorage.setItem('docuflow_theme', theme)
    document.documentElement.dataset.theme = theme
    document.body.style.backgroundColor =
      theme === 'soft' ? '#f7f3ff' : theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches ? '#221d2b' : '#ffffff'
  }, [theme])

  function showMessage(text, type = 'success') {
    setMessage(text)
    setMessageType(type)
  }

  function saveProfile(event) {
    event.preventDefault()

    if (!name.trim() || !email.trim()) {
      showMessage('Please enter your name and email address.', 'error')
      return
    }

    localStorage.setItem('docuflow_name', name.trim())
    localStorage.setItem('docuflow_email', email.trim())
    localStorage.setItem('docuflow_user', email.trim())
    localStorage.setItem('docuflow_phone', phone.trim())
    localStorage.setItem('docuflow_bio', bio.trim())

    showMessage('Your profile information has been saved successfully.')
  }

  function handlePhotoUpload(event) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      showMessage('Please select a valid image file.', 'error')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      showMessage('Please select an image smaller than 2 MB.', 'error')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      const imageData = reader.result

      try {
        localStorage.setItem('docuflow_photo', imageData)
        setPhoto(imageData)
        showMessage('Profile picture updated successfully.')
      } catch {
        showMessage(
          'Image is too large for browser storage. Please choose a smaller image.',
          'error'
        )
      }
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  function removePhoto() {
    localStorage.removeItem('docuflow_photo')
    setPhoto('')
    showMessage('Profile picture removed.')
  }

  function changePassword(event) {
    event.preventDefault()

    if (!currentPassword || !newPassword || !confirmPassword) {
      showMessage('Please complete all password fields.', 'error')
      return
    }

    if (newPassword.length < 8) {
      showMessage(
        'New password must contain at least 8 characters.',
        'error'
      )
      return
    }

    if (newPassword !== confirmPassword) {
      showMessage(
        'New password and confirmation do not match.',
        'error'
      )
      return
    }

    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')

    showMessage(
      'Password form validated. Actual password changes require backend integration.'
    )
  }

  const menuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, link: '/dashboard' },
    { label: 'My Documents', icon: FileText, link: '/documents' },
    { label: 'Profile', icon: User, link: '/profile' },
    { label: 'Settings', icon: Settings, link: '/profile' },
  ]

  return (
    <div className="min-h-screen bg-[#faf9fc] text-[#30253e]">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-100 bg-white p-6 md:flex">
          <Link to="/" className="mb-10 flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
              <FileText size={22} />
            </div>
            <span className="text-xl font-bold">
              Docu<span className="text-purple-600">Flow</span>
            </span>
          </Link>

          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Workspace
          </p>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon

              return (
                <Link
                  key={item.label}
                  to={item.link}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${
                    item.label === 'Profile'
                      ? 'bg-purple-50 font-semibold text-purple-600'
                      : 'text-gray-500 hover:bg-purple-50 hover:text-purple-600'
                  }`}
                >
                  <Icon size={19} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="mt-auto border-t border-gray-100 pt-5">
            <Link
              to="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-gray-50"
            >
              <LogOut size={19} />
              Back to Home
            </Link>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">

          <div className="mb-8">
            <Link
              to="/dashboard"
              className="mb-3 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-purple-600"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Profile & Settings
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Manage your personal information and account preferences.
            </p>
          </div>

          {/* Message */}
          {message && (
            <div
              className={`mb-6 flex items-start gap-2 rounded-xl border p-4 text-sm ${
                messageType === 'error'
                  ? 'border-red-100 bg-red-50 text-red-700'
                  : 'border-green-100 bg-green-50 text-green-700'
              }`}
            >
              {messageType === 'error' ? (
                <AlertCircle size={18} className="shrink-0" />
              ) : (
                <CheckCircle2 size={18} className="shrink-0" />
              )}

              <span className="flex-1">{message}</span>

              <button
                type="button"
                onClick={() => setMessage('')}
                aria-label="Close message"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* Profile header */}
          <div className="mb-7 flex flex-wrap items-center gap-5 rounded-2xl border border-gray-100 bg-white p-6">
            <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-purple-100 text-3xl font-bold text-purple-600">
              {photo ? (
                <img
                  src={photo}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                name.charAt(0).toUpperCase()
              )}

              <label className="absolute bottom-0 right-0 cursor-pointer rounded-full border-2 border-white bg-purple-600 p-1.5 text-white">
                <Camera size={14} />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold">
                {name || 'Your Name'}
              </h2>
              <p className="mt-1 break-all text-sm text-gray-500">
                {email}
              </p>
              <span className="mt-2 inline-block rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-600">
                Standard User
              </span>
            </div>

            {photo && (
              <button
                onClick={removePhoto}
                className="text-sm text-red-500 hover:text-red-700"
              >
                Remove Photo
              </button>
            )}
          </div>

          <div className="grid gap-6 xl:grid-cols-3">

            {/* Personal information */}
            <section className="rounded-2xl border border-gray-100 bg-white p-6 xl:col-span-2">
              <div className="mb-6">
                <h2 className="text-lg font-bold">
                  Personal Information
                </h2>
                <p className="mt-1 text-sm text-gray-400">
                  Update your account information.
                </p>
              </div>

              <form onSubmit={saveProfile} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Full Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                    placeholder="Enter your name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Email Address
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 focus-within:border-purple-400">
                    <Mail size={18} className="text-gray-400" />
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full py-3 text-sm outline-none"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                    placeholder="Enter your phone number"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    About Me
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={4}
                    className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-purple-400 focus:ring-2 focus:ring-purple-100"
                    placeholder="Write something about yourself..."
                  />
                </div>

                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-700"
                >
                  <Save size={17} />
                  Save Changes
                </button>
              </form>
            </section>

            {/* Right side */}
            <section className="space-y-6">

              {/* Password */}
              <div className="rounded-2xl border border-gray-100 bg-white p-6">
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                    <Shield size={21} />
                  </div>
                  <div>
                    <h2 className="font-bold">Account Security</h2>
                    <p className="text-xs text-gray-400">
                      Password settings
                    </p>
                  </div>
                </div>

                <form onSubmit={changePassword} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-xs font-medium">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-purple-400"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-purple-400"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-purple-400"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-purple-200 py-3 text-sm font-semibold text-purple-600 hover:bg-purple-50"
                  >
                    <Lock size={16} />
                    Update Password
                  </button>
                </form>
              </div>

              {/* Notifications */}
              <div className="rounded-2xl border border-gray-100 bg-white p-6">
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <Bell size={21} />
                  </div>
                  <div>
                    <h2 className="font-bold">Notifications</h2>
                    <p className="text-xs text-gray-400">
                      Manage preferences
                    </p>
                  </div>
                </div>

                <label className="mb-4 flex cursor-pointer items-center justify-between gap-3">
                  <span className="text-sm">Email Notifications</span>
                  <input
                    type="checkbox"
                    checked={emailNotifications}
                    onChange={(e) => setEmailNotifications(e.target.checked)}
                    className="h-4 w-4 accent-purple-600"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="text-sm">Product Updates</span>
                  <input
                    type="checkbox"
                    checked={productUpdates}
                    onChange={(e) => setProductUpdates(e.target.checked)}
                    className="h-4 w-4 accent-purple-600"
                  />
                </label>

                <p className="mt-4 text-xs text-gray-400">
                  Notification preferences are saved in this browser.
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-6">
                <h2 className="font-bold">Appearance</h2>
                <p className="mt-1 text-xs text-gray-400">Saved locally for this demo account.</p>
                <select value={theme} onChange={(event) => setTheme(event.target.value)} className="mt-4 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm">
                  <option value="light">Light purple</option>
                  <option value="soft">Soft purple</option>
                  <option value="system">System preference</option>
                </select>
              </div>
            </section>
          </div>

          <p className="mt-10 text-center text-xs text-gray-400">
            DocuFlow · Account Settings
          </p>
        </main>
      </div>
    </div>
  )
}
