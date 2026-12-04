import React, { useEffect, useState } from 'react'
import { Button, Input } from '@heroui/react'
import {
  Settings01Icon,
  RulerIcon,
  Money01Icon,
  CheckmarkCircle01Icon,
  Add01Icon,
  Delete02Icon,
  Image01Icon
} from 'hugeicons-react'
import {
  getStoredMeasurementTemplates,
  saveStoredMeasurementTemplates,
  resetStoredMeasurementTemplates
} from '../constants/measurementTemplates'
import { useAtelier } from '../hooks/useAtelier'
import { CACHE_KEYS, useDataCache } from '../hooks/useAtelierData'
import {
  billingService,
  calendarService,
  customerService,
  measurementService,
  mediaService,
  orderService,
  settingsService
} from '../services'
import { validateUploadFiles } from '../utils/validators'

export default function Settings() {
  const { atelierSettings, settingsLoaded, updateAtelierSettings, refreshAtelierSettings } = useAtelier()
  const { invalidate } = useDataCache()
  const [activeTab, setActiveTab] = useState('PROFILE') // PROFILE | TEMPLATES | BACKUP

  // Settings State
  const [profile, setProfile] = useState({
    atelierName: atelierSettings?.studioName || 'TailorFit Couture Studio',
    masterName: atelierSettings?.masterTailorName || 'Hitesh Master',
    phone: atelierSettings?.phone || '',
    email: atelierSettings?.email || '',
    address: atelierSettings?.address || '',
    currency: `${atelierSettings?.currencySymbol || '₹'} (${atelierSettings?.currencyCode || 'INR'})`,
    gstRate: atelierSettings?.gstNumber || ''
  })

  // Avatar / Logo State (avatarBlobUrl only holds a newly picked local file preview)
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarBlobUrl, setAvatarBlobUrl] = useState('')
  const [removeAvatar, setRemoveAvatar] = useState(false)

  const displayedAvatarUrl = removeAvatar
    ? ''
    : avatarBlobUrl || atelierSettings?.logoUrl || ''

  useEffect(() => {
    if (atelierSettings) {
      setProfile({
        atelierName: atelierSettings.studioName || '',
        masterName: atelierSettings.masterTailorName || '',
        phone: atelierSettings.phone || '',
        email: atelierSettings.email || '',
        address: atelierSettings.address || '',
        currency: `${atelierSettings.currencySymbol || '₹'} (${atelierSettings.currencyCode || 'INR'})`,
        gstRate: atelierSettings.gstNumber || ''
      })
    }
  }, [atelierSettings])

  useEffect(() => {
    return () => {
      if (avatarBlobUrl && avatarBlobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(avatarBlobUrl)
      }
    }
  }, [avatarBlobUrl])

  // Measurement Templates State
  const [templates, setTemplates] = useState(getStoredMeasurementTemplates)
  const [newDressType, setNewDressType] = useState('')
  const [newDressFields, setNewDressFields] = useState('')

  // Toast / action feedback
  const [savedSuccessMsg, setSavedSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const { valid, errors } = validateUploadFiles([file])
    if (!valid) {
      setErrorMsg(errors[0] || 'Invalid image selected.')
      return
    }

    setErrorMsg('')
    if (avatarBlobUrl && avatarBlobUrl.startsWith('blob:')) {
      URL.revokeObjectURL(avatarBlobUrl)
    }
    setAvatarFile(file)
    setAvatarBlobUrl(URL.createObjectURL(file))
    setRemoveAvatar(false)
  }

  const handleRemoveAvatar = () => {
    if (avatarBlobUrl && avatarBlobUrl.startsWith('blob:')) {
      URL.revokeObjectURL(avatarBlobUrl)
    }
    setAvatarFile(null)
    setAvatarBlobUrl('')
    setRemoveAvatar(true)
  }

  const handleSaveProfile = async (e) => {
    e?.preventDefault()
    setErrorMsg('')
    setIsSavingProfile(true)
    try {
      let logoMediaId
      if (avatarFile) {
        const uploadedLogo = await mediaService.uploadAtelierLogo(avatarFile)
        logoMediaId = uploadedLogo?.id
      } else if (removeAvatar) {
        logoMediaId = null
      }

      await updateAtelierSettings(
        {
          ...atelierSettings,
          studioName: profile.atelierName,
          masterTailorName: profile.masterName,
          phone: profile.phone,
          email: profile.email,
          address: profile.address
        },
        logoMediaId
      )
      setAvatarFile(null)
      setAvatarBlobUrl('')
      setRemoveAvatar(false)
      setSavedSuccessMsg('Atelier profile preferences saved successfully!')
      setTimeout(() => setSavedSuccessMsg(''), 3000)
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save atelier profile settings.')
    } finally {
      setIsSavingProfile(false)
    }
  }

  // Handle adding new custom dress template
  const handleAddTemplate = (e) => {
    e?.preventDefault()
    setErrorMsg('')
    const trimmedName = newDressType.trim()
    if (!trimmedName) {
      setErrorMsg('Please enter a dress type name.')
      return
    }

    const fieldsArray = newDressFields
      ? newDressFields.split(',').map((f) => f.trim()).filter(Boolean)
      : ['Chest', 'Waist', 'Length']

    const updated = {
      ...templates,
      [trimmedName]: fieldsArray
    }

    setTemplates(updated)
    saveStoredMeasurementTemplates(updated)
    setNewDressType('')
    setNewDressFields('')
    setSavedSuccessMsg(`Added new dress template "${trimmedName}"!`)
    setTimeout(() => setSavedSuccessMsg(''), 3000)
  }

  // Handle deleting a dress template
  const handleDeleteTemplate = (dressType) => {
    if (window.confirm(`Are you sure you want to remove the measurement template for "${dressType}"?`)) {
      const updated = { ...templates }
      delete updated[dressType]
      setTemplates(updated)
      saveStoredMeasurementTemplates(updated)
      setSavedSuccessMsg(`Removed template "${dressType}".`)
      setTimeout(() => setSavedSuccessMsg(''), 3000)
    }
  }

  // Handle removing a specific field from a template
  const handleRemoveFieldFromTemplate = (dressType, fieldToRemove) => {
    const updatedFields = (templates[dressType] || []).filter((f) => f !== fieldToRemove)
    const updated = {
      ...templates,
      [dressType]: updatedFields
    }
    setTemplates(updated)
    saveStoredMeasurementTemplates(updated)
  }

  const handleResetData = async () => {
    if (window.confirm('Are you sure you want to reset local measurement templates and refresh server data?')) {
      resetStoredMeasurementTemplates()
      setTemplates(getStoredMeasurementTemplates())
      invalidate(Object.values(CACHE_KEYS))
      await refreshAtelierSettings()
      setSavedSuccessMsg('Local templates reset and server cache refreshed!')
      setTimeout(() => setSavedSuccessMsg(''), 3000)
    }
  }

  const handleExportData = async () => {
    setErrorMsg('')
    setIsExporting(true)
    try {
      const [customers, measurements, orders, invoices, payments, calendarEvents, studio] =
        await Promise.all([
          customerService.listAllCustomers(),
          measurementService.listAllMeasurements(),
          orderService.listAllOrders(),
          billingService.listAllInvoices(),
          billingService.listAllPayments(),
          calendarService.listAllEvents(),
          settingsService.getAtelierSettings()
        ])

      const backupObj = {
        atelierSettings: studio,
        customers,
        measurements,
        orders,
        invoices,
        payments,
        calendarEvents,
        templates: getStoredMeasurementTemplates(),
        exportDate: new Date().toISOString()
      }
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupObj, null, 2))
      const downloadAnchor = document.createElement('a')
      downloadAnchor.setAttribute('href', dataStr)
      downloadAnchor.setAttribute('download', `tailorfit_backup_${new Date().toISOString().split('T')[0]}.json`)
      document.body.appendChild(downloadAnchor)
      downloadAnchor.click()
      downloadAnchor.remove()
      setSavedSuccessMsg('Full atelier backup exported successfully!')
      setTimeout(() => setSavedSuccessMsg(''), 3000)
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to export backup from backend.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6 pt-1 max-w-4xl mx-auto">
      
      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#edf0f5] pb-3 overflow-x-auto text-xs">
        {[
          { id: 'PROFILE', label: 'Atelier Profile', icon: Settings01Icon },
          { id: 'TEMPLATES', label: 'Measurement Templates', icon: RulerIcon },
          { id: 'BACKUP', label: 'Data Backup & Reset', icon: Money01Icon }
        ].map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === tab.id
                  ? 'bg-black text-white shadow-2xs'
                  : 'bg-white hover:bg-black/5 text-black/70 border border-[#eceef4]'
              }`}
            >
              <Icon className="size-4" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {savedSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded-xl text-xs flex items-center gap-2">
          <CheckmarkCircle01Icon className="size-4 text-emerald-600" /> {savedSuccessMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 font-bold rounded-xl text-xs">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: ATELIER PROFILE */}
      {activeTab === 'PROFILE' && (
        <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-2xl border border-[#edf0f5] shadow-xs space-y-4 text-xs">
          <h3 className="font-bold text-[#171725] text-sm border-b border-[#edf0f5] pb-3">
            Atelier Profile & Contact Settings
          </h3>

          {/* Avatar / Studio Logo */}
          <div className="flex items-center gap-4 p-3.5 bg-[#f8f9fc] border border-[#eceef4] rounded-xl">
            {(displayedAvatarUrl || settingsLoaded) ? (
              <img
                src={
                  displayedAvatarUrl ||
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80'
                }
                alt={profile.masterName || 'Atelier Avatar'}
                className="size-14 rounded-full object-cover border border-[#eceef4] shadow-2xs shrink-0"
              />
            ) : (
              <div className="size-14 rounded-full bg-black/10 border border-[#eceef4] shrink-0" />
            )}
            <div className="flex-1 space-y-1.5">
              <label className="font-bold text-black/70 block">Profile Avatar / Atelier Logo</label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3 py-1.5 bg-white hover:bg-black/5 text-black font-bold rounded-xl border border-[#eceef4] cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                  <Image01Icon className="size-3.5" />
                  <span>{displayedAvatarUrl ? 'Change Avatar' : 'Upload Avatar'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/avif"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>
                {displayedAvatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-600 font-bold rounded-xl border border-[#eceef4] cursor-pointer transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-black/70">Atelier Studio Name *</label>
              <Input
                type="text"
                required
                value={profile.atelierName}
                onChange={(e) => setProfile({ ...profile, atelierName: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl font-bold text-xs"
              />
            </div>

            <div>
              <label className="font-bold text-black/70">Master Tailor / Owner Name *</label>
              <Input
                type="text"
                required
                value={profile.masterName}
                onChange={(e) => setProfile({ ...profile, masterName: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl font-bold text-xs"
              />
            </div>

            <div>
              <label className="font-bold text-black/70">Studio Phone Number</label>
              <Input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl font-semibold text-xs"
              />
            </div>

            <div>
              <label className="font-bold text-black/70">Studio Email Address</label>
              <Input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl font-semibold text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-black/70">Atelier Address & Studio Location</label>
              <Input
                type="text"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl font-semibold text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#edf0f5]">
            <Button
              type="submit"
              variant="solid"
              isDisabled={isSavingProfile}
              className="px-5 py-2 bg-black hover:bg-black/80 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
            >
              {isSavingProfile ? 'Saving...' : 'Save Profile Preferences'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 2: DYNAMIC MEASUREMENT TEMPLATES */}
      {activeTab === 'TEMPLATES' && (
        <div className="bg-white p-6 rounded-2xl border border-[#edf0f5] shadow-xs space-y-6 text-xs">
          <div className="border-b border-[#edf0f5] pb-3">
            <h3 className="font-bold text-[#171725] text-sm">Pre-defined Measurement Templates</h3>
            <p className="text-xs text-black/50">
              Add or remove dress types and body measurement fields. Only dress types defined here will be available across the app.
            </p>
          </div>

          {/* Form to Add New Custom Dress Type Template */}
          <form onSubmit={handleAddTemplate} className="p-4 bg-[#f8f9fc] rounded-xl border border-[#eceef4] space-y-3">
            <h4 className="font-bold text-[#171725] text-xs flex items-center gap-1.5">
              <Add01Icon className="size-4 text-black/70" /> Add New Dress Type Template
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-bold text-black/70 text-[11px]">Dress Type Name *</label>
                <Input
                  type="text"
                  placeholder="e.g. Anarkali, Gown, Indo-Western"
                  value={newDressType}
                  onChange={(e) => setNewDressType(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 bg-white border border-[#eceef4] rounded-xl text-xs font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-black/70 text-[11px]">Measurement Fields (comma separated)</label>
                <div className="flex gap-2 mt-1">
                  <Input
                    type="text"
                    placeholder="e.g. Bust, Waist, Hip, Length, Sleeve, Shoulder"
                    value={newDressFields}
                    onChange={(e) => setNewDressFields(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#eceef4] rounded-xl text-xs"
                  />
                  <Button
                    type="submit"
                    variant="solid"
                    className="px-4 py-1.5 bg-black hover:bg-black/80 text-white font-bold text-xs rounded-xl cursor-pointer shrink-0"
                  >
                    Add Template
                  </Button>
                </div>
              </div>
            </div>
          </form>

          {/* Template Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(templates).map(([dressType, fields]) => (
              <div key={dressType} className="p-4 bg-[#f8f9fc] border border-[#eceef4] rounded-xl space-y-2.5 relative group">
                <div className="flex justify-between items-center font-bold border-b border-[#eceef4] pb-2">
                  <span className="text-[#171725] font-extrabold text-xs">{dressType} Template</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-black/50">{fields.length} Fields</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(dressType)}
                      className="p-1 rounded hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                      title={`Remove ${dressType} template`}
                    >
                      <Delete02Icon className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {fields.map((f) => (
                    <span
                      key={f}
                      className="px-2 py-0.5 bg-white border border-[#eceef4] rounded text-[11px] font-semibold text-black/80 flex items-center gap-1 group/field"
                    >
                      <span>{f}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFieldFromTemplate(dressType, f)}
                        className="text-black/30 hover:text-rose-600 font-bold cursor-pointer text-[10px]"
                        title={`Remove field ${f}`}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BACKUP & RESET */}
      {activeTab === 'BACKUP' && (
        <div className="bg-white p-6 rounded-2xl border border-[#edf0f5] shadow-xs space-y-6 text-xs">
          <div className="border-b border-[#edf0f5] pb-3">
            <h3 className="font-bold text-[#171725] text-sm">Atelier Data Management & Backup</h3>
            <p className="text-xs text-black/50">Export local atelier records or restore default sample data.</p>
          </div>

          <div className="p-4 bg-[#f8f9fc] border border-[#eceef4] rounded-xl flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-[#171725]">Export Atelier Backup (JSON)</h4>
              <p className="text-xs text-black/50">Download a full JSON backup of all registered customers, measurements, and orders.</p>
            </div>
            <Button
              variant="solid"
              onPress={handleExportData}
              isDisabled={isExporting}
              className="px-4 py-2 bg-black text-white font-bold rounded-xl text-xs cursor-pointer shadow-2xs shrink-0 disabled:opacity-50"
            >
              {isExporting ? 'Exporting...' : 'Export Backup'}
            </Button>
          </div>

          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-rose-800">Reset Local Storage Data</h4>
              <p className="text-xs text-rose-700">Clear all local modifications and restore original initial sample clients & orders.</p>
            </div>
            <Button
              variant="solid"
              onPress={handleResetData}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer shadow-2xs shrink-0"
            >
              Reset to Defaults
            </Button>
          </div>
        </div>
      )}

    </div>
  )
}
