import { useContext } from 'react'
import { AtelierContext } from '../context/atelierContextDef'

export function useAtelier() {
  const ctx = useContext(AtelierContext)
  if (!ctx) {
    throw new Error('useAtelier must be used inside an AtelierProvider')
  }
  return ctx
}
