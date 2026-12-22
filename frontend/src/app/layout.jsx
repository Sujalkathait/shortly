import './globals.css'

const SITE_TITLE = 'Shortly — URL Shortener & Click Analytics'
const SITE_DESCRIPTION =
  'Create clean short links, custom aliases, and track real clicks by browser, device, referrer, and time.'

export const metadata = {
  metadataBase: new URL('https://get-shortly.vercel.app'),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: 'Shortly',
  keywords: ['URL shortener', 'short links', 'custom alias', 'click analytics', 'link tracker', 'Shortly'],
  authors: [{ name: 'Sujal Kathait', url: 'https://github.com/Sujalkathait' }],
  creator: 'Sujal Kathait',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: 'https://get-shortly.vercel.app',
    siteName: 'Shortly',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-icon', sizes: '180x180', type: 'image/png' }],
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

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('shortly-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t}}catch(e){}})()`

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
