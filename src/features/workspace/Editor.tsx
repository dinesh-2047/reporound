'use client'
import Monaco, { DiffEditor, loader } from '@monaco-editor/react'
import { casePath } from '@/lib/evaluation/cases'
import { useEditor } from '@/stores/editor'
import type { Session } from '@/types'
loader.config({ paths: { vs: window.location.origin + '/vs' } })
export default function Editor({
  path,
  code,
  original,
  write,
  light,
  cursors,
  select,
  readOnly,
  report,
}: {
  report: (p: string, messages: string[]) => void
  path: string
  code: string
  original?: string
  write: (s: string) => void
  light: boolean
  cursors: Session['cursors']
  select: (s: string) => void
  readOnly: boolean
}) {
  const { fontSize, minimap, wrap } = useEditor()
  const language =
    (
      {
        js: 'javascript',
        jsx: 'javascript',
        ts: 'typescript',
        tsx: 'typescript',
        md: 'markdown',
        css: 'css',
        html: 'html',
        json: 'json',
      } as Record<string, string>
    )[path.split('.').pop()!] || 'plaintext'
  const theme = light ? 'vs' : 'vs-dark'
  const options = {
    fontSize,
    lineHeight: Math.round(fontSize * 1.55),
    lineNumbersMinChars: 3,
    minimap: { enabled: minimap },
    automaticLayout: true,
    readOnly,
    wordWrap: wrap ? ('on' as const) : ('off' as const),
    scrollBeyondLastLine: false,
    fontFamily: 'var(--font-geist-mono), monospace',
    padding: { top: 14 },
    tabSize: 2,
    formatOnPaste: true,
  }
  if (original !== undefined)
    return (
      <DiffEditor
        original={original}
        modified={code}
        language={language}
        theme={theme}
        options={{ ...options, readOnly: true, renderSideBySide: true }}
      />
    )
  return (
    <Monaco
      beforeMount={(m) => {
        const ts = m.languages.typescript
        ts.typescriptDefaults.setCompilerOptions({
          jsx: ts.JsxEmit.React,
          allowJs: true,
          allowSyntheticDefaultImports: true,
          target: ts.ScriptTarget.ESNext,
          module: ts.ModuleKind.ESNext,
        })
      }}
      onValidate={(markers) =>
        report(
          path,
          markers
            .filter((m) => m.severity === 8 && !['2307', '2792', '7016'].includes(String(m.code)))
            .map((m) => path + ':' + m.startLineNumber + ' ' + m.message),
        )
      }
      path={path}
      theme={theme}
      value={code}
      language={language}
      options={options}
      onChange={(s) => write(s ?? '')}
      keepCurrentModel
      onMount={(ed, m) => {
        m.editor.defineTheme('rr', {
          base: 'vs-dark',
          inherit: true,
          rules: [
            { token: 'comment', foreground: '9992B3' },
            { token: 'number', foreground: 'FCA68B' },
            { token: 'type.identifier', foreground: '8BCBFF' },
            { token: 'keyword', foreground: 'C3A6FF' },
            { token: 'string', foreground: 'FFBB85' },
          ],
          colors: { 'editor.background': '#151422', 'editor.lineHighlightBackground': '#211f31' },
        })
        if (!light) m.editor.setTheme('rr')
        // A form edit can change the file while Monaco retains a hidden model.
        if (path === casePath && ed.getValue() !== code) ed.setValue(code)
        if (cursors[path]) ed.setPosition(cursors[path])
        ed.onDidChangeCursorPosition((e) => {
          cursors[path] = e.position
        })
        ed.onDidChangeCursorSelection((e) =>
          select(ed.getModel()?.getValueInRange(e.selection).slice(0, 2500) || ''),
        )
        ed.addCommand(
          m.KeyMod.CtrlCmd | m.KeyCode.KeyS,
          () => void ed.getAction('editor.action.formatDocument')?.run(),
        )
      }}
    />
  )
}
