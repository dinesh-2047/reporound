'use client'
import { preload } from 'react-dom'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { openSession } from '@/hooks/useSession'
import { Workspace } from '@/features/workspace/Workspace'
export default function Page() {
  preload('/vs/loader.js', { as: 'script' })
  preload('/vs/editor/editor.main.js', { as: 'script' })
  preload('/vs/editor/editor.main.css', { as: 'style' })
  const { id } = useParams<{ id: string }>()
  const [data, set] = useState<Awaited<ReturnType<typeof openSession>>>(),
    [error, fail] = useState('')
  useEffect(() => {
    let live = true
    openSession(id)
      .then((d) => {
        if (live) set(d)
      })
      .catch((e) => {
        if (e.message === 'Submitted') location.replace('/results/' + id)
        else fail(e.message)
      })
    return () => {
      live = false
    }
  }, [id])
  return data ? (
    <Workspace data={data} />
  ) : (
    <main className="wrap section">
      <div className="card row flex-wrap">
        <span>{error || 'Opening repository…'}</span>
        {error && (
          <a className="btn primary" href="/login">
            Sign in
          </a>
        )}
        <a className="accent" href="/challenges">
          Challenges
        </a>
      </div>
    </main>
  )
}
