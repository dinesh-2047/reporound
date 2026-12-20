'use client'
import { Examples } from '@/features/challenges/Examples'
import { useState, useEffect, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import {
  Files as Folder,
  Search,
  BookOpen,
  SquareTerminal,
  ChevronRight,
  GitBranch,
  FlaskConical,
  Sparkles,
  Settings2,
  Play,
  RotateCcw,
  Maximize,
  Clock,
  Upload,
  Download,
  X,
  Check,
  PanelRight,
  Columns2,
  Sun,
  FileCode2,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Files, EventRow, Open, Result } from '@/types'
import { useSession } from '@/hooks/useSession'
import { apply, changes, stats, patch, download } from '@/utils/files'
import { useEditor } from '@/stores/editor'
import { track } from '@/features/replay/events'
import { Runtime } from '@/lib/webcontainer/runtime'
import { BrowserProvider, OfflineProvider, grade } from '@/lib/evaluation'
import { Logo } from '@/components/Logo'
import { Sprite } from '@/components/Sprite'
import { Explorer } from './Explorer'
import { QuickTerminal } from './QuickTerminal'
import { Panes } from './Panes'
import { CasePanel } from '../assessment/CasePanel'
import { casePath, parseCases, publicCases } from '@/lib/evaluation/cases'
import { Checks } from '../assessment/Checks'
import { Preview } from './Preview'
const Editor = dynamic(() => import('./Editor'), { ssr: false })
const Coach = dynamic(() => import('../ai/Coach').then((m) => m.Coach), { ssr: false })
const side = [
  ['Problem', BookOpen],
  ['Files', Folder],
  ['Search', Search],
  ['Changes', GitBranch],
  ['AI chat', Sparkles],
  ['Settings', Settings2],
] as const
export function Workspace({ data }: { data: Open & { events: EventRow[] } }) {
  const { session: s, challenge: c } = data
  const { flush, dirty, add, finish, status, seconds } = useSession(data)
  const prefs = useEditor()
  const [files, setFiles] = useState(() => apply(c.files, s.delta)),
    latest = useRef(files)
  const [practice, setPractice] = useState<Result[]>([])
  const [custom, selectCustom] = useState(false)
  const [conversation, setConversation] = useState(s.chat)
  const [active, activate] = useState(s.current),
    [tabs, setTabs] = useState(s.tabs),
    [rows, show] = useState(s.results)
  const [left, L] = useState('Problem'),
    [chatOpen, toggleChat] = useState(true),
    [bottom, B] = useState('Terminal')
  const [light, theme] = useState(false),
    [diff, D] = useState(false),
    [split, splitWith] = useState(''),
    [mobile, narrow] = useState(false)
  const [state, progress] = useState('Starting runtime'),
    [error, fail] = useState(''),
    [busy, busyWith] = useState(false),
    [url, preview] = useState(''),
    [logs, output] = useState(''),
    [messages, log] = useState(''),
    [selected, select] = useState('')
  const diagnostics = useRef<Record<string, string[]>>({})
  const runtime = useRef<Runtime | null>(null),
    term = useRef<HTMLDivElement>(null)
  const edit = useCallback(
    (next: Files, external = false) => {
      const prev = latest.current
      if (s.record) for (const e of track(prev, next)) add(e)
      latest.current = next
      setFiles(next)
      s.delta = changes(c.files, next)
      const edits = Object.keys(changes(prev, next))
      if (edits.some((p) => p !== casePath)) {
        s.results = []
        show([])
      }
      setPractice([])
      if (prev[casePath] !== next[casePath]) selectCustom(true)
      if (!external) void runtime.current?.sync(next).catch((e) => toast.error(String(e)))
      s.tabs = s.tabs.filter((p) => p in next)
      if (!(s.current in next)) {
        s.current = Object.keys(next)[0]
        activate(s.current)
        if (!s.tabs.includes(s.current)) s.tabs.push(s.current)
      }
      setTabs([...s.tabs])
      dirty()
    },
    [s, c, add, dirty],
  )
  useEffect(() => {
    void useEditor.persist.rehydrate()
    theme(document.documentElement.dataset.theme === 'light')
    const resize = () => {
      const small = window.innerWidth < 850
      narrow(small)
      if (small) {
        L('')
        toggleChat(false)
      } else {
        L('Problem')
        toggleChat(true)
      }
    }
    resize()

    const breakpoint = window.matchMedia('(max-width:849px)')
    breakpoint.addEventListener('change', resize)
    const rt = new Runtime(c, {
      state: progress,
      preview: (u) => {
        preview(u)
        if (u) B('Preview')
      },
      log: (t) => output((o) => (o + t).slice(-25000)),
      console: (t) => log((o) => (o + t + '\n').slice(-10000)),
      command: (detail) => add({ kind: 'Terminal', detail }),
      receive: (f) => edit(f, true),
    })
    runtime.current = rt
    const start = setTimeout(
      () =>
        void rt
          .start(term.current!, () => latest.current)
          .catch((e) => {
            fail(String(e))
            progress('Unavailable')
          }),
      10,
    )
    const watchdog = setTimeout(() => {
      if (!rt.mounted) {
        progress('Waiting for runtime')
        fail('Still connecting to StackBlitz. Check your network and third-party storage permissions.')
      }
    }, 24000)
    return () => {
      clearTimeout(start)
      clearTimeout(watchdog)
      rt.dispose()
      breakpoint.removeEventListener('change', resize)
    }
  }, [c, add, edit])
  function open(p: string, compare = false) {
    D(compare)
    activate(p)
    s.current = p
    select('')
    s.tabs = [...new Set([...s.tabs, p])]
    setTabs(s.tabs)
    add({ kind: 'Open', file: p })
    dirty()
    if (mobile) L('')
  }
  function close(p: string) {
    const remaining = tabs.filter((x) => x !== p)
    if (!remaining.length) return
    s.tabs = remaining
    setTabs(remaining)
    if (p === active) open(remaining.at(-1)!)
    dirty()
  }
  const ready =
    runtime.current?.mounted &&
    state !== 'Installing dependencies' &&
    state !== 'Starting runtime' &&
    state !== 'Waiting for runtime'
  async function launch() {
    if (busy) return toast.info('Wait for the current test run.')
    if (!ready) {
      B('Terminal')
      return toast.error('The Node shell is still connecting. See Terminal.')
    }
    if (mobile) {
      L('')
      toggleChat(false)
    }
    B('Output')
    if (url) B('Preview')
    try {
      await runtime.current?.launch()
    } catch (e) {
      toast.error(String(e))
    }
  }
  async function run(submit = false) {
    if (busy) return
    if (mobile) {
      L('')
      toggleChat(false)
    }
    busyWith(true)
    B('Test results')
    const current = latest.current
    try {
      const engine = ready ? new BrowserProvider(runtime.current!) : new OfflineProvider()
      add({ kind: 'Run tests', detail: ready ? 'WebContainer' : 'Browser worker' })
      const results = await engine.evaluate(c, current, data.runner)
      if (latest.current !== current) throw Error('Files changed. Run the checks again.')
      const { review } = await import('@/lib/evaluation/quality')
      const problems = Object.entries(diagnostics.current)
        .filter(([p]) => p in current && /\.tsx?$/.test(p))
        .flatMap(([, v]) => v)
      const reviewed = await review(c, current, results, problems)
      const result = grade(c.tests, reviewed)
      const file = parseCases(current[casePath], publicCases(c.tests))
      let extra: Result[] = []
      if (!submit && file.custom.length) {
        try {
          extra = await engine.evaluate(c, current, data.runner, file.custom)
        } catch (err) {
          extra = file.custom.map((t) => ({
            name: t.name,
            status: 'failed',
            error: String(err),
            duration: 0,
          }))
        }
      }
      if (latest.current !== current) throw Error('Files changed. Run the checks again.')
      setPractice(extra)
      if (!submit && (file.error || extra.length)) selectCustom(true)
      s.results = result.results
      show(s.results)
      add({ kind: 'Results', detail: result.score + ' / 100' })
      dirty()
      if (submit) await finish()
      else {
        await flush()
        if (file.error) toast.warning('Graded checks finished. Fix test-cases.json to run custom cases.')
        else toast.success('Graded score · ' + result.score + ' / 100')
      }
    } catch (e) {
      B('Output')
      output((t) => t + '\n' + String(e))
      toast.error(String(e))
    } finally {
      busyWith(false)
    }
  }
  const changed = stats(c.files, files)
  function reset() {
    if (!confirm('Restore all starter files? This removes your edits.')) return
    runtime.current?.stopServer()
    edit({ ...c.files })
    open(c.entry)
    void flush()
      .then(() => location.reload())
      .catch((e) => toast.error(e.message))
  }
  function action(p: string) {
    if (p === 'AI chat') {
      toggleChat(!chatOpen)
      if (mobile) L('')
    } else {
      L(left === p ? (mobile ? '' : 'Problem') : p)
      if (mobile) toggleChat(false)
    }
  }
  const checkPanel = (
    <CasePanel
      c={c}
      rows={rows}
      practice={practice}
      text={files[casePath]}
      write={(v) => edit({ ...latest.current, [casePath]: v })}
      openFile={() => open(casePath)}
      custom={custom}
      select={selectCustom}
    />
  )
  const source = (
    <div className="stack pad">
      <h3>Changes · {changed.length}</h3>
      {changed.map(({ path, added, removed }) => (
        <div key={path} className="row">
          <button className="truncate" onClick={() => open(path, true)}>
            {path} <span className="accent">+{added}</span> <span className="danger">−{removed}</span>
          </button>
          <button
            title="Discard change"
            onClick={() => {
              if (confirm('Discard ' + path + '?')) {
                edit(apply(files, { [path]: c.files[path] ?? null }))
                D(false)
              }
            }}
          >
            <RotateCcw />
          </button>
        </div>
      ))}
      <button className="btn" onClick={() => download(c.slug + '.patch', patch(c.files, files))}>
        <Download /> Patch
      </button>
      <button
        className="btn"
        onClick={async () => {
          const Zip = (await import('jszip')).default
          const z = new Zip()
          for (const [p, v] of Object.entries(files)) z.file(p, v)
          download(c.slug + '.zip', await z.generateAsync({ type: 'blob' }))
        }}
      >
        <Download /> Repository ZIP
      </button>
    </div>
  )
  const leftPanel = left && (
    <div className="colfull brief">
      <div className="bar overflow-x-auto">
        {side.slice(0, 4).map(([p, Icon], i) => (
          <button
            key={p}
            title={p}
            className={(left === p ? 'chosen ' : '') + (i === 2 ? 'ml-auto' : '')}
            onClick={() => action(p)}
          >
            <Icon />
            {i < 2 ? p : ''}
          </button>
        ))}
        {mobile && (
          <button onClick={() => L('')} title="Close panel">
            <X />
          </button>
        )}
      </div>
      <div className="pane" key={left}>
        {left === 'Problem' ? (
          <div className="pad stack statement">
            <div className="row">
              <Sprite name={c.slug} />
              <span className={'badge ' + c.difficulty}>{c.difficulty}</span>
              <small className="row ml-auto">
                <Clock />
                {c.minutes} min
              </small>
            </div>
            <h2>{c.title}</h2>
            <p>{c.description}</p>
            <button className="filelink" onClick={() => open(c.entry)}>
              <FileCode2 />
              {c.entry}
              <ChevronRight />
            </button>
            <Examples examples={c.examples} rows={rows} />
            <button
              className="filelink"
              onClick={() => {
                B('Test results')
                selectCustom(true)
                if (casePath in files) open(casePath)
                if (mobile) L('')
              }}
            >
              <FlaskConical /> {casePath} <ChevronRight />
            </button>
            <h3>Acceptance criteria</h3>
            {c.requirements.map((r, i) => (
              <div className="criterion" key={r}>
                <b>{i + 1}</b>
                <span>{r}</span>
              </div>
            ))}
            <button
              className="btn"
              onClick={() => {
                B('Test results')
                selectCustom(false)
                if (mobile) L('')
              }}
            >
              <FlaskConical />
              View {c.tests.length} tests
            </button>
            <small>Browser grading · Replay {s.record ? 'on' : 'off'}</small>
          </div>
        ) : left === 'Summary' ? (
          <div className="stack pad">
            <h2>Submission review</h2>
            <p>
              {changed.length} files changed ·{' '}
              {rows.length ? grade(c.tests, rows).score + ' / 100' : 'No current test run'}
            </p>
            <p>Submit runs all public tests once more and closes this attempt.</p>
            <button className="btn primary" disabled={busy} onClick={() => run(true)}>
              Confirm submission
            </button>
            {source}
          </div>
        ) : left === 'Settings' ? (
          <div className="stack pad">
            <h3>Editor preferences</h3>Font size {prefs.fontSize}
            <input
              type="range"
              min={11}
              max={24}
              value={prefs.fontSize}
              onChange={(e) => useEditor.setState({ fontSize: Number(e.target.value) })}
            />
            {(['wrap', 'minimap'] as const).map((p) => (
              <label key={p}>
                <input
                  type="checkbox"
                  checked={prefs[p]}
                  onChange={() => useEditor.setState({ [p]: !prefs[p] })}
                />{' '}
                {p}
              </label>
            ))}
            <button
              className="btn"
              onClick={() => {
                document.documentElement.dataset.theme = localStorage.theme = light ? 'dark' : 'light'
                theme(!light)
              }}
            >
              <Sun /> Switch theme
            </button>
            <button className="btn" onClick={reset}>
              Reset workspace
            </button>
            <small>Ctrl / Cmd + S formats the current document. Changes save automatically.</small>
          </div>
        ) : left === 'Changes' ? (
          source
        ) : (
          <Explorer
            files={files}
            base={c.files}
            current={active}
            open={open}
            locked={c.locked}
            change={edit}
            search={left === 'Search'}
          />
        )}
      </div>
    </div>
  )
  function editor(p: string, compare = false) {
    return (
      <Editor
        key={p + String(compare)}
        report={(key, issues) => {
          diagnostics.current[key] = issues
        }}
        light={light}
        path={p}
        code={files[p] ?? ''}
        original={compare ? c.files[p] || '' : undefined}
        write={(v) => {
          if (!c.locked.includes(p) && v !== latest.current[p]) edit({ ...latest.current, [p]: v })
        }}
        cursors={s.cursors}
        select={select}
        readOnly={c.locked.includes(p) || busy}
      />
    )
  }
  const center = (
    <div className="colfull">
      <div className="bar overflow-x-auto">
        {tabs.map((p) => (
          <div key={p} className={'tab row ' + (active === p ? 'chosen' : '')}>
            <button onClick={() => open(p)}>
              {p.endsWith('.js') ? <b className="jsicon">JS</b> : <FileCode2 />}
              {p.split('/').pop()}
              {s.delta[p] !== undefined ? ' •' : ''}
            </button>
            {tabs.length > 1 && (
              <button title="Close tab" onClick={() => close(p)}>
                <X />
              </button>
            )}
          </div>
        ))}
        <button
          className="ml-auto"
          title="Split with previous tab"
          onClick={() => splitWith(split ? '' : tabs.find((t) => t !== active) || 'README.md')}
        >
          <Columns2 />
        </button>
      </div>
      <div className="crumb">
        {active}
        {diff && <button onClick={() => D(false)}>Viewing diff · Return to editor</button>}
      </div>
      <div className="flex grow min-h-0">
        <div className="flex-1 min-w-0">{editor(active, diff)}</div>
        {split && split !== active && split in files && (
          <div className="flex-1 min-w-0">{editor(split)}</div>
        )}
      </div>
    </div>
  )
  const terminal = (
    <div className="colfull">
      <div className="bar overflow-x-auto">
        {['Terminal', 'Test results', 'Output', 'Preview', 'Problems', 'Console'].map((t) => (
          <button key={t} className={bottom === t ? 'chosen' : ''} onClick={() => B(t)}>
            {t === 'Terminal' && <SquareTerminal />}
            {t}
          </button>
        ))}
      </div>
      <div className="grow min-h-0 overflow-auto">
        <div className="terminal" style={{ display: bottom === 'Terminal' ? 'block' : 'none' }}>
          {!runtime.current?.term && (
            <QuickTerminal
              error={error}
              files={files}
              run={() => void run()}
              canTest={!c.install || c.slug === 'product-search'}
            />
          )}
          <div className="h-full" ref={term} />
        </div>
        {bottom === 'Preview' ? (
          <div className="pane">
            {' '}
            <Preview
              client={runtime.current}
              url={url}
              stop={() => runtime.current?.stopServer()}
              launch={launch}
              api={!c.stack.includes('React')}
              initialPath={c.stack.includes('Express.js') ? '/orders' : '/'}
            />
          </div>
        ) : bottom === 'Test results' ? (
          busy ? (
            <div className="pad pulse">Running checks…</div>
          ) : (
            checkPanel
          )
        ) : bottom === 'Problems' ? (
          <Checks c={c} rows={rows} problems />
        ) : (
          bottom !== 'Terminal' && (
            <pre className="pad">{(bottom === 'Output' ? logs : messages) || 'No output yet.'}</pre>
          )
        )}
      </div>
    </div>
  )
  const inspector = chatOpen && (
    <div className="colfull chatPanel">
      <div className="bar">
        <Sparkles className="accent" />
        <b>AI Assistant</b>
        <button className="ml-auto" onClick={() => toggleChat(false)} title="Close AI chat">
          <X />
        </button>
      </div>
      <Coach
        chat={conversation}
        set={setConversation}
        s={s}
        path={active}
        provider={data.provider}
        selection={selected}
        errors={logs}
        code={files[active] || ''}
        record={() => {
          add({ kind: 'Mentor request' })
        }}
      />
    </div>
  )
  return (
    <main className="ide">
      <div className="top row">
        <Logo /> <ChevronRight className="desktop" />
        <a className="truncate" href={'/challenges/' + c.slug}>
          {c.title}
        </a>
        <div className="grow" />
        {!chatOpen && !mobile && (
          <button className="accent" onClick={() => action('AI chat')}>
            <Sparkles /> AI chat
          </button>
        )}
        <span className="row time">
          <Clock />
          {s.expires ? '' : '+'}
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
        </span>
        <button title="Run project" className="btn" onClick={launch}>
          <Play />
          <span>Run</span>
        </button>
        <button className="btn" title="Run tests" disabled={busy} onClick={() => run()}>
          <FlaskConical />
          <span>Run tests</span>
        </button>
        <button
          className="btn primary"
          title="Submit assessment"
          onClick={() => {
            action('Summary')
          }}
        >
          <Upload />
          <span>Submit</span>
        </button>
        <button title="Settings" onClick={() => action('Settings')}>
          <Settings2 />
        </button>
        <button
          className="desktop"
          title="Fullscreen"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen()
          }
        >
          <Maximize />
        </button>
      </div>
      <div className="flex min-h-0 grow relative">
        {mobile && (
          <div className="rail">
            {side.map(([p, Icon]) => (
              <button
                key={p}
                title={p}
                onClick={() => action(p)}
                className={left === p || (chatOpen && p === 'AI chat') ? 'chosen' : ''}
              >
                <Icon />
              </button>
            ))}
          </div>
        )}
        <Panes
          left={!mobile && leftPanel}
          right={!mobile && inspector}
          editor={center}
          bottom={terminal}
        />
        {mobile && (leftPanel || inspector) && <div className="drawer">{leftPanel || inspector}</div>}
      </div>
      <div className="foot row">
        <GitBranch /> {c.slug} <span className="accent">{state}</span>
        <div className="grow" />
        <Check />
        {status}
        <button title="Toggle AI chat" onClick={() => action('AI chat')}>
          <PanelRight />
        </button>
      </div>
    </main>
  )
}
