import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FilePlus2,
  FolderPlus,
  Folder,
  Lock,
  MoreHorizontal,
  Search,
} from 'lucide-react'
import { useState } from 'react'
import type { Files } from '@/types'
import { safePath } from '@/utils/files'
import { toast } from 'sonner'
export function Explorer({
  files,
  base,
  current,
  open,
  locked,
  change,
  search,
}: {
  files: Files
  base: Files
  current: string
  open: (p: string) => void
  locked: string[]
  change: (f: Files) => void
  search: boolean
}) {
  const [closed, toggle] = useState<string[]>([]),
    [q, query] = useState(''),
    [menu, show] = useState('')
  function edit(p: string, op: string) {
    const next = { ...files },
      folder = op === 'Folder'
    if (op === 'Delete') {
      if (!confirm('Delete ' + p + '?')) return
      delete next[p]
    } else {
      let path = prompt(op + ' path', p || 'src/')
      if (!path) return
      if (folder) path += '/index.js'
      if (
        !safePath(path) ||
        path in files ||
        locked.includes(path) ||
        Object.keys(files).some((x) => x.startsWith(path + '/') || path.startsWith(x + '/'))
      )
        return toast.error('Choose an unused, valid relative path')
      next[path] = files[p] || ''
      if (p) delete next[p]
      open(path)
    }
    change(next)
    show('')
  }
  function tree(root: string, level: number): React.ReactNode {
    const nodes = [
      ...new Set(
        Object.keys(files)
          .filter((x) => x.startsWith(root))
          .map((x) => x.slice(root.length).split('/')[0]),
      ),
    ].sort()
    return nodes.map((x) => {
      const p = root + x,
        off = closed.includes(p),
        style = { paddingLeft: 10 + level * 13 }
      if (!(p in files))
        return (
          <div key={p}>
            <button
              style={style}
              onClick={() => toggle(off ? closed.filter((i) => i !== p) : [...closed, p])}
            >
              {off ? <ChevronRight /> : <ChevronDown />}
              <Folder />
              {x}
            </button>
            {!off && tree(p + '/', level + 1)}
          </div>
        )
      return (
        <div
          key={p}
          onContextMenu={(e) => {
            e.preventDefault()
            show(menu === p ? '' : p)
          }}
        >
          <div className={'row ' + (p === current ? 'chosen' : '')}>
            <button style={style} onClick={() => open(p)}>
              <FileCode2 className="accent" />
              <span className="truncate">{x}</span>
              {locked.includes(p) ? <Lock /> : base[p] !== files[p] ? ' •' : ''}
            </button>
            {!locked.includes(p) && (
              <button title={'Options for ' + p} onClick={() => show(menu === p ? '' : p)}>
                <MoreHorizontal />
              </button>
            )}
          </div>
          {menu === p && !locked.includes(p) && (
            <div className="row">
              <button onClick={() => edit(p, 'Rename')}>Rename</button>
              <button onClick={() => edit(p, 'Delete')}>Delete</button>
            </div>
          )}
        </div>
      )
    })
  }
  return (
    <div className="tree">
      {search ? (
        <>
          <div className="bar">
            <Search />
            <input placeholder="Search all files" value={q} onChange={(e) => query(e.target.value)} />
          </div>
          {Object.entries(files)
            .filter(([p, v]) => (p + ' ' + v).toLowerCase().includes(q.toLowerCase()))
            .map(([p, v]) => (
              <button key={p} onClick={() => open(p)}>
                {p}{' '}
                {q && (
                  <small className="truncate">
                    {v.split('\n').find((l) => l.toLowerCase().includes(q.toLowerCase()))}
                  </small>
                )}
              </button>
            ))}
        </>
      ) : (
        <>
          <div className="bar">
            <strong>Explorer</strong>
            <div className="grow" />
            <button title="New file" onClick={() => edit('', 'File')}>
              <FilePlus2 />
            </button>
            <button title="New folder with index.js" onClick={() => edit('', 'Folder')}>
              <FolderPlus />
            </button>
          </div>
          {tree('', 0)}
        </>
      )}
    </div>
  )
}
