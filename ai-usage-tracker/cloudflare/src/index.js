const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const now=()=>new Date().toISOString();
const unavailable=(name,reason,url)=>({provider:name,status:"unavailable",remaining:null,reset_at:null,source_timestamp:null,captured_at:null,reason,official_url:url});
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(url.pathname==="/api/health"&&request.method==="GET")return json({ok:true,service:"AI Usage Tracker 3.0",time:now(),refresh_interval_seconds:300});
  if(url.pathname==="/api/ingest"&&request.method==="POST"){
   if(!env.INGEST_TOKEN||request.headers.get("Authorization")!==`Bearer ${env.INGEST_TOKEN}`)return json({error:"unauthorized"},401);
   if(!env.DB)return json({error:"database_not_configured"},503);
   let body;try{body=await request.json()}catch{return json({error:"invalid_json"},400)}
   if(!body||!Array.isArray(body.providers)||!body.captured_at)return json({error:"invalid_snapshot"},400);
   const captured=Date.parse(body.captured_at);if(!Number.isFinite(captured)||Math.abs(Date.now()-captured)>15*60*1000)return json({error:"invalid_capture_timestamp"},400);
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO usage_snapshots (captured_at, source, payload_json) VALUES (?, ?, ?)").bind(body.captured_at,"google-cloud-agy",JSON.stringify({...body,id})).run();
   return json({ok:true,id,accepted_at:now(),captured_at:body.captured_at});
  }
  if(url.pathname==="/api/usage"&&request.method==="GET"){
   if(!env.READ_TOKEN||request.headers.get("Authorization")!==`Bearer ${env.READ_TOKEN}`)return json({error:"unauthorized"},401);
   if(!env.DB)return json({version:"3.0",checked_at:now(),providers:[unavailable("Antigravity","Cloud database is not configured.","https://antigravity.google/docs/cli/commands/usage/")],notice:"Cloud collector has not been configured."},503);
   const row=await env.DB.prepare("SELECT captured_at,payload_json FROM usage_snapshots ORDER BY id DESC LIMIT 1").first();
   if(!row)return json({version:"3.0",checked_at:now(),refresh_interval_seconds:300,providers:[unavailable("Antigravity","Waiting for the first authenticated cloud collector run.","https://antigravity.google/docs/cli/commands/usage/")],notice:"No collector snapshot has been received yet."});
   let payload;try{payload=JSON.parse(row.payload_json)}catch{return json({error:"stored_snapshot_invalid"},500)}
   const age=Math.max(0,Date.now()-Date.parse(row.captured_at));
   const stale=age>10*60*1000;
   const providers=(payload.providers||[]).map(p=>({...p,status:stale&&p.status==="live"?"stale":p.status,stale}));
   return json({...payload,providers,version:"3.0",checked_at:now(),captured_at:row.captured_at,age_seconds:Math.floor(age),stale,refresh_interval_seconds:300,notice:stale?"Last collector snapshot is stale. Values are shown with their original capture timestamp.":"Latest collector snapshot received. Values retain the collector capture timestamp."});
  }
  if(url.pathname==="/api/history"&&request.method==="GET"){
   if(!env.READ_TOKEN||request.headers.get("Authorization")!==`Bearer ${env.READ_TOKEN}`)return json({error:"unauthorized"},401);
   if(!env.DB)return json({items:[]},503);
   const rows=await env.DB.prepare("SELECT captured_at,payload_json FROM usage_snapshots ORDER BY id DESC LIMIT 100").all();
   return json({items:(rows.results||[]).map(r=>({captured_at:r.captured_at,payload:JSON.parse(r.payload_json)}))});
  }
  return json({error:"not_found"},404);
 },
 async scheduled(controller,env,ctx){
  console.log(JSON.stringify({event:"scheduled_heartbeat",scheduled_at:now(),cron:controller.cron,collector:"external-google-cloud-vm"}));
 }
};