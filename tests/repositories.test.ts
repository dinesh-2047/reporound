import { it, expect } from 'vitest'
import { examplesFor, templates } from '../src/services/catalog'
import { grade } from '../src/lib/evaluation'
import { mkdirSync, writeFileSync, copyFileSync, rmSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
// Only reviewed, bundled fixtures are executed here. No database or user code is loaded.
for (const c of templates)
  it(
    c.slug + ' fails first and passes after repair',
    () => {
      const dir = path.resolve('.data', 'validate', c.slug)
      try {
        for (const [p, v] of Object.entries(c.files)) {
          mkdirSync(path.dirname(path.join(dir, p)), { recursive: true })
          writeFileSync(path.join(dir, p), v)
        }
        for (const solved of [false, true]) {
          if (solved)
            copyFileSync(path.join('challenges', c.slug, 'reference', c.entry), path.join(dir, c.entry))
          const out = spawnSync(process.execPath, ['checks.mjs'], {
            cwd: dir,
            encoding: 'utf8',
            timeout: 12000,
          })
          expect(out.status, out.stderr + out.stdout).toBe(solved ? 0 : 1)
          const { results, score } = grade(
            c.tests,
            JSON.parse(readFileSync(path.join(dir, 'rr-results.json'), 'utf8')),
          )
          expect(results.length).toBeGreaterThanOrEqual(10)
          expect(score === 100).toBe(solved)
          const examples = examplesFor(c)
          expect(examples).toHaveLength(3)
          for (const ex of examples) {
            const row = results.find((r) => r.name === ex.name)
            expect(row?.actual, c.slug + ' ' + ex.name).toEqual(solved ? ex.expected : ex.starter)
          }
          console.log(
            c.slug,
            solved ? 'reference' : 'starter',
            results.filter((x) => x.status === 'passed').length + '/' + results.length,
          )
        }
      } finally {
        rmSync(dir, { force: true, recursive: true })
      }
    },
    30000,
  )
