import { getDb } from '@/db'
import { pricing } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { defaults, rateKeys, ratesError, type Rates } from '@/app/rates'
import { z } from 'zod'

export const pricingKey='web'
export const ratesSchema = z.strictObject(Object.fromEntries(rateKeys.map(k=>[k,z.number()])) as Record<keyof Rates,z.ZodNumber>)
  .refine(r=>!ratesError(r))

export async function currentPricing(){
  const [row]=await getDb().select().from(pricing).where(eq(pricing.key,pricingKey)).limit(1)
  if(!row) return {revision:'initial', rates:defaults, ownerId:undefined}
  return {revision:row.revision, rates:ratesSchema.parse(JSON.parse(row.rates)), ownerId:row.ownerId}
}
