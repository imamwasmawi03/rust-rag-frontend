import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { cn } from '../../utils/cn'
import {
  ToastContext,
  type ToastApi,
  type ToastType,
} from '../../context/toast'

interface ToastItem {
  id: string
  type: ToastType
  title: string
  message: string
}

const DEFAULT_TITLE: Record<ToastType, string> = {
  success: 'Berhasil',
  error: 'Gagal',
  info: 'Informasi',
  warning: 'Peringatan',
}

const ICONS: Record<ToastType, ReactNode> = {
  success: <CheckCircle2 className="size-4 text-emerald-600" />,
  error: <XCircle className="size-4 text-rose-600" />,
  info: <Info className="size-4 text-sky-600" />,
  warning: <AlertTriangle className="size-4 text-amber-600" />,
}

const STYLES: Record<ToastType, string> = {
  success: 'border-emerald-200 bg-white',
  error: 'border-rose-200 bg-white',
  info: 'border-sky-200 bg-white',
  warning: 'border-amber-200 bg-white',
}

let counter = 0

/** Pengganti ringan `react-light-notifications` (belum kompatibel React 19). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const push = useCallback(
    (type: ToastType, message: string, title?: string) => {
      counter += 1
      const id = `${Date.now()}-${counter}`
      setItems((prev) => [
        ...prev,
        { id, type, title: title ?? DEFAULT_TITLE[type], message },
      ])
      window.setTimeout(() => remove(id), type === 'error' ? 6500 : 4200)
    },
    [remove],
  )

  const api = useMemo<ToastApi>(
    () => ({
      success: (message, title) => push('success', message, title),
      error: (message, title) => push('error', message, title),
      info: (message, title) => push('info', message, title),
      warning: (message, title) => push('warning', message, title),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2"
        aria-live="polite"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-lg border p-3 shadow-lg',
              STYLES[item.type],
            )}
            role="alert"
          >
            <div className="mt-0.5">{ICONS[item.type]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">
                {item.title}
              </p>
              <p className="mt-0.5 whitespace-pre-line break-words text-xs text-slate-600">
                {item.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => remove(item.id)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Tutup notifikasi"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
