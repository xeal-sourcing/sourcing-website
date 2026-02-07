'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useState } from 'react'

interface AdminLayoutProps {
  children: React.ReactNode
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isLoading, setIsLoading] = useState(false)

  const handleLogout = async () => {
    setIsLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const navItems = [
    { href: '/', label: 'Dashboard', icon: '📊' },
    { href: '/thesis', label: 'Thesis', icon: '🎯' },
    { href: '/inbox', label: 'Inbox', icon: '📥' },
    { href: '/companies', label: 'Companies', icon: '🏢' },
    { href: '/digest', label: 'Digest', icon: '📧' },
    { href: '/segments', label: 'Segments', icon: '🎭' },
    { href: '/metrics', label: 'Metrics', icon: '📈' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-slate-200 p-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-8">
          VC Sourcing
        </h1>

        <nav className="space-y-2 mb-8">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        <button
          onClick={handleLogout}
          disabled={isLoading}
          className="w-full px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
        >
          {isLoading ? 'Logging out...' : 'Logout'}
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </div>
    </div>
  )
}
