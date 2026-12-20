export function update(cart, sku, qty) {
  if (!Number.isInteger(qty) || qty < 0) return cart
  if (qty === 0) return cart.filter(item => item.sku !== sku)
  return cart.map(item => item.sku === sku ? { ...item, qty } : item)
}

export function total(cart, discount = 0) {
  const sum = cart.reduce((n, item) => n + item.price * item.qty, 0)
  return Math.round(sum * (100 - Math.max(0, Math.min(100, discount))) / 100)
}
