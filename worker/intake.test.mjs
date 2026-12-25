import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{submit,drain,normalize,route} from './index.mjs';
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 const prepare=sql=>({bind(...args){return {run:()=>({meta:db.prepare(sql).run(...args)}),first:()=>db.prepare(sql).get(...args)}},first:()=>db.prepare(sql).get()});
 return {INTAKE:{prepare},db};
}
const sample={kind:'contact',name:'Preview',email:'qa@example.invalid',consent:true,version:'preview-request-1',id:crypto.randomUUID()};
test('inquiry validation and minimization',()=>{
 for(const patch of [{version:'old'},{consent:false},{kind:'showing',listing:'unknown'},{kind:'valuation'},{email:'missing'},{message:'x'.repeat(3001)}]) assert.equal(normalize({...sample,...patch}),undefined);
 assert.equal(normalize({...sample,extra:'ignored'}).extra,undefined);
});
test('login required even for same-origin calls',async()=>{
 const origin='https://cascadia-living-nubobot.johnson-bryce.workers.dev';
 const res=await worker.fetch(new Request(origin+'/api/inquiry',{method:'POST',headers:{origin,'Content-Type':'application/json'}}),{});
 assert.equal(res.status,403);
});
test('one receipt on retry, conflict on changed content and no preview replay',async()=>{
 const env=setup();
 for(const r of await Promise.all([submit(sample,env),submit(sample,env)]))assert.equal(r.status,202);
 assert.equal((await submit({...sample,name:'different'},env)).status,409);
 assert.equal(env.db.prepare('SELECT count(*) n FROM receipts').get().n,1);
 await drain({...env,CRM_DELIVERY_ENABLED:'true',CRM_API_KEY:'test'},()=>assert.fail());
 assert.equal(env.db.prepare('SELECT state FROM receipts').get().state,'preview');
});
test('one dispatch despite concurrent queue readers',async()=>{
 const env={...setup(),CRM_DELIVERY_ENABLED:'true',CRM_API_KEY:'test'};
 await submit(sample,env);
 let n=0;const deliver=async()=>{n++;return {contact:'contact',note:'note'}};
 await Promise.all([drain(env,deliver),drain(env,deliver)]);
 assert.equal(n,1);assert.equal(env.db.prepare('SELECT state FROM receipts').get().state,'accepted');
});
test('ambiguous delivery never replays',async()=>{
 const env={...setup(),CRM_DELIVERY_ENABLED:'true',CRM_API_KEY:'test'};
 await submit(sample,env);
 await drain(env,()=>{throw Error()});await drain(env,()=>assert.fail());
 assert.equal(env.db.prepare('SELECT state FROM receipts').get().state,'review');
});
test('rejects wrong tenant before writes',async()=>{
 await assert.rejects(route({payload:'{}'},{},async(url,opts)=>{assert.equal(opts.method,'GET');return Response.json({organization:{id:'other'}})}));
});
test('review identifies a failed request without saving credentials or response text',async()=>{
 const env={...setup(),CRM_DELIVERY_ENABLED:'true',CRM_API_KEY:'sensitive'};
 await submit(sample,env);
 await drain(env,(row,e)=>route(row,e,async()=>new Response('private body',{status:401})));
 const result=env.db.prepare('SELECT * FROM delivery_checks').get();
 assert.equal(result.stage,'identity');
 assert.equal(result.http_status,401);
 assert.equal(result.id,sample.id);
 assert.doesNotMatch(JSON.stringify(result),/sensitive|private body|example.invalid/);
 assert.equal(env.db.prepare('SELECT state FROM receipts').get().state,'review');
});
test('Cloudflare manual redirects never forward authorization or continue delivery',async()=>{
 let calls=0;
 await assert.rejects(route({payload:'{}'},{CRM_API_KEY:'fixture'},async(url,init)=>{
   calls++;
   assert.equal(init.redirect,'manual');
   return Response.redirect('https://example.invalid/',302);
 }),/Reconcile/);
 assert.equal(calls,1);
});
import {monitor,overview,reconcile} from './monitor.mjs';
test('owner report rejects signed-out reads',async()=>{
 assert.equal((await worker.fetch(new Request('https://cascadia-living-nubobot.johnson-bryce.workers.dev/api/operations'),{})).status,403);
});
test('receipt checks catch missing, duplicate, stale or reassigned work',()=>{
 const rows=[{id:'1',contact:'c',note:'note'}],records=[{data:{reference:'1',contact:[{id:'c'}],evidence_ref:'note',owner_ref:'owner',status:'open'}}];
 const t={title:'Review Cascadia inquiry — 1',description:'note',assigned_to:'owner',status:'pending'};
 assert.equal(reconcile(rows,records,[t]).unacknowledged,1);
 for(const tasks of [[],[t,t],[{...t,assigned_to:'other'}],[{...t,status:'completed'}]])assert.equal(reconcile(rows,records,tasks).mismatches,1);
 records[0].data.status='resolved';
 assert.equal(reconcile(rows,records,[{...t,status:'completed'}]).mismatches,0);
});
test('failed monitoring records no sensitive content and limits retries',async()=>{
 const env={...setup(),CRM_API_KEY:'fixture',CRM_DELIVERY_ENABLED:'true'};
 let calls=0;const send=async()=>{calls++;return new Response('sensitive',{status:401})};
 await monitor(env,null,send);await monitor(env,null,send);
 const summary=await overview(env.INTAKE);
 assert.equal(calls,1);assert.equal(summary.attentionRequired,true);
 assert.equal(summary.crm.stage,'identity');assert.doesNotMatch(JSON.stringify(summary),/sensitive|fixture/);
});
