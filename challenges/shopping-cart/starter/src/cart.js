// Prices are in cents. The calling UI keeps a copy of the original cart.
export function update(cart, sku, qty) {
  return cart.map(item =>
    item.sku === sku ? { ...item, qty: item.qty + qty } : item
  )
}

export function total(cart, discount = 0) {
  const sum = cart.reduce((n, item) => n + item.price, 0)
  return Math.round(sum - discount)
}
