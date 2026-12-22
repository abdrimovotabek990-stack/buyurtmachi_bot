const API_BASE = import.meta.env.VITE_API_URL || ''

let refreshPromise = null

async function tryRefresh() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

function extractErrorMessage(data, status) {
  if (!data) return `So'rovda xatolik (${status})`
  if (Array.isArray(data.message)) return data.message.join(', ')
  if (typeof data.message === 'string' && data.message.trim()) return data.message
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(', ')
  }
  return `So'rovda xatolik (${status})`
}

export class ApiClientError extends Error {
  constructor(message, status, data) {
    super(message)
    this.status = status
    this.data = data
  }
}

export async function apiRequest(path, options = {}, retry = true) {
  const { body, headers = {}, ...rest } = options
  const isFormData = body instanceof FormData

  const fetchOptions = {
    ...rest,
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: isFormData ? body : JSON.stringify(body) } : {}),
  }

  const res = await fetch(`${API_BASE}${path}`, fetchOptions)

  const isAuthEndpoint =
    path.includes('/api/auth/login') ||
    path.includes('/api/auth/refresh') ||
    path.includes('/api/auth/logout')

  if (res.status === 401 && retry && !isAuthEndpoint) {
    const refreshed = await tryRefresh()
    if (refreshed) {
      return apiRequest(path, options, false)
    }
    window.dispatchEvent(new CustomEvent('auth:unauthorized'))
  }

  let data = null
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    data = await res.json().catch(() => null)
  }

  if (!res.ok) {
    throw new ApiClientError(extractErrorMessage(data, res.status), res.status, data)
  }

  return data
}

export const api = {
  // Auth
  login: (credentials) => apiRequest('/api/auth/login', { method: 'POST', body: credentials }),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/api/auth/me', { method: 'GET' }),

  // Categories
  getCategories: () => apiRequest('/api/categories/all'),
  createCategory: (name) => apiRequest('/api/categories/create', { method: 'POST', body: { name } }),
  updateCategory: (id, name) =>
    apiRequest(`/api/categories/update/${id}`, { method: 'PATCH', body: { name } }),
  deleteCategory: (id) => apiRequest(`/api/categories/delete/${id}`, { method: 'DELETE' }),

  // Products
  getProducts: () => apiRequest('/api/products/allproducts'),
  searchProducts: (searchTerm) =>
    apiRequest(`/api/products/search?searchTerm=${encodeURIComponent(searchTerm)}`),
  createProduct: (formData) =>
    apiRequest('/api/products/create', { method: 'POST', body: formData }),
  updateProduct: (id, formData) =>
    apiRequest(`/api/products/update/${id}`, { method: 'PATCH', body: formData }),
  deleteProduct: (id) => apiRequest(`/api/products/delete/${id}`, { method: 'DELETE' }),
  deleteProductImages: (id, removeImages) =>
    apiRequest(`/api/products/deleteimg/${id}`, { method: 'DELETE', body: { removeImages } }),

  // Users
  getUsers: ({ page = 1, limit = 10, search = '', isBlocked } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (search.trim()) params.set('search', search.trim())
    if (isBlocked !== undefined && isBlocked !== '') params.set('isBlocked', String(isBlocked))
    return apiRequest(`/api/users/getAll?${params.toString()}`)
  },
  blockUser: (telegramId) =>
    apiRequest(`/api/users/block/${encodeURIComponent(telegramId)}`, { method: 'PATCH' }),
  unblockUser: (telegramId) =>
    apiRequest(`/api/users/unblock/${encodeURIComponent(telegramId)}`, { method: 'PATCH' }),

  // Couriers
  getCouriers: ({ page = 1, limit = 10, search = '', isBlocked } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (search.trim()) params.set('search', search.trim())
    if (isBlocked !== undefined && isBlocked !== '') params.set('isBlocked', String(isBlocked))
    return apiRequest(`/api/courier?${params.toString()}`)
  },
  addCourier: (payload) => apiRequest('/api/courier/add', { method: 'POST', body: payload }),
  editCourier: (id, payload) =>
    apiRequest(`/api/courier/edit/${id}`, { method: 'PUT', body: payload }),
  deleteCourier: (id) => apiRequest(`/api/courier/delete/${id}`, { method: 'DELETE' }),
  blockCourier: (telegramId) =>
    apiRequest(`/api/courier/block/${encodeURIComponent(telegramId)}`, { method: 'PATCH' }),
  unblockCourier: (telegramId) =>
    apiRequest(`/api/courier/unblock/${encodeURIComponent(telegramId)}`, { method: 'PATCH' }),

  // Orders
  getOrders: ({ page = 1, limit = 10, status = '', userId = '', courierId = '' } = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (status) params.set('status', status)
    if (userId) params.set('userId', userId)
    if (courierId) params.set('courierId', courierId)
    return apiRequest(`/api/order/getAllOrder?${params.toString()}`)
  },
  getOrder: (id) => apiRequest(`/api/order/getOne/${id}`),
  updateOrderStatus: (id, status) =>
    apiRequest(`/api/order/edit-status/${id}`, { method: 'PUT', body: { status } }),
  assignCourier: (id, courierId) =>
    apiRequest(`/api/order/assign-courier/${id}`, { method: 'PUT', body: { courierId } }),
}
