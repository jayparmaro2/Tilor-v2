import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, SearchField, Table, Modal } from '@heroui/react'
import {
  Money01Icon,
  Search01Icon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  CreditCardIcon,
  PrinterIcon,
  ViewIcon,
  Add01Icon
} from 'hugeicons-react'
import { billingService } from '../services'
import { downloadBillingReceiptPdf } from '../utils/receiptPdf'
import { useAtelier } from '../hooks/useAtelier'
import {
  CACHE_KEYS,
  useDataCache,
  useInvoicesData,
  useOrdersData
} from '../hooks/useAtelierData'

export default function Billing() {
  const navigate = useNavigate()
  const { atelierSettings } = useAtelier()
  const {
    data: invoices,
    loading: invoicesLoading,
    error: invoicesError,
    refetch: refetchInvoices
  } = useInvoicesData()
  const { data: orders, loading: ordersLoading } = useOrdersData()
  const { invalidate } = useDataCache()

  const [searchQuery, setSearchQuery] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('ALL') // ALL | PAID | PARTIAL | PENDING

  // Modal State for Collecting Balance Payment
  const [isCollectModalOpen, setIsCollectModalOpen] = useState(false)
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState(null)
  const [collectAmount, setCollectAmount] = useState('')
  const [paymentError, setPaymentError] = useState('')
  const [isSavingPayment, setIsSavingPayment] = useState(false)

  // Build unified billing rows from live Strapi invoices (+ any orders without an invoice yet)
  const billingRows = useMemo(() => {
    const invoiceRows = (invoices || []).map((inv) => ({
      id: inv.invoiceNumber || inv.orderNumber || inv.id,
      invoiceDocumentId: inv.documentId,
      orderDocumentId: inv.orderDocumentId,
      orderLinkId: inv.orderNumber || inv.orderDocumentId,
      customerDocumentId: inv.customerDocumentId,
      clientName: inv.customerName || 'Walk-in Client',
      clientPhone: inv.customerPhone || '',
      items: inv.orderItems || [],
      totalPrice: inv.totalAmount,
      advancePayment: inv.advancePaid,
      balanceDue: inv.balanceDue,
      paymentMethod: inv.payments?.[0]?.paymentMode || 'UPI',
      paymentStatus: inv.uiPaymentStatus,
      dateCreated: inv.issueDate,
      deliveryDate: inv.dueDate,
      isUrgent: Boolean(inv.isUrgent),
      _invoice: inv,
      _order: null
    }))

    const invoicedOrderDocIds = new Set(
      (invoices || []).map((inv) => inv.orderDocumentId).filter(Boolean)
    )

    const unbilledOrderRows = (orders || [])
      .filter((o) => !o.invoiceDocumentId && !invoicedOrderDocIds.has(o.documentId))
      .map((o) => ({
        id: o.id,
        invoiceDocumentId: '',
        orderDocumentId: o.documentId,
        orderLinkId: o.id,
        customerDocumentId: o.customerDocumentId,
        clientName: o.clientName,
        clientPhone: o.clientPhone,
        items: o.items || [],
        totalPrice: o.totalPrice,
        advancePayment: o.advancePayment,
        balanceDue: o.balanceDue,
        paymentMethod: o.paymentMethod || 'UPI',
        paymentStatus: o.paymentStatus,
        dateCreated: o.dateCreated,
        deliveryDate: o.deliveryDate,
        isUrgent: Boolean(o.isUrgent),
        _invoice: null,
        _order: o
      }))

    return [...invoiceRows, ...unbilledOrderRows]
  }, [invoices, orders])

  // Calculate totals
  const totalRevenue = billingRows.reduce((sum, o) => sum + (o.totalPrice || 0), 0)
  const totalAdvance = billingRows.reduce((sum, o) => sum + (o.advancePayment || 0), 0)
  const totalDue = Math.max(0, totalRevenue - totalAdvance)

  // Filtered Invoices
  const filteredOrders = billingRows.filter((o) => {
    const due = Math.max(0, o.totalPrice - o.advancePayment)
    const matchesFilter =
      paymentFilter === 'ALL' ||
      (paymentFilter === 'PAID' && due === 0) ||
      (paymentFilter === 'PARTIAL' && o.advancePayment > 0 && due > 0) ||
      (paymentFilter === 'PENDING' && o.advancePayment === 0)

    const matchesSearch =
      o.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.clientPhone || '').includes(searchQuery)

    return matchesFilter && matchesSearch
  })

  // Open Record Payment Modal
  const openCollectPaymentModal = (row) => {
    const due = Math.max(0, row.totalPrice - row.advancePayment)
    setSelectedOrderForPayment(row)
    setCollectAmount(String(due))
    setPaymentError('')
    setIsCollectModalOpen(true)
  }

  // Submit Payment Record
  const handleSavePayment = async (e) => {
    e?.preventDefault()
    if (!selectedOrderForPayment) return

    setPaymentError('')
    setIsSavingPayment(true)
    try {
      const targetInvoice =
        selectedOrderForPayment._invoice ||
        (await billingService.ensureInvoiceForOrder(selectedOrderForPayment._order, {
          invoicePrefix: atelierSettings?.invoicePrefix || 'INV-'
        }))

      await billingService.recordInvoicePayment(targetInvoice, {
        amount: Number(collectAmount) || 0,
        paymentMode: selectedOrderForPayment.paymentMethod || 'UPI',
        notes: `Payment recorded for ${selectedOrderForPayment.id}`
      })

      invalidate([CACHE_KEYS.invoices, CACHE_KEYS.payments, CACHE_KEYS.orders])
      setIsCollectModalOpen(false)
      setSelectedOrderForPayment(null)
    } catch (err) {
      setPaymentError(err?.message || 'Failed to record payment.')
    } finally {
      setIsSavingPayment(false)
    }
  }

  // Download A4 Billing Receipt PDF
  const handlePrintA4Bill = (order) => {
    downloadBillingReceiptPdf(order, atelierSettings)
  }

  return (
    <div className="space-y-6 pt-1">
      
      {/* Top Financial Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-black/5 flex items-center justify-center text-black/70 font-bold shrink-0">
            <Money01Icon className="size-5 text-black" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Total Atelier Revenue</p>
            <p className="text-lg font-extrabold text-[#171725]">₹{totalRevenue.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold shrink-0">
            <CheckmarkCircle01Icon className="size-5" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Advance Deposits Collected</p>
            <p className="text-lg font-extrabold text-emerald-700">₹{totalAdvance.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700 font-bold shrink-0">
            <CreditCardIcon className="size-5" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Outstanding Balance Due</p>
            <p className="text-lg font-extrabold text-amber-800">₹{totalDue.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#edf0f5] shadow-xs flex items-center gap-3">
          <div className="size-10 rounded-xl bg-black/5 flex items-center justify-center text-black/70 font-bold shrink-0">
            <PrinterIcon className="size-5 text-black" />
          </div>
          <div>
            <p className="text-xs text-black/50 font-medium">Total Invoices Issued</p>
            <p className="text-lg font-extrabold text-[#171725]">{billingRows.length} Invoices</p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-4">
        
        {/* Filter Controls & Search */}
        <div className="flex gap-4 items-center justify-between flex-wrap">
          
          <SearchField
            value={searchQuery}
            onChange={(val) => setSearchQuery(val)}
            className="flex-1 max-w-md"
          >
            <SearchField.Group className="relative flex items-center bg-white border border-[#eceef4] rounded-xl px-3.5 py-1.5 transition-all">
              <Search01Icon className="w-4 h-4 text-black/40 shrink-0" />
              <SearchField.Input
                placeholder="Search invoice by client name, phone, or ID (e.g. ORD-8492)..."
                className="w-full bg-transparent text-xs text-black placeholder:text-black/40 focus:outline-none ml-2"
              />
              {searchQuery && (
                <SearchField.ClearButton className="text-black/40 hover:text-black ml-1 p-0.5 rounded cursor-pointer">
                  <Cancel01Icon className="w-3.5 h-3.5" />
                </SearchField.ClearButton>
              )}
            </SearchField.Group>
          </SearchField>

          {/* Payment Status Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#eceef4] text-xs">
            {[
              { id: 'ALL', label: 'All Invoices' },
              { id: 'PAID', label: 'Fully Paid' },
              { id: 'PARTIAL', label: 'Partial Payment' },
              { id: 'PENDING', label: 'Pending Deposit' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPaymentFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  paymentFilter === tab.id
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-black/60 hover:text-black hover:bg-black/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {invoicesError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center justify-between">
            <span>{invoicesError}</span>
            <button type="button" onClick={refetchInvoices} className="underline font-bold cursor-pointer">
              Retry
            </button>
          </div>
        )}

        {/* HeroUI Invoices Table */}
        {(invoicesLoading || ordersLoading) && billingRows.length === 0 ? (
          <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center text-xs text-black/50 shadow-xs">
            Loading invoices...
          </div>
        ) : (
        <div className="bg-white border border-[#edf0f5] rounded-2xl overflow-hidden shadow-xs">
          <Table className="w-full border-separate">
            <Table.ScrollContainer className="overflow-x-auto">
              <Table.Content className="w-full text-left text-xs border-separate">
                <Table.Header className="border-none text-[11px] font-bold text-black/50 uppercase tracking-wider">
                  <Table.Column className="py-3 px-4">Invoice #</Table.Column>
                  <Table.Column className="py-3 px-4">Client Name</Table.Column>
                  <Table.Column className="py-3 px-4">Garment Items</Table.Column>
                  <Table.Column className="py-3 px-4 text-right">Total Price</Table.Column>
                  <Table.Column className="py-3 px-4 text-right">Advance Paid</Table.Column>
                  <Table.Column className="py-3 px-4 text-right">Balance Due</Table.Column>
                  <Table.Column className="py-3 px-4">Method</Table.Column>
                  <Table.Column className="py-3 px-4 text-center">Status</Table.Column>
                  <Table.Column className="py-3 px-4 text-center">Actions</Table.Column>
                </Table.Header>
                <Table.Body>
                  {filteredOrders.map((order) => {
                    const due = Math.max(0, order.totalPrice - order.advancePayment)
                    return (
                      <Table.Row key={order.id} className="hover:bg-[#f8f9fc]/80 transition-colors border-b border-[#edf0f5]">
                        
                        {/* Invoice / Order ID */}
                        <Table.Cell className="py-3 px-4 font-mono font-bold text-[#171725]">
                          {order.id}
                        </Table.Cell>

                        {/* Client Name */}
                        <Table.Cell className="py-3 px-4">
                          <div>
                            <p className="font-bold text-[#171725]">{order.clientName}</p>
                            <p className="text-[11px] text-black/40 font-mono">{order.clientPhone}</p>
                          </div>
                        </Table.Cell>

                        {/* Garment Items */}
                        <Table.Cell className="py-3 px-4">
                          <span className="font-semibold text-black/80">
                            {order.items.map((i) => i.dressType).join(', ')}
                          </span>
                        </Table.Cell>

                        {/* Total Price */}
                        <Table.Cell className="py-3 px-4 text-right font-bold text-[#171725]">
                          ₹{order.totalPrice.toLocaleString()}
                        </Table.Cell>

                        {/* Advance Paid */}
                        <Table.Cell className="py-3 px-4 text-right font-bold text-emerald-700">
                          ₹{order.advancePayment.toLocaleString()}
                        </Table.Cell>

                        {/* Balance Due */}
                        <Table.Cell className="py-3 px-4 text-right">
                          {due > 0 ? (
                            <span className="font-bold text-amber-700">₹{due.toLocaleString()}</span>
                          ) : (
                            <span className="text-black/40 font-semibold">₹0</span>
                          )}
                        </Table.Cell>

                        {/* Payment Method */}
                        <Table.Cell className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-black/5 font-bold text-[10px] text-black/70 border border-black/10">
                            {order.paymentMethod || 'UPI'}
                          </span>
                        </Table.Cell>

                        {/* Payment Status Badge */}
                        <Table.Cell className="py-3 px-4 text-center">
                          {due === 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-extrabold text-[10px] border border-emerald-200">
                              Fully Paid
                            </span>
                          ) : order.advancePayment > 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-extrabold text-[10px] border border-amber-200">
                              Partial
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-extrabold text-[10px] border border-rose-200">
                              Pending
                            </span>
                          )}
                        </Table.Cell>

                        {/* Action Buttons */}
                        <Table.Cell className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {due > 0 && (
                              <button
                                onClick={() => openCollectPaymentModal(order)}
                                title="Collect Remaining Payment"
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-2xs flex items-center gap-1"
                              >
                                <Add01Icon className="size-3.5" /> Record
                              </button>
                            )}

                            <button
                              onClick={() => handlePrintA4Bill(order)}
                              title="Download Billing Receipt (PDF)"
                              className="p-1.5 rounded-lg bg-black text-white hover:bg-black/80 transition-colors cursor-pointer"
                            >
                              <PrinterIcon className="size-4" />
                            </button>

                            {order.orderLinkId && (
                              <button
                                onClick={() => navigate(`/orders/${order.orderLinkId}`)}
                                title="View Order Details"
                                className="p-1.5 rounded-lg hover:bg-black/5 text-black/60 hover:text-black transition-colors cursor-pointer"
                              >
                                <ViewIcon className="size-4" />
                              </button>
                            )}
                          </div>
                        </Table.Cell>

                      </Table.Row>
                    )
                  })}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>
        </div>
        )}

      </div>

      {/* HEROUI MODAL: RECORD BALANCE PAYMENT */}
      <Modal
        isOpen={isCollectModalOpen}
        onOpenChange={(open) => setIsCollectModalOpen(open)}
      >
        <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Modal.Container className="w-full max-w-md">
            <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4">
              <Modal.Header className="flex items-center justify-between border-b border-[#edf0f5] pb-3">
                <div className="flex items-center gap-2">
                  <CreditCardIcon className="size-4 text-black/60" />
                  <Modal.Heading className="text-base font-bold text-[#171725]">
                    Record Payment for {selectedOrderForPayment?.clientName}
                  </Modal.Heading>
                </div>
                <Modal.CloseTrigger className="p-1.5 rounded-lg hover:bg-black/5 text-black/40 cursor-pointer">
                  <Cancel01Icon className="size-4" />
                </Modal.CloseTrigger>
              </Modal.Header>

              <Modal.Body>
                <form onSubmit={handleSavePayment} className="space-y-3.5 text-xs">
                  {paymentError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold">
                      {paymentError}
                    </div>
                  )}
                  <div className="p-3 bg-[#f8f9fc] rounded-xl border border-[#eceef4] space-y-1">
                    <div className="flex justify-between font-bold text-[#171725]">
                      <span>Invoice #:</span>
                      <span className="font-mono">{selectedOrderForPayment?.id}</span>
                    </div>
                    <div className="flex justify-between text-black/60">
                      <span>Total Order Amount:</span>
                      <span>₹{selectedOrderForPayment?.totalPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Already Collected:</span>
                      <span>₹{selectedOrderForPayment?.advancePayment.toLocaleString()}</span>
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-black/70">Payment Amount Received (₹) *</label>
                    <Input
                      type="number"
                      required
                      min="1"
                      value={collectAmount}
                      onChange={(e) => setCollectAmount(e.target.value)}
                      className="w-full mt-1 px-3 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl font-bold text-sm"
                    />
                  </div>

                  <Modal.Footer className="flex items-center justify-end gap-2 pt-3 border-t border-[#edf0f5]">
                    <Button
                      type="button"
                      variant="light"
                      onPress={() => setIsCollectModalOpen(false)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-black/60 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="solid"
                      isDisabled={isSavingPayment}
                      className="px-4 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSavingPayment ? 'Recording...' : 'Confirm Payment'}
                    </Button>
                  </Modal.Footer>
                </form>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

    </div>
  )
}
