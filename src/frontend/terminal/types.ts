export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'failed'

export interface TerminalToolbarProps {
  status: ConnectionState
  onReconnect: () => void
}

export interface TerminalProps {
  active: boolean
  container?: string
}

export interface TerminalScreenProps {
  active: boolean
  container?: string
  onStatus: (state: ConnectionState) => void
}
