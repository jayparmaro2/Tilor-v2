import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Reusable data-fetching hook with automatic request cancellation on unmount/re-fetch.
 */
export function useApiQuery(fetcher, deps = [], { initialData = null, enabled = true } = {}) {
  const [data, setData] = useState(initialData)
  const [loading, setLoading] = useState(Boolean(enabled))
  const [error, setError] = useState(null)
  const controllerRef = useRef(null)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const depsKey = JSON.stringify(deps)

  const refetch = useCallback(async () => {
    void depsKey
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    setLoading(true)
    setError(null)

    try {
      const result = await fetcherRef.current({ signal: controller.signal })
      if (!controller.signal.aborted) {
        setData(result)
      }
      return result
    } catch (err) {
      if (!err?.isAborted && !controller.signal.aborted) {
        setError(err?.message || 'Failed to load data.')
      }
      return null
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false)
      }
    }
  }, [depsKey])

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return undefined
    }
    refetch()
    return () => {
      controllerRef.current?.abort()
    }
  }, [enabled, refetch])

  return { data, setData, loading, error, refetch }
}
