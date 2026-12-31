export interface ContainerRow {
  ID: string
  Names: string
  Image: string
  State: string
  Status: string
  Ports: string
}
export interface ContainerStats {
  ID: string
  CPUPerc: string
  MemUsage: string
  MemPerc: string
  NetIO: string
  BlockIO: string
  PIDs: string
}
export type ContainerView = 'overview' | 'activity' | 'logs' | 'storage' | 'network' | 'parameters' | 'terminal' | 'stats' | 'files'
export interface ContainerList {
  containers: ContainerRow[]
  stats: ContainerStats[]
}

export type ContainerAction = 'stop' | 'restart'
export interface ContainerFileEntry {
  name: string
  kind: 'directory' | 'file' | 'symlink'
}
export interface ContainerFiles {
  path: string
  entries?: ContainerFileEntry[]
  content?: string
}
