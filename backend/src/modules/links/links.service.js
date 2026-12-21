import { ConflictError, NotFoundError } from '../../shared/errors.js'
import { randomCode } from '../../shared/crypto.js'
import { assertValidAlias, assertValidHttpUrl, safeCsvCell, titleFromUrl } from '../../shared/validate.js'

/** Application service for shortening, listing, deleting, and exporting links. */
export function createLinksService({ linkRepo, cache, webhookService }) {
  return {
    listForUser: userId => linkRepo.listForUser(userId),

    findByCodeForUser: (userId, code) => linkRepo.findByCodeForUser(userId, String(code || '')),

    async createLink(userId, { url, alias, title, label }) {
      const target = assertValidHttpUrl(url)
      let code
      if (alias) {
        code = assertValidAlias(alias)
        if (await linkRepo.findByCode(code)) {
          throw new ConflictError(`Alias “${code}” is already taken. Try another.`)
        }
      } else {
        do { code = randomCode() } while (await linkRepo.findByCode(code))
      }

      const created = await linkRepo.create({
        userId,
        title: title ? String(title).slice(0, 80) : titleFromUrl(target.href),
        url: target.href,
        code,
        label: label ? String(label).slice(0, 40) : 'General',
      })
      webhookService?.emit(userId, 'link.created', {
        id: created.id,
        title: created.title,
        code: created.code,
        url: created.url,
        label: created.label,
      }).catch(() => {})
      return created
    },

    async deleteLink(userId, linkId) {
      const existing = await linkRepo.findByIdForUser(linkId, userId)
      if (!existing) throw new NotFoundError('Link not found.')
      await linkRepo.deleteForUser(linkId, userId)
      await cache.del(`link:${existing.code.toLowerCase()}`)
      return { message: 'Link deleted.' }
    },

    async exportCsv(userId) {
      const links = await linkRepo.listForUser(userId)
      const rows = [
        ['Title', 'Short code', 'Original URL', 'Clicks', 'Created', 'Label'],
        ...links.map(l => [l.title, l.code, l.url, l.clicks, l.createdAt, l.label]),
      ]
      return rows.map(r => r.map(safeCsvCell).join(',')).join('\n')
    },
  }
}
