import { expect, test } from 'bun:test'
import { terminalHandler } from '../src/backend/terminal/terminal'

test.skipIf(!Bun.Terminal)('il terminale apre Bash, riceve input, ridimensiona il PTY e termina con exit', async () => {
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    websocket: terminalHandler('/tmp'),
    fetch(request, server) {
      if (!server.upgrade(request, { data: { session: { valid: async () => true } } })) {
        return new Response(null, { status: 400 })
      }
    },
  })
  const socket = new WebSocket(`ws://127.0.0.1:${server.port}/`)
  socket.binaryType = 'arraybuffer'
  let output = ''
  let exitCode: number | undefined
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Bash non risponde')), 3500)
      let promptReady = false
      socket.onmessage = ({ data }) => {
        if (typeof data === 'string') {
          const message = JSON.parse(data)
          if (message.type === 'exit') exitCode = message.code
        } else {
          output += new TextDecoder().decode(data)
          if (!promptReady) {
            promptReady = true
            socket.send(JSON.stringify({ type: 'resize', cols: 99, rows: 31 }))
            socket.send(JSON.stringify({ type: 'input', data: "printf 'PTY_%d\\n' 42; stty size; exit 7\r" }))
          }
        }
      }
      socket.onclose = () => {
        clearTimeout(timeout)
        resolve()
      }
    })
    expect(output).toContain('PTY_42')
    expect(output).toContain('31 99')
    expect(exitCode).toBe(7)
  } finally {
    socket.close()
    server.stop(true)
  }
})
