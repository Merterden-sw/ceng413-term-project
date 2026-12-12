import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  ListChecks,
  Plus,
  Pencil,
  Trash2,
} from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import ManagementToolbar from '../components/ManagementToolbar.jsx'
import Modal from '../components/Modal.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'
import {
  REQUIREMENT_PRIORITIES,
  REQUIREMENT_STATUS,
  REQUIREMENT_STATUS_OPTIONS,
} from '../data/requirementStatuses.js'

const EMPTY_FORM = {
  title: '',
  description: '',
  projectId: '',
  epicId: '',
  priority: 'Medium',
  status: REQUIREMENT_STATUS.DRAFT,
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

function Requirements() {
  const {
    projects,
    epics,
    requirements,
    addRequirement,
    updateRequirement,
  } = useWorkspaceData()
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [epicFilter, setEpicFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRequirement, setEditingRequirement] = useState(null)
  const [expandedRequirementId, setExpandedRequirementId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})

  const projectById = useMemo(
    () => new Map(projects.map((project) => [project.id, project])),
    [projects],
  )
  const epicById = useMemo(
    () => new Map(epics.map((epic) => [epic.id, epic])),
    [epics],
  )
  const availableFilterEpics = useMemo(
    () => projectFilter === 'all'
      ? epics
      : epics.filter((epic) => epic.projectId === projectFilter),
    [epics, projectFilter],
  )
  const filteredRequirements = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return requirements.filter((requirement) => {
      const project = projectById.get(requirement.projectId)
      const epic = epicById.get(requirement.epicId)
      const matchesProject = projectFilter === 'all' || requirement.projectId === projectFilter
      const matchesEpic = epicFilter === 'all' || requirement.epicId === epicFilter
      const matchesPriority = priorityFilter === 'all' || requirement.priority === priorityFilter
      const matchesStatus = statusFilter === 'all' || requirement.status === statusFilter
      const matchesSearch = !normalizedSearch
        || [
          requirement.id,
          requirement.key,
          requirement.title,
          requirement.description,
          project?.name,
          project?.key,
          epic?.title,
          ...requirement.acceptanceCriteria.map((criterion) => criterion.description),
        ].some((value) => value?.toLowerCase().includes(normalizedSearch))

      return matchesProject && matchesEpic && matchesPriority && matchesStatus && matchesSearch
    })
  }, [
    epicById,
    epicFilter,
    priorityFilter,
    projectById,
    projectFilter,
    requirements,
    search,
    statusFilter,
  ])

  function epicsForProject(projectId) {
    return epics.filter((epic) => epic.projectId === projectId)
  }

  function openCreateModal() {
    const firstProject = projects.find((project) => project.status === 'active') ?? projects[0]
    const projectEpics = firstProject ? epicsForProject(firstProject.id) : []

    setEditingRequirement(null)
    setForm({
      ...EMPTY_FORM,
      projectId: firstProject?.id ?? '',
      epicId: projectEpics[0]?.id ?? '',
    })
    setErrors({})
    setModalOpen(true)
  }

  function openEditModal(requirement) {
    setEditingRequirement(requirement)
    setForm({
      title: requirement.title,
      description: requirement.description,
      projectId: requirement.projectId,
      epicId: requirement.epicId,
      priority: requirement.priority,
      status: requirement.status,
      acceptanceCriteria: requirement.acceptanceCriteria.map(createCriterionDraft),
    })
    setErrors({})
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingRequirement(null)
  }

  function validateForm() {
    const nextErrors = {}
    const selectedEpic = epicById.get(form.epicId)

    if (!form.title.trim()) nextErrors.title = 'Enter a requirement title.'
    if (!form.description.trim()) nextErrors.description = 'Enter a requirement description.'
    if (!projectById.has(form.projectId)) nextErrors.projectId = 'Select a project.'
    if (!selectedEpic || selectedEpic.projectId !== form.projectId) {
      nextErrors.epicId = 'Select an epic from the chosen project.'
    }
    if (!REQUIREMENT_PRIORITIES.includes(form.priority)) nextErrors.priority = 'Select a valid priority.'
    if (!REQUIREMENT_STATUS_OPTIONS.some((option) => option.value === form.status)) {
      nextErrors.status = 'Select a valid status.'
    }

    for (const criterion of form.acceptanceCriteria) {
      if (!criterion.description.trim()) {
        nextErrors[`criterion-${criterion.draftKey}`] = 'Enter a criterion or remove this row.'
      }
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!validateForm()) return

    const requirement = {
      title: form.title.trim(),
      description: form.description.trim(),
      projectId: form.projectId,
      epicId: form.epicId,
      priority: form.priority,
      status: form.status,
      acceptanceCriteria: form.acceptanceCriteria.map(({ id, description }) => ({
        id,
        description: description.trim(),
      })),
    }

    if (editingRequirement) {
      updateRequirement(editingRequirement.id, requirement)
    } else {
      addRequirement(requirement)
    }

    setProjectFilter('all')
    setEpicFilter('all')
    setPriorityFilter('all')
    setStatusFilter('all')
    setSearch('')
    closeModal()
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

  function changeProjectFilter(projectId) {
    setProjectFilter(projectId)
    if (epicFilter !== 'all' && !epics.some((epic) => epic.id === epicFilter && epic.projectId === projectId)) {
      setEpicFilter('all')
    }
  }

  const filters = [
    {
      id: 'requirement-project',
      label: 'Filter requirements by project',
      value: projectFilter,
      onChange: changeProjectFilter,
      options: [
        { value: 'all', label: 'All projects' },
        ...projects.map((project) => ({ value: project.id, label: project.name })),
      ],
    },
    {
      id: 'requirement-epic',
      label: 'Filter requirements by epic',
      value: epicFilter,
      onChange: setEpicFilter,
      options: [
        { value: 'all', label: 'All epics' },
        ...availableFilterEpics.map((epic) => ({ value: epic.id, label: epic.title })),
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
      id: 'requirement-status',
      label: 'Filter requirements by status',
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { value: 'all', label: 'All statuses' },
        ...REQUIREMENT_STATUS_OPTIONS,
      ],
    },
  ]

  return (
    <div className="management-page">
      <div className="management-page-heading">
        <div>
          <p>Define, prioritize, and validate what your product needs to do.</p>
        </div>
        <div className="management-counts" aria-label="Requirement total">
          <span><strong>{requirements.length}</strong> {requirements.length === 1 ? 'Requirement' : 'Requirements'}</span>
          <span><strong>{requirements.reduce((count, item) => count + item.acceptanceCriteria.length, 0)}</strong> Criteria</span>
        </div>
      </div>

      <ManagementToolbar
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        createLabel="New requirement"
        onCreate={openCreateModal}
      />

      {filteredRequirements.length > 0 ? (
        <section className="entity-list" aria-label="Requirements">
          {filteredRequirements.map((requirement) => {
            const project = projectById.get(requirement.projectId)
            const epic = epicById.get(requirement.epicId)
            const isExpanded = expandedRequirementId === requirement.id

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
                <span className={`requirement-status-badge requirement-status-badge--${requirement.status}`}>
                  {REQUIREMENT_STATUS_OPTIONS.find((option) => option.value === requirement.status)?.label}
                </span>
                <div className="entity-actions">
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Edit ${requirement.title}`}
                    title="Edit requirement"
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
                    onClick={() => setExpandedRequirementId(isExpanded ? null : requirement.id)}
                  >
                    {isExpanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                </div>
                {isExpanded && (
                  <div className="requirement-details" id={`criteria-${requirement.id}`}>
                    <div className="requirement-details-heading">
                      <h3>Acceptance criteria</h3>
                      <span>{requirement.acceptanceCriteria.length}</span>
                    </div>
                    {requirement.acceptanceCriteria.length > 0 ? (
                      <ul className="acceptance-criteria-list">
                        {requirement.acceptanceCriteria.map((criterion) => (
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
                setStatusFilter('all')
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
            ? 'Update the requirement, its project and epic, and its acceptance criteria.'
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
                  onChange={(event) => {
                    const projectId = event.target.value
                    const nextEpic = epicsForProject(projectId)[0]
                    setForm((current) => ({
                      ...current,
                      projectId,
                      epicId: nextEpic?.id ?? '',
                    }))
                  }}
                  aria-invalid={Boolean(errors.projectId)}
                  aria-describedby={errors.projectId ? 'requirement-project-error' : undefined}
                >
                  <option value="">Select a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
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
                  {epicsForProject(form.projectId).map((epic) => (
                    <option key={epic.id} value={epic.id}>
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
              <div className="form-field">
                <label htmlFor="requirement-status">Status <span aria-hidden="true">*</span></label>
                <select
                  id="requirement-status"
                  value={form.status}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                  aria-invalid={Boolean(errors.status)}
                >
                  {REQUIREMENT_STATUS_OPTIONS.map((status) => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                </select>
                {errors.status && <span className="form-error">{errors.status}</span>}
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
            <div className="modal-actions">
              <button className="button button--secondary" type="button" onClick={closeModal}>Cancel</button>
              <button className="button button--primary" type="submit">
                {editingRequirement ? 'Save changes' : 'Create requirement'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default Requirements
