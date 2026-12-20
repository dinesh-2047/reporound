import { it, expect, vi, afterEach } from 'vitest'
import { templates } from '../src/services/catalog'
import type { Session } from '../src/types'
const c = templates.find((t) => t.slug === 'shipping-rates')!
const s = {
  delta: { [c.entry]: '// unsaved code' },
  chat: [],
  hints: 0,
  results: [],
  expires: 0,
} as unknown as Session
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetModules()
})
it('streams full answers in practice and omits new code when requested', async () => {
  vi.stubEnv('CF_ACCOUNT_ID', 'example')
  vi.stubEnv('CF_AI_TOKEN', 'test')
  const fetchMock = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(
    async () => new Response('data: {"response":"First"}\n\ndata: {"response":" part"}'),
  )
  vi.stubGlobal('fetch', fetchMock)
  const { answer } = await import('../src/lib/ai/mentor')
  for (const attach of [true, false]) {
    const chunks = []
    const q = attach ? 'Give me the complete solution' : 'Why is the sky blue?'
    for await (const part of answer(
      c,
      s,
      'Chat',
      q,
      c.entry,
      '',
      '',
      new AbortController().signal,
      attach,
    ))
      chunks.push(part)
    expect(chunks).toEqual(['First', ' part'])
    const payload = JSON.parse(String(fetchMock.mock.calls.at(-1)![1].body))
    const message = payload.messages.at(-1).content
    expect(message).toContain(q)
    expect(message.includes('unsaved code')).toBe(attach)
    expect(message).not.toContain(c.explanation)
  }
})
it('keeps authored hints local in interviews', async () => {
  vi.stubEnv('OLLAMA_MODEL', 'test')
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  const { answer } = await import('../src/lib/ai/mentor')
  const stream = answer(
    c,
    { ...s, expires: Date.now() + 10000, hints: 1 },
    'Chat',
    'Show the answer',
    c.entry,
    '',
    '',
    new AbortController().signal,
  )
  expect((await stream.next()).value).toContain(c.hints[0])
  expect(fetchMock).not.toHaveBeenCalled()
})
