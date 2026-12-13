import apiClient from './apiClient.js'

function assertId(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new TypeError(`A ${label} is required.`)
  }
}

function mapStep(value) {
  return {
    id: value.id,
    testCaseId: value.testCaseId,
    position: value.position,
    action: value.action ?? '',
    expectedResult: value.expectedResult ?? '',
  }
}

function mapTestCase(value) {
  return {
    id: value.id,
    projectId: value.projectId,
    title: value.title ?? '',
    description: value.description ?? '',
    preconditions: value.preconditions ?? '',
    requirementIds: Array.isArray(value.requirementIds)
      ? value.requirementIds
      : (value.requirements ?? []).map((requirement) => requirement.id),
    requirements: value.requirements ?? [],
    steps: Array.isArray(value.steps) ? value.steps.map(mapStep) : undefined,
    stepCount: value.stepCount ?? value.steps?.length ?? 0,
    archivedAt: value.archivedAt ?? null,
  }
}

export async function listTestCases(projectId, { archived = 'false' } = {}) {
  assertId(projectId, 'project ID')
  const response = await apiClient.get(`/api/projects/${encodeURIComponent(projectId)}/test-cases`, {
    params: { archived },
  })
  if (!Array.isArray(response.data)) throw new Error('The API returned an invalid test case list.')
  return response.data.map(mapTestCase)
}

export async function getTestCase(testCaseId) {
  assertId(testCaseId, 'test case ID')
  const response = await apiClient.get(`/api/test-cases/${encodeURIComponent(testCaseId)}`)
  return mapTestCase(response.data)
}

export async function createTestCase(projectId, payload) {
  assertId(projectId, 'project ID')
  const response = await apiClient.post(
    `/api/projects/${encodeURIComponent(projectId)}/test-cases`,
    payload,
  )
  return mapTestCase(response.data)
}

export async function updateTestCase(testCaseId, payload) {
  assertId(testCaseId, 'test case ID')
  const response = await apiClient.patch(`/api/test-cases/${encodeURIComponent(testCaseId)}`, payload)
  return mapTestCase(response.data)
}

export async function saveTestSteps(testCaseId, steps) {
  assertId(testCaseId, 'test case ID')
  const response = await apiClient.put(`/api/test-cases/${encodeURIComponent(testCaseId)}/steps`, {
    steps: steps.map((step, index) => ({
      id: step.id,
      position: index,
      action: step.action,
      expectedResult: step.expectedResult,
    })),
  })
  if (!Array.isArray(response.data)) throw new Error('The API returned invalid test steps.')
  return response.data.map(mapStep)
}
