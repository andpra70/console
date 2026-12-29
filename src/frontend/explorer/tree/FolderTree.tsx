import { fileRootLabels, type FileRoot } from '../../../shared/model'
import FolderNode from './FolderNode'
import type { FolderTreeProps } from './types'

export default function FolderTree({ onRootChange, rootDisabled, ...props }: FolderTreeProps) {
  return (
    <aside className="explorer-tree" aria-label="Albero delle cartelle">
      <h2>Explorer</h2>
      <label className="explorer-root">
        <span>Radice</span>
        <select value={props.root} disabled={rootDisabled} onChange={(event) => onRootChange(event.target.value as FileRoot)}>
          {Object.entries(fileRootLabels).map(([root, label]) => <option key={root} value={root}>{label}</option>)}
        </select>
      </label>
      <ul><FolderNode {...props} name={fileRootLabels[props.root]} path="" /></ul>
    </aside>
  )
}
