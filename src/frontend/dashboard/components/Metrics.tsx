import type { Metric } from '../../../shared/dashboard'
import { display } from '../format'

export default function Metrics({ items }: { items: Metric[] }) {
  return (
    <dl className="dash-metrics">
      {items.map(({ label, value, detail, format, tone, percent }) => (
        <div key={label} data-tone={tone || 'normal'}>
          <dt>{label}</dt>
          <dd>{display(value, format)}</dd>
          {percent !== undefined && <div className="dash-meter" aria-hidden="true">
            <i style={{ width: Math.min(percent, 100) + '%' }} />
          </div>}
          {detail && <small>{detail}</small>}
        </div>
      ))}
    </dl>
  )
}
