import { ApiError } from './apiClient'
import { createStrapiCollection } from './strapiCollection'
import { mapStrapiCustomer, toStrapiCustomerPayload } from '../utils/mappers'
import { sanitizeText, validateCustomerInput } from '../utils/validators'

const collection = createStrapiCollection('/api/customers', mapStrapiCustomer)

function assertValidCustomer(input) {
  const { valid, errors, sanitized } = validateCustomerInput(input)
  if (!valid) {
    const firstMsg = Object.values(errors)[0] || 'Invalid customer details.'
    throw new ApiError(firstMsg, { status: 400, details: errors, code: 'VALIDATION_ERROR' })
  }
  return sanitized
}

export const customerService = {
  async listCustomers({ search = '', favoritesOnly = false, page = 1, pageSize = 100 } = {}, options = {}) {
    const filters = {}
    const cleanSearch = sanitizeText(search, 80)

    if (cleanSearch) {
      filters.$or = [
        { fullName: { $containsi: cleanSearch } },
        { phone: { $contains: cleanSearch } },
        { email: { $containsi: cleanSearch } },
      ]
    }
    if (favoritesOnly) {
      filters.isFavorite = { $eq: true }
    }

    return collection.list(
      {
        populate: '*',
        sort: ['createdAt:desc'],
        pagination: { page, pageSize },
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async listAllCustomers({ search = '', favoritesOnly = false } = {}, options = {}) {
    const filters = {}
    const cleanSearch = sanitizeText(search, 80)

    if (cleanSearch) {
      filters.$or = [
        { fullName: { $containsi: cleanSearch } },
        { phone: { $contains: cleanSearch } },
        { email: { $containsi: cleanSearch } },
      ]
    }
    if (favoritesOnly) {
      filters.isFavorite = { $eq: true }
    }

    return collection.listAll(
      {
        populate: '*',
        sort: ['createdAt:desc'],
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async getCustomer(documentId, options = {}) {
    return collection.getById(documentId, { populate: '*' }, options)
  },

  async createCustomer(input, options = {}) {
    const sanitized = assertValidCustomer(input)
    return collection.create(toStrapiCustomerPayload(sanitized), { populate: '*' }, options)
  },

  async updateCustomer(documentId, input, options = {}) {
    const sanitized = assertValidCustomer(input)
    return collection.update(documentId, toStrapiCustomerPayload(sanitized), { populate: '*' }, options)
  },

  async toggleCustomerFavorite(documentId, isFavorite, options = {}) {
    return collection.update(documentId, { isFavorite: Boolean(isFavorite) }, { populate: '*' }, options)
  },

  async deleteCustomer(documentId, options = {}) {
    return collection.remove(documentId, options)
  },
}
