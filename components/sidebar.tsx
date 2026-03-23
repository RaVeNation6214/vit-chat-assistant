'use client'

import { useRouter, usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Calendar,
  BookOpen,
  FileText,
  Bell,
  MessageSquare,
  GraduationCap,
  LogOut,
  X,
} from 'lucide-react'

interface Student {
  name: string
  reg_no: string
  cgpa?: number
}

interface SidebarProps {
  student?: Student | null
  onLogout?: () => void
  onClose?: () => void
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/timetable', label: 'Timetable', icon: Calendar },
  { href: '/subjects', label: 'Subjects', icon: BookOpen },
  { href: '/exams', label: 'Exams', icon: FileText },
  { href: '/circulars', label: 'Circulars', icon: Bell },
  { href: '/chat', label: 'VITBot AI', icon: MessageSquare },
]

export default function Sidebar({ student, onLogout, onClose }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const handleNav = (href: string) => {
    router.push(href)
    onClose?.()
  }

  return (
    <div
      className="flex flex-col h-full"
      style={{
        background: '#09101a',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      {/* Logo */}
      <div className="px-5 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: 'linear-gradient(135deg, rgba(30,58,95,0.6) 0%, rgba(15,23,42,0.8) 100%)',
              border: '1px solid rgba(212,168,67,0.25)',
            }}
          >
            <GraduationCap className="w-5 h-5" style={{ color: '#d4a843' }} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold leading-tight" style={{ color: '#f1f5f9' }}>VIT Chennai</h2>
            <p className="text-xs" style={{ color: 'rgba(100,116,139,0.8)' }}>Student Portal</p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1 rounded-lg transition-colors"
              style={{ color: 'rgba(100,116,139,0.8)' }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.15em] px-3 pb-2 pt-1"
          style={{ color: 'rgba(71,85,105,0.8)' }}
        >
          Navigation
        </p>
        {navItems.map(({ href, label, icon: Icon, badge }) => {
          const isActive =
            pathname === href ||
            (href !== '/dashboard' && pathname.startsWith(href))

          return (
            <motion.button
              key={href}
              onClick={() => handleNav(href)}
              whileTap={{ scale: 0.97 }}
              className="nav-item"
              style={
                isActive
                  ? {
                      color: '#5b8def',
                      background: 'rgba(91,141,239,0.08)',
                      paddingLeft: '0.875rem',
                    }
                  : {
                      color: 'rgba(100,116,139,0.9)',
                    }
              }
            >
              {isActive && (
                <span
                  className="absolute left-0 top-[20%] bottom-[20%] w-0.5 rounded-r"
                  style={{ background: '#5b8def' }}
                />
              )}
              <Icon
                className="w-4 h-4 shrink-0"
                style={{ color: isActive ? '#5b8def' : 'rgba(100,116,139,0.7)' }}
              />
              <span className="flex-1 text-left text-sm font-medium">{label}</span>
              {badge && !isActive && (
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5"
                  style={{ background: 'rgba(212,168,67,0.12)', color: '#d4a843', border: '1px solid rgba(212,168,67,0.2)' }}
                >
                  <Zap className="w-2.5 h-2.5" />
                  {badge}
                </span>
              )}
            </motion.button>
          )
        })}
      </nav>

      {/* User section */}
      <div className="p-3 space-y-2" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        {student && (
          <div
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
              style={{ background: 'linear-gradient(135deg, #3b6ef5 0%, #1c42c4 100%)', color: '#fff' }}
            >
              {student.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate leading-tight" style={{ color: '#e2e8f0' }}>
                {student.name}
              </p>
              <p className="text-xs font-mono truncate" style={{ color: 'rgba(100,116,139,0.7)' }}>
                {student.reg_no}
              </p>
            </div>
            {student.cgpa && (
              <div className="text-right shrink-0">
                <p className="text-xs font-bold" style={{ color: '#5b8def' }}>{student.cgpa.toFixed(1)}</p>
                <p className="text-[10px]" style={{ color: 'rgba(100,116,139,0.6)' }}>GPA</p>
              </div>
            )}
          </div>
        )}

        {onLogout && (
          <button
            onClick={onLogout}
            className="nav-item w-full"
            style={{ color: 'rgba(248,113,113,0.8)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(239,68,68,0.07)'
              e.currentTarget.style.color = '#f87171'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'rgba(248,113,113,0.8)'
            }}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="text-sm font-medium">Sign Out</span>
          </button>
        )}
      </div>
    </div>
  )
}
