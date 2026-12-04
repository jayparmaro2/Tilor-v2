import React, { useState, useMemo } from 'react'
import {
  Button,
  Input,
  SearchField,
  Modal,
  Select,
  ListBox,
  Pagination
} from '@heroui/react'
import {
  Search01Icon,
  Add01Icon,
  Cancel01Icon,
  CallIcon,
  PencilEdit02Icon,
  Delete02Icon,
  RulerIcon,
  Alert02Icon,
  Calendar01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  PrinterIcon
} from 'hugeicons-react'
import { getStoredMeasurementTemplates } from '../constants/measurementTemplates'
import { measurementService } from '../services'
import { downloadMeasurementPdf } from '../utils/receiptPdf'
import { useAtelier } from '../hooks/useAtelier'
import {
  CACHE_KEYS,
  useCustomersData,
  useDataCache,
  useMeasurementsData
} from '../hooks/useAtelierData'

const ITEMS_PER_PAGE = 9

export default function Measurements() {
  const { atelierSettings } = useAtelier()
  const { data: customers } = useCustomersData()
  const {
    data: allMeasurements,
    loading,
    error,
    refetch,
    setData: setMeasurements
  } = useMeasurementsData()
  const { invalidate } = useDataCache()

  const [templates] = useState(getStoredMeasurementTemplates)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDressType, setSelectedDressType] = useState('ALL')
  const [actionError, setActionError] = useState('')
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const DRESS_TYPES = useMemo(() => Object.keys(templates), [templates])
  const DEFAULT_MEASUREMENT_FIELDS = templates

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingMeasurement, setEditingMeasurement] = useState(null)
  const [viewingMeasurement, setViewingMeasurement] = useState(null)
  const [measurementToDelete, setMeasurementToDelete] = useState(null)

  // Form State (Default empty with placeholders)
  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    customerPhone: '',
    dressType: '',
    version: 'Version 1',
    versionNumber: 1,
    date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    values: {}
  })

  // Filter measurements
  const filteredMeasurements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return allMeasurements.filter((item) => {
      const matchesSearch =
        !query ||
        item.customerName.toLowerCase().includes(query) ||
        item.customerPhone.includes(query) ||
        item.dressType.toLowerCase().includes(query)

      const matchesType =
        selectedDressType === 'ALL' || item.dressType === selectedDressType

      return matchesSearch && matchesType
    })
  }, [allMeasurements, searchQuery, selectedDressType])

  // Pagination calculations (9 items per page)
  const totalPages = Math.ceil(filteredMeasurements.length / ITEMS_PER_PAGE) || 1
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedMeasurements = filteredMeasurements.slice(startIndex, endIndex)

  // Download A4 Measurement Sheet PDF
  const handlePrint = () => {
    downloadMeasurementPdf(viewingMeasurement, atelierSettings)
  }

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingMeasurement(null)
    setFormError('')
    setFormData({
      customerId: '',
      customerName: '',
      customerPhone: '',
      dressType: '',
      version: 'Version 1',
      versionNumber: 1,
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      values: {}
    })
    setIsAddModalOpen(true)
  }

  // Open Edit Modal
  const handleOpenEditModal = (item) => {
    setEditingMeasurement(item)
    setFormError('')
    setFormData({
      customerId: String(item.customerDocumentId || item.customerId || ''),
      customerName: item.customerName,
      customerPhone: item.customerPhone,
      dressType: item.dressType,
      version: item.version,
      versionNumber: item.versionNumber || 1,
      date: item.date,
      values: item.values || {}
    })
    setIsAddModalOpen(true)
  }

  // Handle Customer Selection in Modal
  const handleCustomerSelect = (customerId) => {
    const found = customers.find((c) => String(c.id) === String(customerId))
    if (found) {
      setFormData((prev) => ({
        ...prev,
        customerId: String(found.documentId || found.id),
        customerName: found.name,
        customerPhone: found.phone
      }))
    }
  }

  // Handle Dress Type Change in Modal
  const handleDressTypeChange = (newType) => {
    const fields = DEFAULT_MEASUREMENT_FIELDS[newType] || ['Chest', 'Waist', 'Length']
    const newValues = {}
    fields.forEach((f) => {
      newValues[f] = formData.values[f] || ''
    })

    setFormData((prev) => ({
      ...prev,
      dressType: newType,
      values: newValues
    }))
  }

  // Save Add/Edit
  const handleSaveMeasurement = async (e) => {
    e?.preventDefault()
    if (!formData.customerId || !formData.dressType) return

    setFormError('')
    setIsSaving(true)

    try {
      if (editingMeasurement) {
        const updated = await measurementService.updateMeasurement(editingMeasurement.documentId, {
          customerDocumentId: formData.customerId,
          dressType: formData.dressType,
          versionNumber: formData.versionNumber || editingMeasurement.versionNumber || 1,
          values: formData.values,
          note: editingMeasurement.note || ''
        })
        setMeasurements((prev) =>
          (prev || []).map((m) => (m.documentId === editingMeasurement.documentId ? updated : m))
        )
      } else {
        const existingForClientAndType = (allMeasurements || []).filter(
          (m) =>
            String(m.customerDocumentId || m.customerId) === String(formData.customerId) &&
            m.dressType === formData.dressType
        ).length
        const created = await measurementService.createMeasurement({
          customerDocumentId: formData.customerId,
          dressType: formData.dressType,
          versionNumber: existingForClientAndType + 1,
          values: formData.values,
          note: ''
        })
        setMeasurements((prev) => [created, ...(prev || [])])
      }

      invalidate([CACHE_KEYS.measurements, CACHE_KEYS.customers])
      setIsAddModalOpen(false)
      setEditingMeasurement(null)
    } catch (err) {
      setFormError(err?.message || 'Failed to save measurement record.')
    } finally {
      setIsSaving(false)
    }
  }

  // Delete measurement
  const handleConfirmDelete = async () => {
    if (!measurementToDelete) return
    setIsDeleting(true)
    setActionError('')
    try {
      await measurementService.deleteMeasurement(measurementToDelete.documentId)
      setMeasurements((prev) =>
        (prev || []).filter((m) => m.documentId !== measurementToDelete.documentId)
      )
      invalidate([CACHE_KEYS.measurements, CACHE_KEYS.customers])
      if (viewingMeasurement?.id === measurementToDelete.id) {
        setViewingMeasurement(null)
      }
      setMeasurementToDelete(null)
    } catch (err) {
      setActionError(err?.message || 'Failed to delete measurement record.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6 pt-1">

      {/* Top Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center">
        {/* HeroUI Search Field */}
        <SearchField
          value={searchQuery}
          onChange={(val) => {
            setSearchQuery(val)
            setCurrentPage(1)
          }}
          className="flex-1 w-full"
        >
          <SearchField.Group className="relative flex items-center bg-white border border-[#eceef4] rounded-xl px-3.5 py-1.5 transition-all">
            <Search01Icon className="w-4 h-4 text-black/40 shrink-0" />
            <SearchField.Input
              placeholder="Search by customer or dress type..."
              className="w-full bg-transparent text-xs text-black placeholder:text-black/40 focus:outline-none pl-1"
            />
            {searchQuery && (
              <SearchField.ClearButton className="text-black/40 hover:text-black ml-1 p-0.5 rounded cursor-pointer">
                <Cancel01Icon className="w-3.5 h-3.5" />
              </SearchField.ClearButton>
            )}
          </SearchField.Group>
        </SearchField>

        {/* HeroUI Select for Dress Type Filter */}
        <Select
          selectedKey={selectedDressType}
          onSelectionChange={(key) => {
            setSelectedDressType(String(key))
            setCurrentPage(1)
          }}
          className="w-full sm:w-56"
        >
          <Select.Trigger className="w-full px-3.5 py-2 bg-white border border-[#eceef4] rounded-xl text-xs flex items-center justify-between focus:outline-none focus:border-black/30 cursor-pointer">
            <Select.Value className="text-black font-semibold text-xs" />
            <Select.Indicator className="size-3.5 text-black/50" />
          </Select.Trigger>
          <Select.Popover className="bg-white border border-[#edf0f5] rounded-xl shadow-xl p-1 z-50 min-w-[180px]">
            <ListBox className="text-xs space-y-0.5 max-h-60 overflow-y-auto">
              <ListBox.Item
                id="ALL"
                className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium"
              >
                All Dress Types
              </ListBox.Item>
              {DRESS_TYPES.map((type) => (
                <ListBox.Item
                  key={type}
                  id={type}
                  className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium"
                >
                  {type}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        {/* HeroUI Button: New Measurement */}
        <Button
          variant="solid"
          onPress={handleOpenAddModal}
          className="px-4 py-2 rounded-xl bg-black hover:bg-black/80 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-all self-start sm:self-auto shrink-0"
        >
          <Add01Icon className="w-4 h-4 stroke-[2.5]" />
          <span>New Measurement</span>
        </Button>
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

      {/* Measurements Count Summary */}
      <div className="flex items-center justify-between text-xs text-black/50 px-1">
        <span>
          Showing <strong>{paginatedMeasurements.length > 0 ? startIndex + 1 : 0}</strong>–
          <strong>{Math.min(endIndex, filteredMeasurements.length)}</strong> of{' '}
          <strong>{filteredMeasurements.length}</strong> recorded measurements
          {selectedDressType !== 'ALL' && ` in ${selectedDressType}`}
        </span>
        {totalPages > 1 && (
          <span className="text-black/40">
            Page {activePage} of {totalPages}
          </span>
        )}
      </div>

      {/* Empty State */}
      {loading && allMeasurements.length === 0 ? (
        <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center text-xs text-black/50 shadow-xs">
          Loading measurement records...
        </div>
      ) : filteredMeasurements.length === 0 && (
        <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center space-y-3 shadow-xs">
          <div className="size-12 rounded-full bg-black/5 flex items-center justify-center mx-auto text-black/40">
            <RulerIcon className="size-6" />
          </div>
          <h3 className="text-sm font-bold text-[#171725]">No measurements found</h3>
          <p className="text-xs text-black/50 max-w-sm mx-auto">
            No body measurement records match your search or selected filter.
          </p>
          <Button
            variant="solid"
            onPress={() => {
              setSearchQuery('')
              setSelectedDressType('ALL')
              setCurrentPage(1)
            }}
            className="px-4 py-1.5 rounded-xl bg-black text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </Button>
        </div>
      )}

      {/* GRID VIEW (MEASUREMENT CARDS) */}
      {filteredMeasurements.length > 0 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedMeasurements.map((m) => (
              <div
                key={m.id}
                onClick={() => setViewingMeasurement(m)}
                className="bg-white border border-[#eceef4] hover:border-black/25 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer space-y-3 flex flex-col justify-between group"
              >
                <div className="space-y-2.5">
                  {/* Header: Name & Dress Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-[#171725] group-hover:text-black">
                        {m.customerName}
                      </h3>
                      <p className="text-xs text-black/50 flex items-center gap-1 mt-0.5">
                        <CallIcon className="size-3 text-black/40 shrink-0" />
                        <span>{m.customerPhone}</span>
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#f4f5f8] text-black/80 border border-black/10 shrink-0">
                      {m.dressType}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="space-y-1 text-xs text-black/60 pt-1">
                    <p className="font-medium text-black/70 flex items-center gap-1.5">
                      <span>{m.version}</span>
                      <span>•</span>
                      <span>{m.date}</span>
                    </p>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-2 border-t border-[#f2f4f8] flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-black/40 group-hover:text-black transition-colors flex items-center gap-1">
                    <RulerIcon className="size-3.5" />
                    <span>View Specifications</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenEditModal(m)
                      }}
                      className="p-1 rounded-md hover:bg-black/5 text-black/50 hover:text-black cursor-pointer transition-colors"
                      title="Edit Measurement"
                    >
                      <PencilEdit02Icon className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setMeasurementToDelete(m)
                      }}
                      className="p-1 rounded-md hover:bg-rose-50 text-black/40 hover:text-rose-600 cursor-pointer transition-colors"
                      title="Delete Measurement"
                    >
                      <Delete02Icon className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* HeroUI Pagination Bar (9 per page) */}
          {totalPages > 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-3 px-2">
              <span className="text-xs text-black/50">
                Showing{' '}
                <strong className="text-black font-semibold">
                  {startIndex + 1}
                </strong>{' '}
                to{' '}
                <strong className="text-black font-semibold">
                  {Math.min(endIndex, filteredMeasurements.length)}
                </strong>{' '}
                of{' '}
                <strong className="text-black font-semibold">
                  {filteredMeasurements.length}
                </strong>{' '}
                recorded measurements
              </span>

              <Pagination size="sm" className="justify-end">
                <Pagination.Content className="flex items-center gap-1">
                  <Pagination.Item>
                    <Pagination.Previous
                      onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      isDisabled={activePage === 1}
                      className="px-2.5 py-1.5 rounded-xl border border-[#eceef4] bg-white text-xs font-semibold text-black hover:bg-black/5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-all flex items-center gap-1"
                    >
                      <ArrowLeft01Icon className="size-3.5" />
                      <span>Previous</span>
                    </Pagination.Previous>
                  </Pagination.Item>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      <Pagination.Item key={page}>
                        <Pagination.Link
                          isActive={activePage === page}
                          onPress={() => setCurrentPage(page)}
                          className={`size-8 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                            activePage === page
                              ? 'bg-black text-white shadow-xs'
                              : 'bg-white text-black/70 hover:bg-black/5 border border-[#eceef4]'
                          }`}
                        >
                          {page}
                        </Pagination.Link>
                      </Pagination.Item>
                    )
                  )}

                  <Pagination.Item>
                    <Pagination.Next
                      onPress={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      isDisabled={activePage === totalPages}
                      className="px-2.5 py-1.5 rounded-xl border border-[#eceef4] bg-white text-xs font-semibold text-black hover:bg-black/5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-all flex items-center gap-1"
                    >
                      <span>Next</span>
                      <ArrowRight01Icon className="size-3.5" />
                    </Pagination.Next>
                  </Pagination.Item>
                </Pagination.Content>
              </Pagination>
            </div>
          )}
        </div>
      )}

      {/* HEROUI MODAL: VIEW FULL MEASUREMENT SPECS */}
      <Modal
        isOpen={Boolean(viewingMeasurement)}
        onOpenChange={(open) => !open && setViewingMeasurement(null)}
      >
        <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Modal.Container className="w-full max-w-lg">
            <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4">
              <Modal.Header className="flex items-start justify-between pb-3 border-b border-[#edf0f5]">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-black text-white flex items-center justify-center font-bold text-xs">
                    {viewingMeasurement?.customerAvatar || 'CL'}
                  </div>
                  <div>
                    <Modal.Heading className="text-base font-bold text-[#171725]">
                      {viewingMeasurement?.customerName}
                    </Modal.Heading>
                    <div className="flex items-center gap-2 text-xs text-black/50 mt-0.5">
                      <span>{viewingMeasurement?.customerPhone}</span>
                      <span>•</span>
                      <span className="px-2 py-0.2 rounded-full font-bold bg-[#f4f5f8] text-black/70 text-[10px] border border-black/10">
                        {viewingMeasurement?.dressType}
                      </span>
                    </div>
                  </div>
                </div>
                <Modal.CloseTrigger className="p-1.5 rounded-lg hover:bg-black/5 text-black/40 hover:text-black cursor-pointer">
                  <Cancel01Icon className="size-4" />
                </Modal.CloseTrigger>
              </Modal.Header>

              <Modal.Body className="space-y-4">
                {/* Info bar */}
                <div className="flex items-center justify-between text-xs bg-[#f8f9fc] p-3 rounded-xl border border-[#eceef4]">
                  <div className="flex items-center gap-1.5 text-black/70 font-semibold">
                    <Calendar01Icon className="size-3.5 text-black/50" />
                    <span>Recorded on {viewingMeasurement?.date}</span>
                  </div>
                  <span className="font-bold text-black text-[11px] bg-white px-2.5 py-0.5 rounded-lg border border-[#eceef4]">
                    {viewingMeasurement?.version}
                  </span>
                </div>

                {/* Values Grid */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-black/70">
                    Body Dimension Values (Inches)
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {viewingMeasurement?.values &&
                      Object.entries(viewingMeasurement.values).map(([label, val]) => (
                        <div
                          key={label}
                          className="bg-[#f8f9fc] border border-[#edf0f5] p-2.5 rounded-xl space-y-0.5"
                        >
                          <span className="text-[10px] font-semibold text-black/50 uppercase tracking-wider block">
                            {label}
                          </span>
                          <p className="text-sm font-extrabold text-[#171725]">
                            {val ? `${val}"` : '—'}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              </Modal.Body>

              <Modal.Footer className="flex items-center justify-between pt-2 border-t border-[#edf0f5] flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  {/* Print A4 Sheet Button */}
                  <Button
                    type="button"
                    variant="solid"
                    onPress={handlePrint}
                    className="px-3.5 py-2 text-xs font-bold bg-black text-white hover:bg-black/80 rounded-xl cursor-pointer flex items-center gap-1.5 shadow-xs transition-all"
                  >
                    <PrinterIcon className="size-3.5" />
                    <span>Print A4 Sheet</span>
                  </Button>

                  <Button
                    type="button"
                    variant="light"
                    onPress={() => {
                      const m = viewingMeasurement
                      setViewingMeasurement(null)
                      handleOpenEditModal(m)
                    }}
                    className="px-3.5 py-2 text-xs font-bold text-black hover:bg-black/5 rounded-xl border border-[#eceef4] cursor-pointer flex items-center gap-1.5"
                  >
                    <PencilEdit02Icon className="size-3.5" />
                    <span>Edit</span>
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="light"
                  onPress={() => setViewingMeasurement(null)}
                  className="px-4 py-2 text-xs font-bold text-black/60 hover:text-black rounded-xl cursor-pointer"
                >
                  Close
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* HEROUI MODAL: ADD / EDIT MEASUREMENT */}
      <Modal
        isOpen={isAddModalOpen}
        onOpenChange={(open) => !open && setIsAddModalOpen(false)}
      >
        <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Modal.Container className="w-full max-w-lg">
            <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <Modal.Header className="flex items-start justify-between pb-2 border-b border-[#edf0f5]">
                <div className="flex items-center gap-2.5">
                  <div className="size-9 rounded-xl bg-black text-white flex items-center justify-center font-bold">
                    <RulerIcon className="size-4" />
                  </div>
                  <div>
                    <Modal.Heading className="text-base font-bold text-[#171725]">
                      {editingMeasurement ? 'Edit Measurement Record' : 'Record New Measurement'}
                    </Modal.Heading>
                    <p className="text-xs text-black/50">
                      Add or update custom body specs for custom fittings
                    </p>
                  </div>
                </div>
                <Modal.CloseTrigger className="p-1.5 rounded-lg hover:bg-black/5 text-black/40 hover:text-black cursor-pointer">
                  <Cancel01Icon className="size-4" />
                </Modal.CloseTrigger>
              </Modal.Header>

              <Modal.Body>
                <form onSubmit={handleSaveMeasurement} className="space-y-4 text-xs">
                  {formError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold">
                      {formError}
                    </div>
                  )}
                  {/* Select Customer */}
                  <div className="space-y-1">
                    <label className="font-bold text-black/70">Select Client *</label>
                    <Select
                      selectedKey={formData.customerId || null}
                      placeholder="Select a client..."
                      onSelectionChange={(key) => handleCustomerSelect(key)}
                      className="w-full"
                    >
                      <Select.Trigger className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs flex items-center justify-between focus:outline-none focus:border-black/30 cursor-pointer">
                        <Select.Value className="text-black font-semibold text-xs" />
                        <Select.Indicator className="size-3.5 text-black/50" />
                      </Select.Trigger>
                      <Select.Popover className="bg-white border border-[#edf0f5] rounded-xl shadow-xl p-1 z-50 min-w-[240px]">
                        <ListBox className="text-xs space-y-0.5 max-h-56 overflow-y-auto">
                          {customers.map((c) => (
                            <ListBox.Item
                              key={c.id}
                              id={String(c.id)}
                              className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium"
                            >
                              {c.name} ({c.phone})
                            </ListBox.Item>
                          ))}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>

                  {/* Dress Type & Version Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-black/70">Dress Type *</label>
                      <Select
                        selectedKey={formData.dressType || null}
                        placeholder="Select dress type..."
                        onSelectionChange={(key) => handleDressTypeChange(String(key))}
                        className="w-full"
                      >
                        <Select.Trigger className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs flex items-center justify-between focus:outline-none focus:border-black/30 cursor-pointer">
                          <Select.Value className="text-black font-semibold text-xs" />
                          <Select.Indicator className="size-3.5 text-black/50" />
                        </Select.Trigger>
                        <Select.Popover className="bg-white border border-[#edf0f5] rounded-xl shadow-xl p-1 z-50 min-w-[160px]">
                          <ListBox className="text-xs space-y-0.5 max-h-52 overflow-y-auto">
                            {DRESS_TYPES.map((type) => (
                              <ListBox.Item
                                key={type}
                                id={type}
                                className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium"
                              >
                                {type}
                              </ListBox.Item>
                            ))}
                          </ListBox>
                        </Select.Popover>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-black/70">Measurement Date</label>
                      <Input
                        type="text"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        placeholder="e.g. 12 Aug 2026"
                        className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs focus:outline-none focus:border-black/30"
                      />
                    </div>
                  </div>

                  {/* Dynamic Measurement Dimensions */}
                  <div className="space-y-2 pt-1 border-t border-[#edf0f5]">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-black/70">
                        Dimension Values {formData.dressType ? `(${formData.dressType})` : ''}
                      </label>
                      <span className="text-[10px] text-black/40">Inches (")</span>
                    </div>

                    {formData.dressType ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {(
                          DEFAULT_MEASUREMENT_FIELDS[formData.dressType] || [
                            'Chest',
                            'Waist',
                            'Shoulder',
                            'Length'
                          ]
                        ).map((field) => (
                          <div key={field} className="space-y-1">
                            <span className="text-[11px] font-medium text-black/60">{field}</span>
                            <Input
                              type="number"
                              step="0.25"
                              placeholder="0.0"
                              value={formData.values[field] || ''}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  values: { ...formData.values, [field]: e.target.value }
                                })
                              }
                              className="w-full px-3 py-1.5 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs font-bold text-[#171725] focus:outline-none focus:border-black/30"
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-5 text-center text-xs text-black/40 bg-[#f8f9fc] rounded-xl border border-dashed border-[#eceef4]">
                        Please select a dress type to enter measurement dimensions
                      </div>
                    )}
                  </div>

                  {/* Modal Actions */}
                  <Modal.Footer className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#edf0f5]">
                    <Button
                      type="button"
                      variant="light"
                      onPress={() => setIsAddModalOpen(false)}
                      className="px-3.5 py-2 text-xs font-semibold text-black/60 hover:text-black rounded-xl cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="solid"
                      isDisabled={isSaving || (!formData.customerId && !formData.customerName)}
                      className="px-4 py-2 text-xs font-bold bg-black text-white rounded-xl shadow-xs cursor-pointer hover:bg-black/80 transition-all disabled:opacity-50"
                    >
                      {isSaving ? 'Saving...' : editingMeasurement ? 'Update Measurements' : 'Save Measurements'}
                    </Button>
                  </Modal.Footer>
                </form>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* HEROUI MODAL: DELETE CONFIRMATION */}
      <Modal
        isOpen={Boolean(measurementToDelete)}
        onOpenChange={(open) => !open && setMeasurementToDelete(null)}
      >
        <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Modal.Container className="w-full max-w-md">
            <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4">
              <div className="flex flex-col items-center text-center">
                <div className="size-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100 shadow-xs">
                  <Alert02Icon className="size-5" />
                </div>
                <Modal.Heading className="text-base font-bold text-[#171725] pt-3.5">
                  Delete Measurement Record
                </Modal.Heading>
                <p className="text-xs text-black/60 leading-relaxed max-w-xs mt-1">
                  Are you sure you want to delete the{' '}
                  <strong className="text-[#171725] font-semibold">
                    {measurementToDelete?.dressType}
                  </strong>{' '}
                  measurement of{' '}
                  <strong className="text-[#171725] font-semibold">
                    {measurementToDelete?.customerName}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="light"
                  onPress={() => setMeasurementToDelete(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-black/60 hover:text-black rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="solid"
                  onPress={handleConfirmDelete}
                  isDisabled={isDeleting}
                  className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
                >
                  <Delete02Icon className="size-3.5" />
                  <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                </Button>
              </div>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

    </div>
  )
}
