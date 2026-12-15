import { useState } from 'react'
import { CalendarDays, Check, Clock3, Download, HeartHandshake, Store, Users, MapPin, CalendarCheck, Scissors, Wheat, Church } from 'lucide-react'

export function BookingPreview() {
  return <div className="website sample-salon">
    <div className="mock-nav"><Scissors/>The salon<span>Our team &nbsp; Services &nbsp; Book</span></div>
    <div className="mini-split"><img src="/assets/salon.webp" alt="" loading="lazy"/>
      <div><strong>Book a visit</strong><small>Wash &amp; style · 45 min</small>
        <div className="mini-slots"><b>Tue</b><b>Wed</b><b>Thu</b><b>9 am</b><b>11 am</b><b>2 pm</b></div>
        <em>Reserve time</em>
      </div></div>
  </div>
}
export function SignupPreview(){
  return <div className="website sample-serve">
    <div className="mock-nav"><HeartHandshake/>Serve together<span>Opportunities &nbsp; My shifts</span></div>
    <div className="mini-serve"><div>Community<br/>food drive</div></div>
    <div className="mock-shift">Pack food boxes <span>2 spots left</span><b>Sign up</b></div>
  </div>
}
export function EditorPreview(){
  return <div className="website sample-editor">
    <div className="mock-nav"><Store/>Site editor<span>Draft saved</span><b>Publish</b></div>
    <div className="mini-bake"><div><small>Homepage</small><span>Fresh from the oven</span><span>Open 8 AM – 3 PM</span><small>Accent color</small><div className="palette"><b/><b/><b/></div></div>
      <div><img src="/assets/bakery.webp" alt="" loading="lazy"/><strong>Fresh from<br/>the oven</strong></div></div>
  </div>
}
export function VisitPreview(){
  return <div className="website sample-visit">
    <div className="mock-nav"><Church/>Sundays<span>Welcome &nbsp; Families &nbsp; Directions</span></div>
    <div className="mini-split"><div><strong>Your first<br/>Sunday.</strong><small>We’ll help you find your way.</small><em>Plan my visit</em></div>
      <img src="/assets/entrance.webp" loading="lazy" alt=""/></div>
  </div>
}

const services = [{name:'Haircut',minutes:30,price:35},{name:'Wash & style',minutes:45,price:55},{name:'Cut & color',minutes:90,price:120}]
const slots = [[540,600,690,810,900],[570,660,750,840,930],[540,630,780,870,990]]
const weekdays=['Tuesday','Wednesday','Thursday']
function clock(n:number) {
  return (Math.floor(n/60)%12||12)+':'+String(n%60).padStart(2,'0')+(n<720?' AM':' PM')
}
export function Booking() {
  const [service,select]=useState(0)
  const [day,pick]=useState(0)
  const [time,choose]=useState<number|null>(null)
  const [reserved,book]=useState(false)
  const [previous,setPrevious]=useState<{day:number,time:number,service:number}|null>(null)
  const [note,message]=useState('')
  const selected=services[service]
  function clear(){choose(null);message('')}
  if(reserved&&time!==null) return <div className="demo-result" role="status">
    <CalendarCheck size={32}/>
    <h3>Sample appointment booked</h3>
    <strong>{selected.name} · ${selected.price}</strong>
    <p>{weekdays[day]}, {clock(time)} – {clock(time+selected.minutes)}</p>
    <p>This is a demo. No appointment or payment was made.</p>
    <div className="mini-actions">
      <button className="btn" onClick={()=>{setPrevious({day,time,service});book(false);clear()}}>Reschedule</button>
      <button className="text-link" onClick={()=>{book(false);setPrevious(null);clear();message('Sample appointment canceled.')}}>Cancel appointment</button>
    </div>
  </div>
  return <div className="booking-demo">
    <div className="demo-image salon-photo"><Scissors size={24}/><h3>{selected.name}</h3><span>{selected.minutes} minutes · ${selected.price}</span></div>
    <div className="fields">
      <label>Service<select value={service} onChange={e=>{select(Number(e.target.value));clear()}}>
        {services.map((s,i)=><option key={s.name} value={i}>{s.name} · ${s.price}</option>)}
      </select></label>
      <label>Day<select value={day} onChange={e=>{pick(Number(e.target.value));clear()}}>
        {weekdays.map((d,i)=><option key={d} value={i}>{d}</option>)}
      </select></label>
      <fieldset><legend>Available times</legend>
        <div className="slot-grid">{slots[day].filter(n=>n+selected.minutes<=1020).map(n=><button key={n} aria-pressed={time===n} onClick={()=>choose(n)}>{clock(n)}</button>)}</div>
      </fieldset>
      <button className="btn" disabled={time===null} onClick={()=>{book(true);setPrevious(null)}}>{previous?'Confirm new time':'Book sample visit'}</button>
      {previous&&<button className="text-link" onClick={()=>{pick(previous.day);select(previous.service);choose(previous.time);book(true);setPrevious(null)}}>Keep original appointment</button>}
      {note&&<small role="status">{note}</small>}
    </div>
  </div>
}

const shifts=[
  {name:'Set up tables',time:'8 – 9 AM',capacity:4,filled:3},
  {name:'Pack food boxes',time:'9 – 11 AM',capacity:8,filled:6},
  {name:'Welcome families',time:'11 AM – noon',capacity:3,filled:3}
]
export function VolunteerSignup(){
  const [team,setTeam]=useState<boolean[]>(shifts.map(()=>false))
  const [notice,setNotice]=useState('')
  const joined=team.filter(Boolean).length
  return <div className="signup-demo">
    <div className="demo-image serve-photo"><HeartHandshake size={26}/><h3>Community food drive</h3><span>Saturday · Fellowship Hall</span></div>
    {shifts.map(({name,time,filled,capacity},i)=>{
      const count=filled+Number(team[i])
      const left=capacity-count
      return <div className="shift" key={name}>
        <div><strong>{name}</strong><small>{time}</small></div>
        <div className="shift-count"><small>{left===0?'Full':left+' spot'+(left===1?'':'s')+' left'}</small><progress value={count} max={capacity} aria-label={name+' filled spots'}/></div>
        <button disabled={!left&&!team[i]} aria-label={(team[i]?'Leave ':left?'Join ':'Full ')+name} onClick={()=>{
          setNotice((team[i]?'Removed from your schedule. ':'Added to your schedule. ')+name+' · '+time)
          setTeam(team.map((x,k)=>i===k?!x:x))
        }}>{team[i]?'Leave':left?'Join':'Full'}</button>
      </div>
    })}
    <div className="shift-summary" role="status"><Users size={18}/><div><strong>My shifts ({joined})</strong>
      {team.map((x,i)=>x&&<small key={i}>{shifts[i].name} · {shifts[i].time}</small>)}
      <span className="sr">{notice}</span>
      {!joined&&<small>{notice||'Choose a shift to build a sample schedule.'}</small>}
    </div></div>
  </div>
}

const themes=[['Cinnamon','#984124'],['Olive','#435335'],['Blueberry','#31466c']]
const original={title:'Fresh from the oven',hours:'Tuesday – Saturday, 8 AM – 3 PM',special:'Peach turnovers today',accent:0}
export function PageEditor(){
  const [live,publish]=useState(original)
  const [draft,edit]=useState(original)
  const [showLive,view]=useState(false)
  const [updated,setUpdated]=useState(false)
  const data=showLive?live:draft
  const dirty=Object.keys(draft).some(key=>draft[key as keyof typeof draft]!==live[key as keyof typeof live])
  function patch(change:Partial<typeof original>){edit({...draft,...change});view(false);setUpdated(false)}
  return <div className="editor-demo">
    <div className="fields">
      <label>Headline<input value={draft.title} maxLength={42} onChange={e=>patch({title:e.target.value})}/></label>
      <label>Opening hours<input value={draft.hours} maxLength={60} onChange={e=>patch({hours:e.target.value})}/></label>
      <label>Announcement<input value={draft.special} maxLength={55} onChange={e=>patch({special:e.target.value})}/></label>
      <fieldset><legend>Accent · {themes[draft.accent][0]}</legend>
        <div className="swatches">{themes.map(([name,color],i)=><button key={name} title={name} aria-label={name} aria-pressed={draft.accent===i} style={{background:color}} onClick={()=>patch({accent:i})}>{draft.accent===i&&<Check size={16}/>}</button>)}</div>
      </fieldset>
      <button className="btn" disabled={!dirty||!draft.title.trim()||!draft.hours.trim()} onClick={()=>{publish(draft);view(true);setUpdated(true)}}>Publish to demo</button>
    </div>
    <div>
      <div className="view-toggle" role="group" aria-label="Homepage preview">
        <button aria-pressed={!showLive} onClick={()=>view(false)}>Draft</button>
        <button aria-pressed={showLive} onClick={()=>view(true)}>Published</button>
      </div>
      <div className="bakery-page" style={{color:themes[data.accent][1]}}>
        {data.special.trim()&&<div style={{background:themes[data.accent][1]}}>{data.special}</div>}
        <img src="/assets/bakery.webp" alt="Bakery counter with fresh bread"/>
        <h3>{data.title.trim()||'Add a headline'}</h3><p>{data.hours.trim()||'Add opening hours'}</p>
      </div>
      <small role="status">{updated?'Published in this demo only.':(!draft.title.trim()||!draft.hours.trim())?'Enter a headline and hours to publish.':dirty?'You have unpublished changes.':'Edit a field to try a new draft.'}</small>
    </div>
  </div>
}

export function VisitPlanner(){
  const [early,setEarly]=useState(false)
  const [kids,setKids]=useState(false)
  const [access,setAccess]=useState(false)
  const start=early?540:660
  const arrival=start-15-(kids?10:0)-(access?5:0)
  const steps=[
    {Icon:MapPin,time:clock(arrival),copy:access?'Use the accessible spaces by the east entrance and follow the ramp.':'Park in the main lot and enter through the green doors.'},
    ...(kids?[{Icon:Users,time:clock(start-20),copy:'Stop by family check-in in the lobby. A volunteer will show you the children’s rooms.'}]:[]),
    {Icon:Church,time:clock(start-5),copy:access?'Meet a greeter for accessible seating on the main floor.':'Find a seat in the sanctuary, just past the welcome desk.'},
    {Icon:Clock3,time:clock(start),copy:'Sunday worship begins.'}
  ]
  function save(){
    const txt=['Sample Sunday visit','Illustrative schedule for a fictional location.','',...steps.map(s=>s.time+' — '+s.copy)].join('\n')
    const link=document.createElement('a')
    link.download='Sample-Sunday-Visit.txt'
    link.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),2500)
  }
  return <div className="visit-demo">
    <div className="fields">
      <div className="demo-image visit-photo"><CalendarDays size={24}/><h3>Your Sunday</h3></div>
      <label>Service time<select value={early?'early':'late'} onChange={e=>setEarly(e.target.value==='early')}><option value="early">9 AM worship</option><option value="late">11 AM worship</option></select></label>
      <label className="visit-option"><input type="checkbox" checked={kids} onChange={e=>setKids(e.target.checked)}/>Children’s check-in</label>
      <label className="visit-option"><input type="checkbox" checked={access} onChange={e=>setAccess(e.target.checked)}/>Step-free access</label>
    </div>
    <div><div className="small">Sample visit plan</div>
      <ol aria-live="polite">{steps.map(({Icon,time,copy})=><li key={time}><Icon size={17}/><div><strong>{time}</strong><p>{copy}</p></div></li>)}</ol>
      <button className="reset" onClick={save}><Download size={16}/>Save sample plan</button>
    </div>
  </div>
}
