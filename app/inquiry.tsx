import { useState, useRef, type FormEvent } from 'react'
import { Check, Download } from 'lucide-react'
import { interests } from './interests'
import { readRates } from './pricing'
import { summarize, calculate, dollars, rateLabels, upkeepNotice, upkeepTerms, type Estimate } from './rates'

function readForm(form:HTMLFormElement) {
  const data=new FormData(form)
  return {
    name: String(data.get('name') || '').trim(),
    email: String(data.get('email') || '').trim(),
    organization: String(data.get('organization') || '').trim(),
    notes: String(data.get('notes') || '').trim(),
    interests: data.getAll('interest').map(String),
    fax: String(data.get('fax') || ''),
  }
}
export default function Inquiry({initial,close,estimate,reloadRates}:{initial:string,close:()=>void,estimate?:Estimate,reloadRates:()=>void}) {
  const [quote,setQuote]=useState(estimate)
  const totals=quote&&calculate(quote)
  const [sending,send]=useState(false)
  const [done,finish]=useState(false)
  const [error,report]=useState('')
  const [choices,choose]=useState<string[]>(initial?[initial]:[])
  const ref = useRef<HTMLFormElement>(null)
  const id = useRef('')
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if (sending) return
    const fields=readForm(e.currentTarget)
    if(!fields.name||!fields.notes) {report('Please include your name and a little about the project.');return}
    send(true)
    report('')
    try {
      if(!id.current) id.current=crypto.randomUUID()
      const response=await fetch('/api/inquiry',{method:'POST',headers:{'content-type':'application/json','x-project-brief':'1'},body:JSON.stringify({id:id.current,...fields,estimate:quote?{options:quote.options,revision:quote.revision}:undefined})})
      const result=await response.json() as {ok?:boolean,message?:string}
      if(response.status===409&&quote) {
        const fresh=await readRates()
        setQuote({...quote,revision:fresh.revision,rates:fresh.rates})
        reloadRates()
        report('Rates changed. Review your updated estimate above, then send again to confirm.')
      } else if(response.ok && result.ok) finish(true)
      else report(result.message || 'Please try again or download your brief.')
    } catch {
      report('We couldn’t confirm your submission. Please retry or save a copy of your brief.')
    } finally {send(false)}
  }
  function download(){
    if (!ref.current) return
    const data=readForm(ref.current)
    const text=['Steeple & Storefront','Project brief','',data.name,data.organization,data.email,'',data.interests.join(' / '),'',data.notes,'',quote?summarize(quote):''].join('\n')
    const link = document.createElement('a')
    link.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
    link.download='Steeple-Storefront-Project-Brief.txt'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),2500)
  }
  return <>
    <div className="eyebrow">Steeple &amp; Storefront</div>
    <h2 tabIndex={-1} id="dialog-title">{done?'Request received.':'Start a project.'}</h2>
    {done?<div className="thanks" role="status"><Check size={40}/><p>Thank you for sharing your plans. The studio has received your brief. We’ll use the email you provided to follow up.</p><button className="btn" onClick={close}>Done</button></div>:
      <form ref={ref} className="fields inquiry" onSubmit={submit}>
        <p>Tell us what you’re working on and how to reach you.</p>
        {quote&&totals&&<div className="attached-quote">
          <strong>{rateLabels[quote.options.plan]}</strong>
          <span>{totals.pageSummary}</span>
          <span>{totals.items.slice(1).map(i=>i.name).join(' · ')}</span>
          <span>Build from {dollars(totals.build)} · {totals.monthly ? dollars(totals.monthly)+'/mo optional care' : 'Optional care not selected'}</span>
          <small>{upkeepNotice} {upkeepTerms}</small>
          <small>Domain, hosting and third-party fees are separate.</small>
        </div>}
        <div className="pair">
          <label>Your name<input type="text" name="name" autoComplete="name" required maxLength={90}/></label>
          <label>Email address<input type="email" name="email" autoComplete="email" required maxLength={240}/></label>
        </div>
        <label>Church or business name (optional)<input name="organization" autoComplete="organization" maxLength={120}/></label>
        <label aria-hidden="true" className="bot">Fax<input autoComplete="off" name="fax" tabIndex={-1}/></label>
        <fieldset>
          <legend>What do you need? (optional)</legend>
          <div className="choice-group">
            {interests.map(tag=><label key={tag}><input type="checkbox" name="interest" value={tag} checked={choices.includes(tag)} onChange={e=>choose(e.target.checked?[...choices,tag]:choices.filter(i=>i!==tag))}/><span>{tag}</span></label>)}
          </div>
        </fieldset>
        <label>About the project<textarea name="notes" required rows={3} maxLength={1800} placeholder="What would you like your site to do?"/></label>
        <small>The studio saves your contact details and project brief privately to respond to your request. Please leave out passwords and sensitive information.</small>
        {error&&<div role="alert">{error}</div>}
        <div className="demo-bar"><button className="reset" type="button" onClick={download}><Download size={16}/>Save a copy</button><button className="btn bright" disabled={sending} type="submit">{sending?'Sending…':'Send request'}</button></div>
      </form>}
  </>
}
