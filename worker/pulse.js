(({id,started,token,actions,fields})=>{
 const pref=document.getElementById('tracking'), offKey='wrapped-opt-out', key='wrapped-browser';
 const locked=navigator.globalPrivacyControl||navigator.doNotTrack==='1';
 let off=locked;
 try{off=off||localStorage.getItem(offKey)==='yes'}catch{}
 function label(){pref.disabled=!!locked;pref.textContent=locked?'Off via browser settings':off?'Turn on analytics':'Turn off analytics'}
 label();
 pref.onclick=()=>{
  if(locked)return;
  off=!off;
  try{localStorage.setItem(offKey,off?'yes':'no');if(off)localStorage.removeItem(key)}catch{}
  label();if(!off)start()
 };
 let initialized=false;
 function start(){
  if(initialized||off)return;
  initialized=true;
  let visitor=crypto.randomUUID();
  try{
   const v=JSON.parse(localStorage.getItem(key));
   if(v?.expires>Date.now()&&/^[a-f0-9-]{36}$/.test(v.id))visitor=v.id;
   else localStorage.setItem(key,JSON.stringify({id:visitor,expires:Date.now()+30*86400000}));
  }catch{}
  let source=new URLSearchParams(location.search).get('src');
  if(!['x','discord','reddit','friends','share','instagram'].includes(source)){
   source='direct';
   if(document.referrer){
    const host=new URL(document.referrer).hostname;
    const matches={x:['x.com','twitter.com','t.co'],discord:['discord.com','discord.gg'],reddit:['reddit.com'],search:['google.com','bing.com','duckduckgo.com'],instagram:['instagram.com'],monkeytype:['monkeytype.com']};
    if(host!==location.hostname)source=Object.keys(matches).find(k=>matches[k].some(h=>host===h||host.endsWith('.'+h)))||'other'
   }
  }
  const device=innerWidth<600?'small':innerWidth<1024?'medium':'large';
  const counts=Object.fromEntries(fields.map(k=>[k,0]));
  let last=performance.now(),interaction=last,elapsed=0,visible=!document.hidden&&document.hasFocus(),timer,previous='',began=0;
  function tick(){
   const now=performance.now();
   if(visible&&!off)elapsed+=Math.max(0,Math.min(16000,(typeof playing!=='undefined'&&playing?now:Math.min(now,interaction+60000))-last));
   last=now;counts.seconds=Math.min(86400,Math.round(elapsed/1000));
  }
  function send(){
   clearTimeout(timer); if(off||document.prerendering)return;
   tick();
   const values=fields.map(k=>counts[k]);
   if(previous===values.join())return;
   previous=values.join();
   const body=JSON.stringify({id,visitor,started,token,device,source,values});
   fetch('/measure',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)previous=''}).catch(()=>{previous=''});
  }
  function soon(){clearTimeout(timer);timer=setTimeout(send,350)}
  function metric(k,n){if(n>0&&n<600000)counts[k]=Math.max(1,Math.round(n))}
  function event(k){
   if(off||!actions.includes(k))return;
   counts[k]=Math.min(500,counts[k]+1);
   if(k==='paste'||k==='files')began=performance.now();
   if(k==='made'&&began&&!counts.build_ms)metric('build_ms',performance.now()-began);
   soon()
  }
  addEventListener('wrapped-action',e=>event(e.detail));
  document.addEventListener('click',e=>{if(e.target.closest('a[href^="https://monkeytype.com/account"]')){event('account');send()}});
  document.getElementById('theme').addEventListener('change',()=>event('theme'));
  for(const k of ['pointerdown','keydown','scroll','touchstart'])addEventListener(k,()=>{tick();interaction=last},{passive:true});
  for(const k of ['focus','blur','visibilitychange','pageshow','pagehide'])addEventListener(k,()=>{
   tick();visible=k!=='pagehide'&&!document.hidden&&document.hasFocus();
   if(!visible)send();else{interaction=last;soon()}
  });
  for(const type of ['paint','largest-contentful-paint'])try{
   new PerformanceObserver(list=>{
    for(const e of list.getEntries()){
     if(e.name==='first-contentful-paint')metric('fcp',e.startTime);
     if(type==='largest-contentful-paint')metric('lcp',e.startTime)
    }soon()
   }).observe({type,buffered:true})
  }catch{}
  function loadTiming(){setTimeout(()=>{metric('load_ms',performance.getEntriesByType('navigation')[0]?.loadEventEnd);soon()},0)}
  if(document.readyState==='complete')loadTiming();else addEventListener('load',loadTiming);
  setInterval(()=>{if(visible&&!off)send()},15000);
  document.addEventListener('prerenderingchange',soon);soon()
 }
 start()
})(/*ticket*/);
