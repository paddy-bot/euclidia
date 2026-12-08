import { migrateInkUnits } from "./settings/inkMigration";
import { migrateMaterialConsumption } from "./engine/inscriptionMaterials";
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { loadRuneRegistry } from './engine/runeRegistryClient'
import { migratePreviousStorage } from './settings/storageMigration'

try {
  migratePreviousStorage(window.localStorage)
} catch (error) {
  console.warn('Could not migrate the previous local library.', error)
}

const LocalAccess = import.meta.env.MODE === 'player' || import.meta.env.MODE === 'access'
  ? lazy(() => import('./components/LocalAccess'))
  : null

const root = createRoot(document.getElementById('root')!)
async function start() {
  try {
    migrateInkUnits(window.localStorage)
    migrateMaterialConsumption(window.localStorage)
    if (!LocalAccess) {
      await loadRuneRegistry('dm')
      if (localStorage.getItem('euclidia.interfaceView.v1') === 'player') await loadRuneRegistry('player')
    }
  } catch (error) {
    root.render(<main className="registry-startup-error">
      <h1>Euclidia could not start</h1>
      <p role="alert">{error instanceof Error ? error.message : "Could not open the workshop."}</p>
      <button type="button" onClick={event => {
        event.currentTarget.disabled = true
        void start()
      }}>Retry startup</button>
    </main>)
    return
  }
  root.render(
    <StrictMode>
      <Suspense fallback={null}>
        {LocalAccess ? <LocalAccess /> : <App />}
      </Suspense>
    </StrictMode>,
  )
}

void start()
