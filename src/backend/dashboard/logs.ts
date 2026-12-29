import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import type { Report } from '../../shared/dashboard'
import { command, columns, lines } from './linux'

const maxRows = 150
const maxRead = 512 * 1024

// Limite anche in byte: una singola richiesta può occupare moltissime righe di terminale.
export async function tail(path: string) {
  try {
    const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW)
    try {
      const stat = await file.stat()
      if (!stat.isFile()) return null
      const start = Math.max(0, stat.size - maxRead)
      const buffer = Buffer.alloc(stat.size - start)
      const { bytesRead } = await file.read(buffer, 0, buffer.length, start)
      return buffer.toString('utf8', 0, bytesRead).split('\n').slice(start ? 1 : 0)
        .filter(Boolean).slice(-maxRows).reverse()
    } finally {
      await file.close()
    }
  } catch {
    return null
  }
}

export function sanitize(message: string) {
  return message.slice(0, 2048)
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/\?[^\s"']*/g, '?…')
    .replace(/\b(authorization|cookie|set-cookie|password|passwd|secret|(?:access_|refresh_|id_|google_)?token|ticket|api[-_]?key|session[_-]?id|code_verifier|client_secret|private_key|auth)\b["']?\s*[:=].*/ig, '$1=[omesso]')
    .replace(/(https?:\/\/)[^/\s@]+@/gi, '$1[omesso]@')
    .replace(/\b(Bearer|Basic)\s+\S+/gi, '$1 [omesso]')
    .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[omesso]')
    .replace(/\/(interaction|resume)\/[^\s/?]+/g, '/$1/:uid')
    .slice(0, 550)
}

export function parseAccess(line: string) {
  const full = line.match(/^(\S+) - \S+ \[([^\]]+)\] "([A-Z]+) (\S+) HTTP\/[\d.]+" (\d{3}) (\d+|-) /)
  const brief = line.match(/^(\S+) "([A-Z]+) (\S+)" (\d{3})$/)
  if (!full && !brief) return null
  const [, ip, timestamp, method, uri, code, size] = full || [null, brief![1], null, brief![2], brief![3], brief![4], null]
  const duration = line.match(/" rt=(\d+(?:\.\d+)?)(?: |$)/)
  const path = uri.split(/[?#]/)[0].replace(/^https?:\/\/[^/]+/i, '')
  return {
    ip, timestamp, method, path: sanitize(path), code: Number(code), size: size && size !== '-' ? Number(size) : null,
    ms: duration ? Math.round(Number(duration[1]) * 1000) : null,
  }
}

export async function access(): Promise<Report> {
  const path = process.env.CONSOLE_ACCESS_LOG || '/var/log/nginx/front-controller-access.log'
  const source = await tail(path)
  const entries = (source || []).map(parseAccess).filter((entry) => entry !== null)
  const errors = entries.filter((entry) => entry.code >= 500).length
  const brief = entries.some((entry) => !entry.timestamp)
  return {
    metrics: [
      { label: 'Richieste', value: source && entries.length, detail: 'Ultime 150 righe' },
      { label: 'Client distinti', value: source && new Set(entries.map((item) => item.ip)).size, detail: 'Indirizzi IP' },
      { label: 'Risposte 4xx', value: source && entries.filter((item) => item.code >= 400 && item.code < 500).length },
      { label: 'Errori 5xx', value: source && errors, tone: errors ? 'critical' : 'neutral' },
    ],
    tables: [{
      title: 'Log accessi del front-controller', source: 'Nginx · front-controller-access.log',
      columns: columns('Data e ora', 'Client', 'Metodo', ['Percorso', 'wrap'], ['HTTP', 'http'], ['Risposta', 'bytes'], 'Durata (ms)'),
      rows: entries.map((r) => [r.timestamp, r.ip, r.method, r.path, r.code, r.size, r.ms]),
      empty: !source ? 'Log non accessibile. Verifica il volume Nginx in sola lettura e i permessi di lettura.'
        : source.length ? 'Formato di log non riconosciuto.' : 'Nessuna richiesta registrata.',
      note: brief ? 'Il formato compatto della console omette data, dimensione e durata. Ordine dal più recente.' : undefined,
    }],
  }
}

const levels = ['Emergenza', 'Allarme', 'Critico', 'Errore', 'Avviso', 'Nota', 'Info', 'Debug']

export function parseSyslog(line: string) {
  const match = line.match(/^([\dT:+.Z-]+|[A-Z][a-z]+\s+\d+ \d+:\d+:\d+)\s+\S+\s+([^:\s]+):\s*(.*)$/)
  if (!match) return null
  const [, time, unit, message] = match
  const level = /\b(fatal|panic|critical)\b/i.test(message) ? 'Critico'
    : /\b(error|failed|failure)\b/i.test(message) ? 'Errore'
      : /\b(warn|warning)\b/i.test(message) ? 'Avviso' : null
  return { time, unit: sanitize(unit), message: sanitize(message), level }
}

export async function syslogs(): Promise<Report> {
  const path = process.env.CONSOLE_SYSLOG || '/var/log/syslog'
  const source = await tail(path)
  const entries = (source || []).map(parseSyslog).filter((item) => item !== null)
  if (source === null) {
    const journal = await command('journalctl', ['--no-pager', '-q', '-n', String(maxRows), '-o', 'json',
      '--output-fields=PRIORITY,SYSLOG_IDENTIFIER,_COMM,MESSAGE'])
    for (const line of lines(journal).reverse()) {
      try {
        const event = JSON.parse(line)
        if (typeof event.MESSAGE !== 'string') continue
        entries.push({
          time: new Date(Number(event.__REALTIME_TIMESTAMP) / 1000).toISOString(),
          unit: sanitize(String(event.SYSLOG_IDENTIFIER || event._COMM || 'kernel')),
          level: levels[Number(event.PRIORITY)] || null, message: sanitize(event.MESSAGE),
        })
      } catch {
        // Un evento incompleto non invalida il resto della finestra.
      }
    }
  }
  const available = source !== null || entries.length > 0
  return {
    metrics: [
      { label: 'Eventi', value: available ? entries.length : null, detail: 'Ultime 150 righe' },
      { label: 'Sorgenti', value: available ? new Set(entries.map((e) => e.unit.split('[')[0])).size : null },
      { label: 'Avvisi', value: available ? entries.filter((e) => e.level === 'Avviso').length : null },
      { label: 'Errori e criticità', value: available ? entries.filter((e) => levels.slice(0, 4).includes(e.level || '')).length : null },
    ],
    tables: [{
      title: 'Registro di sistema', source: source !== null ? 'syslog' : 'journalctl',
      columns: columns('Data e ora', ['Livello', 'status'], ['Sorgente', 'code'], ['Messaggio', 'wrap']),
      rows: entries.map((e) => [e.time, e.level, e.unit, e.message]),
      note: source?.length ? 'Livelli stimati dal testo dei messaggi syslog. Eventi più recenti in alto.' : undefined,
      empty: available ? 'Nessun evento leggibile.' : 'Syslog e journal non disponibili. Verifica il volume del registro e i permessi.',
    }],
  }
}
