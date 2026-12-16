import { createHash } from 'node:crypto'
import { z } from 'zod'
import { interests } from '../../app/interests.ts'
import { maxPages, plans, summarize } from '../../app/rates.ts'
import { readSheet, reply, storeFor } from '../lib/studio.mjs'

export const config = {
  path: '/api/inquiry',
  method: 'POST',
  rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] }
}

const brief = z.strictObject({
  id: z.string().uuid().toLowerCase(),
  name: z.string().trim().min(1).max(90),
  organization: z.string().trim().max(120),
  email: z.string().trim().email().max(240).toLowerCase(),
  interests: z.array(z.enum(interests)).max(interests.length),
  notes: z.string().trim().min(1).max(1800),
  fax: z.literal(''),
  estimate: z.strictObject({
    revision: z.string().min(1).max(50),
    options: z.strictObject({
      plan: z.enum(plans), pages: z.number().int().min(0).max(maxPages),
      booking: z.boolean(), care: z.boolean()
    })
  }).optional()
})

const hash = value => createHash('sha256').update(value).digest('hex')

// Five independent, one-hour reservations per address. A retry can reuse its
// reservation if saving the brief failed. Concurrent requests cannot replace
// a reservation made after the read.
async function reserve(context, email, id) {
  const limits = storeFor(context, 'request-limits')
  const prefix = hash(email) + '/'
  const now = Date.now()
  for (let slot = 0; slot < 5; slot++) {
    const key = prefix + slot
    const current = await limits.getWithMetadata(key, { type: 'json' })
    if (current && current.data.expiresAt > now) {
      if (current.data.id === id) return true
      continue
    }
    const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true }
    const result = await limits.setJSON(key, { id, expiresAt: now + 3600000 }, condition)
    if (result.modified || (await limits.get(key, { type: 'json' }))?.id === id) return true
  }
  return false
}

export default async function inquiry(request, context) {
  if (request.method !== 'POST') return reply({ message: 'Method not allowed.' }, 405)
  if (request.headers.get('sec-fetch-site') === 'cross-site' ||
      request.headers.get('x-project-brief') !== '1' ||
      request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return reply({ message: 'Please submit your project through the website.' }, 403)
  }
  const tooLong = () => reply({ message: 'Please shorten your note.' }, 413)
  if (Number(request.headers.get('content-length')) > 16000) return tooLong()
  let payload
  try {
    const body = await request.text()
    if (Buffer.byteLength(body) > 16000) return tooLong()
    payload = JSON.parse(body)
  } catch {
    return reply({ message: 'Invalid submission.' }, 400)
  }
  const parsed = brief.safeParse(payload)
  if (!parsed.success) return reply({ message: 'Please check your name, email address and project description.' }, 400)
  const { fax, interests: chosen, estimate, ...entry } = parsed.data
  try {
    const requests = storeFor(context, 'project-requests')
    const key = hash(entry.email + ':' + entry.id) + '.json'
    if (await requests.getMetadata(key)) return reply({ ok: true })
    if (estimate) {
      const { revision, rates } = await readSheet(context)
      if (revision !== estimate.revision) {
        return reply({ message: 'Our prices changed. Please review the new estimate before sending.' }, 409)
      }
      entry.notes += '\n\n' + summarize({ ...estimate, rates })
    }
    if (!await reserve(context, entry.email, entry.id)) {
      return reply({ message: 'Please wait an hour before sending another project request.' }, 429)
    }
    const { modified } = await requests.setJSON(key, {
      ...entry,
      interests: [...new Set(chosen)].join(', '),
      receivedAt: new Date().toISOString()
    }, { onlyIfNew: true })
    return reply({ ok: true }, modified ? 201 : 200)
  } catch {
    return reply({ message: 'We couldn’t save your request. Please try again or download a copy.' }, 503)
  }
}
