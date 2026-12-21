import { createHmac } from 'node:crypto'
import { newToken } from '../../shared/crypto.js'
import { NotFoundError, ValidationError } from '../../shared/errors.js'
import { assertValidHttpUrl } from '../../shared/validate.js'

const ALLOWED_EVENTS = new Set(['link.created', 'click.recorded'])
const MAX_WEBHOOKS_PER_USER = 5

/**
 * Push-based Webhook service (event-driven, replaces polling).
 * Validates target URLs against SSRF, signs payloads with HMAC-SHA256,
 * and delivers fail-open with a 5s timeout so redirects are never blocked.
 */
export function createWebhookService({ webhookRepo, fetchImpl = fetch }) {
  function normalizeEvents(events) {
    if (!events) return [...ALLOWED_EVENTS]
    const list = (Array.isArray(events) ? events : String(events).split(','))
      .map(e => String(e).trim())
      .filter(e => ALLOWED_EVENTS.has(e))
    if (!list.length) {
      throw new ValidationError('Select at least one event: link.created or click.recorded.')
    }
    return [...new Set(list)]
  }

  return {
    listForUser: async userId => {
      const rows = await webhookRepo.listForUser(userId)
      return rows.map(r => ({
        id: r.id,
        url: r.url,
        events: String(r.events || '').split(',').filter(Boolean),
        createdAt: r.created_at,
      }))
    },

    async register(userId, { url, events }) {
      const target = assertValidHttpUrl(url)
      if ((await webhookRepo.countForUser(userId)) >= MAX_WEBHOOKS_PER_USER) {
        throw new ValidationError(`You can add up to ${MAX_WEBHOOKS_PER_USER} webhooks per account.`)
      }
      const eventList = normalizeEvents(events)
      const secret = `whsec_${newToken()}`
      const created = await webhookRepo.create({
        userId,
        url: target.href,
        secret,
        events: eventList.join(','),
      })
      return {
        webhook: {
          id: created.id,
          url: created.url,
          events: eventList,
          createdAt: created.created_at,
        },
        secret, // returned once on creation
      }
    },

    async remove(userId, id) {
      const existing = await webhookRepo.findByIdForUser(id, userId)
      if (!existing) throw new NotFoundError('Webhook not found.')
      await webhookRepo.deleteForUser(id, userId)
      return { message: 'Webhook deleted.' }
    },

    async emit(userId, event, data) {
      if (!ALLOWED_EVENTS.has(event)) return
      let targets
      try { targets = await webhookRepo.listTargetsForUser(userId) } catch { return }
      const matching = targets.filter(t => String(t.events || '').split(',').includes(event))
      if (!matching.length) return

      const timestamp = new Date().toISOString()
      const payload = JSON.stringify({ event, timestamp, data })

      await Promise.allSettled(matching.map(async target => {
        try {
          const signature = createHmac('sha256', target.secret)
            .update(`${timestamp}.${payload}`)
            .digest('hex')
          await fetchImpl(target.url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Shortly-Event': event,
              'X-Shortly-Timestamp': timestamp,
              'X-Shortly-Signature': `sha256=${signature}`,
            },
            body: payload,
            redirect: 'manual',
            signal: AbortSignal.timeout(5000),
          })
        } catch {
          // Fail-open: never break link creation or redirect on a slow/dead webhook receiver.
        }
      }))
    },
  }
}
