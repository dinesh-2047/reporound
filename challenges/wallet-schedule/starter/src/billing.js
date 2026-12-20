export function settle(balance, plans, today) {
  const charges = []
  const updated = plans.map((plan) => {
    if (plan.due >= today) return plan
    if (balance >= plan.cents) {
      balance -= plan.cents
      charges.push({ id: plan.id, day: today, cents: plan.cents })
    }
    return { ...plan, due: today + plan.every }
  })
  return { balance, plans: updated, charges }
}
