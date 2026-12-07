import { useState, type FormEvent } from 'react'
import App from '../App'
import AccountPanel from './AccountPanel'
import type { Page } from './Navigation'

export default function LocalAccess() {
  const [page, setPage] = useState<Page>()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const playerHash = import.meta.env.VITE_PLAYER_CODE_HASH
  const dmHash = import.meta.env.MODE === 'access' ? import.meta.env.VITE_DM_CODE_HASH : undefined

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.trim()))
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
      if (hash === playerHash || hash === dmHash) {
        setPage(hash === playerHash ? 'player' : 'dm')
        setCode('')
        setError('')
      } else {
        setError('That access code did not match. Check the code your GM sent you.')
      }
    } catch {
      setError('Open Euclidia at its localhost address to use an access code.')
    }
  }

  if (page) return <App accessPage={page} onSignOut={() => setPage(undefined)} />
  return <AccountPanel>
    <p>Enter the access code your GM gave you.</p>
    {playerHash || dmHash ? <form onSubmit={unlock}>
      <label htmlFor="local-access-code">Access code</label>
      <input id="local-access-code" type="password" required value={code} onChange={event => setCode(event.target.value)} />
      <button type="submit">Enter Euclidia</button>
    </form> : <p role="alert">No access code has been configured for this copy.</p>}
    {error && <p role="alert">{error}</p>}
  </AccountPanel>
}
