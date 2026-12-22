import { STATUS_META } from '../lib/format'

export function OrderStatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    bg: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dot: 'bg-slate-400',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${meta.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {status || 'Noma’lum'}
    </span>
  )
}

export function BoolBadge({ active, trueLabel = 'Faol', falseLabel = 'Nofaol', trueTone = 'emerald', falseTone = 'slate' }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    rose: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    sky: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    slate: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  }

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        active ? tones[trueTone] : tones[falseTone]
      }`}
    >
      {active ? trueLabel : falseLabel}
    </span>
  )
}
