import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { AtelierContext } from './atelierContextDef'
import {
  authService,
  setNetworkStatusHandler,
  setUnauthorizedHandler,
  settingsService,
} from '../services'
import { useDataCache } from '../hooks/useCachedQuery'

const SETTINGS_CACHE_KEY = 'tailorfit_atelier_settings_v1'

const DEFAULT_ATELIER_SETTINGS = {
  studioName: 'TailorFit Atelier',
  tagline: 'Couture & Tailoring Services',
  masterTailorName: 'Hitesh Master',
  phone: '+91 98200 99887',
  email: 'atelier@tailorfit.co',
  address: '12 Savile Row / High Street Atelier',
  gstNumber: '',
  currencySymbol: '₹',
  currencyCode: 'INR',
  invoicePrefix: 'INV-',
  orderPrefix: 'ORD-',
  termsAndConditions:
    '1. Please present this bill receipt during trial and final garment collection.\n2. Final balance payment must be settled prior to delivery.',
  logo: null,
  logoUrl: '',
}

function readCachedAtelierSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_CACHE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        return { settings: { ...DEFAULT_ATELIER_SETTINGS, ...parsed }, hasCache: true }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return { settings: DEFAULT_ATELIER_SETTINGS, hasCache: false }
}

function writeCachedAtelierSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage write errors
  }
}

export function AtelierProvider({ children }) {
  const { clearCache } = useDataCache()
  const [initialCache] = useState(readCachedAtelierSettings)
  const [user, setUser] = useState(() => authService.getStoredUser())
  const [atelierSettings, setAtelierSettings] = useState(initialCache.settings)
  const [settingsLoaded, setSettingsLoaded] = useState(initialCache.hasCache)
  const [authRequired, setAuthRequired] = useState(false)
  const [backendOnline, setBackendOnline] = useState(null)

  const handleUnauthorized = useCallback(() => {
    setUser(null)
    setAuthRequired(true)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized)
    setNetworkStatusHandler((online) => setBackendOnline(online))
    return () => {
      setUnauthorizedHandler(null)
      setNetworkStatusHandler(null)
    }
  }, [handleUnauthorized])

  const refreshAtelierSettings = useCallback(async ({ signal } = {}) => {
    try {
      const settings = await settingsService.getAtelierSettings({ signal })
      if (settings) {
        setAtelierSettings((prev) => {
          const next = { ...prev, ...settings }
          if (JSON.stringify(prev) === JSON.stringify(next)) {
            return prev
          }
          writeCachedAtelierSettings(next)
          return next
        })
      }
      setSettingsLoaded(true)
      setBackendOnline(true)
      setAuthRequired(false)
      return settings
    } catch (err) {
      if (err?.isAborted) return null
      setSettingsLoaded(true)
      if (err?.isAuthError) {
        setBackendOnline(true)
        setAuthRequired(true)
      } else if (err?.isNetworkError || err?.isTimeout) {
        setBackendOnline(false)
      }
      return null
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    refreshAtelierSettings({ signal: controller.signal })

    const checkConnection = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      refreshAtelierSettings()
    }

    const onOffline = () => setBackendOnline(false)
    const intervalId = setInterval(checkConnection, 30000)
    window.addEventListener('online', checkConnection)
    window.addEventListener('offline', onOffline)

    return () => {
      controller.abort()
      clearInterval(intervalId)
      window.removeEventListener('online', checkConnection)
      window.removeEventListener('offline', onOffline)
    }
  }, [refreshAtelierSettings])

  const updateAtelierSettings = useCallback(async (input, logoMediaId = undefined) => {
    const updated = await settingsService.updateAtelierSettings(input, logoMediaId)
    if (updated) {
      setAtelierSettings((prev) => {
        const next = { ...prev, ...updated }
        writeCachedAtelierSettings(next)
        return next
      })
    }
    setSettingsLoaded(true)
    return updated
  }, [])

  const login = useCallback(
    async (credentials) => {
      const result = await authService.login(credentials)
      setUser(result.user)
      setAuthRequired(false)
      await refreshAtelierSettings()
      return result
    },
    [refreshAtelierSettings]
  )

  const logout = useCallback(() => {
    authService.logout()
    clearCache()
    setUser(null)
  }, [clearCache])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user && authService.isAuthenticated()),
      authRequired,
      backendOnline,
      settingsLoaded,
      atelierSettings,
      setAtelierSettings,
      refreshAtelierSettings,
      updateAtelierSettings,
      login,
      logout,
    }),
    [
      user,
      authRequired,
      backendOnline,
      settingsLoaded,
      atelierSettings,
      refreshAtelierSettings,
      updateAtelierSettings,
      login,
      logout,
    ]
  )

  return <AtelierContext.Provider value={value}>{children}</AtelierContext.Provider>
}
