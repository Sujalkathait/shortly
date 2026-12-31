import { BarChart3, LayoutDashboard, Link2, LogOut, Plus, Settings } from 'lucide-react'
import { LuGithub } from 'react-icons/lu'
import { Logo } from '../components/Logo.jsx'
import { Button } from '../components/ui/Button.jsx'

const NAV_ITEMS = [
  ['dashboard', LayoutDashboard, 'Home'],
  ['create', Plus, 'Create link'],
  ['manage', Link2, 'Links'],
  ['analytics', BarChart3, 'Analytics'],
  ['settings', Settings, 'Settings'],
]

function Sidebar({ page, setPage, open, onLogout }) {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <Logo />
      <Button variant="primary" className="sidebar-cta" onClick={() => setPage('create')}>
        <Plus size={16} strokeWidth={2} /> New link
      </Button>
      <p className="nav-section">Workspace</p>
      <nav aria-label="Primary">
        {NAV_ITEMS.map(([id, Icon, label]) => (
          <button
            key={id}
            type="button"
            className={page === id ? 'nav-item active' : 'nav-item'}
            onClick={() => setPage(id)}
            aria-current={page === id ? 'page' : undefined}
          >
            {page === id && <span className="nav-pill" aria-hidden="true" />}
            <span className="nav-label"><Icon size={18} strokeWidth={1.85} /> {label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">
        <button type="button" className="nav-item logout" onClick={onLogout}>
          <span className="nav-label"><LogOut size={18} strokeWidth={1.85} /> Log out</span>
        </button>
        <p className="sidebar-meta">
          Made by Sujal Kathait ·{' '}
          <a href="https://github.com/Sujalkathait/shortly" target="_blank" rel="noreferrer">
            <LuGithub size={12} style={{ verticalAlign: '-1px', marginRight: '3px' }} />GitHub
          </a>
        </p>
      </div>
    </aside>
  )
}

export { Sidebar }
