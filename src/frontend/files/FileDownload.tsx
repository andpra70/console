import type { FileDownloadProps } from './types'
import { useState } from 'react'
import { fileRequest } from '../services/api'

export default function FileDownload({ root, path }: FileDownloadProps) {
  const [error, setError] = useState('')

  async function download() {
    setError('')
    try {
      const file = await fileRequest(path, undefined, 'download', false, root).then((response) => response.blob())
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = path.split('/').at(-1) || 'file'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (failure) {
      setError((failure as Error).message)
    }
  }
  return <>
    <button onClick={download}>Scarica</button>
    {error && <span role="alert">{error}</span>}
  </>
}
