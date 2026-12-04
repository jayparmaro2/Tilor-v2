import { ApiError } from './apiClient'
import { createStrapiCollection } from './strapiCollection'
import { mapStrapiCalendarEvent, toStrapiCalendarEventPayload } from '../utils/mappers'
import { validateCalendarEventInput } from '../utils/validators'

const collection = createStrapiCollection('/api/calendar-events', mapStrapiCalendarEvent)

function assertValidEvent(input) {
  const { valid, errors, sanitized } = validateCalendarEventInput(input)
  if (!valid) {
    const firstMsg = Object.values(errors)[0] || 'Invalid calendar event.'
    throw new ApiError(firstMsg, { status: 400, details: errors, code: 'VALIDATION_ERROR' })
  }
  return sanitized
}

export const calendarService = {
  async listEvents({ status = '', page = 1, pageSize = 100 } = {}, options = {}) {
    const filters = {}
    if (status) {
      filters.eventStatus = { $eq: status }
    }
    return collection.list(
      {
        populate: '*',
        sort: ['startDateTime:asc'],
        pagination: { page, pageSize: Math.min(100, pageSize) },
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async listAllEvents({ status = '' } = {}, options = {}) {
    const filters = {}
    if (status) {
      filters.eventStatus = { $eq: status }
    }
    return collection.listAll(
      {
        populate: '*',
        sort: ['startDateTime:asc'],
        ...(Object.keys(filters).length > 0 ? { filters } : {}),
      },
      options
    )
  },

  async createEvent(input, options = {}) {
    const sanitized = assertValidEvent(input)
    return collection.create(toStrapiCalendarEventPayload(sanitized), { populate: '*' }, options)
  },

  async updateEvent(documentId, input, options = {}) {
    const sanitized = assertValidEvent(input)
    return collection.update(
      documentId,
      toStrapiCalendarEventPayload(sanitized),
      { populate: '*' },
      options
    )
  },

  async deleteEvent(documentId, options = {}) {
    return collection.remove(documentId, options)
  },
}
