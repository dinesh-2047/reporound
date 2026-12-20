import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import type { ReactNode } from 'react'
export function Panes({
  left,
  right,
  editor,
  bottom,
}: {
  left: ReactNode
  right: ReactNode
  editor: ReactNode
  bottom: ReactNode
}) {
  return (
    <PanelGroup direction="horizontal" autoSaveId="rr-workbench">
      {left && (
        <>
          <Panel id="left" order={1} defaultSize={25} minSize={19} maxSize={40}>
            {left}
          </Panel>
          <PanelResizeHandle className="handle" />
        </>
      )}
      <Panel order={2} id="main" minSize={25}>
        <PanelGroup direction="vertical" autoSaveId="rr-y">
          <Panel minSize={20}>{editor}</Panel>
          <PanelResizeHandle className="handle" />
          <Panel minSize={8} defaultSize={31}>
            {bottom}
          </Panel>
        </PanelGroup>
      </Panel>
      {right && (
        <>
          <PanelResizeHandle className="handle" />
          <Panel id="right" order={3} minSize={20} defaultSize={25}>
            {right}
          </Panel>
        </>
      )}
    </PanelGroup>
  )
}
