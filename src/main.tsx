import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { migratePreviousStorage } from './settings/storageMigration'

try {
  migratePreviousStorage(window.localStorage)
} catch (error) {
  console.warn('Could not migrate the previous local library.', error)
}

const LocalAccess = import.meta.env.MODE === 'player' || import.meta.env.MODE === 'access'
  ? lazy(() => import('./components/LocalAccess'))
  : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      {LocalAccess ? <LocalAccess /> : <App />}
    </Suspense>
  </StrictMode>,
)
