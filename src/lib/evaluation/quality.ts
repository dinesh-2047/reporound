import type { Challenge, Files, Result } from '@/types'
// Lint parses source without importing a candidate module or its configuration.
export async function review(c: Challenge, files: Files, rows: Result[], diagnostics: string[]) {
  const findings = [...diagnostics]
  if (/\.[cm]?js$/.test(c.entry)) {
    const { Linter } = await import('eslint-linter-browserify')
    const rules = {
      'no-debugger': 'error',
      'no-console': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-const-assign': 'error',
    } as const
    const messages = new Linter().verify(
      files[c.entry] || '',
      { languageOptions: { ecmaVersion: 'latest', sourceType: 'module' }, rules },
      { allowInlineConfig: false },
    )
    findings.push(...messages.map((m) => c.entry + ':' + m.line + ' ' + m.message))
  }
  const quality = c.tests.find((t) => t.group === 'Quality')
  return rows.map((r) =>
    quality?.name === r.name && findings.length
      ? { ...r, status: 'failed' as const, actual: false, error: findings.join('\n').slice(0, 1200) }
      : r,
  )
}
