import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/env'

const SESSION_TOKEN_KEY = 'tailorfit_auth_jwt'
const SESSION_USER_KEY = 'tailorfit_auth_user'

let memoryToken = null

/**
 * Normalized API error returned by all service calls.
 */
export class ApiError extends Error {
  constructor(
    message,
    { status = 0, details = null, fieldErrors = null, code = 'API_ERROR', cause = null } = {}
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.fieldErrors = fieldErrors
    this.code = code
    this.cause = cause
  }

  get isAuthError() {
    return this.status === 401 || this.status === 403
  }

  get isNotFound() {
    return this.status === 404
  }

  get isTimeout() {
    return this.code === 'TIMEOUT'
  }

  get isAborted() {
    return this.code === 'ABORTED'
  }

  get isNetworkError() {
    return this.code === 'NETWORK_ERROR'
  }
}

/**
 * Safe session-scoped token store (kept in memory + sessionStorage, never localStorage).
 */
export const tokenStore = {
  get() {
    if (memoryToken) return memoryToken
    try {
      const stored = sessionStorage.getItem(SESSION_TOKEN_KEY)
      if (stored) memoryToken = stored
      return stored
    } catch {
      return null
    }
  },

  set(token) {
    memoryToken = token || null
    try {
      if (token) {
        sessionStorage.setItem(SESSION_TOKEN_KEY, token)
      } else {
        sessionStorage.removeItem(SESSION_TOKEN_KEY)
      }
    } catch {
      // Ignore storage access restrictions
    }
  },

  getUser() {
    try {
      const raw = sessionStorage.getItem(SESSION_USER_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },

  setUser(user) {
    try {
      if (user) {
        sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user))
      } else {
        sessionStorage.removeItem(SESSION_USER_KEY)
      }
    } catch {
      // Ignore storage access restrictions
    }
  },

  clear() {
    memoryToken = null
    try {
      sessionStorage.removeItem(SESSION_TOKEN_KEY)
      sessionStorage.removeItem(SESSION_USER_KEY)
    } catch {
      // Ignore storage access restrictions
    }
  },
}

let unauthorizedHandler = null
let networkStatusHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

export function setNetworkStatusHandler(handler) {
  networkStatusHandler = typeof handler === 'function' ? handler : null
}

/**
 * Serializes nested Strapi query objects (populate, filters, sort, pagination) cleanly.
 */
export function buildStrapiQuery(params = {}) {
  const searchParams = new URLSearchParams()

  const appendParam = (prefix, value) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        appendParam(`${prefix}[${index}]`, item)
      })
      return
    }
    if (typeof value === 'object') {
      Object.entries(value).forEach(([k, v]) => {
        appendParam(`${prefix}[${k}]`, v)
      })
      return
    }
    searchParams.append(prefix, String(value))
  }

  Object.entries(params).forEach(([key, value]) => {
    appendParam(key, value)
  })

  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

function buildUrl(path, query) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const qs = typeof query === 'string' ? query : buildStrapiQuery(query)
  return `${API_BASE_URL}${normalizedPath}${qs}`
}

function extractStrapiFieldErrors(payload) {
  const errorsList = payload?.error?.details?.errors
  if (!Array.isArray(errorsList) || errorsList.length === 0) return null
  const map = {}
  for (const entry of errorsList) {
    const key = Array.isArray(entry?.path) && entry.path.length > 0 ? entry.path.join('.') : '_form'
    if (entry?.message && !map[key]) {
      map[key] = entry.message
    }
  }
  return Object.keys(map).length > 0 ? map : null
}
function extractStrapiErrorMessage(payload, status) {
  if (!payload || typeof payload !== 'object') {
    return status ? `Request failed with status ${status}` : 'Request failed'
  }
  const err = payload.error || payload
  if (Array.isArray(err?.details?.errors) && err.details.errors.length > 0) {
    return err.details.errors.map((e) => e.message).filter(Boolean).join(', ')
  }
  if (typeof err?.message === 'string' && err.message.trim()) {
    return err.message.trim()
  }
  return status ? `Request failed with status ${status}` : 'Request failed'
}

/**
 * Core HTTP request helper with timeout, cancellation, auth injection, and Strapi error parsing.
 */
async function request(path, options = {}) {
  const {
    method = 'GET',
    query,
    body,
    headers: customHeaders = {},
    signal: callerSignal,
    timeoutMs = REQUEST_TIMEOUT_MS,
    skipAuth = false,
  } = options

  const controller = new AbortController()
  let timedOut = false
  let callerAborted = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const onCallerAbort = () => {
    callerAborted = true
    controller.abort()
  }

  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timeoutId)
      throw new ApiError('Request cancelled', { code: 'ABORTED' })
    }
    callerSignal.addEventListener('abort', onCallerAbort, { once: true })
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  }

  if (!isFormData && body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (!skipAuth) {
    const token = tokenStore.get()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers,
      credentials: 'include',
      signal: controller.signal,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    })

    const contentType = response.headers.get('content-type') || ''
    let parsedPayload = null

    if (response.status !== 204) {
      if (contentType.includes('application/json')) {
        parsedPayload = await response.json().catch(() => null)
      } else {
        const text = await response.text().catch(() => '')
        parsedPayload = text ? { message: text } : null
      }
    }

    const isGatewayDown = response.status >= 502 && response.status <= 504
    networkStatusHandler?.(!isGatewayDown)

    if (!response.ok) {
      if (response.status === 401) {
        tokenStore.clear()
        unauthorizedHandler?.()
      }
      throw new ApiError(extractStrapiErrorMessage(parsedPayload, response.status), {
        status: response.status,
        details: parsedPayload?.error?.details || null,
        fieldErrors: extractStrapiFieldErrors(parsedPayload),
        code: response.status === 401 ? 'UNAUTHORIZED' : 'HTTP_ERROR',
      })
    }

    return parsedPayload
  } catch (err) {
    if (err instanceof ApiError) throw err

    if (err?.name === 'AbortError') {
      if (timedOut) {
        networkStatusHandler?.(false)
        throw new ApiError('Server request timed out. Please try again.', {
          code: 'TIMEOUT',
          cause: err,
        })
      }
      if (callerAborted) {
        throw new ApiError('Request was cancelled.', { code: 'ABORTED', cause: err })
      }
    }

    networkStatusHandler?.(false)
    throw new ApiError('Unable to reach the Atelier backend server.', {
      code: 'NETWORK_ERROR',
      cause: err,
    })
  } finally {
    clearTimeout(timeoutId)
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort)
    }
  }
}

export const apiClient = {
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
  upload: (path, formData, options = {}) =>
    request(path, { ...options, method: 'POST', body: formData }),
}
