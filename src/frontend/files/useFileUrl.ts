import { useEffect, useState } from 'react'
import type { FileRoot } from '../../shared/model'
import { fileRequest } from '../services/api'

export function useFileUrl(path: string, root: FileRoot, route: 'preview' | 'download', enabled = true, revision = 0) {
  const [local, setLocal] = useState<{ path: string; url: string; revision: number }>()
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    let url = ''
    fileRequest(path, { signal: controller.signal }, route, false, root)
      .then((response) => response.blob())
      .then((blob) => {
        if (controller.signal.aborted) return
        url = URL.createObjectURL(blob)
        setLocal({ path, url, revision })
      })
      .catch(() => {
        if (!controller.signal.aborted) setLocal(undefined)
      })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [path, root, route, enabled, revision])
  if (!enabled) return undefined
  return local?.path === path && local.revision === revision ? local.url : undefined
}
