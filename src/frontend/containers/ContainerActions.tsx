import type { ContainerActionsProps } from './types'

export default function ContainerActions({ container, busy, onAction }: ContainerActionsProps) {
  return <div className="container-actions" aria-label={`Azioni per ${container.Names}`}>
    <button type="button" disabled={!!busy || !['running', 'paused', 'restarting'].includes(container.State)}
      onClick={() => onAction(container, 'stop')}>
      {busy?.id === container.ID && busy.action === 'stop' ? 'Arresto…' : 'Stop'}
    </button>
    <button type="button" disabled={!!busy || ['removing', 'dead'].includes(container.State)}
      onClick={() => onAction(container, 'restart')}>
      {busy?.id === container.ID && busy.action === 'restart' ? 'Riavvio…' : 'Riavvia'}
    </button>
  </div>
}
