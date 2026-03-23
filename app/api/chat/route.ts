import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { isAfter, format } from 'date-fns'

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || ''
)

function classifyIntent(message: string): 'personal_data' | 'circulars' | 'general' {
  const lower = message.toLowerCase()
  const personalKeywords = [
    'cgpa', 'gpa', 'grade', 'credit', 'timetable', 'schedule', 'class', 'subject',
    'enroll', 'exam', 'cat', 'fat', 'test', 'my', 'score', 'marks', 'attendance',
    'today', 'tomorrow', 'next class', 'when is', 'how many credits', 'what subjects',
  ]
  const circularKeywords = [
    'circular', 'notice', 'announcement', 'hostel', 'fee', 'payment', 'rule',
    'regulation', 'policy', 'deadline', 'event', 'holiday', 'campus', 'library',
    'examination hall', 'malpractice', 'ragging', 'visitor',
  ]
  if (personalKeywords.some((k) => lower.includes(k))) return 'personal_data'
  if (circularKeywords.some((k) => lower.includes(k))) return 'circulars'
  return 'general'
}

async function buildStudentContext(studentId: string): Promise<string> {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      enrollments: { include: { subject: true } },
      timetable: { include: { subject: true }, orderBy: [{ day: 'asc' }, { start_time: 'asc' }] },
      exams: { include: { subject: true }, orderBy: { exam_date: 'asc' } },
    },
  })
  if (!student) return ''

  const now = new Date()
  const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()]
  const upcomingExams = student.exams.filter((e) => isAfter(new Date(e.exam_date), now))
  const todayClasses = student.timetable.filter((t) => t.day === todayName)

  return `
STUDENT INFORMATION:
- Name: ${student.name}
- Registration Number: ${student.reg_no}
- CGPA: ${student.cgpa} / 10.0
- Credits Earned: ${student.earned_credits} / ${student.total_credits_req} (${Math.round((student.earned_credits / student.total_credits_req) * 100)}% complete)

ENROLLED SUBJECTS (${student.enrollments.length} subjects):
${student.enrollments.map((e) => `- ${e.subject.code}: ${e.subject.title} (${e.subject.credits} credits)`).join('\n')}

TODAY'S SCHEDULE (${todayName}, ${format(now, 'MMMM d, yyyy')}):
${todayClasses.length > 0
    ? todayClasses.map((t) => `- ${t.start_time}-${t.end_time}: ${t.subject.title} (${t.subject.code}) at ${t.venue}`).join('\n')
    : '- No classes today'}

FULL WEEKLY TIMETABLE:
${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => {
    const dayClasses = student.timetable.filter((t) => t.day === day)
    if (dayClasses.length === 0) return `${day}: No classes`
    return `${day}:\n${dayClasses.map((t) => `  - ${t.start_time}-${t.end_time}: ${t.subject.title} at ${t.venue}`).join('\n')}`
  }).join('\n')}

UPCOMING EXAMS (${upcomingExams.length} exams):
${upcomingExams.slice(0, 10).map((e) => {
    const daysLeft = Math.ceil((new Date(e.exam_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    return `- ${e.exam_type}: ${e.subject.title} (${e.subject.code}) on ${format(new Date(e.exam_date), 'EEEE, MMMM d, yyyy')} (${daysLeft} days away)`
  }).join('\n')}
`
}

async function buildCircularContext(): Promise<string> {
  const circulars = await prisma.circular.findMany({ orderBy: { date_posted: 'desc' }, take: 3 })
  if (circulars.length === 0) return ''
  return `
RELEVANT UNIVERSITY CIRCULARS:
${circulars.map((c, i) => `
[Circular ${i + 1}] ${c.title} (Posted: ${format(new Date(c.date_posted), 'MMMM d, yyyy')})
${c.content.slice(0, 800)}${c.content.length > 800 ? '...' : ''}
`).join('\n---\n')}
`
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies()
    const token = cookieStore.get('vitc-token')?.value

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const body = await request.json()
    const { messages } = body

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages are required' }, { status: 400 })
    }

    const lastUserMessage = messages.filter((m: { role: string }) => m.role === 'user').pop()
    const userQuery = lastUserMessage?.content || ''

    // Build context from DB (non-fatal if DB not ready)
    const intent = classifyIntent(userQuery)
    let contextString = ''
    try {
      if (intent === 'personal_data') {
        contextString = await buildStudentContext(payload.studentId)
      } else if (intent === 'circulars') {
        const [studentCtx, circularCtx] = await Promise.all([
          buildStudentContext(payload.studentId),
          buildCircularContext(),
        ])
        contextString = studentCtx + '\n' + circularCtx
      } else {
        const student = await prisma.student.findUnique({
          where: { id: payload.studentId },
          select: { name: true, reg_no: true, cgpa: true },
        })
        contextString = student
          ? `Student: ${student.name} (${student.reg_no}), CGPA: ${student.cgpa}/10.0`
          : ''
      }
    } catch (dbErr) {
      console.error('DB context error (non-fatal):', dbErr)
    }

    const systemPrompt = `You are VITBot, an AI assistant for VIT Chennai (Vellore Institute of Technology, Chennai Campus) students.

Your role:
- Help students with academic information, schedules, exams, and university policies
- Be helpful, direct, concise, and friendly
- Use the provided student data to give personalized, accurate answers
- Format responses clearly using markdown (bold, bullet points, etc.)
- When discussing dates or times, be specific and clear
- If asked about something not in the context, say you don't have that information and suggest checking VTOP or contacting the relevant office

${contextString ? `CURRENT STUDENT CONTEXT:\n${contextString}` : ''}

Today's date: ${format(new Date(), 'EEEE, MMMM d, yyyy')}

Always be encouraging and supportive. VIT Chennai values academic excellence!`

    // Build Gemini chat history (must start with user message)
    const history: { role: string; parts: { text: string }[] }[] = []
    const userMessages = messages.filter(
      (m: { role: string }) => m.role === 'user' || m.role === 'assistant'
    )
    // Skip messages until first user message, and exclude the last user message (sent separately)
    let foundFirst = false
    for (let i = 0; i < userMessages.length - 1; i++) {
      const m = userMessages[i]
      if (!foundFirst && m.role !== 'user') continue
      foundFirst = true
      history.push({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-3-flash-preview',
      systemInstruction: systemPrompt,
    })

    const chat = model.startChat({ history })
    const result = await chat.sendMessage(userQuery)
    const text = result.response.text()

    return NextResponse.json({ response: text })
  } catch (error) {
    console.error('Chat error:', error)
    return NextResponse.json(
      { error: 'Failed to process chat request', detail: String(error) },
      { status: 500 }
    )
  }
}
