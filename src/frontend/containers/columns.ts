import type { ContainerColumn } from './types'

export const containerColumns: ContainerColumn[] = [
  { id: 'name', label: 'Container' },
  { id: 'image', label: 'Immagine' },
  { id: 'status', label: 'Stato' },
  { id: 'cpu', label: 'CPU' },
  { id: 'memory', label: 'Memoria', description: 'Ordina per memoria utilizzata' },
  { id: 'network', label: 'Rete I/O', description: 'Ordina per somma dei byte ricevuti e inviati' },
  { id: 'disk', label: 'Disco I/O', description: 'Ordina per somma dei byte letti e scritti' },
  { id: 'pids', label: 'PID' },
  { id: 'ports', label: 'Porte' },
]
