import { useMemo, useState } from 'react'
import { Archive, ArchiveRestore, ArrowRight, Layers3, Pencil, RotateCcw } from 'lucide-react'
import { Link } from 'react-router-dom'
import ConfirmationDialog from '../components/ConfirmationDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ManagementToolbar from '../components/ManagementToolbar.jsx'
import Modal from '../components/Modal.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical']
const EMPTY_FORM = { title: '', projectId: '', description: '', priority: 'Medium' }

function Epics() {
  const {
    projects,
    epics,
    loading,
    loadError,
    refreshWorkspaceData,
    addEpic,
    updateEpic,
    setEpicStatus,
  } = useWorkspaceData()
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('active')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEpic, setEditingEpic] = useState(null)
  const [epicToArchive, setEpicToArchive] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [actionError, setActionError] = useState(null)
  const [confirmError, setConfirmError] = useState(null)
  const [saving, setSaving] = useState(false)

  const projectById = useMemo(
    () => new Map(projects.map((project) => [String(project.id), project])),
    [projects],
  )
  const filteredEpics = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return epics.filter((epic) => {
      const project = projectById.get(String(epic.projectId))
      const matchesProject = projectFilter === 'all' || String(epic.projectId) === projectFilter
      const matchesPriority = priorityFilter === 'all' || epic.priority === priorityFilter
      const matchesStatus = statusFilter === 'all' || epic.status === statusFilter
      const matchesSearch = !normalizedSearch
        || [epic.title, epic.description, project?.name, project?.id]
          .some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))

      return matchesProject && matchesPriority && matchesStatus && matchesSearch
    })
  }, [epics, priorityFilter, projectById, projectFilter, search, statusFilter])

  const activeCount = epics.filter((epic) => epic.status === 'active').length
  const archivedCount = epics.length - activeCount
  const activeProjects = projects.filter((project) => project.status === 'active')

  function openCreateModal() {
    setEditingEpic(null)
    setForm({
      ...EMPTY_FORM,
      projectId: String(activeProjects[0]?.id ?? ''),
    })
    setErrors({})
    setActionError(null)
    setModalOpen(true)
  }

  function openEditModal(epic) {
    setEditingEpic(epic)
    setForm({
      title: epic.title,
      projectId: String(epic.projectId),
      description: epic.description,
      priority: epic.priority,
    })
    setErrors({})
    setActionError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingEpic(null)
    setActionError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const selectedProject = projectById.get(form.projectId)
    const nextErrors = {}

    if (!form.title.trim()) nextErrors.title = 'Enter an epic name.'
    if (!selectedProject) nextErrors.projectId = 'Select a project for this epic.'
    if (!editingEpic && selectedProject?.status !== 'active') {
      nextErrors.projectId = 'Select an active project.'
    }
    if (!PRIORITIES.includes(form.priority)) nextErrors.priority = 'Select a valid priority.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const epic = {
      title: form.title.trim(),
      projectId: selectedProject.id,
      description: form.description.trim(),
      priority: form.priority,
    }

    setSaving(true)
    setActionError(null)
    try {
      if (editingEpic) {
        await updateEpic(editingEpic.id, epic)
      } else {
        await addEpic(epic)
      }

      setProjectFilter('all')
      setPriorityFilter('all')
      setStatusFilter(editingEpic?.status ?? 'active')
      setSearch('')
      closeModal()
    } catch (error) {
      setActionError(error)
    } finally {
      setSaving(false)
    }
  }

  async function archiveEpic() {
    if (!epicToArchive) return
    setSaving(true)
    setConfirmError(null)
    try {
      await setEpicStatus(epicToArchive.id, 'archived')
      setEpicToArchive(null)
    } catch (error) {
      setConfirmError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function restoreEpic(epic) {
    setActionError(null)
    try {
      await setEpicStatus(epic.id, 'active')
    } catch (error) {
      setActionError(error)
    }
  }

  const toolbarFilters = [
    {
      id: 'epic-project',
      label: 'Filter epics by project',
      value: projectFilter,
      onChange: setProjectFilter,
      options: [
        { value: 'all', label: 'All projects' },
        ...projects.map((project) => ({
          value: String(project.id),
          label: `${project.name}${project.status === 'archived' ? ' (Archived)' : ''}`,
        })),
      ],
    },
    {
      id: 'epic-status',
      label: 'Filter epics by status',
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'archived', label: 'Archived' },
        { value: 'all', label: 'All statuses' },
      ],
    },
    {
      id: 'epic-priority',
      label: 'Filter epics by priority',
      value: priorityFilter,
      onChange: setPriorityFilter,
      options: [
        { value: 'all', label: 'All priorities' },
        ...PRIORITIES.map((priority) => ({ value: priority, label: priority })),
      ],
    },
  ]

  if (loading) return <ApiLoadingState message="Loading epics..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />

  return (
    <div className="management-page">
      <div className="management-page-heading">
        <div>
          <p>Group related requirements into focused, deliverable outcomes.</p>
        </div>
        <div className="management-counts" aria-label="Epic total">
          <span><strong>{activeCount}</strong> Active</span>
          <span><strong>{archivedCount}</strong> Archived</span>
          <span><strong>{projects.length}</strong> Projects</span>
        </div>
      </div>

      <ManagementToolbar
        search={search}
        onSearchChange={setSearch}
        filters={toolbarFilters}
        createLabel="New epic"
        onCreate={openCreateModal}
      />
      {actionError && <ApiErrorNotice error={actionError} />}

      {filteredEpics.length > 0 ? (
        <section className="entity-list" aria-label="Epics">
          {filteredEpics.map((epic) => {
            const project = projectById.get(String(epic.projectId))

            return (
              <article className="entity-card epic-entity-card" key={epic.id}>
                <div className="entity-primary">
                  <div className="entity-icon entity-icon--epic" aria-hidden="true">
                    <Layers3 size={20} />
                  </div>
                  <div className="entity-copy">
                    <div className="entity-title-row">
                      <h2>{epic.title}</h2>
                      <span className={`entity-status entity-status--${epic.status}`}>
                        <span className="entity-status-dot" />
                        {epic.status === 'active' ? 'Active' : 'Archived'}
                      </span>
                    </div>
                    <p>{epic.description || 'No description provided.'}</p>
                  </div>
                </div>
                <div className="epic-project-cell">
                  <span className="epic-project-key">ID {project?.id ?? '—'}</span>
                  <span>{project?.name ?? 'Unknown project'}</span>
                  {project?.status === 'archived' && (
                    <span className="archived-project-label">Archived</span>
                  )}
                </div>
                <span className={`priority-badge priority-badge--${epic.priority.toLowerCase()}`}>
                  <span className="priority-dot" />
                  {epic.priority}
                </span>
                <div className="entity-actions">
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Edit ${epic.title}`}
                    title="Edit epic"
                    onClick={() => openEditModal(epic)}
                  >
                    <Pencil size={16} />
                  </button>
                  {epic.status === 'active' ? (
                    <button
                      className="icon-button entity-action--archive"
                      type="button"
                      aria-label={`Archive ${epic.title}`}
                      title="Archive epic"
                      onClick={() => {
                        setEpicToArchive(epic)
                        setConfirmError(null)
                      }}
                    >
                      <Archive size={16} />
                    </button>
                  ) : (
                    <button
                      className="icon-button entity-action--restore"
                      type="button"
                      aria-label={`Restore ${epic.title}`}
                      title="Restore epic"
                      onClick={() => restoreEpic(epic)}
                    >
                      <ArchiveRestore size={16} />
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </section>
      ) : projects.length === 0 ? (
        <EmptyState
          title="Create a project first"
          description="Every epic belongs to a project. Add a project before creating your first epic."
          action={
            <Link className="button button--primary" to="/projects">
              Create a project
              <ArrowRight size={16} />
            </Link>
          }
        />
      ) : (
        <EmptyState
          title={epics.length === 0 ? 'No epics yet' : 'No epics found'}
          description={epics.length === 0
            ? 'Create an epic to group related requirements and work.'
            : 'Try a different search, project, or priority filter.'}
          action={epics.length === 0 ? (
            <button className="button button--primary" type="button" onClick={openCreateModal}>
              <Layers3 size={16} />
              Create an epic
            </button>
          ) : (
            <button
              className="button button--secondary"
              type="button"
              onClick={() => {
                setSearch('')
                setProjectFilter('all')
                setPriorityFilter('all')
                setStatusFilter('all')
              }}
            >
              <RotateCcw size={15} />
              Clear filters
            </button>
          )}
        />
      )}

      {modalOpen && (
        <Modal
          title={editingEpic ? 'Edit epic' : 'Create an epic'}
          description={editingEpic
            ? 'Update the epic details. Its project cannot be changed after creation.'
            : 'Group related requirements under a project epic.'}
          onClose={closeModal}
        >
          <form className="entity-form" noValidate onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="epic-title">Epic name <span aria-hidden="true">*</span></label>
              <input
                autoFocus
                id="epic-title"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="e.g. Customer onboarding"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'epic-title-error' : undefined}
              />
              {errors.title && <span className="form-error" id="epic-title-error">{errors.title}</span>}
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="epic-project">Project <span aria-hidden="true">*</span></label>
                <select
                  id="epic-project"
                  value={form.projectId}
                  disabled={Boolean(editingEpic)}
                  onChange={(event) => setForm((current) => ({ ...current, projectId: event.target.value }))}
                  aria-invalid={Boolean(errors.projectId)}
                  aria-describedby={errors.projectId ? 'epic-project-error' : undefined}
                >
                  <option value="">Select a project</option>
                  {(editingEpic ? projects : activeProjects).map((project) => (
                    <option key={project.id} value={String(project.id)}>
                      {project.name}{project.status === 'archived' ? ' (Archived)' : ''}
                    </option>
                  ))}
                </select>
                {errors.projectId && <span className="form-error" id="epic-project-error">{errors.projectId}</span>}
              </div>
              <div className="form-field">
                <label htmlFor="epic-priority">Priority <span aria-hidden="true">*</span></label>
                <select
                  id="epic-priority"
                  value={form.priority}
                  onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
                {errors.priority && <span className="form-error">{errors.priority}</span>}
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="epic-description">Description <span className="optional-label">Optional</span></label>
              <textarea
                id="epic-description"
                rows="3"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="What outcome does this epic deliver?"
              />
            </div>
            {actionError && <ApiErrorNotice error={actionError} />}
            <div className="modal-actions">
              <button className="button button--secondary" type="button" onClick={closeModal}>Cancel</button>
              <button className="button button--primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingEpic ? 'Save changes' : 'Create epic'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {epicToArchive && (
        <ConfirmationDialog
          title="Archive epic?"
          message={`“${epicToArchive.title}” and its active requirements will move to Archived. You can restore them later.`}
          confirmLabel="Archive epic"
          onConfirm={archiveEpic}
          onCancel={() => setEpicToArchive(null)}
          errorMessage={confirmError}
          isConfirming={saving}
        />
      )}
    </div>
  )
}

export default Epics
