import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginationMeta } from '../../types/dto_common'

export function Pagination({
  pagination,
  onPageChange,
  disabled,
}: {
  pagination: PaginationMeta
  onPageChange: (page: number) => void
  disabled?: boolean
}) {
  const { current_page, total_pages, total_items, page_size } = pagination
  if (total_items === 0) return null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
      <span>
        Menampilkan {(current_page - 1) * page_size + 1}–
        {Math.min(current_page * page_size, total_items)} dari {total_items}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={disabled || current_page <= 1}
          onClick={() => onPageChange(current_page - 1)}
          className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="font-medium text-slate-700">
          {current_page} / {Math.max(total_pages, 1)}
        </span>
        <button
          type="button"
          disabled={disabled || current_page >= total_pages}
          onClick={() => onPageChange(current_page + 1)}
          className="inline-flex size-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
          aria-label="Halaman berikutnya"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  )
}
