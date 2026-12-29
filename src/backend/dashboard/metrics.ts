import { read, cached, percentage, lines } from './linux'

export function parseMemory(text: string) {
  const values = new Map<string, number>()
  for (const match of text.matchAll(/^(\w+):\s+(\d+) kB/gm)) values.set(match[1], Number(match[2]) * 1024)
  const get = (name: string) => values.get(name) || 0
  const total = get('MemTotal')
  if (!total) return null
  const free = get('MemFree')
  const cache = Math.max(0, get('Cached') + get('SReclaimable') - get('Shmem'))
  const available = Math.min(total, values.get('MemAvailable') ?? (free + cache + get('Buffers')))
  return {
    total, free, cache, available, used: total - available, buffers: get('Buffers'),
    shared: get('Shmem'), swapUsed: get('SwapTotal') - get('SwapFree'), swapFree: get('SwapFree'),
  }
}

export function parseTraffic(source: string) {
  return lines(source).flatMap((line) => {
    const match = line.match(/^([^:]+):\s+([\d\s]+)$/)
    if (!match) return []
    const fields = match[2].trim().split(/\s+/).map(Number)
    if (fields.length < 16) return []
    const [rx, rxPackets, rxErrors, rxDrops, , , , , tx, txPackets, txErrors, txDrops] = fields
    return [{ name: match[1], rx, tx, rxPackets, txPackets, rxErrors, txErrors, rxDrops, txDrops }]
  })
}

async function counters() {
  const [stat, net] = await Promise.all([read('/proc/stat'), read('/proc/net/dev')])
  const ticks = stat.split('\n')[0].split(/\s+/).slice(1, 9).map(Number)
  return {
    time: performance.now(), total: ticks.reduce((sum, n) => sum + n, 0), idle: ticks[3] + ticks[4],
    devices: parseTraffic(net),
  }
}

export function rate(current: number, previous: number | undefined, elapsed: number) {
  if (previous === undefined || elapsed <= 0 || current < previous) return null
  return Math.round((current - previous) * 1000 / elapsed)
}

let previous: Awaited<ReturnType<typeof counters>> | undefined
export const signals = cached(async () => {
  let before = previous
  if (!before || performance.now() - before.time > 60000) {
    before = await counters()
    await Bun.sleep(250)
  }
  const now = await counters()
  previous = now
  const delta = now.total - before.total
  const cpu = delta > 0 ? percentage(Math.max(0, delta - (now.idle - before.idle)), delta) : null
  const devices = now.devices.map((device) => {
    const prior = before.devices.find((entry) => entry.name === device.name)
    return {
      ...device,
      rxRate: rate(device.rx, prior?.rx, now.time - before.time),
      txRate: rate(device.tx, prior?.tx, now.time - before.time),
    }
  })
  const external = devices.filter((entry) => entry.name !== 'lo')
  const sum = (field: 'rxRate' | 'txRate') => external.some((entry) => entry[field] !== null)
    ? external.reduce((value, entry) => value + (entry[field] ?? 0), 0) : null
  const [mem, uptime, load, limit, current, quota] = await Promise.all([
    read('/proc/meminfo'), read('/proc/uptime'), read('/proc/loadavg'),
    read('/sys/fs/cgroup/memory.max'), read('/sys/fs/cgroup/memory.current'), read('/sys/fs/cgroup/cpu.max'),
  ])
  const memory = parseMemory(mem)
  const sample = {
    time: Date.now(), cpu, ram: memory && percentage(memory.used, memory.total),
    rx: sum('rxRate'), tx: sum('txRate'),
  }
  const [budget, period] = quota.split(' ').map(Number)
  return {
    memory, sample, devices, uptime: uptime ? Math.floor(Number(uptime.split(' ')[0])) : null,
    load: load ? load.split(' ').slice(0, 3).map(Number) : [],
    cgroup: {
      limit: Number(limit) || null, used: current ? Number(current) : null,
      cores: budget && period ? Math.round(budget * 100 / period) / 100 : null,
    },
  }
}, 1500)
