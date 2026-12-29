import type { ConsoleLoginProps } from './types'
import { useState } from 'react'
import { loginWithGoogle } from './profileWidget'

export default function ConsoleLogin({ state, onLogout }: ConsoleLoginProps) {
  const [error, setError] = useState('')
  async function login() {
    setError('')
    try {
      await loginWithGoogle()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Impossibile avviare il login.')
    }
  }
  return (
    <main className="console-login">
      <section>
        <h1>Front Controller</h1>
        {state === 'loading' ? <p role="status">Verifica della sessione…</p> : <>
          {state === 'denied' && <p role="alert">Questo account Google non è autorizzato ad accedere alla console.</p>}
          {state === 'unverified' && <p role="alert">Accedi di nuovo con Google per verificare l’email.</p>}
          {state === 'unavailable' && <p role="alert">La verifica della sessione non è riuscita.</p>}
          {error && <p role="alert">{error}</p>}
          <button className="tool-button" type="button" onClick={() => void login()}>
            {state === 'denied' ? 'Usa un altro account Google' : 'Accedi con Google'}
          </button>
          {(state === 'denied' || state === 'unverified') &&
            <button className="tool-button" type="button" onClick={onLogout}>Esci</button>}
        </>}
      </section>
    </main>
  )
}
