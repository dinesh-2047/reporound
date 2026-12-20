import type { Files } from '@/types'
import { diffLines, createTwoFilesPatch } from 'diff'
export function safePath(p: string) {
  return (
    p.length <= 180 &&
    p
      .split('/')
      .every(
        (x) =>
          /^[a-zA-Z0-9_][a-zA-Z0-9_. -]*$/.test(x) &&
          !['node_modules', 'constructor', 'prototype', '__proto__', 'dist', 'coverage'].includes(x),
      ) &&
    !/\.(env|pem|key|pfx|p12)$/i.test(p)
  )
}
export function changes(a: Files, b: Files) {
  return Object.fromEntries(
    [...new Set([...Object.keys(a), ...Object.keys(b)])]
      .filter((p) => a[p] !== b[p])
      .map((p) => [p, b[p] ?? null]),
  )
}
export function apply(a: Files, d: Record<string, string | null>) {
  const b = { ...a }
  for (const [p, v] of Object.entries(d))
    if (safePath(p)) {
      if (v === null) delete b[p]
      else b[p] = v
    }
  return b
}
export function stats(a: Files, b: Files) {
  return Object.keys(changes(a, b)).map((path) => {
    const d = diffLines(a[path] || '', b[path] || '')
    return {
      path,
      added: d.reduce((n, c) => n + (c.added ? c.count : 0), 0),
      removed: d.reduce((n, c) => n + (c.removed ? c.count : 0), 0),
    }
  })
}
export function patch(a: Files, b: Files) {
  return Object.keys(changes(a, b))
    .map((p) =>
      createTwoFilesPatch(
        p in a ? 'a/' + p : '/dev/null',
        p in b ? 'b/' + p : '/dev/null',
        a[p] || '',
        b[p] || '',
      ),
    )
    .join('\n')
}
export function download(name: string, data: Blob | string) {
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob([data]) : data)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export function redact(s: string) {
  return s
    .replace(
      /(password|token|authorization|secret|api[_-]?key|bearer|cookie)\b["']?\s*[:= ]+[^\n]*/gi,
      '$1 [redacted]',
    )
    .replace(
      /(?:gh[pousr]_|github_pat_|sk-|AKIA)[\w-]{10,}|eyJ[\w-]+\.[\w-]+\.[\w-]+|\w+:\/\/[^\s/]+:[^\s/]+@/g,
      '[redacted]',
    )
}
