import { expect, test } from 'bun:test'
import { containers } from '../src/backend/containers/containers'
import { containerId, jsonLines } from '../src/backend/containers/docker'

test('Docker rifiuta metodi, identificatori e viste non consentiti prima di accedere al daemon', async () => {
  for (const base of ['http://localhost', 'http://localhost/console']) {
    const method = await containers(new Request(`${base}/api/containers`, { method: 'PUT' }))
    expect(method.status).toBe(405)
    for (const id of ['--help', '../etc', 'abc', 'a'.repeat(64) + ';id']) {
      const response = await containers(new Request(`${base}/api/containers?id=${encodeURIComponent(id)}`))
      expect(response.status).toBe(400)
      expect(response.headers.get('Cache-Control')).toBe('no-store')
    }
    const view = await containers(new Request(`${base}/api/containers?id=${'a'.repeat(64)}&view=exec`))
    expect(view.status).toBe(400)
  }
  expect(containerId.test('a'.repeat(64))).toBe(true)
  expect(jsonLines('\n{"ID":"one"}\n{"ID":"two"}\n')).toEqual([{ ID: 'one' }, { ID: 'two' }])
  expect(jsonLines('')).toEqual([])
})

test('stop e riavvio accettano solo azioni predefinite e passano un ID completo come argomento', async () => {
  const id = 'b'.repeat(64)
  const calls: string[][] = []
  const run = async (args: string[]) => { calls.push(args); return '' }
  for (const action of ['stop', 'restart']) {
    const response = await containers(new Request(`http://localhost/console/api/containers?id=${id}`, {
      method: 'POST', body: JSON.stringify({ action }),
    }), run)
    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(calls.at(-1)).toEqual([action, '--time', '10', id])
  }
  for (const body of ['{}', '{', '{"action":"rm"}', '{"action":"stop;id"}']) {
    const response = await containers(new Request(`http://localhost/api/containers?id=${id}`, { method: 'POST', body }), run)
    expect(response.status).toBe(400)
  }
  const missing = await containers(new Request('http://localhost/api/containers', { method: 'POST', body: '{"action":"stop"}' }), run)
  expect(missing.status).toBe(400)
  expect(calls).toHaveLength(2)
  const failure = await containers(new Request(`http://localhost/api/containers?id=${id}`, {
    method: 'POST', body: '{"action":"stop"}',
  }), async () => { throw new Error('private daemon details') })
  expect(failure.status).toBe(503)
  expect(await failure.text()).not.toContain('private daemon details')
})

test('la vista Stat interroga soltanto il container selezionato', async () => {
  const id = 'c'.repeat(64)
  const response = await containers(new Request(`http://localhost/api/containers?id=${id}&view=stats`), async (args) => {
    expect(args).toEqual(['stats', '--no-stream', '--no-trunc', '--format', '{{json .}}', id])
    return '{"ID":"' + id + '","CPUPerc":"2.4%"}\n'
  })
  expect(response.status).toBe(200)
  expect((await response.json()).data.CPUPerc).toBe('2.4%')
})

test('i percorsi Files rifiutano traversal e byte null senza invocare Docker', async () => {
  const { validContainerPath } = await import('../src/backend/containers/files')
  expect(validContainerPath('/')).toBe(true)
  expect(validContainerPath('/var/log')).toBe(true)
  for (const path of ['relative', '/etc/../root', '/etc//passwd', '/etc/./passwd', '/a\0b', '/etc/']) {
    expect(validContainerPath(path)).toBe(false)
    const response = await containers(new Request(`http://localhost/api/containers?id=${'a'.repeat(64)}&view=files&path=${encodeURIComponent(path)}`), async () => {
      throw new Error('Il runner non deve essere invocato')
    })
    expect(response.status).toBe(400)
  }
})

test('Files naviga cartelle e nomi speciali, legge testo e blocca binari, link e anteprime troppo grandi', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync, existsSync } = await import('node:fs')
  const { containerFiles } = await import('../src/backend/containers/files')
  const root = mkdtempSync('/tmp/console-container-files-')
  const file = 'spazi; $(touch INJECTION); "quote".txt'
  const run = async (args: string[]) => {
    expect(args.slice(0, 3)).toEqual(['exec', 'a'.repeat(64), '/bin/sh'])
    const child = Bun.spawn(args.slice(2), { cwd: root, stdout: 'pipe', stderr: 'ignore' })
    const text = await new Response(child.stdout).text()
    if (await child.exited !== 0) throw new Error('file_unavailable')
    return text
  }
  try {
    mkdirSync(`${root}/folder`)
    writeFileSync(`${root}/${file}`, 'hello\nworld')
    writeFileSync(`${root}/.hidden`, 'hidden')
    writeFileSync(`${root}/binary`, Buffer.from([0, 1, 2]))
    writeFileSync(`${root}/large`, 'x'.repeat(262145))
    symlinkSync(`${root}/${file}`, `${root}/link`)
    const listing = await containerFiles(run, 'a'.repeat(64), root, false)
    expect(listing.entries?.[0]).toEqual({ name: 'folder', kind: 'directory' })
    expect(listing.entries).toContainEqual({ name: file, kind: 'file' })
    expect(listing.entries).toContainEqual({ name: '.hidden', kind: 'file' })
    expect(listing.entries).toContainEqual({ name: 'link', kind: 'symlink' })
    expect((await containerFiles(run, 'a'.repeat(64), `${root}/${file}`, true)).content).toBe('hello\nworld')
    expect(existsSync(`${root}/INJECTION`)).toBe(false)
    expect((await containerFiles(run, 'a'.repeat(64), `${root}/folder`, false)).entries).toEqual([])
    await expect(containerFiles(run, 'a'.repeat(64), `${root}/binary`, true)).rejects.toThrow('binary_file')
    await expect(containerFiles(run, 'a'.repeat(64), `${root}/large`, true)).rejects.toThrow('file_too_large')
    await expect(containerFiles(run, 'a'.repeat(64), `${root}/link`, true)).rejects.toThrow('file_unavailable')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
