import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function AuthCallback() {
  const { supabase, reloadUser } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [message, setMessage] = useState('Completing your ArcBinder sign-in…')
  const code = params.get('code')
  const plan = params.get('plan')
  const next = params.get('next') || '/dashboard'

  useEffect(() => {
    if (!supabase) return
    ;(async () => {
      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error) throw error
        }
        await reloadUser()
        if (plan && plan !== 'free') {
          const response = await apiFetch('/api/stripe/checkout', { method: 'POST', body: JSON.stringify({ plan }) })
          const data = await response.json() as { url?: string; error?: string }
          if (!response.ok || !data.url) throw new Error(data.error || 'Unable to open checkout.')
          window.location.assign(data.url)
          return
        }
        navigate(next, { replace: true })
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Unable to complete sign-in.')
      }
    })()
  }, [supabase, code, plan, next, navigate, reloadUser])

  return <main className="center-screen"><div className="auth-callback-card"><div className="loading-spinner" /><p>{message}</p></div></main>
}
