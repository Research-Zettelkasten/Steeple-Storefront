'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Check, Minus, Plus, Settings2, RotateCcw, X, PencilLine, PanelsTopLeft, Blocks } from 'lucide-react'
import { includedPages, upkeepNotice, upkeepTerms, defaults, dollars, calculate, initialOptions, maxPages, plans, rateKeys, rateLabels, ratesError, type Estimate, type Options, type RateSheet, type Rates } from './rates'

type Sheet = RateSheet & {admin:boolean}
const features = {
  essentials: {Icon:PanelsTopLeft, details:`Up to ${includedPages.essentials} pages, a contact form and basic search setup. You provide the text and photos.`},
  editable: {Icon:PencilLine, details:`Up to ${includedPages.editable} pages with the essentials, a staff editor, an events calendar and a walkthrough.`},
  custom: {Icon:Blocks, details:`Up to ${includedPages.custom} pages with dropdown menus, all staff editing features and one custom tool. Subpages count toward the total.`},
}

export async function readRates():Promise<Sheet>{
  const response=await fetch('/api/prices',{cache:'no-store'})
  if(!response.ok) throw new Error('Unable to load pricing.')
  return await response.json() as Sheet
}

export function RateEditor({sheet,close,save,reload}:{sheet: Sheet,close:()=>void,save:(data:Sheet)=>void,reload:()=>void}) {
  const [draft,setDraft]=useState<Rates>(sheet.rates)
  const [sending,setSending]=useState(false)
  const [error,report]=useState('')
  const [stale,setStale]=useState(false)
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(sending || stale) return
    const invalid=ratesError(draft)
    if(invalid) {report(invalid);return}
    setSending(true)
    report('')
    try{
      const response=await fetch('/api/prices',{method:'PUT',headers:{'x-studio-prices':'1','content-type':'application/json'},body:JSON.stringify({revision:sheet.revision,rates:draft})})
      const data=await response.json() as Sheet & {message?:string}
      if(!response.ok) {
        setStale(response.status===409)
        report(data.message||'Please try again.')
        return
      }
      save(data)
    }catch{
      report('Couldn’t confirm your changes. Reload pricing to check the saved rates.')
      setStale(true)
    }finally{setSending(false)}
  }
  return <form className="rate-editor" onSubmit={submit}>
    <div className="rate-title"><h3>Studio rates</h3><button type="button" disabled={sending} aria-label="Close price editor" onClick={close}><X size={22}/></button></div>
    <p>Enter whole dollars. Saving updates all new estimates. Previous inquiries keep their original prices.</p>
    <div className="rate-fields">{rateKeys.map(k=><label key={k}>{rateLabels[k]}{k==='care'?' / month':''}
      <span><span aria-hidden="true">$</span><input disabled={sending} type="number" required inputMode="numeric" min={1} max={999999} step={1} value={draft[k]||''}
        onChange={e=>{setDraft({...draft,[k]:Number(e.target.value)});if(!stale) report('')}}/></span>
    </label>)}</div>
    {error && <div role="alert">{error}</div>}
    <div className="rate-actions">
      <button className="reset" type="button" disabled={sending} onClick={()=>setDraft(defaults)}><RotateCcw size={15}/>Load suggested prices</button>
      <button className="text-link" type="button" disabled={sending} onClick={close}>Cancel</button>
      {stale?<button className="btn" type="button" onClick={reload}>Reload prices</button>:
        <button className="btn" type="submit" disabled={sending}>{sending?'Saving…':'Save prices'}</button>}
    </div>
  </form>
}

export default function Pricing({begin,sun,refresh}:{begin:(estimate:Estimate)=>void,sun:React.ReactNode,refresh:number}) {
  const [sheet,updateSheet]=useState<Sheet|null>(null)
  const [options,pick]=useState<Options>(initialOptions)
  const [editing,edit]=useState(false)
  const [problem,report]=useState(false)
  const [message,notify]=useState('')
  const load=useCallback(async()=>{
    report(false)
    try{updateSheet(await readRates())}catch{report(true)}
  },[])
  useEffect(()=>{void load()},[load,refresh])
  useEffect(()=>{
    if(editing) return
    const check=()=>{if(document.visibilityState==='visible') void load()}
    document.addEventListener('visibilitychange',check)
    return ()=>document.removeEventListener('visibilitychange',check)
  },[editing,load])
  const rates=sheet?.rates
  const estimate=sheet&&{options,rates:sheet.rates,revision:sheet.revision}
  const totals=estimate&&calculate(estimate)
  return <section id="pricing" className="wrap section pricing" aria-labelledby="pricing-heading">
    <div className="rate-title">
      <div className="eyebrow">{sun}Pricing</div>
      {sheet?.admin&&!editing&&<button className="manage-prices" onClick={()=>{notify('');edit(true)}}><Settings2 size={17}/>Edit prices</button>}
    </div>
    <h2 id="pricing-heading">Estimate your project<span>.</span></h2>
    <p className="price-lead">Choose a starting point and add the features you need. All sites include a mobile layout and launch support.</p>
    {message&&<p className="price-note" role="status">{message}</p>}
    {problem?<div role="alert" className="load-pricing">Pricing couldn’t load. <button className="text-link" onClick={load}>Try again</button></div>:
      !sheet||!estimate||!rates||!totals?<p className="load-pricing" role="status">Loading prices…</p>:<>
        {editing&&sheet.admin&&<RateEditor key={sheet.revision} sheet={sheet} close={()=>edit(false)}
          save={data=>{updateSheet(data);edit(false);notify('Prices saved. The calculator now uses your new rates.')}}
          reload={()=>{edit(false);void load()}}/>}
        <fieldset className="plan-picker">
          <legend className="sr">Website package</legend>
          {plans.map(plan=>{
            const {Icon,details}=features[plan]
            const selected=options.plan===plan
            return <label key={plan} className={'package'+(selected?' chosen':'')}>
              <input type="radio" name="website-package" value={plan} aria-label={rateLabels[plan]} aria-describedby={plan+'-details'} checked={selected} onChange={()=>pick({...options,plan})}/>
              <span className="plan-top"><Icon size={23} strokeWidth={1.65}/><span className="radio-indicator">{selected&&<Check size={15} strokeWidth={2.7}/>}</span></span>
              <span className="plan-name">{rateLabels[plan]}</span>
              <span className="plan-cost">From <strong>{dollars(rates[plan])}</strong></span>
              <span className="plan-detail" id={plan+'-details'}>{details}</span>
            </label>
          })}
        </fieldset>
        <div className="price-body">
          <div className="options">
            <div className="rate-title"><h3>Optional extras</h3>
              <button className="reset" onClick={()=>pick(initialOptions)}><RotateCcw size={15}/>Reset estimate</button>
            </div>
            <div className="option">
              <div><strong>Extra pages</strong><small>{dollars(rates.page)} per additional content page</small></div>
              <div className="stepper" role="group" aria-label="Extra pages">
                <button aria-label="Remove a page" disabled={!options.pages} onClick={()=>pick({...options,pages:options.pages-1})}><Minus size={17}/></button>
                <output aria-label="Number of extra pages">{options.pages}</output>
                <button aria-label="Add a page" disabled={options.pages===maxPages} onClick={()=>pick({...options,pages:options.pages+1})}><Plus size={17}/></button>
              </div>
            </div>
            {(['booking','care'] as const).map(k=><label className="option" key={k}>
              <span><strong>{rateLabels[k]}</strong><small>{k==='care'?'Monthly site check and up to 30 minutes of edits':'Connect your existing appointment scheduler'}</small></span>
              <span className="option-cost">{dollars(rates[k])}{k==='care'?'/mo':''}
                <input type="checkbox" aria-label={rateLabels[k]} checked={options[k]} onChange={e=>pick({...options,[k]:e.target.checked})}/>
              </span>
            </label>)}
          </div>
          <aside className="receipt">
            <div aria-live="polite" aria-atomic="true">
              <div className="small">Your estimate</div>
              <div className="one-time"><strong>{dollars(totals.build)}</strong><span>starting build cost</span></div>
              <div className="itemized">
                <div>{totals.pageSummary}</div>
                {totals.items.map(item=><div key={item.name}><span>{item.name}</span><b>{dollars(item.price)}</b></div>)}
                <div><span>Optional site care</span><b>{options.care?dollars(totals.monthly)+'/mo':'Not selected'}</b></div>
              </div>
            </div>
            <p className="upkeep-notice"><strong>{upkeepNotice}</strong> {upkeepTerms}</p>
            <button className="btn bright" onClick={()=>begin(estimate)}>Request a quote</button>
          </aside>
        </div>
        <p className="conditions">Estimates are in USD. We’ll confirm the scope and final price before work begins. Domain registration, hosting and third-party fees are separate.</p>
      </>}
  </section>
}
