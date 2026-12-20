import type { Files, EventRow } from '@/types'
import { redact } from '@/utils/files'
export function edit(a: string, b: string): [number, number, string] {
  let start = 0,
    end = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  )
    end++
  return [start, a.length - end, b.slice(start, b.length - end)]
}
export function track(a: Files, b: Files): EventRow[] {
  const rows: EventRow[] = []
  for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[p] === b[p]) continue
    rows.push({
      at: Date.now(),
      file: p,
      kind: !(p in b) ? 'Delete' : p in a ? 'Edit' : 'Create',
      change: edit(redact(a[p] || ''), redact(b[p] || '')),
    })
  }
  return rows
}
export function replay(base: Files, rows: EventRow[], index: number) {
  let files = { ...base },
    current = ''
  for (const e of rows.slice(0, index + 1)) {
    if (e.snapshot) files = { ...e.snapshot }
    if (!e.file) continue
    current = e.file
    if (e.kind === 'Delete') {
      delete files[current]
      continue
    }
    if (e.change) {
      const [from, to, value] = e.change,
        s = files[current] || ''
      files[current] = s.slice(0, from) + value + s.slice(to)
    }
  }
  return { files, current }
}
