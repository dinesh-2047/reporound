import { z } from 'zod'
import type { Challenge, Identity, Report } from '@/types'
import { get, put, list } from '@/lib/database'
import { draft, slug } from './validation'
import { templates, prepare } from './catalog'
export async function catalog() {
  const map = new Map(templates.map((c) => [c.slug, c]))
  for (const c of await list<Challenge>('Challenge')) map.set(c.slug, prepare(c))
  return [...map.values()]
}
export async function version(slug: string, v: number) {
  const c =
    (await get<Challenge>('ChallengeVersion', slug + '@' + v)) ??
    templates.find((c) => c.slug === slug && c.version === v)
  if (!c) throw Error('Missing revision')
  return prepare(c)
}
export async function manage(data: Record<string, unknown>, admin: Identity) {
  const page = z.number().int().nonnegative().default(0).parse(data.page)
  switch (data.op) {
    case 'admin':
      return {
        items: await catalog(),
        users: await list<Identity>('User', undefined, 40, page * 40),
        reports: await list<Report>('Submission', undefined, 40, page * 40),
      }
    case 'versions':
      return list<Challenge>('ChallengeVersion', slug.parse(data.slug), 20)
    case 'role': {
      const id = z.string().max(150).parse(data.user)
      const user = await get<Identity>('User', id)
      if (!user || id === admin.id || user.guest) throw Error('Choose another OAuth user')
      await put(
        'User',
        id,
        { ...user, role: z.enum(['USER', 'ADMIN', 'CONTRIBUTOR']).parse(data.role) },
        id,
      )
      return { ok: true }
    }
    case 'validate':
    case 'publish':
    case 'delete': {
      const c = prepare(draft.parse(data.item))
      const pkg = JSON.parse(c.files['package.json'])
      if (!pkg.scripts?.test || !pkg.scripts?.start)
        throw Error('Include scripts.test and scripts.start')
      c.locked = [...new Set([...c.locked, 'package.json', 'checks.mjs'])]
      if (data.op === 'validate') return c
      const old = (await catalog()).find((x) => x.slug === c.slug)
      if (old && old.version !== c.version) throw Error('Refresh before editing a newer version')
      if (data.op === 'delete') {
        c.published = false
        c.title = '[Archived] ' + c.title
      }
      if (old) await put('ChallengeVersion', c.slug + '@' + old.version, old, c.slug)
      c.version = (old?.version || 0) + 1
      const id = c.slug + '@' + c.version
      await put('Repository', id, c.files, c.slug)
      await put('TestCase', id, c.tests, c.slug)
      await put('ChallengeVersion', id, c, c.slug)
      await put('Challenge', c.slug, c)
      return c
    }
    default:
      throw Error('Unknown action')
  }
}
