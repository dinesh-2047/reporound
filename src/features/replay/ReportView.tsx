import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { request } from '@/services/client'
import { apply, download, patch } from '@/utils/files'
import { replay } from './events'
import type { EventRow, Challenge, Report } from '@/types'
import { Checks } from '../assessment/Checks'
import { start } from '../challenges/Catalog'
type Detail = {
  report: Report
  events: EventRow[]
  challenge: Challenge
  delta: Record<string, string | null>
}
function Replay({ events, challenge: c }: Detail) {
  const [idx, seek] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(1)
  const { files, current } = replay(c.files, events, idx)
  const event = events[idx]
  useEffect(() => {
    if (!playing) return
    if (idx >= events.length - 1) {
      play(false)
      return
    }
    const t = setTimeout(
      () => seek(idx + 1),
      Math.min(2000, Math.max(120, events[idx + 1].at - events[idx].at)) / speed,
    )
    return () => clearTimeout(t)
  }, [idx, speed, playing, events])
  return (
    <div className="stack card">
      <h2>Session replay</h2>
      <div className="row">
        <button
          className="btn"
          onClick={() => {
            if (idx === events.length - 1) seek(0)
            play(!playing)
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <input
          className="grow"
          type="range"
          aria-label="Replay timeline"
          min={0}
          max={events.length - 1}
          value={idx}
          onChange={(e) => seek(+e.target.value)}
        />
        <select aria-label="Speed" value={speed} onChange={(e) => rate(+e.target.value)}>
          {[0.5, 1, 2, 4].map((n) => (
            <option value={n} key={n}>
              {n}×
            </option>
          ))}
        </select>
      </div>
      <select aria-label="Event" value={idx} onChange={(e) => seek(+e.target.value)}>
        {events.map((e, i) => (
          <option key={i} value={i}>
            {i + 1} · {new Date(e.at).toLocaleTimeString()} · {e.kind} {e.file || e.detail}
          </option>
        ))}
      </select>
      <small>
        {current || c.entry} · {event.kind}
      </small>
      <pre className="replay">{files[current || c.entry] ?? 'File removed'}</pre>
    </div>
  )
}
export function ReportView({ id }: { id: string }) {
  const { data: d, error } = useQuery({
    queryKey: ['result', id],
    queryFn: () => request<Detail>('report', { id }),
    retry: false,
  })
  if (!d) return <section className="section">{error?.message || 'Loading report…'}</section>
  const { challenge: c, report: r } = d
  const count = r.results.filter((x) => x.status === 'passed').length
  const incomplete = c.requirements.filter((_, i) =>
    c.tests.some((t, j) => t.requirement === i + 1 && r.results[j].status !== 'passed'),
  )
  return (
    <section className="section stack">
      <small className="eyebrow">Practice report / {r.expired ? 'Time expired' : 'Submitted'}</small>
      <div className="row flex-wrap">
        <h1>{r.title}</h1>
        <h1 className="accent ml-auto">{r.score}/100</h1>
      </div>
      <p>
        Browser-reported results · {new Date(r.at).toLocaleString()} · v{r.version}
      </p>
      <div className="metrics">
        {Object.entries({
          Passed: count,
          Failed: r.results.filter((x) => x.status === 'failed').length,
          Skipped: r.results.filter((x) => x.status === 'skipped').length,
          Duration: r.seconds + ' s',
          Files: r.stats.length,
          Hints: r.hints,
          Messages: r.messages,
        }).map(([k, v]) => (
          <div key={k} className="card">
            <small>{k}</small>
            <h3>{v}</h3>
          </div>
        ))}
      </div>
      <div className="split">
        <div className="card">
          <Checks c={c} rows={r.results} />
        </div>
        <div className="stack card">
          <h3>{incomplete.length ? 'Review these requirements' : 'Requirements covered'}</h3>
          {incomplete.map((req) => (
            <p key={req}>{req}</p>
          ))}
          <h3>Quality and readability</h3>
          {c.tests.map(
            (t, i) =>
              ['Maintenance', 'Quality'].includes(t.group) && (
                <p key={t.name}>
                  {t.name} · {r.results[i].status}
                </p>
              ),
          )}
          <h3>Changed files</h3>
          {r.stats.map((f) => (
            <p key={f.path}>
              {f.path} <span className="accent">+{f.added}</span>{' '}
              <span className="danger">−{f.removed}</span>
            </p>
          ))}
          <p>
            Practice next · {c.category.join(', ')} with {c.stack.join(' / ')}
          </p>
          {c.explanation && (
            <details>
              <summary>Approach after submission</summary>
              <p>{c.explanation}</p>
            </details>
          )}
          <button className="btn primary" onClick={() => start(c.slug)}>
            Try again
          </button>
          <button
            className="btn"
            onClick={() => download(c.slug + '-report.json', JSON.stringify(r, null, 2))}
          >
            Download report
          </button>
          <button
            className="btn"
            onClick={() => download(c.slug + '.patch', patch(c.files, apply(c.files, d.delta)))}
          >
            Download changes
          </button>
        </div>
      </div>
      {d.events.length ? <Replay {...d} /> : <p>Replay was disabled for this attempt.</p>}
    </section>
  )
}
