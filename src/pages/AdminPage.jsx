
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  FileText,
  Settings,
  LogOut,
  Search,
  Bell,
  TrendingUp,
  HardDrive,
  Files,
  Activity,
  ShieldCheck,
  Menu,
  X,
  ArrowUpRight,
  Download,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Upload,
  Clock,
  UserCheck,
  Filter,
  Save,
} from 'lucide-react'

const initialUsers = [
  { id: 1, name: 'Alex Johnson', email: 'alex@example.com', role: 'User', documents: 24, status: 'Active' },
  { id: 2, name: 'Sarah Williams', email: 'sarah@example.com', role: 'User', documents: 18, status: 'Active' },
  { id: 3, name: 'Michael Brown', email: 'michael@example.com', role: 'User', documents: 32, status: 'Active' },
  { id: 4, name: 'Emma Davis', email: 'emma@example.com', role: 'User', documents: 12, status: 'Inactive' },
  { id: 5, name: 'Daniel Wilson', email: 'daniel@example.com', role: 'Admin', documents: 45, status: 'Active' },
  { id: 6, name: 'Olivia Martin', email: 'olivia@example.com', role: 'User', documents: 9, status: 'Active' },
]

const initialDocuments = [
  { id: 1, name: 'Project Proposal.pdf', owner: 'Alex Johnson', size: '2.4 MB', date: 'Today', type: 'PDF' },
  { id: 2, name: 'Research Paper.pdf', owner: 'Sarah Williams', size: '1.8 MB', date: 'Yesterday', type: 'PDF' },
  { id: 3, name: 'Monthly Report.pdf', owner: 'Michael Brown', size: '3.2 MB', date: 'Yesterday', type: 'PDF' },
  { id: 4, name: 'Meeting Notes.pdf', owner: 'Emma Davis', size: '850 KB', date: '2 days ago', type: 'PDF' },
  { id: 5, name: 'Business Plan.pdf', owner: 'Daniel Wilson', size: '4.1 MB', date: '3 days ago', type: 'PDF' },
]

const initialActivity = [
  { name: 'Project Proposal.pdf', user: 'Alex Johnson', action: 'Uploaded', time: '5 minutes ago' },
  { name: 'Research Paper.pdf', user: 'Sarah Williams', action: 'Converted', time: '20 minutes ago' },
  { name: 'Monthly Report.pdf', user: 'Michael Brown', action: 'Edited', time: '1 hour ago' },
  { name: 'Meeting Notes.pdf', user: 'Emma Davis', action: 'Uploaded', time: '3 hours ago' },
  { name: 'Business Plan.pdf', user: 'Daniel Wilson', action: 'Downloaded', time: 'Yesterday' },
]

const chartData = [
  { day: 'Mon', value: 45 },
  { day: 'Tue', value: 65 },
  { day: 'Wed', value: 52 },
  { day: 'Thu', value: 85 },
  { day: 'Fri', value: 70 },
  { day: 'Sat', value: 95 },
  { day: 'Sun', value: 60 },
]

const menuItems = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Users', icon: Users },
  { name: 'Documents', icon: FileText },
  { name: 'Activity', icon: Activity },
  { name: 'Settings', icon: Settings },
]

function SectionTitle({ title, description }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-bold text-[#30253e]">{title}</h2>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </div>
  )
}

export default function AdminPage() {
  const [users, setUsers] = useState(initialUsers)
  const [documents, setDocuments] = useState(initialDocuments)
  const [activeMenu, setActiveMenu] = useState('Overview')
  const [mobileMenu, setMobileMenu] = useState(false)

  const [userSearch, setUserSearch] = useState('')
  const [userFilter, setUserFilter] = useState('All')
  const [documentSearch, setDocumentSearch] = useState('')

  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [publicRegistration, setPublicRegistration] = useState(true)
  const [settingsMessage, setSettingsMessage] = useState('')

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch = `${user.name} ${user.email}`
        .toLowerCase()
        .includes(userSearch.toLowerCase())

      const matchesFilter =
        userFilter === 'All' || user.status === userFilter

      return matchesSearch && matchesFilter
    })
  }, [users, userSearch, userFilter])

  const filteredDocuments = useMemo(() => {
    return documents.filter((document) =>
      `${document.name} ${document.owner}`
        .toLowerCase()
        .includes(documentSearch.toLowerCase())
    )
  }, [documents, documentSearch])

  const activeUsers = users.filter((user) => user.status === 'Active').length
  const inactiveUsers = users.filter((user) => user.status === 'Inactive').length

  function toggleStatus(id) {
    setUsers((previous) =>
      previous.map((user) =>
        user.id === id
          ? {
              ...user,
              status: user.status === 'Active' ? 'Inactive' : 'Active',
            }
          : user
      )
    )
  }

  function deleteDocument(id) {
    const confirmed = window.confirm('Are you sure you want to delete this document?')

    if (!confirmed) return

    setDocuments((previous) =>
      previous.filter((document) => document.id !== id)
    )
  }

  function navigateTo(section) {
    setActiveMenu(section)
    setMobileMenu(false)
  }

  function saveSettings() {
    setSettingsMessage('Settings saved in this demo session.')
    setTimeout(() => setSettingsMessage(''), 3000)
  }

  const stats = [
    {
      title: 'Total Users',
      value: '2,450',
      change: '+12.5%',
      icon: Users,
      color: 'bg-purple-100 text-purple-600',
    },
    {
      title: 'Total Documents',
      value: '18,620',
      change: '+8.2%',
      icon: Files,
      color: 'bg-blue-100 text-blue-600',
    },
    {
      title: 'PDF Processed',
      value: '9,840',
      change: '+15.3%',
      icon: FileText,
      color: 'bg-orange-100 text-orange-600',
    },
    {
      title: 'Storage Used',
      value: '68.4 GB',
      change: '+4.6%',
      icon: HardDrive,
      color: 'bg-green-100 text-green-600',
    },
  ]

  return (
    <div className="min-h-screen bg-[#f8f7fb] text-[#30253e]">
      <div className="flex min-h-screen">

        {/* Mobile overlay */}
        {mobileMenu && (
          <div
            onClick={() => setMobileMenu(false)}
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-100 bg-white p-6 transition-transform lg:static lg:translate-x-0 ${
            mobileMenu ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="mb-10 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
                <FileText size={22} />
              </div>
              <span className="text-xl font-bold">
                Docu<span className="text-purple-600">Flow</span>
              </span>
            </Link>

            <button
              onClick={() => setMobileMenu(false)}
              className="text-gray-500 lg:hidden"
              aria-label="Close menu"
            >
              <X size={22} />
            </button>
          </div>

          <div className="mb-7 rounded-xl bg-purple-50 p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-purple-600 p-2 text-white">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="text-sm font-bold">Administrator</p>
                <p className="text-xs text-gray-500">Admin Panel</p>
              </div>
            </div>
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Management
          </p>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.name}
                  onClick={() => navigateTo(item.name)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    activeMenu === item.name
                      ? 'bg-purple-50 text-purple-600'
                      : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                </button>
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
        <main className="min-w-0 flex-1 p-5 sm:p-8">

          {/* Header */}
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenu(true)}
                className="rounded-lg bg-white p-2 shadow-sm lg:hidden"
                aria-label="Open menu"
              >
                <Menu size={22} />
              </button>

              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  {activeMenu === 'Overview'
                    ? 'Admin Dashboard'
                    : activeMenu}
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  {activeMenu === 'Overview'
                    ? 'Welcome back! Here is your platform overview.'
                    : `Manage your platform ${activeMenu.toLowerCase()}.`}
                </p>
              </div>
            </div>

            <button
              className="relative rounded-xl border border-gray-100 bg-white p-3 text-gray-500"
              title="Notifications"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
            </button>
          </header>

          {/* OVERVIEW */}
          {activeMenu === 'Overview' && (
            <>
              <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                  const Icon = stat.icon

                  return (
                    <div
                      key={stat.title}
                      className="rounded-2xl border border-gray-100 bg-white p-5"
                    >
                      <div className="flex items-center justify-between">
                        <div className={`rounded-xl p-3 ${stat.color}`}>
                          <Icon size={22} />
                        </div>
                        <span className="flex items-center gap-1 text-xs font-semibold text-green-600">
                          <TrendingUp size={14} />
                          {stat.change}
                        </span>
                      </div>

                      <p className="mt-5 text-sm text-gray-500">
                        {stat.title}
                      </p>
                      <h2 className="mt-1 text-2xl font-bold">
                        {stat.value}
                      </h2>
                    </div>
                  )
                })}
              </section>

              <section className="mb-8 grid gap-6 xl:grid-cols-3">
                <div className="rounded-2xl border border-gray-100 bg-white p-6 xl:col-span-2">
                  <div className="mb-7">
                    <h2 className="font-bold">Platform Activity</h2>
                    <p className="mt-1 text-xs text-gray-400">
                      Weekly document activity overview
                    </p>
                  </div>

                  <div className="flex h-48 items-end justify-around gap-3 border-b border-gray-100 px-2">
                    {chartData.map((item) => (
                      <div
                        key={item.day}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                      >
                        <div className="flex h-full w-full items-end justify-center">
                          <div
                            className="w-full max-w-10 rounded-t-lg bg-purple-500 transition hover:bg-purple-700"
                            style={{ height: `${item.value}%` }}
                            title={`${item.value}% activity`}
                          />
                        </div>
                        <span className="pb-2 text-xs text-gray-400">
                          {item.day}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-100 bg-white p-6">
                  <h2 className="font-bold">Storage Overview</h2>
                  <p className="mt-1 text-xs text-gray-400">
                    Platform storage usage
                  </p>

                  <div className="my-8 flex justify-center">
                    <div
                      className="flex h-40 w-40 items-center justify-center rounded-full"
                      style={{
                        background:
                          'conic-gradient(#9333ea 0% 68.4%, #ede9fe 68.4% 100%)',
                      }}
                    >
                      <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-2xl font-bold">68.4%</span>
                        <span className="text-xs text-gray-400">Used</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between border-t border-gray-100 pt-4 text-sm">
                    <span className="text-gray-500">Used Storage</span>
                    <strong>68.4 GB</strong>
                  </div>

                  <div className="mt-3 flex justify-between text-sm">
                    <span className="text-gray-500">Available</span>
                    <strong>31.6 GB</strong>
                  </div>

                  <p className="mt-5 text-center text-xs text-gray-400">
                    Based on a sample 100 GB capacity
                  </p>
                </div>
              </section>

              <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold">Recent Activity</h2>
                    <p className="mt-1 text-xs text-gray-400">
                      Latest actions on the platform
                    </p>
                  </div>

                  <button
                    onClick={() => navigateTo('Activity')}
                    className="flex items-center gap-1 text-sm font-medium text-purple-600"
                  >
                    View all <ArrowUpRight size={16} />
                  </button>
                </div>

                <div className="space-y-5">
                  {initialActivity.slice(0, 4).map((item, index) => (
                    <div
                      key={index}
                      className="flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                          <FileText size={19} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {item.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {item.user} · {item.action}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-400">
                        {item.time}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-gray-100 bg-white p-6">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="font-bold">User Summary</h2>
                    <p className="mt-1 text-xs text-gray-400">
                      Current user account overview
                    </p>
                  </div>

                  <button
                    onClick={() => navigateTo('Users')}
                    className="text-sm font-medium text-purple-600"
                  >
                    Manage users <ArrowUpRight size={16} className="inline" />
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-sm text-gray-500">Total users</p>
                    <p className="mt-2 text-2xl font-bold">{users.length}</p>
                  </div>
                  <div className="rounded-xl bg-green-50 p-4">
                    <p className="text-sm text-green-700">Active users</p>
                    <p className="mt-2 text-2xl font-bold text-green-700">
                      {activeUsers}
                    </p>
                  </div>
                  <div className="rounded-xl bg-gray-100 p-4">
                    <p className="text-sm text-gray-500">Inactive users</p>
                    <p className="mt-2 text-2xl font-bold">{inactiveUsers}</p>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* USERS */}
          {activeMenu === 'Users' && (
            <section className="rounded-2xl border border-gray-100 bg-white p-6">
              <SectionTitle
                title="User Management"
                description="View and manage registered platform users."
              />

              <div className="mb-6 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2">
                  <Search size={17} className="text-gray-400" />
                  <input
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2">
                  <Filter size={17} className="text-gray-400" />
                  <select
                    value={userFilter}
                    onChange={(event) => setUserFilter(event.target.value)}
                    className="w-full bg-transparent text-sm outline-none"
                  >
                    <option value="All">All users</option>
                    <option value="Active">Active users</option>
                    <option value="Inactive">Inactive users</option>
                  </select>
                </div>
              </div>

              <div className="mb-5 flex flex-wrap gap-3 text-sm">
                <span className="rounded-lg bg-purple-50 px-3 py-2 text-purple-700">
                  Total: {users.length}
                </span>
                <span className="rounded-lg bg-green-50 px-3 py-2 text-green-700">
                  Active: {activeUsers}
                </span>
                <span className="rounded-lg bg-gray-100 px-3 py-2 text-gray-600">
                  Inactive: {inactiveUsers}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-xs text-gray-400">
                      <th className="pb-4 font-medium">USER</th>
                      <th className="pb-4 font-medium">ROLE</th>
                      <th className="pb-4 font-medium">DOCUMENTS</th>
                      <th className="pb-4 font-medium">STATUS</th>
                      <th className="pb-4 font-medium">ACTION</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr
                        key={user.id}
                        className="border-b border-gray-50 last:border-0"
                      >
                        <td className="py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-600">
                              {user.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold">{user.name}</p>
                              <p className="text-xs text-gray-400">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 text-gray-500">{user.role}</td>
                        <td className="py-4 text-gray-500">{user.documents}</td>

                        <td className="py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              user.status === 'Active'
                                ? 'bg-green-50 text-green-600'
                                : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            {user.status}
                          </span>
                        </td>

                        <td className="py-4">
                          <button
                            onClick={() => toggleStatus(user.id)}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-purple-300 hover:text-purple-600"
                          >
                            {user.status === 'Active'
                              ? 'Deactivate'
                              : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredUsers.length === 0 && (
                  <p className="py-8 text-center text-sm text-gray-400">
                    No users found.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* DOCUMENTS */}
          {activeMenu === 'Documents' && (
            <section className="rounded-2xl border border-gray-100 bg-white p-6">
              <SectionTitle
                title="Document Management"
                description="View and manage sample platform documents."
              />

              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-gray-200 px-3 py-2">
                  <Search size={17} className="text-gray-400" />
                  <input
                    value={documentSearch}
                    onChange={(event) => setDocumentSearch(event.target.value)}
                    placeholder="Search documents..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>

                <span className="rounded-lg bg-purple-50 px-3 py-2 text-sm text-purple-700">
                  {documents.length} documents
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-xs text-gray-400">
                      <th className="pb-4 font-medium">DOCUMENT</th>
                      <th className="pb-4 font-medium">OWNER</th>
                      <th className="pb-4 font-medium">SIZE</th>
                      <th className="pb-4 font-medium">DATE</th>
                      <th className="pb-4 font-medium">ACTION</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredDocuments.map((document) => (
                      <tr
                        key={document.id}
                        className="border-b border-gray-50 last:border-0"
                      >
                        <td className="py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
                              <FileText size={19} />
                            </div>
                            <span className="font-semibold">
                              {document.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 text-gray-500">
                          {document.owner}
                        </td>
                        <td className="py-4 text-gray-500">
                          {document.size}
                        </td>
                        <td className="py-4 text-gray-500">
                          {document.date}
                        </td>
                        <td className="py-4">
                          <button
                            onClick={() => deleteDocument(document.id)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                            title="Delete document"
                          >
                            <Trash2 size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredDocuments.length === 0 && (
                  <p className="py-8 text-center text-sm text-gray-400">
                    No documents found.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* ACTIVITY */}
          {activeMenu === 'Activity' && (
            <section className="rounded-2xl border border-gray-100 bg-white p-6">
              <SectionTitle
                title="Platform Activity"
                description="Review recent document actions performed by users."
              />

              <div className="space-y-5">
                {initialActivity.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 border-b border-gray-50 pb-5 last:border-0"
                  >
                    <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                      <Activity size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.user} · {item.action}
                      </p>
                    </div>

                    <span className="flex items-center gap-1 whitespace-nowrap text-xs text-gray-400">
                      <Clock size={13} />
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SETTINGS */}
          {activeMenu === 'Settings' && (
            <section className="max-w-3xl rounded-2xl border border-gray-100 bg-white p-6">
              <SectionTitle
                title="Platform Settings"
                description="Manage basic platform preferences for this frontend demo."
              />

              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4 border-b border-gray-100 pb-5">
                  <div>
                    <h3 className="font-semibold">Email Notifications</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Enable or disable notification preferences.
                    </p>
                  </div>
                  <button
                    onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                    className={`relative h-6 w-11 rounded-full transition ${
                      notificationsEnabled ? 'bg-purple-600' : 'bg-gray-300'
                    }`}
                    aria-label="Toggle email notifications"
                  >
                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                        notificationsEnabled ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 border-b border-gray-100 pb-5">
                  <div>
                    <h3 className="font-semibold">Public Registration</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Allow new users to register on the platform.
                    </p>
                  </div>
                  <button
                    onClick={() => setPublicRegistration(!publicRegistration)}
                    className={`relative h-6 w-11 rounded-full transition ${
                      publicRegistration ? 'bg-purple-600' : 'bg-gray-300'
                    }`}
                    aria-label="Toggle public registration"
                  >
                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                        publicRegistration ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 border-b border-gray-100 pb-5">
                  <div>
                    <h3 className="font-semibold">Maintenance Mode</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Enable or disable the maintenance mode setting.
                    </p>
                  </div>
                  <button
                    onClick={() => setMaintenanceMode(!maintenanceMode)}
                    className={`relative h-6 w-11 rounded-full transition ${
                      maintenanceMode ? 'bg-purple-600' : 'bg-gray-300'
                    }`}
                    aria-label="Toggle maintenance mode"
                  >
                    <span
                      className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                        maintenanceMode ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="rounded-xl bg-purple-50 p-4">
                  <div className="flex items-center gap-2 text-purple-700">
                    <ShieldCheck size={20} />
                    <span className="font-semibold">Admin Information</span>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                    This is a frontend demonstration. These settings are not
                    connected to a live server and will reset when the page is
                    refreshed.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={saveSettings}
                    className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-700"
                  >
                    <Save size={17} />
                    Save Settings
                  </button>

                  {settingsMessage && (
                    <span className="text-sm text-green-600">
                      {settingsMessage}
                    </span>
                  )}
                </div>
              </div>
            </section>
          )}

          <p className="mt-8 text-center text-xs text-gray-400">
            DocuFlow Admin Panel · Frontend Demo
          </p>
        </main>
      </div>
    </div>
  )
}
