import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import type { TerminalRequest, TerminalResponse } from '../../shared/model'
import { connectTerminal } from './connection'
import type { ConnectionState } from './types'

export function mountTerminal(host: HTMLDivElement, onStatus: (state: ConnectionState) => void, container?: string) {
  const terminal = new Terminal({
    cursorBlink: false,
    cursorStyle: 'block',
    cursorInactiveStyle: 'outline',
    fontSize: 14,
    theme: {
      background: '#101821', foreground: '#e3edf6', cursor: '#8de8d0',
      red: '#ff818b', green: '#8bd49c', yellow: '#f5cb79', blue: '#78bcff',
      magenta: '#d5a5ff', cyan: '#79e2d6', brightBlue: '#9bcfff', brightCyan: '#a3f2e8',
    },
  })
  const fit = new FitAddon()
  terminal.loadAddon(fit)
  terminal.open(host)
  const controller = new AbortController()
  let socket: WebSocket | undefined

  function send(message: TerminalRequest) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
  }

  function resize() {
    if (!host.clientWidth || !host.clientHeight) return
    fit.fit()
    send({ type: 'resize', cols: terminal.cols, rows: terminal.rows })
  }

  function focus() {
    if (!host.clientWidth || !host.clientHeight) return
    resize()
    terminal.focus()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  const input = terminal.onData((data) => send({ type: 'input', data }))
  void connectTerminal(controller.signal, container).then((connection) => {
    if (controller.signal.aborted) {
      connection.close()
      return
    }
    socket = connection
    socket.onopen = () => {
      onStatus('connected')
      resize()
    }
    socket.onmessage = ({ data }) => {
      if (data instanceof ArrayBuffer) {
        terminal.write(new Uint8Array(data))
        return
      }
      const message: TerminalResponse = JSON.parse(data)
      if (message.type === 'output') terminal.write(message.data)
      if (message.type === 'error') terminal.writeln(message.data)
      if (message.type === 'exit') terminal.writeln(`\r\nSessione terminata (${message.code}).`)
    }
    socket.onclose = () => onStatus('disconnected')
  }).catch(() => {
    if (!controller.signal.aborted) onStatus('failed')
  })

  function dispose() {
    controller.abort()
    if (socket) {
      socket.onopen = socket.onmessage = socket.onclose = null
      socket.close()
    }
    observer.disconnect()
    input.dispose()
    terminal.dispose()
  }

  return { focus, dispose }
}
