import type { Cell, DataTable, Format, Section, Sample } from '../../shared/dashboard'

export type DashboardSection = Section | 'containers'

export interface SectionInfo {
  name: string
  title: string
  icon: string
}
export interface NavigationProps {
  current: DashboardSection
  onChange: (id: DashboardSection) => void
}
export interface RefreshProps {
  timestamp?: number
  pending: boolean
  paused: boolean
  onPause: () => void
  onRefresh: () => void
}
export interface DashboardTableProps {
  table: DataTable
  compact: boolean
}
export interface CellProps {
  value: Cell
  format?: Format
}
export interface TrendProps {
  history: Sample[]
  section: 'network' | 'memory' | 'status'
}
export interface Series {
  label: string
  color: string
  field: 'cpu' | 'ram' | 'rx' | 'tx'
}
