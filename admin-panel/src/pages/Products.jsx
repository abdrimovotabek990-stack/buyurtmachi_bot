import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Package,
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  ImagePlus,
  X,
  LayoutGrid,
  List,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { api } from '../lib/api'
import { formatMoney, getAssetUrl } from '../lib/format'
import { useToast } from '../context/ToastContext'
import { BoolBadge } from '../components/StatusBadge'
import { EmptyState } from '../components/EmptyState'
import { Modal, ConfirmDialog } from '../components/Modal'

const EMPTY_FORM = {
  title: '',
  description: '',
  price: '',
  categoryId: '',
  quantity: '0',
  isActive: true,
}

function ProductCardGallery({ product }) {
  const images = Array.isArray(product.images) ? product.images.slice(0, 5) : []
  const [activeIdx, setActiveIdx] = useState(0)
  const safeIdx = images.length > 0 ? activeIdx % images.length : 0
  const current = images[safeIdx]
  const currentUrl = current?.url ? getAssetUrl(current.url) : ''

  return (
    <div className="bg-slate-100">
      <div className="relative aspect-[4/3] overflow-hidden">
        {currentUrl ? (
          <img
            src={currentUrl}
            alt={product.title}
            className="h-full w-full object-cover transition duration-300"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300">
            <ImageIcon className="h-10 w-10" />
          </div>
        )}

        <div className="absolute top-3 left-3">
          <BoolBadge
            active={product.isActive !== false}
            trueLabel="Faol"
            falseLabel="Nofaol"
            trueTone="emerald"
            falseTone="slate"
          />
        </div>

        {images.length > 1 && (
          <>
            <span className="absolute top-3 right-3 rounded-lg bg-slate-900/70 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums backdrop-blur-xs">
              {safeIdx + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={() => setActiveIdx((i) => (i - 1 + images.length) % images.length)}
              className="absolute top-1/2 left-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-800 shadow-sm transition hover:bg-white"
              aria-label="Oldingi rasm"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIdx((i) => (i + 1) % images.length)}
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-800 shadow-sm transition hover:bg-white"
              aria-label="Keyingi rasm"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex items-center gap-1.5 border-t border-slate-200/80 bg-white px-2.5 py-2">
          {images.map((img, idx) => (
            <button
              key={img.filename || idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border transition ${
                idx === safeIdx
                  ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                  : 'border-slate-200 opacity-70 hover:opacity-100'
              }`}
              title={`Rasm ${idx + 1}`}
            >
              <img src={getAssetUrl(img.url)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Products() {
  const toast = useToast()
  const fileInputRef = useRef(null)

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [viewMode, setViewMode] = useState('grid')

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [existingImages, setExistingImages] = useState([])
  const [newFiles, setNewFiles] = useState([])
  const [removingImg, setRemovingImg] = useState('')
  const [saving, setSaving] = useState(false)

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [prodRes, catRes] = await Promise.all([api.getProducts(), api.getCategories()])
      setProducts(prodRes?.data || [])
      setCategories(catRes?.data || [])
    } catch (err) {
      toast.error(err.message || 'Mahsulotlarni yuklashda xatolik')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return products.filter((p) => {
      if (q) {
        const inTitle = p.title?.toLowerCase().includes(q)
        const inDesc = p.description?.toLowerCase().includes(q)
        if (!inTitle && !inDesc) return false
      }
      if (categoryFilter) {
        const catId = typeof p.category === 'object' ? p.category?._id : p.category
        if (catId !== categoryFilter) return false
      }
      if (statusFilter === 'active' && p.isActive === false) return false
      if (statusFilter === 'inactive' && p.isActive !== false) return false
      return true
    })
  }, [products, search, categoryFilter, statusFilter])

  const newPreviews = useMemo(
    () => newFiles.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [newFiles]
  )

  useEffect(() => {
    return () => {
      newPreviews.forEach((p) => URL.revokeObjectURL(p.url))
    }
  }, [newPreviews])

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?._id || '' })
    setExistingImages([])
    setNewFiles([])
    setModalOpen(true)
  }

  const openEdit = (product) => {
    const catId = typeof product.category === 'object' ? product.category?._id : product.category
    setEditing(product)
    setForm({
      title: product.title || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      categoryId: catId || '',
      quantity: String(product.quantity ?? 0),
      isActive: product.isActive !== false,
    })
    setExistingImages(product.images || [])
    setNewFiles([])
    setModalOpen(true)
  }

  const handleFilesSelected = (fileList) => {
    const incoming = Array.from(fileList || [])
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    const valid = []

    for (const file of incoming) {
      if (!allowed.includes(file.type)) {
        toast.error(`${file.name}: faqat JPEG, PNG yoki WEBP ruxsat etilgan`)
        continue
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: fayl hajmi 5MB dan oshmasligi kerak`)
        continue
      }
      valid.push(file)
    }

    const total = existingImages.length + newFiles.length + valid.length
    if (total > 5) {
      toast.error("Bitta mahsulotda ko'pi bilan 5 ta rasm bo'lishi mumkin")
      const remaining = Math.max(0, 5 - existingImages.length - newFiles.length)
      setNewFiles((prev) => [...prev, ...valid.slice(0, remaining)])
      return
    }
    setNewFiles((prev) => [...prev, ...valid])
  }

  const handleRemoveExistingImage = async (filename) => {
    if (!editing) return
    setRemovingImg(filename)
    try {
      const res = await api.deleteProductImages(editing._id, [filename])
      const updatedImages = res?.data || existingImages.filter((i) => i.filename !== filename)
      setExistingImages(updatedImages)
      setProducts((prev) =>
        prev.map((p) => (p._id === editing._id ? { ...p, images: updatedImages } : p))
      )
      toast.success("Rasm o'chirildi")
    } catch (err) {
      toast.error(err.message || "Rasmni o'chirishda xatolik")
    } finally {
      setRemovingImg('')
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()

    if (!form.title.trim()) {
      toast.error('Mahsulot nomini kiriting')
      return
    }
    if (!form.categoryId) {
      toast.error('Kategoriya tanlang')
      return
    }
    if (!form.description.trim()) {
      toast.error('Tavsif kiriting')
      return
    }

    const fd = new FormData()
    fd.append('title', form.title.trim())
    fd.append('description', form.description.trim())
    fd.append('price', String(Number(form.price) || 0))
    fd.append('categoryId', form.categoryId)
    fd.append('quantity', String(Number(form.quantity) || 0))
    fd.append('isActive', String(Boolean(form.isActive)))
    newFiles.forEach((file) => fd.append('images', file))

    setSaving(true)
    try {
      if (editing) {
        await api.updateProduct(editing._id, fd)
        toast.success('Mahsulot muvaffaqiyatli yangilandi')
      } else {
        await api.createProduct(fd)
        toast.success('Yangi mahsulot qo‘shildi')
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
      await api.deleteProduct(deleteTarget._id)
      toast.success("Mahsulot o'chirildi")
      setDeleteTarget(null)
      await loadData()
    } catch (err) {
      toast.error(err.message || "O'chirishda xatolik yuz berdi")
    } finally {
      setDeleting(false)
    }
  }

  const getCategoryName = (cat) => {
    if (!cat) return '—'
    if (typeof cat === 'object') return cat.name || '—'
    return categories.find((c) => c._id === cat)?.name || '—'
  }

  const totalImageCount = existingImages.length + newFiles.length

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Mahsulot qidirish..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-4 pl-10 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
          >
            <option value="">Barcha kategoriyalar</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
          >
            <option value="all">Barcha holatlar</option>
            <option value="active">Faol</option>
            <option value="inactive">Nofaol</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
              title="Kartochka ko‘rinishi"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'table'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
              title="Jadval ko‘rinishi"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Mahsulot qo‘shish
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <EmptyState
            icon={Package}
            title="Mahsulotlar topilmadi"
            description={
              categories.length === 0
                ? "Avval kategoriya yarating, so'ngra mahsulot qo'shing."
                : 'Yangi mahsulot qo‘shing yoki filtrlarni o‘zgartiring.'
            }
            action={
              categories.length > 0 && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  Mahsulot qo‘shish
                </button>
              )
            }
          />
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <div
              key={product._id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <ProductCardGallery product={product} />

              <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                    {getCategoryName(product.category)}
                  </p>
                  <h3 className="mt-1 line-clamp-1 text-sm font-bold text-slate-900">
                    {product.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
                    {product.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatMoney(product.price)}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        Qoldiq: {product.quantity ?? 0} ta
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                        title="Tahrirlash"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(product)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        title="O'chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Mahsulot</th>
                  <th className="px-5 py-3.5">Kategoriya</th>
                  <th className="px-5 py-3.5">Narx</th>
                  <th className="px-5 py-3.5">Qoldiq</th>
                  <th className="px-5 py-3.5">Holat</th>
                  <th className="px-5 py-3.5 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((product) => {
                  const cover = product.images?.[0]?.url ? getAssetUrl(product.images[0].url) : ''
                  return (
                    <tr key={product._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                            {cover ? (
                              <img src={cover} alt={product.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-300">
                                <ImageIcon className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 max-w-xs">
                            <p className="truncate font-semibold text-slate-900">{product.title}</p>
                            <p className="truncate text-xs text-slate-500">{product.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {getCategoryName(product.category)}
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-900 tabular-nums">
                        {formatMoney(product.price)}
                      </td>
                      <td className="px-5 py-3 text-slate-600 tabular-nums">
                        {product.quantity ?? 0} ta
                      </td>
                      <td className="px-5 py-3">
                        <BoolBadge active={product.isActive !== false} />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(product)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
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
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot qo‘shish'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Mahsulot nomi *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Masalan: Lavash pishloqli"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Kategoriya *
              </label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              >
                <option value="">Tanlang...</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Narxi (so‘m) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="any"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                placeholder="35000"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Soni (qoldiq) *
              </label>
              <input
                type="number"
                required
                min="0"
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                placeholder="50"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 accent-indigo-600"
                />
                <span className="text-sm font-medium text-slate-700">Sotuvda faol</span>
              </label>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Tavsif *</label>
              <span className="text-xs text-slate-400 tabular-nums">
                {form.description.length} / 300
              </span>
            </div>
            <textarea
              required
              rows={3}
              maxLength={300}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Mahsulot tarkibi va qisqacha ma'lumot..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          {/* Images */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                Rasmlar ({totalImageCount}/5)
              </label>
              <span className="text-xs text-slate-400">JPEG, PNG, WEBP • max 5MB</span>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {existingImages.map((img) => (
                <div
                  key={img.filename}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                >
                  <img
                    src={getAssetUrl(img.url)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={removingImg === img.filename}
                    onClick={() => handleRemoveExistingImage(img.filename)}
                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
                    title="Rasmni o'chirish"
                  >
                    {removingImg === img.filename ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <X className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}

              {newPreviews.map((item, idx) => (
                <div
                  key={item.url}
                  className="relative aspect-square overflow-hidden rounded-xl border border-indigo-300 bg-indigo-50"
                >
                  <img src={item.url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setNewFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white transition hover:bg-rose-600"
                    title="Olib tashlash"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <span className="absolute bottom-1 left-1 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    Yangi
                  </span>
                </div>
              ))}

              {totalImageCount < 5 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 text-slate-400 transition hover:border-indigo-400 hover:bg-indigo-50/50 hover:text-indigo-600"
                >
                  <ImagePlus className="h-5 w-5" />
                  <span className="text-[11px] font-medium">Qo‘shish</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files)
                e.target.value = ''
              }}
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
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
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Saqlash' : 'Yaratish'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Mahsulotni o‘chirish"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" mahsulotini va uning barcha rasmlarini o'chirishni tasdiqlaysizmi?`
            : ''
        }
        confirmLabel="O‘chirish"
      />
    </div>
  )
}
