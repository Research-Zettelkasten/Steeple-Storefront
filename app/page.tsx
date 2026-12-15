'use client'

import { useEffect, useRef, useState } from 'react'
import { Menu, X, LayoutGrid, List, Plus, Mail, PanelsTopLeft, SlidersHorizontal, AppWindow, MapPin } from 'lucide-react'
import { projects, Preview, Demo } from './work'
import Inquiry from './inquiry'
import Pricing from './pricing'
import type { Estimate } from './rates'

function Brand() {
  return <a className="brand" href="#top" aria-label="Steeple and Storefront home">
    <img src="/favicon.svg" width="60" height="49" alt=""/>
    <span>Steeple <i>&amp;</i> Storefront</span>
  </a>
}
function Sun() {
  return <svg className="sun" aria-hidden="true" viewBox="0 0 32 32" fill="none">
    {Array.from({length:12},(_,i)=><path key={i} d="M16 0v16" stroke="currentColor" strokeWidth="3.2" transform={'rotate('+i*30+' 16 16)'}/>)}
  </svg>
}

const services = [
  {name:'Web design & development',Icon:PanelsTopLeft, copy:'Help a family plan their first Sunday or a customer request a quote from their phone. Each page has a job, from explaining your services to getting directions.'},
  {name:'Staff portals & web apps',Icon:AppWindow, copy:'Let staff and volunteers publish events, share sermons and update opening hours. Set permissions so each person can update what they’re responsible for.'},
  {name:'Product configurators',Icon:SlidersHorizontal, copy:'Let customers try a finish, choose materials or preview personalized lettering. Capture their choices in a request your team can quote.'},
]
const faqs = [
  ['Can you work with my current website?', 'Yes. We’ll look at what you already have, what’s hard to change and where visitors get stuck. That might point to a few focused updates, a new feature or a rebuild.'],
  ['Will I be able to make updates myself?', 'Yes. We can build simple editing screens for the things you change most, like service times, photos, staff profiles and events. We’ll walk through an update together before launch.'],
  ['What does a project cost?', 'Choose a package in the Pricing section to see the estimated build cost and any monthly care. Your selections go into your quote request. We’ll confirm the scope and price with you before work begins.'],
  ['Is there a monthly fee?', 'Features like staff sign-in and saved form submissions require ongoing upkeep. We’ll quote that monthly fee before you commit. The optional care plan covers site checks and small edits and is billed separately.'],
  ['What do I need to get started?', 'A description of your organization and one thing you wish your website did better. A link to your current site, photos and examples you like are helpful if you have them.'],
]

type Panel = number | 'inquiry' | null
export default function Home() {
  const [audience,setAudience] = useState('All demos')
  const [list,setList] = useState(false)
  const [menu,setMenu] = useState(false)
  const [panel,setPanel] = useState<Panel>(null)
  const [estimate,setEstimate] = useState<Estimate>()
  const [refresh,reloadRates] = useState(0)
  const [goal,setGoal] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement|null>(null)
  function open(which: Panel){
    setMenu(false)
    if (panel === null) previousFocus.current = document.activeElement as HTMLElement
    setPanel(which)
  }
  function begin(interest='', pricing?:Estimate) {
    setEstimate(pricing)
    setGoal(interest)
    open('inquiry')
  }
  useEffect(()=>{
    const el=dialog.current
    if(panel===null || !el) return
    if(!el.open) el.showModal()
    el.scrollTop=0
    el.querySelector<HTMLElement>('#dialog-title')?.focus({preventScroll:true})
    document.body.classList.add('modal-open')
    return ()=>document.body.classList.remove('modal-open')
  },[panel])
  useEffect(()=>{
    function esc(e:KeyboardEvent){
      if(e.key==='Escape' && menu){setMenu(false); menuBtn.current?.focus()}
    }
    document.addEventListener('keydown',esc)
    return ()=>document.removeEventListener('keydown',esc)
  },[menu])
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header id="top" onClick={e=>{if((e.target as HTMLElement).closest('a'))setMenu(false)}}>
      <div className="wrap bar">
        <Brand/>
        <nav aria-label="Main" id="links" className={menu?'expanded':''}>
          <a href="#work">Demos</a><a href="#services">Services</a><a href="#pricing">Pricing</a><a href="#about">About</a><a href="#faq">FAQ</a>
          <button className="btn menu-contact" onClick={()=>begin()}><Mail size={17}/>Start a project</button>
        </nav>
        <button onClick={()=>begin()} className="btn nav-cta"><Mail size={18} strokeWidth={1.8}/>Start a project</button>
        <button ref={menuBtn} className="toggle" aria-label={menu?'Close menu':'Open menu'} aria-expanded={menu} aria-controls="links" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
      </div>
    </header>
    <main id="main" onClick={()=>setMenu(false)}>
      <section className="hero" aria-labelledby="headline">
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow"><Sun/>Web design &amp; development</div>
            <h1 id="headline">Websites with<br/><i>local roots.</i></h1>
            <p>Custom websites and web apps for churches and small businesses, built right here in South Georgia.</p>
            <div className="actions">
              <a className="btn bright" href="#work">Try the demos</a>
              <a className="text-link" href="#services">Our services</a>
            </div>
          </div>
        </div>
        <div className="scene"><img fetchPriority="high" src="/assets/main-street.webp" width="1536" height="1024" alt="An ink illustration of a white steeple and striped storefront awnings under a South Georgia live oak."/></div>
      </section>
      <section className="wrap work section" id="work">
        <div className="work-title">
          <h2>Feature demos<span>.</span></h2>
          <div className="demo-filters" role="group" aria-label="Filter feature demos">
            {['All demos','Churches','Small businesses'].map(name=><button key={name} aria-pressed={audience===name} onClick={()=>setAudience(name)}>{name}</button>)}
          </div>
          <div className="switch" role="group" aria-label="Portfolio layout">
            <button title="Grid view" aria-label="Grid view" aria-pressed={!list} onClick={()=>setList(false)}><LayoutGrid size={19}/></button>
            <button title="List view" aria-label="List view" aria-pressed={list} onClick={()=>setList(true)}><List size={21}/></button>
          </div>
        </div>
        <div className={'projects '+(list?'list':'grid')}>
          {projects.map((p,i)=>audience!=='All demos'&&p.audience!==audience?null:<article key={p.name}>
            <Preview index={i}/>
            <div className="caption">
              <div className="small">{p.category}</div>
              <h3><button onClick={()=>open(i)} aria-haspopup="dialog">{p.name}</button></h3>
              <p>{p.summary}</p>
              <span className="try"><Plus size={16} strokeWidth={2.25}/>Try the demo</span>
            </div>
          </article>)}
        </div>
        <p className="disclosure">Try as many features as you like. These examples use sample content, and changes stay in the demo.</p>
      </section>
      <section id="services" className="service-section section">
        <div className="wrap split">
          <div>
            <div className="eyebrow"><Sun/>Services</div>
            <h2>What we build<span>.</span></h2>
          </div>
          <div className="services">
            {services.map(({name,copy,Icon})=><div key={name} className="service">
              <Icon aria-hidden="true" strokeWidth={1.55} size={30}/>
              <div><h3>{name}</h3><p>{copy}</p></div>
            </div>)}
          </div>
        </div>
      </section>
      <Pricing sun={<Sun/>} refresh={refresh} begin={quote=>begin('',quote)}/>
      <section className="wrap about section split" id="about">
        <div className="aside-art" aria-hidden="true">
          <img src="/assets/studio.webp" alt="" loading="lazy"/>
          <span><MapPin size={17}/> South Georgia</span>
        </div>
        <div>
          <div className="eyebrow"><Sun/>About the studio</div>
          <h2>Built close to home<span>.</span></h2>
          <p>Steeple &amp; Storefront is a one-person web studio in South Georgia. You work directly with the person building your site.</p>
          <p>What does your team have to do over and over? Maybe it’s posting the same event in three places or emailing photos of every available finish. I start there and build a tool that makes that job easier.</p>
          <button className="text-link" onClick={()=>begin()}>Tell me about your project</button>
        </div>
      </section>
      <section id="faq" className="wrap section split faq">
        <div><div className="eyebrow"><Sun/>FAQ</div><h2>Common questions<span>.</span></h2></div>
        <div>{faqs.map(([q,a])=><details key={q}><summary>{q}<Plus size={22} aria-hidden="true"/></summary><p>{a}</p></details>)}</div>
      </section>
      <section id="contact" className="contact section">
        <div className="wrap"><h2>What can we build <i>for you?</i></h2><button className="btn" onClick={()=>begin()}><Mail size={19}/>Start a project</button></div>
      </section>
    </main>
    <footer className="wrap"><Brand/><span>© 2026 Steeple &amp; Storefront</span><a className="text-link" href="#top">Back to top</a></footer>
    <dialog ref={dialog} aria-labelledby="dialog-title" onClose={()=>{setPanel(null);previousFocus.current?.focus({preventScroll:true})}}
      onClick={e=>{if(e.target===e.currentTarget&&panel!=='inquiry')dialog.current?.close()}}>
      <div className="dialog-body">
        <button className="close" aria-label="Close" onClick={()=>dialog.current?.close()}><X size={21}/></button>
        {typeof panel==='number' && <Demo index={panel} start={()=>begin(projects[panel].interest)}/>}
        {panel==='inquiry' && <Inquiry initial={goal} estimate={estimate} reloadRates={()=>reloadRates(i=>i+1)} close={()=>dialog.current?.close()}/>}
      </div>
    </dialog>
  </>
}
