import { useEffect, useState } from 'react'
import type { ContainerFiles as FilesData } from '../../shared/containers'
import type { ContainerFilesProps } from './types'
import { fetchContainerFiles } from './api'

export default function ContainerFiles({ id }: ContainerFilesProps) {
  const [location, setLocation] = useState({ path: '/', read: false })
  const [input, setInput] = useState('/')
  const [revision, setRevision] = useState(0)
  const [data, setData] = useState<FilesData>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setData(undefined); setError(''); setInput(location.path)
    void fetchContainerFiles(id, location.path, location.read, controller.signal).then((result) => {
      if (!controller.signal.aborted) setData(result)
    }).catch((e) => { if (!controller.signal.aborted) setError(e.message) })
    return () => controller.abort()
  }, [id, location, revision])

  function navigate(path: string, read = false) { setLocation({ path, read }) }
  const parent = location.path.slice(0, location.path.lastIndexOf('/')) || '/'
  return <div className="container-files">
    <form className="container-files-toolbar" onSubmit={(event) => {
      event.preventDefault()
      navigate(input.trim() || '/')
    }}>
      <button type="button" disabled={location.path === '/'} onClick={() => navigate(parent)}>Cartella superiore</button>
      <label>Percorso<input value={input} onChange={(event) => setInput(event.target.value)} spellCheck={false} /></label>
      <button type="submit">Apri cartella</button>
      <button type="button" onClick={() => setRevision((n) => n + 1)}>Aggiorna files</button>
    </form>
    <p>Filesystem in sola lettura · anteprime testo fino a 256 KiB · richiede /bin/sh nel container.</p>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p role="status">Caricamento filesystem…</p>}
    {data?.entries && <>
      <ul className="container-file-list">{data.entries.map((entry) => <li key={entry.name}>
        <button type="button" disabled={entry.kind === 'symlink'} onClick={() => navigate(`${location.path === '/' ? '' : location.path}/${entry.name}`, entry.kind === 'file')}>
          {entry.name}{entry.kind === 'directory' ? '/' : ''}
        </button><span>{entry.kind === 'directory' ? 'Cartella' : entry.kind === 'symlink' ? 'Link simbolico' : 'File'}</span>
      </li>)}</ul>
      {!data.entries.length && <p>Cartella vuota.</p>}
    </>}
    {data?.content !== undefined && <pre className="container-output">{data.content || 'File vuoto.'}</pre>}
  </div>
}
