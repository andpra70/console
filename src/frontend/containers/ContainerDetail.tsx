import { useEffect, useRef, useState } from 'react'
import type { ContainerStats as Stats, ContainerView } from '../../shared/containers'
import type { ContainerDetailProps } from './types'
import Terminal from '../terminal/Terminal'
import ContainerActions from './ContainerActions'
import ContainerFiles from './ContainerFiles'
import ContainerStats from './ContainerStats'
import { fetchContainers } from './api'
import { sections } from './sections'

export default function ContainerDetail({ container, revision, onClose, busy, onAction, actionError, actionMessage }: ContainerDetailProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [view, setView] = useState<ContainerView>('stats')
  const [data, setData] = useState<unknown>()
  const [error, setError] = useState('')

  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement as HTMLElement | null
    element.showModal()
    return () => { element.close(); if (previous?.isConnected) previous.focus() }
  }, [])

  useEffect(() => {
    setData(undefined); setError('')
    if (view === 'terminal' || view === 'files') return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      try {
        const result = await fetchContainers(controller.signal, container.ID, view)
        if (!controller.signal.aborted) { setData(result.data); setError('') }
      } catch (e) { if (!controller.signal.aborted) setError((e as Error).message) }
      finally { if (!controller.signal.aborted) timer = setTimeout(refresh, 5000) }
    }
    void refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [container.ID, container.State, view, revision])

  return <dialog ref={dialog} className="container-detail" aria-labelledby="container-detail-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <div className="containers-heading"><div><h3 id="container-detail-title">{container.Names}</h3><p>{container.State} · {container.ID.slice(0, 12)}</p></div>
      <button type="button" autoFocus onClick={onClose}>Chiudi dettaglio</button></div>
    <ContainerActions container={container} busy={busy} onAction={onAction} />
    {actionError && <p role="alert">{actionError}</p>}
    {actionMessage && <p role="status">{actionMessage}</p>}
    <nav aria-label="Viste container">{sections.map((section) => <button key={section.id} type="button" aria-pressed={view === section.id}
      onClick={() => setView(section.id)}>{section.label}</button>)}</nav>
    {view === 'terminal' || view === 'files' ? container.State === 'running'
      ? view === 'terminal' ? <Terminal key={container.ID} active container={container.ID} /> : <ContainerFiles key={container.ID} id={container.ID} />
      : <p>Il container deve essere in esecuzione per aprire {view === 'terminal' ? 'il terminale' : 'i files'}.</p>
      : <>
        {error && <p role="alert">{error}</p>}
        {data === undefined && !error && <p role="status">Caricamento…</p>}
        {data !== undefined && (view === 'stats' ? <ContainerStats stats={data as Stats | null} />
          : <pre className="container-output">{typeof data === 'string' ? data || 'Nessun log disponibile.' : JSON.stringify(data, null, 2)}</pre>)}
        {view === 'parameters' && <p>Le variabili d’ambiente mostrano solo i nomi; i valori sono nascosti.</p>}
      </>}
  </dialog>
}
