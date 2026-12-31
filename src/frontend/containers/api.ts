import { apiUrl } from '../services/api'
import { authenticatedFetch } from '../auth/profileWidget'
import type { ContainerList, ContainerView } from '../../shared/containers'

export async function fetchContainers(signal: AbortSignal, id?: string, view?: ContainerView) {
  const url = apiUrl('containers')
  if (id) url.searchParams.set('id', id)
  if (view) url.searchParams.set('view', view)
  const response = await authenticatedFetch(url, { signal, cache: 'no-store' })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || 'Dati Docker non disponibili.')
  return body as ContainerList & { data: unknown }
}

export async function containerAction(id: string, action: import('../../shared/containers').ContainerAction, signal: AbortSignal) {
  const url = apiUrl('containers')
  url.searchParams.set('id', id)
  const response = await authenticatedFetch(url, {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }),
  })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || 'Operazione Docker non riuscita.')
}

export async function fetchContainerFiles(id: string, path: string, read: boolean, signal: AbortSignal): Promise<import('../../shared/containers').ContainerFiles> {
  const url = apiUrl('containers')
  url.searchParams.set('id', id)
  url.searchParams.set('view', 'files')
  url.searchParams.set('path', path)
  if (read) url.searchParams.set('read', '1')
  const response = await authenticatedFetch(url, { signal, cache: 'no-store' })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || 'Filesystem non disponibile.')
  return body.data
}
