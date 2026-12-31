import { useEffect, useId, useRef, useState } from 'react'
import { Calendar, Check, ChevronDown, Search, X } from 'lucide-react'

export function Select({ label, icon: Icon, value, onChange, options, ariaLabel, className = '' }) {
  return (
    <label className={['select-wrap', className].filter(Boolean).join(' ')}>
      {Icon && <Icon size={15} strokeWidth={1.85} aria-hidden="true" />}
      {label && <span className="muted small">{label}</span>}
      <select value={value} onChange={e => onChange(e.target.value)} aria-label={ariaLabel || label}>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <ChevronDown size={15} strokeWidth={1.85} aria-hidden="true" />
    </label>
  )
}

export function SearchableSelect({ label, value, onChange, options, placeholder = 'Filter…', ariaLabel }) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const wrapRef = useRef(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const onDoc = e => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    const onKey = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const selected = options.find(o => o.value === value)
  const filtered = options.filter(o => o.label.toLowerCase().includes(filter.trim().toLowerCase()))

  return (
    <div className="searchable-select" ref={wrapRef}>
      <button
        type="button"
        className="select-wrap searchable-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel || label}
        onClick={() => { setOpen(o => !o); setFilter('') }}
      >
        {label && <span className="muted small">{label}</span>}
        <span className="searchable-val">{selected?.label || options[0]?.label}</span>
        <ChevronDown size={15} strokeWidth={1.85} />
      </button>

      {open && (
        <div className="menu searchable-menu css-fade-in" id={listId} role="listbox" aria-label={ariaLabel || label}>
          <div className="searchable-input-wrap">
            <Search size={14} strokeWidth={1.85} />
            <input
              type="text"
              value={filter}
              onChange={e => setFilter(e.target.value)}
              placeholder={placeholder}
              autoFocus
            />
          </div>
          {filtered.length === 0 ? (
            <p className="muted small searchable-empty">No matches</p>
          ) : (
            filtered.map(opt => (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={opt.value === value}
                className={opt.value === value ? 'active-option' : ''}
                onClick={() => { onChange(opt.value); setOpen(false) }}
              >
                <span>{opt.label}</span>
                {opt.value === value && <Check size={14} strokeWidth={2.2} />}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}

export function Checkbox({ checked, onChange, label, className = '', ...props }) {
  return (
    <label className={['check', className].filter(Boolean).join(' ')}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} {...props} />
      {label && <span>{label}</span>}
    </label>
  )
}

export function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  )
}

export function RadioGroup({ value, onChange, options, ariaLabel, variant = 'seg' }) {
  if (variant === 'cards') {
    return (
      <div className="radio-list" role="radiogroup" aria-label={ariaLabel}>
        {options.map(opt => (
          <label key={opt.value} className={`radio-item ${value === opt.value ? 'active' : ''}`}>
            <input
              type="radio"
              name={ariaLabel}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    )
  }

  return (
    <div className="seg" role="radiogroup" aria-label={ariaLabel}>
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          className={value === opt.value ? 'active' : ''}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export function DateInput({ label, value, onChange, max, ariaLabel }) {
  return (
    <label className="select-wrap date-wrap">
      <Calendar size={15} strokeWidth={1.85} aria-hidden="true" />
      {label && <span className="muted small">{label}</span>}
      <input
        type="date"
        value={value}
        max={max}
        aria-label={ariaLabel || label}
        onChange={e => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="search-clear"
          aria-label={`Clear ${label || 'date'}`}
          onClick={e => { e.preventDefault(); onChange('') }}
        >
          <X size={13} strokeWidth={2} />
        </button>
      )}
    </label>
  )
}
