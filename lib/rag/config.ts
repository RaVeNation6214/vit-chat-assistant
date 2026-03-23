/**
 * VITBot RAG Pipeline — Configuration
 *
 * Central configuration for the Retrieval-Augmented Generation pipeline.
 * Controls chunk sizes, embedding dimensions, retrieval thresholds, and
 * Supabase vector store connection settings.
 *
 * All tuneable parameters live here so changes propagate across the pipeline
 * without hunting through individual module files.
 */

export const RAG_CONFIG = {
  // ── Document Chunking ──────────────────────────────────────────────────────
  chunk: {
    /** Target number of tokens per chunk (approximated from word count). */
    size: 512,
    /** Token overlap between consecutive chunks for contextual continuity. */
    overlap: 64,
    /** Discard chunks shorter than this — avoids embedding near-empty noise. */
    minLength: 100,
  },

  // ── Embedding Model ────────────────────────────────────────────────────────
  embedding: {
    /**
     * Sentence-transformers model served via @xenova/transformers (ONNX runtime).
     * all-MiniLM-L6-v2 is a 22 MB quantised model with strong semantic performance
     * across short-to-medium passages (< 256 tokens optimal).
     */
    model: 'Xenova/all-MiniLM-L6-v2',
    /** Output vector dimensions — must match the pgvector column definition. */
    dimensions: 384,
    /** Number of texts to embed in a single ONNX inference call. */
    batchSize: 32,
  },

  // ── Supabase Vector Store ──────────────────────────────────────────────────
  vectorStore: {
    /** Supabase table that stores document chunks + embeddings. */
    table: 'rag_documents',
    /** pgvector SQL function used for ANN similarity search (via RPC). */
    matchFunction: 'match_documents',
    /**
     * Minimum cosine similarity score for a passage to be considered relevant.
     * Range: 0–1. Raise this to reduce noise; lower it to increase recall.
     */
    matchThreshold: 0.72,
    /** Number of candidate passages fetched from the vector store before reranking. */
    matchCount: 6,
  },

  // ── RAG Generation ─────────────────────────────────────────────────────────
  rag: {
    /** Approximate max tokens to inject into the system prompt as retrieved context. */
    contextWindowTokens: 3000,
    /** After retrieval + reranking, keep only the top-K passages for the prompt. */
    rerankTopK: 3,
    /** Include source metadata (title, category, similarity) in the context block. */
    includeMetadata: true,
  },
} as const

export type RAGConfig = typeof RAG_CONFIG
