import './globals.css'

export const metadata = {
  metadataBase: new URL('https://get-shortly.vercel.app'),
  title: 'Shortly — URL Shortener & Click Analytics',
  description: 'Create clean short links, custom aliases, and track real clicks by browser, device, referrer, and time.',
  authors: [{ name: 'Sujal Kathait', url: 'https://github.com/Sujalkathait' }],
  openGraph: {
    title: 'Shortly — URL Shortener & Click Analytics',
    description: 'Create clean short links, custom aliases, and track real clicks.',
    url: 'https://get-shortly.vercel.app',
    siteName: 'Shortly',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Shortly — URL Shortener & Click Analytics',
    description: 'Create clean short links, custom aliases, and track real clicks.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b0f14' },
    { media: '(prefers-color-scheme: light)', color: '#f4f6f9' },
  ],
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark">
      <body>{children}</body>
    </html>
  )
}
