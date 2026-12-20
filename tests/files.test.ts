import { it, expect } from 'vitest'
import { changes, apply, safePath } from '../src/utils/files'
it('restores edits and deletions', () => {
  const a = { 'b.js': 'x' },
    b = { 'src/file.ts': 'y' }
  expect(apply(a, changes(a, b))).toEqual(b)
})
it('rejects invalid paths', () => {
  for (const p of ['../a', '/a', 'src/../p', '__proto__', 'a/.env', 'C:\\a'])
    expect(safePath(p)).toBe(false)
})
