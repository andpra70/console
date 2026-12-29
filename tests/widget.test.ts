import { expect, test } from 'bun:test'
import { widgetRedirect } from '../src/backend/auth/widget'

const issuer = 'https://identity.example/oauth-server'

function login(app: URL, redirect = app.href) {
  const url = new URL('api/oidc/auth', app)
  url.search = new URLSearchParams({
    client_id: 'front-controller-console', redirect_uri: redirect, login_method: 'google',
    code_challenge_method: 'S256', code_challenge: 'challenge', state: 'state',
    backUrl: 'https://other.example/', callbackUrl: 'https://other.example/',
  }).toString()
  return widgetRedirect(new Request(url.href), 'auth', app, issuer)
}

test('il login Google torna alla console che ha avviato la richiesta PKCE', () => {
  for (const base of ['http://127.0.0.1:5173/console/', 'https://console.example/console/']) {
    const app = new URL(base)
    const response = login(app)
    expect(response.status).toBe(303)
    const destination = new URL(response.headers.get('Location')!)
    expect(destination.origin + destination.pathname).toBe(issuer + '/auth')
    expect(destination.searchParams.get('redirect_uri')).toBe(base)
    expect(destination.searchParams.get('backUrl')).toBe(base)
    expect(destination.searchParams.has('callbackUrl')).toBe(false)
    expect(destination.searchParams.get('login_method')).toBe('google')
    expect(destination.searchParams.get('prompt')).toBe('login')
    expect(destination.searchParams.get('state')).toBe('state')
    expect(destination.searchParams.get('code_challenge')).toBe('challenge')
    expect(login(app, 'https://other.example/').status).toBe(400)
  }
})

test('lo scambio del codice mantiene il POST sullo stesso dominio della console', () => {
  const app = new URL('http://127.0.0.1:5173/console/')
  const request = new Request(new URL('api/oidc/token', app).href, { method: 'POST' })
  const response = widgetRedirect(request, 'token', app, issuer)
  expect(response.status).toBe(307)
  expect(response.headers.get('Location')).toBe(app.origin + '/auth/token')
  expect(widgetRedirect(request, 'other', app, issuer).status).toBe(404)
})
