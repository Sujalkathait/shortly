import { json } from '../../http/helpers.js'

/** HTTP controller for /api/analytics. */
export function createAnalyticsRoutes({ analyticsService }) {
  return async function handleAnalyticsRoutes(req, res, path, auth, url) {
    if (path === '/api/analytics' && req.method === 'GET') {
      const data = await analyticsService.detailed(auth.user.id, {
        daysInput: url.searchParams.get('days'),
        tzInput: url.searchParams.get('tz'),
      })
      json(res, 200, data)
      return true
    }
    return false
  }
}
