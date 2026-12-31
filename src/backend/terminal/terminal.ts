import type { ServerWebSocket, Subprocess, WebSocketHandler } from 'bun'
import type { Session } from '../auth/auth'
import type { TerminalRequest, TerminalResponse } from '../../shared/model'

interface TerminalSession {
  shell?: Subprocess
  container?: string
  session: Session
  check?: ReturnType<typeof setInterval>
}

function send(socket: ServerWebSocket<TerminalSession>, message: TerminalResponse) {
  socket.send(JSON.stringify(message))
}

export function terminalHandler(cwd: string): WebSocketHandler<TerminalSession> {
  return {
    idleTimeout: 0,
    maxPayloadLength: 65536,
    backpressureLimit: 1024 * 1024,
    closeOnBackpressureLimit: true,
    open(socket) {
      if (!Bun.Terminal) {
        send(socket, { type: 'error', data: 'Il terminale richiede Bun 1.3.8 o successivo.' })
        socket.close(1011)
        return
      }
      const session = socket.data.session
      socket.data.check = setInterval(async () => {
        if (!await session.valid()) socket.close(1008, 'Sessione scaduta')
      }, 30_000)
      try {
        const command = socket.data.container
          ? ['docker', 'exec', '-it', socket.data.container, '/bin/sh']
          : ['/bin/bash', '--noprofile', '--rcfile', `${import.meta.dir}/bashrc`, '-i']
        const shell = Bun.spawn(command, {
          cwd,
          env: {
            PATH: process.env.PATH,
            HOME: process.env.HOME,
            LANG: 'C.UTF-8',
            TERM: 'xterm-256color',
            COLORTERM: 'truecolor',
          },
          terminal: {
            cols: 80,
            rows: 24,
            data(_terminal, bytes) {
              if (socket.readyState === 1) socket.sendBinary(bytes)
            },
          },
          onExit(_process, code) {
            if (socket.readyState !== 1) return
            send(socket, { type: 'exit', code: code ?? 1 })
            socket.close()
          },
        })
        socket.data.shell = shell
      } catch {
        send(socket, { type: 'error', data: 'Impossibile avviare il terminale.' })
        socket.close(1011)
      }
    },
    message(socket, raw) {
      try {
        const terminal = socket.data.shell?.terminal
        const message: TerminalRequest = JSON.parse(String(raw))
        if (message.type === 'input' && typeof message.data === 'string') {
          terminal?.write(message.data)
        } else if (message.type === 'resize'
          && Number.isInteger(message.cols) && message.cols >= 2 && message.cols <= 500
          && Number.isInteger(message.rows) && message.rows >= 1 && message.rows <= 300) {
          terminal?.resize(message.cols, message.rows)
        } else {
          socket.close(1008, 'Messaggio non valido')
        }
      } catch {
        socket.close(1008, 'Messaggio non valido')
      }
    },
    close(socket) {
      const { check, shell } = socket.data
      clearInterval(check)
      shell?.terminal?.close()
      if (shell?.exitCode === null) shell.kill('SIGKILL')
    },
  }
}
