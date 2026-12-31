import type { ContainerFileEntry, ContainerFiles } from '../../shared/containers'

export function validContainerPath(path: string) {
  return path.length <= 4096 && path.startsWith('/') && !/[\x00-\x1f\x7f]/.test(path)
    && (path === '/' || path.slice(1).split('/').every((part) => part && part !== '.' && part !== '..'))
}

// Pass the path as an argument; never interpolate it into shell source.
const listScript = `
[ -d "$1" ] && [ -r "$1" ] && [ -x "$1" ] || exit 1
for entry in "$1"/* "$1"/.[!.]* "$1"/..?*; do
  if [ -L "$entry" ]; then kind=symlink
  elif [ -d "$entry" ]; then kind=directory
  elif [ -f "$entry" ]; then kind=file
  else continue; fi
  printf '%s\\0%s\\0' "$kind" "\${entry##*/}"
done
`
const readScript = '[ -f "$1" ] && [ ! -L "$1" ] && head -c 262145 "$1"'

export async function containerFiles(run: (args: string[]) => Promise<string>, id: string, path: string, read: boolean): Promise<ContainerFiles> {
  const output = await run(['exec', id, '/bin/sh', '-c', read ? readScript : listScript, 'console-files', path])
  if (read) {
    if (Buffer.byteLength(output) > 262144) throw new Error('file_too_large')
    if (/[\x00-\x08\x0e-\x1f\ufffd]/.test(output)) throw new Error('binary_file')
    return { path, content: output }
  }
  const values = output.split('\0')
  const entries: ContainerFileEntry[] = []
  for (let i = 0; i + 1 < values.length; i += 2) {
    const kind = values[i]
    const name = values[i + 1]
    if (name && (kind === 'directory' || kind === 'file' || kind === 'symlink')) entries.push({ name, kind })
  }
  entries.sort((a, b) => Number(b.kind === 'directory') - Number(a.kind === 'directory') || a.name.localeCompare(b.name))
  return { path, entries }
}
