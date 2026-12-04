import { apiClient, ApiError } from './apiClient'

export const STRAPI_MAX_PAGE_SIZE = 100

/**
 * Shared Strapi v5 collection helper for { data, meta } envelopes and documentId routes.
 */
export function createStrapiCollection(endpoint, mapItem) {
  const list = async (query = {}, options = {}) => {
    const response = await apiClient.get(endpoint, { ...options, query })
    const rawItems = Array.isArray(response?.data) ? response.data : []
    return {
      items: rawItems.map(mapItem).filter(Boolean),
      pagination: response?.meta?.pagination || null,
    }
  }

  /**
   * Fetches all pages sequentially within Strapi's maxLimit (100) so strictParams never rejects.
   */
  const listAll = async (query = {}, options = {}) => {
    const requestedSize = Number(query?.pagination?.pageSize)
    const pageSize =
      Number.isFinite(requestedSize) && requestedSize >= 1
        ? Math.min(STRAPI_MAX_PAGE_SIZE, requestedSize)
        : STRAPI_MAX_PAGE_SIZE

    const first = await list(
      {
        ...query,
        pagination: { ...(query.pagination || {}), page: 1, pageSize },
      },
      options
    )

    const pageCount = first.pagination?.pageCount || 1
    if (pageCount <= 1) {
      return first.items
    }

    const allItems = [...first.items]
    for (let page = 2; page <= pageCount; page += 1) {
      const next = await list(
        {
          ...query,
          pagination: { ...(query.pagination || {}), page, pageSize },
        },
        options
      )
      allItems.push(...next.items)
    }

    return allItems
  }

  return {
    list,
    listAll,

    async getById(documentId, query = { populate: '*' }, options = {}) {
      if (!documentId) {
        throw new ApiError('Record identifier is required.', { status: 400, code: 'VALIDATION_ERROR' })
      }
      const response = await apiClient.get(`${endpoint}/${encodeURIComponent(documentId)}`, {
        ...options,
        query,
      })
      return mapItem(response?.data)
    },

    async create(payload, query = { populate: '*' }, options = {}) {
      const response = await apiClient.post(endpoint, { data: payload }, { ...options, query })
      return mapItem(response?.data)
    },

    async update(documentId, payload, query = { populate: '*' }, options = {}) {
      if (!documentId) {
        throw new ApiError('Record identifier is required.', { status: 400, code: 'VALIDATION_ERROR' })
      }
      const response = await apiClient.put(
        `${endpoint}/${encodeURIComponent(documentId)}`,
        { data: payload },
        { ...options, query }
      )
      return mapItem(response?.data)
    },

    async remove(documentId, options = {}) {
      if (!documentId) {
        throw new ApiError('Record identifier is required.', { status: 400, code: 'VALIDATION_ERROR' })
      }
      await apiClient.delete(`${endpoint}/${encodeURIComponent(documentId)}`, options)
      return true
    },
  }
}
