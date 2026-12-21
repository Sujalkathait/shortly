import { useEffect, useState } from 'react'
import { api } from '../services/api.js'

// Fetches real analytics from the backend API for the selected date range.
export function useAnalytics(range, links) {
  const [result, setResult] = useState({ key: '', data: null, error: '' })
  const key = `${range}:${links.length}:${links.reduce((sum, link) => sum + link.clicks, 0)}`
  useEffect(() => {
    let live = true
    api.analytics(parseInt(range))
      .then(data => { if (live) setResult({ key, data, error: '' }) })
      .catch(error => { if (live) setResult({ key, data: null, error: error.message || 'Could not load analytics.' }) })
    return () => { live = false }
  }, [range, links, key])
  const current = result.key === key ? result : null
  return { data: current?.data || null, error: current?.error || '', loading: !current }
}
