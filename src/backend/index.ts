import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { consoleAuth } from './auth/auth'
import { containers } from './containers/containers'
import { containerId } from './containers/docker'
import { dashboard } from './dashboard/dashboard'
import { files } from './files/files'
import { terminalHandler } from './terminal/terminal'
import { widgetRedirect } from './auth/widget'

const root = realpathSync(process.env.CONSOLE_DATA_DIR || resolve(import.meta.dir, '../../data'))
const publicPath = process.env.CONSOLE_PUBLIC_DIR || resolve(import.meta.dir, '../../public-files')
const dist = resolve(import.meta.dir, '../../dist')
const prefix = (process.env.CONSOLE_BASE_PATH || '').replace(/^\/+|\/+$/g, '')
if (prefix && !/^[\w-]+(?:\/[\w-]+)*$/.test(prefix)) {
  throw new Error('CONSOLE_BASE_PATH non valido')
}
const localBase = prefix ? `/${prefix}` : ''
const publicBase = '/console'
const publicUrl = process.env.CONSOLE_PUBLIC_ORIGIN ? new URL(process.env.CONSOLE_PUBLIC_ORIGIN) : undefined
if (publicUrl && (publicUrl.protocol !== 'https:' || publicUrl.href !== publicUrl.origin + '/')) {
  throw new Error('CONSOLE_PUBLIC_ORIGIN deve essere una origine HTTPS')
}

const issuer = process.env.CONSOLE_OIDC_ISSUER || (publicUrl && new URL('/auth', publicUrl).href)
const auth = consoleAuth()

const server = Bun.serve({
  hostname: process.env.CONSOLE_BIND || '127.0.0.1',
  port: Number(process.env.CONSOLE_PORT || 8092),
  maxRequestBodySize: 100 * 1024 * 1024,
  idleTimeout: 120,
  websocket: terminalHandler(root),
  async fetch(request, server) {
    const host = request.headers.get('host') || ''
    const loopback = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)
    const publicRequest = publicUrl && host === publicUrl.host
      && request.headers.get('x-forwarded-proto') === 'https'
    if (!loopback && !publicRequest) return new Response('Host non consentito', { status: 403 })

    const url = new URL(request.url)
    const base = publicRequest ? publicBase : localBase
    const browserUrl = new URL(publicRequest ? publicUrl.origin : `http://${host}`)
    browserUrl.pathname = url.pathname
    browserUrl.search = url.search
    if (base && url.pathname === base) return Response.redirect(`${browserUrl.origin}${base}/`, 308)
    if (!url.pathname.startsWith(base + '/')) return new Response(null, { status: 404 })
    const path = url.pathname.slice(base.length)
    if (path === '/healthz') return new Response('ok')
    const origin = request.headers.get('origin')
    const sameOrigin = origin === browserUrl.origin
    if (path.startsWith('/api/oidc/')) {
      if (!issuer) return auth.jsonError('Autenticazione non configurata.', 503)
      const app = new URL(base + '/', browserUrl.origin)
      return widgetRedirect(request, path.slice('/api/oidc/'.length), app, issuer)
    }
    if (path === '/api/terminal') {
      if (!sameOrigin) return new Response(null, { status: 403 })
      const session = auth.consumeTicket(url.searchParams.get('ticket') || '')
      if (!session) return auth.jsonError('Accedi alla console.')
      const container = url.searchParams.get('container') || undefined
      if (container && !containerId.test(container)) return new Response(null, { status: 400 })
      if (server.upgrade(request, { data: { session, container } })) return
      return new Response(null, { status: 400 })
    }
    if (path.startsWith('/api/')) {
      const authorization = request.headers.get('authorization') || ''
      const denial = await auth.authorize(authorization)
      if (denial) return denial
      if (path === '/api/containers') {
        if ((origin && !sameOrigin) || request.headers.get('sec-fetch-site') === 'cross-site'
          || (request.method !== 'GET' && !sameOrigin)) return new Response(null, { status: 403 })
        return containers(request)
      }
      if (path === '/api/dashboard') {
        if ((origin && !sameOrigin) || request.headers.get('sec-fetch-site') === 'cross-site') {
          return new Response(null, { status: 403 })
        }
        return dashboard(request)
      }
      if (path === '/api/session') {
        return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
      }
      if (path === '/api/terminal-ticket' && request.method === 'POST') {
        if (!sameOrigin) return new Response(null, { status: 403 })
        return auth.terminalTicket(authorization)
      }
    }
    if (['/api/files', '/api/download', '/api/preview', '/api/document'].includes(path)) {
      if ((origin && !sameOrigin)
        || request.headers.get('sec-fetch-site') === 'cross-site'
        || (request.method !== 'GET' && !sameOrigin)) {
        return new Response(null, { status: 403 })
      }
      const id = url.searchParams.get('root') || 'data'
      if (id !== 'data' && id !== 'public') return new Response(null, { status: 400 })
      let directory = root
      if (id === 'public') {
        try {
          directory = realpathSync(publicPath)
        } catch {
          return Response.json({ error: 'Il volume public-files non è disponibile.' }, { status: 503 })
        }
      }
      return files(request, directory, path.slice('/api/'.length), url.searchParams.get('path') || '', id === 'public')
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 })
    if (path !== '/' && path !== '/bundle.js' && !/^\/assets\/[\w.-]+$/.test(path)) {
      return new Response(null, { status: 404 })
    }
    const asset = Bun.file(resolve(dist, path === '/' ? 'index.html' : path.slice(1)))
    if (!await asset.exists()) return new Response(null, { status: 404 })
    return new Response(asset, {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "frame-ancestors 'none'",
      },
    })
  },
})

console.log(`Console attiva sulla porta ${server.port}${localBase}/`)
