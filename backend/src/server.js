import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { config } from './config.js'

export { createApp }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { server } = createApp()
  server.listen(config.port, () => console.log(`Shortly API running at http://localhost:${config.port}`))
}
