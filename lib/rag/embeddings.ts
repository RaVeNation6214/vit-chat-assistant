/**
 * VITBot RAG Pipeline — Embedding Generation
 *
 * Generates dense vector embeddings for text using a locally-executed ONNX model
 * (Xenova/all-MiniLM-L6-v2) via the @xenova/transformers pipeline.
 *
 * Key design decisions:
 *  - Model runs entirely locally (no external API call for embeddings) to avoid
 *    per-token costs and latency on the hot request path.
 *  - The ONNX runtime uses int8-quantised weights (~22 MB vs ~90 MB full precision)
 *    for fast CPU inference with minimal accuracy trade-off on semantic similarity tasks.
 *  - Embedding generation is used ONLY during:
 *      a) Knowledge-base seeding (offline, run via seed-knowledge.ts)
 *      b) Query embedding at inference time (single text, < 5 ms on modern hardware)
 *
 * @module embeddings
 */

import { RAG_CONFIG } from './config'

// ── Types ──────────────────────────────────────────────────────────────────────

type TransformerPipeline = {
  (
    texts: string | string[],
    options?: { pooling?: 'mean' | 'cls'; normalize?: boolean }
  ): Promise<{ data: Float32Array }[]>
}

// ── Pipeline Singleton ────────────────────────────────────────────────────────

let _pipeline: TransformerPipeline | null = null

/**
 * Lazily initialise the @xenova/transformers feature-extraction pipeline.
 * The model is downloaded once and cached in `node_modules/.cache/huggingface`.
 * Subsequent cold starts load from disk (~200 ms).
 */
async function getEmbeddingPipeline(): Promise<TransformerPipeline> {
  if (_pipeline) return _pipeline

  // Dynamic import prevents bundling in browser/edge environments where WASM
  // execution is not supported. This module is intended for Node.js only.
  const { pipeline, env } = await import('@xenova/transformers')

  // Disable the default download progress bar in production logs
  env.allowLocalModels = true
  env.useBrowserCache = false

  const pipe = await pipeline('feature-extraction', RAG_CONFIG.embedding.model, {
    quantized: true,
    progress_callback: null,
  })

  _pipeline = pipe as unknown as TransformerPipeline

  console.log(
    `[RAG/Embeddings] Pipeline ready: ${RAG_CONFIG.embedding.model} ` +
    `(${RAG_CONFIG.embedding.dimensions}d, quantized)`
  )

  return _pipeline
}

// ── Public API ─────────────────────────────────────────────────────────────────

/**
 * Compute a mean-pooled, L2-normalised sentence embedding for a single string.
 *
 * @param text - Input text (ideally < 256 tokens for best quality)
 * @returns Float32 array of length `RAG_CONFIG.embedding.dimensions` (384)
 */
export async function embedText(text: string): Promise<number[]> {
  const pipe = await getEmbeddingPipeline()

  const output = await pipe(text, { pooling: 'mean', normalize: true })
  return Array.from(output[0].data)
}

/**
 * Batch-embed an array of strings, respecting the configured batch size to
 * prevent OOM during large seeding runs.
 *
 * Writes progress to stdout as a single overwriting line.
 *
 * @param texts - Array of input strings
 * @returns 2D array of float32 embeddings, one row per input text
 */
export async function embedBatch(texts: string[]): Promise<number[][]> {
  const results: number[][] = []
  const batchSize = RAG_CONFIG.embedding.batchSize

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize)
    const embeddings = await Promise.all(batch.map(embedText))
    results.push(...embeddings)

    const done = Math.min(i + batchSize, texts.length)
    const pct = Math.round((done / texts.length) * 100)
    process.stdout.write(`\r[RAG/Embeddings] Progress: ${done}/${texts.length} (${pct}%)`)
  }

  process.stdout.write('\n')
  return results
}

/**
 * Compute cosine similarity between two embedding vectors.
 *
 * Used for post-retrieval reranking when the vector store returns approximate
 * neighbours that need exact similarity scoring.
 *
 * @returns Similarity score in range [−1, 1]; higher = more similar
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`[RAG/Embeddings] Vector dimension mismatch: ${a.length} vs ${b.length}`)
  }

  let dot = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom === 0 ? 0 : dot / denom
}

/**
 * L2-normalise a vector in place (mutates the input array).
 * Normalised vectors make dot-product equivalent to cosine similarity.
 */
export function normalise(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0))
  if (norm === 0) return vec
  for (let i = 0; i < vec.length; i++) vec[i] /= norm
  return vec
}
