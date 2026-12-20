import { casePath, publicCases, type PracticeCase } from './cases'
import type { Challenge, Check, Files, Result } from '@/types'
import type { Runtime } from '@/lib/webcontainer/runtime'
export const points = { Core: 60, Edge: 15, Regression: 10, Quality: 10, Maintenance: 5 }
export function marks(test: Check, all: Check[]) {
  return (
    (points[test.group] * (test.weight || 1)) /
    all.filter((t) => t.group === test.group).reduce((sum, t) => sum + (t.weight || 1), 0)
  )
}
export function grade(tests: Check[], results: Result[]) {
  const rows = tests.map(
    (t) =>
      results.find((r) => r.name === t.name) || {
        name: t.name,
        status: 'skipped' as const,
        duration: 0,
      },
  )
  const score = rows.reduce((n, r, i) => n + (r.status === 'passed' ? marks(tests[i], tests) : 0), 0)
  return {
    results: rows,
    score: Math.round(score * 100) / 100,
    solved: rows.every((r) => r.status === 'passed'),
  }
}
// Build runner source only. User expressions never run on the application server.
export function suite(c: Challenge, runner: string, worker = false, practice?: PracticeCase[]) {
  const tests = c.tests.map(
    (t) => `[${JSON.stringify(t.name)},${JSON.stringify(t.expected)},async()=>(${t.expression})]`,
  )
  const official = `run([${tests.join(',\n')}],source)`
  if (worker) {
    const command = practice ? `runCustom(${JSON.stringify(practice)},m,source)` : official
    return runner + '\npostMessage(await ' + command + ')'
  }
  const entry = JSON.stringify('./' + c.entry)
  return `import * as m from ${entry}
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const source=readFileSync(${entry},'utf8')
${runner}
const customOnly = process.argv.includes('--custom-only')
let failed=false
if (!customOnly) {
 const rows=await ${official}
 writeFileSync('rr-results.json', JSON.stringify(rows))
 failed=rows.some(row=>row.status!=='passed')
}
if (customOnly || !process.env.RR_GRADED_ONLY) {
 const file=${JSON.stringify(casePath)}
 const {custom,error}=parseCases(existsSync(file)?readFileSync(file,'utf8'):undefined,${JSON.stringify(publicCases(c.tests))})
 if (error) { console.error(file, error); failed=true }
 else if(custom.length || customOnly) {
   console.log('Custom cases (ungraded)')
   const rows=await runCustom(custom,m,source)
   if(customOnly) writeFileSync('.rr-custom.json',JSON.stringify(rows))
   if(rows.some(row=>row.status!=='passed')) failed=true
 }
}
process.exit(failed?1:0)\n`
}
export interface EvaluationProvider {
  evaluate(c: Challenge, files: Files, runner: string, practice?: PracticeCase[]): Promise<Result[]>
}
export class BrowserProvider implements EvaluationProvider {
  constructor(public runtime: Runtime) {}
  async evaluate(c: Challenge, files: Files, runner: string, practice?: PracticeCase[]) {
    const box = this.runtime.box
    if (!box) throw Error('Wait for the terminal')
    await this.runtime.sync(files)
    for (const p of c.locked) if (c.files[p] !== undefined) await box.fs.writeFile(p, c.files[p])
    await box.fs.writeFile('checks.mjs', suite(c, runner))
    const report = practice ? '.rr-custom.json' : 'rr-results.json'
    await box.fs.rm(report, { force: true })
    this.runtime.evaluating = true
    try {
      const proc = practice
        ? await this.runtime.run('node checks.mjs --custom-only')
        : await this.runtime.run(c.test, false, { RR_GRADED_ONLY: '1' })
      const timer = setTimeout(() => proc.kill(), 45000)
      try {
        await proc.exit
        return JSON.parse(await box.fs.readFile(report, 'utf-8')) as Result[]
      } catch {
        throw Error('No test report. Inspect Output for syntax or dependency errors.')
      } finally {
        clearTimeout(timer)
      }
    } finally {
      this.runtime.evaluating = false
    }
  }
}
// Dependency-free exercises can also run inside a worker in a disposable opaque-origin frame.
export class OfflineProvider implements EvaluationProvider {
  async evaluate(
    c: Challenge,
    files: Files,
    runner: string,
    practice?: PracticeCase[],
  ): Promise<Result[]> {
    if ((c.install && c.slug !== 'product-search') || !files[c.entry])
      throw Error('This challenge requires the WebContainer runtime.')
    const code =
      '(async()=>{const source=' +
      JSON.stringify(files[c.entry]) +
      ';const m=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(source));\n' +
      suite(c, runner, true, practice) +
      '\n})().catch(e=>postMessage(String(e)))'
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe')
      frame.hidden = true
      frame.setAttribute('sandbox', 'allow-scripts')
      const channel = new MessageChannel()
      const close = () => {
        clearTimeout(timer)
        channel.port1.close()
        frame.remove()
      }
      const timer = setTimeout(() => {
        close()
        reject(Error('Check worker timed out'))
      }, 15000)
      channel.port1.onmessage = (e) => {
        close()
        if (Array.isArray(e.data)) resolve(e.data)
        else reject(Error(String(e.data)))
      }
      frame.onload = () => frame.contentWindow?.postMessage(code, '*', [channel.port2])
      frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' blob: data:;worker-src blob:"><script>
 onmessage=e=>{const port=e.ports[0];const w=new Worker(URL.createObjectURL(new Blob([e.data],{type:'text/javascript'})),{type:'classic'});w.onerror=err=>port.postMessage(err.message||'Check syntax in the entry file');w.onmessage=r=>port.postMessage(r.data)}
 </script>`
      document.body.append(frame)
    })
  }
}
