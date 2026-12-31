import { lazy, Suspense } from 'react'
import { useDashboard } from './hooks/useDashboard'
import DashboardNav from './components/DashboardNav'
import DashboardTable from './components/DashboardTable'
import RefreshControls from './components/RefreshControls'
import Metrics from './components/Metrics'
import TrendChart from './charts/TrendChart'
import MemoryChart from './charts/MemoryChart'
import { labels } from './sections'
import './dashboard.css'

const Containers = lazy(() => import('../containers/Containers'))

export default function Dashboard() {
  const { section, changeSection, history, snapshot, pending, error, paused, refresh, togglePause } = useDashboard()
  return (
    <div className="dashboard">
      <DashboardNav current={section} onChange={changeSection} />
      <div className="dash-workspace" role="tabpanel" id="dash-report" aria-labelledby={'dash-' + section}>
        {section === 'containers' ? <Suspense fallback={<p role="status">Caricamento containers…</p>}>
          <Containers />
        </Suspense> : <>
        <header className="dash-header">
          <div>
            <h2>{labels[section].title}</h2>
            {snapshot && <div className="dash-host">
              <strong>{snapshot.hostname}</strong> · {snapshot.environment}
              {snapshot.environment === 'Container' && ' · Risorse visibili dal container'}
            </div>}
          </div>
          <RefreshControls timestamp={snapshot?.timestamp} pending={pending} paused={paused}
            onPause={togglePause} onRefresh={refresh} />
        </header>
        {error && <p className="dash-warning" role="alert">{error} {snapshot && 'Ultima rilevazione conservata.'}</p>}
        {!snapshot && !error && <p className="dash-empty" role="status">Rilevamento in corso…</p>}
        {snapshot && <>
          <Metrics items={snapshot.metrics} />
          {snapshot.sample && (section === 'network' || section === 'memory' || section === 'status') &&
            <div className={snapshot.memory ? 'dash-charts' : ''}>
              {snapshot.memory && <MemoryChart memory={snapshot.memory} />}
              <TrendChart history={history} section={section} />
            </div>}
          <div className={'dash-tables ' + (section === 'status' ? 'dash-overview' : '')}>
            {snapshot.tables.map((table, index) => (
              <DashboardTable key={section + index} table={table} compact={section === 'status' && index < 2} />
            ))}
          </div>
        </>}
        </>}
      </div>
    </div>
  )
}
