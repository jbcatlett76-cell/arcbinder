import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { configureSupabase, type PublicConfig } from './client-supabase'

const fallback: PublicConfig = { supabaseUrl: '', supabaseAnonKey: '', demoMode: true, stripeEnabled: false, plans: {} }

type AuthValue = {
  config: PublicConfig
  supabase: SupabaseClient | null
  user: User | null
  loading: boolean
  demoMode: boolean
  reloadUser: () => Promise<void>
}

const AuthContext = createContext<AuthValue>({ config: fallback, supabase: null, user: null, loading: true, demoMode: true, reloadUser: async () => {} })

export function AuthProvider({ children }: PropsWithChildren) {
  const [config, setConfig] = useState<PublicConfig>(fallback)
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const reloadUser = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.auth.getUser()
    setUser(data.user ?? null)
  }, [supabase])

  useEffect(() => {
    let unsubscribe: (() => void) | undefined
    ;(async () => {
      try {
        const response = await fetch('/api/config')
        const next = response.ok ? await response.json() as PublicConfig : fallback
        setConfig(next)
        const instance = configureSupabase(next)
        setSupabase(instance)
        if (instance) {
          const { data } = await instance.auth.getUser()
          setUser(data.user ?? null)
          const listener = instance.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null))
          unsubscribe = () => listener.data.subscription.unsubscribe()
        }
      } catch {
        setConfig(fallback)
      } finally {
        setLoading(false)
      }
    })()
    return () => unsubscribe?.()
  }, [])

  const value = useMemo(() => ({ config, supabase, user, loading, demoMode: config.demoMode, reloadUser }), [config, supabase, user, loading, reloadUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() { return useContext(AuthContext) }
