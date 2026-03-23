'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, Search, X, Calendar, ChevronDown, ChevronUp } from 'lucide-react'
import { format } from 'date-fns'

interface Circular { id: string; title: string; content: string; date_posted: string }

function CircularCard({ circular, index }: { circular: Circular; index: number }) {
  const [expanded, setExpanded] = useState(false)
  const preview = circular.content.slice(0, 200)
  const needsExpansion = circular.content.length > 200

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-2xl overflow-hidden transition-all duration-200"
      style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)' }}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.1)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.06)' }}>
      <div className="p-5 cursor-pointer" onClick={() => needsExpansion && setExpanded(!expanded)}>
        <div className="flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
            style={{ background: 'rgba(212,168,67,0.1)', border: '1px solid rgba(212,168,67,0.2)' }}>
            <Bell className="w-4 h-4" style={{ color: '#d4a843' }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold leading-snug" style={{ color: '#e2e8f0' }}>{circular.title}</h3>
              {needsExpansion && (
                <button className="shrink-0 p-1 rounded-lg transition-colors" style={{ color: 'rgba(100,116,139,0.7)' }}>
                  {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1.5">
              <Calendar className="w-3 h-3" style={{ color: 'rgba(100,116,139,0.5)' }} />
              <span className="text-xs" style={{ color: 'rgba(100,116,139,0.6)' }}>
                {format(new Date(circular.date_posted), 'MMMM d, yyyy')}
              </span>
            </div>
            <p className="text-sm leading-relaxed mt-3 whitespace-pre-line" style={{ color: 'rgba(148,163,184,0.7)' }}>
              {expanded ? circular.content : preview}
              {!expanded && needsExpansion && (
                <span className="ml-1" style={{ color: '#5b8def' }}>...read more</span>
              )}
            </p>
          </div>
        </div>
      </div>
      {expanded && (
        <div className="px-5 pb-4 flex justify-end" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
          <button onClick={() => setExpanded(false)}
            className="flex items-center gap-1 text-xs mt-3" style={{ color: 'rgba(100,116,139,0.7)' }}>
            <ChevronUp className="w-3 h-3" /> Show less
          </button>
        </div>
      )}
    </motion.div>
  )
}

export default function CircularsPage() {
  const [circulars, setCirculars] = useState<Circular[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedCircular, setSelectedCircular] = useState<Circular | null>(null)

  useEffect(() => {
    fetch('/api/circulars').then(r => r.json())
      .then(d => { if (d.circulars) setCirculars(d.circulars) })
      .finally(() => setLoading(false))
  }, [])

  const filtered = circulars.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.content.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="flex items-center justify-center h-full min-h-[400px]"><div className="spinner" /></div>

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mb-8">
        <div className="flex items-center gap-3 mb-1.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(212,168,67,0.12)', border: '1px solid rgba(212,168,67,0.2)' }}>
            <Bell className="w-4 h-4" style={{ color: '#d4a843' }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: '#f1f5f9' }}>University Circulars</h1>
        </div>
        <p className="text-sm ml-11" style={{ color: 'rgba(148,163,184,0.6)' }}>
          Official announcements and notices from VIT Chennai administration
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="relative mb-6">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'rgba(100,116,139,0.6)' }} />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search circulars..." className="input-field pl-10 pr-10" />
        {search && (
          <button onClick={() => setSearch('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2" style={{ color: 'rgba(100,116,139,0.6)' }}>
            <X className="w-4 h-4" />
          </button>
        )}
      </motion.div>

      {search && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm mb-4"
          style={{ color: 'rgba(148,163,184,0.6)' }}>
          {filtered.length} result{filtered.length !== 1 ? 's' : ''} for &quot;{search}&quot;
        </motion.p>
      )}

      <div className="space-y-3">
        {filtered.length > 0 ? filtered.map((c, i) => (
          <CircularCard key={c.id} circular={c} index={i} />
        )) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <Bell className="w-10 h-10 mx-auto mb-3" style={{ color: 'rgba(71,85,105,0.4)' }} />
            <p className="text-sm" style={{ color: 'rgba(148,163,184,0.6)' }}>No circulars found</p>
            {search && <p className="text-xs mt-1" style={{ color: 'rgba(71,85,105,0.6)' }}>Try a different search term</p>}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {selectedCircular && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
              onClick={() => setSelectedCircular(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 20 }}
              className="fixed inset-x-4 inset-y-8 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-2xl z-50 flex flex-col overflow-hidden rounded-2xl shadow-2xl"
              style={{ background: '#0c1018', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div className="flex items-start justify-between p-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div>
                  <h2 className="font-bold leading-snug" style={{ color: '#f1f5f9' }}>{selectedCircular.title}</h2>
                  <p className="text-xs mt-1" style={{ color: 'rgba(100,116,139,0.6)' }}>
                    {format(new Date(selectedCircular.date_posted), 'MMMM d, yyyy')}
                  </p>
                </div>
                <button onClick={() => setSelectedCircular(null)} className="ml-4 p-1" style={{ color: 'rgba(100,116,139,0.7)' }}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'rgba(148,163,184,0.8)' }}>
                  {selectedCircular.content}
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
