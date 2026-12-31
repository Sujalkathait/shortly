import { Link2 } from 'lucide-react'

function Logo({ size = 19 }) {
  return (
    <span className="logo" aria-label="Shortly">
      <Link2 size={size} strokeWidth={2.2} className="logo-icon" aria-hidden="true" />
      <span className="logo-word">Shortly</span>
    </span>
  )
}

export { Logo }
