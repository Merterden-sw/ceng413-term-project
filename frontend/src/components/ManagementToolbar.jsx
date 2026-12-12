import { Plus, Search } from 'lucide-react'

function ManagementToolbar({ search, onSearchChange, filters, createLabel, onCreate }) {
  return (
    <div className="management-toolbar">
      <label className="management-search">
        <Search size={17} aria-hidden="true" />
        <span className="visually-hidden">Search records</span>
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search..."
        />
      </label>
      <div className="toolbar-filters">
        {filters.map(({ id, label, value, options, onChange }) => (
          <label className="filter-control" key={id}>
            <span className="visually-hidden">{label}</span>
            <select value={value} onChange={(event) => onChange(event.target.value)}>
              {options.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <button className="button button--primary toolbar-create" type="button" onClick={onCreate}>
        <Plus size={17} aria-hidden="true" />
        {createLabel}
      </button>
    </div>
  )
}

export default ManagementToolbar
