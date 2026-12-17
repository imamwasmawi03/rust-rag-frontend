import type { UserOutput } from '../types/dto_auth'
import { AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY } from './api'

/**
 * Token akses disimpan di localStorage karena backend RAG memakai
 * `Authorization: Bearer <token>` (tidak ada cookie HttpOnly / endpoint
 * refresh). Semua akses storage dibungkus try/catch agar aman di mode
 * privat / SSR.
 */
export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function getStoredUser(): UserOutput | null {
  try {
    const raw = window.localStorage.getItem(AUTH_USER_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as UserOutput
  } catch {
    return null
  }
}

export function saveSession(token: string, user: UserOutput): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
    window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Abaikan: sesi tetap berjalan di memori Redux.
  }
}

export function saveUser(user: UserOutput): void {
  try {
    window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Abaikan.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    window.localStorage.removeItem(AUTH_USER_STORAGE_KEY)
  } catch {
    // Abaikan.
  }
}
