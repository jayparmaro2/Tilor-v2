import React, { useState } from 'react'
import { Button, Input, Modal } from '@heroui/react'
import { useAtelier } from '../hooks/useAtelier'

/**
 * Shown only when Strapi returns 401/403 (authRequired === true).
 */
export default function AuthModal() {
  const { authRequired, login } = useAtelier()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!authRequired) return null

  const handleSubmit = async (e) => {
    e?.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await login({ identifier, password })
    } catch (err) {
      setError(err?.message || 'Sign in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={authRequired} onOpenChange={() => {}}>
      <Modal.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
        <Modal.Container className="w-full max-w-sm">
          <Modal.Dialog className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl p-6 space-y-4">
            <Modal.Header>
              <Modal.Heading className="text-base font-bold text-[#171725]">
                Atelier Sign In Required
              </Modal.Heading>
              <p className="text-xs text-black/50">
                Sign in with your Strapi user account to access atelier records.
              </p>
            </Modal.Header>
            <Modal.Body>
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                {error && (
                  <p className="text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}
                <div className="space-y-1">
                  <label className="font-bold text-black/70">Email or Username</label>
                  <Input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="tailor@atelier.com"
                    className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-black/70">Password</label>
                  <Input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2 bg-[#f8f9fc] border border-[#eceef4] rounded-xl text-xs"
                  />
                </div>
                <Modal.Footer className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    variant="solid"
                    isDisabled={submitting}
                    className="px-4 py-2 text-xs font-bold bg-black text-white rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
