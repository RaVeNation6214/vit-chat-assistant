/**
 * VITBot RAG Pipeline — Vector Store (Supabase pgvector)
 *
 * Manages the connection to Supabase's pgvector extension and provides
 * primitives for upserting document embeddings and performing nearest-neighbour
 * (ANN) similarity searches over the VIT knowledge base.
 *
 * Table schema (run once via Supabase SQL editor — see README.md):
 *
 *   CREATE EXTENSION IF NOT EXISTS vector;
 *
 *   CREATE TABLE rag_documents (
 *     id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *     content     TEXT NOT NULL,
 *     embedding   vector(384),
 *     metadata    JSONB,
 *     source      TEXT,
 *     created_at  TIMESTAMPTZ DEFAULT NOW()
 *   );
 *
 *   CREATE INDEX ON rag_documents
 *     USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { RAG_CONFIG } from './config'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface DocumentChunk {
  id?: string
  content: string
  embedding: number[]
  metadata: {
    source: string
    category: 'circular' | 'syllabus' | 'regulation' | 'faq' | 'academic_calendar'
    title?: string
    date?: string
    chunkIndex: number
    totalChunks: number
  }
}

export interface SearchResult {
  id: string
  content: string
  embedding: number[]
  similarity: number
  metadata: DocumentChunk['metadata']
  source: string
}

// ── Supabase Client (singleton) ───────────────────────────────────────────────

let _client: SupabaseClient | null = null

function getSupabaseClient(): SupabaseClient {
  if (_client) return _client

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY // service role — never exposed client-side

  if (!url || !key) {
    throw new Error(
      '[RAG] Missing required env vars: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY'
    )
  }

  _client = createClient(url, key, {
    auth: { persistSession: false },
  })

  return _client
}

// ── Write Operations ──────────────────────────────────────────────────────────

/**
 * Upsert a batch of document chunks (with pre-computed embeddings) into the
 * vector store. Uses ON CONFLICT (id) DO UPDATE so repeated seeding runs are
 * idempotent — existing chunks are updated in place rather than duplicated.
 */
export async function upsertDocuments(chunks: DocumentChunk[]): Promise<void> {
  const client = getSupabaseClient()

  const rows = chunks.map((chunk) => ({
    id: chunk.id ?? crypto.randomUUID(),
    content: chunk.content,
    // pgvector expects the vector as a JSON array string when inserted via REST
    embedding: JSON.stringify(chunk.embedding),
    metadata: chunk.metadata,
    source: chunk.metadata.source,
  }))

  const { error } = await client
    .from(RAG_CONFIG.vectorStore.table)
    .upsert(rows, { onConflict: 'id' })

  if (error) {
    throw new Error(`[RAG] Vector store upsert failed: ${error.message}`)
  }

  console.log(`[RAG] Upserted ${rows.length} chunks into '${RAG_CONFIG.vectorStore.table}'.`)
}

/**
 * Delete all documents matching a specific source identifier.
 * Useful for re-seeding a single document category without wiping the entire store.
 */
export async function deleteBySource(source: string): Promise<number> {
  const client = getSupabaseClient()

  const { data, error } = await client
    .from(RAG_CONFIG.vectorStore.table)
    .delete()
    .eq('source', source)
    .select('id')

  if (error) throw new Error(`[RAG] Delete by source failed: ${error.message}`)
  return data?.length ?? 0
}

// ── Read / Search Operations ──────────────────────────────────────────────────

/**
 * Perform a cosine-similarity nearest-neighbour search against all stored embeddings.
 * Calls the `match_documents` pgvector RPC function (defined in README.md).
 *
 * Returns documents ordered by descending similarity, filtered by the configured
 * threshold and limited to `matchCount` results.
 */
export async function similaritySearch(
  queryEmbedding: number[],
  options: { topK?: number; threshold?: number } = {}
): Promise<SearchResult[]> {
  const client = getSupabaseClient()

  const topK = options.topK ?? RAG_CONFIG.vectorStore.matchCount
  const threshold = options.threshold ?? RAG_CONFIG.vectorStore.matchThreshold

  const { data, error } = await client.rpc(RAG_CONFIG.vectorStore.matchFunction, {
    query_embedding: queryEmbedding,
    match_threshold: threshold,
    match_count: topK,
  })

  if (error) {
    throw new Error(`[RAG] Similarity search RPC failed: ${error.message}`)
  }

  return (data ?? []) as SearchResult[]
}

/**
 * Count total document chunks in the vector store.
 * Used by the knowledge-base seeder to confirm successful ingestion.
 */
export async function getDocumentCount(): Promise<number> {
  const client = getSupabaseClient()

  const { count, error } = await client
    .from(RAG_CONFIG.vectorStore.table)
    .select('*', { count: 'exact', head: true })

  if (error) throw new Error(`[RAG] Count query failed: ${error.message}`)
  return count ?? 0
}

/**
 * Retrieve document category distribution — useful for debugging knowledge-base coverage.
 */
export async function getCategoryStats(): Promise<Record<string, number>> {
  const client = getSupabaseClient()

  const { data, error } = await client
    .from(RAG_CONFIG.vectorStore.table)
    .select('metadata')

  if (error) throw new Error(`[RAG] Stats query failed: ${error.message}`)

  const stats: Record<string, number> = {}
  for (const row of data ?? []) {
    const category = (row.metadata as DocumentChunk['metadata'])?.category ?? 'unknown'
    stats[category] = (stats[category] ?? 0) + 1
  }

  return stats
}
