import type { TerminalProps } from './types'
import { useState } from 'react'
import TerminalScreen from './TerminalScreen'
import TerminalToolbar from './TerminalToolbar'
import type { ConnectionState } from './types'

export default function Terminal({ active, container }: TerminalProps) {
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<ConnectionState>('connecting')

  function reconnect() {
    setStatus('connecting')
    setAttempt((current) => current + 1)
  }

  return (
    <div className="terminal">
      <TerminalToolbar status={status} onReconnect={reconnect} />
      <TerminalScreen key={attempt} active={active} container={container} onStatus={setStatus} />
    </div>
  )
}
