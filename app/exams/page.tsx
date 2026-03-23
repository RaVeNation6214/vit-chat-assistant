'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FileText, Clock, CheckCircle2, AlertTriangle, Calendar } from 'lucide-react'
import { format, isAfter, isBefore, differenceInDays } from 'date-fns'

interface Exam { id: string; exam_type: string; exam_date: string; subject: { code: string; title: string } }
interface Student { exams: Exam[] }

const TYPE_STYLE = {
  CAT1: { bg: 'rgba(91,141,239,0.08)', border: 'rgba(91,141,239,0.2)', badge: { background: 'rgba(91,141,239,0.12)', color: '#7ba7f5' }, dot: '#5b8def' },
  CAT2: { bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.2)', badge: { background: 'rgba(167,139,250,0.12)', color: '#b89dfc' }, dot: '#a78bfa' },
  FAT:  { bg: 'rgba(251,146,60,0.08)', border: 'rgba(251,146,60,0.2)', badge: { background: 'rgba(251,146,60,0.12)', color: '#fca871' }, dot: '#fb923c' },
}

function UrgencyBadge({ daysLeft }: { daysLeft: number }) {
  if (daysLeft < 0) return (
    <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium"
      style={{ background: 'rgba(71,85,105,0.15)', color: 'rgba(148,163,184,0.6)' }}>
      <CheckCircle2 className="w-3 h-3" /> Done
    </span>
  )
  if (daysLeft === 0) return (
    <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium animate-pulse"
      style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }}>
      <AlertTriangle className="w-3 h-3" /> Today!
    </span>
  )
  if (daysLeft <= 7) return (
    <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium"
      style={{ background: 'rgba(239,68,68,0.08)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
      <AlertTriangle className="w-3 h-3" /> {daysLeft}d left
    </span>
  )
  if (daysLeft <= 14) return (
    <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium"
      style={{ background: 'rgba(245,158,11,0.08)', color: '#fbbf24', border: '1px solid rgba(245,158,11,0.2)' }}>
      <Clock className="w-3 h-3" /> {daysLeft}d left
    </span>
  )
  return (
    <span className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium"
      style={{ background: 'rgba(34,197,94,0.08)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.2)' }}>
      <Clock className="w-3 h-3" /> {daysLeft}d left
    </span>
  )
}

export default function ExamsPage() {
  const [student, setStudent] = useState<Student | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/student').then(r => r.json())
      .then(d => { if (d.student) setStudent(d.student) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-full min-h-[400px]"><div className="spinner" /></div>
  if (!student) return null

  const now = new Date()
  const exams = student.exams.sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime())
  const grouped: Record<string, Exam[]> = { CAT1: [], CAT2: [], FAT: [] }
  exams.forEach(e => { if (grouped[e.exam_type]) grouped[e.exam_type].push(e) })
  const nextExam = exams.find(e => isAfter(new Date(e.exam_date), now))
  const nextExamDays = nextExam ? differenceInDays(new Date(nextExam.exam_date), now) : null
  const upcomingCount = exams.filter(e => isAfter(new Date(e.exam_date), now)).length
  const completedCount = exams.filter(e => isBefore(new Date(e.exam_date), now)).length
  const ease = [0.16, 1, 0.3, 1] as const
  const CARD = { background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '1rem' }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }} className="mb-8">
        <div className="flex items-center gap-3 mb-1.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(91,141,239,0.12)', border: '1px solid rgba(91,141,239,0.2)' }}>
            <FileText className="w-4 h-4" style={{ color: '#5b8def' }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: '#f1f5f9' }}>Examination Schedule</h1>
        </div>
        <p className="text-sm ml-11" style={{ color: 'rgba(148,163,184,0.6)' }}>CAT1, CAT2, and Final Assessment Tests</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.5, ease }}
        className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-7">
        {[
          { label: 'Total Exams', value: exams.length, color: '#f1f5f9' },
          { label: 'Upcoming', value: upcomingCount, color: '#fb923c' },
          { label: 'Completed', value: completedCount, color: '#4ade80' },
          { label: 'Next Exam', value: nextExamDays !== null ? `${nextExamDays}d` : '—', color: '#fbbf24' },
        ].map(({ label, value, color }) => (
          <div key={label} className="text-center py-4" style={CARD}>
            <p className="text-2xl font-bold" style={{ color }}>{value}</p>
            <p className="text-xs mt-1" style={{ color: 'rgba(148,163,184,0.6)' }}>{label}</p>
          </div>
        ))}
      </motion.div>

      {nextExam && (
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.14, duration: 0.5, ease }} className="mb-7 p-5 rounded-2xl"
          style={{ background: 'rgba(251,146,60,0.07)', border: '1px solid rgba(251,146,60,0.2)' }}>
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(251,146,60,0.15)' }}>
              <AlertTriangle className="w-5 h-5" style={{ color: '#fb923c' }} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest mb-0.5" style={{ color: '#fb923c' }}>Next Upcoming Exam</p>
              <p className="text-sm font-semibold" style={{ color: '#f1f5f9' }}>
                {nextExam.subject.title} &bull; {nextExam.exam_type}
              </p>
              <p className="text-xs" style={{ color: 'rgba(148,163,184,0.7)' }}>
                {format(new Date(nextExam.exam_date), 'EEEE, MMMM d, yyyy')} &bull; {nextExamDays} day{nextExamDays !== 1 ? 's' : ''} away
              </p>
            </div>
          </div>
        </motion.div>
      )}

      <div className="space-y-8">
        {(['CAT1', 'CAT2', 'FAT'] as const).map((examType, gi) => {
          const typeExams = grouped[examType]
          const ts = TYPE_STYLE[examType]
          if (!typeExams.length) return null
          return (
            <motion.div key={examType} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + gi * 0.08, duration: 0.5, ease }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: ts.dot }} />
                <h2 className="text-base font-bold" style={{ color: '#e2e8f0' }}>
                  {examType === 'CAT1' ? 'Continuous Assessment Test 1' : examType === 'CAT2' ? 'Continuous Assessment Test 2' : 'Final Assessment Test'}
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(148,163,184,0.5)' }}>
                  {typeExams.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {typeExams.map((exam, i) => {
                  const examDate = new Date(exam.exam_date)
                  const daysLeft = differenceInDays(examDate, now)
                  return (
                    <motion.div key={exam.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.24 + gi * 0.08 + i * 0.04, duration: 0.4, ease }}
                      className="p-4 rounded-2xl transition-all duration-200 hover:scale-[1.01]"
                      style={{ background: ts.bg, border: `1px solid ${ts.border}` }}>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <p className="text-sm font-semibold leading-tight" style={{ color: '#e2e8f0' }}>{exam.subject.title}</p>
                          <p className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.6)' }}>{exam.subject.code}</p>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full shrink-0" style={ts.badge}>{examType}</span>
                      </div>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex-1 text-center py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
                          <p className="text-lg font-bold leading-none" style={{ color: '#f1f5f9' }}>{format(examDate, 'dd')}</p>
                          <p className="text-[10px] mt-0.5" style={{ color: 'rgba(148,163,184,0.5)' }}>{format(examDate, 'MMM yyyy')}</p>
                        </div>
                        <div className="flex-1 text-center py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
                          <Calendar className="w-3.5 h-3.5 mx-auto mb-0.5" style={{ color: 'rgba(148,163,184,0.5)' }} />
                          <p className="text-[10px]" style={{ color: 'rgba(148,163,184,0.5)' }}>{format(examDate, 'EEEE')}</p>
                        </div>
                      </div>
                      <div className="flex justify-end"><UrgencyBadge daysLeft={daysLeft} /></div>
                    </motion.div>
                  )
                })}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
