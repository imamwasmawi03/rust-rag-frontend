import type {
  ChatStreamCitationsEvent,
  ChatStreamDoneEvent,
  RagChatRequest,
} from '../../types/dto_rag'
import { API_BASE_URL } from '../../utils/api'
import { getStoredToken } from '../../utils/authStorage'
import { readSse } from '../../utils/sse'

export interface RagStreamHandlers {
  onCitations?: (event: ChatStreamCitationsEvent) => void
  onDelta?: (delta: string) => void
  onDone?: (event: ChatStreamDoneEvent) => void
  onError?: (message: string) => void
}

/**
 * Klien SSE untuk `POST /api/web/rag/chat/stream`.
 *
 * RTK Query tidak mendukung streaming response, jadi fungsi ini memakai
 * `fetch` + `ReadableStream` dan tetap mengirim Bearer token yang sama.
 */
export async function streamRagChat(
  request: RagChatRequest,
  handlers: RagStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const token = getStoredToken()
  const base = API_BASE_URL.replace(/\/+$/, '')

  const response = await fetch(`${base}/rag/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(request),
    signal,
  })

  if (!response.ok) {
    let message = `Permintaan gagal (${response.status}).`
    try {
      const body = (await response.json()) as { message?: string }
      if (body?.message) message = body.message
    } catch {
      // Body bukan JSON; pakai pesan default.
    }
    throw new Error(message)
  }

  if (!response.body) {
    throw new Error('Server tidak mengirim stream.')
  }

  for await (const message of readSse(response.body)) {
    let payload: unknown
    try {
      payload = JSON.parse(message.data)
    } catch {
      continue
    }

    switch (message.event) {
      case 'citations':
        handlers.onCitations?.(payload as ChatStreamCitationsEvent)
        break
      case 'delta': {
        const delta = (payload as { delta?: string }).delta ?? ''
        if (delta) handlers.onDelta?.(delta)
        break
      }
      case 'done':
        handlers.onDone?.(payload as ChatStreamDoneEvent)
        break
      case 'error':
        handlers.onError?.(
          (payload as { message?: string }).message ?? 'Stream gagal.',
        )
        break
      default:
        break
    }
  }
}
