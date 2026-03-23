/**
 * VITBot RAG Pipeline — Document Chunker
 *
 * Splits raw document text into overlapping chunks suitable for embedding and
 * vector-store retrieval. Respects paragraph and sentence boundaries where
 * possible to preserve semantic coherence across chunk boundaries.
 *
 * Chunking strategy:
 *  1. Split on double-newline paragraph boundaries first.
 *  2. Merge adjacent paragraphs greedily until the token budget is reached.
 *  3. When a single paragraph exceeds the budget, fall back to sentence-level
 *     splitting on ". ", "? ", "! " boundaries.
 *  4. Maintain a sliding overlap of `config.chunk.overlap` tokens between
 *     consecutive chunks for contextual continuity at retrieval time.
 *
 * @module chunker
 */

import { RAG_CONFIG } from './config'
import type { DocumentChunk } from './vector-store'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface RawDocument {
  /** Identifier for the source document (e.g. circular number, policy URL). */
  source: string
  /** Human-readable title used in retrieved context display. */
  title?: string
  /** ISO date string of when the document was issued or last updated. */
  date?: string
  /** Semantic category — drives category-filtered retrieval in the retriever. */
  category: DocumentChunk['metadata']['category']
  /** Full plain-text content of the document. */
  content: string
}

// ── Token Estimation ──────────────────────────────────────────────────────────

/**
 * Approximate token count from word count.
 * Rule of thumb for MiniLM-L6-v2: 1 token ≈ 0.75 words (English text).
 * This is deliberately conservative to avoid overflowing the 256-token ideal window.
 */
function estimateTokens(text: string): number {
  return Math.ceil(text.trim().split(/\s+/).filter(Boolean).length / 0.75)
}

// ── Text Splitting ─────────────────────────────────────────────────────────────

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, ' ').trim())
    .filter((p) => p.length > 0)
}

/**
 * Further split a single oversized paragraph on sentence boundaries.
 * Used as a fallback when a paragraph alone exceeds `config.chunk.size`.
 */
function splitSentences(paragraph: string, maxTokens: number): string[] {
  const sentences = paragraph.split(/(?<=[.?!])\s+/)
  const chunks: string[] = []
  let current = ''

  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence
    if (estimateTokens(candidate) <= maxTokens) {
      current = candidate
    } else {
      if (current) chunks.push(current)
      current = sentence
    }
  }

  if (current) chunks.push(current)
  return chunks
}

// ── Core Chunker ───────────────────────────────────────────────────────────────

/**
 * Convert a single RawDocument into an array of DocumentChunks with metadata.
 *
 * Embedding vectors are left empty (`[]`) at this stage — the embedding module
 * fills them in the next pipeline step.
 */
export function chunkDocument(doc: RawDocument): DocumentChunk[] {
  const { size: maxTokens, overlap: overlapTokens, minLength } = RAG_CONFIG.chunk

  const paragraphs = splitParagraphs(doc.content)
  const rawChunks: string[] = []
  let current = ''

  for (const para of paragraphs) {
    // If this paragraph alone overflows the token budget, sentence-split it
    if (estimateTokens(para) > maxTokens) {
      if (current && estimateTokens(current) >= minLength) {
        rawChunks.push(current)
        current = ''
      }
      const sentenceChunks = splitSentences(para, maxTokens)
      rawChunks.push(...sentenceChunks.filter((c) => estimateTokens(c) >= minLength))
      continue
    }

    const combined = current ? `${current}\n\n${para}` : para

    if (estimateTokens(combined) <= maxTokens) {
      current = combined
    } else {
      if (current && estimateTokens(current) >= minLength) {
        rawChunks.push(current)
      }
      // Carry forward the last `overlapTokens` worth of words for context continuity
      const prevWords = current.split(/\s+/)
      const overlapWordCount = Math.round(overlapTokens * 0.75)
      const overlapText = prevWords.slice(-overlapWordCount).join(' ')
      current = overlapText ? `${overlapText} ${para}` : para
    }
  }

  if (current && estimateTokens(current) >= minLength) {
    rawChunks.push(current)
  }

  // Convert raw text chunks to typed DocumentChunk objects
  return rawChunks.map((content, index): DocumentChunk => ({
    content,
    embedding: [],  // populated by embedBatch() in seed-knowledge.ts
    metadata: {
      source: doc.source,
      category: doc.category,
      title: doc.title,
      date: doc.date,
      chunkIndex: index,
      totalChunks: rawChunks.length,
    },
  }))
}

/**
 * Process an array of raw documents into a flat list of chunks in one call.
 * Logs a summary of chunk distribution after processing.
 */
export function chunkDocuments(docs: RawDocument[]): DocumentChunk[] {
  const allChunks: DocumentChunk[] = []

  for (const doc of docs) {
    const chunks = chunkDocument(doc)
    allChunks.push(...chunks)
  }

  const avgChunks = (allChunks.length / docs.length).toFixed(1)
  console.log(
    `[RAG/Chunker] ${docs.length} docs → ${allChunks.length} chunks (avg ${avgChunks}/doc)`
  )

  return allChunks
}
