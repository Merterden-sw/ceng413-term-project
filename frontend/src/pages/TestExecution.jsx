import { useEffect, useState } from 'react'
import { ClipboardCheck, Save } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'
import { startTestRun, saveTestRunResults } from '../services/executionService.js'
import { getTestCase, listTestCases } from '../services/testCaseService.js'

const RESULT_OPTIONS = [
  { value: 'not_run', label: 'Not run' },
  { value: 'passed', label: 'Passed' },
  { value: 'failed', label: 'Failed' },
  { value: 'blocked', label: 'Blocked' },
]

function TestExecution() {
  const { projects, loading: workspaceLoading, loadError, refreshWorkspaceData } = useWorkspaceData()
  const [projectId, setProjectId] = useState('')
  const [testCases, setTestCases] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [selectedCase, setSelectedCase] = useState(null)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const activeProjects = projects.filter((project) => project.status === 'active')

  useEffect(() => {
    if (!projectId && activeProjects[0]) setProjectId(String(activeProjects[0].id))
  }, [activeProjects, projectId])

  useEffect(() => {
    if (!projectId) return
    let cancelled = false
    setLoading(true)
    setError(null)
    listTestCases(projectId)
      .then((records) => { if (!cancelled) setTestCases(records) })
      .catch((nextError) => { if (!cancelled) { setError(nextError); setTestCases([]) } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [projectId])

  async function selectTestCase(event) {
    const id = event.target.value
    setSelectedId(id)
    setSelectedCase(null)
    setResults([])
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const details = await getTestCase(id)
      setSelectedCase(details)
      setResults((details.steps ?? []).map((step) => ({
        testStepId: step.id,
        status: 'not_run',
        actualResult: '',
      })))
    } catch (nextError) {
      setError(nextError)
    } finally {
      setLoading(false)
    }
  }

  function updateResult(stepId, changes) {
    setResults((current) => current.map((result) => result.testStepId === stepId ? { ...result, ...changes } : result))
  }

  async function saveExecution() {
    if (!selectedCase) return
    if (!results.some((result) => result.status !== 'not_run')) {
      setError(new Error('Set at least one step result before saving this execution.'))
      return
    }
    setSaving(true)
    setError(null)
    try {
      const testRun = await startTestRun(selectedCase.id, { executedBy: '' })
      await saveTestRunResults(testRun.id, results)
      await refreshWorkspaceData()
      setSelectedId('')
      setSelectedCase(null)
      setResults([])
    } catch (nextError) {
      setError(nextError)
    } finally {
      setSaving(false)
    }
  }

  if (workspaceLoading) return <ApiLoadingState message="Loading workspace data..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />

  return <div className="execution-page">
    <div className="management-page-heading"><div><p>Run every test step and record the evidence needed to verify a requirement.</p></div></div>
    <section className="execution-controls"><label className="form-field"><span>Project</span><select value={projectId} onChange={(event) => setProjectId(event.target.value)}>{activeProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="form-field"><span>Test case</span><select value={selectedId} onChange={selectTestCase}><option value="">Select a test case</option>{testCases.map((testCase) => <option key={testCase.id} value={testCase.id}>{testCase.title}</option>)}</select></label></section>
    {error && <ApiErrorNotice error={error} />}
    {loading ? <ApiLoadingState message="Loading test execution..." /> : selectedCase ? <section className="execution-card"><header><div><h2>{selectedCase.title}</h2><p>{selectedCase.preconditions || 'No preconditions provided.'}</p></div></header><div className="execution-step-list">{(selectedCase.steps ?? []).map((step, index) => { const result = results.find((item) => item.testStepId === step.id); return <article className="execution-step" key={step.id}><span className="criterion-index">{index + 1}</span><div><strong>{step.action}</strong><p>Expected: {step.expectedResult || 'Not specified'}</p></div><label className="execution-status"><span className="visually-hidden">Result for step {index + 1}</span><select value={result?.status ?? 'not_run'} onChange={(event) => updateResult(step.id, { status: event.target.value })}>{RESULT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><input className="execution-note" aria-label={`Actual result for step ${index + 1}`} placeholder="Actual result / note" value={result?.actualResult ?? ''} onChange={(event) => updateResult(step.id, { actualResult: event.target.value })} /></article> })}</div><footer><button className="button button--primary" type="button" disabled={saving} onClick={saveExecution}><Save size={16} />{saving ? 'Saving...' : 'Save execution'}</button></footer></section> : <EmptyState icon={ClipboardCheck} title="Choose a test case" description="Select a project and a test case to begin recording step results." />}
  </div>
}

export default TestExecution
