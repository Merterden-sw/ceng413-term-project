import axios from 'axios'

const API_ERROR_MESSAGES = {
  400: 'The request was invalid.',
  404: 'The requested resource was not found.',
  409: 'The request conflicts with the current resource state.',
  500: 'The server encountered an unexpected error.',
}

export class ApiError extends Error {
  constructor(message, { status = null, details = [], kind = 'unknown' } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.kind = kind
  }
}

export function normalizeApiError(error) {
  if (!axios.isAxiosError(error)) return error

  const status = error.response?.status ?? null
  const apiError = error.response?.data?.error
  const message = typeof apiError?.message === 'string'
    ? apiError.message
    : API_ERROR_MESSAGES[status]
      ?? (status === null
        ? 'Unable to reach the API. Check your connection and try again.'
        : error.message)

  let kind = 'http'
  if (status === null) {
    kind = error.code === 'ERR_CANCELED' ? 'cancelled' : 'network'
  } else if (status === 400) {
    kind = 'validation'
  } else if (status === 404) {
    kind = 'not-found'
  } else if (status === 409) {
    kind = 'conflict'
  } else if (status === 500) {
    kind = 'server'
  }

  return new ApiError(message, {
    status,
    details: apiError?.details ?? [],
    kind,
  })
}

const configuredBaseUrl = import.meta.env?.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ?? ''

const apiClient = axios.create({
  baseURL: configuredBaseUrl,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
)

export default apiClient
