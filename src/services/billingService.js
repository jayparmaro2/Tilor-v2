import { ApiError } from './apiClient'
import { createStrapiCollection } from './strapiCollection'
import { orderService } from './orderService'
import {
  mapStrapiInvoice,
  mapStrapiPayment,
  toStrapiInvoicePayload,
  toStrapiPaymentPayload,
} from '../utils/mappers'
import { toNonNegativeNumber, validatePaymentInput } from '../utils/validators'

const invoiceCollection = createStrapiCollection('/api/invoices', mapStrapiInvoice)
const paymentCollection = createStrapiCollection('/api/payments', mapStrapiPayment)

const INVOICE_POPULATE = {
  customer: true,
  payments: true,
  order: {
    populate: ['items', 'customer'],
  },
}

export const billingService = {
  async listInvoices({ unpaidOnly = false, page = 1, pageSize = 100 } = {}, options = {}) {
    const filters = {}
    if (unpaidOnly) {
      filters.paymentStatus = { $ne: 'Paid' }
    }
    return invoiceCollection.list(
      {
        populate: INVOICE_POPULATE,
        sort: ['createdAt:desc'],
        pagination: { page, pageSize },
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async listAllInvoices({ unpaidOnly = false } = {}, options = {}) {
    const filters = {}
    if (unpaidOnly) {
      filters.paymentStatus = { $ne: 'Paid' }
    }
    return invoiceCollection.listAll(
      {
        populate: INVOICE_POPULATE,
        sort: ['createdAt:desc'],
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async getInvoice(documentId, options = {}) {
    return invoiceCollection.getById(documentId, { populate: INVOICE_POPULATE }, options)
  },

  async createInvoice(input, options = {}) {
    return invoiceCollection.create(
      toStrapiInvoicePayload(input),
      { populate: INVOICE_POPULATE },
      options
    )
  },

  async updateInvoice(documentId, payload, options = {}) {
    return invoiceCollection.update(documentId, payload, { populate: INVOICE_POPULATE }, options)
  },

  async listPayments({ invoiceDocumentId = '', page = 1, pageSize = 100 } = {}, options = {}) {
    const filters = {}
    if (invoiceDocumentId) {
      filters.invoice = { documentId: { $eq: invoiceDocumentId } }
    }
    return paymentCollection.list(
      {
        populate: '*',
        sort: ['paymentDate:desc'],
        pagination: { page, pageSize },
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async listAllPayments({ invoiceDocumentId = '' } = {}, options = {}) {
    const filters = {}
    if (invoiceDocumentId) {
      filters.invoice = { documentId: { $eq: invoiceDocumentId } }
    }
    return paymentCollection.listAll(
      {
        populate: '*',
        sort: ['paymentDate:desc'],
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async createPayment(input, options = {}) {
    return paymentCollection.create(toStrapiPaymentPayload(input), { populate: '*' }, options)
  },

  async ensureInvoiceForOrder(order, { invoicePrefix = 'INV-' } = {}, options = {}) {
    if (order?.invoiceDocumentId) {
      return this.getInvoice(order.invoiceDocumentId, options)
    }
    const totalAmount = toNonNegativeNumber(order?.totalPrice, 0)
    const advancePaid = Math.min(totalAmount, toNonNegativeNumber(order?.advancePayment, 0))
    const suffix = `${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`
    return this.createInvoice(
      {
        invoiceNumber: `${invoicePrefix}${suffix}`,
        issueDate: order?.dateCreated || new Date().toISOString().split('T')[0],
        dueDate: order?.deliveryDate || undefined,
        totalAmount,
        advancePaid,
        balanceDue: Math.max(0, totalAmount - advancePaid),
        notes: order?.notes || '',
        orderDocumentId: order?.documentId,
        customerDocumentId: order?.customerDocumentId,
      },
      options
    )
  },

  /**
   * Records a payment entry and updates the linked invoice (and order) totals.
   */
  async recordInvoicePayment(invoice, input, options = {}) {
    const currentDue = Math.max(0, toNonNegativeNumber(invoice?.balanceDue, 0))
    const { valid, errors, sanitized } = validatePaymentInput(input, currentDue || Infinity)
    if (!valid) {
      const firstMsg = Object.values(errors)[0] || 'Invalid payment details.'
      throw new ApiError(firstMsg, { status: 400, details: errors, code: 'VALIDATION_ERROR' })
    }

    const payment = await paymentCollection.create(
      toStrapiPaymentPayload({
        ...sanitized,
        invoiceDocumentId: invoice?.documentId,
        customerDocumentId: invoice?.customerDocumentId,
      }),
      { populate: '*' },
      options
    )

    if (invoice?.documentId) {
      const nextAdvance = Math.min(
        invoice.totalAmount,
        toNonNegativeNumber(invoice.advancePaid, 0) + sanitized.amount
      )
      const nextDue = Math.max(0, invoice.totalAmount - nextAdvance)
      const nextStatus = nextDue === 0 ? 'Paid' : nextAdvance > 0 ? 'Partially_Paid' : 'Unpaid'

      const updatedInvoice = await invoiceCollection.update(
        invoice.documentId,
        {
          advancePaid: nextAdvance,
          balanceDue: nextDue,
          paymentStatus: nextStatus,
        },
        { populate: INVOICE_POPULATE },
        options
      )

      if (invoice?.orderDocumentId) {
        await orderService
          .updateOrderFields(
            invoice.orderDocumentId,
            { advancePaid: nextAdvance, balanceDue: nextDue },
            options
          )
          .catch(() => null)
      }

      return { payment, invoice: updatedInvoice }
    }

    return { payment, invoice: null }
  },
}
