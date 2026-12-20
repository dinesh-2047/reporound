export function settle(balance, plans, today) {
  if (plans.some((p) => !Number.isSafeInteger(p.cents) || p.cents <= 0 || !(p.every > 0))) {
    throw new RangeError('Plan amounts and intervals must be positive')
  }
  const updated = plans.map((plan) => ({ ...plan }))
  const charges = []
  while (true) {
    let next
    for (const plan of updated) {
      if (plan.paused || plan.due > today || plan.cents > balance) continue
      if (!next || plan.due < next.due) next = plan
    }
    if (!next) break
    balance -= next.cents
    charges.push({ id: next.id, day: next.due, cents: next.cents })
    next.due += next.every
  }
  return { balance, plans: updated, charges }
}
