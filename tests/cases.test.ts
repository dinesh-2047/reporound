import { it, expect } from 'vitest'
import { templates } from '../src/services/catalog'
import { publicCases, casePath, printCases, parseCases } from '../src/lib/evaluation/cases'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import os from 'node:os'

it('includes every public check in the editable file in every bundled exercise', () => {
  for (const c of templates) {
    expect(c.locked).not.toContain(casePath)
    const initial = publicCases(c.tests)
    expect(parseCases(c.files[casePath], initial)).toEqual({ cases: initial, custom: [], error: '' })
    expect(initial.map((t) => t.name)).toEqual(c.tests.map((t) => t.name))
    expect(initial.map((t) => t.expected)).toEqual(c.tests.map((t) => t.expected))
  }
})
it('identifies changes and rejects invalid files without executing input', () => {
  const originals = [{ name: 'a', input: 'm.f(2)', expected: 0 }]
  const edited = { ...originals[0], expected: false }
  const extra = { name: 'b', input: 'unresolved()', expected: null }
  expect(parseCases(printCases([edited, extra]), originals).custom).toEqual([edited, extra])
  expect(parseCases('[]', originals).custom).toEqual([])
  for (const value of [
    undefined,
    '[',
    '{}',
    '[{}]',
    printCases([edited, edited]),
    '[{"name":"ok","input":"1"}]',
  ]) {
    expect(parseCases(value, originals).error).toBeTruthy()
  }
})
// Use only fixed local fixtures in this runner test.
it('keeps terminal custom results separate even for a matching graded name and syntax errors', () => {
  const c = templates.find((t) => t.slug === 'shipping-rates')!
  const dir = mkdtempSync(path.join(os.tmpdir(), 'rr-tests-'))
  try {
    for (const [p, body] of Object.entries(c.files)) {
      mkdirSync(path.dirname(path.join(dir, p)), { recursive: true })
      writeFileSync(path.join(dir, p), body)
    }
    const custom = [
      { name: 'First 500 g', input: 'm.shipping(500)', expected: 650 },
      { name: 'Syntax', input: 'm.shipping(', expected: 5 },
      { name: 'Another', input: 'await Promise.resolve(m.shipping(750))', expected: 650 },
    ]
    writeFileSync(path.join(dir, casePath), printCases(custom))
    const run = (args: string[], env = {}) =>
      spawnSync(process.execPath, ['checks.mjs', ...args], {
        cwd: dir,
        timeout: 8000,
        encoding: 'utf8',
        env: { ...process.env, ...env },
      })
    const graded = run([], { RR_GRADED_ONLY: '1' })
    expect(graded.stdout).not.toContain('Custom cases')
    const original = readFileSync(path.join(dir, 'rr-results.json'), 'utf8')
    expect(JSON.parse(original)[0].status).toBe('failed')
    const extra = run(['--custom-only'])
    expect(extra.stdout).toContain('Custom cases')
    expect(
      JSON.parse(readFileSync(path.join(dir, '.rr-custom.json'), 'utf8')).map(
        (r: { status: string }) => r.status,
      ),
    ).toEqual(['passed', 'failed', 'passed'])
    expect(readFileSync(path.join(dir, 'rr-results.json'), 'utf8')).toEqual(original)
    expect(run([]).stdout).toContain('Custom cases')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
