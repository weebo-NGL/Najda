import {profile,day,minute,audit,createEvent} from './events.mjs'
export function seed(d,now){
 const actor=(id,name,role,phone,extra={})=>({id,name,role,phone,email:id+'@najda.test',...extra})
 d.accounts=[
  actor('owner','Lina Hassan','Owner','01000000000'),
  actor('family','Omar Nabil','Family','01000000004'),
  actor('contact','Nour Hassan','Contact','01000000001'),
  actor('second','Karim Ali','Contact','01000000002'),
  actor('third','Maya Adel','Contact','01000000003'),
  actor('responder','Adam Salem','Responder','01000000005',{status:'Approved',job:'Paramedic',license:'DEMO-100',nid:'DEMO-101'}),
  actor('applicant','Nada Karim','Responder','01000000006',{status:'Pending',job:'Doctor',license:'DEMO-200',nid:'DEMO-201'}),
  actor('staff','Farah Zaki','Hospital','01000000007',{hospital:'coast'}),
  actor('admin','Salma Amin','Admin','01000000008')
 ]
 const lina=Object.assign(profile('owner','Lina Hassan','Self','DEMO-2841'),{
  blood:'O+',allergies:'Penicillin',conditions:'Asthma',medicines:'Demo-A, 1 unit',notes:'Emergency plan in my bag.',check:'20:00',due:now+day,confirmed:now-20*minute,updated:now-2*day,
  contacts:d.accounts.slice(2,5).map((a,i)=>({name:a.name,phone:a.phone,relation:['Sister','Friend','Cousin'][i]}))
 })
 const child=Object.assign(profile('family','Yara Nabil','Child','DEMO-4120'),{blood:'A+',contacts:structuredClone(lina.contacts),updated:now-200*day})
 d.profiles=[lina,child,profile('family','Omar Nabil','Self','DEMO-5000')]
 d.hospitals=[
  {id:'coast',name:'North Coast General',beds:8,minutes:8,services:['General','Cardiology','Trauma']},
  {id:'lake',name:'Lakeside Children’s',beds:6,minutes:12,services:['Pediatrics','General']},
  {id:'city',name:'City Medical Center',beds:3,minutes:5,services:['General','Trauma']}
 ]
 const event=createEvent(d,lina,'Short code','Campus gate',now-2*day)
 Object.assign(event,{status:'Closed',responded:now-2*day+42000,responder:'contact',closed:now-2*day+8*minute})
 event.deliveries[0].status='Delivered'
 audit(d,lina,null,'Short code',0,now-2*day)
 audit(d,lina,d.accounts[0],'Profile',2,now-20*minute)
}
