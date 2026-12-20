import mongoose from 'mongoose'
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import { model, type Kind } from '@/models'
const uri = process.env.MONGODB_URI
let connection: Promise<typeof mongoose> | undefined
function folder(k: Kind) {
  if (process.env.VERCEL) throw Error('Configure MONGODB_URI on Vercel')
  const dir = path.join(process.cwd(), '.data', 'store', k)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}
const file = (k: Kind, key: string) =>
  path.join(folder(k), createHash('sha256').update(key).digest('hex') + '.json')
async function db(k: Kind) {
  await (connection ??= mongoose
    .connect(uri!, { maxPoolSize: 6, serverSelectionTimeoutMS: 7000 })
    .catch((e) => {
      connection = undefined
      throw e
    }))
  return model(k)
}
export async function get<T>(k: Kind, key: string): Promise<T | undefined> {
  if (uri) return (await (await db(k)).findOne({ key }).lean())?.value as T | undefined
  const p = file(k, key)
  if (fs.existsSync(p)) {
    const row = JSON.parse(fs.readFileSync(p, 'utf8'))
    if (!row.expiresAt || Date.parse(row.expiresAt) > Date.now()) return row.value
  }
}
export async function list<T>(k: Kind, owner?: string, limit = 500, skip = 0): Promise<T[]> {
  if (uri)
    return (
      await (
        await db(k)
      )
        .find(owner ? { owner } : {})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
    ).map((d) => d.value as T)
  const dir = folder(k)
  return fs
    .readdirSync(dir)
    .filter((x) => x.endsWith('.json'))
    .map((x) => JSON.parse(fs.readFileSync(path.join(dir, x), 'utf8')))
    .filter(
      (x) => (!owner || x.owner === owner) && (!x.expiresAt || Date.parse(x.expiresAt) > Date.now()),
    )
    .sort((a, b) => b.created - a.created)
    .slice(skip, skip + limit)
    .map((x) => x.value)
}
export async function put(
  k: Kind,
  key: string,
  value: unknown,
  owner = '',
  revision = 0,
  expected?: number,
  ttl?: number,
) {
  const row = { key, value, owner, revision, expiresAt: ttl ? new Date(Date.now() + ttl) : undefined }
  if (uri) {
    const m = await db(k)
    if (expected !== undefined)
      return (
        (await m.updateOne({ key, revision: expected }, { $set: row }, { runValidators: true }))
          .matchedCount === 1
      )
    await m.updateOne({ key }, { $set: row }, { upsert: true, runValidators: true })
    return true
  }
  const p = file(k, key),
    prev = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null
  if (expected !== undefined && prev?.revision !== expected) return false
  const tmp = p + randomUUID()
  fs.writeFileSync(tmp, JSON.stringify({ ...row, created: prev?.created || Date.now() }), {
    mode: 0o600,
  })
  fs.renameSync(tmp, p)
  return true
}
export async function limit(key: string, max: number) {
  const minute = Math.floor(Date.now() / 60000),
    id = key + '-' + minute
  if (uri) {
    const row = await (
      await db('Rate')
    ).findOneAndUpdate(
      { key: id },
      { $inc: { revision: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + 120000), value: true } },
      { upsert: true, returnDocument: 'after' },
    )
    return row!.revision <= max
  }
  const p = file('Rate', key),
    r = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}
  const n = r.minute === minute ? r.n + 1 : 1
  fs.writeFileSync(p, JSON.stringify({ minute, n }))
  return n <= max
}

// Chat and editor saves can overlap. Each updates only the fields it owns.
export async function patchSession(
  key: string,
  owner: string,
  fields: Partial<import('@/types').Session>,
  guard: { rev: number } | { messages: number },
) {
  const kind = 'AssessmentSession'
  if (uri) {
    const changes: Record<string, unknown> = {}
    for (const [name, value] of Object.entries(fields)) changes['value.' + name] = value
    if (fields.rev !== undefined) changes.revision = fields.rev
    const match = 'rev' in guard ? { revision: guard.rev } : { 'value.messages': guard.messages }
    const result = await (
      await db(kind)
    ).updateOne({ key, owner, 'value.submitted': false, ...match }, { $set: changes })
    return result.matchedCount === 1
  }
  const p = file(kind, key)
  if (!fs.existsSync(p)) return false
  const current = JSON.parse(fs.readFileSync(p, 'utf8')).value as import('@/types').Session
  if (
    current.owner !== owner ||
    current.submitted ||
    ('rev' in guard ? guard.rev !== current.rev : guard.messages !== current.messages)
  )
    return false
  return put(kind, key, { ...current, ...fields }, owner, fields.rev ?? current.rev, current.rev)
}
