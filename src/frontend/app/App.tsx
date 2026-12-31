import { lazy, Suspense, useRef, useState } from 'react'
import type { EditorTarget, Tab } from '../../shared/model'
import FileEditor from '../editor/FileEditor'
import FileManager from '../explorer/FileManager'
import WorkbenchHeader, { tabs } from './WorkbenchHeader'

const Dashboard = lazy(() => import('../dashboard/Dashboard'))
const Terminal = lazy(() => import('../terminal/Terminal'))
const storageKey = 'front-controller-console'

export default function App({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>(() => {
    const saved = sessionStorage.getItem(storageKey)
    return tabs.find(({ id }) => id === saved)?.id || 'dashboard'
  })
  const [target, setTarget] = useState<EditorTarget>()
  const [editorRevision, setEditorRevision] = useState(0)
  const dirty = useRef(false)

  function selectTab(next: Tab) {
    setTab(next)
    sessionStorage.setItem(storageKey, next)
  }

  function openEditor(next: EditorTarget) {
    if (target?.root !== next.root || target.path !== next.path || target.create !== next.create) {
      if (dirty.current && !window.confirm('Abbandonare le modifiche non salvate?')) return
      setTarget(next)
    }
    selectTab('editor')
  }

  function logout() {
    if (!dirty.current || window.confirm('Uscire e abbandonare le modifiche non salvate?')) onLogout()
  }

  return (
    <main>
      <WorkbenchHeader tab={tab} selectTab={selectTab} onLogout={logout} />
      <section role="tabpanel" id="panel-dashboard" aria-labelledby="tab-dashboard" hidden={tab !== 'dashboard'}>
        {tab === 'dashboard' && <Suspense fallback={<p role="status">Caricamento dashboard…</p>}>
          <Dashboard />
        </Suspense>}
      </section>
      <section role="tabpanel" id="panel-terminal" aria-labelledby="tab-terminal" hidden={tab !== 'terminal'}>
        <Suspense fallback={<p role="status">Caricamento terminale…</p>}>
          <Terminal active={tab === 'terminal'} />
        </Suspense>
      </section>
      <section role="tabpanel" id="panel-files" aria-labelledby="tab-files" hidden={tab !== 'files'}>
        <FileManager active={tab === 'files'} editorRevision={editorRevision} onEdit={openEditor} />
      </section>
      <section role="tabpanel" id="panel-editor" aria-labelledby="tab-editor" hidden={tab !== 'editor'}>
        <FileEditor key={target && `${target.create ? 'new' : 'open'}:${target.root}:${target.path}`} target={target}
          onDirty={(value) => { dirty.current = value }}
          onSave={() => setEditorRevision((value) => value + 1)} />
      </section>
    </main>
  )
}
