import { useState } from 'react'
import { Drawing } from './Drawing'
import {
  ArrowUpRight,
  Search,
  Bookmark,
  ArrowRight,
  SlidersHorizontal,
  X,
  Check,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import { request } from '@/services/client'
import { status, type Props } from '@/features/challenges/Catalog'
import type { Card } from '@/types'
function Entry({ c, data }: { c: Card; data: Props }) {
  const [busy, setBusy] = useState(false)
  const saved = data.home.user.bookmarks.includes(c.slug)
  const state = status(data.home, c)
  const session = data.home.sessions.find((s) => s.slug === c.slug)
  async function bookmark() {
    setBusy(true)
    try {
      await request('bookmark', { slug: c.slug })
      await data.refresh()
    } catch (e) {
      toast.error(String(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <li className="entry">
      <Drawing slug={c.slug} />
      <div className="entryTitle">
        <a href={'/challenges/' + c.slug}>{c.title}</a>
        <div>
          {c.category.join(' / ')}
          {state !== 'Unsolved' && <b> · {state}</b>}
        </div>
      </div>
      <span className="languages">{c.stack.join(' + ')}</span>
      <span className={'level ' + c.difficulty}>
        <i />
        <i />
        <i />
        {c.difficulty}
      </span>
      <span className="length">
        <Clock />
        {c.minutes} min
      </span>
      <span className="nTests">{c.count} tests</span>
      <button
        className="book"
        aria-label={'Bookmark ' + c.title}
        aria-pressed={saved}
        disabled={busy}
        onClick={bookmark}
        title={saved ? 'Remove bookmark' : 'Bookmark'}
      >
        <Bookmark fill={saved ? 'currentColor' : 'none'} />
      </button>
      {session ? (
        <a className="rejoin" href={'/workspace/' + session.id}>
          Resume <ArrowRight />
        </a>
      ) : (
        <ArrowUpRight className="go" />
      )}
    </li>
  )
}
export function IndexList({ data }: { data?: Props }) {
  const [level, change] = useState('All')
  const [q, query] = useState('')
  const [saved, filter] = useState(false)
  const cards = (data?.home.cards || []).filter((c) => c.published).sort((a, b) => a.minutes - b.minutes)
  const levels = ['All', ...new Set(cards.map((c) => c.difficulty))]
  const shown = cards.filter(
    (c) =>
      (level === 'All' || c.difficulty === level) &&
      (!saved || data?.home.user.bookmarks.includes(c.slug)) &&
      [c.title, ...c.stack, ...c.category, c.description]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  )
  return (
    <section id="practice" className="practice">
      <div className="indexTop">
        <h2>
          Challenges <sup>{data ? String(cards.length).padStart(2, '0') : ''}</sup>
        </h2>
        <div className="indexTools">
          <label>
            <Search />
            <input
              aria-label="Search challenges"
              placeholder="Search challenges"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            {q && (
              <button title="Clear search" onClick={() => query('')}>
                <X />
              </button>
            )}
          </label>
          <div className="selectLevel">
            <SlidersHorizontal />
            <select aria-label="Difficulty" value={level} onChange={(e) => change(e.target.value)}>
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l === 'All' ? 'All levels' : l}
                </option>
              ))}
            </select>
          </div>
          <button
            className="onlySaved"
            title="Show saved challenges"
            aria-label="Show saved challenges"
            aria-pressed={saved}
            onClick={() => filter(!saved)}
          >
            {saved ? <Check /> : <Bookmark />}
          </button>
        </div>
      </div>
      <div className="indexHead" aria-hidden>
        <span>Challenge</span>
        <span>Stack</span>
        <span>Difficulty</span>
        <span>Time</span>
        <span>Checks</span>
      </div>
      {data ? (
        <ul>
          {shown.map((c) => (
            <Entry key={c.slug} c={c} data={data} />
          ))}
        </ul>
      ) : (
        <div className="indexLoading pulse" role="status">
          Loading challenges…
        </div>
      )}
      {data && !shown.length && (
        <div className="emptyIndex" role="status">
          {saved ? 'No saved challenges match.' : 'No matching challenges.'}{' '}
          <button
            onClick={() => {
              change('All')
              query('')
              filter(false)
            }}
          >
            Reset filters
          </button>
        </div>
      )}
      <a href="/challenges" className="indexLink">
        View all challenges <ArrowRight />
      </a>
    </section>
  )
}
