import { random } from './storage.mjs'
export const minute=60000, day=1440*minute
export const fields={name:0,blood:0,allergies:0,conditions:0,medicines:1,notes:1,contacts:0}
export const freshCodes=()=>({code:random(4).toUpperCase(),token:random(24)})
export function profile(owner,name,relation,nid){
 return {id:random(8),owner,name,relation,nid,blood:'Unknown',allergies:'',conditions:'',medicines:'',notes:'',policy:{...fields},contacts:[],check:'',updated:Date.now(),...freshCodes()}
}
// Fictional rule fixtures for testing the two conflict paths. No clinical decisions.
export function conflicts(p){
 const result=[]
 const has=(v,tag)=>v.toLowerCase().includes(tag)
 if(has(p.allergies,'penicillin')&&has(p.medicines,'amoxicillin'))result.push('Allergy rule · Penicillin and amoxicillin')
 if(has(p.medicines,'warfarin')&&has(p.medicines,'aspirin'))result.push('Medication pair · Warfarin and aspirin')
 if(has(p.medicines,'demo-a')&&has(p.medicines,'demo-b'))result.push('Test pair · Demo-A and Demo-B')
 return result
}
export function visible(p,level){
 const view={updated:p.updated,level}
 for(const key of Object.keys(fields)){
  if(level<Math.max(fields[key],p.policy[key]))continue
  if(key==='contacts')view.phone=p.contacts[0]?.phone
  else view[key]=p[key]
 }
 view.warnings=[view.allergies&&'Allergy · '+view.allergies,/warfarin/i.test(view.medicines||'')&&'Medication flag · Warfarin',view.conditions].filter(Boolean)
 return view
}
export function audit(d,p,u,channel,level,now){
 d.access_log.unshift({id:random(8),pid:p?.id,channel,level,at:now,role:u?.role||'Bystander',viewer:u?.role==='Responder'?u.name:''})
 if(!p||level===2||channel==='Search')return
 const recent=x=>x.pid===p.id&&now-x.at<10*minute
 if(d.access_log.filter(x=>recent(x)&&x.level<2&&x.channel!=='Search').length>5&&!d.alerts.some(recent))
  d.alerts.unshift({id:random(8),pid:p.id,at:now,reason:'More than five emergency views in ten minutes',responder:u?.role==='Responder'?u.id:null})
}
function dispatch(e,to,channel,at){
 if(e.deliveries.some(x=>x.to===to&&x.channel===channel))return
 e.deliveries.push({to,channel,at,status:to?'Sent':'Failed'})
}
export function startEscalation(d,e,now){
 if(['Closed','Responded'].includes(e.status))return
 const elapsed=now-e.at+e.advance
 const list=e.contacts
 for(let i=0;i<list.length;i++){
  if(elapsed>=i*5*minute)dispatch(e,list[i].phone,'In-app',e.at+i*5*minute)
 }
 if(list.length&&elapsed>=minute)dispatch(e,list[0].phone,'SMS · 1 EGP',e.at+minute)
 e.deliveries.sort((a,b)=>a.at-b.at)
 if(elapsed>=Math.min(10,list.length*5)*minute)e.status='Escalated'
 for(const msg of e.deliveries)if(msg.status==='Sent'&&now+e.advance-msg.at>=1000)
  msg.status=msg.channel==='In-app'&&!d.accounts.some(a=>a.phone===msg.to&&a.role==='Contact')?'Failed':'Delivered'
}
export function createEvent(d,p,trigger,location,now){
 const snapshot=visible(p,0)
 const e={id:random(8),pid:p.id,trigger,location:location||'',at:now,status:'Open',advance:0,summary:snapshot.warnings.join(' • '),name:p.name,contacts:structuredClone(p.contacts),deliveries:[]}
 d.events.unshift(e)
 if(p.relation!=='Self')dispatch(e,p.owner,'Family',now)
 startEscalation(d,e,now)
 return e
}
export function tick(d,now){
 for(const p of d.profiles){
  if(p.check&&p.due&&now>=p.due+60*minute){
   createEvent(d,p,'Missed check-in','',now)
   do p.due+=day;while(p.due+60*minute<=now)
  }
  const date=new Date(p.updated)
  date.setUTCMonth(date.getUTCMonth()+6)
  if(now>=date.getTime()&&!p.reminded){
   d.messages.unshift({id:random(8),pid:p.id,to:p.owner,text:'Review the medical profile for '+p.name+'. Six months have passed.',at:now})
   p.reminded=true
  }
 }
 for(const e of d.events)startEscalation(d,e,now)
}
export function rank(hospitals,specialty){
 return hospitals.map(h=>{
  const match=h.services.includes(specialty)
  const score=(match?50:0)+Math.min(h.beds,10)*3+Math.max(0,20-h.minutes)
  return {...h,match,score}
 }).sort((a,b)=>Number(b.beds>0)-Number(a.beds>0)||b.score-a.score)
}

