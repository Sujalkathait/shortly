import { hashPassword } from '../../shared/crypto.js'

/** Seed a demo user with 5 links and 23 distributed click records (idempotent). */
export async function seedDemoUser({ userRepo, linkRepo, clickRepo }) {
  const existing = await userRepo.findByEmail('demo@shortly.dev')
  if (existing) return existing

  const user = await userRepo.create({
    name: 'Demo User',
    email: 'demo@shortly.dev',
    passwordHash: hashPassword('demo-password-123'),
  })

  const seeds = [
    ['Portfolio', 'https://example.com/portfolio/case-studies', 'port', 'Work', [2, 1, 0]],
    ['Product launch', 'https://example.com/blog/new-release-notes', 'launch', 'Marketing', [3, 2, 1, 0]],
    ['GitHub', 'https://github.com', 'gh', 'Dev', [4, 2, 0]],
    ['Google', 'https://www.google.com', 'ggl', 'General', [6, 5, 4, 3, 2, 1, 0, 0]],
    ['Analytics spec', 'https://example.com/docs/analytics-api', 'spec', 'Docs', [5, 3, 2, 1, 0]],
  ]
  const browsers = ['Chrome', 'Safari', 'Firefox', 'Edge']
  const oses = ['Windows', 'macOS', 'iOS', 'Android']
  const refs = ['https://google.com', 'https://github.com', 'https://x.com', null]

  for (const [i, [title, url, code, label, daysAgo]] of seeds.entries()) {
    const link = await linkRepo.create({ userId: user.id, title, url, code, label })
    for (const [j, d] of daysAgo.entries()) {
      await clickRepo.recordSeeded({
        linkId: link.id,
        browser: browsers[(i + j) % 4],
        os: oses[(i + j) % 4],
        referrer: refs[(i + j) % 4],
        dayOffset: `-${d} days`,
        hourOffset: `-${(j * 3) % 20} hours`,
      })
    }
  }
  return user
}
