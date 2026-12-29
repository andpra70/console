import type { WorkbenchHeaderProps } from './types'
import type { Tab } from '../../shared/model'

export const tabs: { id: Tab; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'terminal', label: 'Terminale' },
  { id: 'files', label: 'File' },
  { id: 'editor', label: 'Editor' },
]

export default function WorkbenchHeader({ tab, selectTab, onLogout }: WorkbenchHeaderProps) {
  return (
    <header className="workbench-header">
      <h1>E</h1>
      <nav role="tablist" aria-label="Strumenti">
        {tabs.map(({ id, label }, index) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`}
            aria-controls={`panel-${id}`} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
            onClick={() => selectTab(id)}
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              const direction = event.key === 'ArrowLeft' ? -1 : 1
              const offset = (index + direction + tabs.length) % tabs.length
              const next = tabs[event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : offset].id
              selectTab(next)
              document.getElementById(`tab-${next}`)?.focus()
            }}>{label}</button>
        ))}
      </nav>
      <button className="console-logout" type="button" onClick={onLogout}>Esci</button>
    </header>
  )
}
