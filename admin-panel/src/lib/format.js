export const ORDER_STATUSES = [
  'Yangi',
  'Tasdiqlandi',
  'Dastavkachiga biriktirildi',
  "Yo'lda",
  'Yetkazildi',
  'Bekor qilindi',
]

export const STATUS_META = {
  Yangi: {
    bg: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
    chart: '#f59e0b',
  },
  Tasdiqlandi: {
    bg: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    dot: 'bg-sky-500',
    chart: '#0ea5e9',
  },
  'Dastavkachiga biriktirildi': {
    bg: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    dot: 'bg-indigo-500',
    chart: '#6366f1',
  },
  "Yo'lda": {
    bg: 'bg-violet-50 text-violet-700 ring-violet-600/20',
    dot: 'bg-violet-500',
    chart: '#8b5cf6',
  },
  Yetkazildi: {
    bg: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    chart: '#10b981',
  },
  'Bekor qilindi': {
    bg: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
    chart: '#f43f5e',
  },
}

export function formatMoney(amount = 0) {
  const num = Number(amount) || 0
  return `${num.toLocaleString('uz-UZ')} so'm`
}

export function formatDate(dateStr, includeTime = true) {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return '—'

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  if (!includeTime) return `${day}.${month}.${year}`

  const hours = String(date.getHours()).padStart(2, '0')
  const mins = String(date.getMinutes()).padStart(2, '0')
  return `${day}.${month}.${year}, ${hours}:${mins}`
}

export function shortId(id) {
  if (!id) return '—'
  return `#${String(id).slice(-6).toUpperCase()}`
}

export function getLocationInfo(location) {
  if (!location) return { text: 'Kiritilmagan', mapUrl: null }
  if (typeof location === 'string') {
    return { text: location, mapUrl: null }
  }
  const lat = location.latitude
  const lng = location.longitude
  const hasCoords = typeof lat === 'number' && typeof lng === 'number'
  const mapUrl = hasCoords ? `https://maps.google.com/?q=${lat},${lng}` : null
  const text = location.address?.trim() || (hasCoords ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : 'Kiritilmagan')
  return { text, mapUrl }
}

export function getInitials(first = '', last = '') {
  const a = (first || '').trim().charAt(0)
  const b = (last || '').trim().charAt(0)
  return (a + b).toUpperCase() || '?'
}

export function getFullName(person) {
  if (!person) return 'Noma’lum'
  return [person.firstname, person.lastname].filter(Boolean).join(' ').trim() || 'Noma’lum'
}

export function getAssetUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  const base = import.meta.env.VITE_API_URL || ''
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`
}
