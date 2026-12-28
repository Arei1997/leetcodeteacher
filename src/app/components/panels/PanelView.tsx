import type { Panel } from '../../../types'
import { panelMetricKey, type VisualMetrics } from '../../lib/visualMetrics'
import { ArrayPanel } from './ArrayPanel'
import { MapPanel } from './MapPanel'
import { StackPanel } from './StackPanel'
import { QueuePanel } from './QueuePanel'
import { LinkedListPanel } from './LinkedListPanel'
import { TreePanel } from './TreePanel'
import { VarsPanel } from './VarsPanel'

interface PanelViewProps {
  panel: Panel
  metrics?: VisualMetrics
  prevPanel?: Panel
}

export function PanelView({ panel, metrics, prevPanel }: PanelViewProps) {
  const m = metrics?.byKey[panelMetricKey(panel)]

  switch (panel.kind) {
    case 'array':
      return <ArrayPanel panel={panel} metrics={m?.array} />
    case 'map':
      return <MapPanel panel={panel} maxEntries={m?.mapMaxEntries} />
    case 'stack':
      return <StackPanel panel={panel} maxItems={m?.stackMaxItems} />
    case 'queue':
      return <QueuePanel panel={panel} />
    case 'linked-list':
      return (
        <LinkedListPanel
          panel={panel}
          maxPointersPerNode={m?.linkedListMaxPointersPerNode}
          reserveBackArc={m?.linkedListHasBackArc}
          reserveJumpArc={m?.linkedListHasJumpArc}
        />
      )
    case 'tree':
      return <TreePanel panel={panel} minHeight={m?.treeMaxHeight} />
    case 'vars': {
      const prevVars =
        prevPanel && prevPanel.kind === 'vars'
          ? Object.fromEntries(prevPanel.vars.map((v) => [v.name, v.value]))
          : undefined
      return <VarsPanel panel={panel} prevVars={prevVars} />
    }
  }
}
