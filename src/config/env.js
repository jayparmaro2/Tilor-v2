/**
 * Centralized environment & media URL configuration for the TailorFit frontend.
 */

const FALLBACK_DEV_API_URL = import.meta.env.DEV ? 'http://localhost:1337' : ''
const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL || FALLBACK_DEV_API_URL)
  .trim()
  .replace(/\/+$/, '')

/**
 * Validates that an external API base URL uses http(s), falling back to relative origin.
 */
function normalizeApiBaseUrl(rawUrl) {
  if (!rawUrl) return ''
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return rawUrl
    }
  } catch {
    // Ignore malformed base URL and fall back to same-origin
  }
  return ''
}

export const API_BASE_URL = normalizeApiBaseUrl(RAW_BASE_URL)

const rawTimeout = Number(import.meta.env.VITE_REQUEST_TIMEOUT_MS)
export const REQUEST_TIMEOUT_MS =
  Number.isFinite(rawTimeout) && rawTimeout >= 1000 ? rawTimeout : 15000

/**
 * Mirrors backend config/plugins.js upload security restrictions (images without SVG).
 */
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
])

export const MAX_UPLOAD_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB per file
export const MAX_UPLOAD_FILES_PER_REQUEST = 10

/**
 * Resolves a Strapi media URL (relative /uploads/... or absolute R2/CDN URL)
 * while rejecting unsafe URL protocols such as javascript: or data:text/html.
 */
export function resolveMediaUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return ''
  const trimmed = rawUrl.trim()
  if (!trimmed) return ''

  if (trimmed.startsWith('/')) {
    return API_BASE_URL ? `${API_BASE_URL}${trimmed}` : trimmed
  }

  if (/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(trimmed)) {
    return trimmed
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    return ''
  }

  return ''
}
