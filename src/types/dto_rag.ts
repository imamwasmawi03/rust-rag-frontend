// =====================================================================
// DTO RAG ENGINE — cerminan `src/dtos/dto_rag.rs`
//
// `owner_id` tidak pernah dikirim dari client; selalu diturunkan backend
// dari token pada `Authorization: Bearer <token>`.
// =====================================================================

import type {
  PaginatedOutput,
  PageQuery,
  PaginationMeta,
} from './dto_common'

export const DEFAULT_CHUNK_SIZE = 700
export const DEFAULT_CHUNK_OVERLAP = 100
export const DEFAULT_TOP_K = 5
export const MAX_PAGE_SIZE = 100

// =====================================================================
// COLLECTIONS
// =====================================================================

export interface CreateRagCollectionRequest {
  /** 2-150 karakter. */
  name: string
  /** Maksimal 2000 karakter. */
  description?: string | null
  embedding_space_id?: string | null
  llm_provider_config_id?: string | null
  /** 100-8000 token. */
  chunk_size?: number | null
  /** 0-7999 token. */
  chunk_overlap?: number | null
  chunk_strategy?: string | null
  /** 1-50. */
  top_k?: number | null
  /** 0..1. */
  similarity_threshold?: number | null
  /** 0..1. */
  semantic_weight?: number | null
  /** 0..1. */
  keyword_weight?: number | null
}

export interface UpdateRagCollectionRequest {
  name?: string
  description?: string | null
  status?: string
  llm_provider_config_id?: string | null
  chunk_size?: number
  chunk_overlap?: number
  chunk_strategy?: string
  top_k?: number
  similarity_threshold?: number
  semantic_weight?: number
  keyword_weight?: number
}

export interface RagCollectionOutput {
  id: string
  name: string
  slug: string
  description: string | null
  status: string
  embedding_space_id: string
  embedding_model: string | null
  embedding_dimensions: number | null
  llm_provider_config_id: string | null
  chunk_size: number
  chunk_overlap: number
  chunk_strategy: string
  top_k: number
  similarity_threshold: number
  semantic_weight: number
  keyword_weight: number
  document_count: number
  created_at: string
  updated_at: string
}

export interface RagCollectionResponse {
  status: string
  message: string
  data: RagCollectionOutput
}

export type PaginatedCollectionOutput = PaginatedOutput<RagCollectionOutput>

export type RagCollectionListQuery = PageQuery

// =====================================================================
// DOCUMENTS
// =====================================================================

/** Body multipart `POST /api/web/rag/documents/upload`. */
export interface UploadRagDocumentRequest {
  collection_id: string
  title?: string
  file: File
}

export interface IngestRagUrlRequest {
  collection_id: string
  url: string
  title?: string
}

export interface RagDocumentListQuery extends PageQuery {
  collection_id?: string
}

export interface RagDocumentOutput {
  id: string
  collection_id: string
  title: string
  source_type: string
  source_url: string | null
  original_filename: string | null
  mime_type: string | null
  file_size: number | null
  checksum: string | null
  page_count: number | null
  status: string
  error_message: string | null
  chunk_count: number
  created_at: string
  updated_at: string
}

export interface RagDocumentResponse {
  status: string
  message: string
  data: RagDocumentOutput
}

export type PaginatedDocumentOutput = PaginatedOutput<RagDocumentOutput>

// =====================================================================
// SEARCH
// =====================================================================

export interface RagSearchRequest {
  /** 1-2000 karakter. */
  query: string
  collection_id?: string | null
  /** 1-50. */
  top_k?: number | null
  /** 0..1. */
  similarity_threshold?: number | null
  /** 0..1. */
  semantic_weight?: number | null
  /** 0..1. */
  keyword_weight?: number | null
  rerank?: boolean | null
}

export interface RagSearchSource {
  document_id: string
  document_title: string
  page_number: number | null
  chunk_index: number
  url: string | null
}

export interface RagSearchHit {
  chunk_id: string
  document_id: string
  collection_id: string
  content: string
  score: number
  semantic_score: number | null
  keyword_score: number | null
  page_number: number | null
  chunk_index: number
  source: RagSearchSource
}

export interface RagSearchOutput {
  status: string
  data: RagSearchHit[]
  total: number
  mode: string
}

// =====================================================================
// CHAT & CONVERSATIONS
// =====================================================================

export interface RagChatRequest {
  /** 1-4000 karakter. */
  message: string
  conversation_id?: string | null
  collection_id?: string | null
  /** 0..2. */
  temperature?: number | null
  /** 16-8192. */
  max_tokens?: number | null
  top_k?: number | null
  rerank?: boolean | null
}

export interface RagCitation {
  index: number
  chunk_id: string
  document_id: string
  document_title: string
  page_number: number | null
  chunk_index: number
  url: string | null
  excerpt: string
}

export interface RagChatOutput {
  status: string
  conversation_id: string
  message_id: string
  answer: string
  citations: RagCitation[]
  model: string
  prompt_tokens: number
  completion_tokens: number
}

export interface RagConversationOutput {
  id: string
  title: string | null
  collection_id: string | null
  llm_provider_config_id: string | null
  model: string | null
  message_count: number
  created_at: string
  updated_at: string
}

export interface RagConversationResponse {
  status: string
  data: RagConversationOutput
}

export type PaginatedConversationOutput = PaginatedOutput<RagConversationOutput>

export interface RagMessageOutput {
  id: string
  conversation_id: string
  role: string
  content: string
  /** Array `RagCitation` (disimpan sebagai JSONB di backend). */
  citations: RagCitation[]
  prompt_tokens: number
  completion_tokens: number
  created_at: string
}

export interface RagConversationMessagesOutput {
  status: string
  data: RagMessageOutput[]
  pagination: PaginationMeta
}

export interface RagConversationListQuery {
  page?: number
  page_size?: number
}

// Payload SSE `POST /api/web/rag/chat/stream`.
export interface ChatStreamCitationsEvent {
  conversation_id: string
  citations: RagCitation[]
  model: string
  retrieval_mode: string
}

export interface ChatStreamDeltaEvent {
  delta: string
}

export interface ChatStreamDoneEvent {
  output: RagChatOutput | null
  error: string | null
  citations: RagCitation[]
}

export interface ChatStreamErrorEvent {
  message: string
}

// =====================================================================
// PROVIDERS
// =====================================================================

export type RagProviderKind = 'llm' | 'embedding' | 'reranker'
export type RagProviderName = 'ollama' | 'openai_compatible'

export interface RagProviderConfigRequest {
  /** llm | embedding | reranker */
  kind: RagProviderKind | string
  /** ollama | openai_compatible */
  provider: RagProviderName | string
  label?: string | null
  /** URL valid, maksimal 500 karakter. */
  base_url: string
  /** Disimpan terenkripsi; tidak pernah dikembalikan. */
  api_key?: string | null
  model: string
  /** Wajib untuk embedding: 384/768/1024/1536. */
  dimensions?: number | null
  /** 5-600. */
  timeout_secs?: number | null
  /** 0-10. */
  max_retries?: number | null
  is_default?: boolean | null
  is_active?: boolean | null
}

export interface RagProviderConfigOutput {
  id: string
  kind: string
  provider: string
  label: string | null
  base_url: string
  model: string
  dimensions: number | null
  timeout_secs: number
  max_retries: number
  is_default: boolean
  is_active: boolean
  /** `true` bila API key tersimpan (nilainya tidak pernah dikembalikan). */
  has_api_key: boolean
  api_key_hint: string | null
  created_at: string
  updated_at: string
}

export interface RagProviderListOutput {
  status: string
  data: RagProviderConfigOutput[]
}

export interface RagProviderResponse {
  status: string
  message: string
  data: RagProviderConfigOutput
}

export interface RagProviderTestRequest {
  provider_config_id: string
}

export interface RagProviderHealthOutput {
  provider_config_id: string
  kind: string
  provider: string
  model: string
  healthy: boolean
  latency_ms: number
  message: string | null
}

export interface RagProviderHealthListOutput {
  status: string
  data: RagProviderHealthOutput[]
}

// =====================================================================
// EMBEDDING SPACES
// =====================================================================

export interface RagEmbeddingSpaceRequest {
  provider: string
  model: string
  /** 1-4096. */
  dimensions: number
  distance_metric?: string | null
  version?: string | null
  provider_config_id?: string | null
  is_active?: boolean | null
}

export interface RagEmbeddingSpaceOutput {
  id: string
  provider: string
  model: string
  dimensions: number
  distance_metric: string
  version: string
  provider_config_id: string | null
  is_active: boolean
  created_at: string
}

export interface RagEmbeddingSpaceResponse {
  status: string
  data: RagEmbeddingSpaceOutput
}

export interface RagEmbeddingSpaceListOutput {
  status: string
  data: RagEmbeddingSpaceOutput[]
}

// =====================================================================
// USAGE
// =====================================================================

export interface RagUsageOutput {
  id: string
  collection_id: string | null
  conversation_id: string | null
  operation: string
  provider: string
  model: string
  prompt_tokens: number
  completion_tokens: number
  embedding_tokens: number
  vector_count: number
  latency_ms: number
  status: string
  created_at: string
}

export type PaginatedUsageOutput = PaginatedOutput<RagUsageOutput>

export interface RagUsageQuery extends PageQuery {
  operation?: string
  collection_id?: string
}

export interface RagUsageOperationSummary {
  operation: string
  requests: number
  prompt_tokens: number
  completion_tokens: number
  embedding_tokens: number
}

export interface RagUsageSummaryOutput {
  from: string
  to: string
  total_requests: number
  total_prompt_tokens: number
  total_completion_tokens: number
  total_embedding_tokens: number
  total_vector_count: number
  avg_latency_ms: number
  by_operation: RagUsageOperationSummary[]
}

export interface RagUsageSummaryResponse {
  status: string
  data: RagUsageSummaryOutput
}

export interface RagUsageSummaryQuery {
  /** Jumlah hari ke belakang (default 30, maksimal 365). */
  days?: number
}
