// One encrypted record per row. A single version guard serializes updates to a demo room.
const tables = ['accounts','profiles','events','access_log','hospitals','messages','alerts','sessions','transfers']
const bytes = s=>new TextEncoder().encode(s)
const hex = bytes=>Array.from(new Uint8Array(bytes), x=>x.toString(16).padStart(2,'0')).join('')
export const random = (n=16)=>hex(crypto.getRandomValues(new Uint8Array(n)))
export const digest = async s=>hex(await crypto.subtle.digest('SHA-256',bytes(s)))
export async function password(input,salt){
 const key=await crypto.subtle.importKey('raw',bytes(input),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:100000},key,256))
}
export async function repository(db,secret,room){
 if(!secret) throw Error('Missing NAJDA_KEY')
 const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',bytes(secret)),{name:'AES-GCM'},false,['encrypt','decrypt'])
 const query=(sql,...args)=>db.prepare(sql).bind(...args)
 const old=new Map()
 let rev=0
 const opts=(iv,tag)=>({name:'AES-GCM',iv,additionalData:bytes(room+tag)})
 async function load(){
  const [head,...sets]=await db.batch([query('SELECT rev FROM rooms WHERE id=?',room),...tables.map(t=>query('SELECT id,payload FROM '+t+' WHERE room=?',room))])
  rev=head.results[0]?.rev||0
  const data={}
  await Promise.all(tables.map(async(t,i)=>{
   data[t]=await Promise.all(sets[i].results.map(async({id,payload})=>{
    const raw=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
    const text=new TextDecoder().decode(await crypto.subtle.decrypt(opts(raw.slice(0,12),t+id),key,raw.slice(12)))
    old.set(t+':'+id,text)
    return JSON.parse(text)
   }))
  }))
  for(const t of ['events','messages','access_log','alerts','transfers']) data[t].sort((a,b)=>b.at-a.at)
  data.profiles.sort((a,b)=>Number(a.relation==='Self')-Number(b.relation==='Self')||a.name.localeCompare(b.name))
  return data
 }
 async function save(data){
  const writes=[],seen=new Set()
  let reindex=false
  for(const t of tables)for(const record of data[t]){
   const id=record.id, tag=t+':'+id, text=JSON.stringify(record)
   seen.add(tag)
   if(old.get(tag)===text)continue
   if(t==='profiles')reindex=true
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const raw=new Uint8Array(await crypto.subtle.encrypt(opts(iv,t+id),key,bytes(text)))
   const payload=btoa(String.fromCharCode(...iv,...raw))
   writes.push(query('INSERT OR REPLACE INTO '+t+' (room,id,payload) VALUES(?,?,?)',room,id,payload))
  }
  for(const tag of old.keys())if(!seen.has(tag)){
   const [t,id]=tag.split(':')
   if(t==='profiles')reindex=true
   writes.push(query('DELETE FROM '+t+' WHERE room=? AND id=?',room,id))
  }
  if(!writes.length)return
  if(reindex){
   writes.push(query('DELETE FROM codes WHERE room=?',room))
   for(const p of data.profiles)for(const code of [p.token,p.code])writes.push(query('INSERT INTO codes VALUES(?,?)',await digest(code),room))
  }
  // A stale writer hits the primary key, rolling back its entire batch.
  const guard=query('INSERT INTO rooms(id,rev,modified) SELECT ?,1,? WHERE NOT EXISTS (SELECT 1 FROM rooms WHERE id=? AND rev=?)',room,Date.now(),room,rev)
  const bump=query('UPDATE rooms SET rev=rev+1,modified=? WHERE id=? AND rev=?',Date.now(),room,rev)
  await db.batch([guard,bump,...writes])
 }
 return {load,save}
}

