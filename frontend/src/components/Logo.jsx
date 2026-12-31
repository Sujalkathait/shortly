import { Link2 } from 'lucide-react'

function Logo({ size = 28 }) {
  return (
    <span className="logo" aria-label="Shortly">
      <span className="logo-mark" style={{ width: size, height: size }}>
        <Link2 size={Math.round(size * 0.62)} strokeWidth={2.2} />
      </span>
      <span className="logo-word">Shortly</span>
    </span>
  )
}

export { Logo }
