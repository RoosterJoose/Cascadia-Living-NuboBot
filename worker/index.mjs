import {monitor,overview} from './monitor.mjs';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { listings } from '../src/data/listings.js';
const issuer = 'https://bitter-bonus-0748.cloudflareaccess.com';
const keys = createRemoteJWKSet(new URL(issuer + '/cdn-cgi/access/certs'));
const audience = '51bfb24b9b6e64cb74ed382fe441ec607982a089c9db501df78711ab77484068';
const host = 'cascadia-living-nubobot.johnson-bryce.workers.dev';
const version = 'preview-request-1';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const hash = async s => Bufferless(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
function Bufferless(bytes){return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')}
const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const common=['name','email','phone','message'];
const fields={
 contact:[...common,'interest','preferences','shortlist'],
 showing:[...common,'listing'],
 valuation:[...common,'county','propertyType','acres','shoreline','timeline','use']
};
export function normalize(body){
 if(!body || !Object.hasOwn(fields,body.kind) || body.consent!==true || body.version!==version || !uuid.test(body.id)) return;
 const data={kind:body.kind,version,consent:true};
 for(const k of fields[body.kind]){
   const v=body[k]??'';
   if(typeof v!=='string'||v.length>(k==='message'?3000:k==='shortlist'?600:160)||v.includes('\0'))return;
   data[k]=v.trim();
 }
 data.email=data.email.toLowerCase();
 if(!data.name||!/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email)||/[\r\n]/.test(data.name))return;
 if(body.kind==='showing'&&!listings.some(l=>l.slug===data.listing))return;
 if(body.kind==='valuation'&&(!data.county||!data.propertyType||!data.timeline))return;
 return data;
}
export async function submit(body,env){
 const data=normalize(body);
 if(!data)return reply({error:'Check the required fields and consent.'},400);
 const now=new Date().toISOString(), payload=JSON.stringify(data);
 const digest=await hash(body.id+'|'+payload);
 const state=env.CRM_API_KEY && env.CRM_DELIVERY_ENABLED==='true'?'pending':'preview';
 const db=env.INTAKE;
 await db.prepare('INSERT OR IGNORE INTO receipts(id,digest,payload,created,state,updated) VALUES(?,?,?,?,?,?)').bind(body.id,digest,payload,now,state,now).run();
 const row=await db.prepare('SELECT id,digest,state FROM receipts WHERE id=?').bind(body.id).first();
 if(!row||row.digest!==digest)return reply({error:'Receipt conflict'},409);
 return reply({id:row.id,state:row.state},202);
}
function check(ok){if(!ok)throw Error('Reconcile receipt before retry')}
export async function route(row,env,send=fetch){
 const d=JSON.parse(row.payload);
 let stage='start',status=0;
 async function api(step,path,body){
   stage=step;
   status=0;
   const r=await send('https://app.automatenexuscrm.com/functions/v1/api'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+env.CRM_API_KEY,'Content-Type':'application/json',Accept:'application/json'},body:body?JSON.stringify(body):undefined,redirect:'manual',signal:AbortSignal.timeout(8000)});
   status=r.status;
   check(r.ok);
   const result=await r.json();
   return result?.data && !Array.isArray(result.data) && result.data.id && !result.id && !result.workspace_id ? result.data : result;
 }
 try{
 const me=await api('identity','/me');
 check(await hash(me.organization.id)==='0196a4744789c499dbc0966b44f917fa61762641bff928f0c32e3057908f99d2');
 const ws=(await api('workspace','/workspaces')).data;
 const match=[];
 for(const w of ws)if(await hash(w.id)==='a0bafa6ccf73db5fad803a1e7d4ac3169a78bec303f06127c4405afe264ff213')match.push(w.id);
 check(match.length===1);
 const workspace_id=match[0];
 const roster=await api('roster','/workflows');
 check(!roster.pagination?.has_more&&roster.data.length===52&&await hash(roster.data.filter(x=>x.is_active).map(x=>x.id).sort().join(','))==='f7b95801c85ff5840da202431633c18b0c20cef7ab6d20d329b0aab58a64eaf3');
 stage='listener_count';
 const listeners=roster.data.filter(x=>x.is_active&&(x.trigger?.type??x.trigger)==='custom_event');
 check(listeners.length===1);
 const w=await api('listener','/workflows/'+listeners[0].id);
 check(w.workspace_id===workspace_id&&w.is_active&&w.version===4&&w.trigger.config.event_name==='cascadia.inquiry.confirmed.v1'&&w.steps.every(x=>['notify_team','branch','create_task'].includes(x.type)));
 const people=await api('lookup','/contacts?email='+encodeURIComponent(d.email)+'&limit=2');
 check(!people.pagination?.has_more&&people.data.length<=1);
 const names=d.name.split(/\s+/);
 const person=people.data[0]||await api('create_contact','/contacts',{first_name:names.shift(),last_name:names.join(' ')||'—',email:d.email,workspace_id,source_system:'nubobot_private',source_id:row.id});
 check(uuid.test(person.id));
 const contact=await api('verify_contact','/contacts/'+person.id);
 check(contact.workspace_id===workspace_id&&contact.organization_id===me.organization.id&&contact.email.toLowerCase()===d.email);
 const title='Private preview inquiry '+row.id;
 const body_text=JSON.stringify({received:row.created,permission:'Requested inquiry only. No marketing or automated outreach.',...d});
 await api('save_note','/notes',{target_type:'contact',target_id:person.id,title,body_text});
 const notes=await api('verify_note','/notes?target_type=contact&target_id='+person.id+'&search='+encodeURIComponent(title));
 const found=notes.data.filter(n=>n.title===title);
 check(found.length===1&&uuid.test(found[0].id)&&found[0].body_text===body_text&&!notes.pagination?.has_more);
 const note=found[0].id;
 const data={reference:row.id,owner_ref:w.steps.find(s=>s.id==='review').config.assigned_to,contact:[{type:'contact',id:person.id}],received_at:row.created,purpose:d.kind,channel:'website',evidence_ref:note,consent_version:version,permission:'inquiry_only',status:'open'};
 const record=await api('receipt','/objects/inquiry_receipts/records',{workspace_id,data});
 check(record.data?.reference===row.id&&record.data.evidence_ref===note&&record.workspace_id===workspace_id);
 const event=await api('event','/events',{name:w.trigger.config.event_name,contact_id:person.id,data:{submission_id:row.id,note_id:note,receipt_version:'cascadia-inquiry-v1'}});
 check(event.contact_id===person.id&&event.workflows_started===1);
 return {contact:person.id,note};
 }catch{
   // Only persist fixed stage names and numeric HTTP status. Never save response bodies.
   if(env.INTAKE)await env.INTAKE.prepare('INSERT OR REPLACE INTO delivery_checks(id,stage,http_status,checked) VALUES(?,?,?,?)').bind(row.id,stage,status,new Date().toISOString()).run();
   throw Error('Reconcile receipt before retry');
 }
}
export async function drain(env,deliver=route){
 if(!env.CRM_API_KEY||env.CRM_DELIVERY_ENABLED!=='true')return;
 const db=env.INTAKE;
 const row=await db.prepare("SELECT * FROM receipts WHERE state='pending' ORDER BY created LIMIT 1").first();
 if(!row)return;
 const claimed=await db.prepare("UPDATE receipts SET state='processing',updated=? WHERE id=? AND state='pending'").bind(new Date().toISOString(),row.id).run();
 if(claimed.meta.changes!==1)return;
 try{
   const r=await deliver(row,env);
   await db.prepare("UPDATE receipts SET state='accepted',contact=?,note=?,updated=? WHERE id=?").bind(r.contact,r.note,new Date().toISOString(),row.id).run();
 }catch{
   await db.prepare("UPDATE receipts SET state='review',updated=? WHERE id=?").bind(new Date().toISOString(),row.id).run();
   console.error('Manual CRM reconciliation required',row.id);
 }
}
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(url.hostname!==host||url.protocol!=='https:')return new Response(null,{status:403});
  const dashboard=url.pathname==='/api/operations';
  if(!dashboard&&url.pathname!=='/api/inquiry')return env.ASSETS.fetch(req);
  if(dashboard?req.method!=='GET':req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply({},403);
  try{await jwtVerify(req.headers.get('Cf-Access-Jwt-Assertion'),keys,{issuer,audience,algorithms:['RS256'],requiredClaims:['exp','sub','email']})}catch{return reply({},403)}
  if(dashboard)return reply(await overview(env.INTAKE));
  if(!req.headers.has('content-length')||Number(req.headers.get('content-length'))>16000)return reply({},413);
  let data;try{data=await req.json()}catch{return reply({},400)}
  try{return await submit(data,env)}catch{return reply({},503)}
 },
 async scheduled(_,env){
  await drain(env);
  await monitor(env,hash);
 }
};
