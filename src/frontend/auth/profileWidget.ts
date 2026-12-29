type ProfileWidgetApi = {
  ready(): Promise<unknown>
  login(method: 'google'): Promise<void> | void
  logout(): Promise<void> | void
  authenticatedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
  isAuthenticated(): boolean
}

declare global {
  interface Window {
    ProfileWidget?: ProfileWidgetApi
    __PROFILE_WIDGET_CONFIG__?: {
      issuer: string
      clientId: string
      scope: string
      redirectUri: string
      postLogoutRedirectUri: string
    }
  }
}

let loaded: Promise<ProfileWidgetApi> | undefined

export function profileWidget(): Promise<ProfileWidgetApi> {
  if (loaded) return loaded
  const app = new URL(import.meta.env.BASE_URL, window.location.href)
  window.__PROFILE_WIDGET_CONFIG__ = {
    issuer: new URL('api/oidc', app).href,
    clientId: 'front-controller-console',
    scope: 'openid email',
    redirectUri: app.href,
    postLogoutRedirectUri: app.href,
  }
  loaded = new Promise<ProfileWidgetApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = '/auth/profile-widget.js'
    script.onload = () => {
      if (window.ProfileWidget) resolve(window.ProfileWidget)
      else reject(new Error('Profile Widget API non disponibile.'))
    }
    script.onerror = () => {
      script.remove()
      reject(new Error('Impossibile caricare il servizio di autenticazione.'))
    }
    document.head.append(script)
  }).catch((error) => {
    loaded = undefined
    throw error
  })
  return loaded
}

export async function loginWithGoogle() {
  const widget = await profileWidget()
  await widget.ready()
  // Il widget usa l'URL corrente come redirect PKCE.
  window.history.replaceState(null, '', window.__PROFILE_WIDGET_CONFIG__!.redirectUri)
  await widget.login('google')
}

export async function authenticatedFetch(input: RequestInfo | URL, init?: RequestInit) {
  const widget = await profileWidget()
  await widget.ready()
  const response = await widget.authenticatedFetch(input, init)
  if (response.status === 401) window.dispatchEvent(new Event('front-console:unauthorized'))
  const reason = response.headers.get('X-Console-Auth')
  if (response.status === 403 && (reason === 'denied' || reason === 'unverified')) {
    window.dispatchEvent(new CustomEvent('front-console:forbidden', { detail: reason }))
  }
  return response
}
