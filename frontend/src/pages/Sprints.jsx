import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, Pencil, Save, Target } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import ManagementToolbar from '../components/ManagementToolbar.jsx'
import Modal from '../components/Modal.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'
import {
  createSprint,
  getSprint,
  listSprints,
  syncSprintRequirements,
  updateSprint,
} from '../services/sprintService.js'

const EMPTY_FORM = { name: '', goal: '', status: 'planned', startDate: '', endDate: '', requirementIds: [] }

function SprintStatus({ status }) {
  return <span className={`sprint-status sprint-status--${status}`}>{status.replace('_', ' ')}</span>
}

function Sprints() {
  const { projects, requirements, loading: workspaceLoading, loadError, refreshWorkspaceData } = useWorkspaceData()
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [sprints, setSprints] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSprint, setEditingSprint] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const activeProjects = projects.filter((project) => project.status === 'active')
  const projectRequirements = useMemo(() => requirements.filter((requirement) =>
    String(requirement.projectId) === selectedProjectId && !requirement.isArchived,
  ), [requirements, selectedProjectId])

  useEffect(() => {
    if (!selectedProjectId && activeProjects[0]) setSelectedProjectId(String(activeProjects[0].id))
  }, [activeProjects, selectedProjectId])

  async function loadSprints(projectId = selectedProjectId) {
    if (!projectId) return
    setLoading(true)
    setError(null)
    try {
      setSprints(await listSprints(projectId))
    } catch (nextError) {
      setError(nextError)
      setSprints([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selectedProjectId) loadSprints(selectedProjectId)
  }, [selectedProjectId])

  const visibleSprints = useMemo(() => {
    const query = search.trim().toLowerCase()
    return !query ? sprints : sprints.filter((sprint) => [sprint.name, sprint.goal, sprint.status]
      .some((value) => value.toLowerCase().includes(query)))
  }, [search, sprints])

  function closeModal() {
    setModalOpen(false)
    setEditingSprint(null)
    setForm(EMPTY_FORM)
  }

  function openCreateModal() {
    setEditingSprint(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  async function openEditModal(sprint) {
    setSaving(true)
    setError(null)
    try {
      const details = await getSprint(sprint.id)
      setEditingSprint(details)
      setForm({
        name: details.name,
        goal: details.goal,
        status: details.status,
        startDate: details.startDate ?? '',
        endDate: details.endDate ?? '',
        requirementIds: details.requirementIds.map(String),
      })
      setModalOpen(true)
    } catch (nextError) {
      setError(nextError)
    } finally {
      setSaving(false)
    }
  }

  function toggleRequirement(requirementId) {
    const id = String(requirementId)
    setForm((current) => ({
      ...current,
      requirementIds: current.requirementIds.includes(id)
        ? current.requirementIds.filter((value) => value !== id)
        : [...current.requirementIds, id],
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!form.name.trim()) {
      setError(new Error('Enter a sprint name.'))
      return
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError(new Error('The sprint end date cannot be before its start date.'))
      return
    }

    setSaving(true)
    setError(null)
    const payload = {
      name: form.name.trim(),
      goal: form.goal.trim(),
      status: form.status,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
    }
    try {
      const saved = editingSprint
        ? await updateSprint(editingSprint.id, payload)
        : await createSprint(selectedProjectId, payload)
      await syncSprintRequirements(saved.id, editingSprint?.requirementIds ?? [], form.requirementIds)
      closeModal()
      await loadSprints()
    } catch (nextError) {
      setError(nextError)
    } finally {
      setSaving(false)
    }
  }

  const toolbarFilters = [{
    id: 'sprint-project', label: 'Project', value: selectedProjectId, onChange: setSelectedProjectId,
    options: activeProjects.map((project) => ({ value: String(project.id), label: project.name })),
  }]

  if (workspaceLoading) return <ApiLoadingState message="Loading workspace data..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />

  return <div className="management-page">
    <div className="management-page-heading"><div><p>Plan delivery windows and assign the requirements your team will validate.</p></div><div className="management-counts"><span><strong>{sprints.length}</strong> Sprints</span></div></div>
    <ManagementToolbar search={search} onSearchChange={setSearch} filters={toolbarFilters} createLabel="New sprint" onCreate={openCreateModal} />
    {error && <ApiErrorNotice error={error} />}
    {loading ? <ApiLoadingState message="Loading sprints..." /> : visibleSprints.length > 0 ? <section className="entity-list" aria-label="Sprints">
      {visibleSprints.map((sprint) => <article className="entity-card sprint-card" key={sprint.id}><div className="entity-primary"><div className="entity-icon entity-icon--sprint"><Target size={20} /></div><div className="entity-copy"><div className="entity-title-row"><h2>{sprint.name}</h2><SprintStatus status={sprint.status} /></div><p>{sprint.goal || 'No sprint goal provided.'}</p></div></div><div className="sprint-dates"><CalendarDays size={14} /> <span>{sprint.startDate || 'No start'} — {sprint.endDate || 'No end'}</span></div><span className="entity-detail-count">{sprint.requirementCount} requirements</span><div className="entity-actions"><button className="icon-button" type="button" aria-label={`Edit ${sprint.name}`} onClick={() => openEditModal(sprint)}><Pencil size={16} /></button></div></article>)}
    </section> : <EmptyState icon={Target} title="No sprints found" description="Create a sprint, then add the requirements it will cover." actionLabel="New sprint" onAction={openCreateModal} />}
    {modalOpen && <Modal title={editingSprint ? 'Edit sprint' : 'New sprint'} description="Set the sprint dates and choose the requirements that belong to it." onClose={closeModal}><form className="entity-form" onSubmit={handleSubmit}>
      <div className="form-field"><label htmlFor="sprint-name">Name <span aria-hidden="true">*</span></label><input id="sprint-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></div>
      <div className="form-field"><label htmlFor="sprint-goal">Goal</label><textarea id="sprint-goal" value={form.goal} onChange={(event) => setForm({ ...form, goal: event.target.value })} /></div>
      <div className="form-grid"><div className="form-field"><label htmlFor="sprint-status">Status</label><select id="sprint-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option value="planned">Planned</option><option value="active">Active</option><option value="completed">Completed</option></select></div><div className="form-field"><label htmlFor="sprint-start">Start date</label><input id="sprint-start" type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></div><div className="form-field"><label htmlFor="sprint-end">End date</label><input id="sprint-end" type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></div></div>
      <fieldset className="linked-records"><legend>Requirements in this sprint</legend>{projectRequirements.length ? projectRequirements.map((requirement) => <label key={requirement.id}><input type="checkbox" checked={form.requirementIds.includes(String(requirement.id))} onChange={() => toggleRequirement(requirement.id)} /> <span>{requirement.key} — {requirement.title}</span></label>) : <p>No active requirements exist in this project.</p>}</fieldset>
      <div className="modal-actions"><button className="button button--secondary" type="button" onClick={closeModal}>Cancel</button><button className="button button--primary" type="submit" disabled={saving}><Save size={15} />{saving ? 'Saving...' : 'Save sprint'}</button></div>
    </form></Modal>}
  </div>
}

export default Sprints
