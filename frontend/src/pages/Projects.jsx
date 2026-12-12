import { useMemo, useState } from 'react'
import { Archive, ArchiveRestore, FolderKanban, Pencil, RotateCcw } from 'lucide-react'
import ConfirmationDialog from '../components/ConfirmationDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ManagementToolbar from '../components/ManagementToolbar.jsx'
import Modal from '../components/Modal.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'

const EMPTY_FORM = { name: '', description: '' }

function Projects() {
  const {
    projects,
    epics,
    loading,
    loadError,
    refreshWorkspaceData,
    addProject,
    updateProject,
    setProjectStatus,
  } = useWorkspaceData()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [projectToArchive, setProjectToArchive] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [actionError, setActionError] = useState(null)
  const [confirmError, setConfirmError] = useState(null)
  const [saving, setSaving] = useState(false)

  const activeCount = projects.filter((project) => project.status === 'active').length
  const archivedCount = projects.length - activeCount
  const filteredProjects = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return projects.filter((project) => {
      const matchesStatus = statusFilter === 'all' || project.status === statusFilter
      const matchesSearch = !normalizedSearch
        || [project.name, project.description, project.id]
          .some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))

      return matchesStatus && matchesSearch
    })
  }, [projects, search, statusFilter])

  function openCreateModal() {
    setEditingProject(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setActionError(null)
    setModalOpen(true)
  }

  function openEditModal(project) {
    setEditingProject(project)
    setForm({ name: project.name, description: project.description })
    setErrors({})
    setActionError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingProject(null)
    setActionError(null)
  }

  function validateForm() {
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Enter a project name.'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validateForm()) return

    const project = {
      name: form.name.trim(),
      description: form.description.trim(),
    }

    setSaving(true)
    setActionError(null)
    try {
      if (editingProject) {
        await updateProject(editingProject.id, project)
      } else {
        await addProject(project)
        setStatusFilter('active')
        setSearch('')
      }
      closeModal()
    } catch (error) {
      setActionError(error)
    } finally {
      setSaving(false)
    }
  }

  async function archiveProject() {
    if (!projectToArchive) return
    setSaving(true)
    setConfirmError(null)
    try {
      await setProjectStatus(projectToArchive.id, 'archived')
      setProjectToArchive(null)
    } catch (error) {
      setConfirmError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function restoreProject(project) {
    setActionError(null)
    try {
      await setProjectStatus(project.id, 'active')
    } catch (error) {
      setActionError(error)
    }
  }

  const toolbarFilters = [
    {
      id: 'project-status',
      label: 'Filter projects by status',
      value: statusFilter,
      onChange: setStatusFilter,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'archived', label: 'Archived' },
        { value: 'all', label: 'All statuses' },
      ],
    },
  ]

  if (loading) return <ApiLoadingState message="Loading projects..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />

  return (
    <div className="management-page">
      <div className="management-page-heading">
        <div>
          <p>Manage project spaces and keep work organized.</p>
        </div>
        <div className="management-counts" aria-label="Project totals">
          <span><strong>{activeCount}</strong> Active</span>
          <span><strong>{archivedCount}</strong> Archived</span>
        </div>
      </div>

      <ManagementToolbar
        search={search}
        onSearchChange={setSearch}
        filters={toolbarFilters}
        createLabel="New project"
        onCreate={openCreateModal}
      />
      {actionError && <ApiErrorNotice error={actionError} />}

      {filteredProjects.length > 0 ? (
        <section className="entity-list" aria-label="Projects">
          {filteredProjects.map((project) => {
            const epicCount = epics.filter((epic) => epic.projectId === project.id).length

            return (
              <article className="entity-card project-entity-card" key={project.id}>
                <div className="entity-primary">
                  <div className="entity-icon entity-icon--project" aria-hidden="true">
                    <FolderKanban size={20} />
                  </div>
                  <div className="entity-copy">
                    <div className="entity-title-row">
                      <h2>{project.name}</h2>
                      <span className="project-key">ID {project.id}</span>
                    </div>
                    <p>{project.description || 'No description provided.'}</p>
                  </div>
                </div>
                <div className="entity-meta">
                  <span className={`entity-status entity-status--${project.status}`}>
                    <span className="entity-status-dot" />
                    {project.status === 'active' ? 'Active' : 'Archived'}
                  </span>
                  <span className="entity-detail-count">
                    {epicCount} {epicCount === 1 ? 'epic' : 'epics'}
                  </span>
                </div>
                <div className="entity-actions">
                  <button
                    className="icon-button"
                    type="button"
                    aria-label={`Edit ${project.name}`}
                    title="Edit project"
                    onClick={() => openEditModal(project)}
                  >
                    <Pencil size={16} />
                  </button>
                  {project.status === 'active' ? (
                    <button
                      className="icon-button entity-action--archive"
                      type="button"
                      aria-label={`Archive ${project.name}`}
                      title="Archive project"
                      onClick={() => {
                        setProjectToArchive(project)
                        setConfirmError(null)
                      }}
                    >
                      <Archive size={16} />
                    </button>
                  ) : (
                    <button
                      className="icon-button entity-action--restore"
                      type="button"
                      aria-label={`Restore ${project.name}`}
                      title="Restore project"
                      onClick={() => restoreProject(project)}
                    >
                      <ArchiveRestore size={16} />
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </section>
      ) : (
        <EmptyState
          title={projects.length === 0 ? 'No projects yet' : 'No projects found'}
          description={projects.length === 0
            ? 'Create your first project to start organizing requirements and testing work.'
            : 'Try a different search or status filter.'}
          action={projects.length === 0 ? (
            <button className="button button--primary" type="button" onClick={openCreateModal}>
              <FolderKanban size={16} />
              Create a project
            </button>
          ) : (
            <button
              className="button button--secondary"
              type="button"
              onClick={() => {
                setSearch('')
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
          title={editingProject ? 'Edit project' : 'Create a project'}
          description={editingProject
            ? 'Update the details your team uses to identify this project.'
            : 'Set up a project space for your requirements and testing work.'}
          onClose={closeModal}
        >
          <form className="entity-form" noValidate onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="project-name">Project name <span aria-hidden="true">*</span></label>
              <input
                autoFocus
                id="project-name"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="e.g. Customer Portal"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'project-name-error' : undefined}
              />
              {errors.name && <span className="form-error" id="project-name-error">{errors.name}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="project-description">Description <span className="optional-label">Optional</span></label>
              <textarea
                id="project-description"
                rows="3"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="What is this project about?"
              />
            </div>
            {actionError && <ApiErrorNotice error={actionError} />}
            <div className="modal-actions">
              <button className="button button--secondary" type="button" onClick={closeModal}>Cancel</button>
              <button className="button button--primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingProject ? 'Save changes' : 'Create project'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {projectToArchive && (
        <ConfirmationDialog
          title="Archive project?"
          message={`“${projectToArchive.name}” will move to Archived projects. You can restore it later.`}
          confirmLabel="Archive project"
          onConfirm={archiveProject}
          onCancel={() => setProjectToArchive(null)}
          errorMessage={confirmError}
          isConfirming={saving}
        />
      )}
    </div>
  )
}

export default Projects
