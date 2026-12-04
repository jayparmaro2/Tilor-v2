import { useCallback } from 'react'
import {
  billingService,
  calendarService,
  customerService,
  measurementService,
  orderService,
  settingsService,
} from '../services'
import { useCachedQuery, useDataCache } from './useCachedQuery'

export const CACHE_KEYS = {
  customers: 'customers',
  measurements: 'measurements',
  orders: 'orders',
  invoices: 'invoices',
  payments: 'payments',
  calendarEvents: 'calendarEvents',
  storageSettings: 'storageSettings',
}

const EMPTY_ARRAY = []

export function useCustomersData(options = {}) {
  const fetcher = useCallback(() => customerService.listAllCustomers(), [])
  return useCachedQuery(CACHE_KEYS.customers, fetcher, {
    initialData: EMPTY_ARRAY,
    ...options,
  })
}

export function useMeasurementsData(options = {}) {
  const fetcher = useCallback(() => measurementService.listAllMeasurements(), [])
  return useCachedQuery(CACHE_KEYS.measurements, fetcher, {
    initialData: EMPTY_ARRAY,
    ...options,
  })
}

export function useOrdersData(options = {}) {
  const fetcher = useCallback(() => orderService.listAllOrders(), [])
  return useCachedQuery(CACHE_KEYS.orders, fetcher, {
    initialData: EMPTY_ARRAY,
    ...options,
  })
}

export function useInvoicesData(options = {}) {
  const fetcher = useCallback(() => billingService.listAllInvoices(), [])
  return useCachedQuery(CACHE_KEYS.invoices, fetcher, {
    initialData: EMPTY_ARRAY,
    ...options,
  })
}

export function usePaymentsData(options = {}) {
  const fetcher = useCallback(() => billingService.listAllPayments(), [])
  return useCachedQuery(CACHE_KEYS.payments, fetcher, {
    initialData: EMPTY_ARRAY,
    ...options,
  })
}

export function useCalendarEventsData(options = {}) {
  const fetcher = useCallback(() => calendarService.listAllEvents(), [])
  return useCachedQuery(CACHE_KEYS.calendarEvents, fetcher, {
    initialData: EMPTY_ARRAY,
    ...options,
  })
}

export function useStorageSettingsData(options = {}) {
  const fetcher = useCallback(() => settingsService.getStorageSettings(), [])
  return useCachedQuery(CACHE_KEYS.storageSettings, fetcher, {
    initialData: null,
    ...options,
  })
}

export { useDataCache }
