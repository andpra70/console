import type { ListingProps } from './types'
import { extension, type SortField } from '../../../shared/model'
import EntryButton from './EntryButton'

const number = new Intl.NumberFormat('it')
const date = new Intl.DateTimeFormat('it', { dateStyle: 'short', timeStyle: 'short' })
const columns: { key: SortField; title: string }[] = [
  { key: 'name', title: 'Nome' },
  { key: 'kind', title: 'Tipo' },
  { key: 'size', title: 'Dimensione' },
  { key: 'modified', title: 'Modificato' },
]

export default function FileListing({ root, entries, folder, view, selected, sort, descending, onSort, onSelect, onOpen, onContext, onDropFiles }: ListingProps) {
  const buttonProps = { root, folder, view, selected, onSelect, onOpen }
  if (view !== 'details') {
    return <ul className={`explorer-items ${view}`}>
      {entries.map((entry) => <li key={entry.name} className={selected === entry.name ? 'selected' : ''}
        onContextMenu={(event) => onContext(event, entry)} onDrop={(event) => onDropFiles(event, entry)}>
        <EntryButton {...buttonProps} entry={entry} />
      </li>)}
    </ul>
  }

  return <table className="explorer-table">
    <thead><tr>{columns.map(({ key, title }) => (
      <th key={key} scope="col" aria-sort={sort === key ? (descending ? 'descending' : 'ascending') : undefined}>
        <button onClick={() => onSort(key)}>{title}{sort === key && (descending ? ' ▾' : ' ▴')}</button>
      </th>
    ))}</tr></thead>
    <tbody>{entries.map((entry) => (
      <tr key={entry.name} className={selected === entry.name ? 'selected' : ''}
        onClick={() => onSelect(entry)} onDoubleClick={() => onOpen(entry)}
        onContextMenu={(event) => onContext(event, entry)} onDrop={(event) => onDropFiles(event, entry)}>
        <td><EntryButton {...buttonProps} entry={entry} /></td>
        <td>{entry.kind === 'directory' ? 'Cartella' : extension(entry.name).toUpperCase() || 'File'}</td>
        <td>{entry.kind === 'directory' ? '—' : `${number.format(entry.size)} B`}</td>
        <td>{entry.modified ? date.format(entry.modified) : '—'}</td>
      </tr>
    ))}</tbody>
  </table>
}
