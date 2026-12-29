import { sections } from '../../../shared/dashboard'
import { labels } from '../sections'
import type { NavigationProps } from '../types'

export default function DashboardNav({ current, onChange }: NavigationProps) {
  return (
    <nav className="dash-nav" role="tablist" aria-label="Monitoraggio">
      {sections.map((id, index) => (
        <button type="button" key={id} role="tab" id={'dash-' + id} aria-controls="dash-report"
          aria-selected={current === id} tabIndex={current === id ? 0 : -1}
          title={labels[id].title} onClick={() => onChange(id)}
          onKeyDown={(event) => {
            const offsets: Record<string, number> = {
              ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, Home: -index, End: sections.length - index - 1,
            }
            if (!Object.hasOwn(offsets, event.key)) return
            event.preventDefault()
            const next = sections[(index + offsets[event.key] + sections.length) % sections.length]
            onChange(next)
            document.getElementById('dash-' + next)?.focus()
          }}>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={labels[id].icon} />
          </svg>
          {labels[id].name}
        </button>
      ))}
    </nav>
  )
}
