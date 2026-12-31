import type { ContainerList, ContainerRow, ContainerStats } from '../../shared/containers'
import type { ContainerSort, ContainerSortColumn } from './types'

const collator = new Intl.Collator('it', { numeric: true, sensitivity: 'base' })
const units: Record<string, number> = {
  b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, pb: 1e15,
  kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4, pib: 1024 ** 5,
}

function bytes(value: string) {
  const match = /^(\d+(?:\.\d+)?|\.\d+)\s*([a-z]+)$/i.exec(value.trim())
  if (!match || units[match[2].toLowerCase()] === undefined) return null
  return Number(match[1]) * units[match[2].toLowerCase()]
}

function ioTotal(value: string | undefined) {
  if (!value) return null
  const amounts = value.split('/').map(bytes)
  if (amounts.some((amount) => amount === null)) return null
  return amounts.reduce<number>((sum, amount) => sum + amount!, 0)
}

function numeric(value: string | undefined) {
  if (!value || !/^\d+(?:\.\d+)?%?$/.test(value.trim())) return null
  return Number.parseFloat(value)
}

function sortValue(row: ContainerRow, stats: ContainerStats | undefined, column: ContainerSortColumn): string | number | null {
  switch (column) {
    case 'name': return row.Names || null
    case 'image': return row.Image || null
    case 'status': return row.Status || null
    case 'ports': return row.Ports || null
    case 'cpu': return numeric(stats?.CPUPerc)
    case 'memory': return stats?.MemUsage ? bytes(stats.MemUsage.split('/')[0]) : null
    case 'network': return ioTotal(stats?.NetIO)
    case 'disk': return ioTotal(stats?.BlockIO)
    case 'pids': return numeric(stats?.PIDs)
  }
}

export function sortContainers(list: ContainerList, order: ContainerSort): ContainerRow[] {
  const stats = new Map(list.stats.map((entry) => [entry.ID, entry]))
  const rows = list.containers.map((row) => ({ row, value: sortValue(row, stats.get(row.ID), order.column) }))
  rows.sort((a, b) => {
    // Missing samples stay at the end in both directions, including stopped containers.
    if (a.value === null || b.value === null) {
      if (a.value !== b.value) return Number(a.value === null) - Number(b.value === null)
    } else {
      const comparison = typeof a.value === 'number' && typeof b.value === 'number'
        ? a.value - b.value : collator.compare(String(a.value), String(b.value))
      if (comparison) return order.descending ? -comparison : comparison
    }
    return collator.compare(a.row.Names, b.row.Names) || collator.compare(a.row.ID, b.row.ID)
  })
  return rows.map(({ row }) => row)
}
