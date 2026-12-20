import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { request } from '@/services/client'
import type { Challenge, Identity, Report, Files } from '@/types'
import { safePath } from '@/utils/files'
import { Attempts } from '../dashboard/Dashboard'
import { start } from '../challenges/Catalog'
type AdminData = { items: Challenge[]; users: Identity[]; reports: Report[] }
async function github(input: string) {
  if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(input))
    throw Error('Use a public GitHub repository URL without a trailing slash')
  const repo = input.slice(19)
  const res = await fetch('https://api.github.com/repos/' + repo + '/git/trees/HEAD?recursive=1')
  if (!res.ok) throw Error('Repository unavailable or GitHub rate limited')
  const { tree, truncated } = (await res.json()) as {
    tree: { path: string; sha: string; size: number; type: string; mode: string }[]
    truncated: boolean
  }
  const blobs = tree.filter(
    (t) =>
      t.type === 'blob' &&
      safePath(t.path) &&
      t.mode !== '120000' &&
      /\.(?:js|ts|jsx|tsx|mjs|css|md|html|json)$/.test(t.path) &&
      !t.path.endsWith('-lock.json'),
  )
  if (
    truncated ||
    blobs.length > 45 ||
    blobs.some((t) => t.size > 100000) ||
    blobs.reduce((n, t) => n + t.size, 0) > 500000
  )
    throw Error('Use a small repository up to 45 source files and 500 KB')
  const files: Files = {}
  for (const b of blobs) {
    if (!/^[0-9a-f]{40}$/.test(b.sha)) throw Error('Invalid GitHub object')
    const resp = await fetch('https://api.github.com/repos/' + repo + '/git/blobs/' + b.sha)
    if (!resp.ok) throw Error('Could not read ' + b.path)
    const { content } = await resp.json()
    files[b.path] = new TextDecoder('utf-8', { fatal: true }).decode(
      Uint8Array.from(atob(content), (x) => x.charCodeAt(0)),
    )
  }
  return files
}
async function unpack(file: File) {
  if (file.size > 1000000) throw Error('Limit ZIP to 1 MB')
  const JSZip = (await import('jszip')).default
  const archive = await JSZip.loadAsync(file)
  const items = Object.values(archive.files).filter((f) => !f.dir)
  if (items.length > 150) throw Error('Too many files')
  const files: Files = {}
  let remaining = 500000
  for (const item of items) {
    const name = item.unsafeOriginalName || item.name
    if (!safePath(name) || !/[.](?:[cm]?[jt]sx?|css|md|html|json|txt)$/.test(name))
      throw Error('Unsupported path ' + name)
    const byteCount = (item as unknown as { _data: { uncompressedSize: number } })._data.uncompressedSize
    if (!Number.isSafeInteger(byteCount) || byteCount > 100000 || (remaining -= byteCount) < 0)
      throw Error('Archive exceeds the workspace limit')
    const raw = await item.async('uint8array')
    if (raw.length !== byteCount || raw.includes(0)) throw Error('Invalid file ' + name)
    files[name] = new TextDecoder('utf-8', { fatal: true }).decode(raw)
  }
  return files
}
export function Admin() {
  const [page, go] = useState(0),
    [text, set] = useState(''),
    [versions, history] = useState<Challenge[]>([])
  const { data, refetch, error } = useQuery({
    queryKey: ['admin', page],
    queryFn: () => request<AdminData>('admin', { page }),
    retry: false,
  })
  function edit(c: Challenge) {
    const files = { ...c.files }
    delete files['checks.mjs']
    set(JSON.stringify({ ...c, files }, null, 2))
  }
  async function act(op: string) {
    try {
      if (
        op === 'delete' &&
        !confirm('Archive this challenge? Existing sessions keep their pinned version.')
      )
        return
      const c = await request<Challenge>(op, { item: JSON.parse(text) })
      edit(c)
      toast.success(
        op === 'validate'
          ? 'Valid configuration. Review all code and dependencies before publishing.'
          : 'Saved version ' + c.version,
      )
      void refetch()
    } catch (e) {
      toast.error(String(e))
    }
  }
  async function imported(p: Promise<Files>) {
    try {
      const files = await p
      if (!files['package.json']) throw Error('package.json must be at the root')
      edit({ ...JSON.parse(text), files, published: false })
      toast.success('Imported as an unpublished draft. Review every script and check.')
    } catch (e) {
      toast.error(String(e))
    }
  }
  if (!data) return <p className="section">{error?.message || 'Loading…'}</p>
  return (
    <section className="stack section">
      <h1>Administration</h1>
      <p>
        {data.items.filter((c) => c.published).length} published · {data.users.length} users and{' '}
        {data.reports.length} submissions on this page
      </p>
      <button
        className="btn primary"
        onClick={() => {
          history([])
          edit({
            ...data.items[0],
            slug: 'new-challenge',
            version: 0,
            published: false,
            title: 'New challenge',
          })
        }}
      >
        Create from template
      </button>
      {data.items.map((c) => (
        <div className="card row flex-wrap" key={c.slug}>
          {c.title}{' '}
          <small>
            v{c.version} · {c.published ? 'Live' : 'Draft'}
          </small>
          <button
            className="btn ml-auto"
            onClick={() => {
              edit(c)
              void request<Challenge[]>('versions', { slug: c.slug }).then(history)
            }}
          >
            Edit
          </button>
          <button className="btn" onClick={() => start(c.slug)}>
            Preview
          </button>
        </div>
      ))}
      {text && (
        <>
          <h2>Challenge configuration</h2>
          <p>
            Edit source, test expressions, weights, duration, permissions and hints in JSON. Saving a
            draft creates a version. Set published to true to release. Review imported code before
            previewing.
          </p>
          <div className="row flex-wrap">
            {versions.map((c) => (
              <button
                key={c.version}
                className="btn"
                onClick={() =>
                  edit({ ...c, version: data.items.find((x) => x.slug === c.slug)!.version })
                }
              >
                Restore v{c.version} to editor
              </button>
            ))}
          </div>
          <textarea
            className="font-mono"
            rows={22}
            aria-label="Challenge JSON"
            value={text}
            onChange={(e) => set(e.target.value)}
          />
          <div className="row flex-wrap">
            <button className="btn" onClick={() => act('validate')}>
              Validate
            </button>
            <button className="btn primary" onClick={() => act('publish')}>
              Save version
            </button>
            <button className="btn danger" onClick={() => act('delete')}>
              Delete & archive
            </button>
            <button
              className="btn"
              onClick={() => {
                const repo = prompt('Approved public repository URL')
                if (repo) void imported(github(repo))
              }}
            >
              Import GitHub
            </button>
            <input
              type="file"
              accept=".zip"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void imported(unpack(f))
              }}
            />
          </div>
        </>
      )}
      <h2>Accounts</h2>
      {data.users.map((u) => (
        <div className="row" key={u.id}>
          {u.name}
          <small>{u.id.slice(0, 24)}</small>
          {!u.guest && (
            <select
              value={u.role}
              onChange={(e) =>
                request('role', { user: u.id, role: e.target.value })
                  .then(() => refetch())
                  .catch((e) => toast.error(e.message))
              }
            >
              {['USER', 'ADMIN', 'CONTRIBUTOR'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
        </div>
      ))}
      <h2>Submissions</h2>
      <Attempts reports={data.reports} />
      <div className="row">
        <button className="btn" disabled={!page} onClick={() => go(page - 1)}>
          Previous
        </button>
        <button
          className="btn"
          disabled={Math.max(data.users.length, data.reports.length) < 40}
          onClick={() => go(page + 1)}
        >
          Next
        </button>
      </div>
    </section>
  )
}
