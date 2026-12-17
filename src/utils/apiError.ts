import type { ApiErrorBody } from '../types/dto_common'

type MaybeError = {
  status?: unknown
  data?: unknown
  error?: unknown
  message?: unknown
}

/**
 * Ambil pesan error yang bisa ditampilkan dari `FetchBaseQueryError`
 * (bentuk `{ status, data: ApiErrorBody }`) maupun `SerializedError`.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Terjadi kesalahan. Silakan coba lagi.',
): string {
  if (!error) return fallback

  if (typeof error === 'string') return error

  if (error instanceof Error && error.message) return error.message

  const candidate = error as MaybeError
  const data = candidate.data

  if (data && typeof data === 'object') {
    const body = data as ApiErrorBody
    if (typeof body.message === 'string' && body.message.trim()) {
      return body.message
    }
  }

  if (typeof data === 'string' && data.trim()) return data

  if (candidate.status === 'FETCH_ERROR') {
    return 'Tidak dapat menghubungi server. Pastikan backend berjalan dan CORS sudah benar.'
  }

  if (candidate.status === 'PARSING_ERROR') {
    return 'Respons server tidak dapat dibaca.'
  }

  if (candidate.status === 'TIMEOUT_ERROR') {
    return 'Permintaan melebihi batas waktu.'
  }

  if (typeof candidate.message === 'string' && candidate.message.trim()) {
    return candidate.message
  }

  if (typeof candidate.error === 'string' && candidate.error.trim()) {
    return candidate.error
  }

  return fallback
}
