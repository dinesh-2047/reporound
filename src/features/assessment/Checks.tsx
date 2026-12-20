import type { Challenge, Result } from '@/types'
import { marks } from '@/lib/evaluation'
import { Circle, CheckCircle2, XCircle } from 'lucide-react'
export function Checks({
  c,
  rows,
  problems = false,
  copy,
}: {
  c: Challenge
  rows: Result[]
  problems?: boolean
  copy?: (t: Challenge['tests'][number]) => void
}) {
  const passed = rows.filter((r) => r.status === 'passed').length
  return (
    <div className="checks">
      <div className="bar">
        <b>
          {rows.length
            ? passed + ' / ' + c.tests.length + ' passed'
            : 'Ready for ' + c.tests.length + ' tests'}
        </b>
        <small>{rows.length ? rows.reduce((n, r) => n + r.duration, 0) + ' ms' : ''}</small>
      </div>
      {c.tests.map((t) => {
        const r = rows.find((x) => x.name === t.name)
        if (problems && r?.status !== 'failed') return null
        return (
          <details key={t.name}>
            <summary>
              {r?.status === 'passed' ? (
                <CheckCircle2 className="accent" />
              ) : r?.status === 'failed' ? (
                <XCircle className="danger" />
              ) : (
                <Circle />
              )}
              {t.name}
              <small className="ml-auto">{marks(t, c.tests).toFixed(1)} pts</small>
            </summary>
            <div className="pad">
              <small>
                {t.group} · {r?.status || 'Pending'} · {r?.duration ?? 0} ms
              </small>
              <p>{c.requirements[t.requirement - 1] || t.name}</p>
              <pre>
                {'Input    ' + t.expression + '\n'}
                Expected {JSON.stringify(t.expected)}
                {r && '\nActual   ' + JSON.stringify(r.actual)}
                {r?.error && '\n' + r.error}
              </pre>
              {copy && (
                <button className="btn mt-3" onClick={() => copy(t)}>
                  Copy to custom
                </button>
              )}
            </div>
          </details>
        )
      })}
      {problems && !rows.some((r) => r.status === 'failed') && (
        <p className="pad">No failed checks to show.</p>
      )}
    </div>
  )
}
