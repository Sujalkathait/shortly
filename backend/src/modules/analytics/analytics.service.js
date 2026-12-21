const referrerName = referrer => {
  if (!referrer) return 'Direct'
  try { return new URL(referrer).hostname.replace(/^www\./, '') } catch { return 'Direct' }
}

/** Application service computing trends, growth, and click breakdowns. */
export function createAnalyticsService({ linkRepo, clickRepo }) {
  return {
    async summary(userId, daysInput = 7) {
      const days = Math.max(1, Number(daysInput) || 7)
      const links = await linkRepo.listForUser(userId)
      const clicksInRange = await clickRepo.countForUserSince(userId, `-${days - 1} days`)
      return {
        totalUrls: links.length,
        totalClicks: links.reduce((s, l) => s + l.clicks, 0),
        clicksInRange,
      }
    },

    async detailed(userId, { daysInput, tzInput }) {
      const days = [7, 14, 30].includes(Number(daysInput)) ? Number(daysInput) : 7
      const since = `-${days - 1} days`
      const [links, rangeClicks, previousClicks, recentRows] = await Promise.all([
        linkRepo.listForUser(userId),
        clickRepo.listForUserSince(userId, since),
        clickRepo.countForUserBetween(userId, `-${days * 2 - 1} days`, since),
        clickRepo.listRecentForUser(userId, 10),
      ])

      const byDay = new Map()
      for (const c of rangeClicks) {
        const day = String(c.created_at).slice(0, 10)
        byDay.set(day, (byDay.get(day) || 0) + 1)
      }
      const trend = Array.from({ length: days }, (_, i) => {
        const d = new Date(Date.now() - (days - 1 - i) * 86_400_000)
        const day = d.toISOString().slice(0, 10)
        return { date: day, clicks: byDay.get(day) || 0 }
      })

      const breakdown = keyFn => {
        const map = new Map()
        for (const c of rangeClicks) map.set(keyFn(c), (map.get(keyFn(c)) || 0) + 1)
        return [...map.entries()]
          .map(([name, clicks]) => ({
            name,
            clicks,
            percent: rangeClicks.length ? Math.round((clicks / rangeClicks.length) * 100) : 0,
          }))
          .sort((a, b) => b.clicks - a.clicks)
      }

      const tzOffset = Math.max(-720, Math.min(840, Number(tzInput) || 0))
      const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, clicks: 0 }))
      const weekday = Array.from({ length: 7 }, (_, day) => ({ day, clicks: 0 }))
      for (const c of rangeClicks) {
        const raw = String(c.created_at).replace(' ', 'T').replace(/\+00(:00)?$/, 'Z')
        const d = new Date(new Date(raw.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(raw) ? raw : raw + 'Z').getTime() + tzOffset * 60000)
        hourly[d.getUTCHours()].clicks++
        weekday[d.getUTCDay()].clicks++
      }

      const totalClicks = links.reduce((s, l) => s + l.clicks, 0)
      const clicksInRange = rangeClicks.length
      const sortedLinks = [...links].sort((a, b) => b.clicks - a.clicks)

      return {
        days,
        totalUrls: links.length,
        totalClicks,
        clicksInRange,
        previousClicks,
        growthPercent: previousClicks
          ? Math.round(((clicksInRange - previousClicks) / previousClicks) * 100)
          : (clicksInRange ? 100 : 0),
        avgPerDay: Math.round((clicksInRange / days) * 10) / 10,
        bestDay: trend.reduce((a, b) => (b.clicks > a.clicks ? b : a), trend[0]),
        mostClicked: sortedLinks[0] || null,
        trend,
        topLinks: sortedLinks.slice(0, 5),
        recentClicks: recentRows.map(c => ({ ...c, referrer: referrerName(c.referrer) })),
        browsers: breakdown(c => `${c.browser} · ${c.os}`),
        browserOnly: breakdown(c => c.browser),
        operatingSystems: breakdown(c => c.os),
        referrers: breakdown(c => referrerName(c.referrer)),
        hourly,
        weekday,
      }
    },
  }
}
