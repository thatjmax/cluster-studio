/* ---------- kiosk: the cluster on the 8.8" screen ---------- */
async function kiosk(){
 document.body.className='kiosk';const host=$('#kscreen');let kc=null,ver=-1,prof=-2,up=null,snap={},sub='',es2=null;
 const kt=$('#ktest');let tst='';const fitK=()=>{const s=Math.min(innerWidth/1920,innerHeight/480),tr=`translate(${(innerWidth-1920*s)/2}px,${(innerHeight-480*s)/2}px) scale(${s})`;host.style.transform=tr;kt.style.transform=tr};addEventListener('resize',fitK);fitK();
 async function load(){try{kc=norm(await(await fetch('/api/activeconfig',{cache:'no-store'})).json())}catch(e){kc=kc||fresh()}prof=-2;const k=allProps(kc).join(',');if(k!=sub){sub=k;es2&&es2.close();es2=new EventSource('/api/stream?p='+encodeURIComponent(k));es2.onmessage=onMsg;es2.onerror=()=>{}  /* keep showing the last values; the stream reconnects by itself */}}
 function onMsg(e){snap=JSON.parse(e.data);if(snap._CfgVer!=ver){ver=snap._CfgVer;load()}}
 function idle(){const d=(kc&&kc.Profiles.find(p=>/default/i.test(p.Game))||{Dash:theme('#ff3b30')}).Dash;host.style.background=d.bg;host.innerHTML=`<div class="idle"><b id="clk"></b><span>Waiting for a game…</span></div>`;up=()=>{const c=$('#clk');if(c)c.textContent=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}}
 await load();
 let kpage=-1,ktT=0,kAsleep=false;const ksl=document.createElement('div');ksl.style.cssText='position:fixed;inset:0;background:#000;opacity:0;transition:opacity 2s;pointer-events:none;z-index:99';document.body.appendChild(ksl);const ktoast=document.createElement('div');ktoast.className='ktoast';ktoast.style.opacity=0;
 (function loop(now){const want=kc&&(snap._Running||snap._Sim)&&snap._Profile>=0&&snap._Profile<kc.Profiles.length?snap._Profile:-1;
  const pgi=want<0?0:(((snap._Page||0)%kc.Profiles[want].Dash.pages.length)+kc.Profiles[want].Dash.pages.length)%kc.Profiles[want].Dash.pages.length;
  if(want!=prof||pgi!=kpage){const pageOnly=want==prof&&want>=0;prof=want;kpage=pgi;if(want<0)idle();else{up=buildDash(host,kc.Profiles[want],false,pgi);host.appendChild(ktoast);if(pageOnly){ktoast.textContent=kc.Profiles[want].Dash.pages[pgi].name;ktT=now}}}
  ktoast.style.opacity=now-ktT<1100?1:0;
  const want2=snap._ScreenTest||'';if(want2!=tst){tst=want2;kt.innerHTML=testPattern(tst)}
  const sm=kc&&+kc.ScreenSleepMinutes||0,asleep=want<0&&sm>0&&(snap._IdleSec||0)>=sm*60;if(asleep!=kAsleep){kAsleep=asleep;ksl.style.opacity=asleep?1:0}
  up&&up(snap,Math.floor(now*(kc?kc.FlashHz:8)*2/1000)%2==0);requestAnimationFrame(loop)})(performance.now());
}

function testPattern(m){
 if(m=='bars')return'<div class="tp-bars">'+['#fff','#ffd60a','#00c7be','#30d158','#bf5af2','#ff3b30','#0a84ff','#000'].map(c=>`<i style="background:${c}"></i>`).join('')+'</div>';
 if(m=='grid')return'<div class="tp-grid"><span style="left:14px;top:14px">↖ 0,0</span><span style="right:14px;bottom:14px">1920,480 ↘</span><span style="left:50%;top:50%;transform:translate(-50%,-50%)">1920 × 480</span></div>';
 if(m=='white')return'<div style="position:absolute;inset:0;background:#fff"></div>';
 if(m=='id')return'<div class="tp-id"><div>Cluster screen<small>Connected to Cluster Studio ✓</small></div></div>';
 return'';
}
