import { templates, runner } from '@/services/catalog'
export function GET() {
  const c = templates.find((x) => x.slug === 'shopping-cart')!
  return Response.json({ c: { ...c, explanation: '', hints: c.hints.slice(0, 1) }, runner })
}
