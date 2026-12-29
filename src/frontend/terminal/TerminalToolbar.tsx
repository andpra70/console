import type { TerminalToolbarProps } from './types'
import type { ConnectionState } from './types'

const labels: Record<ConnectionState, string> = {
  connecting: 'Connessione…',
  connected: 'Connesso',
  disconnected: 'Disconnesso',
  failed: 'Connessione al terminale non riuscita',
}

export default function TerminalToolbar({ status, onReconnect }: TerminalToolbarProps) {
  return (
    <div className="toolbar">
      <span role="status">{labels[status]}</span>
      <button type="button" disabled={status === 'connecting' || status === 'connected'} onClick={onReconnect}>
        Riconnetti
      </button>
    </div>
  )
}
