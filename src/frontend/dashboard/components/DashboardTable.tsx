import { useState } from 'react'
import { display } from '../format'
import type { DashboardTableProps } from '../types'
import TableValue from './TableValue'

const collator = new Intl.Collator('it', { numeric: true, sensitivity: 'base' })
const pageSize = 25

export default function DashboardTable({ table, compact }: DashboardTableProps) {
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(0)
  const [order, setOrder] = useState<{ index: number; desc: boolean }>()
  const { columns, title, source, empty, note } = table
  const term = filter.trim().toLowerCase()
  const rows = term ? table.rows.filter((row) =>
    row.some((value, i) => display(value, columns[i].format).toLowerCase().includes(term))) : table.rows
  const sorted = order ? [...rows].sort((a, b) => {
    const left = a[order.index]
    const right = b[order.index]
    if (left === null || right === null) return Number(left === null) - Number(right === null)
    const result = typeof left === 'number' && typeof right === 'number' ? left - right : collator.compare(String(left), String(right))
    return order.desc ? -result : result
  }) : rows
  const pages = Math.ceil(sorted.length / pageSize)
  const current = Math.min(page, Math.max(0, pages - 1))
  const offset = current * pageSize
  return (
    <section className={'dash-panel dash-table' + (compact ? ' is-compact' : '')} aria-label={title}>
      <header className="dash-panel-header">
        <div>
          <h3>{title}</h3>
          <span>{source}</span>
        </div>
        {!compact && (table.rows.length > 0 || filter) && <input type="search" value={filter}
          placeholder="Filtra righe…" aria-label={'Filtra ' + title} onChange={(event) => {
            setFilter(event.target.value)
            setPage(0)
          }} />}
      </header>
      {sorted.length ? <div className="dash-scroll">
        <table aria-label={title}>
          <thead><tr>{columns.map(({ label, format }, index) => (
            <th key={label} scope="col" data-format={format}
              aria-sort={order?.index === index ? (order.desc ? 'descending' : 'ascending') : undefined}>
              {compact ? label : <button type="button" onClick={() => {
                setPage(0)
                setOrder({ index, desc: order?.index === index && !order.desc })
              }}>{label} <span aria-hidden="true">{order?.index === index ? (order.desc ? '↓' : '↑') : '↕'}</span></button>}
            </th>
          ))}</tr></thead>
          <tbody>{sorted.slice(offset, offset + pageSize).map((row, i) => (
            <tr key={offset + i}>{columns.map((column, j) => (
              <td key={column.label} data-format={column.format}>
                <TableValue value={row[j]} format={column.format} />
              </td>
            ))}</tr>
          ))}</tbody>
        </table>
      </div> : <p className="dash-empty">{term ? 'Nessun risultato per il filtro.' : empty || 'Nessun dato disponibile.'}</p>}
      {(pages > 1 || note) && <footer>
        {note && <span>{note}</span>}
        {pages > 1 && <div className="dash-pages">
          <span>{offset + 1}–{Math.min(offset + pageSize, sorted.length)} di {sorted.length}</span>
          <button type="button" disabled={!current} onClick={() => setPage(current - 1)}>Indietro</button>
          <button type="button" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>Avanti</button>
        </div>}
      </footer>}
    </section>
  )
}
