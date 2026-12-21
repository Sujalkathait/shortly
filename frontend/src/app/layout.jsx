import './globals.css'

export const metadata = {
  title: 'Shortly — URL Shortener & Click Analytics',
  description: 'Shorten links, manage custom aliases, and track click analytics.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark">
      <body>{children}</body>
    </html>
  )
}
