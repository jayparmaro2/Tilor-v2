import { ApiError } from './apiClient'
import { createStrapiCollection } from './strapiCollection'
import { mapStrapiOrder, toStrapiOrderPayload } from '../utils/mappers'
import { validateOrderInput } from '../utils/validators'

const collection = createStrapiCollection('/api/orders', mapStrapiOrder)

const ORDER_POPULATE = {
  customer: true,
  items: true,
  referenceImages: true,
  invoice: {
    populate: ['payments'],
  },
}

function assertValidOrder(input) {
  const { valid, errors, sanitized } = validateOrderInput(input)
  if (!valid) {
    const firstMsg = Object.values(errors)[0] || 'Invalid order details.'
    throw new ApiError(firstMsg, { status: 400, details: errors, code: 'VALIDATION_ERROR' })
  }
  return sanitized
}

export const orderService = {
  async listOrders({ status = '', urgentOnly = false, page = 1, pageSize = 100 } = {}, options = {}) {
    const filters = {}
    if (status) filters.orderStatus = { $eq: status }
    if (urgentOnly) filters.isUrgent = { $eq: true }

    return collection.list(
      {
        populate: ORDER_POPULATE,
        sort: ['createdAt:desc'],
        pagination: { page, pageSize },
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async listAllOrders({ status = '', urgentOnly = false } = {}, options = {}) {
    const filters = {}
    if (status) filters.orderStatus = { $eq: status }
    if (urgentOnly) filters.isUrgent = { $eq: true }

    return collection.listAll(
      {
        populate: ORDER_POPULATE,
        sort: ['createdAt:desc'],
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async getOrder(documentId, options = {}) {
    return collection.getById(documentId, { populate: ORDER_POPULATE }, options)
  },

  async getOrderByOrderNumber(orderNumber, options = {}) {
    if (!orderNumber) return null
    const { items } = await collection.list(
      {
        populate: ORDER_POPULATE,
        filters: { orderNumber: { $eq: String(orderNumber) } },
        pagination: { page: 1, pageSize: 1 },
      },
      options
    )
    return items[0] || null
  },

  async resolveOrder(idOrOrderNumber, options = {}) {
    if (!idOrOrderNumber) return null
    const byNumber = await this.getOrderByOrderNumber(idOrOrderNumber, options)
    if (byNumber) return byNumber
    return this.getOrder(idOrOrderNumber, options)
  },

  async createOrder(input, uploadedImageIds = null, options = {}) {
    const sanitized = assertValidOrder(input)
    return collection.create(
      toStrapiOrderPayload(sanitized, uploadedImageIds),
      { populate: ORDER_POPULATE },
      options
    )
  },

  async updateOrder(documentId, input, uploadedImageIds = null, options = {}) {
    const sanitized = assertValidOrder(input)
    return collection.update(
      documentId,
      toStrapiOrderPayload(sanitized, uploadedImageIds),
      { populate: ORDER_POPULATE },
      options
    )
  },

  async updateOrderStatus(documentId, orderStatus, specialInstructions = undefined, options = {}) {
    const payload = { orderStatus }
    if (specialInstructions !== undefined) {
      payload.specialInstructions = specialInstructions
    }
    return collection.update(documentId, payload, { populate: ORDER_POPULATE }, options)
  },

  async updateOrderFields(documentId, payload, options = {}) {
    return collection.update(documentId, payload, { populate: ORDER_POPULATE }, options)
  },

  async deleteOrder(documentId, options = {}) {
    return collection.remove(documentId, options)
  },
}
