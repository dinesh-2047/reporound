import { it, expect } from 'vitest'
import { templates } from '../src/services/catalog'
import { review } from '../src/lib/evaluation/quality'
import { readFileSync } from 'node:fs'
import { context } from '../src/lib/ai/mentor'
import type { Result, Session } from '../src/types'
it('runs browser ESLint rules against each reference', async () => {
  for (const c of templates) {
    const source = readFileSync('challenges/' + c.slug + '/reference/' + c.entry, 'utf8')
    const rows: Result[] = c.tests.map((t) => ({ name: t.name, status: 'passed', duration: 0 }))
    const clean = await review(c, { [c.entry]: source }, rows, [])
    expect(
      clean.every((t) => t.status === 'passed'),
      c.slug,
    ).toBe(true)
    const dirty = await review(c, { [c.entry]: source + '\ndebugger;' }, rows, [])
    expect(dirty.some((t) => t.status === 'failed')).toBe(true)
  }
})
it('selects related files without revealing the development answer', () => {
  const c = templates[0],
    s = { delta: {}, results: [], hints: 0 } as unknown as Session
  const prompt = context(c, s, c.entry, '', 'token=private-value')
  expect(prompt).toContain(c.entry)
  expect(prompt).not.toContain('private-value')
  expect(prompt).not.toContain(c.explanation)
})
