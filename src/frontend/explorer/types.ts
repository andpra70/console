import type { EditorTarget, FileClipboard, FileRoot, FileView, SortField } from '../../shared/model'

export interface ExplorerProps {
  active: boolean
  editorRevision: number
  onEdit: (target: EditorTarget) => void
}

export interface MenuAction {
  label: string
  run: () => void
  disabled?: boolean
}

export interface FileOperationsOptions {
  root: FileRoot
  folder: string
  clipboard?: FileClipboard
  setClipboard: (value: FileClipboard | undefined) => void
  setError: (message: string) => void
  setSelectedName: (name: string) => void
  reload: () => void
  navigate: (path: string) => void
}

export type Explorer = ReturnType<typeof import('./useExplorer').useExplorer>

export interface ExplorerMenuProps {
  x: number
  y: number
  actions: MenuAction[]
  close: () => void
}

export interface ExplorerToolbarProps {
  root: FileRoot
  folder: string
  busy: boolean
  selected?: { path: string; directory: boolean }
  filter: string
  view: FileView
  sort: SortField
  descending: boolean
  onNavigate: (path: string) => void
  onFilter: (filter: string) => void
  onView: (view: FileView) => void
  onSort: (field: SortField) => void
  onDirection: () => void
  onCreate: (directory: boolean) => void
  onUpload: () => void
  onRefresh: () => void
  onRename: () => void
  onRemove: () => void
}
