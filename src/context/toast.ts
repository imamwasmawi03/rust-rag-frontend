import { createContext } from 'react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastApi {
  success: (message: string, title?: string) => void
  error: (message: string, title?: string) => void
  info: (message: string, title?: string) => void
  warning: (message: string, title?: string) => void
}

export const ToastContext = createContext<ToastApi | null>(null)
