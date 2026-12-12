const API_PRIORITIES = ['low', 'medium', 'high', 'critical']
const UI_PRIORITIES = ['Low', 'Medium', 'High', 'Critical']

function assertObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`The API returned an invalid ${label}.`)
  }
  return value
}

function mapPriorityFromApi(priority) {
  if (typeof priority !== 'string' || !API_PRIORITIES.includes(priority)) {
    throw new Error(`The API returned an unsupported priority: ${priority}.`)
  }
  return UI_PRIORITIES[API_PRIORITIES.indexOf(priority)]
}

function mapPriorityToApi(priority = 'Medium') {
  const normalizedPriority = typeof priority === 'string' ? priority.toLowerCase() : ''
  if (!API_PRIORITIES.includes(normalizedPriority)) {
    throw new Error(`Cannot send unsupported priority: ${priority}.`)
  }
  return normalizedPriority
}

function mapArchivedState(archivedAt) {
  return {
    archivedAt: archivedAt ?? null,
    status: archivedAt ? 'archived' : 'active',
  }
}

export function mapProjectFromApi(value) {
  const project = assertObject(value, 'project')

  return {
    id: project.id,
    name: project.name,
    description: project.description ?? '',
    key: '',
    ...mapArchivedState(project.archivedAt),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    epicCount: project.epicCount,
    requirementCount: project.requirementCount,
  }
}

export function mapEpicFromApi(value) {
  const epic = assertObject(value, 'epic')
  const title = epic.title ?? epic.name

  return {
    id: epic.id,
    projectId: epic.projectId,
    title,
    name: title,
    description: epic.description ?? '',
    priority: mapPriorityFromApi(epic.priority),
    ...mapArchivedState(epic.archivedAt),
    createdAt: epic.createdAt,
    updatedAt: epic.updatedAt,
    requirementCount: epic.requirementCount,
  }
}

export function mapAcceptanceCriterionFromApi(value) {
  const criterion = assertObject(value, 'acceptance criterion')

  return {
    id: criterion.id,
    requirementId: criterion.requirementId,
    description: criterion.description,
    position: criterion.position,
    createdAt: criterion.createdAt,
    updatedAt: criterion.updatedAt,
  }
}

export function mapTestCaseFromApi(value) {
  const testCase = assertObject(value, 'test case')

  return {
    id: testCase.id,
    title: testCase.title,
    ...mapArchivedState(testCase.archivedAt),
    stepCount: testCase.stepCount,
  }
}

export function mapRequirementFromApi(value) {
  const requirement = assertObject(value, 'requirement')
  const archivedAt = requirement.archivedAt ?? null
  const mappedRequirement = {
    id: requirement.id,
    key: requirement.key,
    number: requirement.number,
    projectId: requirement.projectId,
    epicId: requirement.epicId,
    epicTitle: requirement.epicTitle,
    title: requirement.title,
    description: requirement.description ?? '',
    priority: mapPriorityFromApi(requirement.priority),
    archivedAt,
    isArchived: Boolean(archivedAt),
    createdAt: requirement.createdAt,
    updatedAt: requirement.updatedAt,
    acceptanceCriteriaCount: requirement.acceptanceCriteriaCount,
    testCaseCount: requirement.testCaseCount,
  }

  if (Object.hasOwn(requirement, 'status')) {
    mappedRequirement.status = requirement.status
  }
  if (Array.isArray(requirement.acceptanceCriteria)) {
    mappedRequirement.acceptanceCriteria = requirement.acceptanceCriteria
      .map(mapAcceptanceCriterionFromApi)
  }
  if (Array.isArray(requirement.testCases)) {
    mappedRequirement.testCases = requirement.testCases.map(mapTestCaseFromApi)
  }

  return mappedRequirement
}

export function mapApiCollection(value, mapper, label) {
  if (!Array.isArray(value)) {
    throw new Error(`The API returned an invalid ${label} list.`)
  }
  return value.map(mapper)
}

function includeIfPresent(target, source, sourceKey, targetKey = sourceKey) {
  if (Object.hasOwn(source, sourceKey) && source[sourceKey] !== undefined) {
    target[targetKey] = source[sourceKey]
  }
}

export function mapProjectCreateRequest(project) {
  return {
    name: project.name,
    description: project.description ?? '',
  }
}

export function mapProjectUpdateRequest(project) {
  const body = {}
  includeIfPresent(body, project, 'name')
  includeIfPresent(body, project, 'description')
  if (Object.keys(body).length === 0) {
    throw new Error('Project updates must include a name or description.')
  }
  return body
}

export function mapEpicCreateRequest(epic) {
  return {
    title: epic.title ?? epic.name,
    description: epic.description ?? '',
    priority: mapPriorityToApi(epic.priority),
  }
}

export function mapEpicUpdateRequest(epic) {
  const body = {}
  includeIfPresent(body, epic, 'title', 'title')
  if (!Object.hasOwn(body, 'title')) includeIfPresent(body, epic, 'name', 'title')
  includeIfPresent(body, epic, 'description')
  if (Object.hasOwn(epic, 'priority')) body.priority = mapPriorityToApi(epic.priority)
  if (Object.keys(body).length === 0) {
    throw new Error('Epic updates must include a title, description, or priority.')
  }
  return body
}

export function mapRequirementCreateRequest(requirement) {
  return {
    title: requirement.title,
    description: requirement.description ?? '',
    priority: mapPriorityToApi(requirement.priority),
  }
}

export function mapRequirementUpdateRequest(requirement) {
  const body = {}
  includeIfPresent(body, requirement, 'title')
  includeIfPresent(body, requirement, 'description')
  if (Object.hasOwn(requirement, 'priority')) body.priority = mapPriorityToApi(requirement.priority)
  includeIfPresent(body, requirement, 'epicId')
  if (Object.keys(body).length === 0) {
    throw new Error('Requirement updates must include a title, description, priority, or epicId.')
  }
  return body
}

export function mapAcceptanceCriterionCreateRequest(criterion) {
  const body = { description: criterion.description }
  includeIfPresent(body, criterion, 'position')
  return body
}

export function mapAcceptanceCriterionUpdateRequest(criterion) {
  const body = {}
  includeIfPresent(body, criterion, 'description')
  includeIfPresent(body, criterion, 'position')
  if (Object.keys(body).length === 0) {
    throw new Error('Acceptance criterion updates must include a description or position.')
  }
  return body
}
