import { ApiError } from './apiClient'
import { createStrapiCollection } from './strapiCollection'
import { mapStrapiMeasurement, toStrapiMeasurementPayload } from '../utils/mappers'
import { validateMeasurementInput } from '../utils/validators'

const collection = createStrapiCollection('/api/measurements', mapStrapiMeasurement)

function assertValidMeasurement(input) {
  const { valid, errors, sanitized } = validateMeasurementInput(input)
  if (!valid) {
    const firstMsg = Object.values(errors)[0] || 'Invalid measurement data.'
    throw new ApiError(firstMsg, { status: 400, details: errors, code: 'VALIDATION_ERROR' })
  }
  return sanitized
}

export const measurementService = {
  async listMeasurements({ garmentType = '', page = 1, pageSize = 100 } = {}, options = {}) {
    const filters = {}
    if (garmentType && garmentType !== 'ALL') {
      filters.garmentType = { $eq: garmentType }
    }

    return collection.list(
      {
        populate: '*',
        sort: ['updatedAt:desc'],
        pagination: { page, pageSize },
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async listAllMeasurements({ garmentType = '' } = {}, options = {}) {
    const filters = {}
    if (garmentType && garmentType !== 'ALL') {
      filters.garmentType = { $eq: garmentType }
    }

    return collection.listAll(
      {
        populate: '*',
        sort: ['updatedAt:desc'],
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async getCustomerMeasurements(customerDocumentId, options = {}) {
    if (!customerDocumentId) {
      throw new ApiError('Customer identifier is required.', { status: 400, code: 'VALIDATION_ERROR' })
    }
    return collection.list(
      {
        populate: '*',
        sort: ['versionNumber:desc'],
        filters: { customer: { documentId: { $eq: customerDocumentId } } },
      },
      options
    )
  },

  async createMeasurement(input, options = {}) {
    const sanitized = assertValidMeasurement(input)
    return collection.create(toStrapiMeasurementPayload(sanitized), { populate: '*' }, options)
  },

  async updateMeasurement(documentId, input, options = {}) {
    const sanitized = assertValidMeasurement(input)
    return collection.update(documentId, toStrapiMeasurementPayload(sanitized), { populate: '*' }, options)
  },

  async deleteMeasurement(documentId, options = {}) {
    return collection.remove(documentId, options)
  },
}
