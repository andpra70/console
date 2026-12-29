import ExplorerResults from './ExplorerResults'
import { useExplorer } from './useExplorer'
import type { ExplorerProps } from './types'
import ExplorerMenu from './ExplorerMenu'
import ExplorerToolbar from './ExplorerToolbar'
import FilePreview from './preview/FilePreview'
import FolderTree from './tree/FolderTree'

export default function FileManager(props: ExplorerProps) {
  const { active, onEdit } = props
  const explorer = useExplorer(props)
  const {
    root, folder, selected, selectedPath, filter, view, sort, descending,
    busy, loading, error, refresh, input, menu,
    selectRoot, navigate, context, dropFiles, setFilter, setPreferences, create, setError, reload,
    rename, remove, uploadFiles, setSelectedName, menuActions, closeMenu,
  } = explorer

  function refreshFolder() {
    setError('')
    reload()
  }

  return (
    <div className={`files explorer ${selected ? 'with-preview' : ''}`}>
      <FolderTree key={root} root={root} folder={folder} onRootChange={selectRoot} rootDisabled={busy} onNavigate={navigate} revision={refresh} active={active}
        onContext={(event, path, name) => context(event, path,
          path ? { name, kind: 'directory', modified: 0, size: 0 } : undefined)}
        onDropFiles={dropFiles} />
      <section className="explorer-center" aria-label="Contenuto della cartella">
        <ExplorerToolbar root={root} folder={folder} busy={busy || loading}
          selected={selected && { path: selectedPath, directory: selected.kind === 'directory' }}
          filter={filter} view={view} sort={sort} descending={descending}
          onNavigate={navigate} onFilter={setFilter}
          onView={(next) => setPreferences((current) => ({ ...current, view: next }))}
          onSort={(next) => setPreferences((current) => ({ ...current, sort: next, descending: false }))}
          onDirection={() => setPreferences((current) => ({ ...current, descending: !current.descending }))}
          onCreate={create} onUpload={() => input.current?.click()} onRefresh={refreshFolder}
          onRename={rename}
          onRemove={() => {
            if (selected) remove(selectedPath, selected.kind === 'directory')
          }}
        />
        <input ref={input} type="file" multiple hidden onChange={(event) => {
          const files = Array.from(event.currentTarget.files || [])
          event.currentTarget.value = ''
          void uploadFiles(files, folder)
        }} />
        {error && <p className="error" role="alert">{error}</p>}
        <ExplorerResults explorer={explorer} />
      </section>
      {active && menu && <ExplorerMenu x={menu.x} y={menu.y} actions={menuActions(menu)} close={closeMenu} />}
      {selected && <FilePreview key={`${root}:${selectedPath}`} root={root} entry={selected} path={selectedPath} revision={refresh} active={active}
        onClose={() => setSelectedName('')} onEdit={() => onEdit({ root, path: selectedPath })} />}
    </div>
  )
}
