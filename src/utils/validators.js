import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_UPLOAD_FILES_PER_REQUEST,
  MAX_UPLOAD_FILE_SIZE_BYTES,
} from '../config/env'

function stripControlChars(str, { preserveNewlines = false } = {}) {
  let out = ''
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i)
    if (code === 127) {
      if (!preserveNewlines) out += ' '
      continue
    }
    if (code < 32) {
      if (preserveNewlines && (code === 10 || code === 13 || code === 9)) {
        out += str[i]
      } else if (!preserveNewlines) {
        out += ' '
      }
      continue
    }
    out += str[i]
  }
  return out
}

/**
 * Strips ASCII control characters and trims whitespace.
 */
export function sanitizeText(value, maxLength = 500) {
  if (value === null || value === undefined) return ''
  return stripControlChars(String(value), { preserveNewlines: false })
    .trim()
    .slice(0, maxLength)
}

/**
 * Sanitizes multi-line notes while preserving newlines.
 */
export function sanitizeMultilineText(value, maxLength = 2000) {
  if (value === null || value === undefined) return ''
  return stripControlChars(String(value), { preserveNewlines: true })
    .trim()
    .slice(0, maxLength)
}

export function toNonNegativeNumber(value, fallback = 0) {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) return fallback
  return Math.round(num * 100) / 100
}

export function toPositiveInt(value, fallback = 1) {
  const num = Math.floor(Number(value))
  if (!Number.isFinite(num) || num < 1) return fallback
  return num
}

export function isValidEmail(email) {
  if (!email) return true
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())
}

export function isValidPhone(phone) {
  if (!phone) return false
  const cleaned = String(phone).trim()
  return /^[+\d][\d\s()-]{6,20}$/.test(cleaned)
}

export function isValidIsoDate(value) {
  if (!value) return false
  return /^\d{4}-\d{2}-\d{2}/.test(String(value).trim())
}

/**
 * Validates image files before sending FormData to Strapi /api/upload.
 * Blocks SVGs and oversized files client-side to match backend upload policy.
 */
export function validateUploadFiles(fileList) {
  const files = Array.from(fileList || []).filter(Boolean)
  const errors = []

  if (files.length === 0) {
    return { valid: false, errors: ['Please select at least one file to upload.'], files: [] }
  }

  if (files.length > MAX_UPLOAD_FILES_PER_REQUEST) {
    errors.push(`You can upload at most ${MAX_UPLOAD_FILES_PER_REQUEST} files at once.`)
  }

  const validFiles = []
  for (const file of files.slice(0, MAX_UPLOAD_FILES_PER_REQUEST)) {
    const mime = (file.type || '').toLowerCase()
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
      errors.push(`"${file.name}" has an unsupported file type (${mime || 'unknown'}).`)
      continue
    }
    if (file.size > MAX_UPLOAD_FILE_SIZE_BYTES) {
      errors.push(`"${file.name}" exceeds the 10 MB upload limit.`)
      continue
    }
    validFiles.push(file)
  }

  return {
    valid: errors.length === 0 && validFiles.length > 0,
    errors,
    files: validFiles,
  }
}

export function validateCustomerInput(input) {
  const errors = {}
  const fullName = sanitizeText(input?.name ?? input?.fullName, 120)
  const phone = sanitizeText(input?.phone, 24)
  const email = sanitizeText(input?.email, 160)

  if (!fullName) errors.name = 'Client full name is required.'
  if (!isValidPhone(phone)) errors.phone = 'Enter a valid phone number.'
  if (email && !isValidEmail(email)) errors.email = 'Enter a valid email address.'

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...input,
      name: fullName,
      fullName,
      phone,
      email,
      address: sanitizeMultilineText(input?.address, 500),
      notes: sanitizeMultilineText(input?.notes, 1000),
    },
  }
}

export function validateMeasurementInput(input) {
  const errors = {}
  const dressType = sanitizeText(input?.dressType ?? input?.garmentType, 80)
  const customerId = input?.customerDocumentId || input?.customerId || input?.customer

  if (!customerId) errors.customer = 'Please select a client.'
  if (!dressType) errors.dressType = 'Please select a garment type.'

  const rawValues = input?.values || input?.specs || {}
  const sanitizedValues = {}
  for (const [key, val] of Object.entries(rawValues)) {
    const cleanKey = sanitizeText(key, 60)
    if (!cleanKey || cleanKey === 'unit' || cleanKey === 'customGarmentType') continue
    if (val !== '' && val !== null && val !== undefined) {
      const numeric = Number(val)
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > 500) {
        errors[cleanKey] = `Invalid value for ${cleanKey}.`
      } else {
        sanitizedValues[cleanKey] = Math.round(numeric * 100) / 100
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...input,
      dressType,
      values: sanitizedValues,
      note: sanitizeMultilineText(input?.note ?? input?.notes, 1000),
    },
  }
}

export function validateOrderInput(input) {
  const errors = {}
  const customerDocId = input?.customerDocumentId || input?.customerId
  const deliveryDate = sanitizeText(input?.deliveryDate ?? input?.targetDeliveryDate, 30)
  const items = Array.isArray(input?.items) ? input.items : []

  if (!customerDocId) errors.customer = 'Please select a client.'
  if (!isValidIsoDate(deliveryDate)) errors.deliveryDate = 'Target delivery date is required.'
  if (items.length === 0) errors.items = 'Add at least one garment item.'

  const sanitizedItems = items.map((item) => ({
    dressType: sanitizeText(item?.dressType ?? item?.garmentType, 60) || 'Other',
    qty: toPositiveInt(item?.qty ?? item?.quantity, 1),
    price: toNonNegativeNumber(item?.price ?? item?.unitPrice, 0),
    itemNotes: sanitizeMultilineText(item?.itemNotes ?? item?.notes, 500),
  }))

  const subtotal = sanitizedItems.reduce((sum, item) => sum + item.price * item.qty, 0)
  const discount = toNonNegativeNumber(input?.discount, 0)
  const totalPrice = Math.max(0, subtotal - discount)
  const advancePayment = Math.min(totalPrice, toNonNegativeNumber(input?.advancePayment ?? input?.advancePaid, 0))

  if (totalPrice <= 0) {
    errors.totalPrice = 'Order total must be greater than zero.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...input,
      customerDocumentId: String(customerDocId || ''),
      deliveryDate,
      subtotal,
      discount,
      totalPrice,
      advancePayment,
      balanceDue: Math.max(0, totalPrice - advancePayment),
      items: sanitizedItems,
      notes: sanitizeMultilineText(input?.notes ?? input?.specialInstructions, 2000),
    },
  }
}

export function validatePaymentInput(input, maxDue = Infinity) {
  const errors = {}
  const amount = toNonNegativeNumber(input?.amount, 0)
  if (amount <= 0) errors.amount = 'Payment amount must be greater than zero.'
  if (Number.isFinite(maxDue) && amount > maxDue) {
    errors.amount = `Payment cannot exceed remaining balance (${maxDue}).`
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...input,
      amount,
      paymentMode: sanitizeText(input?.paymentMode, 30) || 'UPI',
      transactionRef: sanitizeText(input?.transactionRef, 120),
      notes: sanitizeMultilineText(input?.notes, 500),
    },
  }
}

export function validateCalendarEventInput(input) {
  const errors = {}
  const title = sanitizeText(input?.title, 160)
  const startDateTime = sanitizeText(input?.startDateTime, 40)

  if (!title) errors.title = 'Appointment title is required.'
  if (!startDateTime) errors.startDateTime = 'Start date/time is required.'

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...input,
      title,
      startDateTime,
      endDateTime: sanitizeText(input?.endDateTime, 40) || undefined,
      notes: sanitizeMultilineText(input?.notes, 1000),
    },
  }
}
