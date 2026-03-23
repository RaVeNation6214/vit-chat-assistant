'use client'

import { motion } from 'framer-motion'
import { GraduationCap, User } from 'lucide-react'
import { format } from 'date-fns'

interface Message { id: string; role: 'user' | 'assistant'; content: string; timestamp: Date }

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n')
  const elements: React.ReactNode[] = []

  lines.forEach((line, lineIdx) => {
    if (line.trim() === '') { elements.push(<br key={`br-${lineIdx}`} />); return }

    const processInline = (str: string): React.ReactNode[] => {
      const parts: React.ReactNode[] = []
      const boldRegex = /\*\*(.*?)\*\*/g
      let lastIdx = 0, match
      while ((match = boldRegex.exec(str)) !== null) {
        if (match.index > lastIdx) parts.push(<span key={`t-${lastIdx}`}>{str.slice(lastIdx, match.index)}</span>)
        parts.push(<strong key={`b-${match.index}`} className="font-semibold" style={{ color: '#f1f5f9' }}>{match[1]}</strong>)
        lastIdx = match.index + match[0].length
      }
      if (lastIdx < str.length) parts.push(<span key={`t-end`}>{str.slice(lastIdx)}</span>)
      return parts.length > 0 ? parts : [<span key="fb">{str}</span>]
    }

    if (line.startsWith('- ') || line.startsWith('\u2022 ')) {
      elements.push(<div key={lineIdx} className="flex items-start gap-2 my-0.5">
        <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'rgba(91,141,239,0.7)' }} />
        <span>{processInline(line.slice(2))}</span>
      </div>); return
    }

    const numMatch = line.match(/^(\d+)\.\s(.+)/)
    if (numMatch) {
      elements.push(<div key={lineIdx} className="flex items-start gap-2 my-0.5">
        <span className="text-xs mt-0.5 font-mono shrink-0 w-4" style={{ color: 'rgba(91,141,239,0.7)' }}>{numMatch[1]}.</span>
        <span>{processInline(numMatch[2])}</span>
      </div>); return
    }

    if (line.startsWith('### ')) { elements.push(<p key={lineIdx} className="font-semibold text-sm mt-2 mb-1" style={{ color: '#e2e8f0' }}>{processInline(line.slice(4))}</p>); return }
    if (line.startsWith('## ')) { elements.push(<p key={lineIdx} className="font-bold text-base mt-3 mb-1" style={{ color: '#f1f5f9' }}>{processInline(line.slice(3))}</p>); return }

    elements.push(<p key={lineIdx} className="leading-relaxed">{processInline(line)}</p>)
  })

  return <>{elements}</>
}

export default function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
      className={`flex items-end gap-3 mb-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
        style={isUser
          ? { background: 'linear-gradient(135deg, #3b6ef5 0%, #1c42c4 100%)' }
          : { background: 'linear-gradient(135deg, #1e3a5f 0%, #0f172a 100%)', border: '1px solid rgba(91,141,239,0.2)' }
        }>
        {isUser ? <User className="w-3.5 h-3.5" style={{ color: '#fff' }} /> : <GraduationCap className="w-3.5 h-3.5" style={{ color: '#d4a843' }} />}
      </div>

      <div className={`max-w-[80%] flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
        <div className="px-4 py-3 rounded-2xl text-sm leading-relaxed"
          style={isUser
            ? { background: 'linear-gradient(135deg, #4f82e8 0%, #3b6ef5 100%)', color: '#fff', borderBottomRightRadius: '4px' }
            : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(226,232,240,0.9)', borderBottomLeftRadius: '4px' }
          }>
          {isUser ? <p>{message.content}</p> : <div className="prose-sm">{renderMarkdown(message.content)}</div>}
        </div>
        <span className="text-[10px] px-1" style={{ color: 'rgba(71,85,105,0.6)' }}>
          {format(new Date(message.timestamp), 'HH:mm')}
        </span>
      </div>
    </motion.div>
  )
}
