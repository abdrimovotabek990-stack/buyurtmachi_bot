import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Banknote,
  Users,
  Truck,
  Package,
  ArrowRight,
  RefreshCw,
  FolderKanban,
  AlertCircle,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { api } from '../lib/api'
import {
  formatDate,
  formatMoney,
  getFullName,
  ORDER_STATUSES,
  shortId,
  STATUS_META,
} from '../lib/format'
import { OrderStatusBadge } from '../components/StatusBadge'

function StatCard({ label, value, sub, icon: Icon, accent }) {
  const accents = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    sky: 'bg-sky-50 text-sky-600',
    amber: 'bg-amber-50 text-amber-600',
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accents[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState({
    orders: [],
    totalOrders: 0,
    products: [],
    categories: [],
    totalUsers: 0,
    blockedUsers: 0,
    couriers: [],
    totalCouriers: 0,
  })

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [ordersRes, productsRes, categoriesRes, usersRes, blockedRes, couriersRes] =
        await Promise.all([
          api.getOrders({ page: 1, limit: 50 }),
          api.getProducts(),
          api.getCategories(),
          api.getUsers({ page: 1, limit: 1 }),
          api.getUsers({ page: 1, limit: 1, isBlocked: true }),
          api.getCouriers({ page: 1, limit: 50 }),
        ])

      setData({
        orders: ordersRes?.data?.orders || [],
        totalOrders: ordersRes?.data?.meta?.totalOrder ?? 0,
        products: productsRes?.data || [],
        categories: categoriesRes?.data || [],
        totalUsers: usersRes?.data?.meta?.totalUsers ?? 0,
        blockedUsers: blockedRes?.data?.meta?.totalUsers ?? 0,
        couriers: couriersRes?.data?.couriers || [],
        totalCouriers: couriersRes?.data?.meta?.totalCourier ?? 0,
      })
    } catch (err) {
      setError(err.message || "Ma'lumotlarni yuklashda xatolik yuz berdi")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const metrics = useMemo(() => {
    const validOrders = data.orders.filter((o) => o.status !== 'Bekor qilindi')
    const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0)
    const deliveredCount = data.orders.filter((o) => o.status === 'Yetkazildi').length
    const newCount = data.orders.filter((o) => o.status === 'Yangi').length
    const connectedCouriers = data.couriers.filter((c) => c.telegramId && !c.isBlocked).length
    const activeProducts = data.products.filter((p) => p.isActive !== false).length

    const statusCounts = ORDER_STATUSES.map((status) => ({
      name: status,
      value: data.orders.filter((o) => o.status === status).length,
      color: STATUS_META[status]?.chart || '#94a3b8',
    })).filter((s) => s.value > 0)

    // Group revenue by last 7 days
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() - i)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      const label = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`
      days.push({ key, label, summa: 0, soni: 0 })
    }
    const dayMap = new Map(days.map((x) => [x.key, x]))
    validOrders.forEach((o) => {
      const d = new Date(o.createdAt || o.orderedAt)
      if (Number.isNaN(d.getTime())) return
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      const bucket = dayMap.get(key)
      if (bucket) {
        bucket.summa += Number(o.totalAmount) || 0
        bucket.soni += 1
      }
    })

    return {
      totalRevenue,
      deliveredCount,
      newCount,
      connectedCouriers,
      activeProducts,
      statusCounts,
      revenueByDay: days,
    }
  }, [data])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70 lg:col-span-2" />
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-700">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 shadow-xs ring-1 ring-rose-200 transition hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Qayta urinish
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Jami tushum"
          value={formatMoney(metrics.totalRevenue)}
          sub={`Oxirgi ${data.orders.length} ta buyurtmadan (bekor qilinmagan)`}
          icon={Banknote}
          accent="emerald"
        />
        <StatCard
          label="Buyurtmalar"
          value={data.totalOrders.toLocaleString('uz-UZ')}
          sub={`${metrics.newCount} ta yangi • ${metrics.deliveredCount} ta yetkazilgan`}
          icon={ShoppingBag}
          accent="indigo"
        />
        <StatCard
          label="Mijozlar"
          value={data.totalUsers.toLocaleString('uz-UZ')}
          sub={`${data.blockedUsers} ta bloklangan`}
          icon={Users}
          accent="sky"
        />
        <StatCard
          label="Dastavkachilar"
          value={data.totalCouriers.toLocaleString('uz-UZ')}
          sub={`${metrics.connectedCouriers} ta Telegramga ulangan`}
          icon={Truck}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">So‘nggi 7 kunlik tushum</h2>
              <p className="text-xs text-slate-500">Kunlik buyurtmalar summasi (so‘m)</p>
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Yangilash
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.revenueByDay} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
                />
                <Tooltip
                  formatter={(value) => [formatMoney(value), 'Tushum']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="summa" fill="#4f46e5" radius={[8, 8, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Holatlar bo‘yicha</h2>
          <p className="text-xs text-slate-500">Oxirgi buyurtmalar taqsimoti</p>

          {metrics.statusCounts.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
              Hozircha buyurtmalar yo‘q
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.statusCounts}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {metrics.statusCounts.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {metrics.statusCounts.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Grid: Recent Orders + Quick Summary */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Oxirgi buyurtmalar</h2>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Barchasi
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.orders.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">
              Hozircha buyurtmalar mavjud emas
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-xs font-medium uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">ID</th>
                    <th className="px-5 py-3">Mijoz</th>
                    <th className="px-5 py-3">Summa</th>
                    <th className="px-5 py-3">Holat</th>
                    <th className="px-5 py-3">Sana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.orders.slice(0, 6).map((order) => (
                    <tr key={order._id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">
                        {shortId(order._id)}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {getFullName(order.user)}
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-900 tabular-nums">
                        {formatMoney(order.totalAmount)}
                      </td>
                      <td className="px-5 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500 tabular-nums">
                        {formatDate(order.createdAt || order.orderedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">Katalog qisqacha</h2>
            <div className="mt-4 space-y-3">
              <Link
                to="/products"
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 transition hover:border-indigo-200 hover:bg-indigo-50/50"
              >
                <div className="flex items-center gap-3">
                  <Package className="h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Mahsulotlar</p>
                    <p className="text-xs text-slate-500">{metrics.activeProducts} ta faol</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-slate-900 tabular-nums">
                  {data.products.length}
                </span>
              </Link>

              <Link
                to="/categories"
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 transition hover:border-indigo-200 hover:bg-indigo-50/50"
              >
                <div className="flex items-center gap-3">
                  <FolderKanban className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Kategoriyalar</p>
                    <p className="text-xs text-slate-500">Barcha bo‘limlar</p>
                  </div>
                </div>
                <span className="text-lg font-bold text-slate-900 tabular-nums">
                  {data.categories.length}
                </span>
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 text-white shadow-sm">
            <h3 className="text-sm font-semibold">Tezkor harakatlar</h3>
            <p className="mt-1 text-xs text-indigo-100">
              Yangi mahsulot yoki dastavkachi qo‘shish uchun bosing
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/products"
                className="inline-flex items-center justify-between rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold transition hover:bg-white/25"
              >
                Mahsulotlarni boshqarish
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/couriers"
                className="inline-flex items-center justify-between rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold transition hover:bg-white/25"
              >
                Dastavkachilarni boshqarish
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
