// All prices are in cents.
const rates = {
  standard: 500,
  express: 900,
}

export function shipping(grams, method = 'standard') {
  if (grams < 0) return 0

  const base = rates[method] || rates.standard
  const extra = Math.floor(grams / 500)

  return base + extra * 150
}
