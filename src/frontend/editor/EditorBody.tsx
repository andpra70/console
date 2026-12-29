import type { EditorBodyProps } from './types'
import { useRef } from 'react'

export default function EditorBody({ content, busy, onChange, onSave }: EditorBodyProps) {
  const lineNumbers = useRef<HTMLPreElement>(null)
  return (
    <div className="editor-body">
      <pre ref={lineNumbers} className="line-numbers" aria-hidden="true">
        {content.split('\n').map((_, index) => index + 1).join('\n')}
      </pre>
      <textarea aria-label="Contenuto del file" value={content.replace(/\r\n/g, '\n')}
        wrap="off" spellCheck={false} readOnly={busy}
        onScroll={(event) => {
          if (lineNumbers.current) lineNumbers.current.scrollTop = event.currentTarget.scrollTop
        }}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
            event.preventDefault()
            void onSave()
          }
        }}
      />
    </div>
  )
}
