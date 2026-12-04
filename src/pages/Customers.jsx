import React, { useState } from 'react'
import {
  Button,
  Input,
  SearchField,
  Table,
  Modal,
  Select,
  ListBox,
  Pagination
} from '@heroui/react'
import {
  Search01Icon,
  StarIcon,
  Add01Icon,
  PencilEdit02Icon,
  Delete02Icon,
  Cancel01Icon,
  UserIcon,
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon
} from 'hugeicons-react'
import { customerService } from '../services'
import { CACHE_KEYS, useCustomersData, useDataCache } from '../hooks/useAtelierData'

export default function Customers() {
  const ITEMS_PER_PAGE = 10
  const [currentPage, setCurrentPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [customerToDelete, setCustomerToDelete] = useState(null)

  const { data: customers, loading, error, refetch, setData: setCustomers } = useCustomersData()
  const { invalidate } = useDataCache()
  const [actionError, setActionError] = useState('')
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    gender: 'MALE',
    phone: '',
    email: ''
  })

  // Toggle favorite status
  const toggleFavorite = async (customer, e) => {
    e?.stopPropagation()
    setActionError('')
    const nextFav = !customer.isFavorite
    setCustomers((prev) =>
      (prev || []).map((c) => (c.id === customer.id ? { ...c, isFavorite: nextFav } : c))
    )
    try {
      const updated = await customerService.toggleCustomerFavorite(customer.documentId, nextFav)
      setCustomers((prev) =>
        (prev || []).map((c) => (c.documentId === customer.documentId ? updated : c))
      )
      invalidate(CACHE_KEYS.customers)
    } catch (err) {
      setCustomers((prev) =>
        (prev || []).map((c) => (c.id === customer.id ? { ...c, isFavorite: !nextFav } : c))
      )
      setActionError(err?.message || 'Failed to update favorite status.')
    }
  }

  // Request delete (opens confirmation modal)
  const requestDeleteCustomer = (customer, e) => {
    e?.stopPropagation()
    setActionError('')
    setCustomerToDelete(customer)
  }

  // Confirm delete handler
  const confirmDeleteCustomer = async () => {
    if (!customerToDelete) return
    setIsDeleting(true)
    setActionError('')
    try {
      await customerService.deleteCustomer(customerToDelete.documentId)
      setCustomers((prev) => (prev || []).filter((c) => c.documentId !== customerToDelete.documentId))
      invalidate([CACHE_KEYS.customers, CACHE_KEYS.measurements, CACHE_KEYS.orders])
      setCustomerToDelete(null)
    } catch (err) {
      setActionError(err?.message || 'Failed to delete customer.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Open Edit Modal
  const openEditModal = (customer, e) => {
    e?.stopPropagation()
    setFormError('')
    setEditingCustomer(customer)
    setFormData({
      name: customer.name,
      gender: customer.gender || 'MALE',
      phone: customer.phone,
      email: customer.email
    })
  }

  // Save Add/Edit customer handler
  const handleSaveCustomer = async (e) => {
    e?.preventDefault()
    if (!formData.name.trim()) return

    setFormError('')
    setIsSaving(true)

    try {
      if (editingCustomer) {
        const updated = await customerService.updateCustomer(editingCustomer.documentId, {
          ...editingCustomer,
          name: formData.name.trim(),
          fullName: formData.name.trim(),
          gender: formData.gender,
          phone: formData.phone,
          email: formData.email
        })
        setCustomers((prev) =>
          (prev || []).map((c) => (c.documentId === editingCustomer.documentId ? updated : c))
        )
        invalidate([CACHE_KEYS.customers, CACHE_KEYS.measurements, CACHE_KEYS.orders])
        setEditingCustomer(null)
      } else {
        const created = await customerService.createCustomer({
          name: formData.name.trim(),
          fullName: formData.name.trim(),
          gender: formData.gender || 'MALE',
          phone: formData.phone,
          email: formData.email ? formData.email.trim() : '',
          isFavorite: false
        })
        setCustomers((prev) => [created, ...(prev || [])])
        invalidate(CACHE_KEYS.customers)
        setIsAddModalOpen(false)
      }

      setFormData({
        name: '',
        gender: 'MALE',
        phone: '',
        email: ''
      })
    } catch (err) {
      setFormError(err?.message || 'Failed to save customer profile.')
    } finally {
      setIsSaving(false)
    }
  }

  // Filtered customer list
  const filteredCustomers = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      c.phone.includes(searchQuery)

    const matchesFavorite = showFavoritesOnly ? c.isFavorite : true

    return matchesSearch && matchesFavorite
  })

  const favoriteCount = customers.filter((c) => c.isFavorite).length

  // Pagination calculations
  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE) || 1
  const activePage = Math.min(currentPage, totalPages)
  const startIndex = (activePage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedCustomers = filteredCustomers.slice(startIndex, endIndex)

  return (
    <div className="space-y-5 pt-1">
      {/* Top Action Bar */}
      <div className="flex gap-6 items-center">
        {/* Search Field */}
        <SearchField
          value={searchQuery}
          onChange={(val) => {
            setSearchQuery(val)
            setCurrentPage(1)
          }}
          className="flex-1"
        >
          <SearchField.Group className="relative flex items-center bg-white border border-[#eceef4] rounded-xl px-3.5 py-1.5 transition-all">
            <Search01Icon className="w-4 h-4 text-black/40 shrink-0" />
            <SearchField.Input
              placeholder="Search customers by name, phone, or email..."
              className="w-full bg-transparent text-xs text-black placeholder:text-black/40 focus:outline-none"
            />
            {searchQuery && (
              <SearchField.ClearButton className="text-black/40 hover:text-black ml-1 p-0.5 rounded cursor-pointer">
                <Cancel01Icon className="w-3.5 h-3.5" />
              </SearchField.ClearButton>
            )}
          </SearchField.Group>
        </SearchField>

        {/* Right Action Tools */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Favorite Toggle Button */}
          <Button
            variant="solid"
            onPress={() => {
              setShowFavoritesOnly(!showFavoritesOnly)
              setCurrentPage(1)
            }}
            className={`px-3 py-2 rounded-xl text-xs shadow-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${showFavoritesOnly
              ? 'bg-amber-400 text-black  font-bold'
              : 'bg-white hover:bg-black/5 text-black/70 border border-[#eceef4]'
              }`}
            title="Filter Favorites"
          >
            <StarIcon
              className={`w-3.5 h-3.5 ${showFavoritesOnly
                ? 'fill-black text-black'
                : 'text-amber-500 fill-amber-500/20'
                }`}
            />
            <span>Favorites</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${showFavoritesOnly
                ? 'bg-black/15 text-black'
                : 'bg-[#f1f2f6] text-[#696974]'
                }`}
            >
              {favoriteCount}
            </span>
          </Button>

          {/* Add New Customer Button */}
          <Button
            variant="solid"
            onPress={() => {
              setEditingCustomer(null)
              setFormError('')
              setFormData({
                name: '',
                gender: 'MALE',
                phone: '',
                email: ''
              })
              setIsAddModalOpen(true)
            }}
            className="px-4 py-2 rounded-xl bg-black hover:bg-black/80 text-white text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Add01Icon className="w-4 h-4 stroke-[2.5]" />
            <span>Add Customer</span>
          </Button>
        </div>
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

      {/* Customer Count Bar */}
      <div className="flex items-center justify-between text-xs text-black/50 px-1">
        <span>
          Showing{' '}
          <strong>{paginatedCustomers.length > 0 ? startIndex + 1 : 0}</strong>–
          <strong>{Math.min(endIndex, filteredCustomers.length)}</strong> of{' '}
          <strong>{filteredCustomers.length}</strong> clients
          {showFavoritesOnly && ' (Favorites Only)'}
        </span>
        {totalPages > 1 && (
          <span className="text-black/40">
            Page {activePage} of {totalPages}
          </span>
        )}
      </div>

      {/* Empty State */}
      {loading && customers.length === 0 ? (
        <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center text-xs text-black/50 shadow-xs">
          Loading customers...
        </div>
      ) : filteredCustomers.length === 0 && (
        <div className="bg-white border border-[#edf0f5] rounded-2xl p-12 text-center space-y-3 shadow-xs">
          <div className="size-12 rounded-full bg-black/5 flex items-center justify-center mx-auto text-black/40">
            <UserIcon className="size-6" />
          </div>
          <h3 className="text-sm font-bold text-[#171725]">No customers found</h3>
          <p className="text-xs text-black/50 max-w-sm mx-auto">
            No customer profiles match your current search query or filter.
          </p>
          <Button
            variant="solid"
            onPress={() => {
              setSearchQuery('')
              setShowFavoritesOnly(false)
              setCurrentPage(1)
            }}
            className="px-4 py-1.5 rounded-xl bg-black text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </Button>
        </div>
      )}

      {/* LIST VIEW (TABLE) */}
      {filteredCustomers.length > 0 && (
        <div className="">
          <Table className="w-full border-separate">
            <Table.ScrollContainer className="overflow-x-auto">
              <Table.Content className="w-full text-left text-xs border-separate">
                <Table.Header className="border-none text-[11px] font-bold text-black/50 uppercase tracking-wider">
                  <Table.Column className="py-3 px-4 w-10">Fav</Table.Column>
                  <Table.Column className="py-3 px-4">Client</Table.Column>
                  <Table.Column className="py-3 px-4">Gender</Table.Column>
                  <Table.Column className="py-3 px-4">Contact</Table.Column>
                  <Table.Column className="py-3 px-4 text-center"> Measurements </Table.Column>
                  <Table.Column className="py-3 px-4 text-right"> Orders </Table.Column>
                  <Table.Column className="py-3 px-4 text-right"> Total Spent </Table.Column>
                  <Table.Column className="py-3 px-4 text-center"> Actions </Table.Column>
                </Table.Header>
                <Table.Body className="">
                  {paginatedCustomers.map((customer) => (
                    <Table.Row
                      key={customer.id}
                      className="hover:bg-[#f8f9fc]/80 last:border-none transition-colors group"
                    >
                      {/* Favorite Star */}
                      <Table.Cell className="py-3 px-4">
                        <button
                          onClick={(e) => toggleFavorite(customer, e)}
                          className="p-1 rounded-md hover:bg-black/5 text-black/30 hover:text-amber-500 transition-colors cursor-pointer"
                        >
                          <StarIcon
                            className={`size-4 ${customer.isFavorite
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-black/25'
                              }`}
                          />
                        </button>
                      </Table.Cell>

                      {/* Client Name & Avatar */}
                      <Table.Cell className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-xl bg-linear-to-br from-[#2b2b36] to-[#171725] text-white font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                            {customer.avatar}
                          </div>
                          <div>
                            <p className="font-bold text-[#171725]">
                              {customer.name}
                            </p>
                          </div>
                        </div>
                      </Table.Cell>

                      {/* Gender */}
                      <Table.Cell className="py-3 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 text-black/70 border border-black/10">
                          {customer.gender || 'MALE'}
                        </span>
                      </Table.Cell>

                      {/* Contact */}
                      <Table.Cell className="py-3 px-4">
                        <div className="text-sm">
                          <p className="font-medium text-black/80">
                            {customer.phone}
                          </p>
                          {Boolean(customer.email && customer.email.trim()) && (
                            <p className="text-black/40 text-xs">
                              {customer.email}
                            </p>
                          )}
                        </div>
                      </Table.Cell>

                      {/* Measurements Count */}
                      <Table.Cell className="py-3 px-4 text-center">
                        <span className="font-extrabold text-[#171725]">
                          {customer.measurementsCount}
                        </span>
                      </Table.Cell>

                      {/* Orders */}
                      <Table.Cell className="py-3 px-4 text-right font-bold text-black/80">
                        {customer.ordersCount}
                      </Table.Cell>

                      {/* Total Spent in Rupees */}
                      <Table.Cell className="py-3 px-4 text-right font-extrabold text-[#171725]">
                        ₹{customer.totalSpend.toLocaleString()}
                      </Table.Cell>

                      {/* Actions */}
                      <Table.Cell className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={(e) => openEditModal(customer, e)}
                            className="p-1.5 rounded-lg hover:bg-black/5 text-black/50 hover:text-black transition-colors cursor-pointer"
                            title="Edit Customer"
                          >
                            <PencilEdit02Icon className="size-3.5" />
                          </button>
                          <button
                            onClick={(e) => requestDeleteCustomer(customer, e)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-black/40 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Delete Customer"
                          >
                            <Delete02Icon className="size-3.5" />
                          </button>
                        </div>
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Content>
            </Table.ScrollContainer>
          </Table>

          {/* HeroUI Pagination Bar */}
          {totalPages > 1 && (
            <div className="grid grid-cols-2 gap-4 items-center pt-3 px-2">
              <span className="text-xs text-black/50">
                Showing{' '}
                <strong className="text-black font-semibold">
                  {startIndex + 1}
                </strong>{' '}
                to{' '}
                <strong className="text-black font-semibold">
                  {Math.min(endIndex, filteredCustomers.length)}
                </strong>{' '}
                of{' '}
                <strong className="text-black font-semibold">
                  {filteredCustomers.length}
                </strong>{' '}
                clients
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
                          className={`size-8 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${activePage === page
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

      {/* HEROUI MODAL: ADD / EDIT CUSTOMER */}
      <Modal
        isOpen={isAddModalOpen || Boolean(editingCustomer)}
        onOpenChange={(open) => {
          if (!open) {
            setIsAddModalOpen(false)
            setEditingCustomer(null)
          }
        }}
      >
        <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <Modal.Container className="w-full max-w-md">
            <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4">
              <Modal.Header className="flex items-start ">
                <div className="flex items-center gap-2.5">
                  <div className="size-9 rounded-xl bg-black text-white flex items-center justify-center font-bold">
                    <UserIcon className="size-4" />
                  </div>
                  <div>
                    <Modal.Heading className="text-base font-bold text-[#171725]">
                      {editingCustomer ? 'Edit Client Profile' : 'Add New Client'}
                    </Modal.Heading>
                    <p className="text-xs text-black/50">
                      {editingCustomer
                        ? 'Update client personal & contact details'
                        : 'Register a new client profile'}
                    </p>
                  </div>
                </div>
                <Modal.CloseTrigger className="p-1.5 rounded-lg hover:bg-black/5 text-black/40 hover:text-black cursor-pointer">
                  <Cancel01Icon className="size-4" />
                </Modal.CloseTrigger>
              </Modal.Header>

              <Modal.Body>
                <form
                  onSubmit={handleSaveCustomer}
                  className="space-y-3.5 text-xs"
                >
                  {formError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold">
                      {formError}
                    </div>
                  )}
                  {/* Full Name */}
                  <div className="space-y-1">
                    <label className="font-bold text-black/70">
                      Full Name *
                    </label>
                    <Input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Singhania"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs focus:outline-none focus:border-black/30"
                    />
                  </div>

                  {/* Gender */}
                  <div className="space-y-1">
                    <label className="font-bold text-black/70">Gender</label>
                    <Select
                      selectedKey={formData.gender}
                      onSelectionChange={(key) =>
                        setFormData({ ...formData, gender: String(key) })
                      }
                      className="w-full"
                    >
                      <Select.Trigger className="w-full px-3 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl !text-xs flex items-center justify-between focus:outline-none focus:border-black/30 cursor-pointer">
                        <Select.Value className="text-black font-semibold text-xs" />
                        <Select.Indicator className="size-3.5 text-black/50" />
                      </Select.Trigger>
                      <Select.Popover className="bg-white border border-[#edf0f5] rounded-xl shadow-xl p-1 z-50 min-w-[120px]">
                        <ListBox className="text-xs space-y-0.5">
                          <ListBox.Item
                            id="MALE"
                            className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium"
                          >
                            MALE
                          </ListBox.Item>
                          <ListBox.Item
                            id="FEMALE"
                            className="px-3 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer font-medium"
                          >
                            FEMALE
                          </ListBox.Item>
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>

                  {/* Phone */}
                  <div className="space-y-1">
                    <label className="font-bold text-black/70">Phone *</label>
                    <Input
                      type="tel"
                      required
                      placeholder="+91 98000 00000"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs focus:outline-none focus:border-black/30"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="font-bold text-black/70">
                      Email Address
                    </label>
                    <Input
                      type="email"
                      placeholder="client@domain.com"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs focus:outline-none focus:border-black/30"
                    />
                  </div>

                  {/* Actions */}
                  <Modal.Footer className="flex items-center justify-end gap-2.5">
                    <Button
                      type="button"
                      variant="light"
                      onPress={() => {
                        setIsAddModalOpen(false)
                        setEditingCustomer(null)
                      }}
                      className="px-3.5 py-2 text-xs font-semibold text-black/60 hover:text-black rounded-xl cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="solid"
                      isDisabled={isSaving}
                      className="px-4 py-2 text-xs font-bold bg-black text-white rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {isSaving ? 'Saving...' : editingCustomer ? 'Update Profile' : 'Save Profile'}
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
        isOpen={Boolean(customerToDelete)}
        onOpenChange={(open) => {
          if (!open) setCustomerToDelete(null)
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
                  Delete Client Profile
                </Modal.Heading>
                <p className="text-xs text-center text-black/60 leading-relaxed">
                  Are you sure you want to delete{' '}
                  <strong className="text-[#171725] font-semibold">
                    {customerToDelete?.name}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="light"
                  onPress={() => setCustomerToDelete(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-black/60 hover:text-black rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="solid"
                  onPress={confirmDeleteCustomer}
                  isDisabled={isDeleting}
                  className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Delete02Icon className="size-3.5" />
                  <span>{isDeleting ? 'Deleting...' : 'Delete Client'}</span>
                </Button>
              </div>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  )
}
