import { clock } from '../format'
import { refreshMs } from '../sections'
import type { RefreshProps } from '../types'

export default function RefreshControls({ timestamp, pending, paused, onPause, onRefresh }: RefreshProps) {
  return (
    <div className="dash-controls">
      <span className="dash-updated">
        <i className={paused ? 'is-paused' : ''} />
        {timestamp ? clock(timestamp) : 'In attesa'} · {paused ? 'In pausa' : 'Ogni ' + refreshMs / 1000 + ' s'}
      </span>
      <button type="button" onClick={onPause}>{paused ? 'Riprendi' : 'Pausa'}</button>
      <button type="button" className="dash-refresh" disabled={pending} onClick={onRefresh}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" aria-hidden="true">
          <path d="M20 6v5h-5M4 18v-5h5M4.6 9a8 8 0 0 1 15.1 1M4.3 14a8 8 0 0 0 15.1 1" />
        </svg>
        Aggiorna
      </button>
    </div>
  )
}
