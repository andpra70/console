import { useEffect, useState } from 'react'
import type { FileEntry, FileRoot } from '../../shared/model'
import { fileRequest } from '../services/api'

export function useDirectory(root: FileRoot, folder: string, refresh: number, active: boolean, onError: (message: string) => void) {
  const [loading, setLoading] = useState(true)
  const [entries, setEntries] = useState<FileEntry[]>([])

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    setLoading(true)
    fileRequest(folder, { signal: controller.signal }, 'files', false, root).then((response) => response.json())
      .then((items) => {
        if (!controller.signal.aborted) setEntries(items)
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setEntries([])
          onError(failure.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [active, folder, refresh, root, onError])

  function invalidate() {
    setLoading(true)
    setEntries([])
  }

  return { loading, entries, invalidate }
}
