'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, GraduationCap, RotateCcw, Zap } from 'lucide-react'
import ChatMessage from '@/components/chat-message'

interface Message { id: string; role: 'user' | 'assistant'; content: string; timestamp: Date }

const QUICK_CHIPS = [
  "What's my CGPA?",
  "Today's timetable",
  "Next exam?",
  "Latest circular",
  "Credits earned",
  "My subjects",
]

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3 mb-4">
      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
        style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%)', border: '1px solid rgba(91,141,239,0.25)' }}>
        <GraduationCap className="w-4 h-4" style={{ color: '#d4a843' }} />
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-bl-sm"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map(i => (
            <motion.div key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: '#5b8def' }}
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.12, ease: 'easeInOut' }} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([{
    id: '0', role: 'assistant', timestamp: new Date(),
    content: "Hello! I'm **VITBot**, your AI assistant for VIT Chennai. I can help you with:\n\n- Your CGPA and academic progress\n- Timetable and class schedules\n- Upcoming exams and deadlines\n- University circulars and announcements\n- General academic queries\n\nWhat would you like to know?",
  }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return
    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: text.trim(), timestamp: new Date() }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages.map(m => ({ role: m.role, content: m.content })) }),
      })
      if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || 'Failed') }
      const data = await res.json()
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: data.response || 'Sorry, no response.', timestamp: new Date() }])
    } catch {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', timestamp: new Date() }])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(input) }

  const handleReset = () => {
    setMessages([{ id: '0', role: 'assistant', timestamp: new Date(), content: "Hello! I'm **VITBot**, your AI assistant for VIT Chennai. How can I help you today?" }])
  }

  return (
    <div className="flex flex-col h-[calc(100vh-57px)] lg:h-screen" style={{ background: '#07090f' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: '#09101a' }}>
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%)', border: '1px solid rgba(91,141,239,0.2)' }}>
              <GraduationCap className="w-4.5 h-4.5" style={{ color: '#d4a843' }} />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400"
              style={{ border: '2px solid #09101a' }} />
          </div>
          <div>
            <h2 className="text-sm font-semibold" style={{ color: '#f1f5f9' }}>VITBot</h2>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <p className="text-xs" style={{ color: 'rgba(100,116,139,0.7)' }}>AI Assistant &bull; Powered by Gemini</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(148,163,184,0.7)' }}>
           
          </div>
          <button onClick={handleReset}
            className="p-2 rounded-xl transition-colors" style={{ color: 'rgba(100,116,139,0.7)' }}
            title="Reset conversation">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-5">
        <div className="max-w-2xl mx-auto">
          <AnimatePresence>
            {messages.map(message => <ChatMessage key={message.id} message={message} />)}
          </AnimatePresence>
          {loading && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Quick Chips */}
      {messages.length <= 1 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="px-4 pb-2">
          <div className="max-w-2xl mx-auto">
            <p className="text-xs mb-2 px-1" style={{ color: 'rgba(100,116,139,0.6)' }}>Quick questions</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_CHIPS.map(chip => (
                <button key={chip} onClick={() => sendMessage(chip)} disabled={loading}
                  className="text-xs px-3.5 py-1.5 rounded-full transition-all duration-150 disabled:opacity-50"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(148,163,184,0.8)' }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(91,141,239,0.1)'
                    ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(91,141,239,0.25)'
                    ;(e.currentTarget as HTMLButtonElement).style.color = '#7ba7f5'
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'
                    ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.08)'
                    ;(e.currentTarget as HTMLButtonElement).style.color = 'rgba(148,163,184,0.8)'
                  }}>
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.05)', background: '#09101a' }}>
        <div className="max-w-2xl mx-auto">
          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              placeholder="Ask VITBot anything about your academics..."
              disabled={loading} className="input-field flex-1 text-sm" />
            <button type="submit" disabled={!input.trim() || loading}
              className="w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-200 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #4f82e8 0%, #5b8def 100%)', color: '#fff', boxShadow: '0 0 16px rgba(91,141,239,0.2)' }}>
              <Send className="w-4 h-4" />
            </button>
          </form>
          <p className="text-xs text-center mt-2" style={{ color: 'rgba(71,85,105,0.6)' }}>
            VITBot can make mistakes. Verify important information with official sources.
          </p>
        </div>
      </div>
    </div>
  )
}
