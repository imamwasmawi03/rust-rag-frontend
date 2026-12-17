/**
 * Pengetahuan bersama soal provider model RAG.
 *
 * Backend memanggil provider dari prosesnya sendiri, jadi saat backend
 * berjalan di Docker `127.0.0.1` menunjuk ke container (bukan host).
 * `host.docker.internal` adalah alamat host dari dalam container Docker Desktop.
 */
export const LOCAL_OLLAMA_BASE_URL = 'http://host.docker.internal:11434'
export const HOST_OLLAMA_BASE_URL = 'http://127.0.0.1:11434'
export const OPENAI_BASE_URL = 'https://api.openai.com/v1'

/** Dimensi yang diizinkan backend (`services::dimensions`). */
export const SUPPORTED_DIMENSIONS = [384, 768, 1024, 1536] as const

export function isSupportedDimension(value: number | null | undefined): boolean {
  return SUPPORTED_DIMENSIONS.some((dimension) => dimension === value)
}

export const DEFAULT_PROVIDER_BASE_URL: Record<string, string> = {
  ollama: LOCAL_OLLAMA_BASE_URL,
  openai_compatible: OPENAI_BASE_URL,
}

export interface ModelPreset {
  model: string
  /** `null` untuk LLM/reranker; wajib angka untuk embedding. */
  dimensions: number | null
}

/** Kunci: `${kind}:${provider}`. */
export const MODEL_PRESETS: Record<string, ModelPreset[]> = {
  'llm:ollama': [
    { model: 'llama3.1', dimensions: null },
    { model: 'llama3.2', dimensions: null },
    { model: 'qwen2.5', dimensions: null },
    { model: 'mistral', dimensions: null },
    { model: 'gemma2', dimensions: null },
    { model: 'phi3', dimensions: null },
  ],
  'llm:openai_compatible': [
    { model: 'gpt-4o-mini', dimensions: null },
    { model: 'gpt-4o', dimensions: null },
    { model: 'gpt-4.1-mini', dimensions: null },
    { model: 'claude-3-5-sonnet', dimensions: null },
    { model: 'gemini-2.0-flash', dimensions: null },
  ],
  'embedding:ollama': [
    { model: 'nomic-embed-text', dimensions: 768 },
    { model: 'bge-m3', dimensions: 1024 },
    { model: 'mxbai-embed-large', dimensions: 1024 },
    { model: 'all-minilm', dimensions: 384 },
  ],
  'embedding:openai_compatible': [
    { model: 'text-embedding-3-small', dimensions: 1536 },
    { model: 'text-embedding-ada-002', dimensions: 1536 },
  ],
  'reranker:ollama': [{ model: 'bge-reranker-v2-m3', dimensions: null }],
  'reranker:openai_compatible': [
    { model: 'jina-reranker-v2-base-multilingual', dimensions: null },
  ],
}

export function presetsFor(kind: string, provider: string): ModelPreset[] {
  return MODEL_PRESETS[`${kind}:${provider}`] ?? []
}

/** Preset embedding untuk provider tertentu (dipakai form embedding space). */
export function embeddingPresets(provider: string): ModelPreset[] {
  return presetsFor('embedding', provider)
}

/** Dimensi yang dihasilkan sebuah model embedding, bila diketahui. */
export function embeddingDimensionsFor(model: string): number | null {
  const target = model.trim().toLowerCase()
  const all = Object.entries(MODEL_PRESETS)
    .filter(([key]) => key.startsWith('embedding:'))
    .flatMap(([, presets]) => presets)
  return all.find((preset) => preset.model.toLowerCase() === target)?.dimensions ?? null
}

/** Pesan bantuan saat base URL loopback tidak terjangkau dari backend Docker. */
export function loopbackHint(url: string): string | null {
  if (!/127\.0\.0\.1|localhost|0\.0\.0\.0/.test(url)) return null
  return `Backend berjalan di container Docker, sehingga 127.0.0.1 menunjuk ke container itu sendiri. Gunakan ${LOCAL_OLLAMA_BASE_URL} untuk Ollama di host.`
}
