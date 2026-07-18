import { hmacHex, timingSafeEqual } from './worker-crypto.js'

export async function stripeForm(secret: string, endpoint: string, values: Record<string, string | undefined>) {
  const body = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== '') body.set(key, value)
  const response = await fetch(`https://api.stripe.com/v1/${endpoint}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const data = await response.json() as Record<string, unknown>
  if (!response.ok) {
    const error = data.error as { message?: string } | undefined
    throw new Error(error?.message || 'Stripe request failed.')
  }
  return data
}

export async function verifyStripeWebhook(rawBody: string, signatureHeader: string, secret: string) {
  const entries = signatureHeader.split(',').map((part) => part.split('='))
  const timestamp = entries.find(([key]) => key === 't')?.[1]
  const signatures = entries.filter(([key]) => key === 'v1').map(([, value]) => value)
  if (!timestamp || signatures.length === 0) return false
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false
  const expected = await hmacHex(secret, `${timestamp}.${rawBody}`)
  return signatures.some((signature) => timingSafeEqual(signature, expected))
}
