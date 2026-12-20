import type { Runtime } from '@/lib/webcontainer/runtime'
import { useState } from 'react'
import { Monitor, Tablet, Smartphone, RefreshCw, ExternalLink, Square, Play } from 'lucide-react'
import { toast } from 'sonner'
export function Preview({
  url,
  stop,
  launch,
  api,
  initialPath,
  client,
}: {
  client: Runtime | null
  url: string
  stop: () => void
  launch: () => void
  api: boolean
  initialPath: string
}) {
  const [width, size] = useState(0),
    [rev, refresh] = useState(0),
    [testing, toggle] = useState(api)
  const [method, verb] = useState('GET'),
    [path, route] = useState(initialPath),
    [headers, setHeaders] = useState('{"Content-Type":"application/json"}'),
    [body, payload] = useState('{"id":"A","sku":"pen","qty":1}'),
    [history, add] = useState<string[]>([])
  async function send() {
    try {
      const target = new URL(path, url)
      if (target.origin !== new URL(url).origin || !path.startsWith('/'))
        throw Error('Only local challenge paths are allowed')
      if (!client) throw Error('Runtime unavailable')
      const start = performance.now(),
        r = await client.request(
          path,
          method,
          JSON.parse(headers),
          method === 'GET' ? undefined : JSON.stringify(JSON.parse(body)),
        )
      let text = r.text
      try {
        text = JSON.stringify(JSON.parse(text), null, 2)
      } catch {}
      add((h) =>
        [
          method +
            ' ' +
            path +
            ' · ' +
            r.status +
            ' · ' +
            Math.round(performance.now() - start) +
            ' ms\n' +
            text,
          ...h,
        ].slice(0, 15),
      )
    } catch (e) {
      toast.error(String(e))
    }
  }
  if (!url)
    return (
      <div className="pad stack">
        <h3>Project preview</h3>
        <p>Start the development server to see your app here. Check Output for startup errors.</p>
        <button className="btn" onClick={launch}>
          <Play /> Run project
        </button>
      </div>
    )
  return (
    <div className="stack h-full">
      <div className="bar">
        <button title="Stop server" onClick={stop}>
          <Square />
        </button>
        <button title="Reload preview" onClick={() => refresh(rev + 1)}>
          <RefreshCw />
        </button>
        {[Monitor, Tablet, Smartphone].map((Icon, i) => (
          <button
            key={i}
            title={['Desktop', 'Tablet', 'Mobile'][i]}
            onClick={() => size([0, 768, 375][i])}
          >
            <Icon />
          </button>
        ))}
        <a href={url} target="_blank" rel="noreferrer">
          <ExternalLink />
        </a>
        <button onClick={() => toggle(!testing)}>{testing ? 'Preview' : 'API tester'}</button>
      </div>
      <small className="truncate px-3">{url}</small>
      {testing ? (
        <div className="pad stack">
          <div className="row">
            <select value={method} onChange={(e) => verb(e.target.value)}>
              {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <input
              className="grow"
              aria-label="Path and query"
              value={path}
              onChange={(e) => route(e.target.value)}
            />
          </div>
          Request headers
          <textarea value={headers} onChange={(e) => setHeaders(e.target.value)} />
          JSON body
          <textarea value={body} onChange={(e) => payload(e.target.value)} />
          <button className="btn primary" onClick={send}>
            Send request
          </button>
          {history.map((s, i) => (
            <pre key={i}>{s}</pre>
          ))}
        </div>
      ) : (
        <div className="grow overflow-auto">
          <iframe
            key={rev}
            className="bg-white h-full"
            title="Running project"
            src={url}
            style={{ width: width || '100%' }}
            sandbox="allow-scripts allow-forms allow-same-origin"
          />
        </div>
      )}
    </div>
  )
}
