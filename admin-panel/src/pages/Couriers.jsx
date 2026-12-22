import { useCallback, useEffect, useState } from 'react'
import {
  Truck,
  Plus,
  Search,
  Pencil,
  Trash2,
  ShieldBan,
  ShieldCheck,
  Phone,
  Loader2,
  Wifi,
  WifiOff,
  BadgeCheck,
} from 'lucide-react'
import { api } from '../lib/api'
import { getFullName, getInitials } from '../lib/format'
import { useToast } from '../context/ToastContext'
import { BoolBadge } from '../components/StatusBadge'
import { Pagination } from '../components/Pagination'
import { EmptyState } from '../components/EmptyState'
import { Modal, ConfirmDialog } from '../components/Modal'

const INITIAL_FORM = {
  firstname: '',
  lastname: '',
  phoneNumber: '+998',
  personalId: '',
}

export default function Couriers() {
  const toast = useToast()
  const [couriers, setCouriers] = useState([])
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalCourier: 0 })
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [blockFilter, setBlockFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(INITIAL_FORM)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const [blockTarget, setBlockTarget] = useState(null)
  const [toggling, setToggling] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      setSearch(searchInput)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadCouriers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getCouriers({
        page,
        limit: 10,
        search,
        isBlocked: blockFilter,
      })
      setCouriers(res?.data?.couriers || [])
      setMeta(res?.data?.meta || { page: 1, totalPages: 1, totalCourier: 0 })
    } catch (err) {
      toast.error(err.message || 'Dastavkachilarni yuklashda xatolik')
    } finally {
      setLoading(false)
    }
  }, [page, search, blockFilter, toast])

  useEffect(() => {
    loadCouriers()
  }, [loadCouriers])

  const openCreate = () => {
    setEditing(null)
    setForm(INITIAL_FORM)
    setModalOpen(true)
  }

  const openEdit = (courier) => {
    setEditing(courier)
    setForm({
      firstname: courier.firstname || '',
      lastname: courier.lastname || '',
      phoneNumber: courier.phoneNumber || '',
      personalId: courier.personalId || '',
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const payload = {
      firstname: form.firstname.trim(),
      lastname: form.lastname.trim(),
      phoneNumber: form.phoneNumber.trim(),
      personalId: form.personalId.trim(),
    }

    if (payload.firstname.length < 2) {
      toast.error('Ism kamida 2 ta belgidan iborat bo‘lishi kerak')
      return
    }
    if (!/^\+?[0-9]{9,15}$/.test(payload.phoneNumber)) {
      toast.error('Telefon raqami noto‘g‘ri formatda (masalan: +998901234567)')
      return
    }
    if (payload.personalId.length < 3) {
      toast.error('Shaxsiy ID kamida 3 ta belgidan iborat bo‘lishi kerak')
      return
    }

    setSaving(true)
    try {
      if (editing) {
        await api.editCourier(editing._id, payload)
        toast.success('Dastavkachi ma’lumotlari yangilandi')
      } else {
        await api.addCourier(payload)
        toast.success('Yangi dastavkachi qo‘shildi')
      }
      setModalOpen(false)
      await loadCouriers()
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
      await api.deleteCourier(deleteTarget._id)
      toast.success("Dastavkachi o'chirildi")
      setDeleteTarget(null)
      await loadCouriers()
    } catch (err) {
      toast.error(err.message || "O'chirishda xatolik yuz berdi")
    } finally {
      setDeleting(false)
    }
  }

  const handleToggleBlock = async () => {
    if (!blockTarget) return
    setToggling(true)
    try {
      if (blockTarget.isBlocked) {
        await api.unblockCourier(blockTarget.telegramId)
        toast.success('Dastavkachi blokdan chiqarildi')
      } else {
        await api.blockCourier(blockTarget.telegramId)
        toast.success('Dastavkachi bloklandi')
      }
      setBlockTarget(null)
      await loadCouriers()
    } catch (err) {
      toast.error(err.message || 'Holatni o‘zgartirishda xatolik')
    } finally {
      setToggling(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-xs sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ism, telefon yoki Telegram ID..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-4 pl-10 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {[
              { value: '', label: 'Barchasi' },
              { value: 'false', label: 'Faol' },
              { value: 'true', label: 'Bloklangan' },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setPage(1)
                  setBlockFilter(tab.value)
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  blockFilter === tab.value
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Dastavkachi qo‘shish
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : couriers.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="Dastavkachilar topilmadi"
            description="Buyurtmalarni yetkazib berish uchun dastavkachi qo‘shing."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Dastavkachi qo‘shish
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Dastavkachi</th>
                  <th className="px-5 py-3.5">Telefon</th>
                  <th className="px-5 py-3.5">Shaxsiy ID</th>
                  <th className="px-5 py-3.5">Telegram</th>
                  <th className="px-5 py-3.5">Holat</th>
                  <th className="px-5 py-3.5 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {couriers.map((c) => {
                  const hasTg = Boolean(c.telegramId)
                  return (
                    <tr key={c._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                            {getInitials(c.firstname, c.lastname)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{getFullName(c)}</p>
                            <p className="text-xs text-slate-400">
                              {hasTg ? `TG: ${c.telegramId}` : 'Botga ulanmagan'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {c.phoneNumber}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                          <BadgeCheck className="h-3.5 w-3.5 text-indigo-500" />
                          {c.personalId}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {hasTg ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <Wifi className="h-3.5 w-3.5" />
                            {c.isConnected ? 'Ulangan' : 'Ro‘yxatda'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                            <WifiOff className="h-3.5 w-3.5" />
                            Ulanmagan
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <BoolBadge
                          active={!c.isBlocked}
                          trueLabel="Faol"
                          falseLabel="Bloklangan"
                          trueTone="emerald"
                          falseTone="rose"
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={!hasTg}
                            onClick={() => setBlockTarget(c)}
                            title={
                              !hasTg
                                ? 'Telegram botga ulanmagan dastavkachini bloklab bo‘lmaydi'
                                : c.isBlocked
                                  ? 'Blokdan chiqarish'
                                  : 'Bloklash'
                            }
                            className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-30 ${
                              c.isBlocked
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-amber-600 hover:bg-amber-50'
                            }`}
                          >
                            {c.isBlocked ? (
                              <ShieldCheck className="h-4 w-4" />
                            ) : (
                              <ShieldBan className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600"
                            title="Tahrirlash"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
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
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          totalItems={meta.totalCourier}
          itemLabel="ta dastavkachi"
          onChange={setPage}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Dastavkachini tahrirlash' : 'Yangi dastavkachi qo‘shish'}
        subtitle="Dastavkachi botga kirib telefon va Shaxsiy ID orqali ulanadi."
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Ism *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={50}
                value={form.firstname}
                onChange={(e) => setForm((f) => ({ ...f, firstname: e.target.value }))}
                placeholder="Ali"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Familiya</label>
              <input
                type="text"
                maxLength={50}
                value={form.lastname}
                onChange={(e) => setForm((f) => ({ ...f, lastname: e.target.value }))}
                placeholder="Valiyev"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Telefon raqam *
              </label>
              <input
                type="text"
                required
                value={form.phoneNumber}
                onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                placeholder="+998901234567"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Shaxsiy ID (Personal ID) *
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={50}
                value={form.personalId}
                onChange={(e) => setForm((f) => ({ ...f, personalId: e.target.value }))}
                placeholder="CUR-101"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              />
            </div>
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
              {editing ? 'Yangilash' : 'Qo‘shish'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Dastavkachini o‘chirish"
        description={
          deleteTarget
            ? `${getFullName(deleteTarget)} (${deleteTarget.personalId}) ni tizimdan o'chirishni tasdiqlaysizmi?`
            : ''
        }
        confirmLabel="O‘chirish"
      />

      <ConfirmDialog
        open={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        onConfirm={handleToggleBlock}
        loading={toggling}
        variant={blockTarget?.isBlocked ? 'primary' : 'danger'}
        title={blockTarget?.isBlocked ? 'Dastavkachini blokdan chiqarish' : 'Dastavkachini bloklash'}
        description={
          blockTarget
            ? blockTarget.isBlocked
              ? `${getFullName(blockTarget)} yana buyurtmalarni qabul qila oladi.`
              : `${getFullName(blockTarget)} bloklangandan keyin unga yangi buyurtma biriktirilmaydi.`
            : ''
        }
        confirmLabel={blockTarget?.isBlocked ? 'Blokdan chiqarish' : 'Bloklash'}
      />
    </div>
  )
}
