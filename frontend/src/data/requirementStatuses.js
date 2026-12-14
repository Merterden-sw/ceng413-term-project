export const REQUIREMENT_STATUS = Object.freeze({
  WAITING_FOR_TESTS: 'waiting_for_tests',
  FAILED: 'failed',
  VERIFIED: 'verified',
})

export const REQUIREMENT_STATUS_OPTIONS = Object.freeze([
  { value: REQUIREMENT_STATUS.WAITING_FOR_TESTS, label: 'Waiting for tests' },
  { value: REQUIREMENT_STATUS.FAILED, label: 'Failed' },
  { value: REQUIREMENT_STATUS.VERIFIED, label: 'Verified' },
])

export const REQUIREMENT_STATUSES = Object.freeze(
  REQUIREMENT_STATUS_OPTIONS.map(({ value }) => value),
)

export const REQUIREMENT_PRIORITIES = Object.freeze(['Low', 'Medium', 'High', 'Critical'])
