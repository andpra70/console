import { cpus } from 'node:os'
import type { Cell, Report, Tone } from '../../shared/dashboard'
import { columns, command, lines, percentage, read, usageTone } from './linux'
import { signals } from './metrics'
import { volumes } from './storage'

export async function health(): Promise<Report> {
  const [{ sample, cgroup, load }, mounts, processes, pressure] = await Promise.all([
    signals(), volumes(), command('ps', ['-eo', 'stat=']),
    Promise.all(['cpu', 'memory', 'io'].map((name) => read('/proc/pressure/' + name))),
  ])
  const rows: Cell[][] = []
  const states: Record<Tone, string> = { ok: 'OK', warning: 'Attenzione', critical: 'Critico', neutral: 'N/D', info: 'Info' }
  function check(name: string, value: string | null, criteria: string, tone: Tone) {
    rows.push([name, value === null ? 'N/D' : states[tone], value, criteria])
  }
  function usage(name: string, percent: number | null) {
    check(name, percent === null ? null : percent + ' %', 'Avviso ≥ 85% · Critico ≥ 95%', usageTone(percent || 0))
  }
  usage('CPU · sistema', sample.cpu)
  usage('Memoria · sistema', sample.ram)
  if (cgroup.limit && cgroup.used !== null) usage('Memoria · cgroup', percentage(cgroup.used, cgroup.limit))
  const cores = cpus().length
  check('Carico a 5 min', load.length ? String(load[1]) : null, 'Avviso oltre ' + cores + ' CPU logiche',
    load[1] > cores ? 'warning' : 'ok')
  if (!mounts.length) check('File system', null, 'df non disponibile', 'neutral')
  for (const mount of mounts) usage('Disco · ' + mount.mount, mount.fill)
  for (const state of ['Z', 'D']) {
    const count = lines(processes).filter((line) => line.startsWith(state)).length
    check(state === 'Z' ? 'Processi zombie' : 'Attesa I/O non interrompibile',
      processes === null ? null : String(count), 'Avviso se presenti', count ? 'warning' : 'ok')
  }
  const waits = pressure.flatMap((data, index) => lines(data).flatMap((line) => {
    const result = line.match(/^(some|full) avg10=([\d.]+) avg60=([\d.]+) avg300=([\d.]+)/)
    return result ? [[['CPU', 'RAM', 'I/O'][index], result[1] === 'full' ? 'Tutti i task' : 'Almeno un task',
      Number(result[2]), Number(result[3]), Number(result[4])]] : []
  }))
  const count = (value: string) => rows.filter((entry) => entry[1] === value).length
  return {
    sample,
    metrics: (['ok', 'warning', 'critical', 'neutral'] as const).map((tone) => ({
      label: tone === 'ok' ? 'Nella norma' : states[tone], value: count(states[tone]), tone,
    })),
    tables: [{
      title: 'Controlli delle risorse', source: 'ps · df · /proc',
      columns: columns('Controllo', ['Esito', 'status'], 'Valore', 'Soglia di riferimento'), rows,
    }, {
      title: 'Pressione sulle risorse', source: '/proc/pressure · PSI',
      columns: columns('Risorsa', 'In attesa', ['10 s', 'percent'], ['60 s', 'percent'], ['5 min', 'percent']),
      rows: waits, empty: 'Metriche PSI non disponibili su questo kernel.',
      note: 'Percentuale del tempo in cui i processi hanno atteso la risorsa.',
    }],
  }
}
