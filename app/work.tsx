import { useState } from 'react'
import { Check, Church, CalendarDays, BookOpen, RotateCcw } from 'lucide-react'

import { Booking, BookingPreview, SignupPreview, VolunteerSignup, VisitPlanner, VisitPreview, EditorPreview, PageEditor } from './feature-demos'

export const projects = [
  {name:'Church Event Calendar', audience:'Churches', category:'Event publishing', interest:'Event calendar', preview:ChurchPreview, demo:Calendar, summary:'Update a church event once and see the details change on the visitor calendar.', explanation:'Edit a sample event as a staff member and see what a visitor would find on the church calendar.'},
  {name:'Appointment Booking', audience:'Small businesses', category:'Online scheduling', interest:'Online booking', preview:BookingPreview, demo:Booking, summary:'Choose a service, see available times and reschedule a sample salon appointment.', explanation:'Try a reservation at a sample salon. Each service has its own duration and price. No appointment will be made.'},
  {name:'Custom Bible Builder', audience:'Small businesses', category:'Product builder concept', interest:'Product builder', preview:BindingPreview, demo:Binding, summary:'Try different leather colors and foil finishes, then preview a name on the cover.', explanation:'Choose a cover, try a foil finish and add a name. This concept uses a sample binding to preview the options.'},
  {name:'Volunteer Sign-Up', audience:'Churches', category:'Team scheduling', interest:'Volunteer sign-up', preview:SignupPreview, demo:VolunteerSignup, summary:'Fill shifts for a community food drive and watch the remaining openings update.', explanation:'Join or leave a sample shift. Full shifts close automatically, and your choices build a personal schedule.'},
  {name:'Homepage Editor', audience:'Small businesses', category:'Content management', interest:'Homepage editor', preview:EditorPreview, demo:PageEditor, summary:'Update hours and specials for a bakery. Compare the draft to the current homepage before publishing.', explanation:'Change the text or accent color, compare the two versions, then publish your draft inside the demo.'},
  {name:'First Visit Planner', audience:'Churches', category:'Guest welcome', interest:'First visit planner', preview:VisitPreview, demo:VisitPlanner, summary:'Give guests a Sunday plan with arrival times, family check-in and step-free directions.', explanation:'Choose what your visit needs and save a personalized plan. All directions are for a fictional church.'},
]

function ChurchPreview() {
  return <div className="website church-site">
    <div className="mock-nav"><Church/> Our Church <span>Visit &nbsp; Ministries &nbsp; Sermons</span><b>Give</b></div>
    <div className="church-photo">
      <div>Welcome<br/><i>home.</i></div><small>Plan a visit</small>
    </div>
    <div className="times"><strong>Join us this Sunday</strong><span>Sunday School<br/>9:30 AM</span><span>Worship<br/>10:45 AM</span></div>
  </div>
}
function BindingPreview() {
  return <div className="website book-site">
    <div className="mock-nav"><BookOpen/>Bookbinding <span>Our process &nbsp; Gallery &nbsp; Contact</span></div>
    <div className="book-photo"><div>Custom Bible<br/>Rebinding</div><small>Build yours</small></div>
    <div className="book-meta">Choose your leather<div><b/><b/><b/><b/></div></div>
  </div>
}
export function Preview({index}:{index:number}) {
  const Widget = projects[index].preview
  return <div aria-hidden="true" className={'preview project-'+index}>
    <div className="browser"><div className="chrome"><b/><b/><b/></div><Widget/></div>
  </div>
}

function Calendar() {
  const [title,changeTitle]=useState('Family supper')
  const [day,changeDay]=useState('Wednesday')
  const [time,changeTime]=useState('18:00')
  const [place,changePlace]=useState('Fellowship Hall')
  const [hour,min] = time.split(':').map(Number)
  const formatted = time ? (hour%12 || 12)+':'+String(min).padStart(2,'0')+(hour>=12?' PM':' AM') : 'Time to come'
  return <div className="event-demo">
    <div className="fields">
      <div className="small">Staff editor</div>
      <label>Event name<input value={title} maxLength={45} onChange={e=>changeTitle(e.target.value)}/></label>
      <div className="pair">
        <label>Day<select value={day} onChange={e=>changeDay(e.target.value)}>{['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(d=><option key={d}>{d}</option>)}</select></label>
        <label>Time<input type="time" value={time} onChange={e=>changeTime(e.target.value)}/></label>
      </div>
      <label>Location<input value={place} maxLength={45} onChange={e=>changePlace(e.target.value)}/></label>
    </div>
    <div className="event">
      <div className="event-photo"><Church size={26}/>This week</div>
      <div className="event-info"><div className="small"><CalendarDays size={15}/> Visitor preview</div><h3>{title.trim()||'Upcoming event'}</h3>
        <strong>{day} at {formatted}</strong><span>{place.trim()||'Location to come'}</span>
      </div>
    </div>
  </div>
}
const covers = [['Evergreen','#213629'],['Cognac','#894123'],['Navy','#243b61'],['Burgundy','#7d2334']]
function Binding() {
  const [color,change]=useState(0)
  const [foil,setFoil]=useState('Gold')
  const [name,setName]=useState('Grace')
  return <div className="binding">
    <div className="book-frame">
      <div className="book-demo" role="img" aria-label={covers[color][0]+' leather with '+foil.toLowerCase()+' lettering '+name}>
        <div className="dye" style={{backgroundColor:covers[color][1]}}/>
        <div className="stamp" style={{color:foil==='Silver'?'#f1f1f1':'#f4d07c',fontSize:Math.min(5, 40/Math.max(1,name.length))+'cqw'}}>{name}</div>
      </div>
      <small>Illustrative model. Actual leather and foil will vary.</small>
    </div>
    <div className="fields">
      <fieldset><legend>Leather · {covers[color][0]}</legend>
        <div className="swatches">{covers.map(([label,tint],i)=><button key={label} aria-label={label} aria-pressed={color===i} title={label} style={{background:tint}} onClick={()=>change(i)}>{i===color&&<Check size={17}/>}</button>)}</div>
      </fieldset>
      <label>Foil finish<select value={foil} onChange={e=>setFoil(e.target.value)}><option>Gold</option><option>Silver</option></select></label>
      <label>Cover lettering<input maxLength={20} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>
    </div>
  </div>
}

export function Demo({index,start}:{index:number,start:()=>void}) {
  const [version,reset]=useState(0)
  const p=projects[index]
  const Widget = p.demo
  return <>
    <div className="eyebrow">{p.category}</div>
    <h2 id="dialog-title" tabIndex={-1}>{p.name}</h2>
    <p className="desc">{p.explanation}</p>
    <Widget key={version}/>
    <div className="demo-bar"><button className="reset" onClick={()=>reset(v=>v+1)}><RotateCcw size={16}/>Reset demo</button><button className="btn bright" onClick={start}>Plan a similar project</button></div>
  </>
}
