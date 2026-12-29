import { defineConfig, type ProxyOptions } from 'vite'

const issuer = new URL(process.env.CONSOLE_OIDC_ISSUER || 'https://belle.iliadboxos.it/oauth-server')
const target = process.env.CONSOLE_PROXY_TARGET || issuer.origin
const backendHost = process.env.VITE_BACKEND_HOST || issuer.host
const sharedServices: ProxyOptions = {
  target,
  changeOrigin: true,
  secure: new URL(target).hostname !== '127.0.0.1',
  cookieDomainRewrite: '',
  headers: { host: backendHost, 'x-forwarded-proto': 'https' },
  configure(proxy) {
    proxy.on('proxyReq', (_outgoing, request, response) => {
      const start = Date.now()
      const path = (request.url || '/').split('?')[0].replace(/\/(interaction|resume)\/[^/]+/, '/$1/:uid')
      const service = path.startsWith('/vfs/') ? 'VFS' : 'OAuth'
      response.once('finish', () => {
        console.info(`[${service}] ${request.method} ${path} -> ${target} ${response.statusCode} ${Date.now() - start}ms`)
      })
    })
  },
}

export default defineConfig({
  base: process.env.CONSOLE_BASE_PATH ? `/${process.env.CONSOLE_BASE_PATH.replace(/^\/+|\/+$/g, '')}/` : './',
  esbuild: { jsx: 'automatic' },
  plugins: [{
    name: 'console-oauth-interaction',
    apply: 'serve',
    configureServer(server) {
      // Google e /continue tornano sull'origin di redirect_uri, ma il cookie
      // temporaneo dell'interazione appartiene al dominio dell'issuer.
      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' || !request.url?.startsWith('/oauth-server/interaction/')) return next()
        const url = new URL(request.url, issuer.origin)
        if (!/^\/oauth-server\/interaction\/[\w-]+(?:\/continue)?\/?$/.test(url.pathname)) return next()
        response.writeHead(303, {
          Location: issuer.origin + url.pathname + url.search,
          'Cache-Control': 'no-store',
          'Referrer-Policy': 'no-referrer',
        })
        response.end()
      })
    },
  }],
  server: {
    port: 5173,
    headers: { 'Content-Security-Policy': "frame-ancestors 'none'" },
    proxy: {
      '^/(?:auth|oauth-server|vfs)(?:/|\\?|$)': sharedServices,
      [process.env.CONSOLE_BASE_PATH ? `/${process.env.CONSOLE_BASE_PATH.replace(/^\/+|\/+$/g, '')}/api/` : '/api/']: {
        target: `http://127.0.0.1:${process.env.CONSOLE_PORT || 8092}`,
        ws: true,
      },
    },
  },
  build: { rollupOptions: { output: { entryFileNames: 'bundle.js' } } },
})
