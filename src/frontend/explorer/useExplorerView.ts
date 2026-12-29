import { useEffect, useState } from 'react'
import { extension, type FileEntry, type FileView, type SortField } from '../../shared/model'

const collator = new Intl.Collator('it', { numeric: true, sensitivity: 'base' })
const stateKey = 'front-controller-console-explorer'

function initialPreferences() {
  const defaults = { view: 'details' as FileView, sort: 'name' as SortField, descending: false }
  try {
    const saved = JSON.parse(sessionStorage.getItem(stateKey) || 'null')
    if (['details', 'list', 'grid'].includes(saved?.view)) defaults.view = saved.view
    if (['name', 'kind', 'size', 'modified'].includes(saved?.sort)) defaults.sort = saved.sort
    defaults.descending = saved?.descending === true
  } catch {
    // Older session preferences can be discarded.
  }
  return defaults
}

export function useExplorerView(entries: FileEntry[], filter: string) {
  const [preferences, setPreferences] = useState(initialPreferences)
  const { view, sort, descending } = preferences

  useEffect(() => {
    sessionStorage.setItem(stateKey, JSON.stringify(preferences))
  }, [preferences])

  const visible = entries.filter((entry) => entry.name.toLowerCase().includes(filter.trim().toLowerCase()))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1
      const value = sort === 'name' ? 0
        : sort === 'kind' ? collator.compare(extension(a.name), extension(b.name))
          : a[sort] - b[sort]
      return (value || collator.compare(a.name, b.name)) * (descending ? -1 : 1)
    })

  return { view, sort, descending, visible, setPreferences }
}
