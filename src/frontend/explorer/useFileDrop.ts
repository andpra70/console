import { useRef, useState, type DragEvent } from 'react'

export function useFileDrop(busy: boolean, uploadFiles: (files: File[], destination: string) => Promise<void>) {
  const [dragging, setDragging] = useState(false)
  const dragDepth = useRef(0)

  function dropFiles(event: DragEvent, destination: string) {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    event.stopPropagation()
    dragDepth.current = 0
    setDragging(false)
    void uploadFiles(Array.from(event.dataTransfer.files), destination)
  }

  const dragHandlers = {
    onDragEnter(event: DragEvent) {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      dragDepth.current++
      if (!busy) setDragging(true)
    },
    onDragOver(event: DragEvent) {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      event.dataTransfer.dropEffect = busy ? 'none' : 'copy'
    },
    onDragLeave() {
      dragDepth.current = Math.max(0, dragDepth.current - 1)
      if (dragDepth.current === 0) setDragging(false)
    },
  }
  return { dragging, dragHandlers, dropFiles }
}
