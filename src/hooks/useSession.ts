import { useRef, useState, useEffect, useCallback } from 'react'
import { set, del, get } from 'idb-keyval'
import { toast } from 'sonner'
import type { Open, Session, EventRow } from '@/types'
import { request } from '@/services/client'
type Local = { session: Session; events: EventRow[] }
export async function openSession(id: string) {
  const [data, local] = await Promise.all([
    request<Open>('open', { id }),
    get<Local>(id).catch(() => undefined),
  ])
  if (local && local.session.owner === data.session.owner) {
    if (local.session.rev === data.session.rev) {
      const { tabs, delta, current, cursors, active, results } = local.session
      Object.assign(data.session, { tabs, delta, current, cursors, active, results })
      return { ...data, events: local.events }
    }
    if (
      JSON.stringify(local.session.delta) !== JSON.stringify(data.session.delta) &&
      confirm(
        'A newer server copy exists. Restore this device’s unsynced edits over it? Cancel keeps the server copy.',
      )
    ) {
      data.session.delta = local.session.delta
      data.session.results = []
    }
  }
  return { ...data, events: [] as EventRow[] }
}
export function useSession(data: Open & { events: EventRow[] }) {
  const s = data.session
  const [status, label] = useState('Saved'),
    [now, tick] = useState(data.now)
  const [initialOffset] = useState(() => data.now - Date.now())
  const offset = useRef(initialOffset),
    events = useRef(data.events),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const generation = useRef(0),
    saving = useRef(Promise.resolve()),
    done = useRef(false)
  const add = useCallback(
    (event: Omit<EventRow, 'at'>) => {
      if (s.record) events.current.push({ ...event, at: Date.now() + offset.current })
    },
    [s],
  )
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    const save = async () => {
      if (done.current) return
      const stamp = generation.current
      label('Saving…')
      const batch = events.current.slice(0, 200)
      const saved = await request<{ rev: number; now: number }>('save', {
        id: s.id,
        rev: s.rev,
        tabs: s.tabs,
        current: s.current,
        cursors: s.cursors,
        delta: s.delta,
        results: s.results,
        active: s.active,
        events: batch,
      })
      s.rev = saved.rev
      offset.current = saved.now - Date.now()
      events.current.splice(0, batch.length)
      if (stamp === generation.current && !events.current.length) {
        await del(s.id).catch(() => {})
        label('Saved')
      } else {
        await set(s.id, { session: s, events: events.current }).catch(() => {})
        label('Pending')
      }
    }
    const p = saving.current.catch(() => {}).then(save)
    saving.current = p
    return p.catch((e) => {
      label('Pending sync')
      if (e.message === 'Submitted') location.replace('/results/' + s.id)
      throw e
    })
  }, [s])
  const dirty = useCallback(() => {
    generation.current++
    label('Pending')
    void set(s.id, { session: s, events: events.current }).catch(() =>
      label('Local storage unavailable'),
    )
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () => void flush().catch((e) => toast.error(e.message, { id: 'autosave' })),
      1000,
    )
  }, [s, flush])
  const finish = useCallback(
    async (expired = false) => {
      if (done.current) return
      if (!expired) await flush()
      done.current = true
      try {
        await request('submit', { id: s.id })
        await del(s.id).catch(() => {})
        location.replace('/results/' + s.id)
      } catch (e) {
        done.current = false
        toast.error(String(e), { id: 'submit' })
      }
    },
    [s, flush],
  )
  useEffect(() => {
    let prev = Infinity,
      active = 0
    const handle = setInterval(() => {
      const n = Date.now() + offset.current
      tick(n)
      if (document.visibilityState === 'visible') {
        s.active++
        active++
      }
      if (active >= 20) {
        active = 0
        void flush().catch(() => {})
      }
      if (!s.expires) return
      const left = s.expires - n
      if (left <= 0) {
        void finish(true)
        return
      }
      for (const mins of [5, 1])
        if (prev > mins * 60000 && left <= mins * 60000 && prev !== Infinity)
          toast.warning(mins + ' min remaining')
      prev = left
    }, 1000)
    const online = () => void flush().catch(() => {})
    window.addEventListener('online', online)
    return () => {
      clearTimeout(timer.current)
      clearInterval(handle)
      window.removeEventListener('online', online)
    }
  }, [flush, finish, s])
  return {
    dirty,
    flush,
    finish,
    add,
    status,
    seconds: Math.max(0, Math.floor((s.expires ? s.expires - now : now - s.start) / 1000)),
  }
}
