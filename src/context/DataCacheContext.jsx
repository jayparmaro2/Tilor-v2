import React, { useCallback, useMemo, useRef, useState } from 'react'
import { DataCacheContext } from './dataCacheDef'

export function DataCacheProvider({ children }) {
  const [entries, setEntries] = useState({})
  const [versions, setVersions] = useState({})
  const entriesRef = useRef(entries)
  entriesRef.current = entries
  const inflightRef = useRef(new Map())

  const getEntry = useCallback((key) => entriesRef.current[key], [])

  const isKeyFresh = useCallback((key, ttlMs = 30000) => {
    const existing = entriesRef.current[key]
    return Boolean(existing && existing.data !== undefined && Date.now() - existing.updatedAt < ttlMs)
  }, [])

  const fetchKey = useCallback(async (key, fetcher, { force = false, ttlMs = 30000 } = {}) => {
    const existing = entriesRef.current[key]
    const isFresh = existing && existing.data !== undefined && Date.now() - existing.updatedAt < ttlMs

    if (!force && isFresh) {
      return existing.data
    }

    if (inflightRef.current.has(key)) {
      return inflightRef.current.get(key)
    }

    const promise = (async () => {
      try {
        const data = await fetcher()
        setEntries((prev) => ({
          ...prev,
          [key]: { data, updatedAt: Date.now(), error: null },
        }))
        return data
      } catch (err) {
        setEntries((prev) => ({
          ...prev,
          [key]: {
            data: prev[key]?.data,
            updatedAt: prev[key]?.updatedAt || 0,
            error: err?.message || 'Failed to load data.',
          },
        }))
        throw err
      } finally {
        inflightRef.current.delete(key)
      }
    })()

    inflightRef.current.set(key, promise)
    return promise
  }, [])

  const invalidate = useCallback((keys) => {
    const list = Array.isArray(keys) ? keys : [keys]
    if (list.length === 0) return

    setEntries((prev) => {
      const next = { ...prev }
      for (const key of list) {
        if (next[key]) {
          next[key] = { ...next[key], updatedAt: 0 }
        }
      }
      return next
    })

    setVersions((prev) => {
      const next = { ...prev }
      for (const key of list) {
        next[key] = (next[key] || 0) + 1
      }
      return next
    })
  }, [])

  const setCachedData = useCallback((key, updater) => {
    setEntries((prev) => {
      const current = prev[key]?.data
      const nextData = typeof updater === 'function' ? updater(current) : updater
      return {
        ...prev,
        [key]: { data: nextData, updatedAt: Date.now(), error: null },
      }
    })
  }, [])

  const clearCache = useCallback(() => {
    inflightRef.current.clear()
    setEntries({})
    setVersions({})
  }, [])

  const value = useMemo(
    () => ({
      entries,
      versions,
      getEntry,
      isKeyFresh,
      fetchKey,
      invalidate,
      setCachedData,
      clearCache,
    }),
    [entries, versions, getEntry, isKeyFresh, fetchKey, invalidate, setCachedData, clearCache]
  )

  return <DataCacheContext.Provider value={value}>{children}</DataCacheContext.Provider>
}
