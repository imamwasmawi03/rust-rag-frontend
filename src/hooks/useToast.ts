import { useContext } from 'react'
import { ToastContext, type ToastApi } from '../context/toast'

export function useToast(): ToastApi {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast harus dipakai di dalam <ToastProvider>')
  }
  return context
}
