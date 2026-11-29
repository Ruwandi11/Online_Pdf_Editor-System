
import { useState } from 'react'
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
  MoreHorizontal,
  ShieldCheck,
  Menu,
  X,
  ArrowUpRight,
} from 'lucide-react'

const initialUsers = [
  { id: 1, name: 'Alex Johnson', email: 'alex@example.com', role: 'User', documents: 24, status: 'Active' },
  { id: 2, name: 'Sarah Williams', email: 'sarah@example.com', role: 'User', documents: 18, status: 'Active' },
  { id: 3, name: 'Michael Brown', email: 'michael@example.com', role: 'User', documents: 32, status: 'Active' },
  { id: 4, name: 'Emma Davis', email: 'emma@example.com', role: 'User', documents: 12, status: 'Inactive' },
  { id: 5, name: 'Daniel Wilson', email: 'daniel@example.com', role: 'Admin', documents: 45, status: 'Active' },
]

const recentActivity = [
  { name: 'Project Proposal.pdf', user: 'Alex Johnson', action: 'Uploaded', time: '5 minutes ago' },
  { name: 'Research Paper.pdf', user: 'Sarah Williams', action: 'Converted', time: '20 minutes ago' },
  { name: 'Monthly Report.pdf', user: 'Michael Brown', action: 'Edited', time: '1 hour ago' },
  { name: 'Meeting Notes.pdf', user: 'Emma Davis', action: 'Uploaded', time: '3 hours ago' },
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

export default function AdminPage() {
  const [users, setUsers] = useState(initialUsers)
  const [search, setSearch] = useState('')
  const [activeMenu, setActiveMenu] = useState('Overview')
  const [mobileMenu, setMobileMenu] = useState(false)

  const filteredUsers = users.filter((user) =>
    `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase())
  )

  function toggleStatus(id) {
    setUsers((previous) =>
      previous.map((user) =>
        user.id === id
          ? { ...user, status: user.status === 'Active' ? 'Inactive' : 'Active' }
          : user
      )
    )
  }

  const menuItems = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Users', icon: Users },
    { name: 'Documents', icon: FileText },
    { name: 'Activity', icon: Activity },
    { name: 'Settings', icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-[#f8f7fb] text-[#30253e]">
      <div className="flex min-h-screen">

        {/* Mobile menu overlay */}
        {mobileMenu && (
          <div
            onClick={() => setMobileMenu(false)}
            className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-100 bg-white p-6 transition-transform lg:static lg:translate-x-0 ${
          mobileMenu ? 'translate-x-0' : '-translate-x-full'
        }`}>
          <div className="mb-10 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white">
                <FileText size={22} />
              </div>
              <span className="text-xl font-bold">
                Docu<span className="text-purple-600">Flow</span>
              </span>
            </Link>
            <button onClick={() => setMobileMenu(false)} className="lg:hidden">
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
                  onClick={() => {
                    setActiveMenu(item.name)
                    setMobileMenu(false)
                    if (item.name === 'Documents') {
                      window.location.href = '/documents'
                    }
                  }}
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
            <Link to="/" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-500 hover:bg-gray-50">
              <LogOut size={19} />
              Back to Home
            </Link>
          </div>
        </aside>

        {/* Main area */}
        <main className="min-w-0 flex-1 p-5 sm:p-8">

          {/* Header */}
          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenu(true)}
                className="rounded-lg bg-white p-2 shadow-sm lg:hidden"
              >
                <Menu size={22} />
              </button>
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">
                  Admin Dashboard
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Welcome back! Here is your platform overview.
                </p>
              </div>
            </div>

            <button className="relative rounded-xl border border-gray-100 bg-white p-3 text-gray-500">
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
            </button>
          </header>

          {/* Statistics */}
          <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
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
            ].map((stat) => {
              const Icon = stat.icon
              return (
                <div key={stat.title} className="rounded-2xl border border-gray-100 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className={`rounded-xl p-3 ${stat.color}`}>
                      <Icon size={22} />
                    </div>
                    <span className="flex items-center gap-1 text-xs font-semibold text-green-600">
                      <TrendingUp size={14} />
                      {stat.change}
                    </span>
                  </div>
                  <p className="mt-5 text-sm text-gray-500">{stat.title}</p>
                  <h2 className="mt-1 text-2xl font-bold">{stat.value}</h2>
                </div>
              )
            })}
          </section>

          {/* Chart and Storage */}
          <section className="mb-8 grid gap-6 xl:grid-cols-3">

            <div className="rounded-2xl border border-gray-100 bg-white p-6 xl:col-span-2">
              <div className="mb-7 flex items-center justify-between">
                <div>
                  <h2 className="font-bold">Platform Activity</h2>
                  <p className="mt-1 text-xs text-gray-400">
                    Weekly document activity overview
                  </p>
                </div>
                <button className="flex items-center gap-2 rounded-lg border border-gray-100 px-3 py-2 text-xs text-gray-500">
                  This Week
                </button>
              </div>

              <div className="flex h-48 items-end justify-around gap-3 border-b border-gray-100 px-2">
                {chartData.map((item) => (
                  <div key={item.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className="w-full max-w-10 rounded-t-lg bg-purple-500 transition hover:bg-purple-700"
                        style={{ height: `${item.value}%` }}
                        title={`${item.value}% activity`}
                      />
                    </div>
                    <span className="pb-2 text-xs text-gray-400">{item.day}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6">
              <h2 className="font-bold">Storage Overview</h2>
              <p className="mt-1 text-xs text-gray-400">Platform storage usage</p>

              <div className="my-8 flex justify-center">
                <div className="flex h-40 w-40 items-center justify-center rounded-full"
                  style={{ background: 'conic-gradient(#9333ea 0% 68.4%, #ede9fe 68.4% 100%)' }}>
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

          {/* Recent Activity */}
          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-bold">Recent Activity</h2>
                <p className="mt-1 text-xs text-gray-400">
                  Latest actions on the platform
                </p>
              </div>
              <button
                onClick={() => setActiveMenu('Activity')}
                className="flex items-center gap-1 text-sm font-medium text-purple-600"
              >
                View all <ArrowUpRight size={16} />
              </button>
            </div>

            <div className="space-y-5">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                      <FileText size={19} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{activity.name}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {activity.user} · {activity.action}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">{activity.time}</span>
                </div>
              ))}
            </div>
          </section>

          {/* User Management */}
          <section className="rounded-2xl border border-gray-100 bg-white p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-bold">User Management</h2>
                <p className="mt-1 text-xs text-gray-400">
                  Manage registered platform users
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2">
                <Search size={17} className="text-gray-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search users..."
                  className="w-36 bg-transparent text-sm outline-none sm:w-48"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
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
                    <tr key={user.id} className="border-b border-gray-50 last:border-0">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-600">
                            {user.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold">{user.name}</p>
                            <p className="text-xs text-gray-400">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 text-gray-500">{user.role}</td>
                      <td className="py-4 text-gray-500">{user.documents}</td>
                      <td className="py-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                          user.status === 'Active'
                            ? 'bg-green-50 text-green-600'
                            : 'bg-gray-100 text-gray-500'
                        }`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="py-4">
                        <button
                          onClick={() => toggleStatus(user.id)}
                          className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-purple-300 hover:text-purple-600"
                        >
                          Change Status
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

          <p className="mt-8 text-center text-xs text-gray-400">
            DocuFlow Admin Panel · Frontend Demo
          </p>
        </main>
      </div>
    </div>
  )
}
