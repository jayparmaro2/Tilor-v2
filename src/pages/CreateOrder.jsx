import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Input, Select, ListBox, Modal } from '@heroui/react'
import {
  Search01Icon,
  Add01Icon,
  Cancel01Icon,
  Alert02Icon,
  ArrowLeft01Icon,
  Delete02Icon,
  RulerIcon,
  Image01Icon,
  ViewIcon
} from 'hugeicons-react'
import { getStoredMeasurementTemplates } from '../constants/measurementTemplates'
import { measurementService, orderWorkflowService } from '../services'
import { useAtelier } from '../hooks/useAtelier'
import {
  CACHE_KEYS,
  useCustomersData,
  useDataCache,
  useOrdersData
} from '../hooks/useAtelierData'

export default function CreateOrder() {
  const navigate = useNavigate()
  const { orderId } = useParams()
  const isEditMode = !!orderId

  const { atelierSettings } = useAtelier()
  const { data: customers, setData: setCustomers } = useCustomersData()
  const { data: orders, setData: setOrders } = useOrdersData()
  const { invalidate } = useDataCache()

  const [measurementTemplates] = useState(getStoredMeasurementTemplates)
  const [activeLightboxImage, setActiveLightboxImage] = useState(null)
  const [submitError, setSubmitError] = useState('')
  const [measurementError, setMeasurementError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSavingMeasurement, setIsSavingMeasurement] = useState(false)

  const existingOrder = useMemo(
    () =>
      (orders || []).find(
        (o) => o.id === orderId || o.documentId === orderId || o.orderNumber === orderId
      ),
    [orders, orderId]
  )

  // New Order Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [clientSelectSearchQuery, setClientSelectSearchQuery] = useState('')
  const [isUrgent, setIsUrgent] = useState(false)
  const [deliveryDate, setDeliveryDate] = useState('')
  const [tailorLead, setTailorLead] = useState(atelierSettings?.masterTailorName || 'Master Antonio')
  const [orderNotes, setOrderNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('UPI') // UPI or Cash
  const [advancePayment, setAdvancePayment] = useState('')

  // Itemized Dress Items State
  const [dressItems, setDressItems] = useState([
    { id: Date.now(), dressType: 'Kurti', qty: 1, price: '' }
  ])

  // Design Images attached ({ id?: number, url: string, file?: File })
  const [designImageItems, setDesignImageItems] = useState([])
  const designImages = useMemo(() => designImageItems.map((img) => img.url), [designImageItems])

  // Pre-fill form when in edit mode
  useEffect(() => {
    if (existingOrder) {
      setSelectedCustomerId(String(existingOrder.customerDocumentId || existingOrder.customerId || ''))
      setIsUrgent(!!existingOrder.isUrgent)
      setDeliveryDate(existingOrder.deliveryDate || '')
      setTailorLead(existingOrder.tailorLead || atelierSettings?.masterTailorName || 'Master Antonio')
      setOrderNotes(existingOrder.notes || '')
      setPaymentMethod(existingOrder.paymentMethod || 'UPI')
      setAdvancePayment(String(existingOrder.advancePayment || ''))
      setDressItems(
        existingOrder.items?.length > 0
          ? existingOrder.items.map((item, idx) => ({
              id: item.id || Date.now() + idx,
              dressType: item.dressType || 'Kurti',
              qty: item.qty || 1,
              price: item.price || ''
            }))
          : [{ id: Date.now(), dressType: 'Kurti', qty: 1, price: '' }]
      )
      setDesignImageItems(
        Array.isArray(existingOrder.referenceMedia) && existingOrder.referenceMedia.length > 0
          ? existingOrder.referenceMedia.map((m) => ({ id: m.id, url: m.url }))
          : (existingOrder.designImages || []).map((url) => ({ url }))
      )
    }
  }, [existingOrder, atelierSettings?.masterTailorName])

  // Modal for Adding New Measurement for Client
  const [isAddMeasurementModalOpen, setIsAddMeasurementModalOpen] = useState(false)
  const [newMeasurement, setNewMeasurement] = useState({
    dressType: 'Kurti',
    note: '',
    values: {
      Chest: '',
      Waist: '',
      Hip: '',
      Shoulder: '',
      Sleeve: '',
      Length: '',
      Neck: ''
    }
  })

  // Selected customer helper
  const selectedCustomer = (customers || []).find(
    (c) => String(c.documentId || c.id) === String(selectedCustomerId)
  )

  // Filtered clients for dropdown search
  const filteredSelectCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(clientSelectSearchQuery.toLowerCase()) ||
      c.phone.toLowerCase().includes(clientSelectSearchQuery.toLowerCase())
  )

  // Available dress types with saved measurements for the selected customer (memoized)
  const clientAvailableDressTypes = useMemo(() => {
    return Array.from(new Set(selectedCustomer?.measurements?.map((m) => m.dressType) || []))
  }, [selectedCustomer])

  const availableDressTypeOptions = useMemo(() => {
    return clientAvailableDressTypes.length > 0
      ? clientAvailableDressTypes
      : Object.keys(measurementTemplates)
  }, [clientAvailableDressTypes, measurementTemplates])

  // Automatically update dress items' dressType when selected client changes
  useEffect(() => {
    if (clientAvailableDressTypes.length > 0) {
      setDressItems((prev) =>
        prev.map((item) =>
          clientAvailableDressTypes.includes(item.dressType)
            ? item
            : { ...item, dressType: clientAvailableDressTypes[0] }
        )
      )
    }
  }, [clientAvailableDressTypes])

  // Calculate order items price sum
  const calculatedSubtotal = dressItems.reduce((sum, item) => {
    const itemTotal = (Number(item.price) || 0) * (Number(item.qty) || 1)
    return sum + itemTotal
  }, 0)

  const advancePaidNumber = Number(advancePayment) || 0
  const remainingBalance = Math.max(0, calculatedSubtotal - advancePaidNumber)

  // Handle adding dress item to form
  const handleAddDressItem = () => {
    setDressItems((prev) => [
      ...prev,
      {
        id: Date.now(),
        dressType: availableDressTypeOptions[0] || 'Kurti',
        qty: 1,
        price: ''
      }
    ])
  }

  // Handle removing dress item
  const handleRemoveDressItem = (id) => {
    if (dressItems.length === 1) return
    setDressItems((prev) => prev.filter((item) => item.id !== id))
  }

  // Handle dress item input change
  const handleItemChange = (id, field, value) => {
    setDressItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    )
  }

  // Handle image upload / selection
  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    const additions = files.map((file) => ({
      file,
      url: URL.createObjectURL(file)
    }))
    setDesignImageItems((prev) => [...prev, ...additions])
    e.target.value = ''
  }

  const handleRemoveImage = (index) => {
    setDesignImageItems((prev) => {
      const target = prev[index]
      if (target?.file && target.url?.startsWith('blob:')) {
        URL.revokeObjectURL(target.url)
      }
      return prev.filter((_, i) => i !== index)
    })
  }

  // Open New Measurement Modal
  const openNewMeasurementForSelectedClient = () => {
    if (!selectedCustomer) return
    setMeasurementError('')
    setNewMeasurement({
      dressType: 'Kurti',
      note: 'Recorded during order creation',
      values: {
        Chest: '',
        Waist: '',
        Hip: '',
        Shoulder: '',
        Sleeve: '',
        Length: '',
        Neck: ''
      }
    })
    setIsAddMeasurementModalOpen(true)
  }

  // Handle change of dress type in new measurement form
  const handleMeasurementDressTypeChange = (type) => {
    const fields = measurementTemplates[type] || ['Chest', 'Waist', 'Length']
    const newVals = {}
    fields.forEach((f) => {
      newVals[f] = ''
    })
    setNewMeasurement({
      ...newMeasurement,
      dressType: type,
      values: newVals
    })
  }

  // Save new measurement for selected customer
  const handleSaveNewMeasurement = async (e) => {
    e?.preventDefault()
    if (!selectedCustomer) return
    setMeasurementError('')
    setIsSavingMeasurement(true)

    try {
      const createdMeas = await measurementService.createMeasurement({
        customerDocumentId: selectedCustomer.documentId || selectedCustomer.id,
        dressType: newMeasurement.dressType,
        versionNumber: (selectedCustomer.measurements?.length || 0) + 1,
        values: newMeasurement.values,
        note: newMeasurement.note || 'Custom fitting recorded'
      })

      setCustomers((prev) =>
        (prev || []).map((cust) => {
          if (String(cust.documentId || cust.id) === String(selectedCustomer.documentId || selectedCustomer.id)) {
            const updatedMeasurements = [...(cust.measurements || []), createdMeas]
            return {
              ...cust,
              measurementsCount: updatedMeasurements.length,
              measurements: updatedMeasurements
            }
          }
          return cust
        })
      )
      invalidate([CACHE_KEYS.customers, CACHE_KEYS.measurements])
      setIsAddMeasurementModalOpen(false)
    } catch (err) {
      setMeasurementError(err?.message || 'Failed to save measurement.')
    } finally {
      setIsSavingMeasurement(false)
    }
  }

  // Handle Create Order Submit
  const handleCreateOrderSubmit = async (e) => {
    e?.preventDefault()
    setSubmitError('')

    if (!selectedCustomer) {
      setSubmitError('Please select a client first.')
      return
    }

    if (calculatedSubtotal <= 0) {
      setSubmitError('Please enter at least one dress item with price.')
      return
    }

    setIsSubmitting(true)
    try {
      const retainedMediaIds = designImageItems
        .filter((img) => img.id && !img.file)
        .map((img) => img.id)
      const newImageFiles = designImageItems
        .filter((img) => img.file)
        .map((img) => img.file)

      const savedOrder = await orderWorkflowService.saveOrderWithBilling({
        isEditMode,
        existingOrder,
        input: {
          customerDocumentId: selectedCustomer.documentId || selectedCustomer.id,
          deliveryDate: deliveryDate || existingOrder?.deliveryDate,
          isUrgent,
          orderStatus: existingOrder?.orderStatus,
          isCompleted: existingOrder?.isCompleted,
          tailorLead,
          items: dressItems.map((item) => ({
            dressType: item.dressType || 'Other',
            qty: Number(item.qty) || 1,
            price: Number(item.price) || 0,
            itemNotes: item.itemNotes || item.notes || ''
          })),
          advancePayment: advancePaidNumber,
          paymentMethod,
          notes: orderNotes
        },
        newImageFiles,
        retainedMediaIds,
        atelierSettings
      })

      if (isEditMode) {
        setOrders((prev) =>
          (prev || []).map((o) => (o.documentId === savedOrder.documentId ? savedOrder : o))
        )
      } else {
        setOrders((prev) => [savedOrder, ...(prev || [])])
      }

      invalidate([CACHE_KEYS.orders, CACHE_KEYS.invoices, CACHE_KEYS.payments, CACHE_KEYS.customers])
      navigate(`/orders/${savedOrder.id}`)
    } catch (err) {
      setSubmitError(err?.message || 'Failed to save order. Please check details and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex-1 p-4 pt-0">

      {/* Page Header */}
      <div className="flex items-center justify-between border-b border-[#edf0f5] pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="p-2 rounded-xl bg-white border border-[#eceef4] text-black/70 hover:text-black hover:bg-black/5 transition-colors cursor-pointer"
          >
            <ArrowLeft01Icon className="size-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/orders')}
          className="px-4 py-2 bg-white border border-[#eceef4] text-black font-semibold rounded-xl text-xs hover:bg-black/5 cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <form onSubmit={handleCreateOrderSubmit} className="space-y-6 text-xs">

        {/* STEP 1: CLIENT SELECTION & MEASUREMENTS SHEET */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-[#171725] text-sm flex items-center gap-2">Client *</h3>
              <p className="text-xs text-black/50">Pick a registered client to automatically load their measurement specs.</p>
            </div>

            {selectedCustomer && (
              <button
                type="button"
                onClick={openNewMeasurementForSelectedClient}
                className="px-3 py-1.5 bg-black text-white rounded-xl font-bold flex items-center gap-1.5 text-xs cursor-pointer hover:bg-black/80 transition-colors shadow-2xs"
              >
                Add New Measurement for {selectedCustomer.name}
              </button>
            )}
          </div>

          <Select
            selectedKey={selectedCustomerId ? String(selectedCustomerId) : null}
            placeholder="-- Choose Client from Customer Data --"
            onSelectionChange={(key) => setSelectedCustomerId(String(key))}
            className="w-full"
          >
            <Select.Trigger className="w-full px-4 py-2.5 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs flex items-center justify-between focus:outline-none focus:border-black/30 cursor-pointer">
              <Select.Value className="text-black font-semibold text-xs" />
              <Select.Indicator className="size-3.5 text-black/50" />
            </Select.Trigger>
            <Select.Popover className="bg-white border border-[#edf0f5] rounded-2xl shadow-2xl p-2 z-50 min-w-[340px] space-y-2">
              <div className="relative flex items-center bg-[#f8f9fc] border border-[#eceef4] rounded-xl px-3 py-1.5 focus-within:border-black/30 transition-all">
                <Search01Icon className="size-3.5 text-black/40 shrink-0" />
                <input
                  type="text"
                  placeholder="Search client by name or phone number..."
                  value={clientSelectSearchQuery}
                  onChange={(e) => setClientSelectSearchQuery(e.target.value)}
                  className="w-full bg-transparent text-xs text-black placeholder:text-black/40 focus:outline-none ml-2 font-medium"
                />
                {clientSelectSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setClientSelectSearchQuery('')}
                    className="text-black/40 hover:text-black p-0.5 rounded cursor-pointer"
                  >
                    <Cancel01Icon className="size-3" />
                  </button>
                )}
              </div>

              <ListBox className="text-xs space-y-0.5 max-h-56 overflow-y-auto">
                {filteredSelectCustomers.length === 0 ? (
                  <ListBox.Item
                    id="__no_matching_client__"
                    isDisabled
                    textValue={`No client matching "${clientSelectSearchQuery}"`}
                    className="px-3 py-3 text-black/40 italic text-center text-xs pointer-events-none"
                  >
                    No client matching "{clientSelectSearchQuery}"
                  </ListBox.Item>
                ) : (
                  filteredSelectCustomers.map((c) => (
                    <ListBox.Item
                      key={c.id}
                      id={String(c.id)}
                      className="px-3 py-2 rounded-lg hover:bg-black/5 cursor-pointer font-medium flex items-center justify-between gap-4"
                    >
                      <span className="font-bold text-[#171725]">{c.name} ({c.gender})</span>
                      <span className="text-[11px] text-black/50 font-mono font-semibold">{c.phone}</span>
                    </ListBox.Item>
                  ))
                )}
              </ListBox>
            </Select.Popover>
          </Select>

          {/* SHOW SELECTED CLIENT SAVED MEASUREMENTS */}
          {selectedCustomer && (
            <div className="mt-4 pt-3 border-t border-[#edf0f5] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-black/70 flex items-center gap-1.5 text-xs">Client Saved Measurement Sheets ({selectedCustomer.measurements?.length || 0}) :</span>
              </div>

              {selectedCustomer.measurements && selectedCustomer.measurements.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {selectedCustomer.measurements.map((m) => (
                    <div key={m.id} className="bg-[#f8f9fc] p-3 rounded-xl border border-[#eceef4] text-[11px] space-y-1.5">
                      <div className="flex justify-between items-center font-bold">
                        <span className="text-[#171725] text-xs">{m.dressType} ({m.version})</span>
                        <span className="text-[10px] text-black/40">{m.date}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-2 gap-y-1 text-black/70">
                        {Object.entries(m.values || {}).map(([k, v]) => (
                          <span key={k} className="bg-white px-2 py-0.5 rounded border border-[#eceef4]">
                            <strong>{k}:</strong> {v}"
                          </span>
                        ))}
                      </div>
                      {m.note && <p className="text-[10px] text-black/50 italic mt-1">Note: {m.note}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
                  <span>No saved measurements recorded for {selectedCustomer.name} yet.</span>
                  <button
                    type="button"
                    onClick={openNewMeasurementForSelectedClient}
                    className="px-3 py-1.5 bg-amber-700 text-white rounded-xl font-bold text-xs cursor-pointer"
                  >
                    + Add Measurement Sheet
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* STEP 2: MULTIPLE DRESS ITEMS & PRICING */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#edf0f5] pb-3">
            <div>
              <h3 className="font-bold text-[#171725] text-sm flex items-center gap-2">Multiple Dress Items & Pricing *</h3>
              <p className="text-xs text-black/50">Add one or multiple garments for this order.</p>
            </div>

            <button
              type="button"
              onClick={handleAddDressItem}
              className="px-3.5 py-1.5 bg-black/5 hover:bg-black/10 text-black font-bold rounded-xl flex items-center gap-1.5 text-xs cursor-pointer border border-black/10 transition-colors"
            >
              <Add01Icon className="size-3.5" /> Add Dress Item
            </button>
          </div>

          <div className="space-y-3">
            {dressItems.map((item, index) => (
              <div key={item.id} className="p-4 bg-[#f8f9fc] border border-[#eceef4] rounded-xl space-y-3 relative">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#171725] text-xs">Dress Item #{index + 1}</span>
                  {dressItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDressItem(item.id)}
                      className="text-rose-600 hover:text-rose-800 p-1 rounded hover:bg-rose-50 cursor-pointer"
                    >
                      <Delete02Icon className="size-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="font-bold text-black/60 text-xs">Dress Type</label>
                    <Select
                      selectedKey={item.dressType}
                      onSelectionChange={(key) => handleItemChange(item.id, 'dressType', String(key))}
                      className="w-full mt-1"
                    >
                      <Select.Trigger className="w-full px-3.5 py-2 bg-white border border-[#eceef4] rounded-xl text-xs flex items-center justify-between focus:outline-none focus:border-black/30 cursor-pointer">
                        <Select.Value className="text-black font-semibold text-xs" />
                        <Select.Indicator className="size-3.5 text-black/50" />
                      </Select.Trigger>
                      <Select.Popover className="bg-white border border-[#edf0f5] rounded-xl shadow-xl p-1 z-50 min-w-[160px]">
                        <ListBox className="text-xs space-y-0.5 max-h-48 overflow-y-auto">
                          {availableDressTypeOptions.map((dt) => (
                            <ListBox.Item key={dt} id={dt} className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium">
                              {dt}
                            </ListBox.Item>
                          ))}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-bold text-black/60 text-xs">Qty</label>
                      <Input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => handleItemChange(item.id, 'qty', e.target.value)}
                        className="w-full mt-1 px-3 py-2 bg-white border border-[#eceef4] rounded-xl text-center font-bold text-xs"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-black/60 text-xs">Price (₹)</label>
                      <Input
                        type="number"
                        placeholder="2500"
                        value={item.price}
                        onChange={(e) => handleItemChange(item.id, 'price', e.target.value)}
                        className="w-full mt-1 px-3 py-2 bg-white border border-[#eceef4] rounded-xl font-bold text-right text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CALCULATED SUBTOTAL */}
          <div className="p-3 bg-black/5 rounded-xl flex items-center justify-between border border-black/10">
            <span className="font-bold text-black/70 text-xs">Subtotal Order Amount:</span>
            <span className="font-bold text-base text-[#171725]">₹{calculatedSubtotal.toLocaleString()}</span>
          </div>
        </div>

        {/* STEP 3: ADVANCE PAYMENT, METHOD (UPI/CASH) & TAILOR LEAD */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
          <h3 className="font-bold text-[#171725] text-sm flex items-center gap-2 border-b border-[#edf0f5] pb-3">Payment & Delivery Terms</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="font-bold text-black/70 text-xs">Advance Payment (₹)</label>
              <Input
                type="number"
                placeholder="e.g. 1000"
                value={advancePayment}
                onChange={(e) => setAdvancePayment(e.target.value)}
                className="w-full mt-1 px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl font-bold text-xs"
              />
              <div className="mt-1 text-[11px] text-black/50">
                Remaining Balance Due: <strong className="text-amber-700">₹{remainingBalance.toLocaleString()}</strong>
              </div>
            </div>

            <div>
              <label className="font-bold text-black/70 text-xs">Payment Method</label>
              <Select
                selectedKey={paymentMethod}
                onSelectionChange={(key) => setPaymentMethod(String(key))}
                className="w-full mt-1"
              >
                <Select.Trigger className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs flex items-center justify-between focus:outline-none cursor-pointer">
                  <Select.Value className="text-black font-semibold text-xs" />
                  <Select.Indicator className="size-3.5 text-black/50" />
                </Select.Trigger>
                <Select.Popover className="bg-white border border-[#edf0f5] rounded-xl shadow-xl p-1 z-50 min-w-[160px]">
                  <ListBox className="text-xs space-y-0.5">
                    <ListBox.Item id="UPI" className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium">
                      UPI (GooglePay / PhonePe)
                    </ListBox.Item>
                    <ListBox.Item id="Cash" className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium">
                      Cash Payment
                    </ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
            </div>

            <div>
              <label className="font-bold text-black/70 text-xs">Delivery Target Date *</label>
              <Input
                type="date"
                required
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full mt-1 px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs font-semibold"
              />
            </div>
          </div>
        </div>

        {/* STEP 4: URGENT ORDER & DESIGN IMAGES */}
        <div className="bg-white p-5 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4">
          <label className="flex items-center gap-2.5 cursor-pointer p-3 bg-rose-50 border border-rose-200 rounded-xl">
            <input
              type="checkbox"
              checked={isUrgent}
              onChange={(e) => setIsUrgent(e.target.checked)}
              className="size-4 accent-rose-600 rounded"
            />
            <span className="font-bold text-rose-800 text-xs flex items-center gap-1.5">
              <Alert02Icon className="size-4 text-rose-600" /> Mark as Urgent Order (High Priority Crafting Schedule)
            </span>
          </label>

          <div className="space-y-2">
            <label className="font-bold text-[#171725] text-xs flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Image01Icon className="size-4 text-black/50" /> Design Reference Images (Single / Multiple)
              </span>
              <span className="text-xs text-black/40">Upload pattern sketches or dress photos</span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <label className="px-4 py-2 bg-black/5 hover:bg-black/10 text-black rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer border border-black/10 transition-colors">
                <Image01Icon className="size-4" />
                <span>Upload Images</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            {designImages.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {designImages.map((imgUrl, i) => (
                  <div
                    key={i}
                    onClick={() => setActiveLightboxImage(imgUrl)}
                    className="relative group size-20 rounded-xl overflow-hidden border border-[#eceef4] shadow-2xs cursor-pointer hover:border-black/40 hover:shadow-md transition-all"
                    title="Click for full view lightbox"
                  >
                    <img src={imgUrl} alt="Design preview" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                      <ViewIcon className="size-4" />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemoveImage(i)
                      }}
                      className="absolute top-1 right-1 bg-black/70 hover:bg-black text-white p-1 rounded-md text-[10px] cursor-pointer z-10"
                      title="Remove image"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="font-bold text-black/70 text-xs">Special Tailoring Instructions / Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Deliver in luxury velvet bag. Extra margin near waist."
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              className="w-full mt-1 p-3 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs"
            />
          </div>
        </div>

        {/* SUBMIT BUTTON */}
        {submitError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 font-semibold rounded-xl text-xs">
            {submitError}
          </div>
        )}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="px-5 py-2.5 rounded-xl border border-[#eceef4] bg-white text-xs font-bold text-black hover:bg-black/5 cursor-pointer"
          >
            Cancel
          </button>
          <Button
            type="submit"
            variant="solid"
            isDisabled={isSubmitting}
            className="px-6 py-2.5 rounded-xl bg-black hover:bg-black/80 text-white text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEditMode ? 'Update Order Details' : 'Create Order'}
          </Button>
        </div>
      </form>

      {/* HEROUI SUB-MODAL: ADD NEW MEASUREMENT FOR SELECTED CLIENT */}
      <Modal
        isOpen={isAddMeasurementModalOpen}
        onOpenChange={(open) => setIsAddMeasurementModalOpen(open)}
      >
        <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Modal.Container className="w-full max-w-md">
            <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4">
              <Modal.Header className="flex items-center justify-between border-b border-[#edf0f5] pb-3">
                <div className="flex items-center gap-2">
                  <RulerIcon className="size-4 text-black/60" />
                  <Modal.Heading className="text-base font-bold text-[#171725]">
                    Add Measurement for {selectedCustomer?.name}
                  </Modal.Heading>
                </div>
                <Modal.CloseTrigger className="p-1.5 rounded-lg hover:bg-black/5 text-black/40 cursor-pointer">
                  <Cancel01Icon className="size-4" />
                </Modal.CloseTrigger>
              </Modal.Header>

              <Modal.Body>
                <form onSubmit={handleSaveNewMeasurement} className="space-y-3.5 text-xs">
                  {measurementError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold">
                      {measurementError}
                    </div>
                  )}
                  <div>
                    <label className="font-bold text-black/70">Dress Type</label>
                    <Select
                      selectedKey={newMeasurement.dressType}
                      onSelectionChange={(key) => handleMeasurementDressTypeChange(String(key))}
                      className="w-full mt-1"
                    >
                      <Select.Trigger className="w-full px-3 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs font-bold flex items-center justify-between focus:outline-none cursor-pointer">
                        <Select.Value className="text-black font-semibold text-xs" />
                        <Select.Indicator className="size-3.5 text-black/50" />
                      </Select.Trigger>
                      <Select.Popover className="bg-white border border-[#edf0f5] rounded-xl shadow-xl p-1 z-50 min-w-[140px]">
                        <ListBox className="text-xs space-y-0.5 max-h-48 overflow-y-auto">
                          {Object.keys(measurementTemplates).map((dt) => (
                            <ListBox.Item key={dt} id={dt} className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium">
                              {dt}
                            </ListBox.Item>
                          ))}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 max-h-48 overflow-y-auto p-1">
                    {Object.keys(newMeasurement.values).map((fieldName) => (
                      <div key={fieldName}>
                        <label className="font-bold text-black/60 text-[11px]">{fieldName} (inches)</label>
                        <Input
                          type="number"
                          step="0.5"
                          placeholder="e.g. 36"
                          value={newMeasurement.values[fieldName]}
                          onChange={(e) =>
                            setNewMeasurement({
                              ...newMeasurement,
                              values: {
                                ...newMeasurement.values,
                                [fieldName]: e.target.value
                              }
                            })
                          }
                          className="w-full mt-1 px-3 py-1.5 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs font-semibold"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="font-bold text-black/70 text-[11px]">Fitting Notes / Instructions</label>
                    <Input
                      type="text"
                      placeholder="e.g. Padded front, deep neck"
                      value={newMeasurement.note}
                      onChange={(e) => setNewMeasurement({ ...newMeasurement, note: e.target.value })}
                      className="w-full mt-1 px-3 py-1.5 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs"
                    />
                  </div>

                  <Modal.Footer className="flex items-center justify-end gap-2 pt-3 border-t border-[#edf0f5]">
                    <Button
                      type="button"
                      variant="light"
                      onPress={() => setIsAddMeasurementModalOpen(false)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-black/60 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="solid"
                      isDisabled={isSavingMeasurement}
                      className="px-4 py-1.5 text-xs font-bold bg-black text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSavingMeasurement ? 'Saving...' : 'Save Measurement'}
                    </Button>
                  </Modal.Footer>
                </form>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* LIGHTBOX MODAL FOR FULL SCREEN IMAGE PREVIEW */}
      {activeLightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveLightboxImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setActiveLightboxImage(null)}
              className="absolute -top-12 right-0 bg-white/20 hover:bg-white/40 text-white p-2 rounded-full backdrop-blur-md cursor-pointer transition-all flex items-center gap-1 text-xs font-bold px-3"
              title="Close Preview"
            >
              <Cancel01Icon className="size-4" /> Close
            </button>
            <img
              src={activeLightboxImage}
              alt="Full view design sketch"
              className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl border border-white/20"
            />
          </div>
        </div>
      )}

    </div>
  )
}
