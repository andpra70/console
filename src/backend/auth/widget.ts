// Il widget costruisce la richiesta PKCE e usa l'URL corrente come redirect.
// Il servizio OAuth accetta backUrl per il ritorno dalle pagine di interazione.
export function widgetRedirect(request: Request, path: string, app: URL, issuer: string) {
  const query = new URL(request.url).searchParams
  const params = new URLSearchParams()
  if (path === 'auth' && request.method === 'GET') {
    if (query.get('redirect_uri') !== app.href || query.get('client_id') !== 'front-controller-console'
      || query.get('login_method') !== 'google' || query.get('code_challenge_method') !== 'S256'
      || !query.get('code_challenge') || !query.get('state')) {
      return new Response('Richiesta di accesso non valida.', { status: 400 })
    }
    for (const key of ['client_id', 'redirect_uri', 'login_method', 'code_challenge_method', 'code_challenge', 'state']) {
      params.set(key, query.get(key)!)
    }
    params.set('response_type', 'code')
    params.set('scope', 'openid email')
    params.set('backUrl', app.href)
    params.set('prompt', 'login')
  } else if (path === 'session/end' && request.method === 'GET') {
    params.set('client_id', 'front-controller-console')
    const hint = query.get('id_token_hint')
    if (hint) params.set('id_token_hint', hint)
    params.set('post_logout_redirect_uri', app.href)
  } else {
    // Conserva metodo, corpo e Authorization sullo stesso origin del widget.
    if ((path === 'me' && request.method === 'GET')
      || (['token', 'token/revocation'].includes(path) && request.method === 'POST')) {
      return Response.redirect(new URL('/auth/' + path, app).href, 307)
    }
    return new Response(null, { status: 404 })
  }

  const destination = new URL(issuer.replace(/\/+$/, '') + '/' + path)
  destination.search = params.toString()
  return new Response(null, {
    status: 303,
    headers: { Location: destination.href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  })
}
