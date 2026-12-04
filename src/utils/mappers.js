import { resolveMediaUrl } from '../config/env'
import { toNonNegativeNumber, toPositiveInt } from './validators'

export const STRAPI_GARMENT_TYPES = [
  'Blouse',
  'Suit',
  'Kurti',
  'Lehenga',
  'Trousers',
  'Shirt',
  'Sherwani',
  'Other',
]

export const ORDER_STATUS_META = {
  Received: { stage: 'received', stageLabel: 'Order Received', isCompleted: false },
  Cutting: { stage: 'cutting', stageLabel: 'Cutting & Pattern', isCompleted: false },
  Stitching: { stage: 'stitching', stageLabel: 'Hand Stitching', isCompleted: false },
  Trial_Ready: { stage: 'trial', stageLabel: 'Trial & Fitting', isCompleted: false },
  Completed: { stage: 'completed', stageLabel: 'Completed', isCompleted: true },
  Delivered: { stage: 'completed', stageLabel: 'Completed & Delivered', isCompleted: true },
  Cancelled: { stage: 'cancelled', stageLabel: 'Cancelled', isCompleted: false },
}

export const PAYMENT_STATUS_TO_UI = {
  Unpaid: 'Pending',
  Partially_Paid: 'Partial',
  Paid: 'Paid',
  Refunded: 'Refunded',
}

function getInitials(name) {
  if (!name) return 'CL'
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'CL'
  return parts
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return ''
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return String(isoDate)
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function normalizeGarmentType(rawType) {
  if (!rawType) return 'Other'
  const exact = STRAPI_GARMENT_TYPES.find((t) => t.toLowerCase() === String(rawType).trim().toLowerCase())
  return exact || 'Other'
}

export function normalizeGenderToStrapi(gender) {
  const val = String(gender || '').trim().toLowerCase()
  if (val === 'female') return 'Female'
  if (val === 'male') return 'Male'
  if (val === 'kids') return 'Kids'
  if (val === 'other') return 'Other'
  return 'Female'
}

export function normalizeGenderToUi(gender) {
  return String(gender || 'Female').trim().toUpperCase()
}

/**
 * Unwraps a Strapi v5 entity (flat attributes + id + documentId) safely.
 */
function unwrapEntity(entity) {
  if (!entity || typeof entity !== 'object') return null
  if (entity.attributes && typeof entity.attributes === 'object') {
    return {
      id: entity.id,
      documentId: entity.documentId,
      ...entity.attributes,
    }
  }
  return entity
}

// ============================================================================
// MEDIA FILES
// ============================================================================

export function mapStrapiMediaFile(rawFile) {
  const file = unwrapEntity(rawFile)
  if (!file) return null
  const url = resolveMediaUrl(file.url || '')
  const thumbUrl = resolveMediaUrl(file.formats?.thumbnail?.url || file.url || '')
  return {
    id: file.id,
    documentId: file.documentId,
    name: file.name || 'image',
    mime: file.mime || '',
    sizeKB: toNonNegativeNumber(file.size, 0),
    provider: file.provider || 'local',
    url,
    thumbnailUrl: thumbUrl || url,
    createdAt: file.createdAt || '',
  }
}

// ============================================================================
// MEASUREMENTS
// ============================================================================

export function mapStrapiMeasurement(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null

  const rawSpecs = item.specs && typeof item.specs === 'object' ? item.specs : {}
  const customGarmentType =
    typeof rawSpecs.customGarmentType === 'string' && rawSpecs.customGarmentType.trim()
      ? rawSpecs.customGarmentType.trim()
      : null

  const values = {}
  for (const [k, v] of Object.entries(rawSpecs)) {
    if (k === 'unit' || k === 'customGarmentType') continue
    values[k] = v
  }

  const versionNum = toPositiveInt(item.versionNumber, 1)
  const customer = unwrapEntity(item.customer)

  return {
    id: item.documentId || String(item.id || ''),
    numericId: item.id,
    documentId: item.documentId || '',
    dressType: customGarmentType || item.garmentType || 'Other',
    strapiGarmentType: item.garmentType || 'Other',
    versionNumber: versionNum,
    version: `Version ${versionNum}`,
    date: formatDisplayDate(item.updatedAt || item.createdAt),
    createdAt: item.createdAt || '',
    recordedCount: Object.keys(values).length,
    note: item.notes || '',
    values,
    unit: rawSpecs.unit || 'inches',
    customerId: customer?.documentId || customer?.id || '',
    customerDocumentId: customer?.documentId || '',
    customerName: customer?.fullName || '',
    customerPhone: customer?.phone || '',
    customerAvatar: getInitials(customer?.fullName),
    customerGender: customer ? normalizeGenderToUi(customer.gender) : '',
  }
}

export function toStrapiMeasurementPayload(input) {
  const rawType = String(input?.dressType || input?.garmentType || 'Other').trim()
  const strapiType = normalizeGarmentType(rawType)
  const specs = {
    unit: input?.unit || 'inches',
    ...(input?.values || {}),
  }

  if (strapiType === 'Other' && rawType && rawType.toLowerCase() !== 'other') {
    specs.customGarmentType = rawType
  }

  const payload = {
    garmentType: strapiType,
    versionNumber: toPositiveInt(input?.versionNumber, 1),
    specs,
    notes: input?.note ?? input?.notes ?? '',
  }

  const customerRef = input?.customerDocumentId || input?.customerId || input?.customer
  if (customerRef) {
    payload.customer = String(customerRef)
  }

  return payload
}

// ============================================================================
// CUSTOMERS
// ============================================================================

export function mapStrapiCustomer(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null

  const measurements = Array.isArray(item.measurements)
    ? item.measurements.map(mapStrapiMeasurement).filter(Boolean)
    : []

  const orders = Array.isArray(item.orders)
    ? item.orders.map(unwrapEntity).filter(Boolean)
    : []

  const totalSpend = orders.reduce((sum, o) => sum + toNonNegativeNumber(o.totalPrice, 0), 0)

  return {
    id: item.documentId || String(item.id || ''),
    numericId: item.id,
    documentId: item.documentId || '',
    name: item.fullName || '',
    fullName: item.fullName || '',
    avatar: getInitials(item.fullName),
    gender: normalizeGenderToUi(item.gender),
    phone: item.phone || '',
    email: item.email || '',
    address: item.address || '',
    notes: item.notes || '',
    isFavorite: Boolean(item.isFavorite),
    measurements,
    measurementsCount: measurements.length,
    ordersCount: orders.length,
    totalSpend,
  }
}

export function toStrapiCustomerPayload(input) {
  const payload = {
    fullName: String(input?.fullName ?? input?.name ?? '').trim(),
    phone: String(input?.phone ?? '').trim(),
    gender: normalizeGenderToStrapi(input?.gender),
    isFavorite: Boolean(input?.isFavorite),
  }

  const email = String(input?.email ?? '').trim()
  payload.email = email || null
  if (input?.address !== undefined) payload.address = String(input.address || '').trim()
  if (input?.notes !== undefined) payload.notes = String(input.notes || '').trim()

  return payload
}

// ============================================================================
// ORDERS
// ============================================================================

export function mapStrapiOrder(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null

  const customer = unwrapEntity(item.customer)
  const invoice = unwrapEntity(item.invoice)
  const status = item.orderStatus || 'Received'
  const statusMeta = ORDER_STATUS_META[status] || ORDER_STATUS_META.Received

  const items = Array.isArray(item.items)
    ? item.items.map((g, idx) => ({
        id: g.id || idx + 1,
        dressType: g.garmentType || 'Other',
        qty: toPositiveInt(g.quantity, 1),
        price: toNonNegativeNumber(g.unitPrice, 0),
        notes: g.itemNotes || '',
        itemNotes: g.itemNotes || '',
      }))
    : []

  const mediaFiles = Array.isArray(item.referenceImages)
    ? item.referenceImages.map(mapStrapiMediaFile).filter(Boolean)
    : []

  const totalPrice = toNonNegativeNumber(item.totalPrice, 0)
  const advancePayment = toNonNegativeNumber(item.advancePaid, 0)
  const balanceDue = Math.max(0, totalPrice - advancePayment)

  let paymentStatus = 'Pending'
  if (invoice?.paymentStatus && PAYMENT_STATUS_TO_UI[invoice.paymentStatus]) {
    paymentStatus = PAYMENT_STATUS_TO_UI[invoice.paymentStatus]
  } else if (advancePayment >= totalPrice && totalPrice > 0) {
    paymentStatus = 'Paid'
  } else if (advancePayment > 0) {
    paymentStatus = 'Partial'
  }

  return {
    id: item.orderNumber || item.documentId || String(item.id || ''),
    documentId: item.documentId || '',
    numericId: item.id,
    orderNumber: item.orderNumber || '',
    customerId: customer?.documentId || customer?.id || '',
    customerDocumentId: customer?.documentId || '',
    clientName: customer?.fullName || 'Walk-in Client',
    clientAvatar: getInitials(customer?.fullName),
    clientPhone: customer?.phone || '',
    clientEmail: customer?.email || '',
    isUrgent: Boolean(item.isUrgent),
    isCompleted: statusMeta.isCompleted,
    orderStatus: status,
    stage: statusMeta.stage,
    stageLabel: statusMeta.stageLabel,
    deliveryDate: item.targetDeliveryDate || '',
    trialDate: item.trialDate || '',
    dateCreated: item.createdAt ? String(item.createdAt).split('T')[0] : '',
    items,
    subtotal: toNonNegativeNumber(item.subtotal, totalPrice),
    discount: toNonNegativeNumber(item.discount, 0),
    totalPrice,
    advancePayment,
    balanceDue,
    paymentMethod: invoice?.payments?.[0]?.paymentMode || 'UPI',
    paymentStatus,
    invoiceDocumentId: invoice?.documentId || '',
    invoiceNumber: invoice?.invoiceNumber || '',
    referenceMedia: mediaFiles,
    designImages: mediaFiles.map((f) => f.url).filter(Boolean),
    notes: item.specialInstructions || '',
  }
}

export function toStrapiOrderPayload(input, uploadedImageIds = null) {
  const items = Array.isArray(input?.items)
    ? input.items.map((g) => ({
        garmentType: normalizeGarmentType(g.dressType ?? g.garmentType),
        quantity: toPositiveInt(g.qty ?? g.quantity, 1),
        unitPrice: toNonNegativeNumber(g.price ?? g.unitPrice, 0),
        itemNotes: g.itemNotes ?? g.notes ?? '',
      }))
    : []

  const subtotal = items.reduce((sum, g) => sum + g.unitPrice * g.quantity, 0)
  const discount = toNonNegativeNumber(input?.discount, 0)
  const totalPrice = toNonNegativeNumber(input?.totalPrice, Math.max(0, subtotal - discount))
  const advancePaid = Math.min(totalPrice, toNonNegativeNumber(input?.advancePayment ?? input?.advancePaid, 0))
  const balanceDue = Math.max(0, totalPrice - advancePaid)

  const payload = {
    orderNumber: input?.orderNumber || `ORD-${Date.now().toString().slice(-6)}`,
    targetDeliveryDate: input?.deliveryDate || input?.targetDeliveryDate,
    isUrgent: Boolean(input?.isUrgent),
    subtotal,
    discount,
    totalPrice,
    advancePaid,
    balanceDue,
    orderStatus: input?.orderStatus || (input?.isCompleted ? 'Completed' : 'Received'),
    specialInstructions: input?.notes ?? input?.specialInstructions ?? '',
    items,
  }

  if (input?.trialDate) {
    payload.trialDate = input.trialDate
  }

  const customerDocId = input?.customerDocumentId || input?.customerId
  if (customerDocId) {
    payload.customer = String(customerDocId)
  }

  if (Array.isArray(uploadedImageIds)) {
    payload.referenceImages = uploadedImageIds
  }

  return payload
}

// ============================================================================
// INVOICES & PAYMENTS
// ============================================================================

export function mapStrapiPayment(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null
  const invoice = unwrapEntity(item.invoice)
  const customer = unwrapEntity(item.customer)

  return {
    id: item.documentId || String(item.id || ''),
    documentId: item.documentId || '',
    numericId: item.id,
    amount: toNonNegativeNumber(item.amount, 0),
    paymentDate: item.paymentDate || '',
    paymentMode: item.paymentMode || 'Cash',
    transactionRef: item.transactionRef || '',
    notes: item.notes || '',
    invoiceDocumentId: invoice?.documentId || '',
    invoiceNumber: invoice?.invoiceNumber || '',
    customerDocumentId: customer?.documentId || '',
    customerName: customer?.fullName || '',
  }
}

export function mapStrapiInvoice(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null
  const order = unwrapEntity(item.order)
  const customer = unwrapEntity(item.customer)
  const payments = Array.isArray(item.payments)
    ? item.payments.map(mapStrapiPayment).filter(Boolean)
    : []

  const totalAmount = toNonNegativeNumber(item.totalAmount, 0)
  const advancePaid = toNonNegativeNumber(item.advancePaid, 0)
  const balanceDue = Math.max(0, totalAmount - advancePaid)
  const orderItems = Array.isArray(order?.items)
    ? order.items.map((g, idx) => ({
        id: g.id || idx + 1,
        dressType: g.garmentType || 'Other',
        qty: toPositiveInt(g.quantity, 1),
        price: toNonNegativeNumber(g.unitPrice, 0),
        notes: g.itemNotes || '',
      }))
    : []

  return {
    id: item.invoiceNumber || item.documentId || String(item.id || ''),
    documentId: item.documentId || '',
    numericId: item.id,
    invoiceNumber: item.invoiceNumber || '',
    issueDate: item.issueDate || '',
    dueDate: item.dueDate || '',
    totalAmount,
    advancePaid,
    balanceDue,
    paymentStatus: item.paymentStatus || 'Unpaid',
    uiPaymentStatus: PAYMENT_STATUS_TO_UI[item.paymentStatus] || 'Pending',
    notes: item.notes || '',
    orderDocumentId: order?.documentId || '',
    orderNumber: order?.orderNumber || '',
    orderItems,
    isUrgent: Boolean(order?.isUrgent),
    customerDocumentId: customer?.documentId || '',
    customerName: customer?.fullName || '',
    customerPhone: customer?.phone || '',
    payments,
  }
}

export function toStrapiInvoicePayload(input) {
  const totalAmount = toNonNegativeNumber(input?.totalAmount, 0)
  const advancePaid = Math.min(totalAmount, toNonNegativeNumber(input?.advancePaid, 0))
  const balanceDue = Math.max(0, totalAmount - advancePaid)

  let paymentStatus = input?.paymentStatus
  if (!paymentStatus) {
    paymentStatus =
      balanceDue === 0 && totalAmount > 0
        ? 'Paid'
        : advancePaid > 0
          ? 'Partially_Paid'
          : 'Unpaid'
  }

  const payload = {
    invoiceNumber: input?.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`,
    issueDate: input?.issueDate || new Date().toISOString().split('T')[0],
    totalAmount,
    advancePaid,
    balanceDue,
    paymentStatus,
    notes: input?.notes || '',
  }

  if (input?.dueDate) payload.dueDate = input.dueDate
  if (input?.orderDocumentId) payload.order = String(input.orderDocumentId)
  if (input?.customerDocumentId) payload.customer = String(input.customerDocumentId)

  return payload
}

export function toStrapiPaymentPayload(input) {
  const payload = {
    amount: toNonNegativeNumber(input?.amount, 0),
    paymentDate: input?.paymentDate || new Date().toISOString(),
    paymentMode: input?.paymentMode || 'UPI',
    transactionRef: input?.transactionRef || '',
    notes: input?.notes || '',
  }

  if (input?.invoiceDocumentId) payload.invoice = String(input.invoiceDocumentId)
  if (input?.customerDocumentId) payload.customer = String(input.customerDocumentId)

  return payload
}

// ============================================================================
// CALENDAR EVENTS
// ============================================================================

export function mapStrapiCalendarEvent(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null
  const order = unwrapEntity(item.order)
  const customer = unwrapEntity(item.customer)

  const startStr = item.startDateTime || ''
  const datePart = startStr ? String(startStr).split('T')[0] : ''

  return {
    id: item.documentId || String(item.id || ''),
    documentId: item.documentId || '',
    numericId: item.id,
    title: item.title || '',
    eventType: item.eventType || 'Trial_Fitting',
    startDateTime: startStr,
    endDateTime: item.endDateTime || '',
    date: datePart,
    allDay: Boolean(item.allDay),
    status: item.eventStatus || 'Scheduled',
    notes: item.notes || '',
    orderDocumentId: order?.documentId || '',
    orderNumber: order?.orderNumber || '',
    customerDocumentId: customer?.documentId || '',
    customerName: customer?.fullName || '',
    customerPhone: customer?.phone || '',
  }
}

export function toStrapiCalendarEventPayload(input) {
  const payload = {
    title: String(input?.title || '').trim(),
    eventType: input?.eventType || 'Trial_Fitting',
    startDateTime: input?.startDateTime,
    allDay: Boolean(input?.allDay),
    eventStatus: input?.eventStatus || input?.status || 'Scheduled',
    notes: input?.notes || '',
  }

  if (input?.endDateTime) payload.endDateTime = input.endDateTime
  if (input?.orderDocumentId) payload.order = String(input.orderDocumentId)
  if (input?.customerDocumentId) payload.customer = String(input.customerDocumentId)

  return payload
}

// ============================================================================
// ATELIER & STORAGE SETTINGS
// ============================================================================

export function mapStrapiAtelierSettings(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null
  const logo = mapStrapiMediaFile(item.logo)

  return {
    documentId: item.documentId || '',
    studioName: item.studioName || 'TailorFit Atelier',
    tagline: item.tagline || 'Bespoke Couture & Fashion Design',
    masterTailorName: item.masterTailorName || 'Hitesh Master',
    phone: item.phone || '',
    email: item.email || '',
    address: item.address || '',
    gstNumber: item.gstNumber || '',
    currencySymbol: item.currencySymbol || '₹',
    currencyCode: item.currencyCode || 'INR',
    invoicePrefix: item.invoicePrefix || 'INV-',
    orderPrefix: item.orderPrefix || 'ORD-',
    termsAndConditions: item.termsAndConditions || '',
    logo,
    logoUrl: logo?.url || '',
  }
}

export function toStrapiAtelierSettingsPayload(input, logoMediaId = undefined) {
  const payload = {
    studioName: String(input?.studioName ?? input?.atelierName ?? 'TailorFit Atelier').trim(),
    tagline: String(input?.tagline ?? '').trim(),
    masterTailorName: String(input?.masterTailorName ?? input?.masterName ?? '').trim(),
    phone: String(input?.phone ?? '').trim(),
    email: String(input?.email ?? '').trim(),
    address: String(input?.address ?? '').trim(),
    gstNumber: String(input?.gstNumber ?? '').trim(),
    currencySymbol: String(input?.currencySymbol ?? '₹').trim() || '₹',
    currencyCode: String(input?.currencyCode ?? 'INR').trim() || 'INR',
    invoicePrefix: String(input?.invoicePrefix ?? 'INV-').trim() || 'INV-',
    orderPrefix: String(input?.orderPrefix ?? 'ORD-').trim() || 'ORD-',
    termsAndConditions: String(input?.termsAndConditions ?? '').trim(),
  }

  if (logoMediaId !== undefined) {
    payload.logo = logoMediaId
  }

  return payload
}

export function mapStrapiStorageSettings(raw) {
  const item = unwrapEntity(raw)
  if (!item) return null

  return {
    documentId: item.documentId || '',
    provider: item.provider || 'Cloudflare_R2',
    bucketName: item.bucketName || '',
    accountId: item.accountId || '',
    publicUrl: item.publicUrl || '',
    endpoint: item.endpoint || '',
    retentionMonths: toPositiveInt(item.retentionMonths, 3),
    autoCleanupEnabled: Boolean(item.autoCleanupEnabled),
  }
}

export function toStrapiStorageSettingsPayload(input) {
  const payload = {
    provider: input?.provider || 'Cloudflare_R2',
    bucketName: String(input?.bucketName || '').trim(),
    accountId: String(input?.accountId || '').trim(),
    publicUrl: String(input?.publicUrl || '').trim(),
    endpoint: String(input?.endpoint || '').trim(),
    retentionMonths: toPositiveInt(input?.retentionMonths, 3),
    autoCleanupEnabled: Boolean(input?.autoCleanupEnabled),
  }

  if (input?.accessKeyId) payload.accessKeyId = String(input.accessKeyId).trim()
  if (input?.secretAccessKey) payload.secretAccessKey = String(input.secretAccessKey).trim()

  return payload
}
