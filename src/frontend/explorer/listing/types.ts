import type { DragEvent, MouseEvent } from 'react'
import type { FileEntry, FileRoot, FileView, SortField } from '../../../shared/model'

export interface ListingProps {
  root: FileRoot
  entries: FileEntry[]
  folder: string
  view: FileView
  selected?: string
  sort: SortField
  descending: boolean
  onSort: (field: SortField) => void
  onSelect: (entry: FileEntry) => void
  onOpen: (entry: FileEntry) => void
  onContext: (event: MouseEvent, entry: FileEntry) => void
  onDropFiles: (event: DragEvent, entry: FileEntry) => void
}

export type EntryButtonProps = Pick<ListingProps, 'root' | 'folder' | 'view' | 'selected' | 'onSelect' | 'onOpen'> & {
  entry: FileEntry
}

export interface EntryThumbnailProps {
  root: FileRoot
  entry: FileEntry
  path: string
}
