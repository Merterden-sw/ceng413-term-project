import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CircleCheck,
  ClipboardCheck,
  FolderKanban,
  ListChecks,
  Plus,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const MOCK_STATS = [
  {
    label: 'Active projects',
    value: '12',
    note: '2 added this quarter',
    icon: FolderKanban,
    tone: 'indigo',
    trend: 'up',
  },
  {
    label: 'Requirements',
    value: '248',
    note: '18 need your attention',
    icon: ListChecks,
    tone: 'blue',
    trend: 'up',
  },
  {
    label: 'Test cases',
    value: '186',
    note: '14 added this month',
    icon: ClipboardCheck,
    tone: 'violet',
    trend: 'up',
  },
  {
    label: 'Verified requirements',
    value: '108',
    note: '44% of all requirements',
    icon: CircleCheck,
    tone: 'green',
    trend: 'up',
  },
]

const MOCK_REQUIREMENT_STATUSES = [
  { label: 'Approved', count: 108, percentage: 44, tone: 'approved' },
  { label: 'In review', count: 64, percentage: 26, tone: 'review' },
  { label: 'Draft', count: 52, percentage: 21, tone: 'draft' },
  { label: 'Changes requested', count: 24, percentage: 10, tone: 'changes' },
]

const MOCK_PROJECTS = [
  {
    name: 'Customer Portal',
    key: 'CP',
    description: 'Web application',
    requirements: 42,
    progress: 78,
    status: 'On track',
    color: 'indigo',
  },
  {
    name: 'Mobile Banking App',
    key: 'MB',
    description: 'iOS & Android',
    requirements: 36,
    progress: 56,
    status: 'At risk',
    color: 'blue',
  },
  {
    name: 'Analytics Platform',
    key: 'AP',
    description: 'Data & reporting',
    requirements: 28,
    progress: 42,
    status: 'On track',
    color: 'violet',
  },
  {
    name: 'Partner API',
    key: 'PA',
    description: 'Developer services',
    requirements: 19,
    progress: 24,
    status: 'Planning',
    color: 'amber',
  },
]

function StatCard({ stat }) {
  const Icon = stat.icon
  const TrendIcon = stat.trend === 'up' ? ArrowUpRight : ArrowDownRight

  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon--${stat.tone}`}>
        <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
      </div>
      <p className="stat-label">{stat.label}</p>
      <div className="stat-value-row">
        <strong className="stat-value">{stat.value}</strong>
        <span className={`stat-trend stat-trend--${stat.trend}`} aria-label={`${stat.trend} trend`}>
          <TrendIcon size={14} />
        </span>
      </div>
      <p className="stat-note">{stat.note}</p>
    </article>
  )
}

function StatusOverview() {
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
      <div className="status-content">
        <div
          className="status-donut"
          role="img"
          aria-label="Requirement status distribution: 108 approved, 64 in review, 52 draft, 24 changes requested"
        >
          <div className="status-donut-center">
            <strong>248</strong>
            <span>Total</span>
          </div>
        </div>
        <div className="status-legend">
          {MOCK_REQUIREMENT_STATUSES.map((status) => (
            <div className="status-row" key={status.label}>
              <span className={`status-dot status-dot--${status.tone}`} />
              <span className="status-label">{status.label}</span>
              <strong>{status.count}</strong>
              <span className="status-percentage">{status.percentage}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="status-footer">
        <Sparkles size={15} aria-hidden="true" />
        <span>43 requirements updated in the last 7 days</span>
      </div>
    </section>
  )
}

function ProjectStatus({ status }) {
  const modifier = status.toLowerCase().replaceAll(' ', '-')
  return <span className={`project-status project-status--${modifier}`}>{status}</span>
}

function RecentProjects() {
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
      <div className="projects-table-wrap">
        <table className="projects-table">
          <thead>
            <tr>
              <th scope="col">Project</th>
              <th scope="col">Requirements</th>
              <th scope="col">Progress</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_PROJECTS.map((project) => (
              <tr key={project.key}>
                <td>
                  <div className="project-name-cell">
                    <span className={`project-mark project-mark--${project.color}`}>{project.key}</span>
                    <span className="project-name-details">
                      <strong>{project.name}</strong>
                      <span>{project.description}</span>
                    </span>
                  </div>
                </td>
                <td className="requirements-cell">{project.requirements}</td>
                <td>
                  <div className="progress-cell">
                    <div className="progress-track" role="progressbar" aria-label={`${project.name} progress`} aria-valuenow={project.progress} aria-valuemin="0" aria-valuemax="100">
                      <span className={`progress-fill progress-fill--${project.color}`} style={{ width: `${project.progress}%` }} />
                    </div>
                    <span>{project.progress}%</span>
                  </div>
                </td>
                <td><ProjectStatus status={project.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
  return (
    <div className="dashboard-page">
      <section className="welcome-row">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h2>Project health at a glance</h2>
          <p>Here&apos;s what&apos;s happening across your requirements and testing work.</p>
        </div>
        <Link className="button button--primary welcome-action" to="/projects">
          <Plus size={17} aria-hidden="true" />
          New project
        </Link>
      </section>

      <section className="stats-grid" aria-label="Workspace statistics">
        {MOCK_STATS.map((stat) => <StatCard key={stat.label} stat={stat} />)}
      </section>

      <div className="dashboard-grid">
        <StatusOverview />
        <QuickActions />
      </div>

      <RecentProjects />
      <p className="mock-data-note">Dashboard figures are sample data for preview purposes.</p>
    </div>
  )
}

export default Dashboard
