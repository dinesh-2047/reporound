import { useState, useRef, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { ArrowUp, Square, Trash2, Paperclip, CodeXml, Bug, Lightbulb } from 'lucide-react'
import type { Session, Message } from '@/types'
import { request } from '@/services/client'
import { Sprite } from '@/components/Sprite'
import { toast } from 'sonner'
import { redact } from '@/utils/files'
const Markdown = dynamic(() => import('react-markdown'))

export function Coach({
  s,
  chat,
  set,
  path,
  selection,
  errors,
  provider,
  code,
  record,
}: {
  chat: Message[]
  set: (chat: Message[]) => void
  s: Session
  path: string
  selection: string
  errors: string
  provider: string
  code: string
  record: () => void
}) {
  const [q, query] = useState(''),
    [busy, start] = useState(false),
    [attach, toggle] = useState(true)
  const controller = useRef<AbortController | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const offline = provider === 'Guided hints'
  const timed = !!s.expires
  useEffect(() => {
    const el = list.current
    if (el && follow.current) el.scrollTop = el.scrollHeight
  }, [chat, busy])
  async function submit(content = q.trim(), mode = 'Chat') {
    if (busy || !content) return
    start(true)
    const cancel = new AbortController()
    controller.current = cancel
    const base: Message[] = [...chat, { role: 'user', content }]
    follow.current = true
    set(base)
    query('')
    try {
      const result = await fetch('/api/round', {
        method: 'POST',
        signal: cancel.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op: 'mentor',
          id: s.id,
          path,
          q: redact(content),
          mode,
          includeContext: attach,
          code: attach ? redact(code.slice(0, 3200)) : '',
          selected: attach ? redact(selection) : '',
          errors: attach ? redact(errors.slice(-900)) : '',
        }),
      })
      if (!result.ok) throw Error((await result.json()).error)
      const reader = result.body!.pipeThrough(new TextDecoderStream()).getReader()
      let response = ''
      record()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        response += value
        set([...base, { role: 'assistant', content: response }])
      }
    } catch (e) {
      if (!cancel.signal.aborted) {
        toast.error(String(e))
        set(chat)
        query(content)
      }
    } finally {
      start(false)
    }
  }
  return (
    <div className="colfull min-h-0">
      <div className="row chatMeta">
        <small>{timed ? 'Interview hints' : offline ? 'Offline guide' : provider}</small>
        {chat.length > 0 && (
          <button
            className="ml-auto"
            disabled={busy}
            title="Clear history"
            onClick={() =>
              request('clear', { id: s.id })
                .then(() => set([]))
                .catch((e) => toast.error(e.message))
            }
          >
            <Trash2 />
          </button>
        )}
      </div>
      <div
        className="grow pane thread"
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 75
        }}
      >
        {!chat.length && (
          <div className="welcome stack">
            <Sprite name="bot" />
            <h3>{timed ? 'Need a hint?' : 'How can I help?'}</h3>
            <p>
              {timed
                ? 'You have three hints for this interview.'
                : offline
                  ? 'No model connected. Try a built-in hint or check the repo and test guide.'
                  : 'Ask anything, from a line of code to a complete solution.'}
            </p>
            {!timed && (
              <div className="prompts">
                <button onClick={() => submit('Explain this repository', 'Understand repository')}>
                  <CodeXml /> Explain this repository
                </button>
                <button onClick={() => submit('Help me debug the failing tests', 'Explain error')}>
                  <Bug /> Debug failing tests
                </button>
                <button onClick={() => submit('Give me a hint', 'Give hint')}>
                  <Lightbulb /> Give me a hint
                </button>
              </div>
            )}
          </div>
        )}
        {chat.map((m, i) => (
          <div key={i} className={'bubble ' + m.role}>
            <small>{m.role === 'user' ? 'You' : offline || timed ? 'Guide' : 'Assistant'}</small>
            {m.role === 'user' || (busy && i === chat.length - 1) ? (
              <div className="whitespace-pre-wrap">{m.content}</div>
            ) : (
              <Markdown
                skipHtml
                components={{ img: () => null, a: ({ children }) => <span>{children}</span> }}
              >
                {m.content}
              </Markdown>
            )}
          </div>
        ))}
        {busy && chat.at(-1)?.role === 'user' && (
          <p role="status" className="pulse">
            Thinking…
          </p>
        )}
      </div>
      {timed ? (
        <button
          className="btn primary m-4"
          disabled={busy}
          onClick={() => submit('Next hint', 'Give hint')}
        >
          Next hint
        </button>
      ) : (
        <div className="compose">
          <textarea
            aria-label="Ask AI"
            placeholder={offline ? 'Ask the offline guide…' : 'Ask anything…'}
            value={q}
            maxLength={4000}
            onChange={(e) => query(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void submit()
              }
            }}
          />
          <div className="row">
            <button
              aria-pressed={attach}
              className="context"
              title="Include current code, selection, related files and errors"
              onClick={() => toggle(!attach)}
            >
              <Paperclip />
              <span className="truncate">
                {attach ? (selection ? 'Selection + file' : path.split('/').pop()) : 'Add context'}
              </span>
            </button>
            <button
              className="btn primary ml-auto"
              title={busy ? 'Stop' : 'Send message'}
              disabled={!busy && !q.trim()}
              onClick={() => (busy ? controller.current?.abort() : void submit())}
            >
              {busy ? <Square /> : <ArrowUp />}
            </button>
          </div>
        </div>
      )}
      {!timed && (
        <small className="notice">
          {offline
            ? 'Connect Cloudflare or Ollama for AI chat.'
            : attach
              ? 'Workspace context included. Keep secrets out.'
              : 'No new files attached.'}
        </small>
      )}
    </div>
  )
}
