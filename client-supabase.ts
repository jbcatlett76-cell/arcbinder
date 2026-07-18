import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type PublicConfig = {
  supabaseUrl: string
  supabaseAnonKey: string
  demoMode: boolean
  stripeEnabled: boolean
  plans: Record<string, { price: string; label: string }>
}

let client: SupabaseClient | null = null
let publicConfig: PublicConfig | null = null

export function configureSupabase(config: PublicConfig) {
  publicConfig = config
  if (config.supabaseUrl && config.supabaseAnonKey) {
    client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  }
  return client
}

export function getSupabase() { return client }
export function getPublicConfig() { return publicConfig }

export async function apiFetch(input: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (client) {
    const { data } = await client.auth.getSession()
    if (data.session?.access_token) headers.set('Authorization', `Bearer ${data.session.access_token}`)
  }
  return fetch(input, { ...init, headers })
}
