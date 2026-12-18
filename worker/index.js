const sources=['direct','friends','x','discord','reddit','share','search','instagram','other','monkeytype'];
const devices=['small','medium','large'];
const timings=['load_ms','fcp','lcp','build_ms'];
const actions=['files','paste','made','failed','play','end_play','card','png','mp4','zip','export_error','account','copied','theme'];
const fields=['seconds',...timings,...actions];
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json',jpg:'image/jpeg',png:'image/png',aac:'audio/aac',txt:'text/plain; charset=utf-8'};
function reply(body,status=200,ext='txt',cache='private, no-store'){
 return new Response(body,{status,headers:{'content-type':types[ext],'cache-control':cache,'x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY','cross-origin-resource-policy':ext==='jpg'?'cross-origin':'same-origin','x-robots-tag':'noindex'}});
}
async function sign(token,secret){
 const b=new TextEncoder();
 const key=await crypto.subtle.importKey('raw',b.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',key,b.encode(token)))));
}
const insert='INSERT INTO visits(id,visitor,started,seen,source,device,'+fields.join(',')+') VALUES('+Array(6+fields.length).fill('?').join(',')+') ON CONFLICT(id) DO UPDATE SET seen=max(seen,excluded.seen),'+fields.map(k=>k+'=max('+k+',excluded.'+k+')').join(',');
async function record(req,env,now){
 const h=req.headers;
 if(req.method!=='POST'||h.get('origin')!==new URL(req.url).origin||h.get('content-type')!=='application/json'||!(Number(h.get('content-length'))<=1400)||!h.has('content-length'))return reply('',403);
 if(h.get('sec-gpc')==='1'||h.get('dnt')==='1')return reply(null,204);
 const data=await req.json().catch(()=>null);
 if(!data||!Array.isArray(data.values)||data.values.length!==fields.length||!sources.includes(data.source)||!devices.includes(data.device))return reply('',400);
 const {id,visitor,token,started,values}=data;
 const validId=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/.test(v);
 if(!validId(id)||!validId(visitor)||!Number.isSafeInteger(started)||started<now-86400||started>now+10||token!==await sign(id+':'+started,env.VISIT_KEY))return reply('',403);
 if(values.some((v,i)=>!Number.isSafeInteger(v)||v<0||v>(i===0?86400:i<=4?600000:500)))return reply('',400);
 values[0]=Math.min(values[0],Math.max(0,now-started+2));
 const statements=[env.DB.prepare(insert).bind(id,visitor,started,now,data.source,data.device,...values)];
 if(Math.random()<.03)statements.push(env.DB.prepare('DELETE FROM visits WHERE id IN (SELECT id FROM visits WHERE started < ? LIMIT 500)').bind(now-90*86400));
 await env.DB.batch(statements);
 return reply(null,204);
}
async function report(env,now,days){
 const step=days===1?3600:86400, first=Math.floor(now/step)-(days===1?24:days)+1;
 const query=sql=>env.DB.prepare(sql).bind(first*step);
 const totals='count(*) visits,count(distinct visitor) people,coalesce(sum(seconds),0) duration,count(case when made>0 then 1 end) creators,count(case when png+mp4+zip>0 then 1 end) exports';
 const sums=actions.map(k=>'coalesce(sum('+k+'),0) '+k).join(',');
 const grouped=key=>query('SELECT '+key+', '+totals+' FROM visits WHERE started>=? GROUP BY 1 ORDER BY visits DESC');
 const result=await env.DB.batch([
  query('SELECT '+totals+', '+sums+',count(distinct case when made>0 then visitor end) users,count(case when files+paste>0 then 1 end) imports,count(case when play>0 then 1 end) players FROM visits WHERE started>=?'),
  env.DB.prepare('SELECT count(distinct visitor) recent FROM visits WHERE seen>=?').bind(now-60),
  grouped('source'),grouped('device'),grouped('CAST(started/'+step+' AS INTEGER) AS slot'),
  ...timings.map(k=>query('WITH ranked AS (SELECT '+k+' ms, row_number() OVER (ORDER BY '+k+') r, count(*) OVER () n FROM visits WHERE started>=? AND '+k+'>0) SELECT count(*) samples,round(avg(case when r in ((n+1)/2,(n+2)/2) then ms end)) median,max(case when r=(3*n+3)/4 then ms end) p75 FROM ranked'))
 ]);
 const [tot,recent,source,device,chart,...times]=result.map(x=>x.results);
 return reply(JSON.stringify({first,step,now,...tot[0],...recent[0],source,device,chart,times:times.map(x=>x[0])}),200,'json');
}
const login='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wrapped analytics</title><style>body{background:#27292c;color:#e6e3d5;font:16px/1.6 monospace;display:grid;place-items:center;height:90vh;margin:0 24px}a{display:inline-block;color:#e2b714}h1{letter-spacing:-2px;font-size:clamp(28px,5vw,46px)}img{width:45px}</style><main><img src="/favicon.png" alt=""><h1>Wrapped analytics</h1><p>This dashboard is private to the site owner.</p><a target="_top" href="/signin-with-chatgpt?return_to=%2Fanalytics">Sign in with ChatGPT</a></main>';
export default {async fetch(req,env){
 const url=new URL(req.url), path=url.pathname, now=Math.floor(Date.now()/1000);
 if(path==='/measure')return record(req,env,now);
 if(!['GET','HEAD'].includes(req.method))return reply('',405);
 if(path==='/analytics'||path==='/analytics/'||path==='/analytics/data'){
  const id=req.headers.get('oai-authenticated-user-id'), email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  if(!id||!email)return path==='/analytics/data'?reply('',401):reply(login,200,'html');
  if(!env.OWNER_EMAIL||email!==env.OWNER_EMAIL)return reply('Only the site owner can view analytics.',403);
  if(path!=='/analytics/data')return reply(dashboard,200,'html');
  const n=Number(url.searchParams.get('days'));
  return report(env,now,[1,7,30,90].includes(n)?n:7);
 }
 if(path==='/pulse.js'){
  const id=crypto.randomUUID(),token=await sign(id+':'+now,env.VISIT_KEY);
  return reply(pulse.replace('/*ticket*/',JSON.stringify({id,started:now,token,actions,fields})),200,'js');
 }
 const name=path==='/'?'/index.html':path;
 if(!Object.hasOwn(files,name))return reply('Not found',404);
 const ext=name.split('.').pop();
 let body=files[name];
 if(req.method==='HEAD')body=null;
 else if(['jpg','png','aac'].includes(ext))body=Uint8Array.from(atob(body),c=>c.charCodeAt(0));
 return reply(body,200,ext,ext==='html'?'no-cache':'public, max-age=86400');
}};
