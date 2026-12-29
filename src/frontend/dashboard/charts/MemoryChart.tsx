import type { MemoryBreakdown } from '../../../shared/dashboard'
import { display } from '../format'

export default function MemoryChart({ memory }: { memory: MemoryBreakdown }) {
  const total = memory.available + memory.used
  const percent = total ? Math.round(memory.used * 1000 / total) / 10 : 0
  return (
    <section className="dash-panel">
      <header className="dash-panel-header">
        <h3>Distribuzione RAM</h3>
      </header>
      <div className="dash-breakdown">
        <div className="dash-ring" style={{ background: 'conic-gradient(var(--blue) ' + percent + '%, var(--mint) 0)' }}>
          <div><strong>{display(percent, 'percent')}</strong><span>in uso</span></div>
        </div>
        <dl>
          <dt><i className="dash-key" />In uso</dt>
          <dd>{display(memory.used, 'bytes')}</dd>
          <dt><i className="dash-key mint" />Disponibile</dt>
          <dd>{display(memory.available, 'bytes')}</dd>
          <dt>Totale</dt>
          <dd>{display(total, 'bytes')}</dd>
        </dl>
      </div>
    </section>
  )
}
