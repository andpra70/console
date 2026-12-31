import type { ContainerView } from '../../shared/containers'
export const sections: { id: ContainerView; label: string }[] = [
  { id: 'stats', label: 'Stat' }, { id: 'logs', label: 'Log' },
  { id: 'files', label: 'Files' }, { id: 'terminal', label: 'Terminale' },
  { id: 'overview', label: 'Dettaglio' }, { id: 'activity', label: 'Attività' },
  { id: 'storage', label: 'Storage' }, { id: 'network', label: 'Network' },
  { id: 'parameters', label: 'Parametri' },
]
