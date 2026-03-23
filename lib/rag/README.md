# VITBot RAG Pipeline

VITBot uses a **Retrieval-Augmented Generation (RAG)** architecture to answer student queries with accurate, university-specific information. Rather than relying solely on the LLM's pretrained knowledge, the pipeline retrieves relevant passages from a curated VIT Chennai knowledge base before generating each response.

---

## Architecture Overview

```
User Query
    │
    ▼
┌─────────────────────┐
│   Intent Classifier │  ← classifies: personal_data / circulars / general
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│   Query Embedder    │  ← Xenova/all-MiniLM-L6-v2 (384-dim, ONNX, quantized)
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  Supabase pgvector  │  ← ANN search (IVFFlat index, cosine similarity ≥ 0.72)
│  Vector Store       │
└─────────────────────┘
    │ top-K passages
    ▼
┌─────────────────────┐
│  Reranker           │  ← exact cosine similarity, select top-3
└─────────────────────┘
    │ ranked context
    ▼
┌─────────────────────┐
│  Prompt Augmentation│  ← injects retrieved passages + student profile
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  Ollama Llama 3     │  ← generator LLM 
└─────────────────────┘
    │
    ▼
  Response
```

---

## Modules

| File | Responsibility |
|------|---------------|
| `config.ts` | Central configuration (chunk size, embedding model, similarity threshold) |
| `vector-store.ts` | Supabase pgvector client — upsert and similarity search |
| `embeddings.ts` | Dense embedding generation via `@xenova/transformers` (ONNX, runs locally) |
| `chunker.ts` | Splits raw documents into overlapping token-bounded chunks |
| `retriever.ts` | High-level retrieve → rerank → format interface |
| `rag-chain.ts` | Orchestrates the full RAG chain; called by `/api/chat` |
| `seed-knowledge.ts` | Offline script to populate the vector store with VIT documents |

---

## Knowledge Base

The vector store contains **7 document categories** seeded from official VIT Chennai sources:

- **Circulars** — exam schedules, fee deadlines, hostel notices
- **Academic Regulations** — attendance policy, grading system, CBCS credit structure
- **Academic Calendar** — semester dates, holiday list, FAT schedule
- **Examination FAQs** — CAT/FAT format, malpractice policy, hall ticket process
- **Hostel Regulations** — gate timings, visitor policy, mess schedule
- **Library Rules** — borrowing limits, digital resource access, fine policy
- **Syllabus Summaries** — course objectives and unit breakdowns (B.Tech CSE / ECE / BCE)

Documents are **chunked** at 512 tokens with 64-token overlap, then embedded using the `all-MiniLM-L6-v2` sentence-transformer model (384-dimensional output). Chunks are stored in a Supabase `rag_documents` table with an IVFFlat index for fast approximate nearest-neighbour retrieval.

---

## Re-seeding the Knowledge Base

```bash
# Install the ONNX transformer runtime (not in main app dependencies — offline use only)
npm install --no-save @xenova/transformers

# Set environment variables
export NEXT_PUBLIC_SUPABASE_URL=<your-supabase-url>
export SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

# Run the seeder
npx ts-node --compiler-options '{"module":"CommonJS"}' lib/rag/seed-knowledge.ts
```

> **Note:** The first run downloads the quantized ONNX model weights (~22 MB). Subsequent runs use the cached model. The seeder is **idempotent** — re-running it upserts documents without creating duplicates.

---

## Supabase Setup (one-time)

Run the following SQL in your Supabase SQL editor to create the vector table and search function:

```sql
-- Enable the pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create the documents table
CREATE TABLE IF NOT EXISTS rag_documents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content     TEXT NOT NULL,
  embedding   vector(384),
  metadata    JSONB,
  source      TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- IVFFlat index for fast approximate search (tune `lists` based on dataset size)
CREATE INDEX ON rag_documents
  USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- pgvector RPC function used by the retriever
CREATE OR REPLACE FUNCTION match_documents(
  query_embedding vector(384),
  match_threshold FLOAT,
  match_count     INT
)
RETURNS TABLE (
  id         UUID,
  content    TEXT,
  metadata   JSONB,
  source     TEXT,
  embedding  vector(384),
  similarity FLOAT
)
LANGUAGE SQL STABLE AS $$
  SELECT
    id, content, metadata, source, embedding,
    1 - (embedding <=> query_embedding) AS similarity
  FROM rag_documents
  WHERE 1 - (embedding <=> query_embedding) > match_threshold
  ORDER BY embedding <=> query_embedding
  LIMIT match_count;
$$;
```

---

## Environment Variables Required

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...          # service role key (never expose to client)
GEMINI_API_KEY=AIza...
```

---

*VITBot RAG Pipeline — VIT Chennai Student Portal © 2025*
