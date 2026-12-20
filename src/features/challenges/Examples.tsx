import { useState } from 'react'
import type { Example, Result } from '@/types'

function format(value: unknown) {
  return JSON.stringify(value) ?? 'undefined'
}

export function Examples({ examples, rows }: { examples?: Example[]; rows?: Result[] }) {
  const [selected, select] = useState(0)
  const item = examples?.[selected]
  if (!examples || !item) return null
  const result = rows?.find((r) => r.name === item.name && r.status !== 'skipped')
  const showOutput = result || 'starter' in item
  const output = !result
    ? format(item.starter)
    : result.error && (result.actual === undefined || result.actual === 'undefined')
      ? result.error
      : format(result.actual)
  const matches = result ? result.status === 'passed' : output === format(item.expected)
  return (
    <section className="sampleCases" aria-label="Example cases">
      <div className="casePicker">
        <h3>Examples</h3>
        {examples.map((ex, i) => (
          <button
            type="button"
            key={ex.name}
            aria-label={`Example ${i + 1}: ${ex.name}`}
            aria-pressed={selected === i}
            onClick={() => select(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="caseBody" aria-live="polite">
        <strong>{item.name}</strong>
        <dl>
          <div>
            <dt>Input</dt>
            <dd>
              <pre>{item.input}</pre>
            </dd>
          </div>
          {showOutput && (
            <div>
              <dt>{result ? 'Your output' : 'Starter output'}</dt>
              <dd className={matches ? '' : 'danger'}>
                <code>{output}</code>
              </dd>
            </div>
          )}
          <div>
            <dt>Expected output</dt>
            <dd>
              <code>{format(item.expected)}</code>
            </dd>
          </div>
        </dl>
        <p>{item.note}</p>
      </div>
    </section>
  )
}
