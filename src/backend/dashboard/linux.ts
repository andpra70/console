import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import type { Format, Column, Tone } from '../../shared/dashboard'

// Solo programmi e argomenti fissati dai singoli rilevatori, mai comandi shell.
export function command(program: string, args: string[] = []) {
  return new Promise<string | null>((resolve) => {
    execFile(program, args, {
      env: { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', LC_ALL: 'C', TZ: 'UTC' },
      encoding: 'utf8', timeout: 2500, killSignal: 'SIGKILL', maxBuffer: 2 * 1024 * 1024,
    }, (error, stdout) => resolve(error ? null : stdout.trimEnd()))
  })
}

export async function read(path: string) {
  return readFile(path, 'utf8').then((text) => text.trim()).catch(() => '')
}

export function lines(text: string | null) {
  return text?.split('\n').map((line) => line.trim()).filter(Boolean) || []
}

export function columns(...fields: (string | [string, Format])[]): Column[] {
  return fields.map((item) => typeof item === 'string' ? { label: item } : { label: item[0], format: item[1] })
}

export function percentage(used: number, total: number) {
  return total > 0 ? Math.round(1000 * used / total) / 10 : 0
}

export function usageTone(percent: number): Tone {
  return percent >= 95 ? 'critical' : percent >= 85 ? 'warning' : 'ok'
}

export function cached<T>(load: () => Promise<T>, ttl: number) {
  let value: Promise<T> | undefined
  let expires = 0
  return () => {
    if (!value || Date.now() >= expires) {
      expires = Date.now() + ttl
      value = load().catch((error) => {
        value = undefined
        throw error
      })
    }
    return value
  }
}
