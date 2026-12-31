import { sections } from '../../shared/dashboard'
import type { DashboardSection, SectionInfo } from './types'

export const dashboardSections = [...sections, 'containers'] as const

export const labels: Record<DashboardSection, SectionInfo> = {
  status: { name: 'Status', title: 'Sistema e hardware', icon: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM9 9h6v6H9zM9 2v2m6-2v2M9 20v2m6-2v2M2 9h2m-2 6h2m16-6h2m-2 6h2' },
  users: { name: 'Users e Accessi', title: 'Utenti e accessi Linux', icon: 'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8ZM16 4a3.5 3.5 0 0 1 0 7m2 4a5 5 0 0 1 4 5' },
  processes: { name: 'Processi', title: 'Processi', icon: 'M4 5h16M4 12h16M4 19h16M8 3v4m8 3v4m-6 3v4' },
  memory: { name: 'Memoria', title: 'Memoria e swap', icon: 'M3 5h18v12H3zM6 17v3m4-3v3m4-3v3m4-3v3M7 9v4m5-4v4m5-4v4' },
  storage: { name: 'Storage', title: 'Storage', icon: 'M5 4h14l3 10v5H2v-5zM2 14h20M6 16.5h1m3 0h1' },
  network: { name: 'Network', title: 'Traffico di rete', icon: 'M8 3h8v6H8zM2 16h7v5H2zm13 0h7v5h-7zM12 9v4m-7 3v-3h14v3' },
  health: { name: 'Health', title: 'Salute del sistema', icon: 'M2 12h5l3-9 4 18 3-9h5' },
  syslogs: { name: 'SysLogs', title: 'Log di sistema', icon: 'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5' },
  containers: { name: 'Containers', title: 'Containers Docker', icon: 'M12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8M7.5 5.5l9 5' },
  access: { name: 'Log accessi', title: 'Accessi del front-controller', icon: 'M4 3h16v18H4zM8 8l3 3-3 3m5 1h3' },
}
export const refreshMs = 5000
