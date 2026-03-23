'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Calendar, Bell, TrendingUp, Clock, ChevronRight, Award, AlertTriangle } from 'lucide-react'
import { format, isAfter } from 'date-fns'
import CGPARing from '@/components/cgpa-ring'

interface Student {
  id: string; name: string; reg_no: string; cgpa: number; total_credits_req: number; earned_credits: number
  enrollments: Array<{ subject: { code: string; title: string; credits: number } }>
  timetable: Array<{ day: string; start_time: string; end_time: string; venue: string; subject: { code: string; title: string } }>
  exams: Array<{ exam_type: string; exam_date: string; subject: { code: string; title: string } }>
}
interface Circular { id: string; title: string; content: string; date_posted: string }

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const CARD = { background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '1rem' }

function MiniStat({ icon: Icon, label, value, iconColor, delay }: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  label: string; value: string | number; iconColor: string; delay: number
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="p-5" style={CARD}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-4"
        style={{ background: iconColor + '18', border: `1px solid ${iconColor}28` }}>
        <Icon className="w-4 h-4" style={{ color: iconColor }} />
      </div>
      <p className="text-2xl font-bold mb-0.5" style={{ color: '#f1f5f9' }}>{value}</p>
      <p className="text-xs" style={{ color: 'rgba(148,163,184,0.7)' }}>{label}</p>
    </motion.div>
  )
}

export default function DashboardPage() {
  const [student, setStudent] = useState<Student | null>(null)
  const [circulars, setCirculars] = useState<Circular[]>([])
  const [loading, setLoading] = useState(true)
  const ease = [0.16, 1, 0.3, 1] as const

  useEffect(() => {
    Promise.all([fetch('/api/student').then(r => r.json()), fetch('/api/circulars').then(r => r.json())])
      .then(([s, c]) => { if (s.student) setStudent(s.student); if (c.circulars) setCirculars(c.circulars) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-full min-h-[400px]"><div className="spinner" /></div>
  if (!student) return null

  const today = DAYS[new Date().getDay() - 1] || 'Monday'
  const todayClasses = student.timetable.filter(t => t.day === today).sort((a, b) => a.start_time.localeCompare(b.start_time))
  const upcomingExams = student.exams.filter(e => isAfter(new Date(e.exam_date), new Date()))
    .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime()).slice(0, 4)
  const creditsPercent = Math.round((student.earned_credits / student.total_credits_req) * 100)

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }} className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: '#f1f5f9' }}>
            Hey, <span style={{ color: '#5b8def' }}>{student.name.split(' ')[0]}</span>
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'rgba(148,163,184,0.6)' }}>
            {student.reg_no} &bull; {format(new Date(), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
          style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Active
        </div>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.08, duration: 0.5, ease }} className="col-span-2 lg:col-span-1 p-5 flex flex-col items-center" style={CARD}>
          <p className="text-xs font-medium mb-4" style={{ color: 'rgba(148,163,184,0.6)' }}>Cumulative GPA</p>
          <CGPARing cgpa={student.cgpa} maxCgpa={10} />
          <p className="text-xs mt-3" style={{ color: 'rgba(100,116,139,0.6)' }}>out of 10.0</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5, ease }} className="col-span-2 lg:col-span-1 p-5" style={CARD}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(20,184,166,0.12)' }}>
              <TrendingUp className="w-3.5 h-3.5" style={{ color: '#2dd4bf' }} />
            </div>
            <p className="text-xs font-medium" style={{ color: 'rgba(148,163,184,0.6)' }}>Credits Progress</p>
          </div>
          <p className="text-2xl font-bold mb-0.5" style={{ color: '#f1f5f9' }}>
            {student.earned_credits}<span className="text-base font-normal" style={{ color: 'rgba(100,116,139,0.7)' }}>/{student.total_credits_req}</span>
          </p>
          <p className="text-xs mb-3" style={{ color: 'rgba(100,116,139,0.6)' }}>Credits earned</p>
          <div className="w-full rounded-full h-1.5" style={{ background: 'rgba(255,255,255,0.07)' }}>
            <motion.div initial={{ width: 0 }} animate={{ width: `${creditsPercent}%` }}
              transition={{ duration: 1.2, delay: 0.5, ease }} className="h-1.5 rounded-full"
              style={{ background: 'linear-gradient(90deg, #14b8a6, #2dd4bf)' }} />
          </div>
          <p className="text-xs mt-2" style={{ color: '#2dd4bf' }}>{creditsPercent}% complete</p>
        </motion.div>

        <MiniStat icon={BookOpen} label="Total Subjects" value={student.enrollments.length} iconColor="#5b8def" delay={0.16} />
        <MiniStat icon={Calendar} label="Today's Classes" value={todayClasses.length} iconColor="#a78bfa" delay={0.2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.5, ease }} className="p-5" style={CARD}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(91,141,239,0.12)' }}>
                <Clock className="w-3.5 h-3.5" style={{ color: '#5b8def' }} />
              </div>
              <h3 className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>Today&apos;s Schedule</h3>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full font-medium"
              style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(148,163,184,0.6)', border: '1px solid rgba(255,255,255,0.06)' }}>{today}</span>
          </div>
          {todayClasses.length > 0 ? (
            <div className="space-y-2.5">
              {todayClasses.map((cls, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.32 + i * 0.05 }}
                  className="flex items-center gap-3.5 px-3.5 py-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
                  <div className="text-center shrink-0" style={{ minWidth: '52px' }}>
                    <p className="text-xs font-bold" style={{ color: '#5b8def' }}>{cls.start_time}</p>
                    <p className="text-[10px]" style={{ color: 'rgba(100,116,139,0.6)' }}>{cls.end_time}</p>
                  </div>
                  <div className="w-px h-7 rounded-full" style={{ background: 'rgba(255,255,255,0.07)' }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: '#e2e8f0' }}>{cls.subject.title}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(100,116,139,0.7)' }}>{cls.subject.code} &bull; {cls.venue}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Award className="w-9 h-9 mb-3" style={{ color: 'rgba(71,85,105,0.5)' }} />
              <p className="text-sm font-medium" style={{ color: 'rgba(148,163,184,0.6)' }}>No classes today</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(71,85,105,0.6)' }}>Enjoy your free day</p>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.33, duration: 0.5, ease }} className="p-5" style={CARD}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(251,146,60,0.12)' }}>
                <AlertTriangle className="w-3.5 h-3.5" style={{ color: '#fb923c' }} />
              </div>
              <h3 className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>Upcoming Exams</h3>
            </div>
            <a href="/exams" className="flex items-center gap-1 text-xs" style={{ color: '#5b8def' }}>
              View all <ChevronRight className="w-3 h-3" />
            </a>
          </div>
          {upcomingExams.length > 0 ? (
            <div className="space-y-2.5">
              {upcomingExams.map((exam, i) => {
                const daysLeft = Math.ceil((new Date(exam.exam_date).getTime() - new Date().getTime()) / 86400000)
                const s = daysLeft <= 7
                  ? { color: '#f87171', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }
                  : daysLeft <= 14
                  ? { color: '#fbbf24', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }
                  : { color: '#4ade80', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }
                return (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.38 + i * 0.05 }} className="flex items-center gap-3 px-3.5 py-3 rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <div className="shrink-0 text-center px-2 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)', minWidth: '48px' }}>
                      <p className="text-sm font-bold leading-none" style={{ color: '#f1f5f9' }}>{format(new Date(exam.exam_date), 'dd')}</p>
                      <p className="text-[10px] mt-0.5" style={{ color: 'rgba(100,116,139,0.7)' }}>{format(new Date(exam.exam_date), 'MMM')}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: '#e2e8f0' }}>{exam.subject.title}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'rgba(100,116,139,0.7)' }}>{exam.exam_type} &bull; {exam.subject.code}</p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full shrink-0" style={s}>{daysLeft}d</span>
                  </motion.div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Bell className="w-9 h-9 mb-3" style={{ color: 'rgba(71,85,105,0.5)' }} />
              <p className="text-sm font-medium" style={{ color: 'rgba(148,163,184,0.6)' }}>No upcoming exams</p>
            </div>
          )}
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.42, duration: 0.5, ease }} className="p-5" style={CARD}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(212,168,67,0.12)' }}>
              <Bell className="w-3.5 h-3.5" style={{ color: '#d4a843' }} />
            </div>
            <h3 className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>Recent Announcements</h3>
          </div>
          <a href="/circulars" className="flex items-center gap-1 text-xs" style={{ color: '#5b8def' }}>
            View all <ChevronRight className="w-3 h-3" />
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {circulars.slice(0, 3).map((circular, i) => (
            <motion.div key={circular.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.48 + i * 0.07 }} className="p-4 rounded-xl"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-sm font-medium leading-snug" style={{ color: '#e2e8f0' }}>{circular.title}</p>
                <span className="text-[10px] shrink-0 mt-0.5" style={{ color: 'rgba(100,116,139,0.6)' }}>
                  {format(new Date(circular.date_posted), 'MMM d')}
                </span>
              </div>
              <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'rgba(100,116,139,0.7)' }}>
                {circular.content.slice(0, 120)}...
              </p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
