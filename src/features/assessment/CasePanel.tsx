import { useRef, useState, useEffect } from 'react'
import { FileJson2, Plus, Pencil, Trash2, CheckCircle2, XCircle, Circle, X } from 'lucide-react'
import type { Challenge, Result } from '@/types'
import { casePath, parseCases, printCases, publicCases, type PracticeCase } from '@/lib/evaluation/cases'
import { Checks } from './Checks'

type Draft = { initial?: PracticeCase; edit?: boolean; snapshot: string }
type Props = {
  c: Challenge
  rows: Result[]
  practice: Result[]
  text?: string
  write: (text: string) => void
  openFile: () => void
  custom: boolean
  select: (v: boolean) => void
}

function CaseDialog({
  draft,
  save,
  close,
  sample,
}: {
  draft: Draft
  save: (item: PracticeCase) => string
  close: () => void
  sample: PracticeCase
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [problem, warn] = useState('')
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog className="caseDialog" ref={ref} aria-labelledby="caseTitle" onCancel={close}>
      <form
        className="stack"
        onInput={() => warn('')}
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          let expected: unknown
          try {
            expected = JSON.parse(String(form.get('output')))
          } catch {
            return warn('Enter a JSON value for the expected output. Wrap text in double quotes.')
          }
          warn(
            save({
              name: String(form.get('name')).trim(),
              input: String(form.get('input')).trim(),
              expected,
            }),
          )
        }}
      >
        <div className="row">
          <h2 id="caseTitle">{draft.edit ? 'Edit test case' : 'Add test case'}</h2>
          <button className="ml-auto" type="button" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          Case name
          <input
            name="name"
            required
            maxLength={500}
            placeholder="Give this case a unique name"
            defaultValue={draft.initial ? draft.initial.name + (draft.edit ? '' : ' (copy)') : ''}
          />
        </label>
        <label>
          Input expression
          <textarea
            name="input"
            required
            spellCheck={false}
            maxLength={6000}
            placeholder={sample.input.slice(0, 115)}
            defaultValue={draft.initial?.input}
          />
          <small>
            Use <code>m</code> for the exports from the entry file. You can use <code>await</code>.
          </small>
        </label>
        <label>
          Expected output (JSON)
          <textarea
            name="output"
            spellCheck={false}
            required
            placeholder={JSON.stringify(sample.expected)}
            defaultValue={draft.initial ? JSON.stringify(draft.initial.expected) : ''}
          />
        </label>
        {problem && (
          <p role="alert" className="danger">
            {problem}
          </p>
        )}
        <small>Saved in {casePath}. Custom cases run for practice and do not affect your score.</small>
        <div className="row justify-end">
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button className="btn primary" type="submit">
            Save case
          </button>
        </div>
      </form>
    </dialog>
  )
}

export function CasePanel({ c, rows, practice, text, write, openFile, custom, select }: Props) {
  const [draft, setDraft] = useState<Draft>()
  const originals = publicCases(c.tests)
  const file = parseCases(text, originals)
  const passed = practice.filter((t) => t.status === 'passed').length
  function save(item: PracticeCase) {
    if (!draft || draft.snapshot !== text)
      return 'File changed. Reopen this form to see the latest version.'
    const cases = draft.edit
      ? file.cases.map((t) => (t.name === draft.initial?.name ? { ...t, ...item } : t))
      : [...file.cases, item]
    const content = printCases(cases)
    const next = parseCases(content, originals)
    if (next.error) return next.error
    write(content)
    select(next.custom.some((t) => t.name === item.name))
    setDraft(undefined)
    return ''
  }
  function start(initial?: PracticeCase, edit = false) {
    if (text !== undefined && !file.error) setDraft({ initial, edit, snapshot: text })
  }
  return (
    <div className="casePanel">
      <div className="bar caseTools">
        <button aria-pressed={!custom} className={!custom ? 'chosen' : ''} onClick={() => select(false)}>
          Graded <span>{originals.length}</span>
        </button>
        <button aria-pressed={custom} className={custom ? 'chosen' : ''} onClick={() => select(true)}>
          Custom <span>{file.error ? '!' : file.custom.length}</span>
        </button>
        {text !== undefined && (
          <button className="ml-auto" onClick={openFile} title={'Open ' + casePath}>
            <FileJson2 />
            {casePath}
          </button>
        )}
        <button className="accent" disabled={!!file.error} onClick={() => start()}>
          <Plus /> Add case
        </button>
      </div>
      {file.error && (
        <div className="caseNotice" role="alert">
          <b>{casePath}</b> · {file.error} Graded checks can still run.{' '}
          {text === undefined ? (
            <button className="accent" onClick={() => write(printCases(originals))}>
              Restore file
            </button>
          ) : (
            <button className="accent" onClick={openFile}>
              Edit JSON
            </button>
          )}
        </div>
      )}
      {!custom ? (
        <Checks
          c={c}
          rows={rows}
          copy={
            file.error
              ? undefined
              : (t) => start({ name: t.name, input: t.expression, expected: t.expected })
          }
        />
      ) : (
        !file.error && (
          <div className="checks practiceChecks">
            <div className="caseNotice">
              {practice.length > 0 && (
                <b>
                  {passed} / {file.custom.length} passed ·{' '}
                </b>
              )}{' '}
              {file.custom.length
                ? 'Custom cases do not affect your score.'
                : 'Add a case or edit a check in test-cases.json to try it here.'}
            </div>
            {file.custom.map((t) => {
              const r = practice.find((row) => row.name === t.name)
              return (
                <div className="practiceRow" key={t.name}>
                  <div className="row">
                    {r?.status === 'passed' ? (
                      <CheckCircle2 className="accent" />
                    ) : r?.status === 'failed' ? (
                      <XCircle className="danger" />
                    ) : (
                      <Circle />
                    )}
                    <b>{t.name}</b>
                    <small>{r?.status || 'Pending'}</small>
                    <button className="ml-auto" title="Edit case" onClick={() => start(t, true)}>
                      <Pencil />
                    </button>
                    <button
                      title="Delete case"
                      onClick={() => {
                        if (confirm('Remove this case from ' + casePath + '?'))
                          write(printCases(file.cases.filter((x) => x !== t)))
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  <pre>{t.input}</pre>
                  <div className="caseValues">
                    <span>
                      Expected <code>{JSON.stringify(t.expected)}</code>
                    </span>
                    {r && (
                      <span>
                        Actual{' '}
                        <code className={r.status === 'failed' ? 'danger' : ''}>
                          {JSON.stringify(r.actual) ?? '—'}
                        </code>
                      </span>
                    )}
                  </div>
                  {r?.error && !r.error.startsWith('Expected ') && (
                    <pre className="danger">{r.error}</pre>
                  )}
                </div>
              )
            })}
          </div>
        )
      )}
      {draft && (
        <CaseDialog draft={draft} close={() => setDraft(undefined)} save={save} sample={originals[0]} />
      )}
    </div>
  )
}
