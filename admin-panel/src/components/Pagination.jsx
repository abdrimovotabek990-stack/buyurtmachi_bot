import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({ page, totalPages, totalItems, itemLabel = 'ta yozuv', onChange }) {
  if (!totalPages || totalPages <= 1) {
    if (typeof totalItems === 'number') {
      return (
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            Jami: <strong className="font-semibold text-slate-700 tabular-nums">{totalItems}</strong>{' '}
            {itemLabel}
          </span>
        </div>
      )
    }
    return null
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5">
      <p className="text-xs text-slate-500">
        {typeof totalItems === 'number' && (
          <>
            Jami: <strong className="font-semibold text-slate-700 tabular-nums">{totalItems}</strong>{' '}
            {itemLabel} •{' '}
          </>
        )}
        Sahifa{' '}
        <strong className="font-semibold text-slate-700 tabular-nums">
          {page} / {totalPages}
        </strong>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Oldingi
        </button>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Keyingi
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
