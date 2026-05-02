export function normalizeKeyword(s: string) {
  return s.trim().toLowerCase()
}

export function buildKeywords(title: string, ingredients: string[]) {
  const raw = [title, ...ingredients]
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()

  const tokens = raw
    .split(' ')
    .map((t) => normalizeKeyword(t))
    .filter(Boolean)

  return Array.from(new Set(tokens)).slice(0, 30)
}

