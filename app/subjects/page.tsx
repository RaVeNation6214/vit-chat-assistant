'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Hash, Star } from 'lucide-react'

interface Subject { code: string; title: string; credits: number }
interface Enrollment { subject: Subject }
interface Student { enrollments: Enrollment[] }

const ACCENTS = [
  { bg: '#5b8def', glow: 'rgba(91,141,239,0.15)', border: 'rgba(91,141,239,0.2)', card: 'rgba(91,141,239,0.06)' },
  { bg: '#a78bfa', glow: 'rgba(167,139,250,0.15)', border: 'rgba(167,139,250,0.2)', card: 'rgba(167,139,250,0.06)' },
  { bg: '#2dd4bf', glow: 'rgba(45,212,191,0.15)', border: 'rgba(45,212,191,0.2)', card: 'rgba(45,212,191,0.06)' },
  { bg: '#fb923c', glow: 'rgba(251,146,60,0.15)', border: 'rgba(251,146,60,0.2)', card: 'rgba(251,146,60,0.06)' },
  { bg: '#f472b6', glow: 'rgba(244,114,182,0.15)', border: 'rgba(244,114,182,0.2)', card: 'rgba(244,114,182,0.06)' },
  { bg: '#4ade80', glow: 'rgba(74,222,128,0.15)', border: 'rgba(74,222,128,0.2)', card: 'rgba(74,222,128,0.06)' },
]

const SUMMARY_CARD = { background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '1rem' }

export default function SubjectsPage() {
  const [student, setStudent] = useState<Student | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/student').then(r => r.json())
      .then(d => { if (d.student) setStudent(d.student) })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex items-center justify-center h-full min-h-[400px]"><div className="spinner" /></div>
  if (!student) return null

  const { enrollments } = student
  const totalCredits = enrollments.reduce((s, e) => s + e.subject.credits, 0)
  const ease = [0.16, 1, 0.3, 1] as const

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }} className="mb-8">
        <div className="flex items-center gap-3 mb-1.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(91,141,239,0.12)', border: '1px solid rgba(91,141,239,0.2)' }}>
            <BookOpen className="w-4 h-4" style={{ color: '#5b8def' }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: '#f1f5f9' }}>Enrolled Subjects</h1>
        </div>
        <p className="text-sm ml-11" style={{ color: 'rgba(148,163,184,0.6)' }}>
          {enrollments.length} subjects &bull; {totalCredits} total credits this semester
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.5, ease }}
        className="grid grid-cols-3 gap-3 mb-8">
        {[
          { label: 'Enrolled Subjects', value: enrollments.length },
          { label: 'Total Credits', value: totalCredits },
          { label: 'Avg Credits / Subject', value: (totalCredits / enrollments.length).toFixed(1) },
        ].map(({ label, value }) => (
          <div key={label} className="text-center py-4" style={SUMMARY_CARD}>
            <p className="text-2xl font-bold" style={{ color: '#f1f5f9' }}>{value}</p>
            <p className="text-xs mt-1" style={{ color: 'rgba(148,163,184,0.6)' }}>{label}</p>
          </div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {enrollments.map(({ subject }, i) => {
          const a = ACCENTS[i % ACCENTS.length]
          return (
            <motion.div key={subject.code} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.5, ease }}
              whileHover={{ y: -3, scale: 1.01 }}
              className="relative overflow-hidden rounded-2xl transition-all duration-300"
              style={{ background: a.card, border: `1px solid ${a.border}` }}>
              <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full blur-2xl opacity-40"
                style={{ background: a.glow }} />
              <div className="relative p-5">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-2.5 py-1.5 rounded-lg mb-4"
                  style={{ background: a.bg + '15', color: a.bg, border: `1px solid ${a.border}` }}>
                  <Hash className="w-3 h-3" />
                  {subject.code}
                </div>
                <h3 className="text-sm font-semibold leading-snug mb-5" style={{ color: '#e2e8f0' }}>
                  {subject.title}
                </h3>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5" style={{ color: a.bg }} />
                    <span className="text-sm font-medium" style={{ color: a.bg }}>{subject.credits} Credits</span>
                  </div>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{ background: a.bg + '20', color: a.bg }}>
                    {subject.title.charAt(0)}
                  </div>
                </div>
              </div>
              <div className="h-px w-full" style={{ background: `linear-gradient(90deg, transparent, ${a.bg}60, transparent)` }} />
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
