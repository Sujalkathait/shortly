import { motion } from 'motion/react'
import { BarChart3, LayoutDashboard, Link2, LogOut, Menu, Plus, Settings } from 'lucide-react'
import { Logo } from '../components/Logo.jsx'

function Sidebar({ page, setPage, open, onLogout }) {
  const nav = [
    ['dashboard', LayoutDashboard, 'Dashboard'], ['create', Link2, 'Create Short URL'],
    ['manage', Link2, 'Manage Links'], ['analytics', BarChart3, 'Analytics'], ['settings', Settings, 'Settings'],
  ]
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <Logo />
      <button className="btn-primary sidebar-cta" onClick={() => setPage('create')}><Plus size={16} /> New link</button>
      <p className="nav-section">Menu</p>
      <nav aria-label="Primary">
        {nav.map(([id, Icon, label]) => (
          <button key={id} className={page === id ? 'nav-item active' : 'nav-item'} onClick={() => setPage(id)} aria-current={page === id ? 'page' : undefined}>
            {page === id && <motion.span className="nav-pill" layoutId="nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
            <span className="nav-label"><Icon size={18} /> {label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-foot">
        <button className="nav-item logout" onClick={onLogout}><span className="nav-label"><LogOut size={18} /> Logout</span></button>
        <p className="sidebar-meta">
          Made by Sujal Kathait · <a href="https://github.com/Sujalkathait/shortly" target="_blank" rel="noreferrer" className="link-btn">GitHub</a>
        </p>
      </div>
    </aside>
  )
}

export { Sidebar }
