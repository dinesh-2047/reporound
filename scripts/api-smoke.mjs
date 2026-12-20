// Run against a local guest installation. Creates one timed practice record.
import assert from 'node:assert/strict'
const origin = process.env.BASE_URL || 'http://127.0.0.1:3000'
function guest() {
  let cookie = ''
  return async (op, data = {}, code = 200) => {
    const res = await fetch(origin + '/api/round', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin },
      body: JSON.stringify({ op, ...data }),
    })
    cookie = res.headers.get('set-cookie')?.split(';')[0] || cookie
    const text = await res.text()
    assert.equal(res.status, code, op + ' ' + text.slice(0, 200))
    return op === 'mentor' ? text : JSON.parse(text)
  }
}
const a = guest(),
  b = guest()
const home = await a('home')
assert(home.cards.length >= 5)
await a('admin', {}, 403)
const { id } = await a('start', { slug: 'shopping-cart', timed: true, record: true })
const { session: s, challenge: c } = await a('open', { id })
assert(s.expires - s.start === c.minutes * 60000)
assert.equal(c.hints.length, 0)
assert(!JSON.stringify(c).includes('reference/'))
await b('open', { id }, 404)
await a('save', { ...s, delta: { '../secret': 'oops' } }, 400)
await a('save', { ...s, delta: { 'checks.mjs': 'oops' } }, 400)
await a('save', { ...s, events: [{ kind: 'Open', file: s.current, at: Date.now() }] })
await a('save', s, 409)
const prompt = { id, mode: 'Give hint', path: c.entry, selected: '', errors: '', q: 'Help' }
for (let n = 1; n <= 3; n++) assert((await a('mentor', prompt)).includes('Hint ' + n))
await a('clear', { id })
await a('mentor', prompt, 429)
const first = await a('submit', { id })
assert.deepEqual(await a('submit', { id }), first)
assert.equal(first.score, 0)
assert.equal(first.hints, 3)
await b('report', { id }, 404)
const report = await a('report', { id })
assert.equal(report.events[0].kind, 'Open')
assert.equal(report.challenge.explanation, '')
console.log(
  'Guest isolation, admin gate, timing, validation, conflict detection, mentor limits, repeat submit and replay passed.',
)
