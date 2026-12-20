import { useRef, useState } from 'react'
import type { Files } from '@/types'

// A small, explicit command set works before the remote runtime connects.
// Never send input to the host or evaluate it as script.
export function QuickTerminal({
  files,
  run,
  error,
  canTest,
}: {
  files: Files
  run: () => void
  error: string
  canTest: boolean
}) {
  const [history, print] = useState('')
  const [command, write] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const commands = 'ls   cat <file>   pwd   clear' + (canTest ? '   npm test' : '')
  function execute() {
    const value = command.trim()
    write('')
    if (value === 'clear') {
      print('')
      return
    }
    let result = ''
    if (value === 'pwd') result = '/project'
    else if (value === 'ls') result = Object.keys(files).join('  ')
    else if (value.startsWith('cat ')) {
      const name = value.slice(4).trim().replace(/^\.\//, '')
      result = Object.hasOwn(files, name) ? files[name] : 'File not found'
    } else if (canTest && value === 'npm test') {
      run()
      result = 'See Test results.'
    } else result = commands
    print((h) => (h + '❯ ' + value + '\n' + result + '\n').slice(-16000))
    requestAnimationFrame(() => input.current?.scrollIntoView({ block: 'nearest' }))
  }
  return (
    <div className="quickTerminal" onClick={() => input.current?.focus()}>
      <div>
        <span>Browser terminal</span> · {error || 'Connecting to the full Node shell…'}
      </div>
      <div>Commands &nbsp; {commands}</div>
      <pre>{history}</pre>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          execute()
        }}
      >
        <span>❯</span>
        <input
          ref={input}
          aria-label="Browser command"
          value={command}
          onChange={(e) => write(e.target.value)}
          autoCapitalize="off"
          spellCheck={false}
          autoComplete="off"
        />
      </form>
    </div>
  )
}
