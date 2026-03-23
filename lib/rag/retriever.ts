/**
 * VITBot RAG Pipeline — Retriever
 *
 * High-level retrieval interface consumed by the RAG chain at inference time.
 * Accepts a natural-language query, embeds it, performs ANN search against the
 * Supabase pgvector store, applies optional category filtering, reranks by
 * exact cosine similarity, and returns structured passage objects ready for
 * prompt injection.
 *
 * This is the ONLY RAG module that runs on the hot request path — all other
 * modules (chunker, embeddings seeder, vector-store writer) are offline-only.
 *
 * @module retriever
 */

import { embedText, cosineSimilarity } from './embeddings'
import { similaritySearch, type SearchResult } from './vector-store'
import { RAG_CONFIG } from './config'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface RetrievedPassage {
  content: string
  source: string
  category: string
  title?: string
  /** Exact cosine similarity score after reranking (0–1). */
  similarity: number
}

export interface RetrievedContext {
  passages: RetrievedPassage[]
  /** Rough estimate of tokens consumed by the context block in the prompt. */
  totalTokenEstimate: number
  /** Latency breakdown (ms) for observability. */
  latency: {
    embedMs: number
    searchMs: number
    rerankMs: number
  }
}

// ── Core Retrieval ─────────────────────────────────────────────────────────────

/**
 * Query the vector store and return the most relevant document passages for a
 * given natural-language question.
 *
 * Flow:
 *   1. Embed the query using the same model as the stored documents
 *   2. ANN search → over-fetch candidates (topK × 2) to give the reranker options
 *   3. Optional category filter (post-retrieval)
 *   4. Exact cosine similarity reranking → take final top-K
 *
 * @param query           - User's natural-language question
 * @param categoryFilter  - Restrict results to one document category (optional)
 * @param topK            - Override default match count from config (optional)
 */
export async function retrieve(
  query: string,
  categoryFilter?: SearchResult['metadata']['category'],
  topK?: number
): Promise<RetrievedContext> {
  const finalTopK = topK ?? RAG_CONFIG.vectorStore.matchCount

  // ── Step 1: Query Embedding ────────────────────────────────────────────────
  const embedStart = Date.now()
  const queryEmbedding = await embedText(query)
  const embedMs = Date.now() - embedStart

  // ── Step 2: ANN Search (over-fetch for reranking) ──────────────────────────
  const searchStart = Date.now()
  let candidates = await similaritySearch(queryEmbedding, {
    topK: finalTopK * 2,
    threshold: RAG_CONFIG.vectorStore.matchThreshold,
  })
  const searchMs = Date.now() - searchStart

  // ── Step 3: Category Filter ────────────────────────────────────────────────
  if (categoryFilter) {
    candidates = candidates.filter((r) => r.metadata?.category === categoryFilter)
  }

  // ── Step 4: Exact Reranking ────────────────────────────────────────────────
  const rerankStart = Date.now()
  const reranked = candidates
    .map((r) => ({
      ...r,
      exactSimilarity: r.embedding
        ? cosineSimilarity(queryEmbedding, r.embedding as unknown as number[])
        : r.similarity,
    }))
    .sort((a, b) => b.exactSimilarity - a.exactSimilarity)
    .slice(0, RAG_CONFIG.rag.rerankTopK)
  const rerankMs = Date.now() - rerankStart

  // ── Assemble Result ────────────────────────────────────────────────────────
  const passages: RetrievedPassage[] = reranked.map((r) => ({
    content: r.content,
    source: r.source ?? r.metadata?.source ?? 'unknown',
    category: r.metadata?.category ?? 'unknown',
    title: r.metadata?.title,
    similarity: Math.round(r.exactSimilarity * 1000) / 1000,
  }))

  const totalTokenEstimate = passages.reduce(
    (sum, p) => sum + Math.ceil(p.content.split(/\s+/).length / 0.75),
    0
  )

  return {
    passages,
    totalTokenEstimate,
    latency: { embedMs, searchMs, rerankMs },
  }
}

// ── Prompt Formatting ──────────────────────────────────────────────────────────

/**
 * Format retrieved passages into a plain-text context block for LLM prompt injection.
 * Returns an empty string if no passages were retrieved.
 */
export function formatContextBlock(ctx: RetrievedContext): string {
  if (ctx.passages.length === 0) return ''

  const lines = ctx.passages.map((p, i) => {
    const meta = RAG_CONFIG.rag.includeMetadata
      ? ` [${p.category} | similarity: ${p.similarity}]`
      : ''
    const header = `[Source ${i + 1}: ${p.title ?? p.source}${meta}]`
    return `${header}\n${p.content}`
  })

  return (
    `RETRIEVED KNOWLEDGE BASE CONTEXT (${ctx.passages.length} passages, ` +
    `~${ctx.totalTokenEstimate} tokens):\n` +
    `${'─'.repeat(60)}\n` +
    `${lines.join('\n\n')}\n` +
    `${'─'.repeat(60)}`
  )
}
