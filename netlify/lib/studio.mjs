import { getStore } from '@netlify/blobs'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { defaults, rateKeys, ratesError } from '../../app/rates.ts'

export const ratesSchema = z.strictObject(Object.fromEntries(rateKeys.map(k => [k, z.number()])))
  .refine(rates => !ratesError(rates))
export const sheetSchema = z.strictObject({
  rates: ratesSchema, revision: z.string().min(1).max(50)
})

export function storeFor(context, name) {
  const scope = context.deploy.context === 'production' ? '' : 'preview-' + context.deploy.id + '-'
  return getStore({ name: scope + name, consistency: 'strong' })
}

export async function readSheet(context) {
  const result = await storeFor(context, 'studio-pricing').getWithMetadata('prices.json', { type: 'json' })
  if (result) return { ...sheetSchema.parse(result.data), etag: result.etag }

  // These rates are public. Netlify dashboard edits take effect on the next production deploy.
  const configured = context.deploy.context === 'production'
    ? globalThis.Netlify?.env.get('STUDIO_PRICES') : undefined
  let rates = defaults
  if (configured) {
    try {
      rates = ratesSchema.parse(JSON.parse(configured))
    } catch {
      console.error('Invalid STUDIO_PRICES. Using the published default rates.')
    }
  }
  const revision = createHash('sha256').update(JSON.stringify(rates)).digest('base64url')
  return { revision, rates }
}

export const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Vary': 'Cookie',
  'X-Robots-Tag': 'noindex'
}

export function reply(data, status = 200) {
  return Response.json(data, { status, headers: privateHeaders })
}

// Never accept the previous host's authentication headers on this public origin.
export function ownerKey(context) {
  if (context.deploy.context !== 'production') return null
  const key = Netlify.env.get('STUDIO_ADMIN_KEY')
  return key && key.length >= 24 ? key : null
}

export function equal(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export const sessionCookie = '__Host-studio'
export function signature(key, expires, context) {
  return createHmac('sha256', key).update(context.site.id + ':' + context.deploy.id + ':' + expires).digest('hex')
}

export function isOwner(context) {
  const key = ownerKey(context)
  if (!key) return false
  const session = context.cookies.get(sessionCookie) || ''
  const parts = /^(\d{13})\.([a-f0-9]{64})$/.exec(session)
  return !!parts && Number(parts[1]) > Date.now() && equal(parts[2], signature(key, parts[1], context))
}
