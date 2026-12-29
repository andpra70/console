import { expect, test } from 'bun:test'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dashboard } from '../src/backend/dashboard/dashboard'
import { parseMemory, parseTraffic, rate } from '../src/backend/dashboard/metrics'
import { parseVolumes } from '../src/backend/dashboard/storage'
import { parseLogins, parseProcesses, parseSessions } from '../src/backend/dashboard/activity'
import { parseAccess, parseSyslog, sanitize, tail } from '../src/backend/dashboard/logs'
import { sections, type Snapshot } from '../src/shared/dashboard'

test('la dashboard accetta soltanto GET e le sezioni predefinite', async () => {
  const url = 'http://localhost/console/api/dashboard'
  const invalid = await dashboard(new Request(url + '?section=constructor'))
  expect(invalid.status).toBe(400)
  expect((await dashboard(new Request(url + '?section=ps%3Bid'))).status).toBe(400)
  expect((await dashboard(new Request(url, { method: 'POST' }))).status).toBe(405)
})

test('memoria in byte e traffico per secondo usano valori reali e gestiscono il reset dei contatori', () => {
  const memory = parseMemory('MemTotal: 1024 kB\nMemAvailable: 640 kB\nSwapTotal: 512 kB\nSwapFree: 128 kB')
  expect(memory?.used).toBe(384 * 1024)
  expect(memory?.swapUsed).toBe(384 * 1024)
  expect(parseMemory('')).toBeNull()
  const devices = parseTraffic('Inter-| Receive | Transmit\n eth0: 3000 6 1 0 0 0 0 0 9400 8 2 0 0 0 0 0')
  expect(devices[0]).toMatchObject({ name: 'eth0', rx: 3000, tx: 9400, rxErrors: 1, txErrors: 2 })
  expect(rate(9400, 3400, 3000)).toBe(2000)
  expect(rate(30, 50, 1000)).toBeNull()
  expect(rate(30, undefined, 1000)).toBeNull()
  expect(rate(30, 20, 0)).toBeNull()
})

test('interpreta i dati di df, ps, who e last', () => {
  const mounts = parseVolumes('Filesystem Type Size Used Avail Use% Mounted on\n/dev/sda1 ext4 1000 300 700 30% /mnt/disco dati')
  expect(mounts[0]).toMatchObject({ mount: '/mnt/disco dati', fill: 30, available: 700 })
  const processes = parseProcesses('     76 1 user S 12.5 0.1 304 600 file watcher')
  expect(processes[0]).toMatchObject({ pid: 76, cpu: 12.5, rss: 304 * 1024, name: 'file watcher' })
  expect(parseSessions('user pts/1 2025-08-03 15:10 00:01 123 (192.0.2.1)')[0][4]).toBe(123)
  const logins = parseLogins('user pts/1 192.0.2.1 Tue Dec  2 14:55:03 2025 - Tue Dec  2 15:00:00 2025 (00:05)')
  expect(logins[0]?.[0]).toBe('user')
})

test('legge entrambi i formati del gateway e oscura i segreti', () => {
  const line = '192.0.2.3 - - [01/Feb/2026:09:10:11 +0100] "GET /home?code=PRIVATE HTTP/1.1" 200 245 "-" "Chrome" rt=0.052 us="200"'
  expect(parseAccess(line)).toMatchObject({ path: '/home', code: 200, ms: 52, size: 245 })
  expect(parseAccess('::1 "POST /console/api/terminal?ticket=PRIVATE" 401'))
    .toMatchObject({ path: '/console/api/terminal', timestamp: null, code: 401, ms: null })
  expect(parseAccess('una riga incompleta')).toBeNull()
  for (const message of ['Bearer PRIVATE', 'Authorization: Basic PRIVATE', 'access_token=PRIVATE', 'cookie: a=PRIVATE',
    '/oauth-server/interaction/PRIVATE', '/home?code=PRIVATE', 'password=PRIVATE', 'https://x:PRIVATE@host/']) {
    expect(sanitize(message)).not.toContain('PRIVATE')
  }
  expect(parseSyslog('Dec  9 10:11:12 host sshd[98]: Failed password for user')?.level).toBe('Errore')
})

test('lettura limitata dei registri: voci recenti in alto e nessun symlink', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'console-dashboard-'))
  try {
    const file = join(dir, 'access.log')
    await writeFile(file, Array.from({ length: 170 }, (_, i) => String(i)).join('\n'))
    const log = await tail(file)
    expect(log).toHaveLength(150)
    expect(log?.[0]).toBe('169')
    await symlink(file, file + '.link')
    expect(await tail(file + '.link')).toBeNull()
    expect(await tail(dir)).toBeNull()
    expect(await tail(join(dir, 'missing'))).toBeNull()
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('tutti i pannelli Linux producono tabelle coerenti e non memorizzabili dal browser', async () => {
  for (const section of sections) {
    const response = await dashboard(new Request('http://localhost/console/api/dashboard?section=' + section))
    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toContain('no-store')
    const result = await response.json() as Snapshot
    expect(result.section).toBe(section)
    expect(result.tables.length).toBeGreaterThan(0)
    for (const table of result.tables) {
      expect(table.rows.every((row) => row.length === table.columns.length)).toBe(true)
    }
  }
}, 15000)
