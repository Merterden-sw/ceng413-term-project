import apiClient from './apiClient.js'
import {
  mapApiCollection,
  mapEpicCreateRequest,
  mapEpicFromApi,
  mapEpicUpdateRequest,
} from './apiMappers.js'

function recordPath(id) {
  if (id === null || id === undefined || String(id).length === 0) {
    throw new TypeError('An epic ID is required.')
  }
  return `/api/epics/${encodeURIComponent(String(id))}`
}

function projectEpicsPath(projectId) {
  if (projectId === null || projectId === undefined || String(projectId).length === 0) {
    throw new TypeError('A project ID is required to list or create epics.')
  }
  return `/api/projects/${encodeURIComponent(String(projectId))}/epics`
}

export async function listEpics(projectId, { archived, priority, search } = {}) {
  const params = {}
  if (archived !== undefined) params.archived = archived
  if (priority !== undefined) params.priority = String(priority).toLowerCase()
  if (search) params.search = search

  const response = await apiClient.get(projectEpicsPath(projectId), { params })
  return mapApiCollection(response.data, mapEpicFromApi, 'epic')
}

export async function getEpic(id) {
  const response = await apiClient.get(recordPath(id))
  return mapEpicFromApi(response.data)
}

export async function createEpic(projectId, epic) {
  const response = await apiClient.post(projectEpicsPath(projectId), mapEpicCreateRequest(epic))
  return mapEpicFromApi(response.data)
}

export async function updateEpic(id, epic) {
  const response = await apiClient.patch(recordPath(id), mapEpicUpdateRequest(epic))
  return mapEpicFromApi(response.data)
}

export async function archiveEpic(id) {
  const response = await apiClient.post(`${recordPath(id)}/archive`)
  return response.data
}

export async function unarchiveEpic(id) {
  const response = await apiClient.post(`${recordPath(id)}/unarchive`)
  return response.data
}
