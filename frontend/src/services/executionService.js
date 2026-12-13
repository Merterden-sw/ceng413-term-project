import apiClient from './apiClient.js'

function assertId(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    throw new TypeError(`A ${label} is required.`)
  }
}

export async function startTestRun(testCaseId, payload) {
  assertId(testCaseId, 'test case ID')
  const response = await apiClient.post(`/api/test-cases/${encodeURIComponent(testCaseId)}/runs`, {
    sprint_id: payload.sprintId ?? null,
    executed_by: payload.executedBy ?? '',
  })
  return response.data
}

export async function saveTestRunResults(testRunId, results) {
  assertId(testRunId, 'test run ID')
  const responses = await Promise.all(results.map((result) => apiClient.put(
    `/api/test-runs/${encodeURIComponent(testRunId)}/steps/${encodeURIComponent(result.testStepId)}/result`,
    { status: result.status, actual_result: result.actualResult ?? '' },
  )))
  return responses.at(-1)?.data
}

export async function getSprintBoard(sprintId) {
  assertId(sprintId, 'sprint ID')
  const response = await apiClient.get(`/api/sprints/${encodeURIComponent(sprintId)}/board`)
  return response.data
}

export async function getProjectHistory(projectId) {
  assertId(projectId, 'project ID')
  const response = await apiClient.get(`/api/projects/${encodeURIComponent(projectId)}/history`)
  if (!Array.isArray(response.data)) throw new Error('The API returned an invalid history list.')
  return response.data
}
