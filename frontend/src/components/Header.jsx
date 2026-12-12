import { Bell, ChevronRight, Menu, Search } from 'lucide-react'

function Header({ title, onMenuClick }) {
  return (
    <header className="topbar">
      <button
        className="icon-button mobile-menu"
        type="button"
        aria-label="Open navigation"
        onClick={onMenuClick}
      >
        <Menu size={21} />
      </button>

      <div className="page-heading">
        <div className="breadcrumbs" aria-label="Breadcrumb">
          <span>Workspace</span>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="breadcrumb-current">{title}</span>
        </div>
        <h1>{title}</h1>
      </div>

      <div className="topbar-actions">
        <button className="header-search" type="button" aria-label="Search">
          <Search size={17} aria-hidden="true" />
          <span>Search</span>
          <kbd>⌘ K</kbd>
        </button>
        <button className="icon-button notification-button" type="button" aria-label="Notifications">
          <Bell size={19} />
          <span className="notification-dot" />
        </button>
        <div className="header-avatar" aria-label="Alex Morgan">AM</div>
      </div>
    </header>
  )
}

export default Header
