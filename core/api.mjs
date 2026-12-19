import {repository,random,digest,password} from './storage.mjs'
import {profile,fields,freshCodes,conflicts,visible,audit,createEvent,tick,rank,minute,day} from './events.mjs'
import {seed} from './seed.mjs'
const check=(ok,msg='This action is unavailable to this account.')=>{if(!ok)throw new Error(msg,{cause:400})}
const str=(s,max=120)=>String(s??'').trim().slice(0,max)
const required=(s,max)=>{const x=str(s,max);check(x,'Complete all required fields.');return x}
const safeUser=u=>u&&({id:u.id,name:u.name,role:u.role,status:u.status,phone:u.phone,email:u.email,hospital:u.hospital})
const nextDue=(value,now)=>{
 const date=new Date(now)
 const [h,m]=value.split(':').map(Number)
 date.setUTCHours(h-2,m,0,0)
 if(date.getTime()+60*minute<=now)date.setUTCDate(date.getUTCDate()+1)
 return date.getTime()
}
const contactFor=(u,e)=>u.role==='Contact'&&e.deliveries.some(x=>x.to===u.phone)
function response(d,u){
 if(!u)return {user:null}
 const result={user:safeUser(u),messages:d.messages.filter(m=>m.to===u.id),profiles:[],events:[]}
 const owner=p=>p.owner===u.id
 if(['Owner','Family'].includes(u.role)){
  result.profiles=d.profiles.filter(owner)
  const mine=x=>result.profiles.some(p=>p.id===x.pid)
  result.events=d.events.filter(mine)
  result.logs=d.access_log.filter(mine)
 }
 if(u.role==='Contact'){
  result.events=d.events.filter(e=>contactFor(u,e)).map(e=>({...e,contacts:undefined,deliveries:e.deliveries.filter(m=>m.to===u.phone),mine:u.id===e.responder}))
  result.people=d.profiles.filter(p=>p.contacts.some(c=>c.phone===u.phone)).map(p=>({name:p.name,id:p.id}))
 }
 if(u.role==='Hospital'){
  result.hospital=d.hospitals.find(h=>h.id===u.hospital)
  result.transfers=d.transfers.filter(t=>t.hospital===u.hospital)
 }
 if(u.role==='Admin'){
  result.applications=d.accounts.filter(a=>a.role==='Responder').map(a=>({...safeUser(a),job:a.job,license:a.license,nid:a.nid}))
  result.alerts=d.alerts
  const times=d.events.filter(e=>e.responded).map(e=>e.responded-e.at)
  result.stats={events:d.events.length,avg:times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length/1000):null,alerts:d.alerts.length}
 }
 return result
}
async function action(d,b,now,token){
 const op=b.op,session=d.sessions.find(s=>s.id===token&&s.expires>now)
 d.sessions=d.sessions.filter(s=>s.expires>now)
 let u=d.accounts.find(a=>a.id===session?.uid)
 const extra={}
 const login=async a=>{
  u=a;extra.token=random(24)
  d.sessions=d.sessions.filter(s=>s.id!==token)
  d.sessions.unshift({id:await digest(extra.token),uid:u.id,expires:now+30*minute})
  d.sessions=d.sessions.slice(0,30)
 }
 if(session&&op!=='poll'&&op!=='lookup'&&session.expires<now+29*minute)session.expires=now+30*minute
 const role=(...roles)=>check(u&&roles.includes(u.role))
 const verified=()=>{role('Responder');check(u.status==='Approved','Verification is required.')}
 const byId=id=>d.profiles.find(p=>p.id===id)
 const p=byId(b.pid)
 const mine=()=>check(u&&p&&p.owner===u.id)
 const event=d.events.find(e=>e.id===b.eid)
 const email=str(b.email).toLowerCase()
 const account=d.accounts.find(x=>x.email===email)
 const location=str(b.location)
 const setPassword=async a=>{
  check(typeof b.password==='string'&&b.password.length>=8&&b.password.length<=128,'Use 8 to 128 characters.')
  a.salt=random();a.hash=await password(b.password,a.salt);a.failures=0;a.locked=0
 }
 function open(target,channel,viewer){
  const level=viewer?1:0
  audit(d,target,viewer,channel,level,now)
  const e=createEvent(d,target,channel,location,now)
  e.openedBy=viewer?.id
  extra.view={...visible(target,level),event:e.id,name:target.policy.name<=level?target.name:'',location}
 }
 switch(op){
 case 'demo':{
  const a=d.accounts.find(x=>x.id===b.id&&!x.hash)
  check(a);await login(a)
  break
 }
 case 'login':{
  const msg='Email or password is incorrect.'
  check(account,msg)
  check(!(account.locked>now),'Locked for 15 minutes after five failed attempts.')
  if(account.hash?await password(String(b.password||'').slice(0,128),account.salt)!==account.hash:b.password!=='NajdaDemo!'){
   account.failures=(account.failures||0)+1
   if(account.failures>=5){account.locked=now+15*minute;account.failures=0}
   return {error:account.locked>now?'Locked for 15 minutes.':msg}
  }
  account.failures=0;await login(account);break
 }
 case 'register':{
  check(!account&&/^[^@ ]+@[^@ ]+\.[^@ ]+$/.test(email),'Choose a new valid sample email.')
  const phone=required(b.phone,24)
  check(!d.accounts.some(x=>x.phone===phone),'That demo phone already has an account.')
  check(d.accounts.length<40,'This sandbox is full.')
  const a={name:required(b.name),phone,id:random(8),email,role:['Owner','Family','Contact','Responder'].includes(b.role)?b.role:'Owner'}
  await setPassword(a)
  if(a.role==='Responder')a.status='Draft'
  d.accounts.push(a);await login(a);break
 }
 case 'forgot':{
  check(account?.hash,'Use a registered sandbox email. Built-in accounts use NajdaDemo!')
  extra.reset=random(24);account.reset=await digest(extra.reset);account.deadline=now+30*minute;break
 }
 case 'reset':{
  const hash=await digest(required(b.reset))
  const a=d.accounts.find(x=>x.reset===hash&&x.deadline>now)
  check(a,'Invalid or expired link.');await setPassword(a);delete a.reset
  d.sessions=d.sessions.filter(s=>s.uid!==a.id);u=null;break
 }
 case 'logout':d.sessions=d.sessions.filter(s=>s.id!==token);u=null;break
 case 'add':{
  role('Owner','Family')
  check(b.consent&&b.disclaimer,'Consent and acknowledgment are required.')
  check(d.profiles.filter(x=>x.owner===u.id).length<8,'Eight profiles per demo account.')
  check(['Self','Child','Elderly relative'].includes(b.relation))
  check(b.relation!=='Self'||!d.profiles.some(x=>x.owner===u.id&&x.relation==='Self'),'Your own profile exists.')
  const added=profile(u.id,required(b.name),b.relation,required(b.nid))
  d.profiles.push(added);extra.select=added.id;break
 }
 case 'delete':{
  mine()
  for(const t of ['profiles','events','access_log','transfers','alerts','messages'])
   d[t]=d[t].filter(x=>x.id!==p.id&&x.pid!==p.id)
  d.messages.unshift({id:random(8),to:u.id,at:now,text:'Email receipt · Your profile and related records were deleted.'})
  break
 }
 case 'save':{
  mine();check(b.disclaimer,'Accept the disclaimer to save.')
  const edited={name:required(b.name),nid:required(b.nid),blood:required(b.blood,10)}
  for(const key of ['allergies','medicines','conditions','notes'])edited[key]=str(b[key],350)
  const warnings=conflicts(edited)
  if(warnings.length&&!b.confirmed)return {warnings}
  Object.assign(p,edited,{updated:now,reminded:false});break
 }
 case 'review':mine();p.updated=now;p.reminded=false;break
 case 'policy':
  mine()
  for(const key in fields){const lev=Number(b[key]);check([0,1,2].includes(lev)&&lev>=fields[key]);p.policy[key]=lev}
  break
 case 'contacts':{
  mine();check(Array.isArray(b.contacts)&&b.contacts.length<=3)
  const used=new Set()
  p.contacts=b.contacts.map(c=>{
   const phone=required(c.phone,24);check(!used.has(phone),'Use distinct phone numbers.');used.add(phone)
   return {name:required(c.name),phone,relation:required(c.relation)}
  });break
 }
 case 'rotate':mine();Object.assign(p,freshCodes());break
 case 'checktime':mine();p.check=str(b.check,5);check(!p.check||/^([01]\d|2[0-3]):[0-5]\d$/.test(p.check));p.due=p.check?nextDue(p.check,now):0;p.confirmed=0;break
 case 'okay':mine();p.confirmed=now;if(p.check){p.due=nextDue(p.check,now);if(p.due<now+day-((now+120*minute)%day))p.due+=day}break
 case 'miss':mine();p.check=p.check||'20:00';p.due=now-61*minute;p.confirmed=0;tick(d,now);break
 case 'trigger':{
  let trigger=b.trigger
  if(u?.role==='Contact'){check(p?.contacts.some(c=>c.phone===u.phone));trigger='Contact request'}
  else{mine();check(['SOS','Simulated fall'].includes(trigger));audit(d,p,u,trigger,2,now)}
  extra.eid=createEvent(d,p,trigger,location,now).id;break
 }
 case 'advance':{
  check(event&&byId(event.pid)?.owner===u?.id&&u)
  check(['Open','Escalated'].includes(event.status))
  event.advance+=minute*([1,5,10].includes(b.minutes)?b.minutes:1)
  tick(d,now);break
 }
 case 'respond':{
  role('Contact');check(event&&contactFor(u,event))
  check(['Open','Escalated'].includes(event.status),'Another contact has responded or this event is closed.')
  Object.assign(event,{responder:u.id,responded:now,status:'Responded'});break
 }
 case 'close':check(event&&u&&(byId(event.pid)?.owner===u.id||u.id===event.responder));event.status='Closed';event.closed=now;break
 case 'apply':role('Responder');check(['Draft','Rejected'].includes(u.status));Object.assign(u,{status:'Pending',job:required(b.job),license:required(b.license),nid:required(b.nid)});break
 case 'decision':{
  role('Admin')
  const a=d.accounts.find(x=>x.id===b.id&&x.role==='Responder')
  check(a&&({Pending:['Approved','Rejected'],Approved:['Suspended'],Suspended:['Approved']}[a.status]||[]).includes(b.status))
  a.status=b.status;break
 }
 case 'search':{
  verified();const q=required(b.q).toLowerCase()
  const matches=d.profiles.filter(p=>[p.name,p.nid].some(x=>x.toLowerCase()===q))
  extra.matches=matches.map(p=>({id:p.id,name:p.name,partial:'•••• '+p.nid.slice(-4)}))
  if(!matches.length)audit(d,null,u,'Search',1,now)
  for(const m of matches)audit(d,m,u,'Search',1,now)
  break
 }
 case 'patient':verified();check(p);open(p,'Responder search',u);break
 case 'lookup':{
  const target=d.profiles.find(x=>x.code===b.code||x.token===b.code)
  check(target,'Invalid or revoked code.')
  const viewer=u?.role==='Responder'&&u.status==='Approved'?u:null
  open(target,b.code===target.token?'QR':'Short code',viewer)
  return {view:extra.view}
 }
 case 'rank':verified();extra.ranking=rank(d.hospitals,str(b.specialty));break
 case 'send':{
  verified();const h=d.hospitals.find(h=>h.id===b.hospital)
  check(h?.beds>0&&event&&event.openedBy===u.id&&event.status!=='Closed','Select an available hospital for an active event.')
  d.transfers.unshift({id:random(8),pid:event.pid,hospital:h.id,at:now,view:visible(byId(event.pid),1),location:event.location});break
 }
 case 'beds':{
  role('Hospital');const count=Number(b.beds);check(Number.isInteger(count)&&count>=0&&count<=999)
  d.hospitals.find(h=>h.id===u.hospital).beds=count;break
 }
 case 'read':check(u);d.messages=d.messages.filter(m=>m.to!==u.id);break
 case 'visit':mine();audit(d,p,u,'Profile',2,now);break
 case 'poll':case 'state':break
 default:check(false,'Unknown operation.')
 }
 return {...response(d,u),...extra}
}

export async function api(request,env){
 const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 try{
  if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'POST JSON only'},405)
  const text=await request.text();check(text.length<10000,'Request too large.')
  const b=JSON.parse(text),db=env.DB,now=Date.now()
  check(/^[a-f0-9]{48}$/.test(b.space))
  let room=await digest(b.space)
  const token=await digest(str(b.token))
  if(b.op==='lookup'){
   b.code=str(b.code,48)
   if(b.code.length===8)b.code=b.code.toUpperCase()
   const ip=await digest(request.headers.get('cf-connecting-ip')||'local')
   const record=await db.prepare('SELECT data FROM limits WHERE ip=?').bind(ip).first()
   const limit=JSON.parse(record?.data||'{"times":[]}')
   check(!(limit.until>now),'Too many attempts. Try again in 15 minutes.')
   const found=await db.prepare('SELECT room FROM codes WHERE hash=?').bind(await digest(b.code)).first()
   if(!found){
    limit.times=limit.times.filter(t=>now-t<minute);limit.times.push(now)
    if(limit.times.length>=10)limit.until=now+15*minute
    await db.prepare('INSERT OR REPLACE INTO limits VALUES (?,?)').bind(ip,JSON.stringify(limit)).run()
    return json({error:'Invalid or revoked code.'},400)
   }
   room=found.room
  }
  for(let attempt=0;attempt<3;attempt++){
   const store=await repository(db,env.NAJDA_KEY,room)
   const d=await store.load()
   if(!d.accounts.length){
    check(['state','demo'].includes(b.op),'Open Najda first.')
    seed(d,now)
   }
   tick(d,now)
   const out=await action(d,b,now,token)
   // Keep a bounded history in each disposable demonstration room.
   for(const t of ['events','access_log','messages','alerts','transfers'])d[t]=d[t].slice(0,100)
   try{await store.save(d)}catch(e){if(attempt<2&&String(e).includes('UNIQUE'))continue;throw e}
   return json(out,out.error?400:200)
  }
 }catch(e){
  if(e.cause===400)return json({error:e.message},400)
  console.error('API failed',e.message)
  return json({error:'Could not save this change. Retry in a moment.'},500)
 }
}

