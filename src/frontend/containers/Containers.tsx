import { useEffect, useRef, useState } from 'react'
import type { ContainerAction, ContainerList, ContainerRow } from '../../shared/containers'
import type { ContainerSort } from './types'
import { containerColumns } from './columns'
import { sortContainers } from './sort'
import ContainerActions from './ContainerActions'
import ContainerDetail from './ContainerDetail'
import { containerAction, fetchContainers } from './api'
import './containers.css'

export default function Containers() {
  const [list, setList] = useState<ContainerList>()
  const [order, setOrder] = useState<ContainerSort>({ column: 'name', descending: false })
  const [selected, setSelected] = useState<ContainerRow>()
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [busy, setBusy] = useState<{ id: string; action: ContainerAction }>()
  const actionRequest = useRef<AbortController | undefined>(undefined)
  const [revision, setRevision] = useState(0)
  const [updated, setUpdated] = useState('')

  useEffect(() => () => actionRequest.current?.abort(), [])
  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    async function refresh() {
      try {
        const result = await fetchContainers(controller.signal)
        if (!controller.signal.aborted) { setList(result); setError(''); setUpdated(new Date().toLocaleTimeString()) }
      } catch (e) { if (!controller.signal.aborted) setError((e as Error).message) }
      finally { if (!controller.signal.aborted) timer = setTimeout(refresh, 5000) }
    }
    void refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [revision])

  async function act(container: ContainerRow, action: ContainerAction) {
    if (actionRequest.current) return
    const controller = new AbortController()
    actionRequest.current = controller
    setBusy({ id: container.ID, action }); setActionError(''); setActionMessage('')
    try {
      await containerAction(container.ID, action, controller.signal)
      if (!controller.signal.aborted) {
        setActionMessage(`${container.Names}: ${action === 'stop' ? 'arrestato' : 'riavviato'}.`)
        setRevision((n) => n + 1)
      }
    } catch (e) { if (!controller.signal.aborted) setActionError((e as Error).message) }
    finally {
      if (!controller.signal.aborted) { setBusy(undefined); actionRequest.current = undefined }
    }
  }

  const sorted = list ? sortContainers(list, order) : []
  const statsById = new Map(list?.stats.map((stats) => [stats.ID, stats]))
  const current = list?.containers.find((row) => row.ID === selected?.ID) || selected
  return <div className="containers-page">
    <div className="containers-heading"><div><h2>Containers</h2><p>Docker stats · aggiornamento ogni 5 secondi{updated && ` · ${updated}`}</p></div>
      <button type="button" onClick={() => setRevision((n) => n + 1)}>Aggiorna</button></div>
    {error && <p role="alert">{error}</p>}
    {actionError && <p role="alert">{actionError}</p>}
    {actionMessage && <p role="status">{actionMessage}</p>}
    {!list && !error && <p role="status">Connessione a Docker…</p>}
    {list && <><p>{list.containers.length} container · {list.containers.filter((row) => row.State === 'running').length} in esecuzione</p>
      <div className="containers-table"><table><thead><tr>{containerColumns.map(({ id, label, description }) => (
          <th key={id} scope="col" aria-sort={order.column === id ? (order.descending ? 'descending' : 'ascending') : undefined}>
            <button type="button" title={description || `Ordina per ${label}`}
              aria-label={`Ordina per ${label}${order.column === id && !order.descending ? ' in ordine decrescente' : ' in ordine crescente'}`}
              onClick={() => setOrder((current) => ({ column: id, descending: current.column === id && !current.descending }))}>
              {label} <span aria-hidden="true">{order.column === id ? (order.descending ? '↓' : '↑') : '↕'}</span>
            </button>
          </th>
        ))}<th scope="col">Azioni</th></tr></thead>
        <tbody>{sorted.map((row) => {
          const stats = statsById.get(row.ID)
          return <tr key={row.ID}>
            <td><button type="button" aria-haspopup="dialog" onClick={() => setSelected(row)}>{row.Names}</button><small>{row.ID.slice(0, 12)}</small></td>
            <td>{row.Image}</td><td>{row.Status}</td><td>{stats?.CPUPerc || '—'}</td><td>{stats?.MemUsage || '—'}<small>{stats?.MemPerc}</small></td>
            <td>{stats?.NetIO || '—'}</td><td>{stats?.BlockIO || '—'}</td><td>{stats?.PIDs || '—'}</td><td>{row.Ports || '—'}</td>
            <td><div className="container-row-actions"><button type="button" aria-haspopup="dialog" onClick={() => setSelected(row)}>Dettaglio</button>
              <ContainerActions container={row} busy={busy} onAction={act} /></div></td>
          </tr>
        })}</tbody></table></div>
      {!list.containers.length && <p>Nessun container disponibile.</p>}</>}
    {current && <ContainerDetail key={current.ID} container={current} revision={revision} onClose={() => setSelected(undefined)}
      busy={busy} onAction={act} actionError={actionError} actionMessage={actionMessage} />}
  </div>
}
