import { proxyToBackend } from '@/lib/backendProxy'

export const dynamic = 'force-dynamic'

export const GET = req => proxyToBackend(req, '/graphql')
export const POST = req => proxyToBackend(req, '/graphql')
export const OPTIONS = req => proxyToBackend(req, '/graphql')
