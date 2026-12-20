import type { WebContainer, WebContainerProcess } from '@webcontainer/api'
import type { Terminal } from '@xterm/xterm'
import type { Files, Challenge } from '@/types'
import { safePath, changes } from '@/utils/files'

let boot: Promise<WebContainer> | undefined
function instance() {
  if (!crossOriginIsolated || typeof SharedArrayBuffer === 'undefined')
    throw Error('Use Chrome or Edge on localhost or HTTPS with isolation headers enabled.')
  return (boot ??= import('@webcontainer/api').then(({ WebContainer }) =>
    WebContainer.boot({ workdirName: 'project', coep: 'require-corp', forwardPreviewErrors: true }),
  ))
}
type Events = {
  state: (s: string) => void
  preview: (s: string) => void
  log: (s: string) => void
  console: (s: string) => void
  command: (s: string) => void
  receive: (f: Files) => void
}
export class Runtime {
  box?: WebContainer
  term?: Terminal
  port?: number
  server?: WebContainerProcess
  processes = new Set<WebContainerProcess>()
  cleanup: (() => void)[] = []
  stopped = false
  evaluating = false
  starting = false
  mounted = false
  last: Files = {}
  serial = Promise.resolve()
  constructor(
    public template: Challenge,
    public events: Events,
  ) {}
  async start(el: HTMLElement, files: () => Files) {
    const { state, log } = this.events
    state('Starting runtime')
    const [{ Terminal }, { FitAddon }, box] = await Promise.all([
      import('@xterm/xterm'),
      import('@xterm/addon-fit'),
      instance(),
    ])
    if (this.stopped) return
    this.box = box
    this.cleanup.push(
      box.on('port', (port, type) => {
        if (type === 'close' && port === this.port) {
          this.port = undefined
          this.events.preview('')
          state('Ready')
        }
      }),
      box.on('server-ready', (port, url) => {
        if (!this.evaluating) {
          this.port = port
          this.events.preview(url)
          state('Running')
        }
      }),
      box.on('error', (e) => log(e.message)),
      box.on('preview-message', (e) => this.events.console(JSON.stringify(e))),
    )
    await this.sync(files())
    this.mounted = true
    const term = (this.term = new Terminal({
      fontSize: 13,
      fontFamily: 'monospace',
      cursorBlink: true,
      theme: { background: '#151422', foreground: '#e0e6f0', cursor: '#ff9968' },
    }))
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(el)
    const resize = new ResizeObserver(() => {
      if (el.clientWidth > 30 && el.clientHeight > 20) fit.fit()
    })
    resize.observe(el)
    this.cleanup.push(() => resize.disconnect())
    const proc = await this.run('jsh', true)
    const writer = proc.input.getWriter()
    let line = ''
    term.onData((s) => {
      void writer.write(s).catch(() => {})
      if (s === '\r') {
        const cmd = line.trim().split(/\s/)[0]
        if (['ls', 'cd', 'node', 'npm', 'mkdir', 'cat', 'clear', 'pwd', 'touch'].includes(cmd))
          this.events.command(cmd)
        line = ''
      } else if (s === '\x7f') line = line.slice(0, -1)
      else if (s.length === 1 && s >= ' ') line += s
    })
    term.onResize(({ cols, rows }) => proc.resize({ cols, rows }))
    let timer: ReturnType<typeof setTimeout>
    const watcher = box.fs.watch('.', { recursive: true }, (_, name) => {
      if (!name || !safePath(String(name))) return
      clearTimeout(timer)
      timer = setTimeout(() => this.pull(), 400)
    })
    this.cleanup.push(() => {
      clearTimeout(timer)
      watcher.close()
    })
    if (this.template.install) {
      state('Installing dependencies')
      const install = await this.run(this.template.install)
      if ((await install.exit) !== 0)
        throw Error('Install failed. Check Output and retry npm install in the terminal.')
    }
    state('Ready')
  }
  async run(command: string, interactive = false, env?: Record<string, string>) {
    if (!this.box || this.stopped) throw Error('Runtime unavailable')
    const [exe, ...args] = command.trim().split(/\s+/)
    const proc = await this.box.spawn(
      exe,
      args,
      interactive ? { terminal: { cols: this.term!.cols, rows: this.term!.rows } } : { env },
    )
    this.processes.add(proc)
    if (this.stopped) proc.kill()
    void proc.exit.finally(() => this.processes.delete(proc))
    if (!interactive) this.events.log('$ ' + command + '\n')
    void proc.output
      .pipeTo(
        new WritableStream({
          write: (data) => {
            if (interactive) this.term?.write(data)
            else this.events.log(data)
          },
        }),
      )
      .catch(() => {})
    return proc
  }
  stopServer() {
    this.server?.kill()
    this.server = undefined
    this.port = undefined
    this.events.preview('')
    this.events.state('Ready')
  }
  // Make requests inside the virtual network, keeping the host server out of the data path.
  async request(path: string, method: string, headers: Record<string, string>, body?: string) {
    if (!this.box || !this.port) throw Error('Start the challenge server first.')
    const origin = 'http://127.0.0.1:' + this.port
    const target = new URL(path, origin)
    if (target.origin !== origin || !path.startsWith('/')) throw Error('Only local paths are allowed')
    const helper = `import {writeFileSync} from 'node:fs'
 const [url,init]=JSON.parse(process.argv[2])
 try {
 const res=await fetch(url,{...init,redirect:'manual',signal:AbortSignal.timeout(8000)})
 const text=(await res.text()).slice(0,20000)
 writeFileSync('.rr-response',JSON.stringify({status:res.status,text}))
 } catch(e){console.error(e.message);process.exitCode=1}`
    await this.box.fs.writeFile('.rr-request.mjs', helper)
    const p = await this.box.spawn('node', [
      '.rr-request.mjs',
      JSON.stringify([target.href, { method, headers, body }]),
    ])
    this.processes.add(p)
    void p.output.pipeTo(new WritableStream({ write: (data) => this.events.log(data) })).catch(() => {})
    const timer = setTimeout(() => p.kill(), 25000)
    try {
      if ((await p.exit) !== 0) throw Error('Local request failed. Check the project server.')
      return JSON.parse(await this.box.fs.readFile('.rr-response', 'utf-8')) as {
        status: number
        text: string
      }
    } finally {
      clearTimeout(timer)
      this.processes.delete(p)
    }
  }
  async launch() {
    if (this.starting || this.server) return
    this.starting = true
    try {
      await this.serial
      const proc = (this.server = await this.run(this.template.start))
      this.events.state('Launching')
      void proc.exit.then(() => {
        if (this.server === proc) this.stopServer()
      })
    } finally {
      this.starting = false
    }
  }
  sync(files: Files) {
    const box = this.box
    if (!box) return Promise.resolve()
    return (this.serial = this.serial
      .catch(() => {})
      .then(async () => {
        for (const [p, v] of Object.entries(changes(this.last, files))) {
          if (!safePath(p)) throw Error('Invalid path ' + p)
          if (v === null) await box.fs.rm(p, { force: true })
          else {
            if (p.includes('/')) await box.fs.mkdir(p.slice(0, p.lastIndexOf('/')), { recursive: true })
            await box.fs.writeFile(p, v)
          }
        }
        this.last = files
      }))
  }
  pull() {
    const box = this.box
    if (!box) return
    this.serial = this.serial
      .then(async () => {
        const next: Files = {}
        const walk = async (dir: string) => {
          for (const item of await box.fs.readdir(dir || '.', { withFileTypes: true })) {
            const p = dir + item.name
            if (
              !safePath(p) ||
              p === 'package-lock.json' ||
              p === 'rr-results.json' ||
              Object.keys(next).length > 150
            )
              continue
            if (item.isDirectory()) await walk(p + '/')
            else if (item.isFile()) {
              const value = await box.fs.readFile(p, 'utf-8')
              if (value.length < 100000 && !value.includes('\0')) next[p] = value
            }
          }
        }
        await walk('')
        for (const p of this.template.locked)
          if (p in this.template.files) next[p] = this.template.files[p]
        if (Object.keys(changes(this.last, next)).length) {
          this.last = next
          this.events.receive(next)
        }
      })
      .catch((e) => this.events.log(String(e)))
  }
  dispose() {
    this.stopped = true
    this.cleanup.forEach((f) => f())
    this.processes.forEach((p) => p.kill())
    this.term?.dispose()
    if (this.box) this.box.teardown()
  }
}
