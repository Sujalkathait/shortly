export function Spinner({ size = 16, label = 'Loading' }) {
  return (
    <span
      className="loader-spinner"
      style={{ width: size, height: size }}
      role="status"
      aria-label={label}
    />
  )
}

export function DotsLoader({ label = 'Loading' }) {
  return (
    <span className="loader-dots" role="status" aria-label={label}>
      <span />
      <span />
      <span />
    </span>
  )
}

export function TopProgressBar() {
  return <div className="loader-topbar" role="progressbar" aria-label="Loading page" />
}

export function FullScreenLoader({ text = 'Loading your workspace' }) {
  return (
    <main className="loader-fullscreen" id="main-content" tabIndex={-1} role="status" aria-live="polite">
      <div className="loader-fullscreen-inner">
        <div className="loader-logo-ring">
          <span className="loader-logo-mark">S</span>
        </div>
        <p className="muted small">{text} <DotsLoader label="" /></p>
      </div>
    </main>
  )
}

export function PageSkeleton() {
  return (
    <div className="skeleton-wrap" role="status" aria-label="Loading page">
      <TopProgressBar />
      <div className="skeleton-line shimmer" style={{ width: '180px', height: '28px' }} />
      <div className="skeleton-line shimmer" style={{ width: '260px', height: '14px', marginBottom: '1.5rem' }} />
      <div className="stats">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="card skeleton-card">
            <div className="skeleton-line shimmer" style={{ width: '55%', height: '12px' }} />
            <div className="skeleton-line shimmer" style={{ width: '40%', height: '28px', marginTop: '12px' }} />
            <div className="skeleton-line shimmer" style={{ width: '65%', height: '12px', marginTop: '10px' }} />
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <div className="card skeleton-chart shimmer" />
        <div className="card skeleton-list">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="skeleton-line shimmer" style={{ width: `${92 - i * 10}%`, height: '14px' }} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function ChartSkeleton() {
  return <div className="skeleton-chart-inner shimmer" role="status" aria-label="Loading chart" />
}
