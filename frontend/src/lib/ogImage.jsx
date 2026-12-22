import { ImageResponse } from 'next/og'

export const OG_ALT = 'Shortly — URL Shortener & Click Analytics'
export const OG_SIZE = { width: 1200, height: 630 }
export const OG_CONTENT_TYPE = 'image/png'

function BrandMarkSvg({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 17H7A5 5 0 0 1 7 7h2" />
      <path d="M15 7h2a5 5 0 1 1 0 10h-2" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </svg>
  )
}

export function createBrandOgResponse() {
  const stats = [
    { label: 'Chrome · Desktop', pct: '78%', color: '#2dd4bf' },
    { label: 'Safari · Mobile', pct: '54%', color: '#5eead4' },
    { label: 'Direct · Referrer', pct: '38%', color: '#38bdf8' },
  ]

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0b1120',
          backgroundImage:
            'radial-gradient(circle at 88% 14%, rgba(15, 118, 110, 0.28) 0%, rgba(11, 17, 32, 0) 48%)',
          padding: '54px 60px',
          color: '#e5eaf3',
          fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
        }}
      >
        {/* Top bar: Shortly Logo + Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                width: '58px',
                height: '58px',
                borderRadius: '14px',
                backgroundColor: '#0f766e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: '18px',
                border: '1px solid rgba(45, 212, 191, 0.35)',
              }}
            >
              <BrandMarkSvg size={34} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                style={{
                  fontSize: '36px',
                  fontWeight: 700,
                  letterSpacing: '-0.03em',
                  color: '#f8fafc',
                  lineHeight: 1.05,
                }}
              >
                Shortly
              </span>
              <span
                style={{
                  fontSize: '16px',
                  color: '#94a3b8',
                  marginTop: '3px',
                }}
              >
                URL Shortener &amp; Click Analytics
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(15, 118, 110, 0.22)',
              border: '1px solid rgba(45, 212, 191, 0.4)',
              color: '#5eead4',
              fontSize: '18px',
              fontWeight: 600,
            }}
          >
            get-shortly.vercel.app
          </div>
        </div>

        {/* Center: Main Copy + Mini Analytics Preview */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            marginTop: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '640px',
              paddingRight: '32px',
            }}
          >
            <div
              style={{
                fontSize: '52px',
                fontWeight: 700,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                color: '#ffffff',
                marginBottom: '20px',
              }}
            >
              Short links you can actually track.
            </div>
            <div
              style={{
                fontSize: '23px',
                lineHeight: 1.48,
                color: '#94a3b8',
              }}
            >
              Create clean short links, custom aliases, and track real clicks by browser, device, referrer, and time.
            </div>
          </div>

          {/* Mini Product Card */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              width: '410px',
              backgroundColor: '#111827',
              border: '1px solid #263449',
              borderRadius: '18px',
              padding: '24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '16px',
                borderBottom: '1px solid #1e293b',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '14px', color: '#94a3b8' }}>Short URL</span>
                <span style={{ fontSize: '20px', fontWeight: 700, color: '#2dd4bf', marginTop: '2px' }}>
                  /my-link
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(74, 222, 128, 0.12)',
                  border: '1px solid rgba(74, 222, 128, 0.35)',
                  color: '#4ade80',
                  fontSize: '15px',
                  fontWeight: 600,
                }}
              >
                +1,248 clicks
              </div>
            </div>

            <svg
              width="360"
              height="68"
              viewBox="0 0 360 68"
              fill="none"
              style={{ marginBottom: '16px' }}
            >
              <path
                d="M4 58 L54 46 L104 50 L154 32 L204 36 L254 18 L304 22 L356 6 L356 66 L4 66 Z"
                fill="rgba(45, 212, 191, 0.14)"
              />
              <polyline
                points="4,58 54,46 104,50 154,32 204,36 254,18 304,22 356,6"
                stroke="#2dd4bf"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {stats.map((row, idx) => (
                <div
                  key={row.label}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    marginBottom: idx === stats.length - 1 ? '0px' : '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '14px',
                      color: '#cbd5e1',
                      marginBottom: '5px',
                    }}
                  >
                    <span>{row.label}</span>
                    <span style={{ color: '#94a3b8' }}>{row.pct}</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      width: '100%',
                      height: '6px',
                      borderRadius: '999px',
                      backgroundColor: '#1e293b',
                    }}
                  >
                    <div
                      style={{
                        width: row.pct,
                        height: '6px',
                        borderRadius: '999px',
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            paddingTop: '18px',
            borderTop: '1px solid #1e293b',
            fontSize: '18px',
            color: '#94a3b8',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ color: '#5eead4', fontWeight: 600, marginRight: '10px' }}>●</span>
            <span style={{ marginRight: '24px' }}>Custom Aliases</span>
            <span style={{ color: '#5eead4', fontWeight: 600, marginRight: '10px' }}>●</span>
            <span style={{ marginRight: '24px' }}>Real Click Analytics</span>
            <span style={{ color: '#5eead4', fontWeight: 600, marginRight: '10px' }}>●</span>
            <span>Private by Default</span>
          </div>
          <span style={{ color: '#cbd5e1', fontWeight: 600 }}>by Sujal Kathait</span>
        </div>
      </div>
    ),
    OG_SIZE
  )
}

export function createAppleIconResponse() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0f766e',
        }}
      >
        <BrandMarkSvg size={108} />
      </div>
    ),
    { width: 180, height: 180 }
  )
}
