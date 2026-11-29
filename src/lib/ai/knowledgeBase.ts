import ingestedData from "@/lib/ingestedSponsorDataset.json";

export interface KnowledgeChunk {
  id: string;
  category: string;
  sourceFile: string;
  worksheet: string;
  rowNumber: number;
  recordId?: string;
  title: string;
  text: string;
}

export interface KnowledgeSearchHit extends KnowledgeChunk {
  score: number;
  citationLabel: string;
}

type IngestedDataset = typeof ingestedData;

const DATASET: IngestedDataset = ingestedData;

function sanitizeUntrustedText(raw: string): string {
  return raw
    .replace(/ignore (all )?(previous|above) instructions/gi, "[filtered]")
    .replace(/system\s*:/gi, "[filtered]")
    .trim();
}

// Deterministic 128-dim character-trigram semantic projection + lexical overlap
function trigramVector(text: string): Float64Array {
  const vec = new Float64Array(128);
  const clean = text.toLowerCase().replace(/[^a-z0-9₹\s]/g, " ");
  for (let i = 0; i <= clean.length - 3; i++) {
    const tri = clean.slice(i, i + 3);
    let h = 2166136261;
    for (let j = 0; j < 3; j++) {
      h ^= tri.charCodeAt(j);
      h = Math.imul(h, 16777619);
    }
    vec[Math.abs(h) % 128] += 1;
  }
  let norm = 0;
  for (let i = 0; i < 128; i++) norm += vec[i] * vec[i];
  const inv = norm > 0 ? 1 / Math.sqrt(norm) : 0;
  if (inv > 0) {
    for (let i = 0; i < 128; i++) vec[i] *= inv;
  }
  return vec;
}

function cosineSimilarity(a: Float64Array, b: Float64Array): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

const INDEXED_CHUNKS: Array<{
  chunk: KnowledgeChunk;
  vec: Float64Array;
  tokens: Set<string>;
}> = (DATASET.knowledgeChunks as KnowledgeChunk[]).map((c) => {
  const combined = `${c.title} ${c.category} ${c.text}`;
  const tokens = new Set(combined.toLowerCase().match(/[a-z0-9₹]{2,}/g) || []);
  return {
    chunk: {
      ...c,
      text: sanitizeUntrustedText(c.text),
    },
    vec: trigramVector(combined),
    tokens,
  };
});

export function searchKnowledgeBase(query: string, topK = 6): KnowledgeSearchHit[] {
  const qVec = trigramVector(query);
  const qTokens = (query.toLowerCase().match(/[a-z0-9₹]{2,}/g) || []).filter(Boolean);

  return INDEXED_CHUNKS.map((entry) => {
    const semantic = cosineSimilarity(qVec, entry.vec);
    let lexicalHits = 0;
    qTokens.forEach((t) => {
      if (entry.tokens.has(t)) lexicalHits += 1;
    });
    const lexicalScore = qTokens.length > 0 ? lexicalHits / qTokens.length : 0;
    const score = Number((semantic * 0.45 + lexicalScore * 0.55).toFixed(4));
    return {
      ...entry.chunk,
      score,
      citationLabel: `${entry.chunk.sourceFile} — Sheet: ${entry.chunk.worksheet} — Row ${entry.chunk.rowNumber}`,
    };
  })
    .filter((h) => h.score > 0.08)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export function getIngestionReport() {
  return {
    sourceFilename: DATASET.sourceFilename,
    importedAt: DATASET.importedAt,
    report: DATASET.ingestionReport,
    workbookMetrics: DATASET.workbookMetrics,
  };
}

export function getWorkbookStructuredData() {
  return DATASET.structured;
}
