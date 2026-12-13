import { useEffect, useMemo, useState } from 'react'
import { Columns3 } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'
import { getSprintBoard } from '../services/executionService.js'
import { listSprints } from '../services/sprintService.js'

const COLUMNS = [
  { key: 'waiting_for_tests', label: 'Waiting for tests' },
  { key: 'verified', label: 'Verified' },
  { key: 'failed', label: 'Failed' },
]

function Board() {
  const { projects, loading: workspaceLoading, loadError, refreshWorkspaceData } = useWorkspaceData()
  const [projectId, setProjectId] = useState('')
  const [sprints, setSprints] = useState([])
  const [sprintId, setSprintId] = useState('')
  const [board, setBoard] = useState(null)
  const [loading, setLoading] = useState(false)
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
    listSprints(projectId)
      .then((records) => {
        if (cancelled) return
        setSprints(records)
        setSprintId((current) => current || String(records[0]?.id ?? ''))
      })
      .catch((nextError) => { if (!cancelled) { setError(nextError); setSprints([]) } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [projectId])

  useEffect(() => {
    if (!sprintId) { setBoard(null); return }
    let cancelled = false
    setLoading(true)
    setError(null)
    getSprintBoard(sprintId)
      .then((value) => { if (!cancelled) setBoard(value) })
      .catch((nextError) => { if (!cancelled) setError(nextError) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [sprintId])

  const grouped = useMemo(() => {
    const requirements = board?.requirements ?? []
    return Object.fromEntries(COLUMNS.map(({ key }) => [key, requirements.filter((requirement) => requirement.status === key)]))
  }, [board])

  if (workspaceLoading) return <ApiLoadingState message="Loading workspace data..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />
  return <div className="board-page"><div className="management-page-heading"><div><p>See test-driven requirement status for the selected sprint.</p></div></div><section className="board-controls"><label className="form-field"><span>Project</span><select value={projectId} onChange={(event) => { setProjectId(event.target.value); setSprintId('') }}>{activeProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="form-field"><span>Sprint</span><select value={sprintId} onChange={(event) => setSprintId(event.target.value)}><option value="">Select a sprint</option>{sprints.map((sprint) => <option key={sprint.id} value={sprint.id}>{sprint.name}</option>)}</select></label></section>{error && <ApiErrorNotice error={error} />}{loading ? <ApiLoadingState message="Loading board..." /> : board ? <section className="sprint-board">{COLUMNS.map(({ key, label }) => <div className={`board-column board-column--${key}`} key={key}><header><h2>{label}</h2><span>{grouped[key]?.length ?? 0}</span></header><div>{grouped[key]?.map((requirement) => <article className="board-card" key={requirement.id}><small>{requirement.key}</small><h3>{requirement.title}</h3><p>{requirement.epicTitle}</p></article>)}</div></div>)}</section> : <EmptyState icon={Columns3} title="Choose a sprint" description="Select a sprint to see its requirement verification board." />}</div>
}

export default Board
