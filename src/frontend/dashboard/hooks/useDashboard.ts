import { useEffect, useRef, useState } from 'react'
import type { Sample, Snapshot } from '../../../shared/dashboard'
import type { DashboardSection } from '../types'
import { fetchSection } from '../api'
import { refreshMs } from '../sections'

export function useDashboard() {
  const [section, select] = useState<DashboardSection>('status')
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [history, setHistory] = useState<Sample[]>([])
  const [paused, setPaused] = useState(false)
  const manual = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (section === 'containers') return
    let timer: ReturnType<typeof setTimeout>
    let request: AbortController | undefined
    let needsUpdate = manual.current || !paused || snapshot?.section !== section
    async function update() {
      if (document.hidden || request || !needsUpdate) return
      manual.current = false
      needsUpdate = !paused
      const controller = new AbortController()
      request = controller
      setPending(true)
      try {
        const data = await fetchSection(section, controller.signal)
        if (controller.signal.aborted) return
        setSnapshot(data)
        setError('')
        const point = data.sample
        if (point) {
          setHistory((previous) => {
            const last = previous.at(-1)
            if (last?.time === point.time) return previous
            const recent = previous.filter((item) => item.time < point.time && point.time - item.time < 300_000)
            return [...recent.slice(-59), point]
          })
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError((failure as Error).message)
      } finally {
        if (!controller.signal.aborted) {
          setPending(false)
          request = undefined
          if (!paused && !document.hidden) timer = setTimeout(update, refreshMs)
        }
      }
    }
    function visibility() {
      clearTimeout(timer)
      if (document.hidden) {
        if (request) needsUpdate = true
        request?.abort()
        request = undefined
        setPending(false)
      } else if (!paused || needsUpdate) {
        void update()
      }
    }
    setPending(false)
    void update()
    document.addEventListener('visibilitychange', visibility)
    return () => {
      clearTimeout(timer)
      request?.abort()
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [section, revision, paused])

  function changeSection(next: DashboardSection) {
    if (section === next) return
    setError('')
    select(next)
  }

  return {
    section, changeSection, history, pending, paused, error,
    snapshot: snapshot?.section === section ? snapshot : undefined,
    refresh: () => {
      manual.current = true
      setRevision((value) => value + 1)
    },
    togglePause: () => setPaused((value) => !value),
  }
}
