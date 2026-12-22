import { useCallback, useEffect, useState } from 'react'
import { Users as UsersIcon, Search, MapPin, ShieldBan, ShieldCheck, Phone } from 'lucide-react'
import { api } from '../lib/api'
import { formatDate, getFullName, getInitials, getLocationInfo } from '../lib/format'
import { useToast } from '../context/ToastContext'
import { BoolBadge } from '../components/StatusBadge'
import { Pagination } from '../components/Pagination'
import { EmptyState } from '../components/EmptyState'
import { ConfirmDialog } from '../components/Modal'

export default function Users() {
  const toast = useToast()
  const [users, setUsers] = useState([])
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalUsers: 0 })
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [blockFilter, setBlockFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const [confirmUser, setConfirmUser] = useState(null)
  const [toggling, setToggling] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1)
      setSearch(searchInput)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getUsers({
        page,
        limit: 10,
        search,
        isBlocked: blockFilter,
      })
      setUsers(res?.data?.users || [])
      setMeta(res?.data?.meta || { page: 1, totalPages: 1, totalUsers: 0 })
    } catch (err) {
      toast.error(err.message || 'Mijozlarni yuklashda xatolik')
    } finally {
      setLoading(false)
    }
  }, [page, search, blockFilter, toast])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const handleToggleBlock = async () => {
    if (!confirmUser) return
    setToggling(true)
    try {
      if (confirmUser.isBlocked) {
        await api.unblockUser(confirmUser.telegramId)
        toast.success('Mijoz blokdan chiqarildi')
      } else {
        await api.blockUser(confirmUser.telegramId)
        toast.success('Mijoz bloklandi')
      }
      setConfirmUser(null)
      await loadUsers()
    } catch (err) {
      toast.error(err.message || 'Holatni o‘zgartirishda xatolik')
    } finally {
      setToggling(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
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

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="Mijozlar topilmadi"
            description="Qidiruv shartlarini o‘zgartirib ko‘ring."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Mijoz</th>
                  <th className="px-5 py-3.5">Telefon</th>
                  <th className="px-5 py-3.5">Telegram ID</th>
                  <th className="px-5 py-3.5">Lokatsiya</th>
                  <th className="px-5 py-3.5">Holat</th>
                  <th className="px-5 py-3.5">Qo‘shilgan</th>
                  <th className="px-5 py-3.5 text-right">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const loc = getLocationInfo(u.location)
                  return (
                    <tr key={u._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                            {getInitials(u.firstname, u.lastname)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{getFullName(u)}</p>
                            <p className="text-xs text-slate-400">
                              {u.isRegister ? "Ro'yxatdan o'tgan" : "To'liq emas"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {u.phoneNumber || '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                        {u.telegramId || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {loc.mapUrl ? (
                          <a
                            href={loc.mapUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            Xaritada
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <BoolBadge
                          active={!u.isBlocked}
                          trueLabel="Faol"
                          falseLabel="Bloklangan"
                          trueTone="emerald"
                          falseTone="rose"
                        />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={!u.telegramId}
                          onClick={() => setConfirmUser(u)}
                          title={!u.telegramId ? 'Telegram ID mavjud emas' : undefined}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                            u.isBlocked
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {u.isBlocked ? (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Ochish
                            </>
                          ) : (
                            <>
                              <ShieldBan className="h-3.5 w-3.5" />
                              Bloklash
                            </>
                          )}
                        </button>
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
          totalItems={meta.totalUsers}
          itemLabel="ta mijoz"
          onChange={setPage}
        />
      </div>

      <ConfirmDialog
        open={Boolean(confirmUser)}
        onClose={() => setConfirmUser(null)}
        onConfirm={handleToggleBlock}
        loading={toggling}
        variant={confirmUser?.isBlocked ? 'primary' : 'danger'}
        title={confirmUser?.isBlocked ? 'Mijozni blokdan chiqarish' : 'Mijozni bloklash'}
        description={
          confirmUser
            ? confirmUser.isBlocked
              ? `${getFullName(confirmUser)} yana botdan foydalana oladi va buyurtma bera oladi.`
              : `${getFullName(confirmUser)} bloklangandan keyin buyurtma bera olmaydi.`
            : ''
        }
        confirmLabel={confirmUser?.isBlocked ? 'Blokdan chiqarish' : 'Bloklash'}
      />
    </div>
  )
}
