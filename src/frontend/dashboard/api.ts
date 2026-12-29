import type { Section, Snapshot } from '../../shared/dashboard'
import { apiUrl } from '../services/api'
import { authenticatedFetch } from '../auth/profileWidget'

export async function fetchSection(section: Section, signal: AbortSignal): Promise<Snapshot> {
  const url = apiUrl('dashboard')
  url.searchParams.set('section', section)
  const response = await authenticatedFetch(url, { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('Dati non disponibili. Verifica la connessione e riprova.')
  const result = await response.json() as Snapshot
  if (result.section !== section || !Array.isArray(result.tables)) throw new Error('Risposta non valida.')
  return result
}
