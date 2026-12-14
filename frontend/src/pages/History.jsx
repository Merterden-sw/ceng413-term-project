import { useEffect, useState } from 'react'
import { Clock3, History as HistoryIcon } from 'lucide-react'
import EmptyState from '../components/EmptyState.jsx'
import { ApiErrorNotice, ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'
import { getProjectHistory } from '../services/executionService.js'

function formatDate(value) {
  if (!value) return 'Unknown time'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function History() {
  const { projects, loading: workspaceLoading, loadError, refreshWorkspaceData } = useWorkspaceData()
  const [projectId, setProjectId] = useState('')
  const [entries, setEntries] = useState([])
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
    getProjectHistory(projectId)
      .then((records) => { if (!cancelled) setEntries(records.map((record) => ({
        ...record,
        entityType: record.entityType ?? record.entity_type,
        entityId: record.entityId ?? record.entity_id,
        createdAt: record.createdAt ?? record.created_at,
      }))) })
      .catch((nextError) => { if (!cancelled) { setError(nextError); setEntries([]) } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [projectId])

  if (workspaceLoading) return <ApiLoadingState message="Loading workspace data..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />
  return <div className="history-page"><div className="management-page-heading"><div><p>Review project and test activity in chronological order.</p></div></div><section className="history-controls"><label className="form-field"><span>Project</span><select value={projectId} onChange={(event) => setProjectId(event.target.value)}>{activeProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label></section>{error && <ApiErrorNotice error={error} />}{loading ? <ApiLoadingState message="Loading history..." /> : entries.length ? <section className="history-list">{entries.map((entry) => <article className="history-entry" key={entry.id}><div className="history-icon"><Clock3 size={16} /></div><div><h2>{entry.action?.replaceAll('_', ' ') ?? 'Activity'}</h2><p>{entry.entityType ?? 'record'} #{entry.entityId} · {formatDate(entry.createdAt)}</p></div></article>)}</section> : <EmptyState icon={HistoryIcon} title="No history entries" description="Activity will appear here after changes and test executions are recorded." />}</div>
}

export default History
