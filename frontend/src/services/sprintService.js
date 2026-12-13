import apiClient from './apiClient.js'

function assertId(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new TypeError(`A ${label} is required.`)
  }
}

function mapSprint(value) {
  return {
    id: value.id,
    projectId: value.projectId,
    name: value.name ?? '',
    goal: value.goal ?? '',
    status: value.status ?? 'planned',
    startDate: value.startDate ?? '',
    endDate: value.endDate ?? '',
    requirementIds: Array.isArray(value.requirementIds)
      ? value.requirementIds
      : (value.requirements ?? []).map((requirement) => requirement.id),
    requirements: value.requirements ?? [],
    requirementCount: value.requirementCount ?? value.requirements?.length ?? 0,
  }
}

export async function listSprints(projectId) {
  assertId(projectId, 'project ID')
  const response = await apiClient.get(`/api/projects/${encodeURIComponent(projectId)}/sprints`)
  if (!Array.isArray(response.data)) throw new Error('The API returned an invalid sprint list.')
  return response.data.map(mapSprint)
}

export async function getSprint(sprintId) {
  assertId(sprintId, 'sprint ID')
  const response = await apiClient.get(`/api/sprints/${encodeURIComponent(sprintId)}`)
  return mapSprint(response.data)
}

export async function createSprint(projectId, payload) {
  assertId(projectId, 'project ID')
  const response = await apiClient.post(`/api/projects/${encodeURIComponent(projectId)}/sprints`, payload)
  return mapSprint(response.data)
}

export async function updateSprint(sprintId, payload) {
  assertId(sprintId, 'sprint ID')
  const response = await apiClient.patch(`/api/sprints/${encodeURIComponent(sprintId)}`, payload)
  return mapSprint(response.data)
}

export async function saveSprintRequirements(sprintId, requirementIds) {
  assertId(sprintId, 'sprint ID')
  const response = await apiClient.put(`/api/sprints/${encodeURIComponent(sprintId)}/requirements`, {
    requirementIds: requirementIds.map(Number),
  })
  return mapSprint(response.data)
}
