'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Loader2, GraduationCap, ArrowRight } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [regNo, setRegNo] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reg_no: regNo, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Invalid credentials. Please try again.')
        return
      }

      router.push('/dashboard')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex overflow-hidden" style={{ background: '#07090f' }}>
      
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-[52%] relative flex-col items-center justify-center p-16 overflow-hidden">
        
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(145deg, #0a0f1c 0%, #07090f 45%, #0a0d18 100%)' }}
        />

        {/* Ambient Background Orbs */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(59,110,245,0.12) 0%, transparent 70%)' }}
            animate={{ x: [0, 20, 0], y: [0, -15, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-[-10%] right-[-5%] w-[450px] h-[450px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(212,168,67,0.08) 0%, transparent 70%)' }}
            animate={{ x: [0, -20, 0], y: [0, 15, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        <div className="relative z-10 max-w-lg w-full">
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="flex items-center gap-4 mb-10">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{
                  background: 'linear-gradient(135deg, rgba(91,141,239,0.2) 0%, rgba(30,58,95,0.3) 100%)',
                  border: '1px solid rgba(212,168,67,0.25)',
                }}
              >
                <GraduationCap className="w-7 h-7" style={{ color: '#d4a843' }} />
              </div>
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] uppercase" style={{ color: '#d4a843' }}>
                  Vellore Institute of Technology
                </p>
                <p className="text-xs tracking-wider" style={{ color: 'rgba(148,163,184,0.6)' }}>
                  Chennai Campus
                </p>
              </div>
            </div>

            <h1
              className="text-6xl font-bold tracking-tight leading-none mb-3"
              style={{ color: '#f1f5f9' }}
            >
              Student
            </h1>

            <h1
              className="text-6xl font-bold tracking-tight leading-none mb-6"
              style={{
                background: 'linear-gradient(135deg, #5b8def, #d4a843)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Portal
            </h1>

            <p
              className="text-base leading-relaxed"
              style={{ color: 'rgba(148,163,184,0.8)', maxWidth: '380px' }}
            >
              Your unified academic gateway for timetables, exams, circulars, and academic resources.
            </p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.4 }}
              className="mt-10 text-xs"
              style={{ color: 'rgba(71,85,105,0.8)' }}
            >
              &copy; 2025 Vellore Institute of Technology, Chennai
            </motion.p>
          </motion.div>
        </div>
      </div>

      {/* Divider */}
      <div
        className="hidden lg:block w-px self-stretch"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.06) 20%, rgba(255,255,255,0.06) 80%, transparent 100%)',
        }}
      />

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 relative">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 60% at 60% 40%, rgba(91,141,239,0.04) 0%, transparent 70%)',
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 w-full max-w-[400px]"
        >
          <div className="mb-8">
            <h2
              className="text-2xl font-bold mb-1.5 tracking-tight"
              style={{ color: '#f1f5f9' }}
            >
              Welcome back
            </h2>
            <p className="text-sm" style={{ color: 'rgba(148,163,184,0.7)' }}>
              Sign in with your VIT credentials to continue
            </p>
          </div>

          <div
            className="p-7 rounded-2xl"
            style={{
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.07)',
              backdropFilter: 'blur(20px)',
            }}
          >
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold mb-2 uppercase" style={{ color: 'rgba(148,163,184,0.7)' }}>
                  Registration Number
                </label>
                <input
                  type="text"
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value.toUpperCase())}
                  placeholder="e.g. 22BRS1155"
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2 uppercase" style={{ color: 'rgba(148,163,184,0.7)' }}>
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="input-field pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: 'rgba(100,116,139,0.8)' }}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="px-3.5 py-2.5 rounded-xl text-sm"
                    style={{
                      background: 'rgba(239,68,68,0.08)',
                      border: '1px solid rgba(239,68,68,0.2)',
                      color: '#f87171',
                    }}
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all disabled:opacity-50"
                style={{
                  background: loading
                    ? 'rgba(91,141,239,0.6)'
                    : 'linear-gradient(135deg, #4f82e8 0%, #5b8def 100%)',
                  color: '#fff',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-xs mt-6" style={{ color: 'rgba(71,85,105,0.6)' }}>
            VIT Chennai • Academic Management System • 2025
          </p>
        </motion.div>
      </div>
    </div>
  )
}