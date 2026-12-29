import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { consoleAuth } from '../src/backend/auth/auth'

const email = 'owner@example.test'
const originalIssuer = process.env.CONSOLE_OIDC_INTERNAL
const originalEmail = process.env.CONSOLE_ALLOWED_EMAIL
const originalSub = process.env.CONSOLE_ALLOWED_SUB
const bearer = 'Bearer test-token'

afterEach(() => {
  mock.restore()
  if (originalSub === undefined) delete process.env.CONSOLE_ALLOWED_SUB
  else process.env.CONSOLE_ALLOWED_SUB = originalSub
  if (originalEmail === undefined) delete process.env.CONSOLE_ALLOWED_EMAIL
  else process.env.CONSOLE_ALLOWED_EMAIL = originalEmail
  if (originalIssuer === undefined) delete process.env.CONSOLE_OIDC_INTERNAL
  else process.env.CONSOLE_OIDC_INTERNAL = originalIssuer
})

function testAuth(sub = '') {
  process.env.CONSOLE_ALLOWED_SUB = sub
  process.env.CONSOLE_OIDC_INTERNAL = 'https://issuer.example/auth/'
  process.env.CONSOLE_ALLOWED_EMAIL = email
  return consoleAuth()
}

test('senza un account configurato la console blocca gli accessi', async () => {
  const request = spyOn(globalThis, 'fetch')
  for (const value of ['', '   ']) {
    process.env.CONSOLE_ALLOWED_EMAIL = value
    expect((await consoleAuth().authorize(bearer))?.status).toBe(503)
  }
  expect(request).not.toHaveBeenCalled()
})

test('la console autorizza soltanto la mail Google verificata', async () => {
  const auth = testAuth()
  const request = spyOn(globalThis, 'fetch')
  expect((await auth.authorize(''))?.status).toBe(401)
  expect(request).not.toHaveBeenCalled()

  for (const claims of [
    { email: 'other@gmail.com', email_verified: true },
    { email, email_verified: false },
    { email, email_verified: 'true' },
    { email },
    { email_verified: true },
  ]) {
    request.mockResolvedValueOnce(Response.json(claims))
    const denial = await auth.authorize(bearer)
    expect(denial?.status).toBe(403)
    expect(denial?.headers.get('X-Console-Auth')).toBe(claims.email === email ? 'unverified' : 'denied')
  }
  request.mockResolvedValueOnce(Response.json({ email: email.toUpperCase(), email_verified: true }))
  expect(await auth.authorize(bearer)).toBeUndefined()
  expect(request).toHaveBeenLastCalledWith('https://issuer.example/auth/me', expect.objectContaining({
    headers: expect.objectContaining({ authorization: bearer }),
  }))
})

test('il sub configurato identifica l’account quando /me omette email_verified', async () => {
  const sub = 'usr_owner'
  const auth = testAuth(sub)
  const request = spyOn(globalThis, 'fetch')
  for (const claims of [{ email, sub }, { email, sub, email_verified: true }]) {
    request.mockResolvedValueOnce(Response.json(claims))
    expect(await auth.authorize(bearer)).toBeUndefined()
  }
  for (const claims of [
    { email }, { sub }, { email, sub: 'usr_other' },
    { email, sub: 'usr_other', email_verified: true },
    { email: 'other@example.test', sub },
    { email, sub, email_verified: false },
    { email, sub, email_verified: null },
    { email, sub, email_verified: 'true' },
  ]) {
    request.mockResolvedValueOnce(Response.json(claims))
    expect((await auth.authorize(bearer))?.status).toBe(403)
  }
})

test('token scaduto e servizio OAuth irraggiungibile impediscono l’accesso', async () => {
  const auth = testAuth()
  const request = spyOn(globalThis, 'fetch')
  request.mockResolvedValueOnce(new Response(null, { status: 401 }))
  expect((await auth.authorize(bearer))?.status).toBe(401)
  request.mockRejectedValueOnce(new Error('offline'))
  expect((await auth.authorize(bearer))?.status).toBe(503)
})

test('il ticket del terminale è monouso e la revoca invalida il terminale', async () => {
  const auth = testAuth()
  const request = spyOn(globalThis, 'fetch')
  request.mockResolvedValueOnce(Response.json({ email, email_verified: true }))
  expect(await auth.authorize(bearer)).toBeUndefined()
  const { ticket } = await auth.terminalTicket(bearer).json() as { ticket: string }
  const session = auth.consumeTicket(ticket)
  expect(session).toBeDefined()
  expect(auth.consumeTicket(ticket)).toBeUndefined()
  request.mockResolvedValueOnce(new Response(null, { status: 401 }))
  expect(await session?.valid()).toBe(false)
})
