export interface Session {
  valid(): Promise<boolean>
}

export function consoleAuth() {
  const allowedEmail = process.env.CONSOLE_ALLOWED_EMAIL?.trim().toLowerCase()
  const allowedSub = process.env.CONSOLE_ALLOWED_SUB?.trim()
  const issuer = process.env.CONSOLE_OIDC_INTERNAL || process.env.CONSOLE_OIDC_ISSUER
    || (process.env.CONSOLE_PUBLIC_ORIGIN && new URL('/auth', process.env.CONSOLE_PUBLIC_ORIGIN).href)
  const tickets = new Map<string, Session>()

  function jsonError(error: string, status = 401) {
    return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } })
  }

  async function authorize(authorization: string) {
    if (!/^Bearer [^\s]+$/i.test(authorization)) return jsonError('Accedi alla console.')
    if (!issuer || !allowedEmail) return jsonError('Autenticazione non configurata.', 503)
    try {
      const response = await fetch(issuer.replace(/\/+$/, '') + '/me', {
        headers: { authorization, accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      })
      if (response.status === 401) return jsonError('Sessione scaduta.')
      if (!response.ok) return jsonError('Verifica della sessione non disponibile.', 503)
      const user = await response.json() as { email?: unknown; sub?: unknown; email_verified?: unknown } | null
      const email = typeof user?.email === 'string' ? user.email.trim().toLowerCase() : ''
      const matchesAccount = email === allowedEmail && (!allowedSub || user?.sub === allowedSub)
      // /me può omettere email_verified. In quel caso serve il sub configurato per questo issuer.
      const verified = user?.email_verified === true || (user?.email_verified === undefined && Boolean(allowedSub))
      if (!matchesAccount || !verified) {
        const reason = matchesAccount ? 'unverified' : 'denied'
        return Response.json({ error: 'Account non autorizzato.' }, {
          status: 403, headers: { 'Cache-Control': 'no-store', 'X-Console-Auth': reason },
        })
      }
    } catch {
      return jsonError('Verifica della sessione non disponibile.', 503)
    }
  }

  function terminalTicket(authorization: string) {
    const ticket = crypto.randomUUID()
    tickets.set(ticket, { valid: async () => !await authorize(authorization) })
    setTimeout(() => tickets.delete(ticket), 10_000)
    return Response.json({ ticket }, { headers: { 'Cache-Control': 'no-store' } })
  }

  function consumeTicket(ticket: string) {
    const session = tickets.get(ticket)
    tickets.delete(ticket)
    return session
  }

  return { authorize, terminalTicket, consumeTicket, jsonError }
}
