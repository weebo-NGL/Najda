// Run against a disposable local database with the application already running.
import assert from 'node:assert/strict'
import {random} from './core/storage.mjs'
const base=process.env.NAJDA_URL||'http://127.0.0.1:4317'
const space=random(24)
let count=0
async function call(op,body={},token='',status=200){
 const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({space,op,token,...body})})
 const result=await r.json()
 assert.equal(r.status,status,op+' '+(result.error||''))
 count++
 return result
}
const role=id=>call('demo',{id})
const owner=await role('owner'),{token:auth}=owner
let profile=owner.profiles[0]
const pid=profile.id
const modify=(op,b={},status=200)=>call(op,{pid,...b},auth,status)
const sos=await modify('trigger',{trigger:'SOS'})
const eid=sos.eid
assert.equal(sos.events[0].deliveries.length,1)
let t=await modify('advance',{eid,minutes:1})
assert.equal(t.events[0].deliveries[1].channel,'SMS · 1 EGP')
t=await modify('advance',{eid,minutes:5})
assert.equal(t.events[0].deliveries.length,3)
const c1=await role('contact'), c2=await role('second'),c3=await role('third')
await call('respond',{eid},c3.token,400)
await call('respond',{eid},c1.token)
await call('respond',{eid},c2.token,400)
await modify('advance',{eid,minutes:5},400)
await call('close',{eid},c1.token)
const fall=await modify('trigger',{trigger:'Simulated fall'})
const late=(await modify('advance',{eid:fall.eid,minutes:10})).events[0]
assert.equal(late.status,'Escalated')
assert.equal(late.deliveries.length,4)
assert.equal(late.deliveries.at(-1).at-late.at,600000)
await call('trigger',{pid},c1.token)
await modify('checktime',{check:'18:45'})
await modify('okay')
assert.equal((await modify('miss')).events[0].trigger,'Missed check-in')
console.log('PASS SOS, permissions, response lock, 60s SMS, 5/10 min deadlines, close, fall, worried contact, missed check-in')
await modify('policy',{...profile.policy,allergies:2,contacts:2})
const view=(await call('lookup',{code:profile.token,space:random(24)})).view
assert.equal(view.level,0)
for(const k of ['phone','medicines','allergies','notes'])assert(!(k in view))
assert(!JSON.stringify(view).includes('Penicillin'))
await modify('rotate')
await call('lookup',{code:profile.code},'',400)
await call('lookup',{code:profile.token},'',400)
const applicant=await role('applicant')
await call('search',{q:profile.name},applicant.token,400)
const admin=await role('admin')
assert.equal(admin.profiles.length,0)
await call('decision',{id:'applicant',status:'Approved'},admin.token)
const responder=await role('responder')
const search=await call('search',{q:profile.nid},responder.token)
assert.equal(search.matches.length,1)
assert(!JSON.stringify(search).includes(profile.nid))
let v
for(let i=0;i<6;i++)v=(await call('patient',{pid},responder.token)).view
assert.equal(v.level,1)
assert(v.medicines&&!v.allergies)
assert((await call('state',{},admin.token)).alerts.length>0)
const ranked=(await call('rank',{specialty:'Cardiology'},responder.token)).ranking
assert.equal(ranked[0].id,'coast')
await call('send',{eid:v.event,hospital:'coast'},responder.token)
const staff=await role('staff')
assert.equal(staff.transfers.length,1)
await call('beds',{beds:0},staff.token)
await call('send',{eid:v.event,hospital:'coast'},responder.token,400)
await call('decision',{id:'responder',status:'Suspended'},admin.token)
await call('patient',{pid},responder.token,400)
console.log('PASS visibility, revocation, responder approval, masked search, abuse, suspension, handoff, capacity')
const family=await role('family')
assert(family.messages.length)
await call('rotate',{pid},family.token,400)
await call('add',{name:'Sample',relation:'Child',nid:'TEST-04'},family.token,400)
const add=await call('add',{consent:true,disclaimer:true,name:'Sample',relation:'Child',nid:'TEST-04'},family.token)
await call('delete',{pid:add.select},family.token)
const draft={name:profile.name,nid:profile.nid,blood:profile.blood,medicines:'Demo-A + Demo-B',disclaimer:true}
assert.equal((await modify('save',draft)).warnings.length,1)
await modify('save',{...draft,confirmed:true})
const login={email:'test@najda.test',password:'PassDemo123'}
const registered=await call('register',{...login,phone:'DEMO-Z',name:'Test',role:'Admin'})
assert.equal(registered.user.role,'Owner')
await call('logout',{},registered.token)
assert.equal((await call('state',{},registered.token)).user,null)
await call('login',login)
for(let i=0;i<5;i++)await call('login',{...login,password:'incorrect'},'',400)
await call('login',login,'',400)
const link=await call('forgot',{email:login.email})
await call('reset',{reset:link.reset,password:'ChangedDemo123'})
await call('login',{...login,password:'ChangedDemo123'})
console.log('PASS consent, family deletion, medication warning, sign-up, login, lockout, password reset, logout')
console.log(count+' API checks completed')

