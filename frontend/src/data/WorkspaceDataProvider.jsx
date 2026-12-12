import { useCallback, useEffect, useState } from 'react'
import { WorkspaceDataContext } from './WorkspaceDataContext.js'
import {
  archiveEpic,
  createEpic as createEpicRequest,
  listEpics,
  unarchiveEpic,
  updateEpic as updateEpicRequest,
} from '../services/epicService.js'
import {
  archiveProject,
  createProject as createProjectRequest,
  listProjects,
  unarchiveProject,
  updateProject as updateProjectRequest,
} from '../services/projectService.js'
import {
  archiveRequirement,
  createRequirement as createRequirementRequest,
  getRequirement,
  listRequirements,
  unarchiveRequirement,
  updateRequirement as updateRequirementRequest,
} from '../services/requirementService.js'
import {
  createAcceptanceCriterion,
  deleteAcceptanceCriterion,
  updateAcceptanceCriterion,
} from '../services/acceptanceCriteriaService.js'

async function fetchWorkspaceData() {
  const projects = await listProjects({ archived: 'all' })
  const projectRecords = await Promise.all(projects.map(async (project) => {
    const [epics, requirements] = await Promise.all([
      listEpics(project.id, { archived: 'all' }),
      listRequirements(project.id, { archived: 'all' }),
    ])

    return { epics, requirements }
  }))

  return {
    projects,
    epics: projectRecords.flatMap((record) => record.epics),
    requirements: projectRecords.flatMap((record) => record.requirements),
  }
}

function updateRequirementInList(setRequirements, requirementId, transform) {
  setRequirements((current) => current.map((requirement) =>
    requirement.id === requirementId ? transform(requirement) : requirement,
  ))
}

function WorkspaceDataProvider({ children }) {
  const [projects, setProjects] = useState([])
  const [epics, setEpics] = useState([])
  const [requirements, setRequirements] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const refreshWorkspaceData = useCallback(async () => {
    setLoading(true)
    setLoadError(null)

    try {
      const workspaceData = await fetchWorkspaceData()
      setProjects(workspaceData.projects)
      setEpics(workspaceData.epics)
      setRequirements(workspaceData.requirements)
      return true
    } catch (error) {
      setLoadError(error)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadInitialWorkspaceData() {
      try {
        const workspaceData = await fetchWorkspaceData()
        if (cancelled) return
        setProjects(workspaceData.projects)
        setEpics(workspaceData.epics)
        setRequirements(workspaceData.requirements)
      } catch (error) {
        if (!cancelled) setLoadError(error)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadInitialWorkspaceData()
    return () => {
      cancelled = true
    }
  }, [])

  async function addProject(project) {
    const createdProject = await createProjectRequest(project)
    setProjects((current) => [createdProject, ...current])
    return createdProject
  }

  async function updateProject(projectId, updates) {
    const updatedProject = await updateProjectRequest(projectId, updates)
    setProjects((current) => current.map((project) =>
      project.id === projectId ? updatedProject : project,
    ))
    return updatedProject
  }

  async function setProjectStatus(projectId, status) {
    if (status === 'archived') {
      await archiveProject(projectId)
    } else {
      await unarchiveProject(projectId)
    }

    const refreshed = await refreshWorkspaceData()
    if (!refreshed) throw new Error('The project changed, but the workspace could not be refreshed.')
  }

  async function addEpic(epic) {
    const createdEpic = await createEpicRequest(epic.projectId, epic)
    setEpics((current) => [createdEpic, ...current])
    return createdEpic
  }

  async function updateEpic(epicId, updates) {
    const updatedEpic = await updateEpicRequest(epicId, updates)
    setEpics((current) => current.map((epic) =>
      epic.id === epicId ? updatedEpic : epic,
    ))
    return updatedEpic
  }

  async function setEpicStatus(epicId, status) {
    if (status === 'archived') {
      await archiveEpic(epicId)
    } else {
      await unarchiveEpic(epicId)
    }

    const refreshed = await refreshWorkspaceData()
    if (!refreshed) throw new Error('The epic changed, but the workspace could not be refreshed.')
  }

  async function loadRequirementDetails(requirementId) {
    const requirement = await getRequirement(requirementId)
    updateRequirementInList(setRequirements, requirementId, (current) => ({
      ...current,
      ...requirement,
    }))
    return requirement
  }

  async function addRequirement(requirement) {
    const createdRequirement = await createRequirementRequest(requirement.epicId, requirement)
    const requirementWithCriteria = { ...createdRequirement, acceptanceCriteria: [] }
    setRequirements((current) => [requirementWithCriteria, ...current])

    try {
      for (let index = 0; index < requirement.acceptanceCriteria.length; index += 1) {
        const criterion = requirement.acceptanceCriteria[index]
        const createdCriterion = await createAcceptanceCriterion(createdRequirement.id, {
          description: criterion.description,
          position: index,
        })

        updateRequirementInList(setRequirements, createdRequirement.id, (current) => {
          const acceptanceCriteria = [...(current.acceptanceCriteria ?? []), createdCriterion]
          return {
            ...current,
            acceptanceCriteria,
            acceptanceCriteriaCount: acceptanceCriteria.length,
          }
        })
      }
    } catch (error) {
      const partialError = new Error(
        `Requirement ${createdRequirement.key ?? createdRequirement.id} was created, but an acceptance criterion could not be saved: ${error.message}`,
      )
      partialError.resourceCreated = createdRequirement
      throw partialError
    }

    return createdRequirement
  }

  async function updateRequirement(requirementId, updates) {
    const currentRequirement = requirements.find((requirement) => requirement.id === requirementId)
    const currentCriteria = currentRequirement?.acceptanceCriteria ?? []
    const updatedRequirement = await updateRequirementRequest(requirementId, updates)

    updateRequirementInList(setRequirements, requirementId, (current) => ({
      ...current,
      ...updatedRequirement,
    }))

    if (!Array.isArray(updates.acceptanceCriteria)) return updatedRequirement

    const nextCriteria = updates.acceptanceCriteria
    const nextIds = new Set(nextCriteria.filter((criterion) => criterion.id !== undefined).map((criterion) => criterion.id))

    try {
      for (const criterion of currentCriteria) {
        if (!nextIds.has(criterion.id)) {
          await deleteAcceptanceCriterion(criterion.id)
          updateRequirementInList(setRequirements, requirementId, (current) => ({
            ...current,
            acceptanceCriteria: (current.acceptanceCriteria ?? [])
              .filter((item) => item.id !== criterion.id),
          }))
        }
      }

      for (let index = 0; index < nextCriteria.length; index += 1) {
        const criterion = nextCriteria[index]
        const existingCriterion = currentCriteria.find((item) => item.id === criterion.id)

        if (existingCriterion) {
          if (existingCriterion.description !== criterion.description || existingCriterion.position !== index) {
            const savedCriterion = await updateAcceptanceCriterion(criterion.id, {
              description: criterion.description,
              position: index,
            })
            updateRequirementInList(setRequirements, requirementId, (current) => ({
              ...current,
              acceptanceCriteria: (current.acceptanceCriteria ?? []).map((item) =>
                item.id === savedCriterion.id ? savedCriterion : item,
              ),
            }))
          }
        } else {
          const createdCriterion = await createAcceptanceCriterion(requirementId, {
            description: criterion.description,
            position: index,
          })
          updateRequirementInList(setRequirements, requirementId, (current) => {
            const acceptanceCriteria = [...(current.acceptanceCriteria ?? []), createdCriterion]
            return {
              ...current,
              acceptanceCriteria,
              acceptanceCriteriaCount: acceptanceCriteria.length,
            }
          })
        }
      }
    } catch (error) {
      try {
        await loadRequirementDetails(requirementId)
      } catch (refreshError) {
        throw new Error(
          `${error.message} The requirement could not be reloaded after the partial update: ${refreshError.message}`,
        )
      }
      throw error
    }

    return loadRequirementDetails(requirementId)
  }

  async function setRequirementStatus(requirementId, status) {
    if (status === 'archived') {
      await archiveRequirement(requirementId)
    } else {
      await unarchiveRequirement(requirementId)
    }

    return loadRequirementDetails(requirementId)
  }

  const value = {
    projects,
    epics,
    requirements,
    loading,
    loadError,
    refreshWorkspaceData,
    addProject,
    updateProject,
    setProjectStatus,
    addEpic,
    updateEpic,
    setEpicStatus,
    addRequirement,
    updateRequirement,
    setRequirementStatus,
    loadRequirementDetails,
  }

  return (
    <WorkspaceDataContext.Provider value={value}>
      {children}
    </WorkspaceDataContext.Provider>
  )
}

export default WorkspaceDataProvider
