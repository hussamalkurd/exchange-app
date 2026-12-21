import { Suspense, lazy } from 'react'
import App from './App'

// The admin page is only downloaded when someone opens /admin.
const Admin = lazy(() => import('./Admin'))

export default function Root() {
  const isAdmin = window.location.pathname.replace(/\/+$/, '') === '/admin'
  return isAdmin ? <Suspense fallback={null}><Admin /></Suspense> : <App />
}
