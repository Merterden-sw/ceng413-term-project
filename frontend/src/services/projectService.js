import apiClient from './apiClient.js'
import {
  mapApiCollection,
  mapProjectCreateRequest,
  mapProjectFromApi,
  mapProjectUpdateRequest,
} from './apiMappers.js'

function recordPath(id) {
  if (id === null || id === undefined || String(id).length === 0) {
    throw new TypeError('A project ID is required.')
  }
  return `/api/projects/${encodeURIComponent(String(id))}`
}

export async function listProjects({ archived, search } = {}) {
  const params = {}
  if (archived !== undefined) params.archived = archived
  if (search) params.search = search

  const response = await apiClient.get('/api/projects', { params })
  return mapApiCollection(response.data, mapProjectFromApi, 'project')
}

export async function getProject(id) {
  const response = await apiClient.get(recordPath(id))
  return mapProjectFromApi(response.data)
}

export async function createProject(project) {
  const response = await apiClient.post('/api/projects', mapProjectCreateRequest(project))
  return mapProjectFromApi(response.data)
}

export async function updateProject(id, project) {
  const response = await apiClient.patch(recordPath(id), mapProjectUpdateRequest(project))
  return mapProjectFromApi(response.data)
}

export async function archiveProject(id) {
  const response = await apiClient.post(`${recordPath(id)}/archive`)
  return response.data
}

export async function unarchiveProject(id) {
  const response = await apiClient.post(`${recordPath(id)}/unarchive`)
  return response.data
}
