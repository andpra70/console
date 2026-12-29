export const sections = [
  'status', 'users', 'processes', 'memory', 'storage', 'network', 'health', 'syslogs', 'access',
] as const
export type Section = typeof sections[number]
export type Tone = 'ok' | 'warning' | 'critical' | 'neutral' | 'info'
export type Cell = string | number | null
export type Format = 'bytes' | 'rate' | 'percent' | 'duration' | 'number' | 'code' | 'status' | 'http' | 'wrap'
export interface Column {
  label: string
  format?: Format
}
export interface DataTable {
  title: string
  source: string
  columns: Column[]
  rows: Cell[][]
  note?: string
  empty?: string
}
export interface Metric {
  label: string
  value: Cell
  format?: Format
  detail?: string
  tone?: Tone
  percent?: number
}
export interface Sample {
  time: number
  cpu: number | null
  ram: number | null
  rx: number | null
  tx: number | null
}
export interface MemoryBreakdown {
  used: number
  available: number
  swapUsed: number
  swapFree: number
}
export interface Report {
  metrics: Metric[]
  tables: DataTable[]
  sample?: Sample
  memory?: MemoryBreakdown
}
export interface Snapshot extends Report {
  section: Section
  timestamp: number
  hostname: string
  environment: string
}
