import { useState } from 'react'

import {
  ArrowRight,
  Play,
  Terminal,
  FileCode2,
  ChevronDown,
  FolderOpen,
  GitBranch,
  Sparkles,
  SquareTerminal,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'

import { start } from '@/features/challenges/Catalog'
import { OfflineProvider } from '@/lib/evaluation'
import type { Challenge, Result } from '@/types'
import { toast } from 'sonner'
export default function Demo() {
  const { data } = useQuery<{ c: Challenge; runner: string }>({
    queryKey: ['demo'],
    queryFn: async () => {
      const res = await fetch('/api/demo')
      if (!res.ok) throw Error('Demo unavailable')
      return res.json()
    },
  })
  const [file, view] = useState('src/cart.js'),
    [results, set] = useState<Result[]>([]),
    [tab, select] = useState('Brief'),
    [busy, loading] = useState(false)
  async function run() {
    if (!data) return
    try {
      loading(true)
      select('Tests')
      set(await new OfflineProvider().evaluate(data.c, data.c.files, data.runner))
    } catch (e) {
      toast.error(String(e))
    } finally {
      loading(false)
    }
  }
  const source = data?.c.files[file] || ''
  return (
    <div className="demo">
      <div className="window">
        <i />
        <i />
        <i />
        <span className="row">
          <GitBranch /> shopping-cart / main
        </span>
        <button aria-label="Open full workspace" onClick={() => start('shopping-cart')}>
          <SquareTerminal />
        </button>
      </div>
      <div className="dgrid">
        <div className="dtree">
          <small>EXPLORER</small>
          <b>
            <ChevronDown /> <FolderOpen /> src
          </b>
          {['src/cart.js', 'index.js', 'checks.mjs', 'README.md'].map((p) => (
            <button key={p} className={p === file ? 'active' : ''} onClick={() => view(p)}>
              <FileCode2 />
              {p.split('/').pop()}
            </button>
          ))}
        </div>
        <div className="min-w-0">
          <div className="dtab">
            <span>
              <FileCode2 />
              {file.split('/').pop()}
            </span>
            <button disabled={!data || busy} onClick={run}>
              <Play />
              Run tests
            </button>
          </div>
          <div className="codebox" key={file}>
            {source.split('\n').map((line, i) => (
              <div key={i}>
                <em>{i + 1}</em>
                {line
                  .split(
                    /(\/\/.*|\b(?:return|export|function|const|import|from)\b|\b(?:total|update|map|reduce|round)\b|\b\d+\b)/g,
                  )
                  .map((word, j) => (
                    <span
                      key={j}
                      style={{
                        color: word.startsWith('//')
                          ? '#788795'
                          : /^(return|export|function|const|import|from)$/.test(word)
                            ? '#c6a9ff'
                            : /^(total|update|map|reduce|round)$/.test(word)
                              ? '#80d2ff'
                              : /^\d+$/.test(word)
                                ? '#ffbc79'
                                : 'inherit',
                      }}
                    >
                      {word}
                    </span>
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="dbottom">
        <div className="row">
          {['Brief', 'Tests', 'Mentor', 'Terminal'].map((t) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => select(t)}>
              {t === 'Mentor' && <Sparkles />}
              {t === 'Terminal' && <Terminal />}
              {t}
            </button>
          ))}
        </div>
        <div className="demoText">
          {tab === 'Brief' ? (
            <>
              <strong>01</strong> Repair the quantity update in <span>cart.js</span>. Run the tests to
              see what breaks.
            </>
          ) : tab === 'Tests' ? (
            busy ? (
              'Checking cart…'
            ) : results.length ? (
              <>
                <span>{results.filter((t) => t.status === 'passed').length} passed</span> ·{' '}
                {results.filter((t) => t.status === 'failed').length} failed
                <br />
                {results.find((t) => t.status === 'failed')?.error}
              </>
            ) : (
              'Click Run tests to check the starter in your browser.'
            )
          ) : tab === 'Mentor' ? (
            data?.c.hints[0]
          ) : (
            <button onClick={() => start('shopping-cart')}>
              Open the interactive shell in the workspace <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
