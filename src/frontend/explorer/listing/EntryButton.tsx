import { joinPath } from '../../../shared/model'
import EntryThumbnail from './EntryThumbnail'
import FileIcon from '../../files/FileIcon'
import type { EntryButtonProps } from './types'

export default function EntryButton({ entry, root, folder, view, selected, onSelect, onOpen }: EntryButtonProps) {
  return <button className="entry-name" aria-pressed={selected === entry.name} title={entry.name}
    onClick={(event) => {
      event.stopPropagation()
      onSelect(entry)
    }}
    onDoubleClick={(event) => {
      event.stopPropagation()
      onOpen(entry)
    }}
    onKeyDown={(event) => {
      if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
        event.preventDefault()
        const { left, bottom } = event.currentTarget.getBoundingClientRect()
        event.currentTarget.dispatchEvent(new globalThis.MouseEvent('contextmenu', {
          bubbles: true, cancelable: true, clientX: left, clientY: bottom,
        }))
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        onOpen(entry)
      }
    }}>
    {view === 'grid' ? <EntryThumbnail root={root} key={joinPath(folder, entry.name)} entry={entry} path={joinPath(folder, entry.name)} />
      : <FileIcon name={entry.name} directory={entry.kind === 'directory'} />}
    <span>{entry.name}</span>
  </button>
}
