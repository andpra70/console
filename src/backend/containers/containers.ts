import { containerFiles, validContainerPath } from './files'
import { containerId, docker, jsonLines } from './docker'

export async function containers(request: Request, run = docker) {
  const headers = { 'Cache-Control': 'no-store' }
  if (!['GET', 'POST'].includes(request.method)) return Response.json({ error: 'method_not_allowed' }, { status: 405, headers })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  const view = url.searchParams.get('view') || 'overview'
  if (id !== null && !containerId.test(id)) return Response.json({ error: 'invalid_container' }, { status: 400, headers })
  if (!['overview', 'activity', 'logs', 'storage', 'network', 'parameters', 'stats', 'files'].includes(view)) {
    return Response.json({ error: 'invalid_view' }, { status: 400, headers })
  }
  const path = url.searchParams.get('path') || '/'
  if (view === 'files' && (!id || !validContainerPath(path))) {
    return Response.json({ error: 'invalid_path' }, { status: 400, headers })
  }
  try {
    if (request.method === 'POST') {
      const input = await request.json().catch(() => null)
      if (!id || (input?.action !== 'stop' && input?.action !== 'restart')) {
        return Response.json({ error: 'invalid_action' }, { status: 400, headers })
      }
      await run([input.action, '--time', '10', id])
      return Response.json({ ok: true }, { headers })
    }
    if (view === 'files' && id) {
      const data = await containerFiles(run, id, path, url.searchParams.get('read') === '1')
      return Response.json({ data }, { headers })
    }
    if (view === 'stats' && id) {
      const data = jsonLines(await run(['stats', '--no-stream', '--no-trunc', '--format', '{{json .}}', id]))[0] || null
      return Response.json({ data }, { headers })
    }
    if (!id) {
      const [list, stats] = await Promise.all([
        run(['ps', '-a', '--no-trunc', '--format', '{{json .}}']),
        run(['stats', '--no-stream', '--no-trunc', '--format', '{{json .}}']),
      ])
      return Response.json({ containers: jsonLines(list), stats: jsonLines(stats) }, { headers })
    }
    const [info] = JSON.parse(await run(['inspect', '--type', 'container', id]))
    let data: unknown
    if (view === 'logs') data = await run(['logs', '--timestamps', '--tail', '300', id])
    if (view === 'activity') {
      const events = await run(['events', '--since', '1h', '--until', new Date().toISOString(), '--filter', `container=${id}`, '--format', '{{json .}}'])
      data = { processes: info.State.Running ? await run(['top', id]) : 'Container fermo.', events: jsonLines(events) }
    }
    if (view === 'storage') data = { mounts: info.Mounts, driver: info.GraphDriver?.Name, readonly: info.HostConfig.ReadonlyRootfs }
    if (view === 'network') data = { mode: info.HostConfig.NetworkMode, ports: info.NetworkSettings.Ports, networks: info.NetworkSettings.Networks }
    if (view === 'parameters') data = {
      hostname: info.Config.Hostname, user: info.Config.User, workingDirectory: info.Config.WorkingDir,
      environment: (info.Config.Env || []).map((entry: string) => entry.split('=')[0]),
      restartPolicy: info.HostConfig.RestartPolicy, memory: info.HostConfig.Memory,
      nanoCpus: info.HostConfig.NanoCpus, cpuShares: info.HostConfig.CpuShares,
      privileged: info.HostConfig.Privileged, capabilities: info.HostConfig.CapAdd,
      securityOptions: info.HostConfig.SecurityOpt, logConfig: info.HostConfig.LogConfig?.Type,
    }
    if (view === 'overview') data = {
      id: info.Id, name: info.Name, image: info.Config.Image, created: info.Created,
      state: { status: info.State.Status, running: info.State.Running, pid: info.State.Pid,
        exitCode: info.State.ExitCode, startedAt: info.State.StartedAt, finishedAt: info.State.FinishedAt,
        oomKilled: info.State.OOMKilled, health: info.State.Health?.Status },
      restarts: info.RestartCount, platform: info.Platform,
    }
    return Response.json({ data }, { headers })
  } catch (error) {
    if (error instanceof Error && ['file_too_large', 'binary_file'].includes(error.message)) {
      return Response.json({ error: error.message === 'file_too_large' ? 'Le anteprime sono limitate a 256 KiB.' : 'Anteprima disponibile solo per file di testo UTF-8.' }, { status: 415, headers })
    }
    return Response.json({ error: 'Docker non disponibile, container rimosso o operazione non consentita. Verifica socket e permessi.' }, { status: 503, headers })
  }
}
