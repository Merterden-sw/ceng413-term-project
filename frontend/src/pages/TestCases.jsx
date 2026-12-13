import { useEffect, useMemo, useState } from 'react'
import { ClipboardCheck, Pencil, Plus, Save, X } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import ManagementToolbar from '../components/ManagementToolbar.jsx'
import Modal from '../components/Modal.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'
import {
  createTestCase,
  getTestCase,
  listTestCases,
  saveTestSteps,
  updateTestCase,
} from '../services/testCaseService.js'

const EMPTY_FORM = {
  title: '',
  description: '',
  preconditions: '',
  requirementIds: [],
}

function makeStep(step = {}) {
  return {
    id: step.id,
    localId: step.id ?? globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    action: step.action ?? '',
    expectedResult: step.expectedResult ?? '',
  }
}

function TestCases() {
  const { projects, requirements, loading: workspaceLoading, loadError, refreshWorkspaceData } = useWorkspaceData()
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [testCases, setTestCases] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [modalMode, setModalMode] = useState(null)
  const [editingCase, setEditingCase] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [steps, setSteps] = useState([])
  const [saving, setSaving] = useState(false)

  const activeProjects = projects.filter((project) => project.status === 'active')
  const projectRequirements = useMemo(
    () => requirements.filter((requirement) => String(requirement.projectId) === selectedProjectId && !requirement.isArchived),
    [requirements, selectedProjectId],
  )

  useEffect(() => {
    if (!selectedProjectId && activeProjects[0]) setSelectedProjectId(String(activeProjects[0].id))
  }, [activeProjects, selectedProjectId])

  async function loadCases(projectId = selectedProjectId) {
    if (!projectId) return
    setLoading(true)
    setError(null)
    try {
      setTestCases(await listTestCases(projectId))
    } catch (nextError) {
      setError(nextError)
      setTestCases([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selectedProjectId) loadCases(selectedProjectId)
  }, [selectedProjectId])

  const visibleCases = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return testCases
    return testCases.filter((testCase) => [testCase.title, testCase.description]
      .some((value) => value.toLowerCase().includes(query)))
  }, [search, testCases])

  function closeModal() {
    setModalMode(null)
    setEditingCase(null)
    setForm(EMPTY_FORM)
    setSteps([])
  }

  function openCreateModal() {
    setEditingCase(null)
    setForm(EMPTY_FORM)
    setSteps([])
    setModalMode('form')
  }

  async function openEditModal(testCase) {
    setSaving(true)
    setError(null)
    try {
      const details = await getTestCase(testCase.id)
      setEditingCase(details)
      setForm({
        title: details.title,
        description: details.description,
        preconditions: details.preconditions,
        requirementIds: details.requirementIds.map(String),
      })
      setSteps((details.steps ?? []).map(makeStep))
      setModalMode('form')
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
    if (!form.title.trim()) {
      setError(new Error('Enter a test case title.'))
      return
    }

    setSaving(true)
    setError(null)
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      preconditions: form.preconditions.trim(),
      requirementIds: form.requirementIds.map(Number),
    }

    try {
      const saved = editingCase
        ? await updateTestCase(editingCase.id, payload)
        : await createTestCase(selectedProjectId, payload)

      if (steps.length > 0) await saveTestSteps(saved.id, steps)
      closeModal()
      await loadCases()
    } catch (nextError) {
      setError(nextError)
    } finally {
      setSaving(false)
    }
  }

  const toolbarFilters = [{
    id: 'test-case-project',
    label: 'Project',
    value: selectedProjectId,
    onChange: setSelectedProjectId,
    options: activeProjects.map((project) => ({ value: String(project.id), label: project.name })),
  }]

  if (workspaceLoading) return <ApiLoadingState message="Loading workspace data..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />

  return (
    <div className="management-page">
      <div className="management-page-heading">
        <div><p>Create reusable test cases and keep their steps linked to functional requirements.</p></div>
        <div className="management-counts"><span><strong>{testCases.length}</strong> Test cases</span></div>
      </div>
      <ManagementToolbar
        search={search}
        onSearchChange={setSearch}
        filters={toolbarFilters}
        createLabel="New test case"
        onCreate={openCreateModal}
      />
      {error && <ApiErrorNotice error={error} />}
      {loading ? <ApiLoadingState message="Loading test cases..." /> : visibleCases.length > 0 ? (
        <section className="entity-list" aria-label="Test cases">
          {visibleCases.map((testCase) => (
            <article className="entity-card test-case-card" key={testCase.id}>
              <div className="entity-primary">
                <div className="entity-icon entity-icon--test-case"><ClipboardCheck size={20} /></div>
                <div className="entity-copy">
                  <div className="entity-title-row"><h2>{testCase.title}</h2></div>
                  <p>{testCase.description || 'No description provided.'}</p>
                </div>
              </div>
              <span className="entity-detail-count">{testCase.stepCount} steps</span>
              <span className="entity-detail-count">{testCase.requirementIds.length} requirements</span>
              <div className="entity-actions">
                <button className="icon-button" type="button" aria-label={`Edit ${testCase.title}`} onClick={() => openEditModal(testCase)}><Pencil size={16} /></button>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState icon={ClipboardCheck} title="No test cases found" description="Create the first test case for this project." actionLabel="New test case" onAction={openCreateModal} />
      )}

      {modalMode === 'form' && (
        <Modal title={editingCase ? 'Edit test case' : 'New test case'} description="Link requirements and define the ordered steps for this test." onClose={closeModal}>
          <form className="entity-form" onSubmit={handleSubmit}>
            <div className="form-field"><label htmlFor="test-case-title">Title <span aria-hidden="true">*</span></label><input id="test-case-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></div>
            <div className="form-field"><label htmlFor="test-case-description">Description</label><textarea id="test-case-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
            <div className="form-field"><label htmlFor="test-case-preconditions">Preconditions</label><textarea id="test-case-preconditions" value={form.preconditions} onChange={(event) => setForm({ ...form, preconditions: event.target.value })} /></div>
            <fieldset className="linked-records"><legend>Linked requirements</legend>{projectRequirements.length ? projectRequirements.map((requirement) => <label key={requirement.id}><input type="checkbox" checked={form.requirementIds.includes(String(requirement.id))} onChange={() => toggleRequirement(requirement.id)} /> <span>{requirement.key} — {requirement.title}</span></label>) : <p>No active requirements exist in this project.</p>}</fieldset>
            <div className="step-editor"><div className="criteria-editor-heading"><div><h3>Test steps</h3><p>Steps run in this exact order.</p></div><button className="button button--secondary criteria-add-button" type="button" onClick={() => setSteps((current) => [...current, makeStep()])}><Plus size={14} /> Add step</button></div>{steps.map((step, index) => <div className="test-step-row" key={step.localId}><span className="criterion-index">{index + 1}</span><input aria-label={`Step ${index + 1} action`} placeholder="Action" value={step.action} onChange={(event) => setSteps((current) => current.map((item) => item.localId === step.localId ? { ...item, action: event.target.value } : item))} /><input aria-label={`Step ${index + 1} expected result`} placeholder="Expected result" value={step.expectedResult} onChange={(event) => setSteps((current) => current.map((item) => item.localId === step.localId ? { ...item, expectedResult: event.target.value } : item))} /><button className="icon-button criterion-remove-button" type="button" aria-label="Remove step" onClick={() => setSteps((current) => current.filter((item) => item.localId !== step.localId))}><X size={15} /></button></div>)}</div>
            <div className="modal-actions"><button className="button button--secondary" type="button" onClick={closeModal}>Cancel</button><button className="button button--primary" disabled={saving} type="submit"><Save size={15} />{saving ? 'Saving...' : 'Save test case'}</button></div>
          </form>
        </Modal>
      )}
    </div>
  )
}

export default TestCases
