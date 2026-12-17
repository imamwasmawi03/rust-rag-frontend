import { useEffect, type ReactNode } from 'react'
import type { MeOutput } from './types/dto_auth'
import { useAppDispatch, useAppSelector } from './store/hooks'
import {
  clearCredentials,
  selectToken,
  setInitialized,
  setUser,
} from './features/auth/authSlice'
import { API_BASE_URL } from './utils/api'

type RestoreResult =
  | { status: 'authenticated'; data: MeOutput }
  | { status: 'anonymous' }
  | { status: 'offline' }

let restore: { token: string; promise: Promise<RestoreResult> } | null = null

async function fetchMe(token: string): Promise<RestoreResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })

    if (response.status === 401 || response.status === 403) {
      return { status: 'anonymous' }
    }

    if (!response.ok) {
      return { status: 'offline' }
    }

    return { status: 'authenticated', data: (await response.json()) as MeOutput }
  } catch {
    return { status: 'offline' }
  }
}

/**
 * Memulihkan sesi dari token di localStorage dengan memvalidasinya ke
 * `/auth/me`. Satu promise dipakai bersama agar tidak memanggil dua kali
 * pada React StrictMode.
 */
export default function AuthBootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch()
  const token = useAppSelector(selectToken)

  useEffect(() => {
    if (!token) {
      dispatch(setInitialized())
      return
    }

    if (!restore || restore.token !== token) {
      restore = { token, promise: fetchMe(token) }
    }
    restore.promise.then((result) => {
      if (result.status === 'authenticated') {
        dispatch(setUser(result.data.data))
      } else if (result.status === 'anonymous') {
        dispatch(clearCredentials())
      }
      dispatch(setInitialized())
    })
  }, [dispatch, token])

  return children
}
