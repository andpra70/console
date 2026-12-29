export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'failed'

export interface TerminalToolbarProps {
  status: ConnectionState
  onReconnect: () => void
}

export interface TerminalProps {
  active: boolean
}

export interface TerminalScreenProps {
  active: boolean
  onStatus: (state: ConnectionState) => void
}
