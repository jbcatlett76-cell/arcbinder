import type { PropsWithChildren } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function ProtectedRoute({ children }: PropsWithChildren) {
  const { loading, user, demoMode } = useAuth()
  const location = useLocation()
  if (loading) return <main className="center-screen"><div className="loading-spinner" /></main>
  const publicDemo = new URLSearchParams(location.search).get('demo') === 'true'
  if (!user && !demoMode && !publicDemo) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  return children
}
