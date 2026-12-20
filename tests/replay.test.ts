import { it, expect } from 'vitest'
import { track, replay } from '../src/features/replay/events'
import { templates } from '../src/services/catalog'
import { draft } from '../src/services/validation'
import { grade } from '../src/lib/evaluation'
it('replays inserts, replacements and deletion', () => {
  const a = { x: 'abcdef', y: 'remove' },
    b = { x: 'aBCDdef', z: 'hello' },
    rows = track(a, b)
  expect(replay(a, rows, rows.length - 1).files).toEqual(b)
})
it('validates all built-in challenges and handles duplicate rows', () => {
  for (const c of templates) {
    expect(draft.safeParse(c).success).toBe(true)
    const pass = { name: c.tests[0].name, status: 'passed' as const, duration: 1 }
    expect(grade(c.tests, [pass, pass]).score).toBe(grade(c.tests, [pass]).score)
  }
})
