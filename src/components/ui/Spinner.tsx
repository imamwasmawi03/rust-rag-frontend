import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/cn'

export function Spinner({
  className,
  label,
}: {
  className?: string
  label?: string
}) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-slate-500">
      <Loader2 className={cn('size-4 animate-spin', className)} />
      {label ? <span>{label}</span> : null}
    </span>
  )
}

export function FullPageLoader({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <Spinner className="size-6" label={label} />
    </div>
  )
}
