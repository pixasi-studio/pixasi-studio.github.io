const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
};
const json = (data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const now=()=>new Date().toISOString();

function provider(name,status,reason,officialUrl){
  return {provider:name,status,remaining:null,reset_at:null,source_timestamp:null,checked_at:now(),reason,official_url:officialUrl};
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(url.pathname==="/api/health"&&request.method==="GET")return json({ok:true,service:"AI Usage Tracker 3.0",time:now(),refresh_interval_seconds:300});
  if(url.pathname==="/api/usage"&&request.method==="GET"){
   // No supported public OAuth/API endpoint currently exposes these subscription quota balances.
   // Do not reuse old Mac snapshots or present them as current cloud data.
   return json({
    version:"3.0",
    checked_at:now(),
    refresh_interval_seconds:300,
    mode:"official_sources_only",
    providers:[
     provider("Antigravity","unavailable","Google documents quota inspection through the signed-in Antigravity CLI or app. No supported public API for third-party cloud polling is documented.", "https://antigravity.google/docs/cli/commands/usage/"),
     provider("Gemini Apps","unavailable","Google exposes subscription usage limits in Gemini app settings and notifications, but does not document a public API for reading a personal subscription quota.", "https://support.google.com/gemini/answer/16275805")
    ],
    notice:"Cloud checks are running, but quota values and reset timestamps are unavailable until the providers offer supported official data access."
   });
  }
  return json({error:"not_found"},404);
 },
 async scheduled(controller,env,ctx){
  // Cloudflare Cron heartbeat only. There is no supported official remote
  // personal-subscription quota endpoint to poll, so this never invents data.
  console.log(JSON.stringify({event:"scheduled_heartbeat",scheduled_at:now(),cron:controller.cron,quota_source:"unavailable"}));
 }
};
