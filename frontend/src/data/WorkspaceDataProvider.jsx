import { useState } from 'react'
import { WorkspaceDataContext } from './WorkspaceDataContext.js'
import {
  createRecordId,
  loadWorkspaceData,
  saveWorkspaceData,
} from './WorkspaceDataRepository.js'

function WorkspaceDataProvider({ children }) {
  const [workspaceData, setWorkspaceData] = useState(loadWorkspaceData)
  const { projects, epics, requirements } = workspaceData

  function commitWorkspaceData(nextWorkspaceData) {
    saveWorkspaceData(nextWorkspaceData)
    setWorkspaceData(nextWorkspaceData)
  }

  function addProject(project) {
    const createdProject = {
      ...project,
      id: createRecordId('project', workspaceData),
      updatedAt: new Date().toISOString().slice(0, 10),
    }
    commitWorkspaceData({
      ...workspaceData,
      projects: [createdProject, ...projects],
    })
  }

  function updateProject(projectId, updates) {
    if (!projects.some((project) => project.id === projectId)) {
      throw new Error(`Cannot update unknown project: ${projectId}.`)
    }

    const updatedAt = new Date().toISOString().slice(0, 10)
    commitWorkspaceData({
      ...workspaceData,
      projects: projects.map((project) =>
        project.id === projectId ? { ...project, ...updates, updatedAt } : project,
      ),
    })
  }

  function setProjectStatus(projectId, status) {
    if (!projects.some((project) => project.id === projectId)) {
      throw new Error(`Cannot change status for unknown project: ${projectId}.`)
    }

    const updatedAt = new Date().toISOString().slice(0, 10)
    commitWorkspaceData({
      ...workspaceData,
      projects: projects.map((project) =>
        project.id === projectId ? { ...project, status, updatedAt } : project,
      ),
    })
  }

  function addEpic(epic) {
    if (!projects.some((project) => project.id === epic.projectId)) {
      throw new Error(`Cannot create an epic for unknown project: ${epic.projectId}.`)
    }

    const createdEpic = {
      ...epic,
      id: createRecordId('epic', workspaceData),
      status: 'active',
    }
    commitWorkspaceData({
      ...workspaceData,
      epics: [createdEpic, ...epics],
    })
  }

  function updateEpic(epicId, updates) {
    if (!epics.some((epic) => epic.id === epicId)) {
      throw new Error(`Cannot update unknown epic: ${epicId}.`)
    }
    if (updates.projectId && !projects.some((project) => project.id === updates.projectId)) {
      throw new Error(`Cannot link an epic to unknown project: ${updates.projectId}.`)
    }

    commitWorkspaceData({
      ...workspaceData,
      epics: epics.map((epic) => (epic.id === epicId ? { ...epic, ...updates } : epic)),
    })
  }

  function setEpicStatus(epicId, status) {
    if (!epics.some((epic) => epic.id === epicId)) {
      throw new Error(`Cannot change status for unknown epic: ${epicId}.`)
    }

    commitWorkspaceData({
      ...workspaceData,
      epics: epics.map((epic) => (epic.id === epicId ? { ...epic, status } : epic)),
    })
  }

  function validateRequirementLinks(requirement) {
    if (!projects.some((project) => project.id === requirement.projectId)) {
      throw new Error(`Cannot link a requirement to unknown project: ${requirement.projectId}.`)
    }

    const linkedEpic = epics.find((epic) => epic.id === requirement.epicId)
    if (!linkedEpic || linkedEpic.projectId !== requirement.projectId) {
      throw new Error('A requirement must be linked to an epic in its selected project.')
    }
  }

  function saveAcceptanceCriteria(requirementId, criteria, currentRequirement = null) {
    const existingIds = new Set(
      currentRequirement?.acceptanceCriteria.map((criterion) => criterion.id) ?? [],
    )
    const reservedIds = [requirementId]

    return criteria.map((criterion) => {
      const description = criterion.description.trim()
      if (!description) {
        throw new Error('Acceptance criteria cannot be empty.')
      }

      const id = existingIds.has(criterion.id)
        ? criterion.id
        : createRecordId('criterion', workspaceData, reservedIds)
      reservedIds.push(id)

      return { id, requirementId, description }
    })
  }

  function addRequirement(requirement) {
    validateRequirementLinks(requirement)
    const id = createRecordId('requirement', workspaceData)
    const createdRequirement = {
      ...requirement,
      id,
      acceptanceCriteria: saveAcceptanceCriteria(
        id,
        requirement.acceptanceCriteria,
      ),
    }
    commitWorkspaceData({
      ...workspaceData,
      requirements: [createdRequirement, ...requirements],
    })
  }

  function updateRequirement(requirementId, updates) {
    const currentRequirement = requirements.find((requirement) => requirement.id === requirementId)
    if (!currentRequirement) {
      throw new Error(`Cannot update unknown requirement: ${requirementId}.`)
    }

    validateRequirementLinks(updates)
    const updatedRequirement = {
      ...currentRequirement,
      ...updates,
      id: requirementId,
      acceptanceCriteria: saveAcceptanceCriteria(
        requirementId,
        updates.acceptanceCriteria,
        currentRequirement,
      ),
    }

    commitWorkspaceData({
      ...workspaceData,
      requirements: requirements.map((requirement) =>
        requirement.id === requirementId ? updatedRequirement : requirement,
      ),
    })
  }

  const value = {
    projects,
    epics,
    requirements,
    addProject,
    updateProject,
    setProjectStatus,
    addEpic,
    updateEpic,
    setEpicStatus,
    addRequirement,
    updateRequirement,
  }

  return (
    <WorkspaceDataContext.Provider value={value}>
      {children}
    </WorkspaceDataContext.Provider>
  )
}

export default WorkspaceDataProvider
