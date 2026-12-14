import { useEffect, useMemo, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import ConfirmationDialog from '../components/ConfirmationDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ManagementToolbar from '../components/ManagementToolbar.jsx'
import Modal from '../components/Modal.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'
import { REQUIREMENT_PRIORITIES } from '../data/requirementStatuses.js'

const REQUIREMENT_STATUS_LABELS = {
  waiting_for_tests: 'Waiting for tests',
  failed: 'Failed',
  verified: 'Verified',
}

const EMPTY_FORM = {
  title: '',
  description: '',
  projectId: '',
  epicId: '',
  priority: 'Medium',
  acceptanceCriteria: [],
}

function createCriterionDraft(criterion = {}) {
  const draftKey = criterion.id
    ?? `draft-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`

  return {
    id: criterion.id,
    draftKey,
    description: criterion.description ?? '',
  }
}

function formFromRequirement(requirement) {
  return {
    title: requirement.title,
    description: requirement.description,
    projectId: String(requirement.projectId),
    epicId: String(requirement.epicId),
    priority: requirement.priority,
    acceptanceCriteria: (requirement.acceptanceCriteria ?? []).map(createCriterionDraft),
  }
}

function Requirements() {
  const {
    projects,
    epics,
    requirements,
    loading,
    loadError,
    refreshWorkspaceData,
    addRequirement,
    updateRequirement,
    setRequirementStatus,
    loadRequirementDetails,
  } = useWorkspaceData()
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [epicFilter, setEpicFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [archiveFilter, setArchiveFilter] = useState('active')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRequirement, setEditingRequirement] = useState(null)
  const [requirementToArchive, setRequirementToArchive] = useState(null)
  const [expandedRequirementId, setExpandedRequirementId] = useState(null)
  const [loadingDetailsId, setLoadingDetailsId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [actionError, setActionError] = useState(null)
  const [confirmError, setConfirmError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    refreshWorkspaceData()
  }, [refreshWorkspaceData])

  const projectById = useMemo(
    () => new Map(projects.map((project) => [String(project.id), project])),
    [projects],
  )
  const epicById = useMemo(
    () => new Map(epics.map((epic) => [String(epic.id), epic])),
    [epics],
  )
  const availableFilterEpics = useMemo(
    () => projectFilter === 'all'
      ? epics
      : epics.filter((epic) => String(epic.projectId) === projectFilter),
    [epics, projectFilter],
  )
  const filteredRequirements = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return requirements.filter((requirement) => {
      const project = projectById.get(String(requirement.projectId))
      const epic = epicById.get(String(requirement.epicId))
      const matchesProject = projectFilter === 'all' || String(requirement.projectId) === projectFilter
      const matchesEpic = epicFilter === 'all' || String(requirement.epicId) === epicFilter
      const matchesPriority = priorityFilter === 'all' || requirement.priority === priorityFilter
      const matchesArchive = archiveFilter === 'all'
        || (archiveFilter === 'archived' ? requirement.isArchived : !requirement.isArchived)
      const matchesSearch = !normalizedSearch
        || [
          requirement.id,
          requirement.key,
          requirement.title,
          requirement.description,
          project?.name,
          project?.id,
          epic?.title,
          ...(requirement.acceptanceCriteria ?? []).map((criterion) => criterion.description),
        ].some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))

      return matchesProject && matchesEpic && matchesPriority && matchesArchive && matchesSearch
    })
  }, [
    archiveFilter,
    epicById,
    epicFilter,
    priorityFilter,
    projectById,
    projectFilter,
    requirements,
    search,
  ])

  const activeCount = requirements.filter((requirement) => !requirement.isArchived).length
  const archivedCount = requirements.length - activeCount
  const criteriaCount = requirements.reduce(
    (count, requirement) => count + (requirement.acceptanceCriteriaCount ?? requirement.acceptanceCriteria?.length ?? 0),
    0,
  )
  const activeProjects = projects.filter((project) => project.status === 'active')

  function epicsForProject(projectId, includeArchived = false) {
    return epics.filter((epic) =>
      String(epic.projectId) === String(projectId)
      && (includeArchived || epic.status === 'active'),
    )
  }

  function openCreateModal() {
    const firstProject = activeProjects[0]
    const projectEpics = firstProject ? epicsForProject(firstProject.id) : []

    setEditingRequirement(null)
    setForm({
      ...EMPTY_FORM,
      projectId: String(firstProject?.id ?? ''),
      epicId: String(projectEpics[0]?.id ?? ''),
    })
    setErrors({})
    setActionError(null)
    setModalOpen(true)
  }

  async function openEditModal(requirement) {
    setActionError(null)
    setLoadingDetailsId(requirement.id)
    try {
      const details = await loadRequirementDetails(requirement.id)
      setEditingRequirement(details)
      setForm(formFromRequirement(details))
      setErrors({})
      setModalOpen(true)
    } catch (error) {
      setActionError(error)
    } finally {
      setLoadingDetailsId(null)
    }
  }

  function closeModal() {
    setModalOpen(false)
    setEditingRequirement(null)
    setActionError(null)
  }

  function validateForm() {
    const nextErrors = {}
    const selectedProject = projectById.get(form.projectId)
    const selectedEpic = epicById.get(form.epicId)

    if (!form.title.trim()) nextErrors.title = 'Enter a requirement title.'
    if (!form.description.trim()) nextErrors.description = 'Enter a requirement description.'
    if (!selectedProject) nextErrors.projectId = 'Select a project.'
    if (!editingRequirement && selectedProject?.status !== 'active') {
      nextErrors.projectId = 'Select an active project.'
    }
    if (!selectedEpic || String(selectedEpic.projectId) !== form.projectId) {
      nextErrors.epicId = 'Select an epic from the chosen project.'
    }
    if (!REQUIREMENT_PRIORITIES.includes(form.priority)) nextErrors.priority = 'Select a valid priority.'

    for (const criterion of form.acceptanceCriteria) {
      if (!criterion.description.trim()) {
        nextErrors[`criterion-${criterion.draftKey}`] = 'Enter a criterion or remove this row.'
      }
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validateForm()) return

    const selectedEpic = epicById.get(form.epicId)
    const requirement = {
      title: form.title.trim(),
      description: form.description.trim(),
      projectId: projectById.get(form.projectId).id,
      epicId: selectedEpic.id,
      priority: form.priority,
      acceptanceCriteria: form.acceptanceCriteria.map(({ id, description }) => ({
        id,
        description: description.trim(),
      })),
    }

    setSaving(true)
    setActionError(null)
    try {
      if (editingRequirement) {
        await updateRequirement(editingRequirement.id, requirement)
      } else {
        await addRequirement(requirement)
      }

      setProjectFilter('all')
      setEpicFilter('all')
      setPriorityFilter('all')
      setArchiveFilter('active')
      setSearch('')
      closeModal()
    } catch (error) {
      if (!editingRequirement && error.resourceCreated) {
        setActionError(error)
        setArchiveFilter('all')
        setModalOpen(false)
        setEditingRequirement(null)
      } else if (editingRequirement) {
        try {
          const latestRequirement = await loadRequirementDetails(editingRequirement.id)
          setEditingRequirement(latestRequirement)
          setForm(formFromRequirement(latestRequirement))
          setActionError(error)
        } catch (refreshError) {
          setActionError(new Error(`${error.message} The requirement could not be reloaded: ${refreshError.message}`))
        }
      } else {
        setActionError(error)
      }
    } finally {
      setSaving(false)
    }
  }

  function addCriterion() {
    const hasBlankCriterion = form.acceptanceCriteria.some((criterion) => !criterion.description.trim())
    if (hasBlankCriterion) {
      setErrors((current) => ({ ...current, criteria: 'Complete or remove the empty criterion first.' }))
      return
    }

    setErrors((current) => ({ ...current, criteria: undefined }))
    setForm((current) => ({
      ...current,
      acceptanceCriteria: [...current.acceptanceCriteria, createCriterionDraft()],
    }))
  }

  function updateCriterion(draftKey, description) {
    setForm((current) => ({
      ...current,
      acceptanceCriteria: current.acceptanceCriteria.map((criterion) =>
        criterion.draftKey === draftKey ? { ...criterion, description } : criterion,
      ),
    }))
  }

  function removeCriterion(draftKey) {
    setForm((current) => ({
      ...current,
      acceptanceCriteria: current.acceptanceCriteria.filter(
        (criterion) => criterion.draftKey !== draftKey,
      ),
    }))
    setErrors((current) => {
      const nextErrors = { ...current, criteria: undefined }
      delete nextErrors[`criterion-${draftKey}`]
      return nextErrors
    })
  }

  async function toggleDetails(requirement) {
    if (expandedRequirementId === requirement.id) {
      setExpandedRequirementId(null)
      return
    }

    setExpandedRequirementId(requirement.id)
    if (Array.isArray(requirement.acceptanceCriteria)) return

    setLoadingDetailsId(requirement.id)
    setActionError(null)
    try {
      await loadRequirementDetails(requirement.id)
    } catch (error) {
      setActionError(error)
    } finally {
      setLoadingDetailsId(null)
    }
  }

  async function archiveRequirement() {
    if (!requirementToArchive) return
    setSaving(true)
    setConfirmError(null)
    try {
      await setRequirementStatus(requirementToArchive.id, 'archived')
      setRequirementToArchive(null)
    } catch (error) {
      setConfirmError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function restoreRequirement(requirement) {
    setActionError(null)
    try {
      await setRequirementStatus(requirement.id, 'active')
    } catch (error) {
      setActionError(error)
    }
  }

  const filters = [
    {
      id: 'requirement-project',
      label: 'Filter requirements by project',
      value: projectFilter,
      onChange: (value) => {
        setProjectFilter(value)
        setEpicFilter('all')
      },
      options: [
        { value: 'all', label: 'All projects' },
        ...projects.map((project) => ({ value: String(project.id), label: project.name })),
      ],
    },
    {
      id: 'requirement-epic',
      label: 'Filter requirements by epic',
      value: epicFilter,
      onChange: setEpicFilter,
      options: [
        { value: 'all', label: 'All epics' },
        ...availableFilterEpics.map((epic) => ({ value: String(epic.id), label: epic.title })),
      ],
    },
    {
      id: 'requirement-priority',
      label: 'Filter requirements by priority',
      value: priorityFilter,
      onChange: setPriorityFilter,
      options: [
        { value: 'all', label: 'All priorities' },
        ...REQUIREMENT_PRIORITIES.map((priority) => ({ value: priority, label: priority })),
      ],
    },
    {
      id: 'requirement-archive',
      label: 'Filter requirements by archive status',
      value: archiveFilter,
      onChange: setArchiveFilter,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'archived', label: 'Archived' },
        { value: 'all', label: 'All requirements' },
      ],
    },
  ]

  if (loading) return <ApiLoadingState message="Loading requirements..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />

  return (
    <div className="management-page">
      <div className="management-page-heading">
        <div>
          <p>Define, prioritize, and validate what your product needs to do.</p>
        </div>
        <div className="management-counts" aria-label="Requirement totals">
          <span><strong>{activeCount}</strong> Active</span>
          <span><strong>{archivedCount}</strong> Archived</span>
          <span><strong>{criteriaCount}</strong> Criteria</span>
        </div>
      </div>

      <ManagementToolbar
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        createLabel="New requirement"
        onCreate={openCreateModal}
      />
      {actionError && <ApiErrorNotice error={actionError} />}

      {filteredRequirements.length > 0 ? (
        <section className="entity-list" aria-label="Requirements">
          {filteredRequirements.map((requirement) => {
            const project = projectById.get(String(requirement.projectId))
            const epic = epicById.get(String(requirement.epicId))
            const isExpanded = expandedRequirementId === requirement.id
            const acceptanceCriteria = requirement.acceptanceCriteria ?? []
            const acceptanceCriteriaCount = requirement.acceptanceCriteriaCount ?? acceptanceCriteria.length

            return (
              <article className="entity-card requirement-entity-card" key={requirement.id}>
                <div className="entity-primary">
                  <div className="entity-icon entity-icon--requirement" aria-hidden="true">
                    <ListChecks size={20} />
                  </div>
                  <div className="entity-copy">
                    <span className="requirement-id">{requirement.key ?? requirement.id}</span>
                    <h2>{requirement.title}</h2>
                    <p>{requirement.description}</p>
                  </div>
                </div>
                <div className="requirement-links">
                  <span>{project?.name ?? 'Unknown project'}</span>
                  <span className="requirement-epic">{epic?.title ?? 'Unknown epic'}</span>
                </div>
                <span className={`priority-badge priority-badge--${requirement.priority.toLowerCase()}`}>
                  <span className="priority-dot" />
                  {requirement.priority}
                </span>
                <span className={`requirement-status-badge${requirement.status ? ` requirement-status-badge--${requirement.status}` : ' requirement-status-badge--unavailable'}`}>
                  {REQUIREMENT_STATUS_LABELS[requirement.status] ?? 'Waiting for tests'}
                </span>
                <div className="entity-actions">
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Edit ${requirement.title}`}
                    title="Edit requirement"
                    disabled={loadingDetailsId === requirement.id}
                    onClick={() => openEditModal(requirement)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`${isExpanded ? 'Hide' : 'View'} acceptance criteria for ${requirement.title}`}
                    aria-expanded={isExpanded}
                    aria-controls={`criteria-${requirement.id}`}
                    title="View acceptance criteria"
                    onClick={() => toggleDetails(requirement)}
                  >
                    {isExpanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                  {requirement.isArchived ? (
                    <button
                      className="icon-button entity-action--restore"
                      type="button"
                      aria-label={`Restore ${requirement.title}`}
                      title="Restore requirement"
                      onClick={() => restoreRequirement(requirement)}
                    >
                      <ArchiveRestore size={16} />
                    </button>
                  ) : (
                    <button
                      className="icon-button entity-action--archive"
                      type="button"
                      aria-label={`Archive ${requirement.title}`}
                      title="Archive requirement"
                      onClick={() => {
                        setRequirementToArchive(requirement)
                        setConfirmError(null)
                      }}
                    >
                      <Archive size={16} />
                    </button>
                  )}
                </div>
                {isExpanded && (
                  <div className="requirement-details" id={`criteria-${requirement.id}`}>
                    <div className="requirement-details-heading">
                      <h3>Acceptance criteria</h3>
                      <span>{acceptanceCriteriaCount}</span>
                    </div>
                    {loadingDetailsId === requirement.id ? (
                      <p className="criteria-loading">Loading acceptance criteria...</p>
                    ) : acceptanceCriteria.length > 0 ? (
                      <ul className="acceptance-criteria-list">
                        {acceptanceCriteria.map((criterion) => (
                          <li key={criterion.id}>
                            <span className="criterion-record-id">{criterion.id}</span>
                            <span>{criterion.description}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="no-criteria">No acceptance criteria added.</p>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </section>
      ) : (
        <EmptyState
          title={requirements.length === 0 ? 'No requirements yet' : 'No requirements found'}
          description={requirements.length === 0
            ? 'Create a requirement and link it to a project and epic.'
            : 'Try a different search or filter combination.'}
          action={requirements.length === 0 ? (
            <button className="button button--primary" type="button" onClick={openCreateModal}>
              <Plus size={16} />
              Create a requirement
            </button>
          ) : (
            <button
              className="button button--secondary"
              type="button"
              onClick={() => {
                setSearch('')
                setProjectFilter('all')
                setEpicFilter('all')
                setPriorityFilter('all')
                setArchiveFilter('all')
              }}
            >
              Clear filters
            </button>
          )}
        />
      )}

      {modalOpen && (
        <Modal
          title={editingRequirement ? 'Edit requirement' : 'Create a requirement'}
          description={editingRequirement
            ? 'Update the requirement and its acceptance criteria. Status is calculated by test execution.'
            : 'Capture a functional requirement and define how it will be accepted.'}
          onClose={closeModal}
        >
          <form className="entity-form requirement-form" noValidate onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="requirement-title">Title <span aria-hidden="true">*</span></label>
              <input
                autoFocus
                id="requirement-title"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="e.g. Customers can update their profile"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'requirement-title-error' : undefined}
              />
              {errors.title && <span className="form-error" id="requirement-title-error">{errors.title}</span>}
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="requirement-id">Requirement ID</label>
                <input
                  id="requirement-id"
                  value={editingRequirement?.key ?? editingRequirement?.id ?? 'Generated on save'}
                  readOnly
                  className="readonly-field"
                />
              </div>
              <div className="form-field">
                <label htmlFor="requirement-project">Project <span aria-hidden="true">*</span></label>
                <select
                  id="requirement-project"
                  value={form.projectId}
                  disabled={Boolean(editingRequirement)}
                  onChange={(event) => {
                    const projectId = event.target.value
                    const nextEpic = epicsForProject(projectId)[0]
                    setForm((current) => ({
                      ...current,
                      projectId,
                      epicId: String(nextEpic?.id ?? ''),
                    }))
                  }}
                  aria-invalid={Boolean(errors.projectId)}
                  aria-describedby={errors.projectId ? 'requirement-project-error' : undefined}
                >
                  <option value="">Select a project</option>
                  {(editingRequirement ? projects : activeProjects).map((project) => (
                    <option key={project.id} value={String(project.id)}>
                      {project.name}{project.status === 'archived' ? ' (Archived)' : ''}
                    </option>
                  ))}
                </select>
                {errors.projectId && <span className="form-error" id="requirement-project-error">{errors.projectId}</span>}
              </div>
              <div className="form-field">
                <label htmlFor="requirement-epic">Epic <span aria-hidden="true">*</span></label>
                <select
                  id="requirement-epic"
                  value={form.epicId}
                  disabled={!form.projectId}
                  onChange={(event) => setForm((current) => ({ ...current, epicId: event.target.value }))}
                  aria-invalid={Boolean(errors.epicId)}
                  aria-describedby={errors.epicId ? 'requirement-epic-error' : undefined}
                >
                  <option value="">Select an epic</option>
                  {epicsForProject(form.projectId, Boolean(editingRequirement)).map((epic) => (
                    <option key={epic.id} value={String(epic.id)}>
                      {epic.title}{epic.status === 'archived' ? ' (Archived)' : ''}
                    </option>
                  ))}
                </select>
                {errors.epicId && <span className="form-error" id="requirement-epic-error">{errors.epicId}</span>}
              </div>
              <div className="form-field">
                <label htmlFor="requirement-priority">Priority <span aria-hidden="true">*</span></label>
                <select
                  id="requirement-priority"
                  value={form.priority}
                  onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
                  aria-invalid={Boolean(errors.priority)}
                >
                  {REQUIREMENT_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
                {errors.priority && <span className="form-error">{errors.priority}</span>}
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="requirement-description">Description <span aria-hidden="true">*</span></label>
              <textarea
                id="requirement-description"
                rows="3"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="Describe the expected behavior and user value."
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'requirement-description-error' : undefined}
              />
              {errors.description && <span className="form-error" id="requirement-description-error">{errors.description}</span>}
            </div>
            <section className="criteria-editor" aria-labelledby="criteria-editor-title">
              <div className="criteria-editor-heading">
                <div>
                  <h3 id="criteria-editor-title">Acceptance criteria</h3>
                  <p>Add clear, verifiable outcomes for this requirement.</p>
                </div>
                <button className="button button--secondary criteria-add-button" type="button" onClick={addCriterion}>
                  <Plus size={15} />
                  Add criterion
                </button>
              </div>
              {form.acceptanceCriteria.length > 0 ? (
                <div className="criteria-editor-list">
                  {form.acceptanceCriteria.map((criterion, index) => {
                    const error = errors[`criterion-${criterion.draftKey}`]

                    return (
                      <div className="criterion-editor-row" key={criterion.draftKey}>
                        <span className="criterion-index">{index + 1}</span>
                        <div className="form-field">
                          <label className="visually-hidden" htmlFor={`criterion-${criterion.draftKey}`}>
                            Acceptance criterion {index + 1}
                          </label>
                          <input
                            id={`criterion-${criterion.draftKey}`}
                            value={criterion.description}
                            onChange={(event) => updateCriterion(criterion.draftKey, event.target.value)}
                            placeholder="Describe an observable outcome"
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? `criterion-error-${criterion.draftKey}` : undefined}
                          />
                          {error && <span className="form-error" id={`criterion-error-${criterion.draftKey}`}>{error}</span>}
                        </div>
                        <button
                          className="icon-button criterion-remove-button"
                          type="button"
                          aria-label={`Remove acceptance criterion ${index + 1}`}
                          onClick={() => removeCriterion(criterion.draftKey)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="criteria-empty-hint">No criteria yet. Add one or more acceptance criteria.</p>
              )}
              {errors.criteria && <span className="form-error">{errors.criteria}</span>}
            </section>
            {actionError && <ApiErrorNotice error={actionError} />}
            <div className="modal-actions">
              <button className="button button--secondary" type="button" onClick={closeModal}>Cancel</button>
              <button className="button button--primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingRequirement ? 'Save changes' : 'Create requirement'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {requirementToArchive && (
        <ConfirmationDialog
          title="Archive requirement?"
          message={`“${requirementToArchive.title}” will move to Archived requirements. You can restore it later.`}
          confirmLabel="Archive requirement"
          onConfirm={archiveRequirement}
          onCancel={() => setRequirementToArchive(null)}
          errorMessage={confirmError}
          isConfirming={saving}
        />
      )}
    </div>
  )
}

export default Requirements
