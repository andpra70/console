import { apiUrl } from '../services/api'
import { authenticatedFetch } from '../auth/profileWidget'

export async function connectTerminal(signal: AbortSignal, container?: string) {
  const response = await authenticatedFetch(apiUrl('terminal-ticket'), { method: 'POST', signal })
  if (!response.ok) throw new Error('Accesso al terminale negato.')
  const { ticket } = await response.json()
  signal.throwIfAborted()
  const url = apiUrl('terminal')
  url.searchParams.set('ticket', ticket)
  if (container) url.searchParams.set('container', container)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(url)
  socket.binaryType = 'arraybuffer'
  return socket
}
