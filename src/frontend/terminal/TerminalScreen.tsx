import type { TerminalScreenProps } from './types'
import { useEffect, useRef, useState } from 'react'
import { mountTerminal } from './mountTerminal'

export default function TerminalScreen({ active, onStatus, container }: TerminalScreenProps) {
  const host = useRef<HTMLDivElement>(null)
  const [started, setStarted] = useState(active)
  const session = useRef<ReturnType<typeof mountTerminal> | undefined>(undefined)

  useEffect(() => {
    if (!started || !host.current) return
    const terminal = mountTerminal(host.current, onStatus, container)
    session.current = terminal
    return () => {
      session.current = undefined
      terminal.dispose()
    }
  }, [started, onStatus, container])

  useEffect(() => {
    if (active) {
      setStarted(true)
      session.current?.focus()
    }
  }, [active, started])

  return (
    <div className="terminal-screen">
      <div ref={host} className="terminal-host" onClick={() => session.current?.focus()} />
    </div>
  )
}
