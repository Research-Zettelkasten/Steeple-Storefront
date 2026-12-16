import { isOwner, reply, readSheet, storeFor, sheetSchema } from '../lib/studio.mjs'

export const config = { path: '/api/prices' }

export default async function prices(req, context) {
  try {
    const admin = isOwner(context)
    if (req.method === 'GET') {
      const { revision, rates } = await readSheet(context)
      return reply({ revision, rates, admin })
    }
    if (req.method !== 'PUT') return reply({ message: 'Method not allowed.' }, 405)
    if (!admin || req.headers.get('x-studio-prices') !== '1' ||
        req.headers.get('sec-fetch-site') === 'cross-site' ||
        !req.headers.get('content-type')?.startsWith('application/json')) {
      return reply({ message: 'Sign in to the studio to edit pricing.' }, 403)
    }
    const raw = await req.text()
    if (raw.length > 2000) return reply({ message: 'Invalid rate sheet.' }, 400)
    let body
    try { body = JSON.parse(raw) } catch { return reply({ message: 'Invalid rate sheet.' }, 400) }
    const parsed = sheetSchema.safeParse(body)
    if (!parsed.success) return reply({ message: 'Enter a positive whole dollar amount for each rate.' }, 400)

    const existing = await readSheet(context)
    const conflict = () => reply({ message: 'Prices changed in another tab. Reload before editing.' }, 409)
    if (parsed.data.revision !== existing.revision) return conflict()
    const sheet = { revision: crypto.randomUUID(), rates: parsed.data.rates }
    const condition = existing.etag ? { onlyIfMatch: existing.etag } : { onlyIfNew: true }
    const saved = await storeFor(context, 'studio-pricing').setJSON('prices.json', sheet, condition)
    return saved.modified ? reply({ ...sheet, admin }) : conflict()
  } catch {
    return reply({ message: 'Pricing is unavailable. Please try again.' }, 503)
  }
}
