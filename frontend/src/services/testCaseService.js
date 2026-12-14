import apiClient from './apiClient.js'

function assertId(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new TypeError(`A ${label} is required.`)
  }
}

function mapStep(value) {
  return {
    id: value.id,
    testCaseId: value.testCaseId ?? value.test_case_id,
    position: value.position,
    action: value.action ?? '',
    expectedResult: value.expectedResult ?? value.expected_result ?? '',
  }
}

function mapTestCase(value) {
  return {
    id: value.id,
    projectId: value.projectId ?? value.project_id,
    title: value.title ?? '',
    description: value.description ?? '',
    preconditions: value.preconditions ?? '',
    requirementIds: Array.isArray(value.requirementIds)
      ? value.requirementIds
      : (value.requirements ?? []).map((requirement) => requirement.id),
    requirements: value.requirements ?? [],
    steps: Array.isArray(value.steps) ? value.steps.map(mapStep) : undefined,
    stepCount: value.stepCount ?? value.steps?.length ?? 0,
    archivedAt: value.archivedAt ?? value.archived_at ?? null,
  }
}

export async function listTestCases(projectId, { archived = 'false' } = {}) {
  assertId(projectId, 'project ID')
  const response = await apiClient.get(`/api/projects/${encodeURIComponent(projectId)}/test-cases`, {
    params: { archived },
  })
  if (!Array.isArray(response.data)) throw new Error('The API returned an invalid test case list.')
  // The collection endpoint deliberately returns the lightweight test-case rows.
  // Load each detail record as well so the management cards can display their
  // persisted step and linked-requirement totals.
  return Promise.all(response.data.map((testCase) => getTestCase(testCase.id)))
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
    {
      title: payload.title,
      description: payload.description ?? '',
      preconditions: payload.preconditions ?? '',
    },
  )
  return mapTestCase(response.data)
}

export async function linkTestCaseRequirements(testCaseId, requirementIds) {
  assertId(testCaseId, 'test case ID')
  await Promise.all(requirementIds.map((requirementId) => apiClient.post(
    `/api/test-cases/${encodeURIComponent(testCaseId)}/requirements`,
    { requirement_id: Number(requirementId) },
  )))
}

export async function saveTestSteps(testCaseId, steps) {
  assertId(testCaseId, 'test case ID')
  const created = await Promise.all(steps.map((step, index) => apiClient.post(
    `/api/test-cases/${encodeURIComponent(testCaseId)}/steps`, {
      position: index + 1,
      action: step.action,
      expected_result: step.expectedResult,
    },
  )))
  return created.map((response) => mapStep(response.data))
}

export async function cloneTestCase(testCaseId) {
  assertId(testCaseId, 'test case ID')
  const response = await apiClient.post(`/api/test-cases/${encodeURIComponent(testCaseId)}/clone`)
  return mapTestCase(response.data)
}
