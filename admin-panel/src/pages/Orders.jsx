import { useCallback, useEffect, useState } from 'react'
import {
  ShoppingBag,
  Eye,
  MapPin,
  Phone,
  Truck,
  User,
  Loader2,
  RefreshCw,
  ExternalLink,
  AlertCircle,
} from 'lucide-react'
import { api } from '../lib/api'
import {
  formatDate,
  formatMoney,
  getAssetUrl,
  getFullName,
  getLocationInfo,
  ORDER_STATUSES,
  shortId,
} from '../lib/format'
import { useToast } from '../context/ToastContext'
import { OrderStatusBadge } from '../components/StatusBadge'
import { Pagination } from '../components/Pagination'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'

export default function Orders() {
  const toast = useToast()
  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, totalOrder: 0 })
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const [couriers, setCouriers] = useState([])
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [nextStatus, setNextStatus] = useState('')
  const [selectedCourierId, setSelectedCourierId] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [assigningCourier, setAssigningCourier] = useState(false)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getOrders({ page, limit: 10, status: statusFilter })
      setOrders(res?.data?.orders || [])
      setMeta(res?.data?.meta || { page: 1, totalPages: 1, totalOrder: 0 })
    } catch (err) {
      toast.error(err.message || 'Buyurtmalarni yuklashda xatolik')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, toast])

  const loadCouriers = useCallback(async () => {
    try {
      const res = await api.getCouriers({ page: 1, limit: 50, isBlocked: false })
      setCouriers(res?.data?.couriers || [])
    } catch {
      // silent
    }
  }, [])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  useEffect(() => {
    loadCouriers()
  }, [loadCouriers])

  const openOrder = async (order) => {
    setSelectedOrder(order)
    setNextStatus(order.status || 'Yangi')
    setSelectedCourierId(order.courier?._id || '')
    try {
      const res = await api.getOrder(order._id)
      if (res?.data) {
        setSelectedOrder(res.data)
        setNextStatus(res.data.status || 'Yangi')
        setSelectedCourierId(res.data.courier?._id || '')
      }
    } catch {
      // keep summary order
    }
  }

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !nextStatus) return
    setUpdatingStatus(true)
    try {
      const res = await api.updateOrderStatus(selectedOrder._id, nextStatus)
      const updated = res?.data || { ...selectedOrder, status: nextStatus }
      setSelectedOrder(updated)
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)))
      toast.success('Buyurtma holati yangilandi')
    } catch (err) {
      toast.error(err.message || 'Holatni yangilashda xatolik')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleAssignCourier = async () => {
    if (!selectedOrder || !selectedCourierId) {
      toast.error('Dastavkachini tanlang')
      return
    }
    setAssigningCourier(true)
    try {
      const res = await api.assignCourier(selectedOrder._id, selectedCourierId)
      const updated = res?.data
      if (updated) {
        setSelectedOrder(updated)
        setNextStatus(updated.status)
        setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)))
      }
      toast.success('Dastavkachi buyurtmaga biriktirildi')
    } catch (err) {
      toast.error(err.message || 'Dastavkachi biriktirishda xatolik')
    } finally {
      setAssigningCourier(false)
    }
  }

  const connectedCouriers = couriers.filter((c) => Boolean(c.telegramId))

  return (
    <div className="space-y-5">
      {/* Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPage(1)
              setStatusFilter('')
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              statusFilter === ''
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Barchasi
          </button>
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setPage(1)
                setStatusFilter(st)
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Yangilash
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Buyurtmalar topilmadi"
            description="Tanlangan holat bo‘yicha hozircha buyurtmalar mavjud emas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Mijoz</th>
                  <th className="px-5 py-3.5">Mahsulotlar</th>
                  <th className="px-5 py-3.5">Summa</th>
                  <th className="px-5 py-3.5">Dastavkachi</th>
                  <th className="px-5 py-3.5">Holat</th>
                  <th className="px-5 py-3.5">Sana</th>
                  <th className="px-5 py-3.5 text-right">Batafsil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr
                    key={order._id}
                    onClick={() => openOrder(order)}
                    className="cursor-pointer transition hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-700">
                      {shortId(order._id)}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{getFullName(order.user)}</p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {order.user?.phoneNumber || '—'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                      {order.items?.length || 0} xil mahsulot
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                      {formatMoney(order.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {order.courier ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          <Truck className="h-3.5 w-3.5 text-indigo-500" />
                          {getFullName(order.courier)}
                        </span>
                      ) : (
                        <span className="text-slate-400">Biriktirilmagan</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 tabular-nums">
                      {formatDate(order.createdAt || order.orderedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          openOrder(order)
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ko‘rish
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          totalItems={meta.totalOrder}
          itemLabel="ta buyurtma"
          onChange={setPage}
        />
      </div>

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Buyurtma ${shortId(selectedOrder._id)}` : ''}
        subtitle={
          selectedOrder
            ? `Yaratilgan: ${formatDate(selectedOrder.createdAt || selectedOrder.orderedAt)}`
            : ''
        }
        size="lg"
      >
        {selectedOrder && (() => {
          const loc = getLocationInfo(selectedOrder.location)
          const canAssign = selectedOrder.status === 'Tasdiqlandi'

          return (
            <div className="space-y-5">
              {/* Header Info Cards */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <User className="h-3.5 w-3.5" />
                    Mijoz ma’lumotlari
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {getFullName(selectedOrder.user)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {selectedOrder.user?.phoneNumber || '—'}
                  </p>
                  {selectedOrder.user?.telegramId && (
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      TG: {selectedOrder.user.telegramId}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    Manzil / Lokatsiya
                  </div>
                  <p className="text-sm font-medium text-slate-800">{loc.text}</p>
                  {loc.mapUrl && (
                    <a
                      href={loc.mapUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Google Xaritada ochish
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Status & Courier Actions */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Buyurtma holati
                    </p>
                    <OrderStatusBadge status={selectedOrder.status} />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={updatingStatus || nextStatus === selectedOrder.status}
                      onClick={handleUpdateStatus}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {updatingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Saqlash
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Dastavkachi biriktirish
                  </p>
                  {selectedOrder.courier && (
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <Truck className="h-3.5 w-3.5" />
                      Hozirgi: {getFullName(selectedOrder.courier)} (
                      {selectedOrder.courier.phoneNumber})
                    </p>
                  )}
                  {canAssign ? (
                    <div className="flex gap-2">
                      <select
                        value={selectedCourierId}
                        onChange={(e) => setSelectedCourierId(e.target.value)}
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                      >
                        <option value="">Dastavkachi tanlang...</option>
                        {connectedCouriers.map((c) => (
                          <option key={c._id} value={c._id}>
                            {getFullName(c)} ({c.phoneNumber})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={assigningCourier || !selectedCourierId}
                        onClick={handleAssignCourier}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {assigningCourier && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Biriktirish
                      </button>
                    </div>
                  ) : (
                    <p className="flex items-start gap-1.5 text-xs text-slate-500">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      Dastavkachi faqat &ldquo;Tasdiqlandi&rdquo; holatidagi buyurtmaga biriktiriladi.
                    </p>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Buyurtma tarkibi
                </div>
                <div className="divide-y divide-slate-100">
                  {(selectedOrder.items || []).map((item, idx) => {
                    const img = item.product?.images?.[0]?.url
                      ? getAssetUrl(item.product.images[0].url)
                      : ''
                    const name = item.name || item.product?.title || 'Mahsulot'
                    return (
                      <div key={idx} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-3">
                          {img && (
                            <img
                              src={img}
                              alt={name}
                              className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200"
                            />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{name}</p>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {item.quantity} × {formatMoney(item.price)}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-slate-900 tabular-nums">
                          {formatMoney(item.subtotal ?? item.price * item.quantity)}
                        </p>
                      </div>
                    )
                  })}
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3">
                  <span className="text-sm font-semibold text-slate-700">Jami summa</span>
                  <span className="text-lg font-bold text-indigo-700 tabular-nums">
                    {formatMoney(selectedOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}
