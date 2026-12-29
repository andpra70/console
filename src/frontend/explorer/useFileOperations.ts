import { useState } from 'react'
import { joinPath } from '../../shared/model'
import { copyBetweenRoots, fileRequest } from '../services/api'
import type { FileOperationsOptions } from './types'

export function useFileOperations({
  root, folder, clipboard, setClipboard, setError, setSelectedName, reload, navigate,
}: FileOperationsOptions) {
  const [busy, setBusy] = useState(false)

  async function mutate(path: string, options: RequestInit, nextSelection?: string, recursive = false) {
    setBusy(true)
    setError('')
    try {
      await fileRequest(path, options, 'files', recursive, root)
      if (nextSelection !== undefined) setSelectedName(nextSelection)
      return true
    } catch (failure) {
      setError((failure as Error).message)
      return false
    } finally {
      reload()
      setBusy(false)
    }
  }

  async function uploadFiles(files: File[], destination: string) {
    if (busy || !files.length) return
    setBusy(true)
    setError('')
    const failures: string[] = []
    let lastUploaded = ''
    try {
      for (const file of files) {
        try {
          await fileRequest(joinPath(destination, file.name), { method: 'PUT', body: file }, 'files', false, root)
          lastUploaded = file.name
        } catch (failure) {
          failures.push(`${file.name}: ${(failure as Error).message}`)
        }
      }
      if (destination === folder && lastUploaded) setSelectedName(lastUploaded)
      if (failures.length) setError(failures.join('\n'))
    } finally {
      reload()
      setBusy(false)
    }
  }

  async function paste(destination: string) {
    if (!clipboard) return
    const { path: source, move, root: sourceRoot, kind } = clipboard
    if (sourceRoot !== root) {
      setBusy(true)
      setError('')
      try {
        await copyBetweenRoots(sourceRoot, source, { name: source.split('/').at(-1)!, kind }, root, destination)
        if (move) {
          try {
            await fileRequest(source, { method: 'DELETE' }, 'files', kind === 'directory', sourceRoot)
            setClipboard(undefined)
          } catch {
            throw new Error('Copia completata. Non è stato possibile rimuovere l’originale.')
          }
        }
      } catch (failure) {
        setError((failure as Error).message)
      } finally {
        reload()
        setBusy(false)
      }
      return
    }
    const ok = await mutate(destination, { method: 'POST', body: JSON.stringify({ action: 'paste', source, move }) })
    if (!ok || !move) return
    setClipboard(undefined)
    if ((folder === source || folder.startsWith(source + '/')) && destination !== source.split('/').slice(0, -1).join('/')) {
      const moved = joinPath(destination, source.split('/').at(-1)!)
      navigate(moved + folder.slice(source.length))
    }
  }

  return { busy, mutate, uploadFiles, paste }
}
