export default function manifest() {
  return {
    name: 'Shortly — URL Shortener & Click Analytics',
    short_name: 'Shortly',
    description:
      'Create clean short links, custom aliases, and track real clicks by browser, device, referrer, and time.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b1120',
    theme_color: '#0f766e',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  }
}
