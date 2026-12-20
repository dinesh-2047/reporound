import { templates } from '../src/services/catalog'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
for (const c of templates) {
  const dir = path.join('.data', 'starters', c.slug)
  for (const [p, content] of Object.entries(c.files)) {
    const dest = path.join(dir, p)
    mkdirSync(path.dirname(dest), { recursive: true })
    writeFileSync(dest, content)
  }
  console.log('Exported', dir)
}
