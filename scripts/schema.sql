-- MERIDIAN AI Knowledge & Structured Sponsorship Schema (PostgreSQL + pgvector)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS ingested_datasets (
  id SERIAL PRIMARY KEY,
  source_filename TEXT NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_rows_inspected INT NOT NULL,
  records_imported INT NOT NULL,
  records_rejected INT NOT NULL DEFAULT 0,
  duplicates_detected INT NOT NULL DEFAULT 0,
  ingestion_report JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS brands (
  brand_id TEXT PRIMARY KEY,
  brand_name TEXT NOT NULL,
  industry TEXT,
  owner_name TEXT,
  owner_id TEXT,
  source_filename TEXT,
  worksheet TEXT,
  row_number INT,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sponsor_contacts (
  contact_id TEXT PRIMARY KEY,
  contact_name TEXT NOT NULL,
  job_title TEXT,
  brand_id TEXT REFERENCES brands(brand_id),
  brand_name TEXT,
  source_filename TEXT,
  worksheet TEXT,
  row_number INT
);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  source_file TEXT NOT NULL,
  worksheet TEXT NOT NULL,
  row_number INT NOT NULL,
  record_id TEXT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  embedding vector(256),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_knowledge_embedding ON knowledge_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 20);

-- Full Workspace & Meridian AI Chat Cloud Snapshot Table (Supabase / PostgreSQL Free Tier)
CREATE TABLE IF NOT EXISTS meridian_snapshots (
  id TEXT PRIMARY KEY,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  payload JSONB NOT NULL
);
