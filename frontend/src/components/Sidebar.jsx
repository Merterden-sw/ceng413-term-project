import {
  Activity,
  Archive,
  CheckSquare,
  CircleHelp,
  ClipboardCheck,
  Columns3,
  Clock3,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Layers3,
  PanelLeftClose,
  Target,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigationItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Epics', path: '/epics', icon: Layers3 },
  { label: 'Requirements', path: '/requirements', icon: ListChecks },
  { label: 'Test Cases', path: '/test-cases', icon: CheckSquare },
  { label: 'Sprints', path: '/sprints', icon: Target },
  { label: 'Test Execution', path: '/test-execution', icon: ClipboardCheck },
  { label: 'Sprint Board', path: '/board', icon: Columns3 },
  { label: 'History', path: '/history', icon: Clock3 },
]

function Sidebar({ isOpen, onNavigate }) {
  return (
    <aside className={`sidebar${isOpen ? ' sidebar--open' : ''}`}>
      <div className="sidebar-brand">
        <div className="brand-mark" aria-hidden="true">
          <Activity size={21} strokeWidth={2.5} />
        </div>
        <span className="brand-name">ReqTrack</span>
        <button
          className="icon-button sidebar-close"
          type="button"
          aria-label="Close navigation"
          onClick={onNavigate}
        >
          <PanelLeftClose size={19} />
        </button>
      </div>

      <div className="workspace-switcher">
        <div className="workspace-avatar" aria-hidden="true">A</div>
        <div className="workspace-details">
          <span className="workspace-label">WORKSPACE</span>
          <span className="workspace-name">ReqTrack Workspace</span>
        </div>
        <Archive className="workspace-icon" size={16} aria-hidden="true" />
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        <p className="nav-section-label">Workspace</p>
        {navigationItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            onClick={onNavigate}
            className={({ isActive }) => `nav-item${isActive ? ' nav-item--active' : ''}`}
          >
            <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
            <span>{label}</span>
            {label === 'Test Execution' && <span className="nav-count">3</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <a className="help-link" href="mailto:support@reqtrack.example">
          <CircleHelp size={18} aria-hidden="true" />
          <span>Help & support</span>
        </a>
        <div className="sidebar-divider" />
        <div className="user-profile">
          <div className="user-avatar" aria-hidden="true">AM</div>
          <div className="user-details">
            <span className="user-name">Alex Morgan</span>
            <span className="user-role">Product team</span>
          </div>
          <span className="online-indicator" aria-label="Online" />
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
