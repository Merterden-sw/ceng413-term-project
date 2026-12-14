import { useEffect } from 'react'
import {
  ArrowRight,
  CircleHelp,
  ClipboardCheck,
  FolderKanban,
  ListChecks,
  Plus,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ApiErrorState, ApiLoadingState } from '../components/ApiState.jsx'
import useWorkspaceData from '../data/useWorkspaceData.js'

function StatCard({ stat }) {
  const Icon = stat.icon

  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon--${stat.tone}`}>
        <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
      </div>
      <p className="stat-label">{stat.label}</p>
      <div className="stat-value-row">
        <strong className="stat-value">{stat.value}</strong>
      </div>
      <p className="stat-note">{stat.note}</p>
    </article>
  )
}

function RequirementStatusNotice({ statusCounts, total }) {
  const statuses = [
    { key: 'waiting_for_tests', label: 'Waiting for tests', count: statusCounts.waiting_for_tests },
    { key: 'failed', label: 'Failed', count: statusCounts.failed },
    { key: 'verified', label: 'Verified', count: statusCounts.verified },
  ]

  return (
    <section className="panel status-panel" aria-labelledby="status-title">
      <div className="panel-heading">
        <div>
          <h2 id="status-title">Requirement status</h2>
          <p>Current status across all projects</p>
        </div>
        <Link className="text-link" to="/requirements">
          View all <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <div className="status-distribution">
        {statuses.map((status) => {
          const percentage = total === 0 ? 0 : Math.round((status.count / total) * 100)
          return (
            <div className="status-row" key={status.key}>
              <span className={`status-dot status-dot--${status.key}`} />
              <span className="status-label">{status.label}</span>
              <strong>{status.count}</strong>
              <span className="status-percentage">{percentage}%</span>
            </div>
          )
        })}
      </div>
      <div className="status-footer">
        <span>Calculated from test execution results</span>
      </div>
    </section>
  )
}

function RecentProjects({ projects, epics, requirements }) {
  const recentProjects = [...projects]
    .filter((project) => project.status === 'active')
    .sort((left, right) => new Date(right.updatedAt ?? 0) - new Date(left.updatedAt ?? 0))
    .slice(0, 4)

  return (
    <section className="panel projects-panel" aria-labelledby="projects-title">
      <div className="panel-heading">
        <div>
          <h2 id="projects-title">Recent projects</h2>
          <p>A quick look at your active work</p>
        </div>
        <Link className="text-link" to="/projects">
          All projects <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      {recentProjects.length > 0 ? (
        <div className="projects-table-wrap">
          <table className="projects-table">
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Epics</th>
                <th scope="col">Requirements</th>
              </tr>
            </thead>
            <tbody>
              {recentProjects.map((project, index) => {
                const epicCount = epics.filter((epic) =>
                  epic.projectId === project.id && epic.status === 'active',
                ).length
                const requirementCount = requirements.filter((requirement) =>
                  requirement.projectId === project.id && !requirement.isArchived,
                ).length
                const colors = ['indigo', 'blue', 'violet', 'amber']

                return (
                  <tr key={project.id}>
                    <td>
                      <div className="project-name-cell">
                        <span className={`project-mark project-mark--${colors[index]}`}>#{project.id}</span>
                        <span className="project-name-details">
                          <strong>{project.name}</strong>
                          <span>{project.description || 'No description provided.'}</span>
                        </span>
                      </div>
                    </td>
                    <td className="requirements-cell">{epicCount}</td>
                    <td className="requirements-cell">{requirementCount}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="dashboard-empty-note">No active projects yet. Create a project to get started.</p>
      )}
    </section>
  )
}

const QUICK_ACTIONS = [
  {
    label: 'Create a project',
    description: 'Start a new workspace for your team',
    path: '/projects',
    icon: FolderKanban,
    tone: 'indigo',
  },
  {
    label: 'Add a requirement',
    description: 'Capture what your product needs',
    path: '/requirements',
    icon: ListChecks,
    tone: 'blue',
  },
  {
    label: 'Create test cases',
    description: 'Plan how requirements will be verified',
    path: '/test-cases',
    icon: ClipboardCheck,
    tone: 'violet',
  },
]

function QuickActions() {
  return (
    <section className="panel quick-actions-panel" aria-labelledby="quick-actions-title">
      <div className="panel-heading">
        <div>
          <h2 id="quick-actions-title">Quick actions</h2>
          <p>Jump into your next task</p>
        </div>
      </div>
      <div className="quick-action-list">
        {QUICK_ACTIONS.map(({ label, description, path, icon: Icon, tone }) => (
          <Link className="quick-action" to={path} key={label}>
            <span className={`quick-action-icon quick-action-icon--${tone}`}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <span className="quick-action-copy">
              <strong>{label}</strong>
              <span>{description}</span>
            </span>
            <ArrowRight className="quick-action-arrow" size={17} aria-hidden="true" />
          </Link>
        ))}
      </div>
      <Link className="button button--primary quick-action-cta" to="/requirements">
        <Plus size={17} aria-hidden="true" />
        New requirement
      </Link>
    </section>
  )
}

function Dashboard() {
  const {
    projects,
    epics,
    requirements,
    loading,
    loadError,
    refreshWorkspaceData,
  } = useWorkspaceData()

  useEffect(() => {
    refreshWorkspaceData()
  }, [refreshWorkspaceData])

  if (loading) return <ApiLoadingState message="Loading your dashboard..." />
  if (loadError) return <ApiErrorState error={loadError} onRetry={refreshWorkspaceData} />

  const activeProjects = projects.filter((project) => project.status === 'active')
  const activeRequirements = requirements.filter((requirement) => !requirement.isArchived)
  const statusCounts = {
    waiting_for_tests: activeRequirements.filter((requirement) => requirement.status === 'waiting_for_tests').length,
    failed: activeRequirements.filter((requirement) => requirement.status === 'failed').length,
    verified: activeRequirements.filter((requirement) => requirement.status === 'verified').length,
  }
  const linkedTestCases = activeRequirements.reduce(
    (total, requirement) => total + (requirement.testCaseCount ?? 0),
    0,
  )
  const stats = [
    {
      label: 'Active projects',
      value: activeProjects.length,
      note: `${projects.length} total projects`,
      icon: FolderKanban,
      tone: 'indigo',
    },
    {
      label: 'Requirements',
      value: activeRequirements.length,
      note: 'Active requirements from the API',
      icon: ListChecks,
      tone: 'blue',
    },
    {
      label: 'Linked test cases',
      value: linkedTestCases,
      note: 'Associated with active requirements',
      icon: ClipboardCheck,
      tone: 'violet',
    },
    {
      label: 'Verified requirements',
      value: statusCounts.verified,
      note: 'Calculated from test execution',
      icon: CircleHelp,
      tone: 'green',
    },
  ]

  return (
    <div className="dashboard-page">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h2>Project health at a glance</h2>
          <p>Live project, requirement, and test case data from your workspace.</p>
        </div>
        <Link className="button button--primary welcome-action" to="/projects">
          <Plus size={17} aria-hidden="true" />
          New project
        </Link>
      </section>

      <section className="stats-grid" aria-label="Workspace statistics">
        {stats.map((stat) => <StatCard key={stat.label} stat={stat} />)}
      </section>

      <div className="dashboard-grid">
        <RequirementStatusNotice statusCounts={statusCounts} total={activeRequirements.length} />
        <QuickActions />
      </div>

      <RecentProjects projects={projects} epics={epics} requirements={requirements} />
    </div>
  )
}

export default Dashboard
