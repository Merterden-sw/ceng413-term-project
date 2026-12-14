import apiClient from './apiClient.js'

function assertId(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new TypeError(`A ${label} is required.`)
  }
}

function toDateInputValue(value) {
  if (!value) return ''
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function mapSprint(value) {
  return {
    id: value.id,
    projectId: value.projectId ?? value.project_id,
    name: value.name ?? '',
    goal: value.goal ?? '',
    status: value.status ?? 'planned',
    startDate: toDateInputValue(value.startDate ?? value.start_date),
    endDate: toDateInputValue(value.endDate ?? value.end_date),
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
  // The project list has sprint metadata only. Fetch the detail form of each
  // sprint so requirement counts are calculated from the saved associations.
  return Promise.all(response.data.map((sprint) => getSprint(sprint.id)))
}

export async function getSprint(sprintId) {
  assertId(sprintId, 'sprint ID')
  const response = await apiClient.get(`/api/sprints/${encodeURIComponent(sprintId)}`)
  return mapSprint(response.data)
}

export async function createSprint(projectId, payload) {
  assertId(projectId, 'project ID')
  const response = await apiClient.post(`/api/projects/${encodeURIComponent(projectId)}/sprints`, {
    name: payload.name,
    goal: payload.goal ?? '',
    status: payload.status,
    start_date: payload.startDate ?? null,
    end_date: payload.endDate ?? null,
  })
  return mapSprint(response.data)
}

export async function updateSprint(sprintId, payload) {
  assertId(sprintId, 'sprint ID')
  const response = await apiClient.patch(`/api/sprints/${encodeURIComponent(sprintId)}`, {
    name: payload.name,
    goal: payload.goal ?? '',
    status: payload.status,
    start_date: payload.startDate ?? null,
    end_date: payload.endDate ?? null,
  })
  return mapSprint(response.data)
}

export async function syncSprintRequirements(sprintId, currentRequirementIds, nextRequirementIds) {
  assertId(sprintId, 'sprint ID')
  const currentIds = new Set(currentRequirementIds.map(String))
  const nextIds = new Set(nextRequirementIds.map(String))
  const additions = [...nextIds].filter((id) => !currentIds.has(id))
  const removals = [...currentIds].filter((id) => !nextIds.has(id))
  await Promise.all([
    ...additions.map((requirementId) => apiClient.post(`/api/sprints/${encodeURIComponent(sprintId)}/requirements`, { requirement_id: Number(requirementId) })),
    ...removals.map((requirementId) => apiClient.delete(`/api/sprints/${encodeURIComponent(sprintId)}/requirements/${encodeURIComponent(requirementId)}`)),
  ])
}
