import { useCallback, useEffect, useMemo, useState } from 'react'
import { FolderKanban, Plus, Pencil, Trash2, Loader2, Search } from 'lucide-react'
import { api } from '../lib/api'
import { formatDate } from '../lib/format'
import { useToast } from '../context/ToastContext'
import { Modal, ConfirmDialog } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'

export default function Categories() {
  const toast = useToast()
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [catRes, prodRes] = await Promise.all([api.getCategories(), api.getProducts()])
      setCategories(catRes?.data || [])
      setProducts(prodRes?.data || [])
    } catch (err) {
      toast.error(err.message || 'Kategoriyalarni yuklashda xatolik')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const productCounts = useMemo(() => {
    const map = new Map()
    products.forEach((p) => {
      const catId = typeof p.category === 'object' ? p.category?._id : p.category
      if (!catId) return
      map.set(catId, (map.get(catId) || 0) + 1)
    })
    return map
  }, [products])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return categories
    return categories.filter((c) => c.name?.toLowerCase().includes(q) || c.slug?.toLowerCase().includes(q))
  }, [categories, search])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setModalOpen(true)
  }

  const openEdit = (cat) => {
    setEditing(cat)
    setName(cat.name || '')
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) {
      toast.error("Kategoriya nomi kamida 2 ta belgidan iborat bo'lishi kerak")
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await api.updateCategory(editing._id, trimmed)
        toast.success('Kategoriya muvaffaqiyatli yangilandi')
      } else {
        await api.createCategory(trimmed)
        toast.success('Yangi kategoriya yaratildi')
      }
      setModalOpen(false)
      await loadData()
    } catch (err) {
      toast.error(err.message || 'Saqlashda xatolik yuz berdi')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.deleteCategory(deleteTarget._id)
      toast.success("Kategoriya o'chirildi")
      setDeleteTarget(null)
      await loadData()
    } catch (err) {
      toast.error(err.message || "O'chirishda xatolik yuz berdi")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Kategoriya qidirish..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-4 pl-10 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
          />
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Kategoriya qo‘shish
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="Kategoriyalar topilmadi"
            description="Birinchi kategoriyani yaratib, mahsulotlaringizni tartibga soling."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Qo‘shish
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nomi</th>
                  <th className="px-5 py-3.5">Slug</th>
                  <th className="px-5 py-3.5">Mahsulotlar soni</th>
                  <th className="px-5 py-3.5">Yaratilgan sana</th>
                  <th className="px-5 py-3.5 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cat) => {
                  const count = productCounts.get(cat._id) || 0
                  return (
                    <tr key={cat._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <FolderKanban className="h-4.5 w-4.5" />
                          </div>
                          <span className="font-semibold text-slate-900">{cat.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                        {cat.slug || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                          {count} ta
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                        {formatDate(cat.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(cat)}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                            title="Tahrirlash"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cat)}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                            title="O'chirish"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Kategoriyani tahrirlash' : 'Yangi kategoriya'}
        size="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Kategoriya nomi
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={50}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Ichimliklar"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Yangilash' : 'Yaratish'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Kategoriyani o‘chirish"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" kategoriyasini o'chirishni tasdiqlaysizmi? Agar unda mahsulotlar mavjud bo'lsa, o'chirib bo'lmaydi.`
            : ''
        }
        confirmLabel="O‘chirish"
      />
    </div>
  )
}
