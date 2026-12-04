import { apiClient } from './apiClient'
import {
  mapStrapiAtelierSettings,
  mapStrapiStorageSettings,
  toStrapiAtelierSettingsPayload,
  toStrapiStorageSettingsPayload,
} from '../utils/mappers'

/**
 * Single-type settings service for Atelier Profile & Storage Policy.
 */
export const settingsService = {
  async getAtelierSettings(options = {}) {
    const response = await apiClient.get('/api/atelier-setting', {
      ...options,
      query: { populate: '*' },
    })
    return mapStrapiAtelierSettings(response?.data)
  },

  async updateAtelierSettings(input, logoMediaId = undefined, options = {}) {
    const response = await apiClient.put(
      '/api/atelier-setting',
      { data: toStrapiAtelierSettingsPayload(input, logoMediaId) },
      { ...options, query: { populate: '*' } }
    )
    return mapStrapiAtelierSettings(response?.data)
  },

  async getStorageSettings(options = {}) {
    const response = await apiClient.get('/api/storage-setting', options)
    return mapStrapiStorageSettings(response?.data)
  },

  async updateStorageSettings(input, options = {}) {
    const response = await apiClient.put(
      '/api/storage-setting',
      { data: toStrapiStorageSettingsPayload(input) },
      options
    )
    return mapStrapiStorageSettings(response?.data)
  },
}
