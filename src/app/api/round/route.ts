import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Challenge, Session, Report, EventRow, Identity, Message, Card } from '@/types'
import { get, put, list, limit, patchSession } from '@/lib/database'
import { apply, stats, redact } from '@/utils/files'
import { account } from '@/services/account'
import { options } from '@/config/auth'
import { catalog, manage, version } from '@/services/admin'
import { snapshot, question, files, slug } from '@/services/validation'
import { runner, examplesFor } from '@/services/catalog'
import { grade } from '@/lib/evaluation'
import { answer, provider, responseStream } from '@/lib/ai/mentor'
export const runtime = 'nodejs'
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status })
const ok = (data: unknown) => NextResponse.json(data)
function card(c: Challenge, reports: Report[]): Card {
  const { files, tests, hints, explanation, ...rest } = c
  void hints
  void explanation
  const runs = reports.filter((r) => r.slug === c.slug)
  return {
    ...rest,
    examples: examplesFor(c),
    paths: Object.keys(files),
    count: tests.length,
    rate: runs.length ? Math.round((100 * runs.filter((r) => r.solved).length) / runs.length) : null,
  }
}
async function finish(s: Session, c: Challenge) {
  const prior = await get<Report>('Submission', s.id)
  if (prior) return prior
  const at = Math.min(Date.now(), s.expires || Infinity)
  const report: Report = {
    id: s.id,
    owner: s.owner,
    title: c.title,
    version: s.version,
    slug: s.slug,
    start: s.start,
    at,
    active: s.active,
    seconds: Math.max(0, Math.floor((at - s.start) / 1000)),
    difficulty: c.difficulty,
    stack: c.stack,
    hints: s.hints,
    messages: s.messages,
    stats: stats(c.files, apply(c.files, s.delta)),
    expired: !!s.expires && s.expires <= Date.now(),
    ...grade(c.tests, s.results),
  }
  if (
    !s.submitted &&
    !(await put('AssessmentSession', s.id, { ...s, submitted: true }, s.owner, s.rev + 1, s.rev))
  )
    throw Error('Session changed. Reload.')
  await put('Submission', s.id, report, s.owner)
  if (report.solved) await put('Achievement', s.owner + c.slug, { slug: c.slug, at }, s.owner)
  return report
}
export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get('origin')
    if (
      !req.headers.get('content-type')?.startsWith('application/json') ||
      (origin && new URL(origin).host !== req.headers.get('host'))
    )
      return fail('Invalid origin', 403)
    if (Number(req.headers.get('content-length')) > 2000000) return fail('Payload too large', 413)
    const raw = await req.text()
    if (raw.length > 1800000) return fail('Workspace too large', 413)
    const data = z.record(z.string(), z.unknown()).parse(JSON.parse(raw)),
      op = data.op,
      now = Date.now()
    const user = await account(req),
      uid = user.id
    if (!(await limit(uid, 150))) return fail('Please wait before trying again', 429)
    if (['admin', 'role', 'versions', 'validate', 'publish', 'delete'].includes(String(op))) {
      if (user.role !== 'ADMIN') return fail('Administrator access required', 403)
      return ok(await manage(data, user))
    }
    if (op === 'profile' || op === 'bookmark') {
      if (op === 'profile') {
        if (user.guest) return fail('Sign in required to manage a profile', 401)
        user.name = z.string().trim().min(1).max(40).parse(data.name)
        user.public = data.public === true
      } else {
        const p = slug.parse(data.slug)
        user.bookmarks = user.bookmarks.includes(p)
          ? user.bookmarks.filter((k) => k !== p)
          : [...user.bookmarks, p]
        await put('Bookmark', uid, user.bookmarks, uid)
      }
      if (!user.guest) await put('User', uid, user, uid)
      return ok(user)
    }
    if (op === 'home') {
      const sessions = user.guest
        ? []
        : (await list<Session>('AssessmentSession', uid, 100)).filter((x) => !x.submitted)
      for (const s of sessions)
        if (s.expires && s.expires <= now) await finish(s, await version(s.slug, s.version))
      const [reports, all, users, challenges] = await Promise.all([
        user.guest ? [] : list<Report>('Submission', uid),
        list<Report>('Submission', undefined, 1000),
        data.ranking === false ? [] : list<Identity>('User'),
        catalog(),
      ])
      const ranking = users
        .filter((u) => u.public && !u.guest)
        .map((u) => {
          const best = new Map<string, number>()
          for (const r of all.filter((r) => r.owner === u.id))
            best.set(r.slug, Math.max(best.get(r.slug) || 0, r.score))
          return {
            name: u.name,
            points: Math.round([...best.values()].reduce((a, b) => a + b, 0)),
            solved: [...best.values()].filter((x) => x === 100).length,
          }
        })
        .filter((x) => x.points)
        .sort((a, b) => b.points - a.points)
      return ok({
        user,
        reports,
        ranking,
        sessions: sessions
          .filter((s) => !s.expires || s.expires > now)
          .map(({ id, slug, start, expires }) => ({ id, slug, start, expires })),
        cards: challenges.filter((c) => c.published || user.role === 'ADMIN').map((c) => card(c, all)),
        providers: options.providers.map((p) => p.id),
        github: process.env.PROJECT_GITHUB_URL || 'https://github.com/dinesh-2047',
      })
    }
    if (op === 'start') {
      if (user.guest) return fail('Sign in required to solve challenges', 401)
      if (!(await limit('start' + uid, 12))) return fail('Too many new sessions', 429)
      const c = (await catalog()).find((c) => c.slug === data.slug)
      if (!c || (!c.published && user.role !== 'ADMIN')) return fail('Challenge unavailable', 404)
      const s: Session = {
        id: randomUUID(),
        owner: uid,
        slug: c.slug,
        version: c.version,
        start: now,
        expires: data.timed === true ? now + c.minutes * 60000 : 0,
        record: data.record === true,
        hints: 0,
        messages: 0,
        rev: 0,
        submitted: false,
        delta: {},
        results: [],
        chat: [],
        tabs: [c.entry],
        current: c.entry,
        cursors: {},
        active: 0,
      }
      await put('AssessmentSession', s.id, s, uid)
      return ok({ id: s.id })
    }
    if (user.guest) return fail('Sign in required to solve challenges', 401)
    const id = z.uuid().parse(data.id)
    const s = await get<Session>('AssessmentSession', id)
    if (!s || (s.owner !== uid && !(op === 'report' && user.role === 'ADMIN')))
      return fail('Unknown session', 404)
    const c = await version(s.slug, s.version)
    if (!s.submitted && s.expires && now >= s.expires) {
      await finish(s, c)
      s.submitted = true
    }
    if (op === 'report') {
      if (!s.submitted) return fail('Not submitted')
      const chunks = (await list<{ rev: number; events: EventRow[] }>('ActivityEvent', id, 1000)).sort(
        (a, b) => a.rev - b.rev,
      )
      return ok({
        report: await finish(s, c),
        challenge: { ...c, hints: [], explanation: s.expires ? '' : c.explanation },
        delta: s.delta,
        events: s.record
          ? [
              ...chunks.flatMap((x) => x.events),
              {
                at: Math.min(now, s.expires || now, (await get<Report>('Submission', id))!.at),
                kind: 'Submitted',
              },
            ]
          : [],
      })
    }
    if (op === 'submit') return ok(await finish(s, c))
    if (s.submitted) return fail('Submitted', 409)
    if (op === 'open')
      return ok({
        session: s,
        challenge: { ...c, examples: examplesFor(c), hints: [], explanation: '' },
        now,
        runner,
        provider: c.allowAI ? provider : 'Guided hints',
      })
    if (op === 'save') {
      const body = snapshot.parse(data)
      if (body.rev !== s.rev) return fail('Conflicting changes. Reload or download your work.', 409)
      if (c.locked.some((p) => p in body.delta)) return fail('Restricted path')
      files.parse(apply(c.files, body.delta))
      const { events, ...fields } = body
      const next = {
        ...fields,
        active: Math.min(fields.active, Math.ceil((now - s.start) / 1000)),
        rev: s.rev + 1,
      }
      if (!(await patchSession(id, uid, next, { rev: s.rev })))
        return fail('Conflicting changes. Reload.', 409)
      if (s.record && events.length) {
        const clean = JSON.parse(
          JSON.stringify(events, (_, v) => (typeof v === 'string' ? redact(v) : v)),
        )
        if (next.rev % 20 === 0 && clean.length && JSON.stringify(next.delta).length < 120000) {
          clean[clean.length - 1].snapshot = Object.fromEntries(
            Object.entries(apply(c.files, next.delta)).map(([p, v]) => [p, redact(v)]),
          )
          delete clean[clean.length - 1].change
        }
        await put(
          'ActivityEvent',
          id + '-' + next.rev,
          { events: clean, rev: next.rev },
          id,
          0,
          undefined,
          30 * 86400000,
        )
        if (next.rev % 20 === 0)
          await put('WorkspaceSnapshot', id, { delta: next.delta, rev: next.rev }, uid)
      }
      return ok({ rev: next.rev, now })
    }
    if (op === 'mentor' || op === 'clear') {
      const update = async (chat: Message[], first = false, hint = false) => {
        const history = chat.slice(-30)
        const fields = first
          ? { chat: history, messages: s.messages + 1, hints: Math.min(3, s.hints + Number(hint)) }
          : { chat: history }
        const messages = s.messages + Number(!first && op === 'mentor')
        if (!(await patchSession(id, uid, fields, { messages }))) {
          if (first) throw Error('Retry message')
          return
        }
        if (!first) await put('AIConversation', id, history, uid)
      }
      if (op === 'clear') {
        await update([])
        return ok({})
      }
      const { q, mode, path, selected, errors, code, includeContext } = question.parse(data)
      if (
        (s.expires && s.hints >= 3) ||
        !(await Promise.all([limit('ai' + uid, 8), limit('global-ai', 40)])).every(Boolean)
      )
        return fail('Mentor limit reached', 429)
      const hint = !!s.expires || mode === 'Give hint' || provider === 'Guided hints' || !c.allowAI
      const chat: Message[] = [...s.chat, { role: 'user', content: redact(q) }]
      await update(chat, true, hint)
      const stream = answer(
        c,
        {
          ...s,
          delta: code === undefined ? s.delta : { ...s.delta, [path]: code },
          hints: Math.min(3, s.hints + Number(hint)),
        },
        mode,
        q,
        path,
        selected,
        errors,
        req.signal,
        includeContext,
      )
      return responseStream(stream, (m) => update([...chat, m]))
    }
    return fail('Unknown operation')
  } catch (e) {
    if (e instanceof z.ZodError) return fail(e.issues[0].path.join('.') + ' ' + e.issues[0].message)
    if (e instanceof SyntaxError) return fail('Invalid JSON')
    console.error('Round request failed:', e instanceof Error ? e.name : 'Request error')
    return fail('Operation failed. Check your configuration or reload.', 500)
  }
}
