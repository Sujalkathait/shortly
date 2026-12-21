import { createServer } from 'node:http'
import { config } from './config.js'
import { createDb } from './db/index.js'
import { createCache } from './cache/index.js'
import { createRateLimiter } from './http/helpers.js'
import { createRouter } from './http/router.js'
import { createUserRepository } from './modules/account/user.repository.js'
import { createAccountService } from './modules/account/account.service.js'
import { createAccountRoutes } from './modules/account/account.routes.js'
import { createAuthRepository } from './modules/auth/auth.repository.js'
import { createAuthService } from './modules/auth/auth.service.js'
import { createAuthRoutes } from './modules/auth/auth.routes.js'
import { createLinkRepository } from './modules/links/link.repository.js'
import { createLinksService } from './modules/links/links.service.js'
import { createLinksRoutes } from './modules/links/links.routes.js'
import { createRedirectRoutes } from './modules/links/redirect.routes.js'
import { createClickRepository } from './modules/analytics/click.repository.js'
import { createAnalyticsService } from './modules/analytics/analytics.service.js'
import { createAnalyticsRoutes } from './modules/analytics/analytics.routes.js'
import { createWebhookRepository } from './modules/webhooks/webhook.repository.js'
import { createWebhookService } from './modules/webhooks/webhook.service.js'
import { createWebhookRoutes } from './modules/webhooks/webhook.routes.js'
import { createGraphqlHandler } from './modules/graphql/graphql.handler.js'

/**
 * Composition root (Dependency Inversion):
 * Wires concrete DB/cache adapters -> repositories -> services -> HTTP handlers.
 */
export function createApp({ dbPath, cache: customCache } = {}) {
  const db = createDb({ dbPath })
  const ready = db.init()
  const cache = customCache || createCache()

  const userRepo = createUserRepository(db)
  const authRepo = createAuthRepository(db)
  const linkRepo = createLinkRepository(db, config.baseUrl)
  const clickRepo = createClickRepository(db)
  const webhookRepo = createWebhookRepository(db)

  const webhookService = createWebhookService({ webhookRepo })
  const authService = createAuthService({
    userRepo,
    authRepo,
    isProduction: config.isProduction,
  })
  const accountService = createAccountService({ userRepo, authRepo, linkRepo, cache })
  const linksService = createLinksService({ linkRepo, cache, webhookService })
  const analyticsService = createAnalyticsService({ linkRepo, clickRepo })

  const handler = createRouter({
    db,
    cache,
    ready,
    corsOrigin: config.corsOrigin,
    authService,
    authRoutes: createAuthRoutes({ authService, rateLimited: createRateLimiter() }),
    protectedRoutes: [
      createAccountRoutes({ accountService }),
      createLinksRoutes({ linksService }),
      createAnalyticsRoutes({ analyticsService }),
      createWebhookRoutes({ webhookService }),
    ],
    redirectRoutes: createRedirectRoutes({ linkRepo, clickRepo, cache, webhookService }),
    graphqlHandler: createGraphqlHandler({ authService, accountService, linksService, analyticsService }),
  })

  const server = createServer(handler)
  return { server, handler, db, cache, ready }
}
