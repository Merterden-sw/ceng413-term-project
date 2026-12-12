import apiClient from './apiClient.js'
import {
  mapApiCollection,
  mapRequirementCreateRequest,
  mapRequirementFromApi,
  mapRequirementUpdateRequest,
  mapTestCaseFromApi,
} from './apiMappers.js'

function recordPath(id) {
  if (id === null || id === undefined || String(id).length === 0) {
    throw new TypeError('A requirement ID is required.')
  }
  return `/api/requirements/${encodeURIComponent(String(id))}`
}

function projectRequirementsPath(projectId) {
  if (projectId === null || projectId === undefined || String(projectId).length === 0) {
    throw new TypeError('A project ID is required to list requirements.')
  }
  return `/api/projects/${encodeURIComponent(String(projectId))}/requirements`
}

export async function listRequirements(projectId, { epicId, priority, search, archived } = {}) {
  const params = {}
  if (epicId !== undefined) params.epicId = epicId
  if (priority !== undefined) params.priority = String(priority).toLowerCase()
  if (search) params.search = search
  if (archived !== undefined) params.archived = archived

  const response = await apiClient.get(projectRequirementsPath(projectId), { params })
  return mapApiCollection(response.data, mapRequirementFromApi, 'requirement')
}

export async function getRequirement(id) {
  const response = await apiClient.get(recordPath(id))
  return mapRequirementFromApi(response.data)
}

export async function createRequirement(epicId, requirement) {
  if (epicId === null || epicId === undefined || String(epicId).length === 0) {
    throw new TypeError('An epic ID is required to create a requirement.')
  }
  const path = `/api/epics/${encodeURIComponent(String(epicId))}/requirements`
  const response = await apiClient.post(path, mapRequirementCreateRequest(requirement))
  return mapRequirementFromApi(response.data)
}

export async function updateRequirement(id, requirement) {
  const response = await apiClient.patch(recordPath(id), mapRequirementUpdateRequest(requirement))
  return mapRequirementFromApi(response.data)
}

export async function archiveRequirement(id) {
  const response = await apiClient.post(`${recordPath(id)}/archive`)
  return response.data
}

export async function unarchiveRequirement(id) {
  const response = await apiClient.post(`${recordPath(id)}/unarchive`)
  return response.data
}

export async function getRequirementTestCases(id) {
  const response = await apiClient.get(`${recordPath(id)}/test-cases`)
  return mapApiCollection(response.data, mapTestCaseFromApi, 'test case')
}
