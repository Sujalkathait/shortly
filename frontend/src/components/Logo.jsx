import { Link2 } from 'lucide-react'

function Logo({ size = 30 }) {
  return (
    <span className="logo" aria-label="Shortly">
      <span className="logo-mark" style={{ width: size, height: size }}><Link2 size={size * 0.72} strokeWidth={2.6} /></span>
      <span className="logo-word">Shortly</span>
    </span>
  )
}

export { Logo }
