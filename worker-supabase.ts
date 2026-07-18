export type ArcUser = { id: string; email?: string; user_metadata?: Record<string, unknown> }

export type SupabaseEnv = {
  SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
}

function baseHeaders(env: SupabaseEnv, token?: string, service = false) {
  const key = service ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_ANON_KEY
  if (!env.SUPABASE_URL || !key) throw new Error('Supabase is not configured.')
  const headers = new Headers({ apikey: key, Authorization: `Bearer ${service ? key : token || key}` })
  return headers
}

export async function supabaseRequest(env: SupabaseEnv, path: string, init: RequestInit = {}, token?: string, service = false) {
  const headers = baseHeaders(env, token, service)
  new Headers(init.headers).forEach((value, key) => headers.set(key, value))
  return fetch(`${env.SUPABASE_URL}${path}`, { ...init, headers })
}

export function bearerToken(request: Request) {
  const header = request.headers.get('Authorization') || ''
  return header.startsWith('Bearer ') ? header.slice(7) : ''
}

export async function requireUser(request: Request, env: SupabaseEnv) {
  const token = bearerToken(request)
  if (!token) return null
  const response = await supabaseRequest(env, '/auth/v1/user', { method: 'GET' }, token)
  if (!response.ok) return null
  return await response.json() as ArcUser
}

export async function restJson<T>(env: SupabaseEnv, path: string, init: RequestInit = {}, token?: string, service = false): Promise<T> {
  const response = await supabaseRequest(env, path, init, token, service)
  if (!response.ok) throw new Error((await response.text()) || `Supabase request failed (${response.status}).`)
  if (response.status === 204) return undefined as T
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
