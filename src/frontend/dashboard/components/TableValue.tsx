import { display, statusTone } from '../format'
import type { CellProps } from '../types'

export default function TableValue({ value, format }: CellProps) {
  if (value === null || value === '') return <span className="dash-missing">—</span>
  const label = display(value, format)
  if (format === 'status' || format === 'http') {
    return <span className="dash-badge" data-tone={statusTone(value)}>{label}</span>
  }
  if (format === 'percent' && typeof value === 'number') {
    return <span className="dash-percent">
      <span className="dash-meter"><i style={{ width: Math.min(100, value) + '%' }} /></span>
      {label}
    </span>
  }
  if (format === 'code') return <code>{label}</code>
  return <>{label}</>
}
