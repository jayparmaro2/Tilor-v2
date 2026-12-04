import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { DataCacheContext } from '../context/dataCacheDef'

export function useDataCache() {
  const ctx = useContext(DataCacheContext)
  if (!ctx) {
    throw new Error('useDataCache must be used inside a DataCacheProvider')
  }
  return ctx
}

/**
 * Shared cache-backed query hook with request deduplication and cross-route invalidation.
 */
export function useCachedQuery(key, fetcher, { initialData = null, enabled = true, ttlMs = 30000 } = {}) {
  const { entries, versions, getEntry, fetchKey, isKeyFresh, invalidate, setCachedData } = useDataCache()
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const entry = entries[key]
  const version = versions[key] || 0
  const hasCachedData = entry && entry.data !== undefined
  const data = hasCachedData ? entry.data : initialData

  const [pending, setPending] = useState(Boolean(enabled && !hasCachedData))
  const [localError, setLocalError] = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const runFetch = useCallback(
    async ({ force = false } = {}) => {
      if (!force && isKeyFresh(key, ttlMs)) {
        return getEntry(key)?.data ?? null
      }
      setPending(true)
      setLocalError(null)
      try {
        const result = await fetchKey(key, () => fetcherRef.current(), { force, ttlMs })
        return result
      } catch (err) {
        if (mountedRef.current && !err?.isAborted) {
          setLocalError(err?.message || 'Failed to load data.')
        }
        return null
      } finally {
        if (mountedRef.current) {
          setPending(false)
        }
      }
    },
    [fetchKey, getEntry, isKeyFresh, key, ttlMs]
  )

  useEffect(() => {
    if (!enabled) {
      setPending(false)
      return
    }
    void version
    runFetch({ force: false })
  }, [enabled, version, runFetch])

  const refetch = useCallback(() => runFetch({ force: true }), [runFetch])
  const setData = useCallback((updater) => setCachedData(key, updater), [key, setCachedData])
  const invalidateSelf = useCallback(() => invalidate(key), [invalidate, key])

  return {
    data,
    loading: pending && !hasCachedData,
    refreshing: pending && hasCachedData,
    error: localError || entry?.error || null,
    refetch,
    setData,
    invalidate: invalidateSelf,
  }
}
