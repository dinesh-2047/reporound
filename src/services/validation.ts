import { z } from 'zod'
import { safePath } from '@/utils/files'
const path = z.string().refine(safePath)
const str = z.string().trim().min(1).max(500)
export const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{1,59}$/)
export const files = z
  .record(path, z.string().max(100000))
  .refine((f) => Object.keys(f).length <= 150 && JSON.stringify(f).length <= 500000)
export const result = z.object({
  name: str,
  status: z.enum(['passed', 'failed', 'skipped']),
  duration: z.number().min(0).max(90000),
  actual: z
    .json()
    .refine((v) => JSON.stringify(v).length < 6000)
    .optional(),
  error: z.string().max(1500).optional(),
})
export const snapshot = z.object({
  rev: z.number().int(),
  current: path,
  tabs: z.array(path).max(150),
  cursors: z.record(path, z.object({ lineNumber: z.number(), column: z.number() })),
  active: z.number().nonnegative(),
  delta: z.record(path, z.string().max(100000).nullable()),
  results: z.array(result).max(100),
  events: z
    .array(
      z.object({
        at: z.number(),
        kind: z.string().max(40),
        file: path.optional(),
        detail: z.string().max(200).optional(),
        change: z.tuple([z.number(), z.number(), z.string().max(100000)]).optional(),
        snapshot: files.optional(),
      }),
    )
    .max(200)
    .default([]),
})
export const question = z.object({
  mode: z.enum([
    'Chat',
    'Give hint',
    'Understand repository',
    'Explain code',
    'Explain error',
    'Programming syntax',
    'Debugging guidance',
  ]),
  path,
  q: z.string().trim().min(1).max(4000),
  code: z.string().max(3500).optional(),
  includeContext: z.boolean().default(true),
  selected: z.string().max(3000),
  errors: z.string().max(1500),
})
const test = z.object({
  example: z
    .object({
      input: z.string().min(1).max(1000),
      note: str,
      order: z.number().int().min(0),
      starter: z.json().optional(),
    })
    .optional(),
  name: str,
  requirement: z.number().int().nonnegative(),
  group: z.enum(['Core', 'Edge', 'Quality', 'Regression', 'Maintenance']),
  expression: z.string().min(1).max(6000),
  expected: z.json(),
  weight: z.number().positive().max(500).optional(),
})
export const draft = z
  .object({
    slug,
    title: str,
    description: z.string().min(5).max(3000),
    difficulty: z.enum(['Easy', 'Medium', 'Hard', 'Advanced']),
    category: z.array(str).min(1),
    stack: z.array(str).min(1),
    requirements: z.array(str).min(1),
    minutes: z.number().int().min(1).max(240),
    hints: z.array(str).length(3),
    explanation: z.string().max(4000),
    entry: path,
    locked: z.array(path),
    files,
    tests: z.array(test).min(5).max(100),
    install: z.string().regex(/^(npm (install|ci)( --[\w-]+)*)?$/),
    test: z.string().regex(/^npm (test|run [\w-]+)$/),
    start: z.string().regex(/^(npm (start|run [\w-]+)|node [\w./-]+)$/),
    allowAI: z.boolean(),
    published: z.boolean(),
    version: z.number().int().nonnegative(),
  })
  .refine(
    (c) =>
      c.entry in c.files &&
      'package.json' in c.files &&
      new Set(c.tests.map((t) => t.group)).size === 5 &&
      new Set(c.tests.map((t) => t.name)).size === c.tests.length &&
      c.tests.every((t) => t.requirement <= c.requirements.length),
    'Check entry, package.json, five scoring groups, unique checks and requirement numbers',
  )
