/** Origin backend (mis. `http://localhost:3040`). */
export const API_ORIGIN: string =
  import.meta.env.VITE_API_ORIGIN ?? 'http://localhost:3040'

/** Base URL endpoint web (`/api/web`). */
export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ?? `${API_ORIGIN}/api/web`

/** Health check berada di root, bukan di bawah `/api/web`. */
export const HEALTH_URL = `${API_ORIGIN.replace(/\/+$/, '')}/health`

export const AUTH_TOKEN_STORAGE_KEY = 'rag.auth.token'
export const AUTH_USER_STORAGE_KEY = 'rag.auth.user'
