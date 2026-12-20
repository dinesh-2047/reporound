import type { Home, Report } from '@/types'
import { Tile, type Props } from '../challenges/Catalog'
import { useState } from 'react'
import { request } from '@/services/client'
import { toast } from 'sonner'
import { signOut } from 'next-auth/react'
export function Attempts({ reports }: { reports: Report[] }) {
  return (
    <div className="stack">
      {reports.length ? (
        reports.map((r) => (
          <a href={'/results/' + r.id} key={r.id} className="card row flex-wrap">
            <b>{r.title}</b>
            <small>{new Date(r.at).toLocaleString()}</small>
            <span className="ml-auto accent">{r.score}/100 →</span>
          </a>
        ))
      ) : (
        <p>
          No submissions yet.{' '}
          <a className="accent" href="/challenges">
            Explore challenges →
          </a>
        </p>
      )}
    </div>
  )
}
function average(rs: Report[]) {
  return Math.round(rs.reduce((n, r) => n + r.score, 0) / (rs.length || 1))
}
export function Dashboard(props: Props) {
  const { home: h } = props,
    rs = h.reports,
    solved = new Set(rs.filter((x) => x.solved).map((x) => x.slug))
  const day = (time: number) => Math.floor(time / 86400000)
  const today = day(new Date().getTime())
  const days = new Set(rs.map((r) => day(r.at)))
  function streak(d: number) {
    let n = 0
    while (days.has(d--)) n++
    return n
  }
  const current = streak(days.has(today) ? today : today - 1)
  const metrics = {
    Attempted: new Set([...rs, ...h.sessions].map((r) => r.slug)).size,
    Solved: solved.size,
    Average: average(rs) + '%',
    'Current streak': current + ' days',
    Longest: Math.max(0, ...[...days].map(streak)) + ' days',
    'Time spent': Math.round(rs.reduce((n, r) => n + r.active, 0) / 60) + ' min',
    'Hints used': rs.reduce((n, r) => n + r.hints, 0),
  }
  return (
    <section className="section stack">
      <small className="eyebrow">Your dashboard</small>
      <h1>{h.user.guest ? 'Dashboard' : `Welcome, ${h.user.name}`}</h1>
      {h.user.guest && (
        <div className="card row flex-wrap">
          <span>Sign in to solve challenges, save progress, and track your stats.</span>
          <a className="btn primary ml-auto" href="/login?next=/dashboard">
            Sign in
          </a>
        </div>
      )}
      <div className="metrics">
        {Object.entries(metrics).map(([k, n]) => (
          <div className="card" key={k}>
            <small>{k}</small>
            <h3>{n}</h3>
          </div>
        ))}
      </div>
      {h.sessions.length > 0 && (
        <>
          <h2>Continue working</h2>
          {h.sessions.map((s) => (
            <a href={'/workspace/' + s.id} key={s.id} className="card row">
              {h.cards.find((c) => c.slug === s.slug)?.title || s.slug} ·{' '}
              {s.expires ? 'Timed' : 'Practice'} <small className="ml-auto">Resume →</small>
            </a>
          ))}
        </>
      )}
      <div className="tiles">
        <div className="card stack">
          <h3>Last 12 weeks · UTC</h3>
          <div className="heat">
            {Array.from({ length: 84 }, (_, i) => today - 83 + i).map((d) => (
              <span
                key={d}
                title={new Date(d * 86400000).toISOString().slice(0, 10)}
                style={{ background: days.has(d) ? 'var(--a)' : 'var(--line)' }}
              />
            ))}
          </div>
        </div>
        <div className="card stack">
          <h3>Performance</h3>
          {!rs.length && <p>Complete a challenge to see your scores by stack and difficulty.</p>}
          {[...new Set(rs.flatMap((r) => [...r.stack, r.difficulty]))].map((k) => (
            <div className="row" key={k}>
              {k}
              <span className="ml-auto">
                {average(rs.filter((r) => r.stack.includes(k) || r.difficulty === k))}%
              </span>
            </div>
          ))}
        </div>
        <div className="card stack">
          <h3>Achievements</h3>
          {rs.length ? (
            <b className="accent">First submission</b>
          ) : (
            <p>Your first submission unlocks your first achievement.</p>
          )}
          {[...solved].map((s) => (
            <b key={s}>✓ {s} mastered</b>
          ))}
        </div>
      </div>
      <h2>Recent submissions</h2>
      <Attempts reports={rs.slice(0, 5)} />
      <a href="/submissions">All submissions →</a>
      {['Bookmarks', 'Recommended'].map((title, i) => (
        <div className="stack" key={title}>
          <h2>{title}</h2>
          <div className="tiles">
            {h.cards
              .filter((c) => (i ? !solved.has(c.slug) : h.user.bookmarks.includes(c.slug)))
              .slice(0, i ? 3 : 100)
              .map((c) => (
                <Tile key={c.slug} c={c} {...props} />
              ))}
          </div>
          {!i && !h.user.bookmarks.length && <p>Save a challenge from the library to find it here.</p>}
        </div>
      ))}
    </section>
  )
}
export function Profile({ home: { user }, refresh }: Props) {
  const [name, set] = useState(user.name),
    [visible, toggle] = useState(user.public)
  if (user.guest)
    return (
      <section className="section stack max-w-xl">
        <h1>Sign in required</h1>
        <p>Guest profiles are not allowed. Sign in to view and manage your profile.</p>
        <div className="row">
          <a className="btn primary" href="/login?next=/profile">
            Sign in
          </a>
          <a className="btn" href="/challenges">
            Browse challenges
          </a>
        </div>
      </section>
    )
  return (
    <section className="section stack max-w-xl">
      <h1>Profile</h1>
      <small>
        {user.role} · {user.id}
      </small>
      Display name
      <input maxLength={40} value={name} onChange={(e) => set(e.target.value)} />
      {!user.guest && (
        <label>
          <input type="checkbox" checked={visible} onChange={() => toggle(!visible)} /> Show my name and
          practice scores on the leaderboard
        </label>
      )}
      <button
        className="btn primary"
        onClick={() =>
          request('profile', { name, public: visible })
            .then(() => {
              refresh()
              toast.success('Profile updated')
            })
            .catch((e) => toast.error(e.message))
        }
      >
        Save profile
      </button>
      {user.guest ? (
        <a className="btn" href="/login">
          Sign in
        </a>
      ) : (
        <button className="btn" onClick={() => signOut({ callbackUrl: '/' })}>
          Sign out
        </button>
      )}
    </section>
  )
}
export function Leaderboard({ home }: { home: Home }) {
  return (
    <div className="section stack">
      <h1>Leaderboard</h1>
      <p>
        Opt-in practice scores. Each repository contributes its best score from the latest 1,000 public
        and private submissions. Scores are browser-reported.
      </p>
      {home.ranking.map((r, i) => (
        <div className="card row" key={i}>
          #{i + 1} <b>{r.name}</b>
          <small>{r.solved} solved</small>
          <b className="ml-auto accent">{r.points} pts</b>
        </div>
      ))}
      {!home.ranking.length && (
        <p className="card">No public scores yet. You can join from your signed-in profile.</p>
      )}
    </div>
  )
}
