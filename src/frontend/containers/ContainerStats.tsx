import type { ContainerStatsProps } from './types'

export default function ContainerStats({ stats }: ContainerStatsProps) {
  if (!stats) return <p>Statistiche non disponibili per questo container.</p>
  return <dl className="container-stats">
    {[
      ['CPU', stats.CPUPerc], ['Memoria', stats.MemUsage], ['Memoria %', stats.MemPerc],
      ['Rete I/O', stats.NetIO], ['Disco I/O', stats.BlockIO], ['PID', stats.PIDs],
    ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}
  </dl>
}
