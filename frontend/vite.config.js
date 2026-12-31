import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { RESERVED_APP_PATHS, proxyNodeRequest } from './src/lib/proxyCore.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

function shortlyProxyPlugin(env) {
  const attach = middlewares => {
    middlewares.use((req, res, next) => {
      const url = new URL(req.url || '/', 'http://localhost')
      const pathname = url.pathname

      if (pathname.startsWith('/api/')) {
        return proxyNodeRequest(req, res, `${pathname}${url.search}`, env)
      }

      const trimmed = pathname.slice(1)
      if (
        req.method === 'GET' &&
        trimmed &&
        !trimmed.includes('/') &&
        !trimmed.includes('.') &&
        !trimmed.startsWith('@') &&
        !RESERVED_APP_PATHS.has(trimmed.toLowerCase()) &&
        /^[A-Za-z0-9_-]{3,64}$/.test(trimmed)
      ) {
        return proxyNodeRequest(req, res, `${pathname}${url.search}`, env)
      }

      if (pathname === '/login' || pathname === '/signup') {
        req.url = '/'
      }

      next()
    })
  }

  return {
    name: 'shortly-backend-proxy',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, __dirname, ''), ...process.env }

  return {
    plugins: [react(), shortlyProxyPlugin(env)],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('/react-dom/') || id.includes('/react/')) return 'vendor-react'
            if (id.includes('/motion/')) return 'vendor-motion'
            if (id.includes('/zod/') || id.includes('/react-hook-form/') || id.includes('/@hookform/')) return 'vendor-forms'
            if (id.includes('/react-toastify/')) return 'vendor-toast'
          },
        },
      },
    },
  }
})
