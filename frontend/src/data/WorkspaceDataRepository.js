import { initialEpics, initialProjects, initialRequirements } from './mockData.js'
import { REQUIREMENT_PRIORITIES, REQUIREMENT_STATUSES } from './requirementStatuses.js'

const STORAGE_KEY = 'reqtrack.workspace.data.v1'
const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Critical']
const VALID_STATUSES = ['active', 'archived']

function assertUniqueIds(records, label, allIds) {
  for (const record of records) {
    if (!record || typeof record.id !== 'string' || record.id.length === 0) {
      throw new Error(`Saved workspace data contains a ${label} without a valid ID.`)
    }

    if (allIds.has(record.id)) {
      throw new Error(`Saved workspace data contains a duplicate ID: ${record.id}.`)
    }

    allIds.add(record.id)
  }
}

function validateWorkspaceData(data) {
  if (
    !data
    || !Array.isArray(data.projects)
    || !Array.isArray(data.epics)
    || !Array.isArray(data.requirements)
  ) {
    throw new Error('Saved workspace data must contain projects, epics, and requirements arrays.')
  }

  const allIds = new Set()
  assertUniqueIds(data.projects, 'project', allIds)
  assertUniqueIds(data.epics, 'epic', allIds)
  assertUniqueIds(data.requirements, 'requirement', allIds)

  const projectIds = new Set(data.projects.map((project) => project.id))
  const epicsById = new Map(data.epics.map((epic) => [epic.id, epic]))
  for (const project of data.projects) {
    if (
      typeof project.name !== 'string'
      || typeof project.key !== 'string'
      || !VALID_STATUSES.includes(project.status)
    ) {
      throw new Error(`Saved project data is invalid for project ${project.id}.`)
    }
  }

  for (const epic of data.epics) {
    if (
      typeof epic.title !== 'string'
      || !projectIds.has(epic.projectId)
      || !VALID_PRIORITIES.includes(epic.priority)
      || !VALID_STATUSES.includes(epic.status)
    ) {
      throw new Error(`Saved epic data is invalid for epic ${epic.id}.`)
    }
  }

  for (const requirement of data.requirements) {
    const linkedEpic = epicsById.get(requirement.epicId)
    if (
      typeof requirement.title !== 'string'
      || typeof requirement.description !== 'string'
      || !projectIds.has(requirement.projectId)
      || !linkedEpic
      || linkedEpic.projectId !== requirement.projectId
      || !REQUIREMENT_PRIORITIES.includes(requirement.priority)
      || !REQUIREMENT_STATUSES.includes(requirement.status)
      || !Array.isArray(requirement.acceptanceCriteria)
    ) {
      throw new Error(`Saved requirement data is invalid for requirement ${requirement.id}.`)
    }

    assertUniqueIds(requirement.acceptanceCriteria, 'acceptance criterion', allIds)
    for (const criterion of requirement.acceptanceCriteria) {
      if (
        criterion.requirementId !== requirement.id
        || typeof criterion.description !== 'string'
        || !criterion.description.trim()
      ) {
        throw new Error(`Saved acceptance criterion data is invalid for requirement ${requirement.id}.`)
      }
    }
  }

  return data
}

export function loadWorkspaceData() {
  const savedData = window.localStorage.getItem(STORAGE_KEY)

  if (savedData === null) {
    return validateWorkspaceData({
      projects: initialProjects.map((project) => ({ ...project })),
      epics: initialEpics.map((epic) => ({ ...epic })),
      requirements: initialRequirements.map((requirement) => ({
        ...requirement,
        acceptanceCriteria: requirement.acceptanceCriteria.map((criterion) => ({ ...criterion })),
      })),
    })
  }

  const parsedData = JSON.parse(savedData)
  if (!parsedData || typeof parsedData !== 'object') {
    throw new Error('Saved workspace data must be an object.')
  }

  if (!Array.isArray(parsedData.requirements)) {
    return validateWorkspaceData({ ...parsedData, requirements: [] })
  }

  return validateWorkspaceData(parsedData)
}

export function saveWorkspaceData(data) {
  validateWorkspaceData(data)
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function createRecordId(prefix, workspaceData, reservedIds = []) {
  const existingIds = new Set([
    ...workspaceData.projects.map((project) => project.id),
    ...workspaceData.epics.map((epic) => epic.id),
    ...workspaceData.requirements.map((requirement) => requirement.id),
    ...workspaceData.requirements.flatMap((requirement) =>
      requirement.acceptanceCriteria.map((criterion) => criterion.id)),
    ...reservedIds,
  ])
  let id

  do {
    const uuid = globalThis.crypto?.randomUUID?.()
      ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    id = `${prefix}-${uuid}`
  } while (existingIds.has(id))

  return id
}
