import type { EditorTarget } from '../../shared/model'

export interface FileEditorProps {
  target?: EditorTarget
  onDirty: (dirty: boolean) => void
  onSave: () => void
}

export interface EditorBodyProps {
  content: string
  busy: boolean
  onChange: (value: string) => void
  onSave: () => Promise<void>
}
