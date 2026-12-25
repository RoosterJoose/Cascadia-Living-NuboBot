// Read only. Store aggregate results, never CRM payloads or credentials.
export function reconcile(rows,records,tasks){
 let mismatches=0,open=0,unacknowledged=0;
 for(const row of rows){
  const matches=records.filter(r=>r.data?.reference===row.id);
  const data=matches[0]?.data;
  const review=tasks.filter(t=>t.title==='Review Cascadia inquiry — '+row.id);
  const contacts=Array.isArray(data?.contact)?data.contact:[data?.contact];
  if(matches.length!==1||contacts.length!==1||contacts[0]?.id!==row.contact||
     data?.evidence_ref!==row.note||!data?.owner_ref||review.length!==1||
     review[0].assigned_to!==data.owner_ref||!review[0].verified||
     review[0].description!==row.note){
   mismatches++;continue;
  }
  if(!['resolved','declined','duplicate'].includes(data.status)){
   open++;
   if(!data.acknowledged_at&&!data.responded_at)unacknowledged++;

  }
 }
 return {checkedReceipts:rows.length,mismatches,open,unacknowledged};
}
export async function monitor(env,hash,send=fetch){
 const db=env.INTAKE;
 const previous=await db.prepare('SELECT checked,report FROM operations_snapshot WHERE slot=1').first();
 if(previous&&JSON.parse(previous.report).source==='runs'&&Date.now()-Date.parse(previous.checked)<14.5*60000)return;
 const checked=new Date().toISOString();
 let stage='configuration',report;
 try{
  if(!env.CRM_API_KEY||env.CRM_DELIVERY_ENABLED!=='true')throw Error();
  async function get(label,path){
   stage=label;
   const response=await send('https://app.automatenexuscrm.com/functions/v1/api'+path,{headers:{Authorization:'Bearer '+env.CRM_API_KEY,Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(8000)});
   if(!response.ok)throw Error();
   return response.json();
  }
  const me=await get('identity','/me');
  if(await hash(me.organization.id)!=='0196a4744789c499dbc0966b44f917fa61762641bff928f0c32e3057908f99d2')throw Error();
  const roster=await get('workflows','/workflows');
  const active=roster.data.filter(w=>w.is_active);
  if(roster.data.length!==52||roster.pagination?.has_more||await hash(active.map(w=>w.id).sort().join(','))!=='f7b95801c85ff5840da202431633c18b0c20cef7ab6d20d329b0aab58a64eaf3')throw Error();
  const workspace=active[0].workspace_id;
  if(!workspace||await hash(workspace)!=='a0bafa6ccf73db5fad803a1e7d4ac3169a78bec303f06127c4405afe264ff213'||active.some(w=>w.workspace_id!==workspace))throw Error();
  async function pages(label,path){
   let all=[];
   for(let i=0;i<10;i++){
    const page=await get(label,path+'limit=100&offset='+all.length);
    all.push(...page.data);
    if(new Set(all.map(x=>x.id)).size!==all.length)throw Error();
    const total=page.total??page.pagination?.total;
    const more=page.has_more??page.pagination?.has_more;
    if(more===false||(more==null&&page.data.length<100)){
     if(total!=null&&total!==all.length)throw Error();
     return all;
    }
   }
   throw Error();
  }
  const rows=await db.prepare("SELECT id,contact,note FROM receipts WHERE state='accepted' ORDER BY updated DESC LIMIT 100").all();
  const records=await pages('receipts','/objects/inquiry_receipts/records?workspace_id='+encodeURIComponent(workspace)+'&');
  const listeners=active.filter(w=>(w.trigger?.type??w.trigger)==='custom_event');
  if(listeners.length!==1)throw Error();
  const path='/workflows/'+listeners[0].id;
  const workflow=await get('listener',path);
  const owner=workflow.steps.find(s=>s.id==='review')?.config.assigned_to;
  if(!owner||workflow.version!==4||workflow.workspace_id!==workspace)throw Error();
  const tasks=[];
  let cursor='';
  for(let i=0;i<10;i++){
   const page=await get('runs',path+'/runs?limit=50&tests=exclude'+cursor);
   for(const run of page.runs){
    if(run.is_test)continue;
    const step=id=>run.steps?.find(s=>s.step_id===id)?.output;
    const id=step('submission')?.operand;
    if(!id)continue;
    const action=step('review');
    tasks.push({title:'Review Cascadia inquiry — '+id,description:step('note')?.operand,assigned_to:owner,
      verified:!!(run.status==='completed'&&action?.ok&&action.task_id&&action.contact_id===run.record_id&&
       action.title==='Review Cascadia inquiry — '+id&&step('alert')?.told===1&&rows.results.some(r=>r.id===id&&r.contact===run.record_id))});
   }
   if(!page.next_before)break;
   if(i===9)throw Error();
   cursor='&before='+encodeURIComponent(page.next_before);
  }
  const summary=reconcile(rows.results,records,tasks);
  report={status:summary.mismatches?'review':'matched',active:active.length,...summary};
 }catch{report={status:'incomplete',stage}}
 await db.prepare('INSERT OR REPLACE INTO operations_snapshot(slot,checked,report) VALUES(1,?,?)').bind(checked,JSON.stringify({...report,source:"runs"})).run();
}
export async function overview(db){
 const row=await db.prepare('SELECT checked,report FROM operations_snapshot WHERE slot=1').first();
 const issues=await db.prepare('SELECT count(*) AS n FROM intake_exceptions_v1').first();
 const stale=!row||Date.now()-Date.parse(row.checked)>20*60000;
 const crm=row?JSON.parse(row.report):{status:'waiting'};
 return {attentionRequired:stale||issues.n>0||crm.status!=='matched'||crm.open>0,queueExceptions:issues.n,stale,lastCheckUTC:row?.checked??null,crm};
}
