import { env } from 'cloudflare:workers'
import { getChatGPTUser } from '@/app/chatgpt-auth'
import { mayEdit } from '@/app/rates'
import { getDb } from '@/db'
import { pricing } from '@/db/schema'
import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { currentPricing, pricingKey, ratesSchema } from './store'

export const dynamic='force-dynamic'
const update = z.strictObject({revision:z.string().min(1).max(50), rates:ratesSchema})
function reply(data:object,status=200){
  return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}})
}
async function read() {
  const user=await getChatGPTUser()
  const {ownerId,...sheet}=await currentPricing()
  const admin=mayEdit(user,env.PRICING_OWNER_EMAIL,ownerId)
  return {sheet,admin,user}
}
export async function GET(){
  try{
    const {sheet,admin}=await read()
    return reply({...sheet,admin})
  }catch{
    return reply({message:'Pricing is unavailable. Please try again.'},503)
  }
}
export async function PUT(request:Request) {
  if(request.headers.get('x-studio-prices')!=='1'||request.headers.get('sec-fetch-site')==='cross-site'||
    !request.headers.get('content-type')?.startsWith('application/json')) return reply({message:'Invalid request.'},403)
  try {
    const {sheet,admin,user}=await read()
    if(!admin||!user) return reply({message:'Sign in with the studio owner account to edit pricing.'},403)
    const raw=await request.text()
    if(raw.length>2000) return reply({message:'Invalid rate sheet.'},400)
    let payload:unknown
    try {payload=JSON.parse(raw)} catch{return reply({message:'Invalid rate sheet.'},400)}
    const result=update.safeParse(payload)
    if(!result.success) return reply({message:'Enter positive, whole dollar amounts for all six rates.'},400)
    const conflict=()=>reply({message:'Prices changed in another tab. Reload current prices before editing.'},409)
    if(result.data.revision!==sheet.revision) return conflict()
    const db=getDb()
    const revision=crypto.randomUUID()
    const newRow={revision,rates:JSON.stringify(result.data.rates),ownerId:user.userId}
    // Compare the revision at write time, including the very first save.
    const writes=sheet.revision==='initial'
      ? await db.insert(pricing).values({key:pricingKey,...newRow}).onConflictDoNothing().returning({key:pricing.key})
      : await db.update(pricing).set({...newRow,updatedAt:sql`CURRENT_TIMESTAMP`})
        .where(and(eq(pricing.key,pricingKey),eq(pricing.revision,sheet.revision),eq(pricing.ownerId,user.userId))).returning({key:pricing.key})
    if(!writes.length) return conflict()
    return reply({revision,rates:result.data.rates,admin:true})
  } catch {
    return reply({message:'Couldn’t save prices. Please try again.'},503)
  }
}
