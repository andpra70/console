import { existsSync } from 'node:fs'
import { hostname } from 'node:os'
import type { Report, Section, Snapshot } from '../../shared/dashboard'
import { users, processes } from './activity'
import { access, syslogs } from './logs'
import { status, ram, network } from './system'
import { storage } from './storage'
import { health } from './health'
import { cached } from './linux'

const environment = existsSync('/.dockerenv') || existsSync('/run/.containerenv') ? 'Container' : 'Linux'
const collectors: Record<Section, () => Promise<Report>> = {
  status, users, processes, memory: ram, storage, network, health, syslogs, access,
}

const reports = new Map(Object.entries(collectors).map(([section, collect]) => [
  section, cached(async (): Promise<Snapshot> => {
    const result = await collect()
    return { ...result, section: section as Section, hostname: hostname(), environment, timestamp: Date.now() }
  }, 2000),
]))

export async function dashboard(request: Request) {
  const headers = { 'Cache-Control': 'no-store' }
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } })
  const section = new URL(request.url).searchParams.get('section') ?? 'status'
  const report = reports.get(section)
  if (!report) return Response.json({ error: 'Sezione non valida.' }, { status: 400, headers })
  try {
    return Response.json(await report(), { headers })
  } catch {
    return Response.json({ error: 'Rilevamento Linux non disponibile.' }, { status: 503, headers })
  }
}
