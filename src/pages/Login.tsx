import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BookOpenText, Check, KeyRound, LibraryBig, Sparkles } from 'lucide-react'
import { ArcLogo } from '../components/Brand'
import { Link } from '../components/Link'
import { useAuth } from '../lib/auth'
import { apiFetch } from '../lib/supabase'

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { supabase, demoMode } = useAuth()
  const initial = params.get('mode')
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>(initial === 'signup' ? 'signup' : initial === 'reset' ? 'reset' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const plan = params.get('plan') || ''
  const next = params.get('next') || '/dashboard'
  const configured = useMemo(() => Boolean(supabase), [supabase])

  async function continueAfterAuth() {
    if (plan && plan !== 'free') {
      const response = await apiFetch('/api/stripe/checkout', { method: 'POST', body: JSON.stringify({ plan }) })
      const data = await response.json() as { url?: string; error?: string }
      if (!response.ok) throw new Error(data.error || 'Unable to begin checkout.')
      if (data.url) window.location.assign(data.url)
      return
    }
    navigate(next)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    if (!configured || !supabase) {
      navigate('/dashboard')
      return
    }
    setLoading(true)
    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login?mode=signin` })
        if (error) throw error
        setMessage({ type: 'success', text: 'Check your email for the password reset link.' })
      } else if (mode === 'signup') {
        const callback = new URL('/auth/callback', window.location.origin)
        callback.searchParams.set('next', next)
        if (plan) callback.searchParams.set('plan', plan)
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name }, emailRedirectTo: callback.toString() },
        })
        if (error) throw error
        if (data.session) await continueAfterAuth()
        else setMessage({ type: 'success', text: 'Check your email to verify your ArcBinder account.' })
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        await continueAfterAuth()
      }
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Unable to sign in.' })
    } finally {
      setLoading(false)
    }
  }

  async function signInWithGoogle() {
    if (!configured || !supabase) {
      navigate('/dashboard')
      return
    }
    setLoading(true)
    setMessage(null)
    const callback = new URL('/auth/callback', window.location.origin)
    callback.searchParams.set('next', next)
    if (plan) callback.searchParams.set('plan', plan)
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback.toString(), skipBrowserRedirect: true } })
    if (error) {
      setMessage({ type: 'error', text: error.message })
      setLoading(false)
    } else if (data.url) window.location.assign(data.url)
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <ArcLogo />
        <div className="auth-quote"><h1>Every part of your story, bound together.</h1><p>Move from first idea to finished book without losing your voice—or your notes—between disconnected tools.</p></div>
        <div className="auth-points">
          <div className="auth-point"><span><BookOpenText size={15} /></span> Write and organize complete manuscripts</div>
          <div className="auth-point"><span><LibraryBig size={15} /></span> Build characters, worlds, and timelines</div>
          <div className="auth-point"><span><Sparkles size={15} /></span> Collaborate with the AI models you choose</div>
          <div className="auth-point"><span><Check size={15} /></span> Format the final book with PageBinder</div>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-header"><h2>{mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : 'Welcome back'}</h2><p>{plan ? `Continue with the ${plan[0].toUpperCase() + plan.slice(1)} plan.` : mode === 'reset' ? 'We will send a secure reset link.' : 'Continue your work in ArcBinder.'}</p></div>
          {mode !== 'reset' && <div className="auth-tabs"><button className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setMessage(null) }}>Sign in</button><button className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setMessage(null) }}>Create account</button></div>}
          {mode !== 'reset' && <><button className="google-button" onClick={signInWithGoogle} disabled={loading}><span className="google-g">G</span> Continue with Google</button><div className="auth-divider">or continue with email</div></>}
          <form className="form-stack" onSubmit={submit}>
            {mode === 'signup' && <div className="field"><label htmlFor="name">Your name</label><input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required /></div>}
            <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></div>
            {mode !== 'reset' && <div className="field"><div className="field-row"><label htmlFor="password">Password</label>{mode === 'signin' && <button type="button" className="text-button" onClick={() => setMode('reset')}>Forgot password?</button>}</div><input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required /></div>}
            {message && <div className={`auth-message ${message.type}`}>{message.text}</div>}
            <button className="button button-primary" type="submit" disabled={loading}>{loading ? <span className="loading-spinner" /> : <><KeyRound size={16} />{mode === 'signup' ? 'Create ArcBinder account' : mode === 'reset' ? 'Send reset link' : 'Sign in to ArcBinder'}</>}</button>
          </form>
          {mode === 'reset' && <button className="text-button auth-back" onClick={() => setMode('signin')}>Back to sign in</button>}
          <div className="auth-terms">By continuing, you agree to ArcBinder&apos;s terms and privacy policy.</div>
          {demoMode && <div className="demo-entry"><Link href="/dashboard">Open the fully interactive local demo →</Link></div>}
        </div>
      </section>
    </main>
  )
}
