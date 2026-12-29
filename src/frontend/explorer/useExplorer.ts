import { useFileDrop } from './useFileDrop'
import { useDirectory } from './useDirectory'
import { useExplorerView } from './useExplorerView'
import { useCallback, useRef, useState, type MouseEvent } from 'react'
import { archiveType, joinPath, mediaType, type ExplorerContext, type FileClipboard, type FileEntry, type FileRoot } from '../../shared/model'
import { useFileOperations } from './useFileOperations'
import type { ExplorerProps, MenuAction } from './types'

export function useExplorer({ active, editorRevision, onEdit }: ExplorerProps) {
  const [root, setRoot] = useState<FileRoot>(() => {
    const saved = sessionStorage.getItem('front-controller-console-root')
    return saved === 'public' || saved === 'opfs' ? saved : 'data'
  })
  const [folder, setFolder] = useState('')
  const [selectedName, setSelectedName] = useState('')
  const [filter, setFilter] = useState('')
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const [menu, setMenu] = useState<ExplorerContext>()
  const [clipboard, setClipboard] = useState<FileClipboard>()
  const closeMenu = useCallback(() => setMenu(undefined), [])
  const input = useRef<HTMLInputElement>(null)
  const refresh = revision + editorRevision
  const { loading, entries, invalidate } = useDirectory(root, folder, refresh, active, setError)
  const { view, sort, descending, visible, setPreferences } = useExplorerView(entries, filter)
  const selected = entries.find((entry) => entry.name === selectedName)
  const selectedPath = selected ? joinPath(folder, selected.name) : ''

  function selectRoot(next: FileRoot) {
    if (busy || next === root) return
    closeMenu()
    invalidate()
    setError('')
    setFilter('')
    setSelectedName('')
    setFolder('')
    setRoot(next)
    sessionStorage.setItem('front-controller-console-root', next)
  }

  function navigate(path: string) {
    if (busy || path === folder) return
    invalidate()
    setError('')
    setFilter('')
    setSelectedName('')
    setFolder(path)
  }

  function reload() {
    setRevision((value) => value + 1)
  }

  const { busy, mutate, uploadFiles, paste } = useFileOperations({
    root, folder, clipboard, setClipboard, setError, setSelectedName, reload, navigate,
  })

  function create(directory: boolean) {
    const name = window.prompt(directory ? 'Nome della nuova cartella' : 'Nome del nuovo file di testo')
    if (!name) return
    if (name.includes('/') || name === '.' || name === '..') {
      setError('Nome non valido.')
      return
    }
    if (directory) {
      void mutate(folder, { method: 'POST', body: JSON.stringify({ action: 'mkdir', name }) }, name)
    } else {
      onEdit({ root, path: joinPath(folder, name), create: true })
    }
  }

  function open(entry: FileEntry) {
    const path = joinPath(folder, entry.name)
    if (entry.kind === 'directory') navigate(path)
    else {
      setSelectedName(entry.name)
      if (!mediaType(entry.name) && !archiveType(entry.name)) onEdit({ root, path })
    }
  }

  const { dragging, dragHandlers, dropFiles } = useFileDrop(busy, uploadFiles)

  function context(event: MouseEvent, path: string, entry?: FileEntry) {
    event.preventDefault()
    event.stopPropagation()
    if (!busy && !loading) setMenu({ x: event.clientX, y: event.clientY, path, entry })
  }

  function remove(path: string, directory: boolean) {
    const name = path.split('/').at(-1)
    if (window.confirm(directory ? `Eliminare “${name}” e tutto il suo contenuto?` : `Eliminare “${name}”?`)) {
      if (directory && (folder === path || folder.startsWith(path + '/'))) navigate(path.split('/').slice(0, -1).join('/'))
      void mutate(path, { method: 'DELETE' }, '', directory)
    }
  }

  function menuActions(target: ExplorerContext): MenuAction[] {
    const { entry, path } = target
    const actions: MenuAction[] = []
    if (entry || path !== folder) {
      actions.push({
        label: 'Apri',
        run: () => !entry || entry.kind === 'directory' ? navigate(path) : open(entry),
      })
    }
    if (entry && path) {
      actions.push(
        { label: 'Copia', run: () => setClipboard({ root, path, kind: entry.kind, move: false }) },
        { label: 'Taglia', run: () => setClipboard({ root, path, kind: entry.kind, move: true }) },
      )
    }
    actions.push({
      label: 'Incolla',
      disabled: !clipboard,
      run: () => void paste(entry?.kind === 'file' ? folder : path),
    })
    if (root !== 'opfs' && entry?.kind === 'file' && archiveType(entry.name)) {
      actions.push({ label: 'Estrai', run: () => void mutate(path, { method: 'POST', body: JSON.stringify({ action: 'extract' }) }) })
    }
    if (entry && path) {
      actions.push({ label: 'Elimina', run: () => remove(path, entry.kind === 'directory') })
    }
    return actions
  }

  function rename() {
    if (!selected) return
    const name = window.prompt('Nuovo nome', selected.name)
    if (name && name !== selected.name) {
      void mutate(selectedPath, { method: 'POST', body: JSON.stringify({ action: 'rename', name }) }, name)
    }
  }

  return {
    root, folder, selected, selectedName, selectedPath, visible, entries, filter, view, sort, descending,
    busy, loading, dragging, error, refresh, input, menu, clipboard, dragHandlers,
    selectRoot, navigate, context, dropFiles, setFilter, setPreferences, create, setError, reload,
    rename, remove, uploadFiles, setSelectedName, open, menuActions, closeMenu,
  }
}
