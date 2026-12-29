import type { Cell, Format, Tone } from '../../shared/dashboard'

const number = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 })
const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
export function display(value: Cell, format?: Format) {
  if (value === null || value === '') return '—'
  if (typeof value !== 'number') return value
  if (format === 'bytes' || format === 'rate') {
    const index = Math.min(units.length - 1, Math.floor(Math.log(Math.max(1, value)) / Math.log(1024)))
    return number.format(value / (1024 ** index)) + ' ' + units[index] + (format === 'rate' ? '/s' : '')
  }
  if (format === 'percent') return number.format(value) + '%'
  if (format === 'duration') {
    const days = Math.floor(value / 86400)
    const hours = Math.floor(value / 3600) % 24
    const minutes = Math.floor(value / 60) % 60
    if (days) return days + ' g ' + hours + ' h'
    if (hours) return hours + ' h ' + minutes + ' min'
    return minutes + ' min ' + value % 60 + ' s'
  }
  return format === 'number' ? number.format(value) : String(value)
}

export function statusTone(value: Cell): Tone {
  if (typeof value === 'number') return value >= 500 ? 'critical' : value >= 400 ? 'warning' : value >= 300 ? 'info' : 'ok'
  if (/^(ok|up|listen|R|unconn)/i.test(value || '')) return 'ok'
  if (/^(critico|emergenza|allarme|errore|down|Z)/i.test(value || '')) return 'critical'
  if (/^(avviso|attenzione|D$|D[+<NLsl])/i.test(value || '')) return 'warning'
  return 'neutral'
}

export function clock(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString('it-IT', { hour12: false })
}
