import type { Cell, Report } from '../../shared/dashboard'
import { columns, command, lines } from './linux'

export function parseProcesses(source: string | null) {
  return lines(source).flatMap((line) => {
    const row = line.match(/^(\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+([\d.]+)\s+([\d.]+)\s+(\d+)\s+(\d+)\s+(.+)$/)
    if (!row) return []
    const [, pid, parent, user, state, cpu, memory, rss, age, name] = row
    return [{ pid: +pid, parent: +parent, user, state, cpu: +cpu, memory: +memory, rss: +rss * 1024, age: +age, name }]
  })
}

export async function processes(): Promise<Report> {
  const output = await command('ps', ['-eo', 'pid=,ppid=,user:24=,stat=,pcpu=,pmem=,rss=,etimes=,comm=', '--sort=-pcpu'])
  if (output === null) throw new Error('ps non disponibile')
  const entries = parseProcesses(output)
  const count = (state: string) => entries.filter((entry) => entry.state.startsWith(state)).length
  const byId = new Map(entries.map((entry) => [entry.pid, entry.name]))
  return {
    metrics: [
      { label: 'Processi', value: entries.length, detail: 'PID visibili' },
      { label: 'In esecuzione', value: count('R'), tone: 'ok', detail: 'Stato R' },
      { label: 'In attesa', value: count('S') + count('D') + count('I'), detail: 'Stati S, D, I' },
      { label: 'Zombie', value: count('Z'), tone: count('Z') ? 'warning' : 'ok', detail: 'Stato Z' },
    ],
    tables: [{
      title: 'Processi per consumo CPU', source: 'ps · ordinati per CPU',
      columns: columns(['PID', 'code'], 'Processo', 'Genitore · PID', 'Utente', ['Stato', 'status'], ['CPU', 'percent'], ['RAM', 'percent'], ['RSS', 'bytes'], ['Durata', 'duration']),
      rows: entries.slice(0, 300).map((p) => [p.pid, p.name, [byId.get(p.parent), p.parent].filter((v) => v !== undefined).join(' · '),
        p.user, p.state, p.cpu, p.memory, p.rss, p.age]),
      note: 'CPU media dalla partenza del processo. ' + (entries.length > 300 ? 'Primi 300 processi.' : 'RSS indica la memoria residente.'),
    }],
  }
}

export function parseSessions(source: string | null) {
  return lines(source).flatMap((line) => {
    const match = line.match(/^(\S+)\s+(\S+)\s+(\d{4}-\d\d-\d\d \d\d:\d\d)\s+(\S+)\s+(\d+)\s*(.*)$/)
    if (!match) return []
    const [, account, terminal, login, idle, pid, remote] = match
    return [[account, terminal, login, idle, +pid, remote.replace(/^\(|\)$/g, '') || 'Locale']]
  })
}

export function parseLogins(source: string | null) {
  const date = '[A-Z][a-z]{2} [A-Z][a-z]{2} +\\d+ \\d\\d:\\d\\d:\\d\\d \\d{4}'
  const pattern = new RegExp('^(\\S+)\\s+(\\S+)\\s+(.*?)\\s*(' + date + ')\\s+(.+)$')
  return lines(source).flatMap((line) => {
    const match = line.match(pattern)
    if (!match || ['reboot', 'shutdown', 'runlevel'].includes(match[1])) return []
    const [, name, terminal, host, time, end] = match
    return [[name, terminal, host.trim() || 'Locale', time, end.replace(/^-\s*/, '')]]
  })
}

export async function users(): Promise<Report> {
  const [accounts, current, history] = await Promise.all([
    command('getent', ['passwd']), command('who', process.env.CONSOLE_UTMP ? ['-u', process.env.CONSOLE_UTMP] : ['-u']),
    command('last', ['-Fw', '-n', '50', '-f', process.env.CONSOLE_WTMP || '/var/log/wtmp']),
  ])
  const sessions = parseSessions(current)
  const logins = parseLogins(history)
  const entries: Cell[][] = lines(accounts).flatMap((entry) => {
    const [user, , uid, gid, , , shell] = entry.split(':')
    if (!user || !uid || !gid) return []
    const kind = +uid === 0 ? 'Amministratore' : +uid < 1000 || +uid === 65534 ? 'Sistema' : 'Utente'
    return [[user, +uid, +gid, kind, shell || null, sessions.filter((row) => row[0] === user).length]]
  })
  return {
    metrics: [
      { label: 'Account Linux', value: entries.length, detail: 'Utenti e servizi' },
      { label: 'Sessioni attive', value: current === null ? null : sessions.length, detail: 'Registrate in utmp' },
      { label: 'Utenti connessi', value: current === null ? null : new Set(sessions.map((s) => s[0])).size },
      { label: 'Accessi recenti', value: history === null ? null : logins.length, detail: 'Ultimi 50 eventi wtmp' },
    ],
    tables: [{
      title: 'Sessioni Linux', source: 'who -u', columns: columns('Utente', 'TTY', 'Accesso · UTC', 'Inattivo', 'PID', 'Origine'),
      rows: sessions, empty: current === null ? 'who non disponibile.' : 'Nessuna sessione registrata in utmp.',
    }, {
      title: 'Cronologia accessi', source: 'last · wtmp',
      columns: columns('Utente', 'TTY', 'Origine', 'Ingresso · UTC', 'Uscita / durata'),
      rows: logins, empty: history === null ? 'Registro wtmp non accessibile in questo ambiente.' : 'Nessun accesso registrato.',
    }, {
      title: 'Account locali', source: 'getent passwd',
      columns: columns('Utente', 'UID', 'GID', 'Tipo', ['Shell', 'code'], 'Sessioni'), rows: entries.slice(0, 500),
    }],
  }
}
