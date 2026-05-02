export function stripUndefined<T>(value: T): T {
  if (value === undefined) return value
  if (value === null) return value

  if (Array.isArray(value)) {
    const out = (value as any[])
      .map((v) => stripUndefined(v))
      .filter((v) => v !== undefined)
    return out as any as T
  }

  if (typeof value === 'object') {
    const obj = value as any
    const proto = Object.getPrototypeOf(obj)
    if (proto !== Object.prototype && proto !== null) return value

    const out: any = {}
    for (const [k, v] of Object.entries(obj)) {
      const next = stripUndefined(v as any)
      if (next !== undefined) out[k] = next
    }
    return out as T
  }

  return value
}
