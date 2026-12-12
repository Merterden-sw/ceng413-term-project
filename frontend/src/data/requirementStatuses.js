export const REQUIREMENT_STATUS = Object.freeze({
  DRAFT: 'draft',
  IN_REVIEW: 'in_review',
  APPROVED: 'approved',
  CHANGES_REQUESTED: 'changes_requested',
})

export const REQUIREMENT_STATUS_OPTIONS = Object.freeze([
  { value: REQUIREMENT_STATUS.DRAFT, label: 'Draft' },
  { value: REQUIREMENT_STATUS.IN_REVIEW, label: 'In review' },
  { value: REQUIREMENT_STATUS.APPROVED, label: 'Approved' },
  { value: REQUIREMENT_STATUS.CHANGES_REQUESTED, label: 'Changes requested' },
])

export const REQUIREMENT_STATUSES = Object.freeze(
  REQUIREMENT_STATUS_OPTIONS.map(({ value }) => value),
)

export const REQUIREMENT_PRIORITIES = Object.freeze(['Low', 'Medium', 'High', 'Critical'])
