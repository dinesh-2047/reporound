import type { Challenge, Check } from '@/types'
import { parseCases } from '../../../challenges/cases.mjs'

export { parseCases }
export type PracticeCase = { name: string; input: string; expected: unknown }
export const casePath = 'test-cases.json'
export function publicCases(tests: Check[]): PracticeCase[] {
  return tests.map(({ name, expression, expected }) => ({ name, input: expression, expected }))
}
export function printCases(cases: PracticeCase[]) {
  return JSON.stringify(cases, null, 2) + '\n'
}
// Supply the file to old saved revisions as well as new challenges.
// User edits live in the session delta, never in the challenge template.
export function withCases(c: Challenge): Challenge {
  return {
    ...c,
    files: { ...c.files, [casePath]: printCases(publicCases(c.tests)) },
    locked: c.locked.filter((p) => p !== casePath),
  }
}
