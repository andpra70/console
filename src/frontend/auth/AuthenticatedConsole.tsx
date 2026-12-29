import { useEffect, useState } from 'react'
import { apiUrl } from '../services/api'
import { authenticatedFetch, profileWidget } from './profileWidget'
import App from '../app/App'
import ConsoleLogin from './ConsoleLogin'

export default function AuthenticatedConsole() {
  const [state, setState] = useState<'loading' | 'anonymous' | 'authenticated' | 'denied' | 'unverified' | 'unavailable'>('loading')

  useEffect(() => {
    let active = true
    async function check() {
      try {
        const widget = await profileWidget()
        await widget.ready()
        if (!widget.isAuthenticated()) {
          if (active) setState('anonymous')
          return
        }
        const response = await authenticatedFetch(apiUrl('session'), { cache: 'no-store' })
        if (active && response.status !== 401 && response.status !== 403) {
          setState(response.ok ? 'authenticated' : 'unavailable')
        }
      } catch {
        if (active) setState('unavailable')
      }
    }
    function expired() { setState('anonymous') }
    function denied(event: Event) {
      setState((event as CustomEvent).detail === 'unverified' ? 'unverified' : 'denied')
    }
    window.addEventListener('front-console:forbidden', denied)
    window.addEventListener('oauth:session-expired', expired)
    void check()
    const timer = window.setInterval(check, 30_000)
    window.addEventListener('focus', check)
    window.addEventListener('front-console:unauthorized', expired)
    return () => {
      active = false
      window.removeEventListener('front-console:forbidden', denied)
      window.removeEventListener('oauth:session-expired', expired)
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
      window.removeEventListener('front-console:unauthorized', expired)
    }
  }, [])

  async function logout() {
    try {
      const widget = await profileWidget()
      await widget.logout()
      setState('anonymous')
    } catch { setState('unavailable') }
  }

  return state === 'authenticated'
    ? <App onLogout={logout} />
    : <ConsoleLogin state={state} onLogout={logout} />
}
