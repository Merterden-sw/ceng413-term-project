import apiClient from './apiClient.js'
import {
  mapAcceptanceCriterionCreateRequest,
  mapAcceptanceCriterionFromApi,
  mapAcceptanceCriterionUpdateRequest,
  mapApiCollection,
} from './apiMappers.js'

function recordPath(id) {
  if (id === null || id === undefined || String(id).length === 0) {
    throw new TypeError('An acceptance criterion ID is required.')
  }
  return `/api/acceptance-criteria/${encodeURIComponent(String(id))}`
}

function requirementCriteriaPath(requirementId) {
  if (requirementId === null || requirementId === undefined || String(requirementId).length === 0) {
    throw new TypeError('A requirement ID is required to list or create acceptance criteria.')
  }
  return `/api/requirements/${encodeURIComponent(String(requirementId))}/acceptance-criteria`
}

export async function listAcceptanceCriteria(requirementId) {
  const response = await apiClient.get(requirementCriteriaPath(requirementId))
  return mapApiCollection(response.data, mapAcceptanceCriterionFromApi, 'acceptance criterion')
}

export async function createAcceptanceCriterion(requirementId, criterion) {
  const response = await apiClient.post(
    requirementCriteriaPath(requirementId),
    mapAcceptanceCriterionCreateRequest(criterion),
  )
  return mapAcceptanceCriterionFromApi(response.data)
}

export async function updateAcceptanceCriterion(id, criterion) {
  const response = await apiClient.patch(recordPath(id), mapAcceptanceCriterionUpdateRequest(criterion))
  return mapAcceptanceCriterionFromApi(response.data)
}

export async function deleteAcceptanceCriterion(id) {
  await apiClient.delete(recordPath(id))
}
