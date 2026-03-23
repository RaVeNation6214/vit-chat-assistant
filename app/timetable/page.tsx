'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar, Clock, MapPin } from 'lucide-react'

interface TimetableEntry {
  id: string; day: string; start_time: string; end_time: string; venue: string
  subject: { code: string; title: string }
}
interface Student { timetable: TimetableEntry[] }

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

const PALETTE = [
  { bg: 'rgba(91,141,239,0.1)', border: 'rgba(91,141,239,0.25)', text: '#7ba7f5', dot: '#5b8def' },
  { bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.25)', text: '#b89dfc', dot: '#a78bfa' },
  { bg: 'rgba(45,212,191,0.1)', border: 'rgba(45,212,191,0.25)', text: '#5de8d4', dot: '#2dd4bf' },
  { bg: 'rgba(251,146,60,0.1)', border: 'rgba(251,146,60,0.25)', text: '#fca871', dot: '#fb923c' },
  { bg: 'rgba(244,114,182,0.1)', border: 'rgba(244,114,182,0.25)', text: '#f78cc4', dot: '#f472b6' },
  { bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.25)', text: '#6ee7a0', dot: '#4ade80' },
]

export default function TimetablePage() {
  const [student, setStudent] = useState<Student | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/student').then(r => r.json())
      .then(d => { if (d.student) setStudent(d.student) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-full min-h-[400px]"><div className="spinner" /></div>
  if (!student) return null

  const { timetable } = student
  const codes = Array.from(new Set(timetable.map(t => t.subject.code)))
  const palette: Record<string, typeof PALETTE[0]> = {}
  codes.forEach((c, i) => { palette[c] = PALETTE[i % PALETTE.length] })

  const byDay: Record<string, TimetableEntry[]> = {}
  DAYS.forEach(d => {
    byDay[d] = timetable.filter(t => t.day === d).sort((a, b) => a.start_time.localeCompare(b.start_time))
  })

  const today = DAYS[new Date().getDay() - 1]
  const ease = [0.16, 1, 0.3, 1] as const

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }} className="mb-8">
        <div className="flex items-center gap-3 mb-1.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(91,141,239,0.12)', border: '1px solid rgba(91,141,239,0.2)' }}>
            <Calendar className="w-4 h-4" style={{ color: '#5b8def' }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: '#f1f5f9' }}>Weekly Timetable</h1>
        </div>
        <p className="text-sm ml-11" style={{ color: 'rgba(148,163,184,0.6)' }}>Your class schedule for the current semester</p>
      </motion.div>

      {/* Desktop Grid */}
      <div className="hidden md:grid grid-cols-5 gap-3">
        {DAYS.map((day, di) => {
          const isToday = day === today
          return (
            <motion.div key={day} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: di * 0.06, duration: 0.5, ease }} className="flex flex-col gap-2.5">
              <div className="text-center py-2.5 rounded-xl text-xs font-semibold"
                style={isToday
                  ? { background: 'rgba(91,141,239,0.12)', color: '#7ba7f5', border: '1px solid rgba(91,141,239,0.25)' }
                  : { background: 'rgba(255,255,255,0.03)', color: 'rgba(148,163,184,0.6)', border: '1px solid rgba(255,255,255,0.06)' }
                }>
                {day.slice(0, 3).toUpperCase()}
                {isToday && <span className="block text-[10px] mt-0.5" style={{ color: '#5b8def' }}>Today</span>}
              </div>
              {byDay[day].length > 0 ? byDay[day].map((entry, i) => {
                const p = palette[entry.subject.code]
                return (
                  <motion.div key={entry.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: di * 0.06 + i * 0.04, duration: 0.4, ease }}
                    className="p-3 rounded-xl transition-all duration-200 hover:scale-[1.02] cursor-default"
                    style={{ background: p.bg, border: `1px solid ${p.border}` }}>
                    <p className="text-xs font-semibold truncate mb-1.5" style={{ color: p.text }}>{entry.subject.title}</p>
                    <p className="text-[10px] mb-2 font-mono" style={{ color: p.dot + 'aa' }}>{entry.subject.code}</p>
                    <div className="flex items-center gap-1 text-[10px]" style={{ color: p.dot + '99' }}>
                      <Clock className="w-2.5 h-2.5" />
                      <span>{entry.start_time}–{entry.end_time}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] mt-0.5" style={{ color: p.dot + '80' }}>
                      <MapPin className="w-2.5 h-2.5" />
                      <span>{entry.venue}</span>
                    </div>
                  </motion.div>
                )
              }) : (
                <div className="flex-1 flex items-center justify-center py-8 rounded-xl text-xs"
                  style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(255,255,255,0.04)', color: 'rgba(71,85,105,0.5)' }}>
                  Free
                </div>
              )}
            </motion.div>
          )
        })}
      </div>

      {/* Mobile */}
      <div className="md:hidden space-y-5">
        {DAYS.map((day, di) => {
          const isToday = day === today
          return (
            <motion.div key={day} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: di * 0.07, duration: 0.5, ease }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full" style={{ background: isToday ? '#5b8def' : 'rgba(71,85,105,0.5)' }} />
                <h3 className="text-sm font-semibold" style={{ color: isToday ? '#5b8def' : 'rgba(148,163,184,0.7)' }}>
                  {day}{isToday ? ' — Today' : ''}
                </h3>
              </div>
              {byDay[day].length > 0 ? (
                <div className="space-y-2">
                  {byDay[day].map(entry => {
                    const p = palette[entry.subject.code]
                    return (
                      <div key={entry.id} className="p-4 rounded-xl"
                        style={{ background: p.bg, border: `1px solid ${p.border}` }}>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div>
                            <p className="text-sm font-semibold" style={{ color: p.text }}>{entry.subject.title}</p>
                            <p className="text-xs font-mono" style={{ color: p.dot + 'aa' }}>{entry.subject.code}</p>
                          </div>
                          <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: p.dot + '15', color: p.text }}>
                            {entry.venue}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs" style={{ color: p.dot + '99' }}>
                          <Clock className="w-3 h-3" />
                          <span>{entry.start_time} – {entry.end_time}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-sm px-3 py-2 rounded-xl" style={{ color: 'rgba(71,85,105,0.6)', background: 'rgba(255,255,255,0.02)' }}>
                  No classes scheduled
                </p>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
