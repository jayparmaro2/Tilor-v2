import { apiClient, ApiError } from './apiClient'
import { mapStrapiMediaFile } from '../utils/mappers'
import { toPositiveInt, validateUploadFiles } from '../utils/validators'

/**
 * Media upload & retention cleanup service.
 * Aligns with backend hybrid upload provider (logo-* -> local, cloth samples -> R2).
 */
export const mediaService = {
  async uploadFiles(fileList, { prefixLogo = false, ref, refId, field } = {}, options = {}) {
    const { valid, errors, files } = validateUploadFiles(fileList)
    if (!valid) {
      throw new ApiError(errors[0] || 'Invalid files selected.', {
        status: 400,
        details: errors,
        code: 'VALIDATION_ERROR',
      })
    }

    const formData = new FormData()
    files.forEach((file) => {
      if (prefixLogo && !file.name.toLowerCase().startsWith('logo-')) {
        const renamed = new File([file], `logo-${file.name}`, { type: file.type })
        formData.append('files', renamed)
      } else {
        formData.append('files', file)
      }
    })

    if (ref) formData.append('ref', ref)
    if (refId) formData.append('refId', String(refId))
    if (field) formData.append('field', field)

    const response = await apiClient.upload('/api/upload', formData, options)
    const uploaded = Array.isArray(response) ? response : []
    return uploaded.map(mapStrapiMediaFile).filter(Boolean)
  },

  async uploadClothSamples(fileList, options = {}) {
    return this.uploadFiles(fileList, { prefixLogo: false }, options)
  },

  async uploadAtelierLogo(file, options = {}) {
    const files = await this.uploadFiles([file], { prefixLogo: true }, options)
    return files[0] || null
  },

  async listFiles(options = {}) {
    const response = await apiClient.get('/api/upload/files', options)
    return Array.isArray(response) ? response.map(mapStrapiMediaFile).filter(Boolean) : []
  },

  async deleteFile(numericId, options = {}) {
    if (!numericId) {
      throw new ApiError('File ID is required.', { status: 400, code: 'VALIDATION_ERROR' })
    }
    return apiClient.delete(`/api/upload/files/${encodeURIComponent(numericId)}`, options)
  },

  async scanOldFiles(months = 3, options = {}) {
    const cleanMonths = toPositiveInt(months, 3)
    const response = await apiClient.get('/api/media-cleanup/old-files', {
      ...options,
      query: { months: cleanMonths },
    })
    return response?.data || {
      retentionMonths: cleanMonths,
      cutoffDate: '',
      totalOldFiles: 0,
      totalSizeMB: '0.00',
      files: [],
    }
  },

  async purgeOldFiles(fileIds, options = {}) {
    if (!Array.isArray(fileIds) || fileIds.length === 0) {
      throw new ApiError('Select at least one file to purge.', {
        status: 400,
        code: 'VALIDATION_ERROR',
      })
    }
    const response = await apiClient.post(
      '/api/media-cleanup/delete-files',
      { fileIds },
      options
    )
    return response?.data || { success: false, deletedCount: 0, failedCount: 0 }
  },
}
