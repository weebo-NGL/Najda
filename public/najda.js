'use strict'
const $=s=>document.querySelector(s),root=$('#root'),dlg=$('#modal')
const proto=location.pathname==='/prototype',ns=proto?'najda_proto':'najda'
const space=localStorage[ns]||(localStorage[ns]=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join(''))
let token=sessionStorage[ns]||'',s={},u,p,page='Overview',pid='',view,arabic=false,matches,ranking,filters={},timer,contactDraft,active=false,lang='en'
const labels={Owner:'Profile owner',Family:'Family manager',Responder:'Responder',Contact:'Emergency contact',Admin:'Administrator',Hospital:'Hospital staff'}
const roles=[['owner','Lina Hassan','Profile owner','heart-pulse'],['family','Omar Nabil','Family manager','users-round'],['contact','Nour Hassan','Emergency contact','phone'],['responder','Adam Salem','Verified responder','stethoscope'],['staff','Farah Zaki','Hospital staff','hospital'],['admin','Salma Amin','Administrator','shield-check'],['public','Open with a code','Bystander','scan-line'],['applicant','Nada Karim','Applicant','clipboard-list']]
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const ic=(n,w=20)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]||icons.activity}</svg>`
const tile=(n,c='')=>`<div class="tile ${c}">${ic(n,21)}</div>`
const btn=(t,a,i='',c='',v='')=>`<button type="button" data-a="${a}" data-v="${esc(v)}" class="${c}">${i?ic(i,18):''}${esc(t)}</button>`
const ib=(i,a,l,v='')=>`<button type="button" aria-label="${l}" title="${l}" class="icon" data-a="${a}" data-v="${esc(v)}">${ic(i)}</button>`
const go=(t,v=t,c='link',i='')=>btn(t,'go',i,c,v)
const tag=(t,c='',i='')=>`<span class="tag ${c}">${i?ic(i,15):''}${esc(t)}</span>`
const note=(t,c='')=>`<div class="note ${c}">${esc(t)}</div>`
const empty=t=>`<div class="empty">${esc(t)}</div>`
const brand=`<div class="brand"><img src="/favicon.svg" alt="">Najda</div>`
const dt=(at,opts={day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})=>new Date(at).toLocaleString('en-GB',opts)
const date=at=>dt(at,{day:'numeric',month:'long',year:'numeric'})
const initials=t=>esc(t.split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase())
const input=(label,name,value='',type='text',required=true,extra='')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${required?'required':''} ${extra}></label>`
const select=(label,name,opts,value)=>`<label>${label}<select name="${name}">${opts.map(o=>{let [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`}).join('')}</select></label>`
const tick=(t,name)=>`<label class="tick"><input type="checkbox" name="${name}" required>${esc(t)}</label>`
const form=(op,body,label='Save changes',after='',c='primary')=>`<form data-op="${op}" class="stack">${body}<div class="actions"><button class="${c}">${label}</button>${after}</div></form>`
const head=(title,more='')=>`<div class="head"><h2>${esc(title)}</h2>${more}</div>`
const card=(title,body,more='',c='')=>`<section class="card ${c}">${title?head(title,more):''}${body}</section>`
const row=(icon,title,desc,more='',c='')=>`<div class="line">${icon?tile(icon,c):''}<div class="grow"><b>${esc(title)}</b><small>${esc(desc)}</small></div>${more}</div>`
const disclaimer='These details are user-entered and do not constitute a medical diagnosis.'
const warning='Classroom demo only. Use fictional information. No real calls or messages are sent.'
const popup=(title,body)=>{dlg.innerHTML=head(title,ib('x','dismiss','Close dialog'))+body;if(!dlg.open)dlg.showModal()}
function toast(text){
 clearTimeout(timer)
 const el=dlg.open?$('#modal .feedback')||dlg.appendChild(document.createElement('p')):$('#toast')
 if(dlg.open)el.className='feedback note warn'
 el.textContent=text
 timer=setTimeout(()=>{if(el.id==='toast')el.textContent='';else el.remove()},4200)
}
async function request(op,data={}){
 const res=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...data,op,space,token})})
 const r=await res.json()
 if(r.error)throw Error(r.error)
 return r
}
function sync(data){
 if(data.token)sessionStorage[ns]=token=data.token
 s=data;u=s.user
 if(!u){p=null;pid='';return}
 p=s.profiles.find(x=>x.id===(data.select||pid))||s.profiles[0];pid=p?.id
}
function qrMarkup(){
 const q=qrcode(0,'M');q.addData(location.origin+'/#code='+p.token);q.make()
 return q.createSvgTag({cellSize:4,margin:10,scalable:true}).replace(/#000000/g,'#112442')
}
function loadQR(){
 if(!$('.qr'))return
 const paint=()=>{if($('.qr')&&p)$('.qr').innerHTML=qrMarkup()}
 if(window.qrcode)return paint()
 const r=document.createElement('script');r.src='/qr.js';r.onload=paint;document.head.appendChild(r)
}
const pass=()=>`<div class="pass"><div><h3>${esc(p.name)}</h3><small>Access code</small><br><strong>${p.code}</strong></div><div class="qr" aria-label="Emergency access QR"></div></div>`
const med=[['blood','Blood type','droplet','rose'],['allergies','Allergies','triangle-alert','gold'],['conditions','Conditions','heart-pulse','mint'],['medicines','Medications','pill','purple']]
const dataRows=()=>med.map(([k,t,i,c])=>`<div class="data-row">${tile(i,c)}<span>${t}</span><b>${esc(p[k]||'None listed')}</b></div>`).join('')
function rolePicker(){
 popup('Switch demo role',`<div class="stack"><p>Each role opens its own workspace in the same scenario.</p><div class="rolegrid">${roles.map(([id,n,t,i])=>`<button data-a="role" data-v="${id}" class="${id===u?.id?'active':''}">${tile(i)}<span>${t}<small>${n}</small></span></button>`).join('')}</div><div class="actions">${btn('Contact 2','role','','smallbtn','second')}${btn('Contact 3','role','','smallbtn','third')}${btn('Sign in','logout','','link')}</div>${note(warning)}</div>`)
}
const navIcons={'Overview':'layout-dashboard','Medical profile':'heart-pulse','Family profiles':'users-round','Emergency contacts':'contact-round','Emergency card':'qr-code','Daily check-in':'circle-check','Events':'siren','Access log':'history','Privacy settings':'shield-check','Account':'settings','Patient search':'search','Verification':'badge-check','Alerts':'bell','Request a check':'hand-heart','Capacity':'hospital','Arrivals':'ambulance','Dashboard':'layout-dashboard','Responders':'stethoscope','Abuse alerts':'shield-alert'}
const ownerPages=['Overview','Medical profile','Family profiles','Emergency contacts','Emergency card','Daily check-in']
const menu={Owner:ownerPages,Family:['Family profiles','Overview','Medical profile','Emergency contacts','Emergency card','Daily check-in'],Responder:['Patient search','Verification'],Contact:['Alerts','Request a check'],Hospital:['Capacity','Arrivals'],Admin:['Dashboard','Responders','Abuse alerts']}
const owner=()=>u&&['Owner','Family'].includes(u.role)
function side(){
 const group=(title,items)=>`<div class="group">${title}</div>`+items.map(v=>go(v,v,'nav '+(page===v?'active':''),navIcons[v])).join('')
 return `<div class="shade" data-a="menu"></div><aside>${brand}<nav>${group(owner()?'My health':'Workspace',menu[u.role])}${group('Activity',owner()?['Events','Access log','Privacy settings','Account']:['Account'])}</nav><div class="sidefoot"><div class="avatar">${initials(u.name)}</div><div class="grow"><b>${esc(u.name)}</b><br><small>${labels[u.role]}</small></div>${ib('log-out','logout','Sign out')}</div></aside>`
}
function title(){
 const today=dt(Date.now(),{weekday:'long',day:'numeric',month:'long',year:'numeric'})
 if(page==='Overview')return `<div class="title"><div><h1>Hello, ${esc(u.name.split(' ')[0])}</h1><p>Here’s your health overview for today.</p></div><p>${ic('calendar-days',18)} ${today}</p></div>`
 return `<div class="title"><div><h1>${page}</h1>${p?`<p>${esc(p.name)} · ${esc(p.relation)}</p>`:''}</div>${p&&s.profiles.length>1?btn('Switch profile','profiles','users-round'):''}</div>`
}
const checkToday=()=>p.confirmed&&new Date(p.confirmed).toDateString()===new Date().toDateString()
const logs=()=>s.logs.filter(x=>x.pid===pid)
const logRows=arr=>arr.map(x=>row(x.level===2?'user-round':x.level?'stethoscope':'scan-line',x.channel+' · '+(x.viewer||labels[x.role]||x.role),dt(x.at),tag('Level '+x.level,'blue'))).join('')||empty('No activity matches this filter.')
const clockText=t=>t?String(+t.split(':')[0]%12||12)+':'+t.slice(3)+(+t.split(':')[0]>=12?' PM':' AM'):'Off'
function overview(){
 const active=s.events.filter(e=>e.pid===pid&&e.status!=='Closed')
 return `${active.length?`<div class="note bad mb head"><b>${active.length} active emergency event(s)</b>${go('View events','Events')}</div>`:''}
 <div class="grid dashboard">
 <section class="card hero"><span class="tag">${ic('circle-check',16)} Daily check-in</span>
 <h2>${checkToday()?'You’re checked in':'How are you today?'}</h2><p>${p.check?'Next check-in · '+clockText(p.check):'Daily reminders are off'}</p>
 ${checkToday()?go('Manage check-in','Daily check-in','primary','clock-3'):btn('I’m OK','okay','check','primary')}</section>
 <section class="card sos">${btn('SOS','trigger','','','SOS')}<h3>Emergency SOS</h3><p>Alert your emergency contacts</p></section>
 ${card('Medical profile',dataRows(),go('Edit profile','Medical profile','link','pencil'))}
 ${card('Emergency card',pass()+go('View emergency card','Emergency card','full','qr-code'),tag('Active','','circle-check'))}
 ${card('Recent activity',logRows(logs().slice(0,3)),go('View all','Access log'),'activity')}
 </div>`
}
const profileForm=()=>form('save',`<div class="two">${input('Full name','name',p.name)}${input('Fictional ID','nid',p.nid)}</div>${select('Blood type','blood',['Unknown','A+','A-','B+','B-','O+','O-','AB+','AB-'],p.blood)}
 ${input('Allergies','allergies',p.allergies,'text',false)}${input('Chronic conditions','conditions',p.conditions,'text',false)}${input('Medications and doses','medicines',p.medicines,'text',false)}<label>Short notes<textarea rows="2" name="notes">${esc(p.notes)}</textarea></label>${tick(disclaimer,'disclaimer')}`)
function contacts(){
 return card('Priority order',`<p>Up to three contacts. Match a demo account’s phone to receive alerts in that role.</p><div id="contacts">${p.contacts.map((c,i)=>row('user-round',(i+1)+'. '+c.name,c.relation+' · '+c.phone,`<div class="actions tight">${i?ib('move-up','up','Move up',i):''}${ib('pencil','editcontact','Edit contact',i)}${ib('trash-2','removecontact','Remove contact',i)}</div>`)).join('')||empty('Add your first contact below.')}</div><div class="mt">${p.contacts.length<3?btn('Add contact','editcontact','plus','primary',p.contacts.length):note('All three contact slots are in use.')}</div>`)+card('Demo directory',['Nour Hassan · 01000000001','Karim Ali · 01000000002','Maya Adel · 01000000003'].map(t=>row('phone',t,'In-app delivery enabled')).join(''))
}
function family(){
 return card('Managed profiles',s.profiles.map(x=>row('user-round',x.name,x.relation+' · Updated '+date(x.updated),`<div class="actions">${x.reminded?tag('Review due','gold'):''}${btn('Open','profile','','',x.id)}${ib('trash-2','delete','Remove profile',x.id)}</div>`)).join('')||empty('Add a profile to get started.'),btn('Add profile','add','plus','primary'))
}
function privacy(){
 const text={name:'Name',blood:'Blood type',allergies:'Allergies',conditions:'Conditions',medicines:'Medications',notes:'Notes',contacts:'First contact call button'}
 return card('Field visibility',form('policy',`<p>Choose the lowest access level that can see each field. The owner always has full access.</p>`+Object.keys(text).map(k=>select(text[k],k,[[0,'Level 0 · Public'],[1,'Level 1 · Verified responders'],[2,'Level 2 · Owner only']].slice(['notes','medicines'].includes(k)?1:0),p.policy[k])).join('')))+card('Consent',`<p>Emergency access and contact alerts use the information you entered. Withdrawing consent deletes this profile, its codes and related records.</p><div class="mt">${btn('Withdraw consent','delete','trash-2','danger',pid)}</div>`)
}
function checkin(){
 return card('Daily schedule',form('checktime',`<p>Choose a daily time in Egypt (UTC+2). If there is no check-in within 60 minutes, Najda opens an event.</p>${input('Check-in time · clear to disable','check',p.check,'time',false)}`,'Save schedule',btn('Turn off','off')))+card('Status',`<div class="stack"><p>${p.confirmed?'Last check-in '+dt(p.confirmed):'No recent check-in'}<br>${p.check?'Next due '+dt(p.due):'Schedule disabled'}</p>${btn('I’m OK','okay','check','primary')}${btn('Simulate missed check-in','miss','clock-3')}${btn('Simulate fall','trigger','activity','','Simulated fall')}</div>`)
}
function eventRows(events){
 return events.map(e=>`<section class="card stack">${head(e.trigger+' · '+e.name,tag(e.status,e.status==='Escalated'?'red':e.status==='Open'?'gold':''))}
 <p>${dt(e.at)} · ${esc(e.location||'Location unavailable')}${e.advance?' · Timer advanced '+e.advance/60000+' min':''}</p>
 ${e.summary?note(e.summary,'warn'):''}
 ${e.status==='Escalated'?`<div class="note bad stack">No response. Review the location and summary above.${btn('Call ambulance','call','ambulance','danger','Ambulance')}</div>`:''}
 <div>${e.deliveries.map(m=>row(m.channel==='Family'?'users-round':'send',m.channel+' · '+(e.contacts?.find(c=>c.phone===m.to)?.name||(m.channel==='Family'?'Family manager':u.name)),dt(m.at),tag(m.status,m.status==='Failed'?'red':'blue'))).join('')||note('No contact configured.')}</div>
 ${e.status==='Responded'?note(e.mine?'You are responding.':'A contact has responded. Escalation has stopped.'):''}
 <div class="actions">${['Open','Escalated'].includes(e.status)?owner()?[1,5,10].map(n=>btn('+'+n+' min','advance','timer','smallbtn',e.id+','+n)).join(''):btn('I’m responding','respond','check','primary',e.id):''}
 ${e.status!=='Closed'&&(owner()||e.mine)?btn('Close event','close','','',e.id):''}</div></section>`).join('')||empty('No alerts yet. Try SOS as the owner.')
}
function logPage(){
 const data=logs().filter(x=>(!filters.date||dt(x.at,{year:'numeric',month:'2-digit',day:'2-digit'}).split('/').reverse().join('-')===filters.date)&&(!filters.channel||x.channel===filters.channel))
 return card('',form('filter',`<div class="two">${input('Date','date',filters.date,'date',false)}${select('Channel','channel',[['','All channels'],...new Set(logs().map(x=>x.channel))],filters.channel)}</div>`,'Filter',btn('Clear','clear'))+logRows(data))
}
function emergency(v){
 const t=(en,ar)=>arabic?ar:en
 const translations={Penicillin:'البنسلين',Asthma:'الربو','Emergency plan in my bag.':'خطة الطوارئ في حقيبتي.',Unknown:'غير معروف'}
 const tr=x=>esc(arabic?(translations[x]||x):x)
 return `<div class="emergency stack" dir="${arabic?'rtl':'ltr'}"><div class="head">${brand}${btn(t('العربية','English'),'language','languages')}</div>
 <section class="card stack">${head(v.name||t('Emergency profile','ملف الطوارئ'),tag(v.level?t('Responder','مسعف'):t('Public','عام'),'blue'))}
 ${v.warnings.length?`<div class="note bad"><b>${t('Priority warnings','تحذيرات مهمة')}</b>${v.warnings.map(x=>`<div>${tr(x.replace('Allergy · ',''))}</div>`).join('')}</div>`:''}
 <div>${[['blood','Blood type','فصيلة الدم'],['allergies','Allergies','الحساسية'],['conditions','Conditions','الأمراض المزمنة'],['medicines','Medicines and doses','الأدوية والجرعات'],['notes','Notes','ملاحظات']].filter(([k])=>k in v).map(([k,en,ar])=>`<div class="line"><span>${t(en,ar)}</span><b dir="auto">${tr(v[k]||t('None listed','لا يوجد'))}</b></div>`).join('')}</div>
 ${v.phone?btn(t('Call emergency contact','اتصل بجهة الطوارئ'),'call','phone','primary',v.phone):''}
 <small>${t('Updated','آخر تحديث')} ${new Date(v.updated).toLocaleDateString(arabic?'ar-EG':'en-GB')}<br>${t(disclaimer,'أدخل المستخدم هذه المعلومات وهي ليست تشخيصاً طبياً.')}</small>
 ${note(t('Training only. Calling and notifications are simulated.','للتدريب فقط. الاتصالات والإشعارات تجريبية.'))}</section>
 ${v.level?card('Hospital handoff',form('rank',select('Required specialty','specialty',['General','Trauma','Cardiology','Pediatrics'],filters.specialty),'Rank hospitals')+(ranking||[]).map((h,i)=>row('hospital',h.name+(i===0&&h.beds?' · Recommended':''),h.services.join(', ')+' · '+h.beds+' beds · '+h.minutes+' min · '+h.score+' points ('+(h.match?'specialty match':'no match')+')',h.beds?btn('Send summary','send','send','',h.id):tag('Full','red'))).join('')+(ranking?note('Specialty match adds 50 points. Beds add up to 30 and shorter trips add up to 20. Full hospitals are listed last.'):''))
 :''}
 ${btn(t('Exit emergency view','إغلاق العرض'),'exitview')}</div>`
}
function lookup(){
 return `<div class="access stack">${brand}${card('Open emergency profile',form('lookup',`<p>Enter the short code from an emergency card. Opening a valid code creates an emergency event.</p>${input('Access code','code','','text',true,'autocomplete="off"')}${input('Location (optional)','location','Campus gate','text',false)}`,'View profile',p?btn('Use my demo code','fillcode'):''))}${note(warning)}${btn('Switch demo role','roles','users-round')}</div>`
}
function auth(){
 const email=input('Email','email','','email'),pwd=input('Password','password','','password',true,'minlength="8" maxlength="128"')
 let body=''
 if(page==='Register')body=form('register',input('Name','name')+email+input('Fictional phone','phone','','tel')+select('Account type','role',Object.entries(labels).filter(([k])=>!['Admin','Hospital'].includes(k)))+pwd,'Create account',go('Sign in'))
 else if(page==='Forgot password')body=form('forgot',email,'Send reset email',go('Sign in'))
 else if(page==='Reset password')body=form('reset',pwd,'Change password')
 else body=form('login',email+pwd,'Sign in',go('Forgot password?','Forgot password'))+`<div class="line">${go('Create an account','Register')}${btn('Demo roles','roles','users-round')}</div>`
 return `<div class="login stack">${brand}${card(page,body)}${note(warning)}${go('Open an emergency code','Bystander')}</div>`
}
function responder(){
 if(page==='Verification')return card('Responder verification',`<div class="stack">${tag(u.status,u.status==='Approved'?'':'gold')}${['Draft','Rejected'].includes(u.status)?form('apply',select('Professional role','job',['Doctor','Paramedic'])+input('Fictional national ID','nid')+input('Sample license number','license'),'Submit application'):`<p>${u.status==='Approved'?'You can open Level 1 profiles.':'Search is disabled until an administrator approves your application.'}</p>`}</div>`)
 if(u.status!=='Approved')return card('Verification required',go('View verification','Verification'))
 return card('Find a patient',form('search',input('Exact full name or fictional ID','q',filters.q||'Lina Hassan')+input('Location (optional)','location',filters.location||'Campus gate','text',false),'Search',go('Use access code','Bystander'))+(matches?matches.map(m=>row('user-round',m.name,m.partial,btn('Open profile','patient','','primary',m.id))).join('')||empty('No matching profiles.'):'')+`<div class="mt">${note('Search results show partial IDs. Opening a profile logs your identity and starts an emergency event.')}</div>`)
}
function admin(){
 if(page==='Dashboard')return `<div class="metrics">${[['Events',s.stats.events],['Average response',s.stats.avg===null?'—':s.stats.avg+'s'],['Abuse alerts',s.stats.alerts]].map(([k,v])=>card('',`<p>${k}</p><b>${v}</b>`)).join('')}</div>`+card('Pending applications',s.applications.filter(a=>a.status==='Pending').map(a=>row('stethoscope',a.name,a.job,go('Review','Responders'))).join('')||empty('No pending applications.'))
 if(page==='Abuse alerts')return card('Unusual access',s.alerts.map(x=>row('shield-alert',x.reason,dt(x.at)+' · '+(x.responder||'Public access'),x.responder?go('Review responders','Responders'):'','rose')).join('')||empty('No unusual access detected.'))
 return card('Verification queue',s.applications.map(a=>row('stethoscope',a.name,[a.job,a.license,a.nid,a.status].filter(Boolean).join(' · '),`<div class="actions">${({Pending:['Approve','Reject'],Suspended:['Approve'],Approved:['Suspend']}[a.status]||[]).map(x=>btn(x,'decision','',x==='Approve'?'primary':'',a.id+','+x)).join('')}</div>`)).join(''))
}
function account(){
 return card('Your account',row('user-round',u.name,labels[u.role])+row('mail',u.email,u.phone)+`<div class="actions mt">${btn('Sign out','logout','log-out')}${btn('Switch demo role','roles','users-round')}${go('Register account','Register')}</div>`)+card('Project links',`<div class="actions"><a class="btn" href="/">Website</a><a class="btn" href="/prototype">Clickable prototype</a><a class="btn" href="/demo">Demo video</a><a class="btn" href="https://github.com/weebo-NGL/Najda">GitHub</a></div>`)
}
function content(){
 if(page==='Account')return account()
 if(owner()){
  if(!p||page==='Family profiles')return family()
  switch(page){
  case 'Overview':return overview()
  case 'Medical profile':return `<div class="cols">${card('Medical details',profileForm())}<div class="stack">${card('Profile review',`<p>Last updated ${date(p.updated)}</p><div class="mt">${btn('Confirm no changes','review','check')}</div>`)}${note('Try Demo-A and Demo-B together to test a medication conflict. The sample rules are for training only.')}${go('Manage field visibility','Privacy settings','','shield-check')}</div></div>`
  case 'Emergency contacts':return contacts()
  case 'Emergency card':return card('Your emergency ID',pass()+`<div class="actions">${btn('Download card','download','download','primary')}${btn('Print','print','printer')}${btn('Reissue','rotate','refresh-cw')}</div><p>Scan with a phone camera or enter the short code to open an emergency profile.</p>`,tag('Active'),'bigcode')+card('Test access',`<p>Opening this card starts a simulated emergency and records a public view.</p><div class="actions mt">${go('Enter short code','Bystander','','scan-line')}${btn('Open QR link','qr','qr-code')}</div>`)
  case 'Daily check-in':return `<div class="cols">${checkin()}</div>`
  case 'Access log':return logPage()
  case 'Privacy settings':return privacy()
  case 'Events':return `<div class="actions">${btn('SOS','trigger','siren','danger','SOS')}${btn('Simulate fall','trigger','activity','','Simulated fall')}${btn('Refresh','refresh','refresh-cw')}</div>`+eventRows(s.events.filter(e=>e.pid===pid))
  }
 }
 if(u.role==='Admin')return admin()
 if(u.role==='Responder')return responder()
 if(u.role==='Contact')return page==='Alerts'?`<div class="actions">${btn('Refresh','refresh','refresh-cw')}${go('Request a check')}</div>`+eventRows(s.events):card('People who listed you',s.people.map(x=>row('user-round',x.name,'Emergency contact',btn('Request check','worry','hand-heart','',x.id))).join('')||empty('Nobody has listed this phone yet.'))
 if(page==='Capacity')return card(s.hospital.name,form('beds',`<p>${s.hospital.services.join(' · ')} · Simulated capacity</p>`+input('Available beds','beds',s.hospital.beds,'number',true,'min="0" max="999"'),'Update capacity'))+go('View incoming arrivals','Arrivals')
 return card('Incoming summaries',s.transfers.map(t=>row('ambulance',t.view.name||'Emergency patient',dt(t.at)+' · '+(t.location||'Location unavailable'),btn('View summary','summary','','',t.id))).join('')||empty('No pre-arrival summaries yet.'),btn('Refresh','refresh','refresh-cw'))
}
function render(){
 const standalone=body=>`<main>${body}</main>`
 const banner=proto?`<div class="prototype">Clickable prototype ${btn('Browse roles','roles','users-round','link')} ${btn('Restart','restart','','link')}</div>`:''
 if(location.pathname==='/demo'){root.innerHTML=standalone(`<div class="stack">${brand}<h1>Najda walkthrough</h1><video controls playsinline preload="metadata" style="width:100%;background:#13253c;border-radius:16px" src="/najda.webm"></video><div class="actions"><a class="btn primary" href="/">Explore Najda</a><a class="btn" href="/prototype">Clickable prototype</a></div></div>`);return}
 if(view)root.innerHTML=banner+standalone(emergency(view))
 else if(page==='Bystander')root.innerHTML=banner+standalone(lookup())
 else if(!u||['Register','Sign in','Reset password','Forgot password'].includes(page))root.innerHTML=banner+standalone(auth())
 else {
  root.innerHTML=side()+`<div class="shell">${banner}<header>${ib('menu','menu','Navigation').replace('class="icon"','class="mobile icon"')}${brand.replace('class="brand"','class="brand mobile"')}<div class="titletext">${page}</div><div class="grow"></div>${btn('Demo roles','roles','users-round','pill')}${ib(s.messages.length?'bell-ring':'bell','inbox','Notifications')}<div class="sep"></div><button class="avatar icon" aria-label="Account" data-a="go" data-v="Account">${initials(u.name)}</button></header>
  <main>${title()}<div class="stack">${content()}</div><p class="notice">${ic('info',15)} ${warning}</p></main></div>`
 }
 loadQR()
}
function home(){
 view=null;matches=null;ranking=null;filters={};arabic=false
 page=u?menu[u.role][0]:'Sign in';render();window.scrollTo(0,0)
}
async function change(op,data={},message='Saved',target){
 const result=await request(op,{pid,...data})
 if(result.warnings){
  popup('Check the entry',`<div class="stack">${note(result.warnings.join(' · '),'warn')}<p>These are simulated rules. Save this fictional entry anyway?</p><div class="actions">${btn('Save anyway','force','','primary')}${btn('Cancel','dismiss')}</div></div>`)
  contactDraft=data;return
 }
 sync(result);dlg.close()
 if(!u){home();return}
 if(target)page=target
 render();if(message)toast(message)
}
async function openCode(code,location){
 const r=await request('lookup',{code,location})
 view=r.view;ranking=null;arabic=false;render();window.scrollTo(0,0)
}
async function click(a,v){
 switch(a){
 case 'dismiss':dlg.close();return
 case 'menu':document.body.classList.toggle('open');return
 case 'roles':rolePicker();return
 case 'role':
  dlg.close();view=null;pid=''
  if(v==='public'){page='Bystander';render();return}
  sync(await request('demo',{id:v}));home();return
 case 'restart':localStorage.removeItem(ns);sessionStorage.removeItem(ns);location.reload();return
 case 'logout':await request('logout');sessionStorage[ns]=token='';sync({});dlg.close();home();return
 case 'go':
  page=v;dlg.close();document.body.classList.remove('open')
  if(p&&['Medical profile','Overview'].includes(page))sync(await request('visit',{pid}))
  render();window.scrollTo(0,0);return
 case 'profiles':popup('Switch profile',family());return
 case 'profile':pid=v;return change('visit',{},'Profile opened','Overview')
 case 'add':popup('Add a profile',form('add',input('Name','name')+input('Fictional national ID','nid')+select('Relationship','relation',s.profiles.some(x=>x.relation==='Self')?['Child','Elderly relative']:['Self','Child','Elderly relative'])+tick('I consent to storing this fictional profile for emergency access and alerts.','consent')+tick(disclaimer,'disclaimer'),'Create profile'));return
 case 'delete':popup('Withdraw consent?',`<div class="stack"><p>Delete ${esc(s.profiles.find(x=>x.id===v).name)}’s profile, codes, logs and events permanently?</p>${btn('Delete profile','deleteyes','trash-2','danger',v)}${btn('Cancel','dismiss')}</div>`);return
 case 'deleteyes':return change('delete',{pid:v},'Deleted. See the demo inbox for your receipt.','Family profiles')
 case 'inbox':popup('Notifications',s.messages.map(m=>row('mail',m.text,dt(m.at))).join('')+(s.messages.length?btn('Mark all read','read','','link'):empty('Your inbox is clear.'))+((s.events||[]).filter(e=>e.status!=='Closed').map(e=>row('siren',e.trigger+' · '+e.name,e.status,go('View',owner()?'Events':'Alerts'))).join('')));return
 case 'read':return change('read')
 case 'force':return change('save',{...contactDraft,confirmed:true},'Medical profile saved')
 case 'editcontact':{
  const c=p.contacts[+v]||{}
  popup(c.name?'Edit contact':'New contact',form('contact',input('Name','name',c.name)+input('Fictional phone','phone',c.phone,'tel')+input('Relationship','relation',c.relation)+`<input type="hidden" name="index" value="${v}">`,'Save contact'));return
 }
 case 'up':case 'removecontact':{
  const contacts=[...p.contacts],i=+v
  if(a==='up')[contacts[i-1],contacts[i]]=[contacts[i],contacts[i-1]]
  else contacts.splice(i,1)
  return change('contacts',{contacts},'Contacts saved')
 }
 case 'okay':return change('okay',{},'Check-in confirmed')
 case 'off':return change('checktime',{check:''},'Daily check-in disabled')
 case 'miss':return change('miss',{},'Missed check-in simulated','Events')
 case 'review':return change('review',{},'Review date updated')
 case 'clear':filters={};render();return
 case 'rotate':popup('Replace both codes?',`<div class="stack"><p>The previous QR and short code will stop working immediately.</p>${btn('Replace codes','rotateyes','refresh-cw','primary')}</div>`);return
 case 'rotateyes':return change('rotate',{},'Codes replaced')
 case 'download':{
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="820" height="440" viewBox="0 0 820 440"><rect width="820" height="440" rx="32" fill="#205bea"/><g fill="white" font-family="Arial"><text x="44" y="75" font-size="34" font-weight="bold">Najda · Demo ID</text><text x="44" y="150" font-size="27">${esc(p.name.slice(0,24))}</text><text x="44" y="260" font-size="24">Emergency access code</text><text x="44" y="320" font-size="52" font-weight="bold">${p.code}</text><text x="44" y="398" font-size="20">Fictional data · Training only</text></g>${qrMarkup().replace('<svg ','<svg x="462" y="62" width="316" height="316" ')}</svg>`
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));link.download='Najda-card.svg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return
 }
 case 'print':window.print();return
 case 'qr':return openCode(p.token,'Campus gate')
 case 'fillcode':$('input[name=code]').value=p.code;return
 case 'language':arabic=!arabic;render();return
 case 'call':popup(arabic?'مكالمة تجريبية':'Simulated call',`<div class="call">${tile('phone','mint')}<h2>${esc(v)}</h2>${note(arabic?'لن يتم إجراء مكالمة حقيقية.':'No real number has been dialed.')}${btn(arabic?'إنهاء':'End simulation','dismiss','phone','danger')}</div>`);return
 case 'exitview':sync(await request('state'));home();return
 case 'trigger':case 'worry':popup(v==='SOS'?'Send SOS alert?':'Start emergency check?',form('trigger',note('The alert will go to the first contact in the demo. No outside service is contacted.')+input('Simulated location (optional)','location','Campus gate','text',false)+`<input type="hidden" name="trigger" value="${esc(v)}"><input type="hidden" name="pid" value="${a==='worry'?v:pid}">`,'Send alert',btn('Cancel','dismiss'),'danger'));return
 case 'advance':return change('advance',{eid:v.split(',')[0],minutes:+v.split(',')[1]},'Timer advanced')
 case 'respond':case 'close':return change(a,{eid:v},a==='respond'?'Response recorded':'Event closed')
 case 'refresh':return change('state',{},'Up to date')
 case 'patient':{
  const r=await request('patient',{pid:v,location:filters.location})
  view=r.view;ranking=null;arabic=false;render();window.scrollTo(0,0);return
 }
 case 'send':await request('send',{eid:view.event,hospital:v});toast('Pre-arrival summary sent');return
 case 'summary':{
  const t=s.transfers.find(t=>t.id===v)
  popup('Pre-arrival summary',med.concat([['notes','Notes']]).filter(([k])=>k in t.view).map(([k,t1])=>row('file-text',t1,t.view[k]||'None listed')).join(''));return
 }
 case 'decision':{
  const [id,verb]=v.split(',')
  return change('decision',{id,status:({Approve:'Approved',Reject:'Rejected',Suspend:'Suspended'})[verb]},'Decision saved')
 }
 }
}
async function submit(op,f){
 switch(op){
 case 'login':case 'register':sync(await request(op,f));home();return
 case 'forgot':{
  const r=await request(op,f)
  popup('Simulated email inbox',`<div class="stack"><p>To ${esc(f.email)} · The link expires in 30 minutes.</p><a class="btn primary" href="#reset=${r.reset}">Reset password</a></div>`);return
 }
 case 'reset':await request(op,{...f,reset:filters.reset});sync({});home();toast('Password changed');return
 case 'contact':{
  const contacts=[...p.contacts];contacts[+f.index]=f;return change('contacts',{contacts},'Contact saved')
 }
 case 'filter':filters=f;render();return
 case 'search':filters=f;matches=(await request(op,f)).matches;render();return
 case 'lookup':return openCode(f.code,f.location)
 case 'rank':filters.specialty=f.specialty;ranking=(await request(op,f)).ranking;render();return
 case 'add':return change(op,f,'Profile created','Medical profile')
 case 'trigger':return change(op,f,'Alert created',owner()?'Events':'Alerts')
 case 'apply':case 'policy':case 'checktime':case 'save':case 'beds':return change(op,f,'Changes saved')
 }
}
async function run(fn){
 if(active)return
 active=true
 try{await fn()}catch(e){toast(e.message)}finally{active=false}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]')
 if(el)run(()=>click(el.dataset.a,el.dataset.v))
})
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target;run(()=>submit(f.dataset.op,Object.fromEntries(new FormData(f))))
})
async function init(){
 if(location.pathname==='/demo')return render()
 const params=new URLSearchParams(location.hash.slice(1))
 if(params.has('reset')){
  filters.reset=params.get('reset');history.replaceState(null,'',location.pathname);dlg.close();page='Reset password';render();return
 }
 if(params.has('code')){
  history.replaceState(null,'',location.pathname);page='Bystander';render();await openCode(params.get('code'),'');return
 }
 if(!sessionStorage[ns+'seen']){
  sessionStorage[ns+'seen']='yes';sync(await request('demo',{id:'owner'}))
 }else sync(await request('state'))
 home()
}
window.addEventListener('hashchange',()=>run(init))
run(async()=>{try{await init()}catch(e){if(!$('#root form')){page='Sign in';render()}throw e}})
setInterval(async()=>{
 if(!u||active||dlg.open||document.hidden||view||page==='Bystander')return
 try{
  const before=token,r=await request('poll')
  if(active||before!==token||dlg.open)return
  if(!r.user){sync(r);home();toast('Session expired. Please sign in.');return}
  if(r.user.status!==u.status||(['Alerts','Events','Overview','Arrivals','Dashboard'].includes(page)&&JSON.stringify([s.events,s.transfers,s.stats])!==JSON.stringify([r.events,r.transfers,r.stats]))){sync(r);render()}
 }catch{}
},12000)

