import type { FileRoot, FileEntry } from '../../../shared/model'

export interface FilePreviewProps {
  root: FileRoot
  entry: FileEntry
  path: string
  revision: number
  active: boolean
  onEdit: () => void
  onClose: () => void
}
