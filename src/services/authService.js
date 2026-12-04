import { apiClient, ApiError, tokenStore } from './apiClient'
import { sanitizeText } from '../utils/validators'

/**
 * Authentication service for Strapi Users & Permissions (/api/auth/local).
 */
export const authService = {
  async login({ identifier, password }, options = {}) {
    const cleanIdentifier = sanitizeText(identifier, 160)
    if (!cleanIdentifier || !password) {
      throw new ApiError('Email/username and password are required.', {
        status: 400,
        code: 'VALIDATION_ERROR',
      })
    }

    const response = await apiClient.post(
      '/api/auth/local',
      { identifier: cleanIdentifier, password },
      { ...options, skipAuth: true }
    )

    if (response?.jwt) {
      tokenStore.set(response.jwt)
    }
    if (response?.user) {
      tokenStore.setUser(response.user)
    }

    return {
      jwt: response?.jwt || null,
      user: response?.user || null,
    }
  },

  async getMe(options = {}) {
    const user = await apiClient.get('/api/users/me', options)
    if (user) tokenStore.setUser(user)
    return user
  },

  logout() {
    tokenStore.clear()
  },

  getToken() {
    return tokenStore.get()
  },

  getStoredUser() {
    return tokenStore.getUser()
  },

  isAuthenticated() {
    return Boolean(tokenStore.get())
  },
}
