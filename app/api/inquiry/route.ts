import { getDb } from '@/db'
import { inquiries } from '@/db/schema'
import { interests } from '@/app/interests'
import { z } from 'zod'
import { summarize, maxPages, plans } from '@/app/rates'
import { currentPricing } from '../prices/store'
import { and, eq, sql } from 'drizzle-orm'

const brief = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(90),
  organization: z.string().trim().max(120),
  email: z.string().trim().email().max(240).toLowerCase(),
  interests: z.array(z.enum(interests)).max(interests.length),
  notes: z.string().trim().min(1).max(1800),
  fax: z.literal(''),
  estimate: z.strictObject({
    revision:z.string().min(1).max(50),
    options:z.strictObject({plan:z.enum(plans),pages:z.number().int().min(0).max(maxPages),booking:z.boolean(),care:z.boolean()})
  }).optional(),
}).strict()

function fail(message: string, status: number) {
  return Response.json({message}, {status})
}
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || request.headers.get('x-project-brief') !== '1'
      || !request.headers.get('content-type')?.startsWith('application/json')) {
    return fail('Please submit your project through the website.', 403)
  }
  if (Number(request.headers.get('content-length')) > 16000) return fail('Please shorten your note.', 413)
  const body = await request.text()
  if (body.length > 16000) return fail('Please shorten your note.', 413)
  let payload: unknown
  try { payload = JSON.parse(body) } catch { return fail("Invalid submission.", 400) }
  const parsed = brief.safeParse(payload)
  if (!parsed.success) return fail('Please check your name, email address and project description.', 400)
  const {fax, interests: chosen, estimate, ...entry} = parsed.data
  try {
    const db = getDb()
    const recent = await db.select({id:inquiries.id}).from(inquiries).where(and(
      eq(inquiries.email, entry.email),sql`${inquiries.receivedAt} > datetime('now','-1 hour')`
    )).limit(6)
    if (recent.some(row => row.id === entry.id)) return Response.json({ok:true})
    if (recent.length >= 5) return fail('Please wait an hour before sending another project request.', 429)
    if(estimate) {
      const {rates,revision}=await currentPricing()
      if(revision!==estimate.revision) return fail('Our prices changed. Please review the new estimate before sending.',409)
      entry.notes += '\n\n'+summarize({...estimate,rates})
    }
    await db.insert(inquiries).values({...entry, interests: Array.from(new Set(chosen)).join(', ')}).onConflictDoNothing()
    return Response.json({ok:true}, {status:201})
  } catch {
    return fail('We couldn’t save your request. Please try again or download a copy.', 503)
  }
}
