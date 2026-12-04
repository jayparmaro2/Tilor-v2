import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Reusable async action hook with loading/error state and automatic abort on unmount.
 */
export function useAsyncAction(asyncFn) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const controllerRef = useRef(null)

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
    }
  }, [])

  const execute = useCallback(
    async (...args) => {
      controllerRef.current?.abort()
      const controller = new AbortController()
      controllerRef.current = controller

      setLoading(true)
      setError(null)

      try {
        const result = await asyncFn(...args, { signal: controller.signal })
        return result
      } catch (err) {
        if (!err?.isAborted) {
          setError(err?.message || 'Something went wrong.')
        }
        throw err
      } finally {
        if (controllerRef.current === controller) {
          setLoading(false)
        }
      }
    },
    [asyncFn]
  )

  const clearError = useCallback(() => setError(null), [])

  return { loading, error, execute, clearError }
}
