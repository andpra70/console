import { apiUrl } from '../services/api'
import { authenticatedFetch } from '../auth/profileWidget'

export async function connectTerminal(signal: AbortSignal) {
  const response = await authenticatedFetch(apiUrl('terminal-ticket'), { method: 'POST', signal })
  if (!response.ok) throw new Error('Accesso al terminale negato.')
  const { ticket } = await response.json()
  signal.throwIfAborted()
  const url = apiUrl('terminal')
  url.searchParams.set('ticket', ticket)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(url)
  socket.binaryType = 'arraybuffer'
  return socket
}
