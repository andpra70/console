import type { ContainerAction, ContainerRow, ContainerStats } from '../../shared/containers'

export interface ContainerActionsProps {
  container: ContainerRow
  busy?: { id: string; action: ContainerAction }
  onAction: (container: ContainerRow, action: ContainerAction) => void
}
export interface ContainerDetailProps extends ContainerActionsProps {
  revision: number
  onClose: () => void
  actionError: string
  actionMessage: string
}
export interface ContainerFilesProps {
  id: string
}
export interface ContainerStatsProps {
  stats: ContainerStats | null
}

export type ContainerSortColumn = 'name' | 'image' | 'status' | 'cpu' | 'memory' | 'network' | 'disk' | 'pids' | 'ports'
export interface ContainerSort {
  column: ContainerSortColumn
  descending: boolean
}
export interface ContainerColumn {
  id: ContainerSortColumn
  label: string
  description?: string
}
