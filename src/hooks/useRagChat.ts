import { useCallback, useEffect, useRef, useState } from 'react'
import { streamRagChat } from '../features/rag/chatStream'
import { useLazyGetConversationMessagesQuery } from '../features/rag/conversationApi'
import type { RagCitation } from '../types/dto_rag'
import { getApiErrorMessage } from '../utils/apiError'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations: RagCitation[]
  createdAt?: string
}

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
}

interface SendPayload {
  message: string
  collectionId?: string | null
  topK?: number
  rerank?: boolean
}

/**
 * State + streaming SSE untuk halaman chat RAG. Handler `onFinished`
 * dipakai halaman untuk me-refresh daftar percakapan setelah stream selesai.
 */
export function useRagChat(options?: { onFinished?: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const abortRef = useRef<AbortController | null>(null)
  const [fetchMessages] = useLazyGetConversationMessagesQuery()

  const onFinishedRef = useRef(options?.onFinished)
  useEffect(() => {
    onFinishedRef.current = options?.onFinished
  }, [options?.onFinished])

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
  }, [])

  const reset = useCallback(() => {
    stop()
    setMessages([])
    setConversationId(null)
    setError(null)
  }, [stop])

  const loadConversation = useCallback(
    async (id: string) => {
      stop()
      setError(null)
      setIsLoading(true)
      try {
        const result = await fetchMessages({
          id,
          page: 1,
          page_size: 100,
        }).unwrap()
        setConversationId(id)
        setMessages(
          result.data.map((message) => ({
            id: message.id,
            role: message.role === 'user' ? 'user' : 'assistant',
            content: message.content,
            citations: Array.isArray(message.citations)
              ? message.citations
              : [],
            createdAt: message.created_at,
          })),
        )
      } catch (err) {
        setError(getApiErrorMessage(err))
      } finally {
        setIsLoading(false)
      }
    },
    [fetchMessages, stop],
  )

  const send = useCallback(
    async (payload: SendPayload) => {
      const text = payload.message.trim()
      if (!text || isStreaming) return

      setError(null)
      const assistantId = createId()

      setMessages((prev) => [
        ...prev,
        { id: createId(), role: 'user', content: text, citations: [] },
        { id: assistantId, role: 'assistant', content: '', citations: [] },
      ])
      setIsStreaming(true)

      const controller = new AbortController()
      abortRef.current = controller

      try {
        await streamRagChat(
          {
            message: text,
            conversation_id: conversationId ?? undefined,
            collection_id: payload.collectionId ?? undefined,
            top_k: payload.topK,
            rerank: payload.rerank,
          },
          {
            onCitations: (event) => {
              setConversationId(event.conversation_id)
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantId
                    ? { ...message, citations: event.citations }
                    : message,
                ),
              )
            },
            onDelta: (delta) => {
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantId
                    ? { ...message, content: message.content + delta }
                    : message,
                ),
              )
            },
            onDone: (event) => {
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === assistantId
                    ? {
                        ...message,
                        content: event.output?.answer ?? message.content,
                        citations: event.citations?.length
                          ? event.citations
                          : message.citations,
                      }
                    : message,
                ),
              )
              if (event.error) setError(event.error)
            },
            onError: (message) => setError(message),
          },
          controller.signal,
        )
      } catch (err) {
        if ((err as { name?: string }).name === 'AbortError') return
        setError(getApiErrorMessage(err))
        setMessages((prev) =>
          prev.map((message) =>
            message.id === assistantId && !message.content
              ? { ...message, content: 'Gagal mendapatkan jawaban.' }
              : message,
          ),
        )
      } finally {
        setIsStreaming(false)
        abortRef.current = null
        onFinishedRef.current?.()
      }
    },
    [conversationId, isStreaming],
  )

  useEffect(() => () => abortRef.current?.abort(), [])

  return {
    messages,
    conversationId,
    isStreaming,
    isLoading,
    error,
    send,
    reset,
    stop,
    loadConversation,
  }
}
