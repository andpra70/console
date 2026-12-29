import { fileRootLabels, joinPath } from '../../shared/model'
import FileListing from './listing/FileListing'
import type { Explorer } from './types'

export default function ExplorerResults({ explorer }: { explorer: Explorer }) {
  const {
    root, folder, selectedName, entries, visible, view, filter, sort, descending, setPreferences,
    busy, loading, dragging, error, clipboard, dragHandlers, dropFiles, context, open, setSelectedName,
  } = explorer

  return <>
    <div className={`explorer-results ${dragging ? 'drop-active' : ''}`} aria-busy={loading || busy}
      onContextMenu={(event) => context(event, folder)}
      {...dragHandlers}
      onDrop={(event) => dropFiles(event, folder)}>
      {(loading || busy) && <p className="muted" role="status">{busy ? 'Operazione in corso…' : 'Caricamento…'}</p>}
      {!loading && !visible.length && !error && <p className="muted">{filter ? 'Nessun risultato.' : 'La cartella è vuota.'}</p>}
      {!loading && visible.length > 0 && <FileListing root={root} entries={visible} folder={folder} view={view} selected={selectedName}
        sort={sort} descending={descending}
        onSort={(next) => setPreferences((current) => ({
          ...current, sort: next, descending: current.sort === next && !current.descending,
        }))}
        onSelect={(entry) => setSelectedName(entry.name)} onOpen={open}
        onContext={(event, entry) => {
          if (!busy) setSelectedName(entry.name)
          context(event, joinPath(folder, entry.name), entry)
        }}
        onDropFiles={(event, entry) => dropFiles(event, entry.kind === 'directory' ? joinPath(folder, entry.name) : folder)} />}
    </div>
    <footer className="explorer-status">{visible.length === entries.length ? entries.length : `${visible.length} di ${entries.length}`} elementi
      {clipboard && <span> · {clipboard.move ? 'Tagliato' : 'Copiato'}: {fileRootLabels[clipboard.root]}/{clipboard.path}</span>}
    </footer>
  </>
}
