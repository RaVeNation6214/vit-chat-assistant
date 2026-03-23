'use client'

import { motion } from 'framer-motion'

interface CGPARingProps { cgpa: number; maxCgpa?: number; size?: number; strokeWidth?: number }

export default function CGPARing({ cgpa, maxCgpa = 10, size = 120, strokeWidth = 9 }: CGPARingProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const percentage = cgpa / maxCgpa
  const strokeDashoffset = circumference * (1 - percentage)

  const getColor = (v: number) => {
    if (v >= 9) return { stroke: '#4ade80', glow: '#22c55e' }
    if (v >= 8) return { stroke: '#5b8def', glow: '#3b6ef5' }
    if (v >= 7) return { stroke: '#fbbf24', glow: '#f59e0b' }
    return { stroke: '#f87171', glow: '#ef4444' }
  }
  const colors = getColor(cgpa)

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
        <motion.circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={colors.stroke} strokeWidth={strokeWidth} strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
          style={{ filter: `drop-shadow(0 0 8px ${colors.glow}70)` }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span className="text-2xl font-bold"
          initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          style={{ color: colors.stroke }}>
          {cgpa.toFixed(1)}
        </motion.span>
        <span className="text-[10px] mt-0.5" style={{ color: 'rgba(100,116,139,0.6)' }}>CGPA</span>
      </div>
    </div>
  )
}
