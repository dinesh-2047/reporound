const rates = { standard: 500, express: 900 }

export function shipping(grams, method = 'standard') {
  if (!Number.isSafeInteger(grams) || grams <= 0) return 0
  if (method !== 'standard' && method !== 'express') return 0
  const extra = Math.ceil(grams / 500) - 1
  return rates[method] + extra * 150
}
