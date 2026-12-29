import type { DragEvent, MouseEvent } from 'react'
import type { FileRoot } from '../../../shared/model'

export interface TreeProps {
  root: FileRoot
  folder: string
  onNavigate: (path: string) => void
  revision: number
  active: boolean
  onContext: (event: MouseEvent, path: string, name: string) => void
  onDropFiles: (event: DragEvent, path: string) => void
}

export interface NodeProps extends TreeProps {
  path: string
  name: string
}

export interface FolderTreeProps extends TreeProps {
  onRootChange: (root: FileRoot) => void
  rootDisabled: boolean
}
