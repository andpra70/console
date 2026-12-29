import type { EntryThumbnailProps } from './types'
import { useState } from 'react'
import { mediaType } from '../../../shared/model'
import { useFileUrl } from '../../files/useFileUrl'
import FileIcon from '../../files/FileIcon'

export default function EntryThumbnail({ root, entry, path }: EntryThumbnailProps) {
  const [failed, setFailed] = useState(false)
  const image = entry.kind === 'file' && mediaType(entry.name)?.[0] === 'image'
  const url = useFileUrl(path, root, 'preview', image && !failed)
  if (url && !failed) {
    return <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
  }
  return <FileIcon name={entry.name} directory={entry.kind === 'directory'} />
}
