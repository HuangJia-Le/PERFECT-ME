export function getCurrentPageFullPath() {
  const pages = getCurrentPages() as any[]
  const cur = pages[pages.length - 1]
  const route = typeof cur?.route === 'string' && cur.route ? `/${cur.route}` : ''
  const options = (cur?.options || {}) as Record<string, unknown>
  const keys = Object.keys(options)
  if (!route) return ''
  if (keys.length === 0) return route

  const qs = keys
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(options[k] ?? ''))}`)
    .join('&')
  return `${route}?${qs}`
}
