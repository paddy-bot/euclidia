import { useState, type FormEvent } from 'react'
import App from '../App'
import AccountPanel from './AccountPanel'
import { clearRuneRegistry, closeRuneSession, loadRuneRegistry, unlockRuneSession } from '../engine/runeRegistryClient'
import type { Page } from './Navigation'

export default function LocalAccess() {
  const [page, setPage] = useState<Page>()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const playerHash = import.meta.env.VITE_PLAYER_CODE_HASH
  const sharedAccess = import.meta.env.MODE === 'access'

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      let next: Page
      if (sharedAccess) {
        next = (await unlockRuneSession(code)).page
      } else {
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim()))
        const hex = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
        if (hex !== playerHash) throw new Error('That access code did not match.')
        next = 'player'
      }
      await loadRuneRegistry(next, !sharedAccess)
      setPage(next)
      setCode('')
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open Euclidia.')
    }
  }

  async function signOut() {
    if (sharedAccess) {
      try { await closeRuneSession() }
      catch (cause) { console.warn('Could not close the shared access session.', cause) }
    }
    clearRuneRegistry()
    setPage(undefined)
  }

  if (page) return <App accessPage={page} onSignOut={signOut} />
  return <AccountPanel>
    <p>Enter the access code your GM gave you.</p>
    {playerHash || sharedAccess ? <form onSubmit={unlock}>
      <label htmlFor="local-access-code">Access code</label>
      <input id="local-access-code" type="password" required value={code} onChange={event => setCode(event.target.value)} />
      <button type="submit">Enter Euclidia</button>
    </form> : <p role="alert">No access code has been configured for this copy.</p>}
    {error && <p role="alert">{error}</p>}
  </AccountPanel>
}
