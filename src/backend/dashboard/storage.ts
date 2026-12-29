import type { Report } from '../../shared/dashboard'
import { cached, columns, command, lines, percentage, usageTone } from './linux'

export function parseVolumes(text: string | null) {
  return lines(text).slice(1).flatMap((line) => {
    const match = line.match(/^(\S+)\s+(\S+)\s+(\d+)\s+(\d+)\s+(\d+)\s+\d+%\s+(.+)$/)
    if (!match) return []
    const [, device, type, total, used, available, mount] = match
    if (['proc', 'sysfs', 'squashfs', 'efivarfs', 'devtmpfs', 'tmpfs', 'nsfs'].includes(type)) return []
    return [{ device, type, mount, total: +total, used: +used, available: +available, fill: percentage(+used, +used + +available) }]
  }).slice(0, 100)
}

export const volumes = cached(async () => {
  const output = await command('df', ['-lPT', '-B1', '-x', 'tmpfs', '-x', 'devtmpfs', '-x', 'squashfs'])
  return parseVolumes(output)
}, 4500)

interface Device {
  name: string
  type: string
  size: number
  model?: string
  rota: boolean
  ro: boolean
}

export const disks = cached(async () => {
  const data = await command('lsblk', ['-Jbd', '-o', 'NAME,TYPE,SIZE,MODEL,ROTA,RO'])
  if (!data) return []
  try {
    const devices: Device[] = JSON.parse(data).blockdevices
    return devices.filter((entry) => entry.type === 'disk' || entry.type === 'raid').slice(0, 64)
  } catch {
    return []
  }
}, 60_000)

export async function storage(): Promise<Report> {
  const [mounts, devices] = await Promise.all([volumes(), disks()])
  const main = mounts.find((item) => item.mount === '/') || mounts[0]
  return {
    metrics: [
      { label: 'File system', value: mounts.length, detail: 'Volumi locali visibili' },
      { label: 'Occupazione /', value: main?.fill ?? null, format: 'percent', percent: main?.fill, tone: main && usageTone(main.fill) },
      { label: 'Disponibili /', value: main?.available ?? null, format: 'bytes' },
      { label: 'Dischi', value: devices.length || null, detail: 'Dispositivi a blocchi' },
    ],
    tables: [{
      title: 'File system montati', source: 'df · blocchi locali',
      columns: columns('Punto di mount', 'Dispositivo', 'Tipo', ['Capacità', 'bytes'], ['Usato', 'bytes'], ['Disponibile', 'bytes'], ['Occupazione', 'percent']),
      rows: mounts.map((v) => [v.mount, v.device, v.type, v.total, v.used, v.available, v.fill]),
      empty: 'Nessun file system locale rilevato da df.',
    }, {
      title: 'Dispositivi fisici', source: 'lsblk',
      columns: columns('Disco', 'Modello', 'Supporto', ['Capacità', 'bytes'], 'Modalità'),
      rows: devices.map((d) => [d.name, d.model?.trim() || null, d.rota ? 'HDD' : 'SSD / Flash', d.size, d.ro ? 'Sola lettura' : 'Lettura e scrittura']),
      empty: 'Nessun disco fisico visibile da questo ambiente.',
    }],
  }
}
