/**
 * Generates and downloads a crisp A4 PDF billing receipt using Canvas + PDF 1.4 binary packaging.
 * Supports Unicode currency symbols (e.g. ₹) with zero external dependencies.
 */

const A4_WIDTH_PX = 1240
const A4_HEIGHT_PX = 1754
const A4_WIDTH_PT = 595.28
const A4_HEIGHT_PT = 841.89

function wrapText(ctx, text, maxWidth) {
  if (!text) return []
  const paragraphs = String(text).split(/\r?\n/)
  const lines = []
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) continue
    let current = words[0]
    for (let i = 1; i < words.length; i += 1) {
      const test = `${current} ${words[i]}`
      if (ctx.measureText(test).width <= maxWidth) {
        current = test
      } else {
        lines.push(current)
        current = words[i]
      }
    }
    lines.push(current)
  }
  return lines
}

function formatMoney(amount, currencySymbol = '₹') {
  const num = Number(amount) || 0
  return `${currencySymbol}${num.toLocaleString('en-IN')}`
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function buildPdfFromJpeg(jpegBytes, imgWidth, imgHeight) {
  const encoder = new TextEncoder()
  const chunks = []
  const offsets = [0]
  let byteLength = 0

  const pushStr = (str) => {
    const bytes = encoder.encode(str)
    chunks.push(bytes)
    byteLength += bytes.length
  }

  const pushBytes = (bytes) => {
    chunks.push(bytes)
    byteLength += bytes.length
  }

  const beginObj = (id) => {
    offsets[id] = byteLength
    pushStr(`${id} 0 obj\n`)
  }

  const endObj = () => {
    pushStr('\nendobj\n')
  }

  pushStr('%PDF-1.4\n')
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))

  beginObj(1)
  pushStr('<< /Type /Catalog /Pages 2 0 R >>')
  endObj()

  beginObj(2)
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  endObj()

  beginObj(3)
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH_PT} ${A4_HEIGHT_PT}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
  )
  endObj()

  beginObj(4)
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  )
  pushBytes(jpegBytes)
  pushStr('\nendstream')
  endObj()

  const contentStream = `q\n${A4_WIDTH_PT} 0 0 ${A4_HEIGHT_PT} 0 0 cm\n/Im0 Do\nQ\n`
  beginObj(5)
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream`)
  endObj()

  const xrefOffset = byteLength
  pushStr(`xref\n0 ${offsets.length}\n`)
  pushStr('0000000000 65535 f \n')
  for (let i = 1; i < offsets.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  )

  const total = new Uint8Array(byteLength)
  let pos = 0
  for (const chunk of chunks) {
    total.set(chunk, pos)
    pos += chunk.length
  }
  return total
}

function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1] || ''
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function drawStudioHeader(ctx, atelierSettings, rightContentFn) {
  const studioName = (atelierSettings?.studioName || 'TailorFit Atelier').toUpperCase()
  const tagline = atelierSettings?.tagline || 'Couture & Tailoring Services'
  const address = atelierSettings?.address || ''
  const studioPhone = atelierSettings?.phone || ''
  const studioEmail = atelierSettings?.email || ''
  const gstNumber = atelierSettings?.gstNumber || ''

  const margin = 80
  const fontStack = '"Instrument Sans", "Segoe UI", Arial, sans-serif'

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX)

  const y = 90
  ctx.fillStyle = '#111827'
  ctx.font = `800 34px ${fontStack}`
  ctx.fillText(studioName, margin, y)

  ctx.fillStyle = '#4b5563'
  ctx.font = `500 18px ${fontStack}`
  ctx.fillText(tagline, margin, y + 32)

  let leftHeaderY = y + 60
  if (address) {
    ctx.fillStyle = '#6b7280'
    ctx.font = `400 16px ${fontStack}`
    for (const line of wrapText(ctx, address, 560)) {
      ctx.fillText(line, margin, leftHeaderY)
      leftHeaderY += 22
    }
  }
  const contactParts = [studioPhone, studioEmail, gstNumber ? `GST: ${gstNumber}` : ''].filter(Boolean)
  if (contactParts.length > 0) {
    ctx.fillStyle = '#6b7280'
    ctx.font = `500 15px ${fontStack}`
    ctx.fillText(contactParts.join('  •  '), margin, leftHeaderY)
    leftHeaderY += 24
  }

  ctx.textAlign = 'right'
  const rightHeaderY = rightContentFn(ctx, y, margin, fontStack)
  ctx.textAlign = 'left'

  const dividerY = Math.max(leftHeaderY, rightHeaderY) + 18
  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(margin, dividerY)
  ctx.lineTo(A4_WIDTH_PX - margin, dividerY)
  ctx.stroke()

  return dividerY + 32
}

function drawNotesBox(ctx, title, text, startY, margin, contentWidth, fontStack, { bordered = true } = {}) {
  if (!text) return
  const noteLines = wrapText(ctx, text, contentWidth - 40).slice(0, 4)
  if (noteLines.length === 0 || startY + 60 + noteLines.length * 22 >= A4_HEIGHT_PX - 190) {
    return
  }
  ctx.fillStyle = '#6b7280'
  ctx.font = `700 14px ${fontStack}`
  ctx.fillText(title, margin, startY)
  const boxY = startY + 14
  const noteBoxH = 30 + noteLines.length * 22
  drawRoundedRect(ctx, margin, boxY, contentWidth, noteBoxH, 10)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()
  if (bordered) {
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    ctx.stroke()
  }

  ctx.fillStyle = '#374151'
  ctx.font = `400 15px ${fontStack}`
  let ny = boxY + 26
  for (const line of noteLines) {
    ctx.fillText(line, margin + 20, ny)
    ny += 22
  }
}

function drawReceiptFooter(ctx, terms) {
  const margin = 80
  const fontStack = '"Instrument Sans", "Segoe UI", Arial, sans-serif'
  const footerY = A4_HEIGHT_PX - 170

  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(margin, footerY)
  ctx.lineTo(A4_WIDTH_PX - margin, footerY)
  ctx.stroke()

  ctx.fillStyle = '#111827'
  ctx.font = `700 15px ${fontStack}`
  ctx.fillText('Terms & Conditions:', margin, footerY + 34)

  ctx.fillStyle = '#6b7280'
  ctx.font = `400 14px ${fontStack}`
  let termY = footerY + 58
  for (const line of wrapText(ctx, terms, 660).slice(0, 4)) {
    ctx.fillText(line, margin, termY)
    termY += 20
  }

  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(A4_WIDTH_PX - margin - 260, footerY + 76)
  ctx.lineTo(A4_WIDTH_PX - margin, footerY + 76)
  ctx.stroke()
  ctx.fillStyle = '#111827'
  ctx.font = `700 15px ${fontStack}`
  ctx.textAlign = 'center'
  ctx.fillText('Authorized Atelier Signature', A4_WIDTH_PX - margin - 130, footerY + 100)
  ctx.textAlign = 'left'
}

export function downloadBillingReceiptPdf(order, atelierSettings = {}) {
  if (!order) return

  const canvas = document.createElement('canvas')
  canvas.width = A4_WIDTH_PX
  canvas.height = A4_HEIGHT_PX
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const currency = atelierSettings?.currencySymbol || '₹'
  const terms =
    atelierSettings?.termsAndConditions ||
    '1. Please present this bill receipt during trial and final garment collection.\n2. Final balance payment must be settled prior to delivery.'

  const margin = 80
  const contentWidth = A4_WIDTH_PX - margin * 2
  const fontStack = '"Instrument Sans", "Segoe UI", Arial, sans-serif'

  let y = drawStudioHeader(ctx, atelierSettings, (c, topY, m, font) => {
    c.fillStyle = '#111827'
    c.font = `800 26px ${font}`
    c.fillText('BILLING RECEIPT', A4_WIDTH_PX - m, topY)

    c.fillStyle = '#1f2937'
    c.font = `700 20px ${font}`
    c.fillText(order.id || 'INVOICE', A4_WIDTH_PX - m, topY + 32)

    c.fillStyle = '#4b5563'
    c.font = `500 16px ${font}`
    c.fillText(
      `Issue Date: ${order.dateCreated || new Date().toISOString().split('T')[0]}`,
      A4_WIDTH_PX - m,
      topY + 60
    )
    if (order.deliveryDate) {
      c.fillStyle = '#111827'
      c.font = `700 16px ${font}`
      c.fillText(`Target Delivery: ${order.deliveryDate}`, A4_WIDTH_PX - m, topY + 84)
    }
    return topY + 108
  })

  // Client & Order Summary Box
  const boxHeight = 132
  drawRoundedRect(ctx, margin, y, contentWidth, boxHeight, 14)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#6b7280'
  ctx.font = `700 14px ${fontStack}`
  ctx.fillText('CLIENT DETAILS', margin + 24, y + 32)
  ctx.fillStyle = '#111827'
  ctx.font = `700 22px ${fontStack}`
  ctx.fillText(order.clientName || 'Walk-in Client', margin + 24, y + 66)
  ctx.fillStyle = '#374151'
  ctx.font = `500 17px ${fontStack}`
  ctx.fillText(order.clientPhone || '—', margin + 24, y + 96)

  const due = Math.max(0, (Number(order.totalPrice) || 0) - (Number(order.advancePayment) || 0))
  const statusLabel = due === 0 ? 'Fully Paid' : order.advancePayment > 0 ? 'Partially Paid' : 'Pending'

  ctx.textAlign = 'right'
  ctx.fillStyle = '#6b7280'
  ctx.font = `700 14px ${fontStack}`
  ctx.fillText('RECEIPT SUMMARY', A4_WIDTH_PX - margin - 24, y + 32)
  ctx.fillStyle = '#111827'
  ctx.font = `600 17px ${fontStack}`
  ctx.fillText(
    `Payment Mode: ${order.paymentMethod || 'UPI'}`,
    A4_WIDTH_PX - margin - 24,
    y + 64
  )
  ctx.fillText(`Status: ${statusLabel}`, A4_WIDTH_PX - margin - 24, y + 90)
  ctx.fillText(
    `Priority: ${order.isUrgent ? 'Urgent' : 'Standard'}`,
    A4_WIDTH_PX - margin - 24,
    y + 116
  )
  ctx.textAlign = 'left'

  y += boxHeight + 42

  // Commission Items Table
  ctx.fillStyle = '#374151'
  ctx.font = `700 15px ${fontStack}`
  ctx.fillText('COMMISSION ITEMS', margin, y)
  y += 18

  const colX = {
    idx: margin + 16,
    item: margin + 78,
    qty: margin + 620,
    price: margin + 840,
    amount: A4_WIDTH_PX - margin - 16,
  }

  // Table Header
  ctx.fillStyle = '#f3f4f6'
  ctx.fillRect(margin, y, contentWidth, 48)
  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(margin, y + 48)
  ctx.lineTo(A4_WIDTH_PX - margin, y + 48)
  ctx.stroke()

  ctx.fillStyle = '#111827'
  ctx.font = `700 16px ${fontStack}`
  ctx.fillText('#', colX.idx, y + 30)
  ctx.fillText('Dress / Garment Type', colX.item, y + 30)
  ctx.textAlign = 'center'
  ctx.fillText('Qty', colX.qty, y + 30)
  ctx.textAlign = 'right'
  ctx.fillText('Unit Price', colX.price, y + 30)
  ctx.fillText('Amount', colX.amount, y + 30)
  ctx.textAlign = 'left'

  y += 48

  const items = Array.isArray(order.items) && order.items.length > 0
    ? order.items
    : [{ dressType: 'Tailoring Order', qty: 1, price: order.totalPrice || 0 }]

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]
    const qty = Number(item.qty) || 1
    const price = Number(item.price) || 0
    const rowY = y + 36

    ctx.fillStyle = '#6b7280'
    ctx.font = `700 16px ${fontStack}`
    ctx.fillText(String(i + 1), colX.idx, rowY)

    ctx.fillStyle = '#111827'
    ctx.font = `700 17px ${fontStack}`
    ctx.fillText(String(item.dressType || 'Garment'), colX.item, rowY)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#111827'
    ctx.font = `600 17px ${fontStack}`
    ctx.fillText(String(qty), colX.qty, rowY)

    ctx.textAlign = 'right'
    ctx.fillText(formatMoney(price, currency), colX.price, rowY)
    ctx.font = `700 17px ${fontStack}`
    ctx.fillText(formatMoney(price * qty, currency), colX.amount, rowY)
    ctx.textAlign = 'left'

    y += 54
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(margin, y)
    ctx.lineTo(A4_WIDTH_PX - margin, y)
    ctx.stroke()
  }

  y += 36

  // Totals Summary Card
  const totalsW = 420
  const totalsH = 152
  const totalsX = A4_WIDTH_PX - margin - totalsW
  drawRoundedRect(ctx, totalsX, y, totalsW, totalsH, 14)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#111827'
  ctx.font = `700 17px ${fontStack}`
  ctx.fillText('Total Amount:', totalsX + 24, y + 40)
  ctx.textAlign = 'right'
  ctx.fillText(formatMoney(order.totalPrice, currency), totalsX + totalsW - 24, y + 40)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#047857'
  ctx.fillText('Advance / Paid:', totalsX + 24, y + 78)
  ctx.textAlign = 'right'
  ctx.fillText(formatMoney(order.advancePayment, currency), totalsX + totalsW - 24, y + 78)

  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(totalsX + 20, y + 98)
  ctx.lineTo(totalsX + totalsW - 20, y + 98)
  ctx.stroke()

  ctx.textAlign = 'left'
  ctx.fillStyle = '#111827'
  ctx.font = `800 20px ${fontStack}`
  ctx.fillText(due > 0 ? 'Balance Due:' : 'Payment Status:', totalsX + 24, y + 130)
  ctx.textAlign = 'right'
  ctx.fillStyle = due > 0 ? '#92400e' : '#047857'
  ctx.fillText(due > 0 ? formatMoney(due, currency) : 'Completed', totalsX + totalsW - 24, y + 130)
  ctx.textAlign = 'left'

  drawReceiptFooter(ctx, terms)

  const safeId = String(order.id || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '_')
  triggerCanvasPdfDownload(canvas, `Receipt_${safeId}.pdf`)
}

function triggerCanvasPdfDownload(canvas, filename) {
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.95)
  const jpegBytes = dataUrlToBytes(jpegDataUrl)
  const pdfBytes = buildPdfFromJpeg(jpegBytes, A4_WIDTH_PX, A4_HEIGHT_PX)

  const blob = new Blob([pdfBytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Generates and downloads an A4 Commission Order PDF tailored to Order & OrderDetails data.
 */
export function downloadOrderPdf(order, atelierSettings = {}) {
  if (!order) return

  const canvas = document.createElement('canvas')
  canvas.width = A4_WIDTH_PX
  canvas.height = A4_HEIGHT_PX
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const currency = atelierSettings?.currencySymbol || '₹'
  const terms =
    atelierSettings?.termsAndConditions ||
    '1. Please present this order sheet during trial and final garment collection.\n2. Final balance payment must be settled prior to delivery.'

  const margin = 80
  const contentWidth = A4_WIDTH_PX - margin * 2
  const fontStack = '"Instrument Sans", "Segoe UI", Arial, sans-serif'
  const orderCode = order.orderNumber || order.id || 'ORDER'

  let y = drawStudioHeader(ctx, atelierSettings, (c, topY, m, font) => {
    c.fillStyle = '#111827'
    c.font = `800 26px ${font}`
    c.fillText('COMMISSION ORDER', A4_WIDTH_PX - m, topY)

    c.fillStyle = '#1f2937'
    c.font = `700 20px ${font}`
    c.fillText(orderCode, A4_WIDTH_PX - m, topY + 32)

    let rightHeaderY = topY + 60
    c.fillStyle = '#4b5563'
    c.font = `500 16px ${font}`
    c.fillText(
      `Order Date: ${order.dateCreated || new Date().toISOString().split('T')[0]}`,
      A4_WIDTH_PX - m,
      rightHeaderY
    )
    rightHeaderY += 24

    if (order.trialDate) {
      c.fillStyle = '#374151'
      c.font = `600 16px ${font}`
      c.fillText(`Trial Date: ${order.trialDate}`, A4_WIDTH_PX - m, rightHeaderY)
      rightHeaderY += 24
    }

    if (order.deliveryDate) {
      c.fillStyle = '#111827'
      c.font = `700 16px ${font}`
      c.fillText(`Target Delivery: ${order.deliveryDate}`, A4_WIDTH_PX - m, rightHeaderY)
      rightHeaderY += 24
    }
    return rightHeaderY
  })

  // Client & Workshop Specs Box
  const boxHeight = 148
  drawRoundedRect(ctx, margin, y, contentWidth, boxHeight, 14)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#6b7280'
  ctx.font = `700 14px ${fontStack}`
  ctx.fillText('CLIENT DETAILS', margin + 24, y + 32)
  ctx.fillStyle = '#111827'
  ctx.font = `700 22px ${fontStack}`
  ctx.fillText(order.clientName || 'Walk-in Client', margin + 24, y + 66)
  ctx.fillStyle = '#374151'
  ctx.font = `500 17px ${fontStack}`
  ctx.fillText(order.clientPhone || '—', margin + 24, y + 96)
  if (order.clientEmail) {
    ctx.fillStyle = '#6b7280'
    ctx.font = `400 15px ${fontStack}`
    ctx.fillText(order.clientEmail, margin + 24, y + 122)
  }

  const tailorLead = order.tailorLead || atelierSettings?.masterTailorName || 'Atelier Team'
  const stageText = order.stageLabel || order.orderStatus || 'Received'

  ctx.textAlign = 'right'
  ctx.fillStyle = '#6b7280'
  ctx.font = `700 14px ${fontStack}`
  ctx.fillText('ORDER & WORKSHOP SPECS', A4_WIDTH_PX - margin - 24, y + 32)
  ctx.fillStyle = '#111827'
  ctx.font = `600 16px ${fontStack}`
  ctx.fillText(`Tailor Lead: ${tailorLead}`, A4_WIDTH_PX - margin - 24, y + 64)
  ctx.fillText(`Stage: ${stageText}`, A4_WIDTH_PX - margin - 24, y + 90)
  ctx.fillStyle = order.isUrgent ? '#b91c1c' : '#111827'
  ctx.font = `700 16px ${fontStack}`
  ctx.fillText(
    `Priority: ${order.isUrgent ? 'Urgent Priority' : 'Standard'}`,
    A4_WIDTH_PX - margin - 24,
    y + 116
  )
  ctx.textAlign = 'left'

  y += boxHeight + 40

  // Garment Items Table
  ctx.fillStyle = '#374151'
  ctx.font = `700 15px ${fontStack}`
  ctx.fillText('GARMENT ITEMS & PRICING BREAKDOWN', margin, y)
  y += 18

  const colX = {
    idx: margin + 16,
    item: margin + 78,
    qty: margin + 620,
    price: margin + 840,
    amount: A4_WIDTH_PX - margin - 16,
  }

  ctx.fillStyle = '#f3f4f6'
  ctx.fillRect(margin, y, contentWidth, 48)
  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(margin, y + 48)
  ctx.lineTo(A4_WIDTH_PX - margin, y + 48)
  ctx.stroke()

  ctx.fillStyle = '#111827'
  ctx.font = `700 16px ${fontStack}`
  ctx.fillText('#', colX.idx, y + 30)
  ctx.fillText('Dress / Garment Type', colX.item, y + 30)
  ctx.textAlign = 'center'
  ctx.fillText('Qty', colX.qty, y + 30)
  ctx.textAlign = 'right'
  ctx.fillText('Unit Price', colX.price, y + 30)
  ctx.fillText('Subtotal', colX.amount, y + 30)
  ctx.textAlign = 'left'

  y += 48

  const items =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items
      : [{ dressType: 'Tailoring Garment', qty: 1, price: order.totalPrice || 0 }]

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]
    const qty = Number(item.qty) || 1
    const price = Number(item.price) || 0
    const itemNotes = item.itemNotes || item.notes || ''
    const rowY = y + 34

    ctx.fillStyle = '#6b7280'
    ctx.font = `700 16px ${fontStack}`
    ctx.fillText(String(i + 1), colX.idx, rowY)

    ctx.fillStyle = '#111827'
    ctx.font = `700 17px ${fontStack}`
    ctx.fillText(String(item.dressType || 'Garment'), colX.item, rowY)

    let rowHeight = 54
    if (itemNotes) {
      ctx.fillStyle = '#6b7280'
      ctx.font = `400 14px ${fontStack}`
      ctx.fillText(String(itemNotes).slice(0, 68), colX.item, rowY + 22)
      rowHeight = 70
    }

    ctx.textAlign = 'center'
    ctx.fillStyle = '#111827'
    ctx.font = `600 17px ${fontStack}`
    ctx.fillText(String(qty), colX.qty, rowY)

    ctx.textAlign = 'right'
    ctx.fillText(formatMoney(price, currency), colX.price, rowY)
    ctx.font = `700 17px ${fontStack}`
    ctx.fillText(formatMoney(price * qty, currency), colX.amount, rowY)
    ctx.textAlign = 'left'

    y += rowHeight
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(margin, y)
    ctx.lineTo(A4_WIDTH_PX - margin, y)
    ctx.stroke()
  }

  y += 34

  // Totals Summary Card
  const subtotal = Number(order.subtotal ?? order.totalPrice) || 0
  const discount = Number(order.discount) || 0
  const totalPrice = Number(order.totalPrice) || 0
  const advancePaid = Number(order.advancePayment) || 0
  const due = Math.max(0, totalPrice - advancePaid)
  const hasDiscount = discount > 0

  const totalsW = 440
  const totalsH = hasDiscount ? 190 : 154
  const totalsX = A4_WIDTH_PX - margin - totalsW
  drawRoundedRect(ctx, totalsX, y, totalsW, totalsH, 14)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 1.5
  ctx.stroke()

  let ty = y + 38
  ctx.fillStyle = '#111827'
  ctx.font = `700 17px ${fontStack}`
  ctx.fillText(hasDiscount ? 'Subtotal:' : 'Total Amount:', totalsX + 24, ty)
  ctx.textAlign = 'right'
  ctx.fillText(formatMoney(hasDiscount ? subtotal : totalPrice, currency), totalsX + totalsW - 24, ty)

  if (hasDiscount) {
    ty += 34
    ctx.textAlign = 'left'
    ctx.fillStyle = '#6b7280'
    ctx.font = `600 16px ${fontStack}`
    ctx.fillText('Discount:', totalsX + 24, ty)
    ctx.textAlign = 'right'
    ctx.fillText(`-${formatMoney(discount, currency)}`, totalsX + totalsW - 24, ty)

    ty += 34
    ctx.textAlign = 'left'
    ctx.fillStyle = '#111827'
    ctx.font = `700 17px ${fontStack}`
    ctx.fillText('Total Amount:', totalsX + 24, ty)
    ctx.textAlign = 'right'
    ctx.fillText(formatMoney(totalPrice, currency), totalsX + totalsW - 24, ty)
  }

  ty += 36
  ctx.textAlign = 'left'
  ctx.fillStyle = '#047857'
  ctx.font = `700 17px ${fontStack}`
  ctx.fillText(`Advance Paid (${order.paymentMethod || 'UPI'}):`, totalsX + 24, ty)
  ctx.textAlign = 'right'
  ctx.fillText(formatMoney(advancePaid, currency), totalsX + totalsW - 24, ty)

  ty += 22
  ctx.strokeStyle = '#111827'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(totalsX + 20, ty)
  ctx.lineTo(totalsX + totalsW - 20, ty)
  ctx.stroke()

  ty += 32
  ctx.textAlign = 'left'
  ctx.fillStyle = '#111827'
  ctx.font = `800 20px ${fontStack}`
  ctx.fillText(due > 0 ? 'Balance Due:' : 'Payment Status:', totalsX + 24, ty)
  ctx.textAlign = 'right'
  ctx.fillStyle = due > 0 ? '#92400e' : '#047857'
  ctx.fillText(due > 0 ? formatMoney(due, currency) : 'Completed', totalsX + totalsW - 24, ty)
  ctx.textAlign = 'left'

  y += totalsH + 28

  // Tailoring Notes / Special Instructions
  drawNotesBox(
    ctx,
    'SPECIAL TAILORING INSTRUCTIONS / NOTES',
    order.notes,
    y,
    margin,
    contentWidth,
    fontStack
  )

  drawReceiptFooter(ctx, terms)

  const safeId = String(orderCode).replace(/[^a-zA-Z0-9_-]/g, '_')
  triggerCanvasPdfDownload(canvas, `Order_${safeId}.pdf`)
}

/**
 * Generates and downloads an A4 Client Measurement Sheet PDF from Measurement Book data.
 */
export function downloadMeasurementPdf(measurement, atelierSettings = {}) {
  if (!measurement) return

  const canvas = document.createElement('canvas')
  canvas.width = A4_WIDTH_PX
  canvas.height = A4_HEIGHT_PX
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const terms =
    atelierSettings?.termsAndConditions ||
    '1. Body measurements are recorded in inches unless otherwise noted.\n2. Please inform the master tailor of any fit preference updates prior to cutting.'

  const margin = 80
  const contentWidth = A4_WIDTH_PX - margin * 2
  const fontStack = '"Instrument Sans", "Segoe UI", Arial, sans-serif'

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX)

  let y = 80

  // Client Details Card (3 Columns, borderless)
  const cardHeight = 108
  drawRoundedRect(ctx, margin, y, contentWidth, cardHeight, 14)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()

  const col1X = margin + 24
  const col2X = margin + Math.round(contentWidth * 0.42)
  const col3X = margin + Math.round(contentWidth * 0.74)

  ctx.fillStyle = '#6b7280'
  ctx.font = `700 13px ${fontStack}`
  ctx.fillText('CLIENT NAME', col1X, y + 32)
  ctx.fillText('CONTACT NUMBER', col2X, y + 32)
  ctx.fillText('GARMENT TYPE', col3X, y + 32)

  ctx.fillStyle = '#111827'
  ctx.font = `700 20px ${fontStack}`
  ctx.fillText(String(measurement.customerName || 'Client').slice(0, 26), col1X, y + 68)
  ctx.font = `600 18px ${fontStack}`
  ctx.fillText(String(measurement.customerPhone || '—'), col2X, y + 68)
  ctx.font = `700 18px ${fontStack}`
  ctx.fillText(String(measurement.dressType || 'Other').toUpperCase(), col3X, y + 68)

  y += cardHeight + 38

  // Measurements Table Header (No # column, no borders)
  const unitLabel = measurement.unit === 'cm' ? 'cm' : 'Inches'
  ctx.fillStyle = '#374151'
  ctx.font = `700 15px ${fontStack}`
  ctx.fillText(`BODY DIMENSION VALUES (${unitLabel.toUpperCase()})`, margin, y)
  y += 18

  const colX = {
    param: margin + 24,
    val: A4_WIDTH_PX - margin - 24,
  }

  ctx.fillStyle = '#f3f4f6'
  ctx.fillRect(margin, y, contentWidth, 48)

  ctx.fillStyle = '#111827'
  ctx.font = `700 16px ${fontStack}`
  ctx.fillText('Measurement Parameter', colX.param, y + 30)
  ctx.textAlign = 'right'
  ctx.fillText(`Recorded Size (${unitLabel})`, colX.val, y + 30)
  ctx.textAlign = 'left'

  y += 48

  const entries = Object.entries(measurement.values || {})
  const maxBodyBottom = A4_HEIGHT_PX - 260
  const availableRowsHeight = Math.max(200, maxBodyBottom - y)
  const rowHeight = entries.length > 0 ? Math.min(54, Math.max(34, Math.floor(availableRowsHeight / entries.length))) : 54
  const unitSuffix = measurement.unit === 'cm' ? ' cm' : '"'

  if (entries.length === 0) {
    ctx.fillStyle = '#6b7280'
    ctx.font = `500 16px ${fontStack}`
    ctx.fillText('No measurement parameters recorded.', colX.param, y + 34)
    y += 54
  } else {
    entries.forEach(([label, val], idx) => {
      const textY = y + Math.round(rowHeight * 0.65)
      if (idx % 2 === 1) {
        ctx.fillStyle = '#fafafa'
        ctx.fillRect(margin, y, contentWidth, rowHeight)
      }

      ctx.fillStyle = '#111827'
      ctx.font = `600 17px ${fontStack}`
      ctx.fillText(String(label), colX.param, textY)

      ctx.textAlign = 'right'
      ctx.font = `800 18px ${fontStack}`
      const hasValue = val !== '' && val !== null && val !== undefined
      ctx.fillText(hasValue ? `${val}${unitSuffix}` : '—', colX.val, textY)
      ctx.textAlign = 'left'

      y += rowHeight
    })
  }

  y += 28

  // Fitting Notes
  drawNotesBox(
    ctx,
    'FITTING & TAILORING NOTES',
    measurement.note,
    y,
    margin,
    contentWidth,
    fontStack,
    { bordered: false }
  )

  drawReceiptFooter(ctx, terms)

  const safeClient = String(measurement.customerName || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_')
  const safeDress = String(measurement.dressType || 'Garment').replace(/[^a-zA-Z0-9_-]/g, '_')
  const safeVer = String(measurement.version || 'V1').replace(/[^a-zA-Z0-9_-]/g, '_')
  triggerCanvasPdfDownload(canvas, `Measurement_${safeClient}_${safeDress}_${safeVer}.pdf`)
}
