export const defaults = {
  essentials: 795,
  editable: 1395,
  custom: 2495,
  page: 100,
  booking: 175,
  care: 49,
}

export type Rates = typeof defaults
export type PriceKey = keyof Rates
export const rateKeys = Object.keys(defaults) as PriceKey[]
export const plans = ['essentials','editable','custom'] as const
export type Plan = typeof plans[number]
export const includedPages:Record<Plan,number> = { essentials:5, editable:8, custom:10 }

export const rateLabels:Record<PriceKey,string> = {
  essentials:'Essential website',
  editable:'Staff-editable website',
  custom:'Website + custom tool',
  page:'Extra page',
  booking:'Booking integration',
  care:'Monthly care',
}

export type Options = { plan: Plan, pages: number, booking: boolean, care: boolean }
export type RateSheet = { revision: string, rates: Rates }
export type Estimate = RateSheet & { options: Options }
export const initialOptions:Options = {plan:'essentials',pages:0,booking:false,care:false}
export const maxPages = 10
const formatter = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
export const dollars = (n:number)=>formatter.format(n)
export function calculate({options, rates}: Pick<Estimate,'options'|'rates'>) {
  const items = [{name:rateLabels[options.plan], price:rates[options.plan]}]
  if(options.pages) items.push({name:options.pages+' extra '+(options.pages===1?'page':'pages'), price:options.pages*rates.page})
  if(options.booking) items.push({name:rateLabels.booking,price:rates.booking})
  const build = items.reduce((total,item)=>total+item.price,0)
  const monthly = options.care ? rates.care : 0
  const totalPages = includedPages[options.plan] + options.pages
  const pageSummary = 'Up to '+totalPages+' pages total'+(options.plan==='custom'?' with dropdown navigation':'')
  return {items,build,monthly,pageSummary}
}
export const upkeepNotice = 'Some features, such as staff logins and forms that save submissions, require a monthly upkeep fee.'
export const upkeepTerms = 'We’ll list that fee separately in your quote, even if you skip optional site care.'

export function summarize(estimate: Estimate) {
  const {items,build,monthly,pageSummary} = calculate(estimate)
  return ['Preliminary estimate', pageSummary, ...items.map(item=>item.name+' — '+dollars(item.price)),
    'One-time build from '+dollars(build),
    monthly ? 'Optional site care at '+dollars(monthly)+'/month' : 'Optional site care not selected',
    upkeepNotice, upkeepTerms,
    'Hosting, domain and third-party charges are separate. Final pricing depends on scope.'].join('\n')
}
export function ratesError(rates:Rates) {
  if(rateKeys.some(k=>!Number.isSafeInteger(rates[k])||rates[k]<1||rates[k]>999999))
    return 'Enter a whole dollar amount from $1 to $999,999 for each rate.'
  return ''
}
export function mayEdit(user:{userId:string,email:string}|null, ownerEmail:string|undefined, ownerId?:string) {
  return !!user?.userId && !!ownerEmail?.trim() &&
    user.email.trim().toLowerCase() === ownerEmail.trim().toLowerCase() &&
    (ownerId===undefined || user.userId === ownerId)
}
