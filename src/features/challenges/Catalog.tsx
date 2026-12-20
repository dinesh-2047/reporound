import { Drawing } from '@/components/Drawing'
import { Examples } from './Examples'
import { useState } from 'react'
import { useSearchParams, usePathname, useRouter } from 'next/navigation'
import {
  Bookmark,
  ArrowUpRight,
  ArrowRight,
  Clock,
  Search,
  LayoutGrid,
  Rows3,
  FlaskConical,
  FileCode2,
  Play,
  Timer,
} from 'lucide-react'
import { toast } from 'sonner'
import { request } from '@/services/client'
import type { Home, Card } from '@/types'
import { Button } from '@/components/ui/button'
export type Props = { home: Home; refresh: () => void }
function goLogin(slug: string) {
  toast.info('Sign in required to solve challenges')
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign('/login?next=' + encodeURIComponent('/challenges/' + slug))
}
export async function start(slug: string, timed = false, record = false, guest = false) {
  if (guest) {
    goLogin(slug)
    return
  }
  try {
    const { id } = await request<{ id: string }>('start', { slug, timed, record }) // A full document load applies the cross-origin isolation headers.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.href = '/workspace/' + id
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    if (message.toLowerCase().includes('sign in')) goLogin(slug)
    else toast.error(message)
  }
}
export function status(h: Home, c: Card) {
  return h.reports.some((x) => x.slug === c.slug && x.solved)
    ? 'Solved'
    : h.reports.some((x) => x.slug === c.slug) || h.sessions.some((x) => x.slug === c.slug)
      ? 'Attempted'
      : 'Unsolved'
}
export function Tile({ c, home, refresh }: { c: Card } & Props) {
  const saved = home.user.bookmarks.includes(c.slug)
  const stage = status(home, c)
  const [pending, save] = useState(false)
  return (
    <article className="card tile">
      <div className="row tileHead">
        <Drawing slug={c.slug} />
        <span className={'badge ' + c.difficulty}>
          <i />
          <i />
          <i />
          {c.difficulty}
        </span>
        <button
          aria-label={(saved ? 'Remove bookmark for ' : 'Bookmark ') + c.title}
          title={saved ? 'Remove bookmark' : 'Bookmark'}
          className="save"
          aria-pressed={saved}
          disabled={pending}
          onClick={() => {
            save(true)
            void request('bookmark', { slug: c.slug })
              .then(refresh)
              .catch((e) => toast.error(e.message))
              .finally(() => save(false))
          }}
        >
          <Bookmark fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <a className="tileLink" href={'/challenges/' + c.slug}>
        <h3>{c.title}</h3>
        <p>{c.description}</p>
      </a>
      <div className="row tileTags">
        <span>{c.stack.join(' · ')}</span>
        <span>{c.category.at(-1)}</span>
        {stage !== 'Unsolved' && <span className="accent">{stage}</span>}
      </div>
      <div className="row meta">
        <Clock />
        {c.minutes} min <FlaskConical />
        {c.count} tests <span>{c.rate === null ? '100 pts' : c.rate + '% accepted'}</span>
        <ArrowUpRight className="ml-auto" />
      </div>
    </article>
  )
}
export function Catalog(props: Props) {
  const { home } = props,
    params = useSearchParams(),
    path = usePathname(),
    router = useRouter()
  const q = (k: string) => params.get(k) || ''
  function change(k: string, v: string) {
    const p = new URLSearchParams(params)
    if (k !== 'page') p.delete('page')
    if (v) p.set(k, v)
    else p.delete(k)
    router.replace(path + '?' + p.toString(), { scroll: false })
  }
  const all = home.cards.filter(
    (c) =>
      c.published &&
      (!q('difficulty') || c.difficulty === q('difficulty')) &&
      (!q('stack') || c.stack.includes(q('stack'))) &&
      (!q('category') || c.category.includes(q('category'))) &&
      (!q('status') || status(home, c) === q('status')) &&
      [c.title, c.description, ...c.stack, ...c.category]
        .join(' ')
        .toLowerCase()
        .includes(q('search').toLowerCase()),
  )
  const levels = ['Easy', 'Medium', 'Hard', 'Advanced']
  all.sort((a, b) =>
    q('sort') === 'Title'
      ? a.title.localeCompare(b.title)
      : q('sort') === 'Duration'
        ? a.minutes - b.minutes
        : levels.indexOf(a.difficulty) - levels.indexOf(b.difficulty),
  )
  const page = Math.max(1, Number(q('page')) || 1),
    grid = q('view') !== 'table'
  const filters = {
    difficulty: levels,
    category: [
      ...new Set([
        'Frontend',
        'Backend',
        'Full Stack',
        'Bug Fixing',
        'Feature Implementation',
        'Refactoring',
        'Performance Optimization',
        'API Development',
        'Testing',
        ...home.cards.flatMap((c) => c.category),
      ]),
    ],
    stack: [...new Set(home.cards.flatMap((c) => c.stack))],
    status: ['Solved', 'Attempted', 'Unsolved'],
    sort: ['Difficulty', 'Duration', 'Title'],
  }
  return (
    <section className="stack section library">
      <small className="eyebrow">Practice library</small>
      <h1>Challenges</h1>
      <p>Pick a repository and take ownership of a real engineering task.</p>
      <div className="row flex-wrap controls">
        <div className="row">
          <Search />
          <input
            aria-label="Search"
            placeholder="Search repositories…"
            defaultValue={q('search')}
            onChange={(e) => change('search', e.target.value)}
          />
        </div>
        {Object.entries(filters).map(([k, values]) => (
          <select key={k} aria-label={k} value={q(k)} onChange={(e) => change(k, e.target.value)}>
            <option value="">
              {k === 'sort' ? 'Sort by' : k === 'stack' ? 'Technology' : k[0].toUpperCase() + k.slice(1)}
            </option>
            {values.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}
        <button
          className="btn ml-auto"
          title={grid ? 'Table view' : 'Grid view'}
          onClick={() => change('view', grid ? 'table' : 'grid')}
        >
          {grid ? <Rows3 /> : <LayoutGrid />}
        </button>
      </div>
      <small>{all.length} repositories</small>
      <div className={grid ? 'tiles' : 'stack listview'}>
        {all.slice((page - 1) * 9, page * 9).map((c) => (
          <Tile key={c.slug} c={c} {...props} />
        ))}
      </div>
      {!all.length && (
        <a href="/challenges" className="card">
          No matches. Clear filters <ArrowRight />
        </a>
      )}
      {all.length > 9 && (
        <div className="row">
          <button className="btn" disabled={page === 1} onClick={() => change('page', String(page - 1))}>
            Previous
          </button>
          Page {page}
          <button
            className="btn"
            disabled={page * 9 >= all.length}
            onClick={() => change('page', String(page + 1))}
          >
            Next
          </button>
        </div>
      )}
    </section>
  )
}
export function Detail({ home, c }: { home: Home; c: Card }) {
  const [record, allow] = useState(false),
    [busy, loading] = useState(false)
  const ongoing = home.sessions.filter((s) => s.slug === c.slug)
  function begin(timed: boolean) {
    if (home.user.guest) {
      void start(c.slug, timed, record, true)
      return
    }
    loading(true)
    void start(c.slug, timed, record).finally(() => loading(false))
  }
  return (
    <section className="section split detail">
      <div className="stack">
        <a className="eyebrow" href="/challenges">
          ← Challenges / {c.stack.join(' + ')}
        </a>
        <h1>{c.title}</h1>
        {c.category.includes('Amazon OA practice') && (
          <small>Independent Amazon OA practice · Based on public candidate reports</small>
        )}
        <p className="intro">{c.description}</p>
        <Examples key={c.slug} examples={c.examples} />
        <h2>Acceptance criteria</h2>
        {c.requirements.map((r, i) => (
          <div key={r} className="criterion">
            <b>{i + 1}</b>
            {r}
          </div>
        ))}
        <h2>Repository · v{c.version}</h2>
        <div className="card stack">
          {c.paths.map((p) => (
            <div key={p} className="row">
              <FileCode2 />
              {p}
              <small>{c.locked.includes(p) ? 'Read only' : ''}</small>
            </div>
          ))}
        </div>
        <p>
          Use the supplied dependencies. Keep the public API and test contract intact. Run{' '}
          <code>{c.test}</code> to check your changes.
        </p>
        <h3>Attempt history</h3>
        {home.reports
          .filter((r) => r.slug === c.slug)
          .map((r) => (
            <a key={r.id} className="card row" href={'/results/' + r.id}>
              {new Date(r.at).toLocaleString()} · {r.score}/100 <ArrowRight />
            </a>
          ))}
        {!home.reports.some((r) => r.slug === c.slug) && <p>No submissions yet.</p>}
      </div>
      <aside className="card stack">
        <div className="row">
          <span className={'badge ' + c.difficulty}>{c.difficulty}</span>
          {c.count} public tests
        </div>
        {ongoing.map((s) => (
          <a key={s.id} className="btn" href={'/workspace/' + s.id}>
            Resume {s.expires ? 'interview' : 'practice'} · {new Date(s.start).toLocaleDateString()}
          </a>
        ))}
        <h3>Choose a mode</h3>
        {home.user.guest && (
          <div className="card stack">
            <b>Sign in required</b>
            <p>Sign in to solve challenges, run the workspace, and save your progress.</p>
            <a className="btn primary" href={'/login?next=/challenges/' + c.slug}>
              Sign in to solve
            </a>
          </div>
        )}
        <label>
          <input type="checkbox" checked={record} onChange={(e) => allow(e.target.checked)} /> Save a
          private replay of file edits, file opens, recognized command names and hint activity for 30
          days. Keep secrets out of code.
        </label>
        <Button disabled={busy} variant="primary" onClick={() => begin(false)}>
          <Play /> Start practice
        </Button>
        <p>
          Unlimited time and repeat attempts. Ask the connected AI anything, including how to fix the
          code.
        </p>
        <Button disabled={busy} onClick={() => begin(true)}>
          <Timer /> Interview · {c.minutes} minutes
        </Button>
        <p>
          Three reviewed hints. At expiry we grade your last saved checks. Run tests after each change.
        </p>
        <h3>Scoring</h3>
        {[
          'Functional behavior · 60',
          'Edge cases · 15',
          'Code quality · 10',
          'Regression · 10',
          'Maintainability · 5',
        ].map((x) => (
          <span key={x}>{x}</span>
        ))}
        <small>Browser results are inspectable. For practice only.</small>
      </aside>
    </section>
  )
}
