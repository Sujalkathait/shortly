import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  outputFileTracingRoot: __dirname,
  webpack(config, { isServer }) {
    if (!isServer) {
      config.resolve.alias.process = resolve(
        __dirname,
        'node_modules/next/dist/compiled/process/browser.js',
      )
    }
    return config
  },
}

export default nextConfig
