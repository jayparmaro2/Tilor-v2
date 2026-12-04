import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Modal,
  SearchField,
  Table,
  Pagination
} from '@heroui/react'
import {
  Search01Icon,
  Add01Icon,
  Cancel01Icon,
  Alert02Icon,
  ArrowLeft01Icon,
  Calendar01Icon,
  PrinterIcon,
  ViewIcon,
  ShoppingBag01Icon,
  CheckmarkCircle01Icon,
  PencilEdit02Icon,
  Delete02Icon
} from 'hugeicons-react'
import { orderService } from '../services'
import { downloadOrderPdf } from '../utils/receiptPdf'
import { useAtelier } from '../hooks/useAtelier'
import { CACHE_KEYS, useDataCache, useOrdersData } from '../hooks/useAtelierData'

export default function Orders() {
  const navigate = useNavigate()
  const ITEMS_PER_PAGE = 8
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [showUrgentOnly, setShowUrgentOnly] = useState(false)
  const [showCompletedOnly, setShowCompletedOnly] = useState(false)

  const { atelierSettings } = useAtelier()
  const { data: orders, loading, error, refetch, setData: setOrders } = useOrdersData()
  const { invalidate } = useDataCache()
  const [actionError, setActionError] = useState('')
  const [orderToDelete, setOrderToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const requestDeleteOrder = (order) => {
    setActionError('')
    setDeleteError('')
    setOrderToDelete(order)
  }

  const confirmDeleteOrder = async () => {
    if (!orderToDelete) return
    setIsDeleting(true)
    setDeleteError('')
    setActionError('')
    try {
      await orderService.deleteOrder(orderToDelete.documentId)
      setOrders((prev) => (prev || []).filter((o) => o.documentId !== orderToDelete.documentId))
      invalidate([
        CACHE_KEYS.orders,
        CACHE_KEYS.invoices,
        CACHE_KEYS.customers,
        CACHE_KEYS.calendarEvents
      ])
      setOrderToDelete(null)
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete order.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Toggle Complete Order Status
  const handleToggleCompleteOrder = async (order) => {
    setActionError('')
    const nextCompleted = !order.isCompleted
    const nextOrderStatus = nextCompleted ? 'Completed' : 'Stitching'
    setOrders((prev) =>
      (prev || []).map((o) =>
        o.documentId === order.documentId
          ? {
              ...o,
              isCompleted: nextCompleted,
              orderStatus: nextOrderStatus,
              stage: nextCompleted ? 'completed' : 'stitching',
              stageLabel: nextCompleted ? 'Completed' : 'Hand Stitching'
            }
          : o
      )
    )
    try {
      const updated = await orderService.updateOrderStatus(order.documentId, nextOrderStatus)
      setOrders((prev) =>
        (prev || []).map((o) => (o.documentId === order.documentId ? updated : o))
      )
      invalidate([CACHE_KEYS.orders, CACHE_KEYS.invoices])
    } catch (err) {
      setOrders((prev) =>
        (prev || []).map((o) => (o.documentId === order.documentId ? order : o))
      )
      setActionError(err?.message || 'Failed to update order status.')
    }
  }

  // Filtered Orders List
  const filteredOrders = orders.filter((o) => {
    const matchesUrgent = !showUrgentOnly || o.isUrgent
    const matchesCompleted = showCompletedOnly ? o.isCompleted : !o.isCompleted
    const matchesSearch =
      o.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.items.some(
        (i) =>
          (i.name && i.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (i.dressType && i.dressType.toLowerCase().includes(searchQuery.toLowerCase()))
      )

    return matchesUrgent && matchesCompleted && matchesSearch
  })

  // Pagination Logic
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE) || 1
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedOrders = filteredOrders.slice(startIndex, endIndex)

  // Download A4 Order PDF
  const handlePrintA4Bill = (order) => {
    downloadOrderPdf(order, atelierSettings)
  }

  return (
    <div className="space-y-5 pt-1">

      {/* ORDERS TABLE LIST VIEW */}
      <div className="space-y-5">

        {/* HEROUI TOP ACTION BAR */}
        <div className="flex gap-4 items-center justify-between flex-wrap">

          {/* Search Field */}
          <SearchField
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val)
              setCurrentPage(1)
            }}
            className="flex-1 max-w-md"
          >
            <SearchField.Group className="relative flex items-center bg-white border border-[#eceef4] rounded-xl px-3.5 py-1.5 transition-all">
              <Search01Icon className="w-4 h-4 text-black/40 shrink-0" />
              <SearchField.Input
                placeholder="Search by client, order ID, dress type (e.g. Kurti, Suit)..."
                className="w-full bg-transparent text-xs text-black placeholder:text-black/40 focus:outline-none ml-2"
              />
              {searchQuery && (
                <SearchField.ClearButton className="text-black/40 hover:text-black ml-1 p-0.5 rounded cursor-pointer">
                  <Cancel01Icon className="w-3.5 h-3.5" />
                </SearchField.ClearButton>
              )}
            </SearchField.Group>
          </SearchField>

          {/* Filters & Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">

            {/* Urgent Orders Toggle Button */}
            <Button
              variant="solid"
              onPress={() => {
                setShowUrgentOnly(!showUrgentOnly)
                setCurrentPage(1)
              }}
              className={`px-3 py-2 rounded-xl text-xs shadow-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${showUrgentOnly
                ? 'bg-rose-600 text-white font-bold'
                : 'bg-white hover:bg-black/5 text-black/70 border border-[#eceef4]'
                }`}
            >
              <Alert02Icon className={`w-4 h-4 ${showUrgentOnly ? 'text-white' : 'text-rose-500'}`} />
              <span>Urgent Orders</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${showUrgentOnly ? 'bg-white/20 text-white' : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
              >
                {orders.filter((o) => o.isUrgent && !o.isCompleted).length}
              </span>
            </Button>

            {/* Completed Orders Toggle Button */}
            <Button
              variant="solid"
              onPress={() => {
                setShowCompletedOnly(!showCompletedOnly)
                setCurrentPage(1)
              }}
              className={`px-3 py-2 rounded-xl text-xs shadow-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${showCompletedOnly
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-white hover:bg-black/5 text-black/70 border border-[#eceef4]'
                }`}
            >
              <CheckmarkCircle01Icon className={`w-4 h-4 ${showCompletedOnly ? 'text-white' : 'text-emerald-600'}`} />
              <span>Completed Orders</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${showCompletedOnly ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
              >
                {orders.filter((o) => o.isCompleted).length}
              </span>
            </Button>

            {/* Add New Order Button -> Navigates to /orders/new */}
            <Button
              variant="solid"
              onPress={() => navigate('/orders/new')}
              className="px-4 py-2 rounded-xl bg-black hover:bg-black/80 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Add01Icon className="w-4 h-4 stroke-[2.5]" />
              <span>New Order</span>
            </Button>

          </div>
        </div>

        {/* Orders Count Bar */}
        <div className="flex items-center justify-between text-xs text-black/50 px-1">
          <span>
            Showing <strong>{paginatedOrders.length > 0 ? startIndex + 1 : 0}</strong>–
            <strong>{Math.min(endIndex, filteredOrders.length)}</strong> of{' '}
            <strong>{filteredOrders.length}</strong> orders
            {showUrgentOnly && ' (Urgent Only)'}
            {showCompletedOnly && ' (Completed Only)'}
          </span>
          {totalPages > 1 && (
            <span className="text-black/40">
              Page {activePage} of {totalPages}
            </span>
          )}
        </div>

        {(error || actionError) && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center justify-between">
            <span>{actionError || error}</span>
            {error && (
              <button type="button" onClick={refetch} className="underline font-bold cursor-pointer">
                Retry
              </button>
            )}
          </div>
        )}

        {/* HEROUI TABLE VIEW */}
        {loading && orders.length === 0 ? (
          <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center text-xs text-black/50 shadow-xs">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center space-y-3 shadow-xs">
            <div className="size-12 rounded-full bg-black/5 flex items-center justify-center mx-auto text-black/40">
              <ShoppingBag01Icon className="size-6" />
            </div>
            <h3 className="text-sm font-bold text-[#171725]">No orders found</h3>
            <p className="text-xs text-black/50 max-w-sm mx-auto">
              No orders match your current search query or filter criteria.
            </p>
            <Button
              variant="solid"
              onPress={() => {
                setSearchQuery('')
                setShowUrgentOnly(false)
                setShowCompletedOnly(false)
                setCurrentPage(1)
              }}
              className="px-4 py-1.5 rounded-xl bg-black text-white text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="bg-white border border-[#edf0f5] rounded-2xl overflow-hidden shadow-xs">
            <Table className="w-full border-separate">
              <Table.ScrollContainer className="overflow-x-auto">
                <Table.Content className="w-full text-left text-xs border-separate">
                  <Table.Header className="border-none text-[11px] font-bold text-black/50 uppercase tracking-wider">
                    <Table.Column className="py-3 px-4">Order ID</Table.Column>
                    <Table.Column className="py-3 px-4">Client Name</Table.Column>
                    <Table.Column className="py-3 px-4">Dress Type</Table.Column>
                    <Table.Column className="py-3 px-4">Delivery Date</Table.Column>
                    <Table.Column className="py-3 px-4">Urgency</Table.Column>
                    <Table.Column className="py-3 px-4 text-right">Total Price</Table.Column>
                    <Table.Column className="py-3 px-4">Advance & Payment</Table.Column>
                    <Table.Column className="py-3 px-4 text-center">Actions</Table.Column>
                  </Table.Header>
                  <Table.Body className="">
                    {paginatedOrders.map((order) => {
                      const balance = Math.max(0, order.totalPrice - order.advancePayment)
                      return (
                        <Table.Row
                          key={order.id}
                          className="hover:bg-[#f8f9fc]/80 transition-colors border-b border-[#edf0f5]"
                        >
                          {/* Order ID */}
                          <Table.Cell className="py-3 px-4">
                            <div className="font-mono font-bold text-[#171725] text-xs">{order.id}</div>
                          </Table.Cell>

                          {/* Client Name & Avatar */}
                          <Table.Cell className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="size-7 rounded-xl bg-linear-to-br from-[#2b2b36] to-[#171725] text-white font-bold text-[10px] flex items-center justify-center shrink-0 uppercase">
                                {order.clientAvatar || order.clientName.slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-[#171725]">{order.clientName}</p>
                                <p className="text-[11px] text-black/40">{order.clientPhone}</p>
                              </div>
                            </div>
                          </Table.Cell>

                          {/* Dress Type Only */}
                          <Table.Cell className="py-3 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="flex items-center gap-1">
                                  <span className="px-2.5 py-0.5 rounded-md bg-black/5 text-[#171725] text-xs font-bold border border-black/10">
                                    {item.dressType}
                                  </span>
                                  {item.qty > 1 && (
                                    <span className="text-[10px] text-black/50 font-bold">x{item.qty}</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </Table.Cell>

                          {/* Delivery Date */}
                          <Table.Cell className="py-3 px-4">
                            <div className="flex items-center gap-1.5 text-[#171725] font-semibold text-xs">
                              <Calendar01Icon className="w-3.5 h-3.5 text-black/40" />
                              <span>{order.deliveryDate}</span>
                            </div>
                          </Table.Cell>

                          {/* Urgency */}
                          <Table.Cell className="py-3 px-4">
                            {order.isUrgent ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 w-fit">
                                <Alert02Icon className="w-3 h-3 text-rose-600" /> Urgent
                              </span>
                            ) : (
                              <span className="inline-flex items-center text-[10px] font-semibold text-black/60 bg-black/5 px-2.5 py-0.5 rounded-full border border-black/10 w-fit">
                                Normal
                              </span>
                            )}
                          </Table.Cell>

                          {/* Total Price */}
                          <Table.Cell className="py-3 px-4 text-right">
                            <div className="font-bold text-sm text-[#171725]">
                              ₹{order.totalPrice.toLocaleString()}
                            </div>
                          </Table.Cell>

                          {/* Advance & Payment Method */}
                          <Table.Cell className="py-3 px-4">
                            <div className="space-y-0.5 text-xs">
                              <div className="flex items-center gap-1">
                                <span className="text-black/50">Adv:</span>
                                <span className="font-bold text-emerald-700">₹{order.advancePayment.toLocaleString()}</span>
                                <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-black/5 text-black/70 border border-black/10">
                                  {order.paymentMethod}
                                </span>
                              </div>
                              {balance > 0 ? (
                                <div className="text-[10px] text-amber-700 font-medium">
                                  Due: <strong className="font-bold">₹{balance.toLocaleString()}</strong>
                                </div>
                              ) : (
                                <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
                                  <CheckmarkCircle01Icon className="w-3 h-3 text-emerald-600" /> Fully Paid
                                </div>
                              )}
                            </div>
                          </Table.Cell>

                          {/* Action Buttons */}
                          <Table.Cell className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* View Order Details Page -> Navigates to /orders/:orderId */}
                              <button
                                onClick={() => navigate(`/orders/${order.id}`)}
                                title="View Order Details Page"
                                className="p-1.5 rounded-lg hover:bg-black/5 text-black/60 hover:text-black transition-colors cursor-pointer"
                              >
                                <ViewIcon className="w-4 h-4" />
                              </button>

                              {/* Edit Order Page -> Navigates to /orders/:orderId/edit */}
                              <button
                                onClick={() => navigate(`/orders/${order.id}/edit`)}
                                title="Edit Order Details"
                                className="p-1.5 rounded-lg hover:bg-black/5 text-black/60 hover:text-black transition-colors cursor-pointer"
                              >
                                <PencilEdit02Icon className="w-4 h-4" />
                              </button>

                              {/* Download Order PDF */}
                              <button
                                onClick={() => handlePrintA4Bill(order)}
                                title="Download Order PDF"
                                className="p-1.5 rounded-lg bg-black text-white hover:bg-black/80 transition-colors cursor-pointer"
                              >
                                <PrinterIcon className="w-4 h-4" />
                              </button>

                              {/* Complete Order Button - Only shown for active orders */}
                              {!order.isCompleted && (
                                <button
                                  onClick={() => handleToggleCompleteOrder(order)}
                                  title="Mark Order as Completed"
                                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 border shadow-2xs bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700"
                                >
                                  <CheckmarkCircle01Icon className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Delete Order Button */}
                              <button
                                type="button"
                                onClick={() => requestDeleteOrder(order)}
                                title="Delete Order"
                                className="p-1.5 rounded-lg hover:bg-rose-50 text-black/60 hover:text-rose-600 transition-colors cursor-pointer"
                              >
                                <Delete02Icon className="w-4 h-4" />
                              </button>
                            </div>
                          </Table.Cell>
                        </Table.Row>
                      )
                    })}
                  </Table.Body>
                </Table.Content>
              </Table.ScrollContainer>
            </Table>

            {/* HEROUI PAGINATION */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-[#edf0f5] text-xs">
                <span className="text-black/50">
                  Page <strong>{activePage}</strong> of <strong>{totalPages}</strong>
                </span>

                <Pagination>
                  <Pagination.Content className="flex items-center gap-1">
                    <Pagination.Item>
                      <Pagination.Previous
                        onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        isDisabled={activePage === 1}
                        className="px-2.5 py-1.5 rounded-xl border border-[#eceef4] bg-white text-xs font-semibold text-black hover:bg-black/5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-all flex items-center gap-1"
                      >
                        <ArrowLeft01Icon className="size-3.5" />
                        <span>Prev</span>
                      </Pagination.Previous>
                    </Pagination.Item>
                    <Pagination.Item>
                      <Pagination.Next
                        onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        isDisabled={activePage === totalPages}
                        className="px-2.5 py-1.5 rounded-xl border border-[#eceef4] bg-white text-xs font-semibold text-black hover:bg-black/5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-all flex items-center gap-1"
                      >
                        <span>Next</span>
                      </Pagination.Next>
                    </Pagination.Item>
                  </Pagination.Content>
                </Pagination>
              </div>
            )}
          </div>
        )}
      </div>

      {/* HEROUI MODAL: DELETE ORDER CONFIRMATION */}
      <Modal
        isOpen={Boolean(orderToDelete)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeleteError('')
            setOrderToDelete(null)
          }
        }}
      >
        <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Modal.Container className="w-full max-w-md">
            <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4">
              <div className="flex flex-col items-center">
                <div className="size-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100 shadow-xs">
                  <Alert02Icon className="size-5" />
                </div>
                <Modal.Heading className="text-base font-bold text-[#171725] pt-3.5">
                  Delete Order
                </Modal.Heading>
                <p className="text-xs text-center text-black/60 leading-relaxed pt-1">
                  Are you sure you want to delete order{' '}
                  <strong className="text-[#171725] font-semibold font-mono">
                    {orderToDelete?.id}
                  </strong>
                  {orderToDelete?.clientName ? (
                    <>
                      {' '}
                      for{' '}
                      <strong className="text-[#171725] font-semibold">
                        {orderToDelete.clientName}
                      </strong>
                    </>
                  ) : null}
                  ? This action cannot be undone.
                </p>
              </div>

              {deleteError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold text-center">
                  {deleteError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="light"
                  isDisabled={isDeleting}
                  onPress={() => {
                    setDeleteError('')
                    setOrderToDelete(null)
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-black/60 hover:text-black rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="solid"
                  onPress={confirmDeleteOrder}
                  isDisabled={isDeleting}
                  className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Delete02Icon className="size-3.5" />
                  <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
                </Button>
              </div>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

    </div>
  )
}
