export const containerId = /^[a-f0-9]{64}$/

export async function docker(args: string[]) {
  const logs = args[0] === 'logs'
  const child = Bun.spawn(['docker', ...args], { stdout: 'pipe', stderr: logs ? 'pipe' : 'ignore' })
  const timer = setTimeout(() => child.kill('SIGKILL'), args[0] === 'stop' || args[0] === 'restart' ? 30_000 : 15_000)
  const chunks: Uint8Array[] = []
  let size = 0
  async function read(stream: ReadableStream<Uint8Array>) {
    const reader = stream.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > 4 * 1024 * 1024) { child.kill('SIGKILL'); throw new Error('docker_output_limit') }
      chunks.push(value)
    }
  }
  try {
    await Promise.all([read(child.stdout), ...(logs ? [read(child.stderr as ReadableStream<Uint8Array>)] : [])])
    if (await child.exited !== 0) throw new Error('docker_unavailable')
    return Buffer.concat(chunks).toString('utf8')
  } finally { clearTimeout(timer) }
}

export function jsonLines(text: string) {
  return text.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
}
