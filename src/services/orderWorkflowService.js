import { billingService } from './billingService'
import { mediaService } from './mediaService'
import { orderService } from './orderService'
import { toNonNegativeNumber } from '../utils/validators'

function generateCode(prefix, fallbackPrefix) {
  const cleanPrefix = String(prefix || fallbackPrefix || '').trim() || fallbackPrefix
  const suffix = `${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`
  return `${cleanPrefix}${suffix}`
}

/**
 * Orchestrates multi-step order creation/update across Strapi Upload, Orders, Invoices, and Payments.
 */
export const orderWorkflowService = {
  async saveOrderWithBilling(
    {
      isEditMode = false,
      existingOrder = null,
      input,
      newImageFiles = [],
      retainedMediaIds = [],
      atelierSettings = null,
    },
    options = {}
  ) {
    let uploadedIds = []
    if (Array.isArray(newImageFiles) && newImageFiles.length > 0) {
      const uploaded = await mediaService.uploadClothSamples(newImageFiles, options)
      uploadedIds = uploaded.map((f) => f.id).filter(Boolean)
    }

    const allImageIds =
      retainedMediaIds.length > 0 || uploadedIds.length > 0 || isEditMode
        ? [...retainedMediaIds, ...uploadedIds]
        : null

    if (isEditMode && existingOrder?.documentId) {
      const updatedOrder = await orderService.updateOrder(
        existingOrder.documentId,
        {
          ...input,
          orderNumber: existingOrder.orderNumber || input?.orderNumber,
        },
        allImageIds,
        options
      )

      const totalAmount = toNonNegativeNumber(updatedOrder.totalPrice, 0)
      const advancePaid = Math.min(totalAmount, toNonNegativeNumber(updatedOrder.advancePayment, 0))
      const balanceDue = Math.max(0, totalAmount - advancePaid)
      const paymentStatus =
        balanceDue === 0 && totalAmount > 0
          ? 'Paid'
          : advancePaid > 0
            ? 'Partially_Paid'
            : 'Unpaid'

      if (existingOrder.invoiceDocumentId) {
        await billingService
          .updateInvoice(
            existingOrder.invoiceDocumentId,
            {
              dueDate: updatedOrder.deliveryDate || undefined,
              totalAmount,
              advancePaid,
              balanceDue,
              paymentStatus,
              customer: updatedOrder.customerDocumentId || undefined,
            },
            options
          )
          .catch(() => null)
      }

      return updatedOrder
    }

    const orderNumber =
      input?.orderNumber || generateCode(atelierSettings?.orderPrefix, 'ORD-')
    const createdOrder = await orderService.createOrder(
      {
        ...input,
        orderNumber,
      },
      allImageIds,
      options
    )

    const totalAmount = toNonNegativeNumber(createdOrder.totalPrice, 0)
    const advancePaid = Math.min(totalAmount, toNonNegativeNumber(createdOrder.advancePayment, 0))
    const invoiceNumber = generateCode(atelierSettings?.invoicePrefix, 'INV-')

    const createdInvoice = await billingService
      .createInvoice(
        {
          invoiceNumber,
          issueDate: new Date().toISOString().split('T')[0],
          dueDate: createdOrder.deliveryDate || undefined,
          totalAmount,
          advancePaid,
          balanceDue: Math.max(0, totalAmount - advancePaid),
          notes: createdOrder.notes || '',
          orderDocumentId: createdOrder.documentId,
          customerDocumentId: createdOrder.customerDocumentId,
        },
        options
      )
      .catch(() => null)

    if (createdInvoice?.documentId && advancePaid > 0) {
      await billingService
        .createPayment(
          {
            amount: advancePaid,
            paymentDate: new Date().toISOString(),
            paymentMode: input?.paymentMethod || 'UPI',
            notes: `Initial advance for ${createdOrder.orderNumber}`,
            invoiceDocumentId: createdInvoice.documentId,
            customerDocumentId: createdOrder.customerDocumentId,
          },
          options
        )
        .catch(() => null)
    }

    return {
      ...createdOrder,
      invoiceDocumentId: createdInvoice?.documentId || createdOrder.invoiceDocumentId || '',
      invoiceNumber: createdInvoice?.invoiceNumber || createdOrder.invoiceNumber || '',
    }
  },
}
