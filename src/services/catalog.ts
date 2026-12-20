import { withCases } from '@/lib/evaluation/cases'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import type { Challenge, Files, Example } from '@/types'
import { suite } from '@/lib/evaluation'
const root = path.join(process.cwd(), 'challenges')
export const runner =
  readFileSync(path.join(root, 'cases.mjs'), 'utf8').replace(
    'export function parseCases',
    'function parseCases',
  ) +
  '\n' +
  readFileSync(path.join(root, 'runner.mjs'), 'utf8')
function read(dir: string, prefix = '', files: Files = {}) {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, d.name)
    if (d.isDirectory()) read(p, prefix + d.name + '/', files)
    else if (d.isFile()) files[prefix + d.name] = readFileSync(p, 'utf8')
  }
  return files
}
export function load(slug: string) {
  const dir = path.join(root, slug)
  const c: Challenge = JSON.parse(readFileSync(path.join(dir, 'challenge.json'), 'utf8'))
  c.files = read(path.join(dir, 'starter'))
  return prepare(c)
}
// Regenerate the local runner when opening revisions seeded before editable cases.
export function prepare(c: Challenge) {
  const next = withCases(c)
  next.files['checks.mjs'] = suite(next, runner)
  return next
}
export const templates = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => load(d.name))

// Match public checks in previously seeded versions without changing saved attempts.
export function examplesFor(c: Challenge): Example[] {
  const original = templates.find(
    (t) => t.slug === c.slug && t.version === c.version && c.files[c.entry] === t.files[t.entry],
  )
  const annotated = c.tests.flatMap((test) => {
    const sample =
      test.example ??
      original?.tests.find(
        (t) =>
          t.name === test.name &&
          t.expression === test.expression &&
          JSON.stringify(t.expected) === JSON.stringify(test.expected),
      )?.example
    return sample ? [{ ...sample, name: test.name, expected: test.expected }] : []
  })
  if (annotated.length) return annotated.sort((a, b) => a.order - b.order).slice(0, 6)
  return c.tests
    .filter((t) => t.requirement > 0)
    .slice(0, 3)
    .map((t, order) => ({
      name: t.name,
      order,
      input: t.expression,
      expected: t.expected,
      note: c.requirements[t.requirement - 1],
    }))
}
