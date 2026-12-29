import { useId } from 'react'
import { clock, display } from '../format'
import type { Series, TrendProps } from '../types'

const network: Series[] = [
  { label: 'Ricezione', field: 'rx', color: 'var(--mint)' },
  { label: 'Trasmissione', field: 'tx', color: 'var(--blue)' },
]
const system: Series[] = [
  { label: 'RAM', field: 'ram', color: 'var(--blue)' },
  { label: 'CPU', field: 'cpu', color: 'var(--mint)' },
]

export default function TrendChart({ history, section }: TrendProps) {
  const id = useId()
  const traffic = section === 'network'
  const series = traffic ? network : section === 'memory' ? system.slice(0, 1) : system
  const format = traffic ? 'rate' : 'percent'
  const last = history.at(-1)
  if (!last) return null
  const end = last.time
  const start = Math.min(history[0].time, end - 60_000)
  const peak = Math.max(0, ...history.flatMap((item) => series.map((line) => item[line.field] || 0)))
  const ceiling = traffic ? Math.max(4, Math.ceil(peak * 1.1 / 4) * 4) : 100
  const title = traffic ? 'Banda per secondo' : section === 'memory' ? 'Utilizzo della RAM' : 'CPU e memoria'
  const available = series.some(({ field }) => history.some((sample) => sample[field] !== null))

  return (
    <section className="dash-panel dash-trend">
      <header className="dash-panel-header">
        <h3>{title}</h3>
        <div className="dash-legend">
          {series.map(({ label, field, color }) => (
            <span key={field}><i className="dash-key" style={{ background: color }} />{label} <b>{display(last[field], format)}</b></span>
          ))}
        </div>
      </header>
      {!available ? <p className="dash-empty">Nessun contatore disponibile per il grafico.</p> : <>
        <div className="dash-plot" role="img" aria-label={title + ', ' + history.length + ' campioni rilevati'}>
          <div className="dash-axis">{[4, 3, 2, 1, 0].map((n) => <span key={n}>{display(ceiling * n / 4, format)}</span>)}</div>
          <div className="dash-grid">
            <svg viewBox="0 0 720 152" preserveAspectRatio="none" aria-hidden="true">
              {series.map(({ field, color }) => {
                let firstX = 0
                let previous = 0
                let path = ''
                let dot: [number, number] | undefined
                for (const point of history) {
                  const value = point[field]
                  if (value === null) {
                    previous = 0
                    continue
                  }
                  const x = 4 + 712 * (point.time - start) / (end - start)
                  const y = 148 - 144 * value / ceiling
                  if (!path) firstX = x
                  path += (previous && point.time - previous < 18_000 ? 'L' : 'M') + x + ' ' + y
                  previous = point.time
                  dot = [x, y]
                }
                return <g key={field}>
                  <defs><linearGradient id={id + field} x1="0" x2="0" y1="0" y2="1">
                    <stop stopColor={color} stopOpacity=".24" />
                    <stop offset="1" stopColor={color} stopOpacity=".01" />
                  </linearGradient></defs>
                  {dot && path.includes('L') && path.indexOf('M', 1) === -1 && <path d={path + 'L' + dot[0] + ' 152L' + firstX + ' 152Z'} fill={'url(#' + id + field + ')'} />}
                  <path d={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  {dot && <circle cx={dot[0]} cy={dot[1]} r="3" fill={color} />}
                </g>
              })}
            </svg>
            {history.length === 1 && <span className="dash-first">In attesa del prossimo campione</span>}
          </div>
          <div className="dash-time">{[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
            <time key={fraction}>{clock(start + (end - start) * fraction)}</time>
          ))}</div>
        </div>
        {traffic && <small className="dash-caption">Differenza tra contatori RX e TX successivi, escluse le comunicazioni di loopback.</small>}
      </>}
    </section>
  )
}
