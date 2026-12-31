const BADGE_CLASS = {
  neutral: 'neutral-badge',
  amber: 'amber-badge',
  success: 'success-badge',
  danger: 'danger-badge',
}

export function Badge({ variant = 'neutral', className = '', children }) {
  return (
    <span className={[BADGE_CLASS[variant] || BADGE_CLASS.neutral, className].filter(Boolean).join(' ')}>
      {children}
    </span>
  )
}
