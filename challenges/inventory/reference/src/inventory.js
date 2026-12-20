export function inventory(stock, now = Date.now) {
  const holds = new Map()
  function expire() {
    for (const [id, h] of holds) {
      if (h.until <= now()) release(id)
    }
  }
  function release(id) {
    const h = holds.get(id)
    if (!h) return false
    stock += h.units
    holds.delete(id)
    return true
  }
  async function reserve(id, units, ttl = 1000) {
    expire()
    if (holds.has(id)) return holds.get(id).units === units
    if (!Number.isInteger(units) || units <= 0 || ttl <= 0 || units > stock) return false
    stock -= units
    holds.set(id, { units, until: now() + ttl })
    return true
  }
  return { reserve, release, available() { expire(); return stock } }
}
