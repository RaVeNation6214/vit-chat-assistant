/**
 * VITBot RAG Pipeline — RAG Chain
 *
 * Orchestrates the full Retrieve → Augment → Generate (RAG) pipeline:
 *
 *   1. Classify the user query to decide retrieval strategy
 *   2. Retrieve relevant passages from the Supabase vector store
 *   3. Build an augmented system prompt with retrieved context + student data
 *   4. Call Gemini Flash as the generator LLM
 *   5. Return a structured response with latency telemetry
 *
 * This module is the authoritative integration point between the RAG retrieval
 * layer and the Gemini generation backend. The /api/chat route imports
 * `generateRagResponse` from here.
 *
 * @module rag-chain
 */

import { GoogleGenerativeAI } from '@google/generative-ai'
import { retrieve, formatContextBlock } from './retriever'
import type { DocumentChunk } from './vector-store'

// ── Types ──────────────────────────────────────────────────────────────────────

/** Minimal student context surfaced from the session and DB query. */
export interface StudentContext {
  name: string
  reg_no: string
  cgpa: number
  earnedCredits: number
  totalCreditsReq: number
  todaySchedule: string      // pre-formatted multi-line string
  upcomingExams: string      // pre-formatted multi-line string
  enrolledSubjects: string   // pre-formatted multi-line string
}

export interface RagResponse {
  answer: string
  retrievedPassages: number
  latency: {
    retrievalMs: number
    generationMs: number
    totalMs: number
  }
}

type GeminiHistory = { role: 'user' | 'model'; parts: { text: string }[] }[]

// ── Intent Classification ──────────────────────────────────────────────────────

type RetrievalIntent = 'knowledge_base' | 'personal_data' | 'hybrid' | 'general'

function classifyRetrievalIntent(query: string): RetrievalIntent {
  const lower = query.toLowerCase()

  const kbKeywords = [
    'circular', 'policy', 'regulation', 'rule', 'fee', 'hostel', 'holiday',
    'announcement', 'notice', 'library', 'malpractice', 'attendance percentage',
    'grading', 'grade system', 'credits required', 'minor degree', 'honours',
    'academic calendar', 'fat date', 'cat date', 'exam schedule',
  ]

  const personalKeywords = [
    'my cgpa', 'my schedule', 'my timetable', 'my exam', 'my subject',
    'my credits', 'today class', 'next class', 'when is my',
  ]

  const hasKB = kbKeywords.some((k) => lower.includes(k))
  const hasPersonal = personalKeywords.some((k) => lower.includes(k))

  if (hasKB && hasPersonal) return 'hybrid'
  if (hasKB) return 'knowledge_base'
  if (hasPersonal) return 'personal_data'
  return 'general'
}

// ── RAG Chain ─────────────────────────────────────────────────────────────────

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? '')

/**
 * Execute the full RAG chain for a single user turn.
 *
 * @param userQuery          - The latest message from the user
 * @param studentCtx         - Resolved student data from the session
 * @param conversationHistory - Prior turns (Gemini history format)
 */
export async function generateRagResponse(
  userQuery: string,
  studentCtx: StudentContext,
  conversationHistory: GeminiHistory
): Promise<RagResponse> {
  const totalStart = Date.now()

  // ── Step 1: Conditional Retrieval ──────────────────────────────────────────
  const intent = classifyRetrievalIntent(userQuery)
  let contextBlock = ''
  let retrievedPassages = 0
  const retrievalStart = Date.now()

  if (intent === 'knowledge_base' || intent === 'hybrid') {
    const categoryHint = inferCategoryHint(userQuery)
    const ctx = await retrieve(userQuery, categoryHint, 4)
    contextBlock = formatContextBlock(ctx)
    retrievedPassages = ctx.passages.length

    console.log(
      `[RAG/Chain] Retrieved ${retrievedPassages} passages in ${ctx.latency.searchMs}ms ` +
      `(embed: ${ctx.latency.embedMs}ms, rerank: ${ctx.latency.rerankMs}ms)`
    )
  }

  const retrievalMs = Date.now() - retrievalStart

  // ── Step 2: Prompt Augmentation ────────────────────────────────────────────
  const systemPrompt = buildAugmentedPrompt(studentCtx, contextBlock)

  // ── Step 3: Gemini Generation ──────────────────────────────────────────────
  const generationStart = Date.now()

  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    systemInstruction: systemPrompt,
    generationConfig: {
      temperature: 0.35,      // low temperature for factual academic assistant
      topP: 0.9,
      maxOutputTokens: 1024,
    },
  })

  const chat = model.startChat({ history: conversationHistory })
  const result = await chat.sendMessage(userQuery)
  const answer = result.response.text()

  const generationMs = Date.now() - generationStart

  return {
    answer,
    retrievedPassages,
    latency: {
      retrievalMs,
      generationMs,
      totalMs: Date.now() - totalStart,
    },
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Map common query topics to a knowledge-base category for targeted retrieval.
 * Returns undefined to search across all categories.
 */
function inferCategoryHint(
  query: string
): DocumentChunk['metadata']['category'] | undefined {
  const lower = query.toLowerCase()
  if (/hostel|mess|room|gate time|visitor/.test(lower)) return 'regulation'
  if (/calendar|holiday|semester date|fat date/.test(lower)) return 'academic_calendar'
  if (/faq|how does|what is cat|what is fat/.test(lower)) return 'faq'
  return undefined
}

function buildAugmentedPrompt(student: StudentContext, ragContext: string): string {
  const creditPct = Math.round((student.earnedCredits / student.totalCreditsReq) * 100)

  return `You are VITBot, an AI assistant for students at VIT Chennai (Vellore Institute of Technology, Chennai Campus).

STUDENT PROFILE:
- Name: ${student.name} | Reg No: ${student.reg_no}
- CGPA: ${student.cgpa}/10.0
- Credits: ${student.earnedCredits}/${student.totalCreditsReq} (${creditPct}% complete)

TODAY'S SCHEDULE:
${student.todaySchedule}

UPCOMING EXAMS:
${student.upcomingExams}

ENROLLED SUBJECTS:
${student.enrolledSubjects}

${ragContext ? ragContext + '\n' : ''}
INSTRUCTIONS:
- Be concise, direct, and friendly.
- When retrieved context is available, ground your answer in it and cite the source.
- If retrieved context conflicts with your training data, prefer the retrieved context.
- Use markdown (bold, bullet points) for structured responses.
- If you don't know something, say so and recommend VTOP or the relevant VIT office.
- Never fabricate exam dates, grades, or policies not present in the context.

Today's date: ${new Date().toDateString()}`
}
