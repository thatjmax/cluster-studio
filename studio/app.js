/* ---------- icons ---------- */
const IC={free:'<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',grid:'<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5M4 18v2h16v-2"/>',download:'<path d="M12 4v12M7 11l5 5 5-5M4 18v2h16v-2"/>',game:'<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r="1"/><circle cx="18" cy="13.5" r="1"/>',search2:'',swap:'<path d="M4 9h14l-4-4M20 15H6l4 4"/>',minus:'<path d="M5 12h14"/>',screen:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 14h4M15 10v4"/>',ring:'<rect x="2.5" y="5" width="19" height="14" rx="3.5" stroke-dasharray="2.6 2.2"/><rect x="6.5" y="9" width="11" height="6" rx="1"/>',device:'<path d="M4 7h9M17 7h3M4 17h4M12 17h8"/><circle cx="15" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13h10l1-13"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
 front:'<rect x="9" y="9" width="11" height="11" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4"/>',back:'<rect x="4" y="4" width="11" height="11" rx="2" fill="currentColor" fill-opacity=".25"/><path d="M15 9h4a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-4"/>',
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>',play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="3.2"/>',
 search:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',chev:'<path d="m6 9 6 6 6-6"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',io:'<path d="M12 3v12M7 8l5-5 5 5M5 21h14"/>',keys:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
 launch:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',data:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',hand:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-7a1.5 1.5 0 0 1 3 0V12M14 11.5V6.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.2L3 15.5a1.6 1.6 0 0 1 2.4-2L8 15"/>',
 effects:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',layout:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',check:'<path d="m5 12 5 5 9-10"/>'};
const icon=(n,c='ic')=>`<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const wicon=t=>`<svg viewBox="0 0 44 28" aria-hidden="true">${ICON[t]}</svg>`;


/* ---------- state ---------- */
const SW=['#ffffff','#ff3b30','#ff9500','#ffd60a','#30d158','#00c7be','#0a84ff','#bf5af2'];
let cfg,cur=0,curPage=0,mode='screen',selZ=-1,hist=[],fut=[],last='',saved='',dashUp=()=>{},playing=true,T0=0,Tp=0,testPat=false,hovW=null,brush='new';
let LIVE=false,live=null,es=null,subKey='',pvT=0,simBusy=false,lastSim=0,lastStx='';
const P_=()=>cfg.Profiles[cur];
const PG_=()=>{const ps=P_().Dash.pages;curPage=Math.max(0,Math.min(curPage,ps.length-1));return ps[curPage]};
const WS_=()=>PG_().widgets;
const W_=()=>WS_().find(w=>w.id==selW);
const Z_=()=>P_().Zones[selZ];

function commit(){syncAuto();const s=JSON.stringify(cfg);if(s==last)return;hist.push(last);if(hist.length>100)hist.shift();fut=[];last=s;persist()}
let asT=0,saving=false,gameMode=false,wasOpen=false,appInfo=null;
// Edit: the cluster and ring show the design you're working on, with demo data. Game: they follow SimHub and the saved setup.
function setGameMode(on,why){if(!LIVE)return;gameMode=on;const sw=$('#gmSw');if(sw){sw.hidden=false;sw.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.gm=='game')==on))}
 if(on){clearTimeout(pvT);fetch('/api/preview/stop',{method:'POST',body:''}).catch(()=>{});toast(why||'Game mode: the cluster and ring follow SimHub and your saved setup')}else{pushPreview();toast('Edit mode: the cluster and ring show what you\'re designing')}status()}
// version and updates, from the Cluster Studio app
// updates come from the plugin itself: the page swaps in at once, a new plugin takes over at the next SimHub start
let updInfo=null,updBusy=false;
// Updates and the tray belong to the Cluster Studio app (C:\ClusterStudio, port 34600), reached through the plugin.
// Without the app (older installs), the plugin updates itself as before.
let comp=null,compSet=null;
const cpost=(p,b)=>fetch('/api/companion'+p,{method:'POST',body:JSON.stringify(b||{})}).then(r=>r.json());
async function checkUpdate(quiet,force){if(!LIVE)return;updInfo=Object.assign({},updInfo,{checking:true});if(mode=='device')renderSide();
 try{const c=await fetch('/api/companion/api/_host/status',{cache:'no-store'}).then(r=>r.json());
  if(c&&!c.missing){comp=c;if(force)await cpost('/api/_host/update/check');const c2=force?await fetch('/api/companion/api/_host/status',{cache:'no-store'}).then(r=>r.json()):c;comp=c2;
   compSet=await fetch('/api/companion/api/settings',{cache:'no-store'}).then(r=>r.json()).catch(()=>compSet);
   const up=c2.update||{},av=up.available;updInfo={app:true,plugin:(dev&&dev.fullVersion)||(dev&&dev.version),page:(dev&&dev.page),appVersion:c2.version,latest:up.latest,available:!!av,availVer:av&&av.version,installing:up.installing,error:up.error,summary:up.summary};
   const b=$('#updBtn');if(b){b.hidden=!av;if(av){b.textContent='Update to '+av.version;b.title='Installs through the Cluster Studio app (it waits if a game is running).'}}
   if(!quiet)toast(up.error||up.summary||'Checked');if(mode=='device'&&!document.activeElement?.closest('#side'))renderSide();return}}catch(e){}
 comp=null;
 fetch('/api/update',{cache:'no-store'}).then(r=>r.json()).then(j=>{updInfo=j;const b=$('#updBtn');if(b){b.hidden=!j.available;b.textContent='Update to '+j.latest;b.title='Updates Cluster Studio from GitHub. No installer: your setup stays as it is.'}
  if(!quiet)toast(j.error||(j.available?'Update '+j.latest+' is available':'Up to date'));if(mode=='device'&&!document.activeElement?.closest('#side'))renderSide()}).catch(()=>{updInfo={error:'SimHub isn\'t answering'};if(!quiet)toast('SimHub isn\'t answering')})}
function updDone(j){updBusy=false;toast(j.message||'Done');updInfo=Object.assign({},updInfo,{available:false,staged:j.restart?(updInfo&&updInfo.latest)||'new':updInfo&&updInfo.staged,last:j.message});$('#updBtn').hidden=true;
 if(j.pageNow)setTimeout(()=>location.reload(),1600);else render()}
function runUpdate(){if(updBusy)return;updBusy=true;const b=$('#updBtn');b.textContent='Updating…';
 if(comp){cpost('/api/_host/update/install').then(()=>{updBusy=false;b.hidden=true;toast('Installing the update. Cluster Studio restarts in a moment; restart SimHub when the tray asks.')}).catch(()=>{updBusy=false;toast('The Cluster Studio app isn\'t answering')});return}
 toast('Downloading the update…');
 fetch('/api/update/apply',{method:'POST',body:'{}'}).then(r=>r.json()).then(updDone).catch(()=>{updBusy=false;toast('Update failed: SimHub isn\'t answering')})}
function pickUpdate(){const inp=document.createElement('input');inp.type='file';inp.accept='.zip,.html,.dll';inp.onchange=()=>{const f=inp.files[0];if(!f)return;const rd=new FileReader();
 rd.onload=()=>{toast('Installing '+f.name+'…');fetch('/api/update/file',{method:'POST',body:JSON.stringify({name:f.name,data:String(rd.result).split(',')[1]||''})}).then(r=>r.json()).then(updDone).catch(()=>toast('Couldn\'t send the file to SimHub'))};rd.readAsDataURL(f)};inp.click()}
function appCard(d){if(!LIVE)return'';const u=updInfo||{},pl=(d&&(d.fullVersion||d.version))||u.plugin||'?',pgv=(d&&d.page)||u.page||'?',staged=(d&&d.staged)||u.staged;
 if(u.app){const s=compSet||{};const st=u.available?'warn':u.error?'bad':'ok',sub=u.installing?'Installing an update…':u.available?`Update ${esc(u.availVer)} is ready`:u.error?esc(u.error):'Up to date';
  return devCard('app',DEVSVG.sh,'Cluster Studio',st,sub,`<div class="kv"><span>App</span><b>v${esc(u.appVersion||'?')}</b><span>Plugin</span><b>v${esc(pl)}</b>${u.latest?`<span>Latest</span><b>v${esc(u.latest)}</b>`:''}</div>
   <div class="acts" style="display:grid;gap:6px">${u.available?`<button class="pri" data-upd="run">Install update ${esc(u.availVer)}</button>`:''}<button class="btn" data-upd="check">Check for updates</button><button class="btn" data-upd="pc">Status and setup page</button></div>
   <div style="margin-top:10px">${tog('c.tray',s.tray!==false,'Tray icon')}${tog('c.notifyUpdate',s.notifyUpdate!==false,'Notify: update out')}${tog('c.notifyFinish',s.notifyFinish!==false,'Notify: installed')}</div>
   <p class="p" style="margin-top:8px">Updates install by themselves when no game is running. When the plugin changes, the tray asks you to restart SimHub.</p>`)}
 const st=u.available?'warn':u.error?'bad':staged?'warn':'ok',sub=staged?`Restart SimHub to finish ${esc(staged)}`:u.checking?'Checking for updates…':u.available?`Update ${esc(u.latest)} is ready`:u.error?esc(u.error):u.latest?'Up to date':`Version ${esc(pgv)}`;
 return devCard('app',DEVSVG.sh,'Cluster Studio',st,sub,`<div class="kv"><span>Page</span><b>v${esc(pgv)}</b><span>Plugin</span><b>v${esc(pl)}</b>${u.latest?`<span>Latest</span><b>v${esc(u.latest)}</b>`:''}${d&&d.browser?`<span>Cluster window</span><b>${esc(/chrome/i.test(d.browser)?'Chrome':'Edge')}</b>`:''}</div>
  <div class="acts" style="display:grid;gap:6px">${u.available?`<button class="pri" data-upd="run">Update to ${esc(u.latest)}</button>`:''}<button class="btn" data-upd="check">Check for updates</button><button class="btn" data-upd="file">Install from file…</button></div>
  <p class="p" style="margin-top:8px">Install the Cluster Studio app (Cluster-Studio-Setup.exe from the GitHub releases) for a tray icon and automatic updates.</p>`)}
function persist(){try{localStorage.setItem('clusterstudio',last);localStorage.setItem('clusterstudio_dirty',LIVE&&last!=saved?'1':'')}catch(e){}$('#save').dataset.dirty=last!=saved;
 if(LIVE&&last!=saved){clearTimeout(asT);asT=setTimeout(autoSave,800)}$('#undo').disabled=!hist.length;$('#redo').disabled=!fut.length;pushPreview();resubscribe()}
function undo(){if(!hist.length)return;fut.push(last);last=hist.pop();cfg=JSON.parse(last);cur=Math.min(cur,cfg.Profiles.length-1);persist();render();toast('Undone')}
function redo(){if(!fut.length)return;hist.push(last);last=fut.pop();cfg=JSON.parse(last);cur=Math.min(cur,cfg.Profiles.length-1);persist();render();toast('Redone')}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),1600)}

/* ---------- binding: data-b="w.color" (w widget, th theme, p profile, z zone, g global) ---------- */
function root(r){return{el:EL_(),w:W_(),th:P_().Dash,fx:P_().Dash.fx,fo:P_().Dash.fxo,pg:PG_(),p:P_(),z:Z_(),g:cfg}[r]}
function setB(path,v){const k=path.split('.'),o=root(k.shift());if(!o)return;let x=o;while(k.length>1)x=x[k.shift()];x[k[0]]=v}
function getB(path){const k=path.split('.');let x=root(k.shift());for(const s of k){if(x==null)return;x=x[s]}return x}
function conv(el,raw){const t=el.dataset.t;return t=='num'?(raw===''?0:+raw):t=='rgb'?rgb(raw):t=='bool'?raw===true||raw==='true':raw}
function after(full){const z=Z_();if(z&&!(z.Leds&&z.Leds.length)){z.Start=((z.Start%60)+60)%60;z.Length=Math.max(1,Math.min(60,z.Length|0))}cfg.RingOffset=((cfg.RingOffset%60)+60)%60;
 rebuildDash();markZone();renderSide();renderProf();if(full)renderInsp();pushPreview()}

/* ---------- control builders ---------- */
const F=(label,ctl,col)=>`<div class="f${col||ctl.includes('segc wide')?' col':''}">${label?`<span>${label}</span>`:''}${ctl}</div>`;
const tx=(b,v,ph='')=>`<input data-b="${b}" value="${esc(v)}" placeholder="${esc(ph)}">`;
const nm=(b,v,st='any')=>`<input type="number" step="${st}" data-b="${b}" data-t="num" value="${esc(v)}">`;
const seg=(b,v,opts,t='')=>`<div class="segc${opts.length>3?' wide':''}" role="group">${opts.map(([a,l])=>`<button data-b="${b}" data-v="${esc(a)}" ${t?`data-t="${t}"`:''} aria-pressed="${String(a)==String(v)}">${l}</button>`).join('')}</div>`;
const tog=(b,v,l)=>`<button class="tog" data-b="${b}" data-v="${!v}" data-t="bool" aria-pressed="${!!v}">${l}<i></i></button>`;
const swOld=(b,v,rgbMode)=>{const hv=rgbMode?hex(v||[0,0,0]):v||'#ffffff',t=rgbMode?'data-t="rgb"':'';return`<div class="sws">${SW.map(c=>`<button data-b="${b}" data-v="${c}" ${t} style="background:${c}" aria-label="${c}" aria-pressed="${c.toLowerCase()==hv.toLowerCase()}"></button>`).join('')}<input type="color" data-b="${b}" ${t} value="${hv}" title="Custom colour" aria-label="Custom colour"></div>`};
const cp=(b,v,rgbMode,label)=>{const hv=rgbMode?hex(v||[0,0,0]):(v||'#ffffff');return`<button class="cchip" title="${hv.toUpperCase()}" data-cp="${b}" data-rgb="${rgbMode?1:''}" aria-label="${esc(label||'Colour')}: ${hv}"><i style="background:${hv}"></i>${label?`<span>${esc(label)}</span>`:`<small>${hv.toUpperCase()}</small>`}</button>`};
const sw=(b,v,rgbMode)=>cp(b,v,rgbMode);
const PAL=['#ffffff','#c7ccd3','#6b7280','#1f2937','#000000','#ff3b30','#ff6b6b','#ff2d55','#ff2fb3','#bf5af2','#7a5cff','#5e5ce6','#0a84ff','#00b4ff','#00d9ff','#00c7be','#30d158','#a6ff00','#ffd60a','#ffb21e','#ff9500','#ff6e00','#8b5a2b','#05070a'];
function openColor(btn){const b=btn.dataset.cp,rgbMode=!!btn.dataset.rgb,v=getB(b),hv=rgbMode?hex(v||[0,0,0]):(v||'#ffffff'),d=P_().Dash;
 const theme=[d.accent,d.text,d.bg,d.panel,hex(P_().ShiftColor)].filter((c,i,a)=>a.indexOf(c)==i);
 const p=openPop(btn,`<div class="cpal"><h4>Colours</h4><div class="grid">${PAL.map(c=>`<button data-cpv="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${c.toLowerCase()==hv.toLowerCase()}"></button>`).join('')}</div>
  <h4>This profile</h4><div class="grid">${theme.map(c=>`<button data-cpv="${esc(c)}" style="background:${esc(c)}" aria-label="${esc(c)}"></button>`).join('')}</div>
  <div class="hexrow"><input type="color" value="${hv}" aria-label="Pick any colour"><input class="hex" value="${hv.toUpperCase()}" maxlength="7" aria-label="Hex colour"></div></div>`,'cpop');
 p.dataset.target=b;p.dataset.rgb=rgbMode?1:'';const set=c=>{if(!/^#[0-9a-f]{6}$/i.test(c))return;setB(b,rgbMode?rgb(c):c);after(false);p.querySelector('.hex').value=c.toUpperCase();p.querySelector('input[type=color]').value=c.toLowerCase();btn.querySelector('i').style.background=c;const sm=btn.querySelector('small');if(sm)sm.textContent=c.toUpperCase()};
 p.querySelector('input[type=color]').addEventListener('input',e=>set(e.target.value));p.querySelector('.hex').addEventListener('input',e=>{let c=e.target.value.trim();if(c[0]!='#')c='#'+c;set(c)});
 p.addEventListener('click',e=>{const s=e.target.closest('[data-cpv]');if(s){set(s.dataset.cpv);closePop();commit();renderInsp()}});p.addEventListener('change',()=>commit())}
function grad(b,arr,rgbMode){const hx=arr.map(c=>rgbMode?hex(c):c);return`<div class="grad">${hx.map((c,i)=>`<button class="cdot" data-cp="${b}.${i}" data-rgb="${rgbMode?1:''}" style="background:${c}" aria-label="Colour ${i+1}: ${c}"></button>`).join('')}<div class="strip" style="background:linear-gradient(90deg,${hx.length>1?hx.join(','):hx[0]+','+hx[0]})"></div><button class="icon" data-gadd="${b}" data-rgb="${rgbMode?1:''}" aria-label="Add colour" ${arr.length>=5?'disabled':''}>${icon('plus')}</button><button class="icon" data-gdel="${b}" aria-label="Remove colour" ${arr.length<2?'disabled':''}>${icon('x')}</button></div>`}
function lv(p){if(!(LIVE&&live&&live._Running))return'';const v=live[p];return v==null?'<small class="nd">no data</small>':`<small class="lv">${esc(typeof v=='number'?+v.toFixed(2):v)}</small>`}
const pick=(b,v)=>`<button class="pick" data-pick="${b}"><span>${esc(friendly(v))}</span>${lv(v)||`<small>${icon('chev')}</small>`}</button>`;

/* ---------- rendering ---------- */
function render(){renderProf();renderRail();renderGrid();rebuildDash();renderSide();renderInsp();markZone();fit()}
function renderProf(){const p=P_();$('#profBtn').innerHTML=`<i class="dot" style="background:${esc(p.Dash.accent)}"></i>${esc(p.Game.split('|')[0])}<small>${cur+1}/${cfg.Profiles.length}</small>${icon('chev')}`}
function renderRail(){document.querySelectorAll('[data-mode]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.mode==mode);b.innerHTML=icon(b.dataset.mode)+{game:'Game',screen:'Screen',ring:'Ring',effects:'Effects',device:'Devices'}[b.dataset.mode]});
 const s=$('#screen');s.classList.toggle('edit',mode=='screen');s.classList.toggle('ringmode',mode=='ring');s.classList.toggle('devmode',mode=='device');
 $('#hint').textContent=mode=='game'?'Everything for this game: logo, standby screen, animations, race types and Stream Deck':mode=='screen'?'Drag to move · handles to resize · drop gauges from the left':mode=='effects'?'Pick an effect, tune it on the right, press Preview to see it':mode=='ring'?ringHint():LIVE?'Live link to your hardware: test effects, patterns and values':'Devices connect when Cluster Studio runs on the rig'}
/* ---------- free / grid placement (top right of the screen editor) ---------- */
let GRID=(()=>{try{return Object.assign({on:false,size:40},JSON.parse(localStorage.getItem('cs.grid')||'{}'))}catch(e){return{on:false,size:40}}})();
const GSIZES=[10,20,24,30,40,48,60,80,120];
function saveGrid(){try{localStorage.setItem('cs.grid',JSON.stringify(GRID))}catch(e){}}
function renderGrid(){const t=$('#gtool');if(!t)return;t.hidden=mode!='screen';
 t.innerHTML=`<button class="icon" data-grid="free" aria-pressed="${!GRID.on}" title="Free placement (smart guides)" aria-label="Free placement">${icon('free')}</button><button class="icon" data-grid="grid" aria-pressed="${GRID.on}" title="Snap to grid" aria-label="Snap to grid">${icon('grid')}</button>${GRID.on?`<select id="gsize" aria-label="Grid size" title="Grid size">${GSIZES.map(n=>`<option value="${n}" ${n==GRID.size?'selected':''}>${n} px</option>`).join('')}</select>`:''}`;
 const g=$('#guides');const z=GRID.size;g.style.backgroundImage=mode=='screen'&&GRID.on?`linear-gradient(#ffffff38 2px,transparent 2px),linear-gradient(90deg,#ffffff38 2px,transparent 2px)`:'';g.style.backgroundSize=`${z}px ${z}px`}
const gs=v=>Math.round(v/GRID.size)*GRID.size;
function rebuildDash(){dashUp=buildDash($('#screen'),P_(),mode=='screen',curPage);renderPages();if(hovW)$(`.w[data-id="${CSS.escape(hovW)}"]`)?.classList.add('hov');placeTool()}

const FXL=[['pop','Gear pop','Gear number bounces on each shift'],['neon','Neon glow','Glowing text and bars'],['lines','Speed lines','Streaks that build with speed'],['scan','Scanlines','Retro CRT lines'],['vig','Vignette','Darkened corners'],['boot','Start-up sweep','Revs sweep up when the cluster loads']];
let selFx='e:0',prevFx=null;
const EI=()=>selFx.startsWith('e:')?+selFx.slice(2):-1;
const EL_=()=>(P_().Dash.edges||[])[EI()];
const SIDEN={top:'Top',right:'Right',bottom:'Bottom',left:'Left'};
const sideMini=sd=>`<svg class="smini" viewBox="0 0 30 12" aria-hidden="true"><rect x="1" y="1" width="28" height="10" rx="2" fill="none" stroke="#ffffff30"/>${sd.map(x=>({top:'<path d="M3 1.5h24"/>',bottom:'<path d="M3 10.5h24"/>',left:'<path d="M1.5 3v6"/>',right:'<path d="M28.5 3v6"/>'}[x])).join('')}</svg>`;
function syncAuto(){cfg.Profiles.forEach(p=>{if(p.Dash){ensureEdges(p.Dash);p.Zones=(p.Zones||[]).filter(z=>!z.Auto).concat(edgeZones(p))}})}
const rng=(b,v,mn,mx,st,suf)=>`<div class="rng"><input type="range" min="${mn}" max="${mx}" step="${st}" data-b="${b}" data-t="num" value="${v}" aria-label="${esc(b)}"><b data-suf="${esc(suf)}">${v}${esc(suf)}</b></div>`;
function renderSide(){const p=P_(),S=$('#side');
 if(mode=='game'){const q=(S.dataset.q||'');S.innerHTML=`<div class="sec"><h3>Games <span>${cfg.Profiles.length}</span></h3><div class="q" style="margin-bottom:8px"><div>${icon('search')}<input id="gameQ" placeholder="Find a game…" value="${esc(q)}" aria-label="Find a game"></div></div>
  <div class="glist">${cfg.Profiles.map((g,i)=>!q||g.Game.toLowerCase().includes(q)||profName(g).toLowerCase().includes(q)?`<button data-tab="${i}" aria-current="${i==cur}">${g.Dash.logo?`<img src="${esc(g.Dash.logo)}" alt="">`:`<i style="background:${esc(g.Dash.accent)}"></i>`}<span><b>${esc(profName(g))}</b><small>${g.Dash.pages.length} page${g.Dash.pages.length>1?'s':''}${g.Dash.carRules&&g.Dash.carRules.length?' · car rules':''}</small></span></button>`:'').join('')}</div>
  <button class="btn" id="newp" style="width:100%;margin-top:8px">${icon('plus')}New profile</button></div>`;return}
 if(mode=='effects'){const D=p.Dash,fx=D.fx;ensureEdges(D);S.innerHTML=`<div class="sec"><h3>Edge lights <span>${D.edges.length}</span></h3>
  <ul class="fxl">${D.edges.map((L,i)=>`<li><button class="fxc" data-fxsel="e:${i}" aria-current="${selFx=='e:'+i}"><span><b>${esc(L.name)}</b><small>${sideMini(L.sides)} ${L.src=='rpm'?'RPM':esc(friendly(L.prop))}${L.ring?' · ring':''}</small></span></button><button class="tog mini" data-b="th.edges.${i}.on" data-v="${!L.on}" data-t="bool" aria-pressed="${!!L.on}" aria-label="${esc(L.name)} on/off"><i></i></button></li>`).join('')||'<li class="p">No edge lights yet.</li>'}</ul>
  <button class="btn" style="width:100%;margin-top:8px" id="addEdge">${icon('plus')}Add edge light</button></div>
  <div class="sec"><h3>Screen effects</h3><ul class="fxl">${FXL.map(([k,n,dsc])=>`<li><button class="fxc" data-fxsel="${k}" aria-current="${k==selFx}"><span><b>${n}</b><small>${dsc}</small></span></button><button class="tog mini" data-b="fx.${k}" data-v="${!fx[k]}" data-t="bool" aria-pressed="${!!fx[k]}" aria-label="${n} on/off"><i></i></button></li>`).join('')}</ul></div>
  <div class="sec"><h3>Backdrop</h3>${seg('fx.bg',fx.bg,[['solid','Solid'],['gradient','Glow'],['carbon','Carbon'],['grid','Grid'],['hex','Hex'],['plate','Plate'],['grunge','Grunge']])}</div>`;return}
 if(mode=='screen'){const d=p.Dash;
  S.innerHTML=`<div class="sec"><h3>Add gauge</h3><div class="lib">${Object.entries(WT).map(([k,v])=>`<button draggable="true" data-add="${k}" title="Click or drag onto the screen">${wicon(k)}${v.n}</button>`).join('')}</div></div>
  <div class="sec"><h3>Layers <span>${WS_().length}</span></h3><ul class="layers">${[...WS_()].reverse().map(w=>`<li><button data-selw="${esc(w.id)}" aria-current="${w.id==selW}"><i style="background:${esc(w.color||(w.colors&&w.colors[w.colors.length-1])||d.accent)}"></i>${esc(w.label||w.text||WT[w.type].n)}<small>${esc(WT[w.type].n)}</small></button></li>`).join('')||'<li class="empty">No gauges yet</li>'}</ul></div>`}
 else if(mode=='ring'){
  S.innerHTML=`<div class="sec"><div class="coach">${icon('hand')}<span><b style="color:var(--ink)">Draw a zone</b><br>Drag across the LEDs. It fills in the direction you drag, and takes over any LEDs it crosses. Click a zone to select it, then use <b style="color:var(--ink)">Add</b> or <b style="color:var(--ink)">Remove</b> to reshape it.</span></div></div>
  <div class="sec"><h3>Quick add</h3><div class="quick">
   <button data-qz="rpm">${wicon('tach')}<span>Shift lights<small>Fills with RPM, flashes at the shift point</small></span></button>
   <button data-qz="health">${wicon('bar')}<span>Health meter<small>Drains from green to red</small></span></button>
   <button data-qz="lamp">${wicon('lamp')}<span>Warning lamp<small>Flashes for TC, ABS, hits…</small></span></button></div></div>
  <div class="sec"><h3>Zones <span>${p.Zones.length}</span></h3><ul class="layers">${p.Zones.map((z,i)=>({z,i})).reverse().map(({z,i})=>`<li><button data-selz="${i}" aria-current="${i==selZ}"><span class="bar2" style="background:linear-gradient(90deg,${z.Colors.map(hex).join(',')}${z.Colors.length<2?','+hex(z.Colors[0]):''})"></span>${esc(z.Name)}<small>${z.Auto?'linked · ':''}${zl(z).length} LEDs</small></button></li>`).join('')||'<li class="empty">No zones yet</li>'}</ul></div>`}
 else{
  S.innerHTML=devicesPanel()}
}

function edgeInsp(){const p=P_(),L=EL_();if(!L)return`<div class="title"><div class="tag">${icon('effects')}</div><h2>Edge lights</h2></div><div class="sec"><div class="empty">${icon('effects')}Add an edge light to make the screen edges react to revs, braking, cars alongside, flags and more.</div><button class="pri" style="width:100%" id="addEdge">${icon('plus')}Add edge light</button></div>`;
 const rpm=L.src=='rpm',lvl=!rpm&&L.kind=='level',trg=!rpm&&L.kind=='trigger',jmp=!rpm&&L.kind=='jump';
 return`<div class="title"><div class="tag">${sideMini(L.sides)}</div><h2>${esc(L.name)}</h2><div class="grow"></div>${tog('el.on',L.on,'').replace('class="tog"','class="tog mini" aria-label="On/off"')}<button class="icon" id="dupEdge" title="Duplicate" aria-label="Duplicate">${icon('copy')}</button><button class="icon" id="delEdge" title="Delete" aria-label="Delete">${icon('trash')}</button></div>
 <div class="sec"><button class="pri" style="width:100%" id="prevFx">${icon('play')}Preview</button></div>
 <div class="sec"><h3>Name & sides</h3>${F('Name',tx('el.name',L.name))}
  <div class="sidepick" role="group" aria-label="Sides">${SIDES.map(sd=>`<button class="sp-${sd}" data-side="${sd}" aria-pressed="${L.sides.includes(sd)}" aria-label="${SIDEN[sd]} edge">${SIDEN[sd]}</button>`).join('')}<span>Screen</span></div>
  <div class="g4" style="margin-top:8px"><button class="btn" data-sides="all">All</button><button class="btn" data-sides="top">Top</button><button class="btn" data-sides="lr">Sides</button><button class="btn" data-sides="bottom">Bottom</button></div></div>
 <div class="sec"><h3>Driven by</h3>${seg('el.src',L.src,[['rpm','RPM / shift'],['prop','Data']])}
  ${rpm?`<div style="margin-top:10px">${F('Starts at',rng('el.start',L.start,30,96,1,'% RPM'))}</div>`:`<div style="margin-top:10px">${pick('el.prop',L.prop)}</div><div style="margin-top:10px">${F('Reacts as',seg('el.kind',L.kind,[['level','Level'],['trigger','On / off'],['jump','Sudden jump']]),1)}</div>
   ${lvl?F('Range',`<div class="g2">${nm('el.min',L.min)}${nm('el.max',L.max)}</div>`)+tog('el.invert',L.invert,'Invert (high value = dim)'):''}
   ${trg?F('On above',nm('el.thr',L.thr))+F('Fade out',rng('el.hold',L.hold,0,2000,50,' ms')):''}
   ${jmp?F('Jump of',nm('el.thr',L.thr))+F('Fade out',rng('el.hold',L.hold,100,2000,50,' ms'))+'<p class="p">Fires when the value rises by at least this much at once, e.g. damage taken.</p>':''}`}</div>
 <div class="sec"><h3>Look</h3>${seg('el.style',L.style,[['glow','Glow'],['fill','Fill'],['segments','Segments']])}
  <p class="p" style="margin:8px 0 10px">${L.style=='glow'?'Light bleeds in from the edge; brightness follows the value.':L.style=='fill'?'A line along the edge that grows with the value.':'Separate light segments along the edge, like a shift-light strip.'}</p>
  ${L.style!='glow'?F('Fill from',seg('el.dir',L.dir,[['ends','Both ends'],['center','Centre'],['start','Left / bottom']]),1):''}
  ${L.style=='segments'?F('Segments',rng('el.segments',L.segments,6,80,2,'')):''}
  ${F(L.style=='glow'?'Depth':'Thickness',rng('el.size',L.size,10,100,1,''))}</div>
 <div class="sec"><h3>Colour</h3>${seg('el.color',L.color,[['accent','Accent'],['custom','Custom'],['gradient','Gradient']])}
  <div style="margin-top:10px">${L.color=='custom'?cp('el.custom',L.custom,0,'Colour'):L.color=='gradient'?grad('el.colors',L.colors)+`<p class="p" style="margin-top:6px">${L.style=='segments'?'First lit → last lit.':'Low → high value.'}</p>`:cp('th.accent',p.Dash.accent,0,'Accent (shared across the screen)')}</div>
  <div style="margin-top:10px">${tog('el.flash',L.flash,rpm?'Flash shift colour at the shift point':'Blink while on')}</div>${rpm&&L.flash?cp('p.ShiftColor',p.ShiftColor,1,'Shift colour'):''}</div>
 <div class="sec"><h3>LED ring</h3>${tog('el.ring',L.ring,'Mirror on the LED ring')}<p class="p">${jmp?'Sudden-jump lights can\'t be mirrored on the ring.':'Lights the same sides of the 60-LED ring, filling the same way. They appear in the Ring tab as linked zones.'}</p></div>`}
function fxInsp(){if(selFx.startsWith('e:'))return edgeInsp();const p=P_(),fx=p.Dash.fx,o=p.Dash.fxo[selFx],k=selFx,n=FXL.find(x=>x[0]==k);let h='';
 if(false){}
 else if(k=='pop')h+=`<div class="sec"><h3>Strength</h3>${rng('fo.pop.amt',o.amt,5,80,1,'%')}</div>`;
 else if(k=='neon')h+=`<div class="sec"><h3>Strength</h3>${rng('fo.neon.amt',o.amt,10,100,1,'%')}<p class="p">Glows in each gauge's own colour.</p></div>`;
 else if(k=='lines')h+=`<div class="sec"><h3>Behaviour</h3>${F('Starts at',rng('fo.lines.start',o.start,0,250,5,' km/h'))}${F('Intensity',rng('fo.lines.amt',o.amt,10,100,1,'%'))}${F('Speed',rng('fo.lines.speed',o.speed,0,100,1,'%'))}</div>`;
 else if(k=='scan')h+=`<div class="sec"><h3>Strength</h3>${rng('fo.scan.amt',o.amt,10,100,1,'%')}</div>`;
 else if(k=='vig')h+=`<div class="sec"><h3>Strength</h3>${rng('fo.vig.amt',o.amt,10,100,1,'%')}</div>`;
 else if(k=='boot')h+=`<div class="sec"><h3>Duration</h3>${rng('fo.boot.ms',o.ms,500,3000,100,' ms')}</div>`;
 return`<div class="title"><div class="tag">${icon('effects')}</div><h2>${n[1]}</h2><div class="grow"></div>${tog('fx.'+k,fx[k],'').replace('class="tog"','class="tog mini" aria-label="On/off"')}</div>
  <div class="sec"><button class="pri" style="width:100%" id="prevFx">${icon('play')}Preview ${n[1].toLowerCase()}</button>${fx[k]?'':'<p class="p" style="margin-top:8px">This effect is off. Previewing switches it on.</p>'}</div>${h}`}
/* ---------- Game hub: everything about one game in one place ---------- */
const STB=[['lava','Lava'],['aurora','Aurora'],['synth','Synthwave'],['logo','Logo glow'],['minimal','Minimal']];
const INTRO=[['ignite','Ignite'],['sweep','Sweep'],['scan','Scan'],['glitch','Glitch'],['none','None']],OUTRO=[['fade','Fade'],['poweroff','Power off'],['sweep','Drop'],['none','None']];
function hubPrep(d){d.standby=Object.assign({style:'lava',clock:true,h24:false,date:true,name:true,speed:1},d.standby||{});d.anim=Object.assign({intro:'ignite',outro:'fade'},d.anim||{});
 d.hits=Object.assign({},HITDEF,d.hits||{});d.modePages=d.modePages||{};d.carRules=d.carRules||[];d.prox=Object.assign({on:false,color:'#ffb21e',rear:true,gap:0.6},d.prox||{});
 // older "Show in" page settings become race-type rows
 (d.pages||[]).forEach((pg,i)=>{if(pg.auto&&d.modePages[pg.auto]==null)d.modePages[pg.auto]=i})}
const pageSel=(b,v,none='Default')=>`<select data-b="${b}" data-t="num" data-re="1"><option value="-1">${none}</option>${P_().Dash.pages.map((g,i)=>`<option value="${i}" ${+v===i?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`;
const SD_ACTIONS=()=>[['page-next','Next page'],['page-prev','Previous page'],...P_().Dash.pages.map((g,i)=>[`page?value=${i+1}`,g.name]),['brightness-up','Brighter'],['brightness-down','Dimmer'],['ring-toggle','Ring on/off'],['effects-toggle','Effects on/off'],['startup','Replay startup'],['show-idle','Show standby']];
function gameHub(){const p=P_(),d=p.Dash;hubPrep(d);const o=d.standby,a=d.anim;
 return`<div class="title"><div class="tag">${icon('game')}</div><h2>${esc(profName(p))}</h2></div>
 <div class="sec"><h3>Game</h3>${F('Name',tx('p.Game',p.Game))}<p class="p" style="margin-top:6px">SimHub's name for the game; separate extra names with |.</p>
  <div style="margin-top:10px">${cp('th.accent',d.accent,0,'Accent colour')}</div>
  <div style="display:flex;gap:10px;align-items:center;margin:12px 0 8px">${d.logo?`<img src="${esc(d.logo)}" alt="" style="height:56px;max-width:170px;object-fit:contain;background:#00000066;border-radius:8px;padding:4px">`:`<div class="p">No logo yet</div>`}</div>
  <div class="g2"><button class="btn" id="logoFind" ${LIVE?'':'disabled'}>${icon('search')}Find logo</button><button class="btn" id="logoPick">${icon('upload')}Choose image</button></div>${d.logo?'<button class="btn" id="logoX" style="width:100%;margin-top:6px">Remove logo</button>':''}
  <p class="p" style="margin-top:6px">Find logo looks the game up on Steam from this PC. It's for your own screen; nothing is bundled with the app.</p></div>
 <div class="sec"><h3>Standby screen</h3>${F('Style',seg('th.standby.style',o.style,STB),1)}${F('Speed',`<input type="range" min="0.3" max="2.5" step="0.1" data-b="th.standby.speed" data-t="num" value="${o.speed}">`)}
  ${tog('th.standby.clock',o.clock,'Clock')}${o.clock?tog('th.standby.h24',o.h24,'24-hour')+tog('th.standby.date',o.date,'Date'):''}${tog('th.standby.name',o.name,'Game name or logo')}
  <p class="p" style="margin-top:6px">With <b>No game → Match screen</b> (Devices), the LED ring copies the colours along the screen's edges, and stays dark where the screen is dark.</p>
  <div class="fx" style="margin-top:8px"><button data-act="show-idle">Preview standby</button></div></div>
 <div class="sec"><h3>Animations</h3>${F('Startup',seg('th.anim.intro',a.intro,INTRO),1)}${F('Shutdown',seg('th.anim.outro',a.outro,OUTRO),1)}${F('Loading a race',seg('th.between',d.between||'hold',[['hold','Race info'],['driveby','Drive-by'],['streaks','Light speed'],['dash','Keep dash']]),1)}
  <div class="fx" style="margin-top:8px"><button data-act="startup">Preview startup</button><button data-act="show-hold">Preview loading</button></div></div>
 <div class="sec"><h3>Race types <span>${RACE_TYPES.length}</span></h3><p class="p" style="margin-bottom:8px">Pick the page for each kind of session. The game decides what it reports: Forza only tells free roam from races, and circuit from sprint once you finish a lap.</p>
  ${RACE_TYPES.map(([k,l])=>F(l,pageSel('th.modePages.'+k,d.modePages[k]??-1))).join('')}</div>
 <div class="sec"><h3>Car rules <span>${d.carRules.length}</span></h3><p class="p" style="margin-bottom:8px">Switch page by the car you're driving. Forza names include the year, so "Built before 1990" can bring up an analog page for classics.</p>
  ${d.carRules.map((r,i)=>`<div class="rule"><select data-b="th.carRules.${i}.when" data-re="1">${Object.entries(CAR_RULES).map(([k,[l]])=>`<option value="${k}" ${k==r.when?'selected':''}>${l}</option>`).join('')}</select>
   ${r.when=='drive'?`<select data-b="th.carRules.${i}.v" data-t="num" data-re="1">${['FWD','RWD','AWD'].map((l,j)=>`<option value="${j}" ${+r.v===j?'selected':''}>${l}</option>`).join('')}</select>`:tx(`th.carRules.${i}.v`,r.v??'')}${pageSel(`th.carRules.${i}.page`,r.page,'Page…')}<button class="icon" data-delrule="${i}" aria-label="Remove rule">${icon('trash')}</button></div>`).join('')}
  <button class="btn" id="addRule" style="width:100%">${icon('plus')}Add car rule</button>${LIVE&&live&&live._Car?`<p class="p" style="margin-top:6px">Now driving: <b>${esc(live._Car)}</b>${live._CarPI?` · PI ${esc(live._CarPI)}`:''}${live._Cyl?` · ${esc(live._Cyl)} cyl`:''}</p>`:''}</div>
 <div class="sec"><h3>Hits &amp; damage</h3>${F('Flash',seg('th.hits.flash',d.hits.flash,[['side','Hit side'],['all','All edges'],['off','Off']]),1)}${d.hits.flash!='off'?cp('th.hits.color',d.hits.color,0,'Flash colour'):''}
  ${tog('th.hits.shake',d.hits.shake,'Shake on big hits')}${tog('th.hits.cracks',d.hits.cracks,'Screen cracks')}${d.hits.cracks?F('Cracks',`<input type="range" min="10" max="100" step="5" data-b="th.hits.crack" data-t="num" value="${d.hits.crack}">`):''}
  ${F('Wrecked',seg('th.hits.wasted',d.hits.wasted,[['off','Off'],['wasted','WASTED'],['wrecked','WRECKED'],['custom','Own text']]),1)}${d.hits.wasted=='custom'?F('Text',tx('th.hits.text',d.hits.text)):''}
  ${F('Ring',seg('th.hits.ring',d.hits.ring,[['side','Hit side'],['all','Whole ring'],['off','Off']]),1)}${tog('th.hits.wreck',d.hits.wreck,'Ring fades red when wrecked')}
  ${F('Sensitivity',`<input type="range" min="1" max="10" step="1" data-b="g.HitSensitivity" data-t="num" value="${cfg.HitSensitivity??7}">`)}<p class="p">1 = only big crashes, 10 = every nudge. Applies to all games. Cracks build up with damage and clear when health resets. Use Swap left / right if hits show on the wrong side.</p>
  ${tog('g.HitSwapSides',!!cfg.HitSwapSides,'Swap left / right')}
  <div class="fx" style="margin-top:8px">${[['0','Front'],['-90','Left'],['90','Right'],['180','Rear'],['wreck','Wrecked']].map(([k,l])=>`<button data-hit="${k}">${l==='Wrecked'?'Wrecked':'Hit: '+l}</button>`).join('')}</div>
  ${/wreckfest/i.test(p.Game)?`<p class="p" style="margin-top:8px">Wreckfest 2 feed: <b>${esc(LIVE&&live&&live._Diag&&live._Diag.Wf2||(LIVE?'start the game to check':'open the studio from SimHub to check'))}</b>. Health, part damage and the event type come from the game's own telemetry. The plugin adds port ${cfg.Wf2Port||23124} next to SimHub's in the game's telemetry settings (restart the game once after).</p>
   <button class="btn" id="wf2Setup" style="width:100%;margin-top:6px" ${LIVE?'':'disabled'}>Set up the Wreckfest 2 feed again</button>`:''}</div>
 <div class="sec"><h3>Proximity arrows</h3>${tog('th.prox.on',d.prox.on,'Arrows on the screen edges')}${d.prox.on?`${cp('th.prox.color',d.prox.color,0,'Arrow colour')}${tog('th.prox.rear',d.prox.rear,'Rear arrows (car close behind)')}`:''}
  <p class="p" style="margin-top:6px">Left/right need a game that reports cars alongside (ACC, iRacing, AC, rFactor 2, LMU, AMS2). Forza doesn't send other cars' positions, so these stay off there.</p></div>
 <div class="sec"><h3>Stream Deck &amp; wheel buttons</h3><p class="p" style="margin:0 0 6px"><b style="color:var(--ink)">Best: through SimHub.</b> No web requests, nothing pops up over the game.</p><ol class="p" style="margin:0 0 8px 16px;padding:0"><li>SimHub → <b>Controls and events</b> → add a mapping and pick a Cluster Studio action: <b>NextView</b>, <b>PreviousView</b>, <b>View1</b>…<b>View8</b>, <b>ToggleDisplay</b>, <b>ToggleRing</b>, brightness and more.</li><li>Press the Stream Deck key or wheel button to assign it. For the Stream Deck, install SimHub's Stream Deck plugin when that dialog offers it.</li></ol><p class="p" style="margin-bottom:8px">Views cycle through whichever game is running, and each game remembers the view you left it on.</p><p class="p" style="margin:0 0 6px"><b style="color:var(--ink)">Or web addresses:</b> System → Website, set to <b>GET request in background</b>.</p>
  <div class="sdl">${SD_ACTIONS().slice(0,8).map(([k,l])=>`<div><span>${esc(l)}</span><code>${esc(sdUrl(k))}</code></div>`).join('')}</div>
  <button class="btn" id="sdZip" style="width:100%;margin-top:8px">${icon('download')}Download icons &amp; addresses</button></div>`}
// Stream Deck pack: a 144×144 icon per action in this game's colours, plus a list of the addresses to paste
function crc32(b){let c,t=crc32.t;if(!t){t=crc32.t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}}c=~0;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return~c>>>0}
function zipStore(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;const u16=v=>[v&255,v>>8&255],u32=v=>[v&255,v>>8&255,v>>16&255,v>>>24&255];
 for(const[name,data]of files){const nb=enc.encode(name),crc=crc32(data),h=[0x50,0x4b,3,4,20,0,0,0,0,0,0,0,0,0,...u32(crc),...u32(data.length),...u32(data.length),...u16(nb.length),0,0];
  parts.push(new Uint8Array(h),nb,data);cd.push([0x50,0x4b,1,2,20,0,20,0,0,0,0,0,0,0,0,0,...u32(crc),...u32(data.length),...u32(data.length),...u16(nb.length),0,0,0,0,0,0,0,0,0,0,0,0,...u32(off)],nb);off+=h.length+nb.length+data.length}
 let cdl=0;const cdp=cd.map(x=>{const a=x instanceof Uint8Array?x:new Uint8Array(x);cdl+=a.length;return a});
 return new Blob([...parts,...cdp,new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cdl),...u32(off),0,0])],{type:'application/zip'})}
async function sdZip(){const p=P_(),d=p.Dash,files=[],enc=new TextEncoder(),lines=[`Stream Deck buttons for ${profName(p)}`,'Best: SimHub > Controls and events > add a mapping > pick a Cluster Studio action (NextView, PreviousView, View1-View8, ToggleDisplay...) and press the key. Install SimHub\'s Stream Deck plugin when that dialog offers it. No web requests needed.','','Or use web addresses:','1. Drag System > Website onto a key and paste one of the addresses below.','2. Set it to "GET request in background". Left on "open in browser", every press opens a browser tab and pulls you out of the game.','3. Set the key icon from the icons folder.','(If presses get missed, use the free "API Request" or "API Ninja" plugin from the Stream Deck store with a GET request instead.)',''];
 for(const[k,l]of SD_ACTIONS()){const c=document.createElement('canvas');c.width=c.height=144;const x=c.getContext('2d');x.fillStyle=d.bg;x.fillRect(0,0,144,144);
  const g=x.createRadialGradient(72,150,10,72,150,150);g.addColorStop(0,d.accent+'aa');g.addColorStop(1,'transparent');x.fillStyle=g;x.fillRect(0,0,144,144);x.strokeStyle=d.accent;x.lineWidth=6;x.strokeRect(6,6,132,132);
  x.fillStyle=d.text;x.textAlign='center';const glyph=k.startsWith('page?')?String(+k.split('=')[1]):{'page-next':'▶','page-prev':'◀','brightness-up':'☀+','brightness-down':'☀−','ring-toggle':'◯','effects-toggle':'✦',startup:'⏻','show-idle':'☾'}[k]||'•';
  x.font=`700 52px ${FONTS[d.font]||'sans-serif'}`;x.fillText(glyph,72,74);x.font=`600 19px ${FONTS[d.font]||'sans-serif'}`;const words=l.length>14?l.slice(0,13)+'…':l;x.fillText(words,72,118);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));files.push([`icons/${l.replace(/[^A-Za-z0-9 ]+/g,'').trim().replace(/ +/g,'-').toLowerCase()||k}.png`,new Uint8Array(await blob.arrayBuffer())]);lines.push(`${l}: ${sdUrl(k)}`)}
 files.push(['Stream Deck addresses.txt',enc.encode(lines.join('\r\n'))]);const a=document.createElement('a');a.href=URL.createObjectURL(zipStore(files));a.download=`stream-deck-${profName(p).replace(/[^A-Za-z0-9]+/g,'-').toLowerCase()}.zip`;a.click();toast('Stream Deck pack downloaded')}
function renderInsp(){const I=$('#insp'),p=P_();
 if(mode=='game'){I.innerHTML=gameHub();return}
 if(mode=='effects'){I.innerHTML=fxInsp();return}
 if(mode=='screen'){const w=W_();
  if(!w){const d=p.Dash,fx=d.fx,pgs=d.pages;
   I.innerHTML=`<div class="title"><div class="tag">${icon('screen')}</div><h2>Screen</h2></div>
   <div class="sec"><h3>Layouts</h3><button class="btn" style="width:100%" id="tplBtn">${icon('layout')}Browse layouts for ${esc(p.Game.split('|')[0])}</button></div>
   <div class="sec"><h3>Page <span>${curPage+1} of ${pgs.length}</span></h3>${F('Name',tx('pg.name',PG_().name))}
    <div class="g2"><button class="btn" id="dupPg">${icon('copy')}Duplicate</button><button class="btn" id="delPg" ${pgs.length<2?'disabled':''}>${icon('trash')}Delete</button></div>
    <p class="p" style="margin-top:8px">Choose which page shows in races, free roam and so on, or for certain cars, under <button class="lnk" data-mode="game">Game</button>.</p></div>
   <div class="sec"><h3>Colours</h3><div class="g2">${cp('th.bg',d.bg,0,'Background')}${cp('th.panel',d.panel,0,'Cards')}${cp('th.text',d.text,0,'Text')}${cp('th.accent',d.accent,0,'Accent')}</div>
    <div style="margin-top:10px">${F('Backdrop',seg('fx.bg',fx.bg,[['solid','Solid'],['gradient','Glow'],['carbon','Carbon'],['grid','Grid'],['hex','Hex'],['plate','Plate'],['grunge','Grunge']]),1)}</div></div>
   <div class="sec"><h3>Standby, logo &amp; animations</h3><p class="p" style="margin-bottom:8px">The standby screen, logo, startup and shutdown animations and the loading screen are set per game.</p><button class="btn" style="width:100%" data-mode="game">${icon('game')}Open Game settings</button></div>
   <div class="sec"><h3>Effects</h3><p class="p" style="margin-bottom:10px">${[...(d.edges||[]).filter(e=>e.on).map(e=>e.name),...FXL.filter(([k])=>fx[k]).map(x=>x[1])].join(' · ')||'None on'}</p><button class="btn" style="width:100%" data-mode="effects">${icon('effects')}Edit effects</button></div>
   <div class="sec"><h3>Type</h3>${F('Font',`<button class="btn" id="fontBtn" style="width:100%;justify-content:space-between;font-family:${FONTS[d.font]}">${esc(d.font)} ${icon('chev')}</button>`)}
    <div style="font:800 40px/1 ${FONTS[d.font]};padding:6px 0 10px 92px;color:${esc(d.accent)}">4 · 212</div>${F('Speed',seg('th.units',d.units,[['kmh','km/h'],['mph','mph']]))}</div>
   ${profSec()}`;return}
  const T=WT[w.type],has=k=>T.f.includes(k);let h=`<div class="title"><div class="tag">${wicon(w.type)}</div><h2>${esc(T.n)}</h2><div class="grow"></div><button class="icon" id="dupW" title="Duplicate (Ctrl+D)" aria-label="Duplicate">${icon('copy')}</button><button class="icon" id="delW" title="Delete" aria-label="Delete">${icon('trash')}</button></div>`;
  if(has('prop'))h+=`<div class="sec"><h3>Data</h3>${pick('w.prop',w.prop)}</div>`;
  let dsp='';
  if(has('text'))dsp+=F('Text',tx('w.text',w.text));
  if(has('unit')&&w.type=='speed')dsp+=F('Units',seg('w.unit',w.unit||'auto',[['auto','Screen'],['kmh','km/h'],['mph','mph']]));
  if(has('mode')&&w.type=='tyres')dsp+=F('Shows',seg('w.mode',w.mode,[['temp','Temp'],['pres','Pressure'],['wear','Wear']]));
  if(has('mode')&&w.type=='laps')dsp+=F('Shows',seg('w.mode',w.mode,[['laps','Lap x / y'],['pos','Position']]));
  if(has('field')&&w.mode=='pos')dsp+=F('Cars in race',nm('w.field',w.field||0,1))+'<p class="p">0 = automatic (the game\'s count, or the lowest position you\'ve held if that\'s more). -1 hides the total.</p>';
  if(has('names'))dsp+=F('Weapon names',tx('w.names',w.names))+'<p class="p">In slot order, separated by commas. Used when the game sends a slot number instead of a name.</p>';
  if(has('h24'))dsp+=tog('w.h24',w.h24,'24-hour clock');
  if(has('health'))dsp+=tog('w.health',w.health,'Health number and bar');
  if(has('notices'))dsp+=tog('w.notices',w.notices,'Damage notices')+'<p class="p">Notices like SUSPENSION DAMAGED show when a part gets worse. Parts fill in Wreckfest 2, or from a mod sending dmg_fl … dmg_sr. Other games show health only.</p>';
  if(has('label'))dsp+=F('Label',tx('w.label',w.label));
  if(has('fmt'))dsp+=F('Format',seg('w.fmt',w.fmt,[['number','123'],['time','1:23.4'],['delta','±0.1'],['percent','%']]));
  if(has('dec'))dsp+=F('Decimals',seg('w.dec',w.dec,[[0,'0'],[1,'1'],[2,'2'],[3,'3']],'num'));
  if(has('conv')&&(w.type!='tyres'||w.mode!='wear'))dsp+=F('Convert',`<select data-b="w.conv" data-re="1">${CONV_OPTS.filter(([k])=>w.type!='tyres'||['none','c_f','bar_psi','kpa_psi'].includes(k)).map(([k,l])=>`<option value="${k}" ${k==(w.conv||'none')?'selected':''}>${l}</option>`).join('')}</select>`);
  if(has('conv')&&(w.conv||'none')!='none'&&convFor(w)=='none')dsp+=`<p class="p" style="margin:-2px 0 6px">This data is already in that unit, so it isn't converted again.</p>`;
  if(has('unit')&&w.type=='value'&&(w.fmt||'number')=='number')dsp+=F('Unit',tx('w.unit',w.unit,(CONV[w.conv||'none']||['',''])[1]||'e.g. °C'));
  if(has('max')&&w.type=='delta')dsp+=F('Full scale',`<div class="step">${nm('w.max',w.max)}<span class="p">sec</span></div>`);
  if(has('min')&&w.type!='delta')dsp+=F('Range',`<div class="g2">${nm('w.min',w.min)}${nm('w.max',w.max)}</div>`);
  if(has('red'))dsp+=F('Redline from',nm('w.red',w.red));
  if(has('redLow'))dsp+=tog('w.redLow',!!w.redLow,'Red zone at the low end (fuel, health)');
  if(has('div'))dsp+=F('Numbers',seg('w.div',w.div||1,[[1,'As is'],[10,'÷10'],[100,'÷100'],[1000,'÷1000']],'num'));
  if(has('ticks'))dsp+=F('Big ticks',nm('w.ticks',w.ticks,1));
  if(has('face'))dsp+=F('Face',seg('w.face',w.face||'dark',[['dark','Black'],['cream','Cream'],['glass','Glass'],['rust','Rust']]));
  if(has('auto'))dsp+=tog('w.auto',!!w.auto,"Use the car's max RPM");
  if(has('digital'))dsp+=tog('w.digital',!!w.digital,'Digital readout inside');
  if(has('orient'))dsp+=F('Direction',seg('w.orient',w.orient,[['h','Horizontal'],['v','Vertical']]));
  if(has('style'))dsp+=F('Style',seg('w.style',w.style,[['bar','Segments'],['gradient','Gradient'],['center','Both ends'],['arc','Arc']]));
  if(has('segments')&&(w.style=='bar'||w.style=='center'))dsp+=F('Segments',nm('w.segments',w.segments,1));
  if(has('start'))dsp+=F('Starts at',`<div class="step">${nm('w.start',w.start,1)}<span class="p">% RPM</span></div>`);
  if(has('thr'))dsp+=F('Lights above',nm('w.thr',w.thr));
  if(has('invert'))dsp+=tog('w.invert',w.invert,'Invert (damage → health)');
  if(has('flash'))dsp+=tog('w.flash',w.flash,'Flash when on');
  if(has('card'))dsp+=tog('w.card',w.card,'Card background');
  if(dsp)h+=`<div class="sec"><h3>Display</h3>${dsp}</div>`;
  if(has('color'))h+=`<div class="sec"><h3>Colour</h3>${cp('w.color',w.color||p.Dash.text,0,'Colour')}</div>`;
  if(has('colors'))h+=`<div class="sec"><h3>Colours</h3>${has('cmode')?F('',seg('w.cmode',w.cmode,[['value','By value'],['position','Gradient']]),1):''}${grad('w.colors',w.colors||['#ffffff'])}</div>`;
  h+=`<div class="sec"><h3>Position & size</h3><div class="g4">${['x','y','w','h'].map(k=>`<label>${nm('w.'+k,w[k],1)}${k.toUpperCase()}</label>`).join('')}</div>
   <div class="g2" style="margin-top:8px"><button class="btn" data-z="front">${icon('front')}Bring forward</button><button class="btn" data-z="back">${icon('back')}Send back</button></div></div>`;
  I.innerHTML=h}
 else if(mode=='ring'){const z=Z_();
  if(!z){I.innerHTML=`<div class="title"><div class="tag">${icon('ring')}</div><h2>Ring</h2></div>
   <div class="sec"><h3>At the shift point</h3>${seg('p.ShiftFlash',p.ShiftFlash,[['all','Flash ring'],['zone','Flash zone'],['off','Nothing']])}<div style="margin-top:12px">${cp('p.ShiftColor',p.ShiftColor,1,'Flash colour')}</div>
   <p class="p">Uses each car's shift point from SimHub's car settings.</p></div>
   <div class="sec"><div class="empty">${icon('ring')}Select a zone, or drag across the LEDs to draw one.</div></div>${profSec()}`;return}
  if(z.Auto){I.innerHTML=`<div class="title"><div class="tag">${icon('effects')}</div><h2>${esc(z.Name)}</h2></div><div class="sec"><p class="p">This zone mirrors an edge light from the screen. Change it in Effects, or switch off "Mirror on the LED ring" there.</p><button class="btn" style="width:100%;margin-top:10px" data-gofx="${esc(z.Auto)}">${icon('effects')}Edit in Effects</button></div>`;return}
  const ty=[['rpm','Shift lights','tach'],['bar','Meter','bar'],['flag','Lamp','lamp']];
  let h=`<div class="title"><div class="tag">${icon('ring')}</div><h2>${esc(z.Name)}</h2><div class="grow"></div><button class="icon" id="delZ" title="Delete" aria-label="Delete zone">${icon('trash')}</button></div>
  <div class="sec"><h3>Type</h3><div class="types">${ty.map(([k,n,ic])=>`<button data-zt="${k}" aria-pressed="${z.Type==k}">${wicon(ic)}${n}</button>`).join('')}</div><div style="margin-top:10px">${F('Name',tx('z.Name',z.Name))}</div></div>`;
  if(z.Type!='rpm')h+=`<div class="sec"><h3>Data</h3>${pick('z.Property',z.Property)}<div style="margin-top:10px">${z.Type=='bar'?F('Range',`<div class="g2">${nm('z.Min',z.Min)}${nm('z.Max',z.Max)}</div>`)+tog('z.Invert',z.Invert,'Invert (damage → health)'):F('Lights above',nm('z.Threshold',z.Threshold))+tog('z.Flash',z.Flash,'Flash when on')}</div></div>`;
  else h+=`<div class="sec"><h3>Fill</h3>${F('Starts at',`<div class="step">${nm('z.BarStartPercent',z.BarStartPercent,1)}<span class="p">% RPM</span></div>`)}</div>`;
  h+=`<div class="sec"><h3>Colour</h3>${z.Type=='flag'?cp('z.Colors.0',z.Colors[0],1,'Lamp colour'):F('',seg('z.ColorMode',z.ColorMode,[['position','Gradient along'],['value','By value']]),1)+grad('z.Colors',z.Colors,1)}
   <div style="margin-top:12px">${cp('z.Background',z.Background||[0,0,0],1,'When unlit')}</div><p class="p">Black means see-through: zones underneath stay visible.</p></div>
  <div class="sec"><h3>LEDs <span>${zl(z).length}</span></h3>${brushSeg()}<p class="p" style="margin-top:8px">${brushTip()}</p>
   <div class="g2" style="margin-top:8px"><button class="btn" id="revZ">${icon('swap')}Flip fill direction</button><button class="btn" data-brush="new">${icon('plus')}New zone</button></div>
   <div class="g2" style="margin-top:8px"><button class="btn" id="upZ">${icon('front')}Draw on top</button><button class="btn" id="dnZ">${icon('back')}Draw below</button></div></div>`;
  I.innerHTML=h}
 else{
  I.innerHTML=`<div class="title"><div class="tag">${icon('device')}</div><h2>Device settings</h2></div>
  <div class="sec"><h3>Ring alignment</h3><button class="${testPat?'pri':'btn'}" style="width:100%" id="testPat" ${LIVE?'':'disabled'}>${testPat?'Hide test pattern':'Show test pattern on the ring'}</button>
   <div style="margin-top:12px">${F('Offset',`<div class="step"><button class="btn" data-off="-1" aria-label="Offset down">−</button>${nm('g.RingOffset',cfg.RingOffset,1)}<button class="btn" data-off="1" aria-label="Offset up">+</button></div>`)}${tog('g.RingReverse',cfg.RingReverse,'Reverse direction')}</div>${LIVE?'':'<p class="p">The test pattern works when Cluster Studio is open on the rig PC.</p>'}</div>
  <div class="sec"><h3>Ring lighting</h3>${F(`Brightness`,`<input type="range" min="5" max="100" data-b="g.Brightness" data-t="num" value="${cfg.Brightness}">`)}${F('USB updates',`<input type="range" min="10" max="60" step="5" data-b="g.RingMaxFps" data-t="num" value="${cfg.RingMaxFps??30}">`)}<p class="p" style="margin:-2px 0 6px">Ring updates per second (${cfg.RingMaxFps??30}). Lower it if the screen drops off USB, e.g. through a USB-over-Cat6 extender.</p>${tog('g.RingWatchOnly',!!cfg.RingWatchOnly,'USB test: watch only (ring stays dark)')}<p class="p" style="margin:-2px 0 6px">Sends nothing to the ring and logs every time Windows loses it. If it still drops, the USB link is at fault, not Cluster Studio.</p>${F('Flash speed',`<input type="range" min="2" max="16" data-b="g.FlashHz" data-t="num" value="${cfg.FlashHz}">`)}${F('No game',seg('g.IdleMode',cfg.IdleMode||'ambient',[['ambient','Match screen'],['glow','Glow'],['breathe','Breathe'],['off','Off']]))}${(cfg.IdleMode||'ambient')=='ambient'?F('Drift speed',`<input type="range" min="0.3" max="2.5" step="0.1" data-b="g.AmbientSpeed" data-t="num" value="${cfg.AmbientSpeed??1}">`):cfg.IdleMode=='off'?'':cp('g.IdleColor',cfg.IdleColor,1,'Idle colour')}${F('Ring sleeps',sleepSel('g.IdleOffMinutes',cfg.IdleOffMinutes))}${F('Shift at',`<div class="step">${nm('g.FallbackShiftPercent',cfg.FallbackShiftPercent,1)}<span class="p">% of limiter</span></div>`)}${F('Hit sensitivity',`<input type="range" min="1" max="10" step="1" data-b="g.HitSensitivity" data-t="num" value="${cfg.HitSensitivity??7}">`)}<p class="p" style="margin-top:6px">1 = only big crashes, 10 = every nudge. Hits come from sudden g-force changes (and from damage in Wreckfest 2); the direction of the change says which side. A mod that sends <b>hit</b> over UDP takes over automatically. Flash, cracks and WASTED are set per game in the Game tab.</p><p class="p" style="margin-top:6px">The flash fires at this point. It's measured against the game's max RPM for the car. Forza reports a max above the real limiter, so in Forza each car's limiter is learned once you've hit it in two different gears.</p>${LIVE&&live&&live._Running?`<p class="p" style="margin-top:6px">This car: <b>${live._Limiter>0?live._Limiter+' rpm learned':'game max '+(live[P+'MaxRpm']||'?')+' rpm'}</b></p><button class="btn" id="limForget" style="width:100%;margin-top:6px">Flashing too early? Forget this car's limiter</button>`:''}</div>
  <div class="sec"><h3>Cluster screen</h3><button class="pri" style="width:100%" id="launch" ${LIVE?'':'disabled'}>${icon('launch')}Open on the 8.8″ screen</button><p class="p" id="launchMsg" style="margin-top:8px">${LIVE?'Opens the cluster full-screen on the 1920×480 display.':'Available when Cluster Studio is open on the rig PC.'}</p>
   <div style="margin-top:8px">${tog('g.AutoLaunchDash',cfg.AutoLaunchDash,'Keep it open')}<p class="p" style="margin:4px 0 8px">Opens with SimHub, reopens if it closes, and comes back when a game starts.</p>${''}${F('Screen sleeps',sleepSel('g.ScreenSleepMinutes',cfg.ScreenSleepMinutes))}<p class="p">With no game running it shows a clock, then goes black after this long. It wakes when a game starts.</p>${''}</div></div>
  <div class="sec"><h3>Ports</h3>${F('Game UDP',nm('g.CustomUdpPort',cfg.CustomUdpPort,1))}${F('Studio',nm('g.EditorPort',cfg.EditorPort,1))}</div>`}
}
function profSec(){const p=P_(),det=LIVE&&live&&live._Running?live._Game:'';const has=det&&p.Game.split('|').some(a=>a.trim().toLowerCase()==det.toLowerCase());
 return`<div class="sec"><h3>Profile</h3>${F('Name',tx('p.Game',p.Game.split('|')[0]===p.Game?p.Game:p.Game))}<p class="p">Used when SimHub reports this game. Separate extra names with |.</p>
 ${det?`<p class="p" style="margin-top:8px">SimHub reports <b style="color:var(--ink)">${esc(det)}</b> ${has?'<span class="lvtag">✓ matched</span>':`<button class="btn" data-adddet="1" style="margin-left:6px">Use for this profile</button>`}</p>`:''}
 <div class="g2" style="margin-top:12px"><button class="btn" id="dupP">${icon('copy')}Duplicate</button><button class="btn" id="delP" ${cfg.Profiles.length<2?'disabled':''}>${icon('trash')}Delete</button></div></div>`}

/* ---------- devices (live link, like L-Connect) ---------- */
let logOpen=false,logTxt='';
const SD=[['page-next','Next page'],['page-prev','Previous page'],['page?value=1','Page 1'],['brightness-up','Ring brighter'],['brightness-down','Ring dimmer'],['ring-toggle','Ring on / off'],['effects-toggle','Effects on / off']];
const sdUrl=k=>`http://127.0.0.1:${location.port||cfg.EditorPort||34568}/api/action/${k}`;
let dev=null,ringFx='normal',fxCol='#ffffff',fxT0=0,scrTest='',fxBusy=false,lastFx=0;
const DEVSVG={ring:'<svg viewBox="0 0 34 24"><rect x="2" y="2" width="30" height="20" rx="5" fill="none" stroke="#ff3b30" stroke-width="2.5" stroke-dasharray="3 2"/><rect x="8" y="7" width="18" height="10" rx="2" fill="#2a3039"/></svg>',
 scr:'<svg viewBox="0 0 34 24"><rect x="2" y="5" width="30" height="12" rx="2" fill="#2a3039" stroke="#8b95a4" stroke-width="1.5"/><rect x="6" y="9" width="8" height="4" fill="#30d158"/><path d="M13 21h8" stroke="#8b95a4" stroke-width="2"/></svg>',
 sh:'<svg viewBox="0 0 34 24"><circle cx="17" cy="12" r="9" fill="none" stroke="#0a84ff" stroke-width="2.5"/><path d="M17 12l5-4" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>',
 sd:'<svg viewBox="0 0 34 24"><rect x="3" y="2" width="28" height="20" rx="4" fill="#2a3039"/><rect x="7" y="6" width="6" height="5" rx="1" fill="#0a84ff"/><rect x="14" y="6" width="6" height="5" rx="1" fill="#ff3b30"/><rect x="21" y="6" width="6" height="5" rx="1" fill="#30d158"/><rect x="7" y="13" width="6" height="5" rx="1" fill="#ffd60a"/><rect x="14" y="13" width="6" height="5" rx="1" fill="#bf5af2"/><rect x="21" y="13" width="6" height="5" rx="1" fill="#8b95a4"/></svg>',
 udp:'<svg viewBox="0 0 34 24"><path d="M5 12h6l3-7 5 14 3-7h7" fill="none" stroke="#bf5af2" stroke-width="2.5" stroke-linejoin="round"/></svg>'};
function devCard(id,svg,title,st,sub,body){return`<div class="dev" data-s="${st}" id="dev-${id}"><header>${svg}<div><b>${title}</b><small><i></i>${esc(sub)}</small></div></header>${body||''}</div>`}
// which dashboard SimHub's current game picks, with a one-click fix when it's the wrong one
const sleepSel=(b,v)=>`<select data-b="${b}" data-t="num" data-re="1">${[[0,'Never'],[1,'After 1 min'],[5,'After 5 min'],[15,'After 15 min'],[30,'After 30 min'],[60,'After 1 hour']].map(([k,l])=>`<option value="${k}" ${k==(+v||0)?'selected':''}>${l}</option>`).join('')}</select>`;
function gameMatch(d){const g=live&&live._Running?live._Game:'';if(!g)return`<p class="p" style="margin:0 0 8px">Start a game and its name shows here, with the profile it picks.</p>`;
 const m=live._Matched,p=P_(),name=x=>esc(String(x||'').split('|')[0]);
 return`<div class="kv"><span>SimHub reports</span><b>${esc(g)}</b><span>Dashboard</span><b style="color:${m&&!/^default$/i.test(m)?'var(--go)':'var(--amb)'}">${m?name(m)+(/^default$/i.test(m)?' (fallback)':''):'none matched'}</b></div>
 ${m&&name(m)==name(p.Game)?'':`<div class="acts"><button class="btn" data-usefor="${esc(g)}">Use ${name(p.Game)} for ${esc(g)}</button></div>`}`}
function devicesPanel(){
 if(!LIVE)return`<div class="sec"><h3>Devices</h3><div class="coach">${icon('launch')}<span><b style="color:var(--ink)">Not connected to the rig</b><br>Open <b style="color:var(--ink)">Cluster Studio</b> from the Desktop or Start menu on the rig PC. It connects to the ring and screen through SimHub, the way L-Connect talks to its service.</span></div></div>
  <div class="sec">${appCard(null)}${devCard('ring',DEVSVG.ring,'8.8″ LED ring','off','Offline')}${devCard('scr',DEVSVG.scr,'8.8″ display','off','Offline')}${devCard('sh',DEVSVG.sh,'SimHub','off','Offline')}</div>`;
 const d=dev||{},r=d.ring||{},scr=(d.screens||[]).find(x=>x.cluster),u=d.udp||{};
 const rs=!dev?'off':r.connected?'ok':'bad',rsub=!dev?'Checking…':r.connected?`Connected · ${r.fps} updates/s`:(r.error||'Not found');
 const fx=[['normal','Live'],['identify','Identify'],['solid','Solid'],['chase','Chase'],['rainbow','Rainbow'],['breathe','Breathe']];
 const tp=[['','Off'],['id','Identify'],['grid','Grid'],['bars','Bars'],['white','White']];
 return`<div class="sec"><h3>Devices <span>${dev?'live':'…'}</span></h3>
 ${appCard(d)}
 ${devCard('ring',DEVSVG.ring,'8.8″ LED ring',rs,rsub,`<div class="kv"><span>USB</span><b>0416:8050 · 60 LEDs</b><span>Brightness</span><b>${cfg.Brightness}%</b></div>
  <div class="fx">${fx.map(([k,l])=>`<button data-fx="${k}" aria-pressed="${ringFx==k}">${l}</button>`).join('')}</div>
  ${ringFx=='solid'||ringFx=='breathe'||ringFx=='chase'?`<div style="margin-top:8px">${SW.map(c=>`<button class="swb" data-fxc="${c}" style="width:22px;height:22px;min-height:22px;border-radius:50%;padding:0;margin-right:4px;background:${c};border:2px solid ${c==fxCol?'#fff':'#ffffff22'}" aria-label="${c}"></button>`).join('')}</div>`:''}
  <div class="acts"><button class="btn" data-dev="reconnect">Reconnect</button></div>
  ${r.connected||!dev?'':`<p class="p" style="margin-top:8px;color:var(--amb)">${esc(r.error||'')}</p>`}
  <div class="acts"><button class="btn" data-dev="log">${logOpen?'Hide log':'Show log'}</button></div>${logOpen?`<pre class="log">${esc(logTxt||'Loading…')}</pre>`:''}`)}
 ${devCard('scr',DEVSVG.scr,'8.8″ display',scr&&!d.dashHidden?'ok':dev?'warn':'off',d.dashHidden?'Cluster window hidden':scr?`${scr.width}×${scr.height} · ${esc(scr.model||scr.name)}`:dev&&d.dashScreen&&d.dashScreen.wrongMode?`Showing as ${d.dashScreen.wrongMode.width}×${d.dashScreen.wrongMode.height}: set it to 1920×480 in Windows display settings`:dev?'Not connected: the cluster window stays hidden':'Checking…',
  `${F('Cluster screen',`<select data-b="g.DashScreen"><option value="auto" ${(cfg.DashScreen||'auto')=='auto'?'selected':''}>Automatic (the 8.8″ 1920×480)</option>${(d.screens||[]).map(x=>`<option value="${esc(x.key)}" ${cfg.DashScreen==x.key?'selected':''}>${esc((x.model||'Display')+' · '+x.width+'×'+x.height+(x.primary?' · main':''))}</option>`).join('')}${cfg.DashScreen&&cfg.DashScreen!='auto'&&!(d.screens||[]).some(x=>x.key==cfg.DashScreen)?`<option value="${esc(cfg.DashScreen)}" selected>${esc(cfg.DashScreen.replace('|',' · '))} (not connected)</option>`:''}</select>`)}
  ${F('If it\'s missing',seg('g.DashWhenMissing',cfg.DashWhenMissing||'hide',[['hide','Hide'],['main','Main screen']]),1)}
  <div class="kv"><span>Cluster window</span><b>${d.dashHidden?'Hidden by you':d.dashOpen?'Open':'Closed'}</b>${d.dashSeen!=null?`<span>Cluster page</span><b class="${d.dashSeen>=0&&d.dashSeen<10?'':'warn'}">${d.dashSeen<0?'not connected yet':d.dashSeen<10?'connected':'last seen '+d.dashSeen+' s ago'}</b>`:''}</div>
  <div class="acts">${d.dashHidden?`<button class="pri" data-dev="show">Show window</button>`:`<button class="btn" data-dev="hide">Hide window</button>${d.dashOpen?`<button class="btn" data-dev="open">Reopen</button>`:`<button class="pri" data-dev="open">Open cluster</button>`}`}</div>
  <div style="font-size:12px;color:var(--mute);margin:10px 0 4px">Preview on the cluster</div><div class="fx"><button data-act="show-idle">Standby</button><button data-act="show-hold">Hold</button><button data-act="startup">Startup</button><button data-act="show-drive">Dash</button></div>
  <div style="font-size:12px;color:var(--mute);margin:10px 0 4px">Test pattern</div><div class="fx">${tp.map(([k,l])=>`<button data-tp="${k}" aria-pressed="${scrTest==k}">${l}</button>`).join('')}</div>`)}
 ${devCard('sh',DEVSVG.sh,'SimHub',dev?'ok':'off',dev?(d.game?`Game: ${d.game}`:'Running · no game'):'Checking…',`${gameMatch(d)}<div class="kv"><span>Plugin</span><b>v${esc(d.version||'?')}</b><span>Config</span><b title="${esc(d.config||'')}">${esc((d.config||'').split('\\').pop())}</b></div>`)}
 ${devCard('sd',DEVSVG.sd,'Stream Deck & buttons','ok','Web requests',`<p class="p" style="margin:0 0 8px">Add a <b style="color:var(--ink)">Website</b> or web-request action on a Stream Deck key with one of these addresses. Tap Test to try one.</p>
  <div class="acts2">${SD.map(([k,l])=>`<div class="sdrow"><span>${l}</span><button class="btn" data-sdtest="${k}">Test</button><button class="btn" data-copy="${esc(sdUrl(k))}" aria-label="Copy address">${icon('copy')}</button></div>`).join('')}</div>
  <p class="p" style="margin-top:8px">With the built-in <b style="color:var(--ink)">Website</b> action, tick "GET request in background" so no browser opens.</p>`)}
 ${devCard('udp',DEVSVG.udp,'Your game (UDP)',u.secondsAgo>=0&&u.secondsAgo<3?'ok':u.packets?'warn':'off',u.packets?(u.secondsAgo<3?`Receiving · ${u.packets} packets`:`Last packet ${u.secondsAgo}s ago`):`Listening on port ${u.port||cfg.CustomUdpPort}`,
  `<div class="kv"><span>Values</span><b>${esc((u.keys||[]).join(', ')||'none yet')}</b></div>`)}
 </div>`}
async function pollStatus(){if(!LIVE)return;try{dev=await(await fetch('/api/status',{cache:'no-store'})).json()}catch(e){dev=null}if(mode=='device'&&!document.activeElement?.closest('#side'))renderSide();status()}
function fxFrame(now){const t=Math.max(0,(now-fxT0)/1000),c=rgb(fxCol),f=[];
 for(let i=0;i<60;i++){let v=[0,0,0];
  if(ringFx=='identify')v=Math.floor(t*4)%2==0&&t<3?[255,255,255]:[0,0,0];
  else if(ringFx=='solid')v=c;
  else if(ringFx=='breathe'){const k=(Math.sin(t*3)+1)/2;v=c.map(x=>x*k)}
  else if(ringFx=='chase'){const h=(t*30)%60,dd=(h-i+60)%60;v=dd<8?c.map(x=>x*(1-dd/8)):[0,0,0]}
  else if(ringFx=='rainbow'){const hh=(((i/60+t*.25)%1+1)%1)*6,x=1-Math.abs(hh%2-1),seg=[[1,x,0],[x,1,0],[0,1,x],[0,x,1],[x,0,1],[1,0,x]][Math.floor(hh)%6];v=seg.map(q=>q*255)}
  f.push(v.map(Math.round))}
 if(ringFx=='identify'&&t>3){ringFx='normal';renderSide()}
 return f}
function pushFx(f){if(!LIVE||fxBusy)return;fxBusy=true;fetch('/api/ringraw',{method:'POST',body:JSON.stringify(f)}).catch(()=>{}).finally(()=>fxBusy=false)}
function setScreenTest(m){scrTest=m;if(LIVE)fetch('/api/screentest',{method:'POST',body:m}).catch(()=>{})}

/* ---------- test bench: hand-set values drive the editor + the real hardware ---------- */
let src='demo',benchOpen=false,hitUntil=0;
const man={_RpmPct:72,[P+'Gear']:3,[P+'SpeedKmh']:142,[P+'Throttle']:65,[P+'Brake']:0,[P+'FuelPercent']:58,[P+'CarDamagesMax']:22,[P+'TurboPercent']:40,[P+'Position']:3,'custom:health':78,'custom:armor':60,'custom:special':.5,'custom:ammo':24,'custom:kills':3,[P+'TCActive']:0,[P+'ABSActive']:0,[P+'PitLimiterOn']:0,[P+'Flag_Yellow']:0};
const BENCH=[['_RpmPct','RPM',0,100,1,v=>v+'%'],[P+'Gear','Gear',-1,8,1,v=>v<0?'R':v==0?'N':v],[P+'SpeedKmh','Speed',0,350,1,v=>v],[P+'Throttle','Throttle',0,100,1,v=>v+'%'],[P+'Brake','Brake',0,100,1,v=>v+'%'],
 [P+'FuelPercent','Fuel',0,100,1,v=>v+'%'],[P+'CarDamagesMax','Damage',0,100,1,v=>v+'%'],[P+'TurboPercent','Boost',0,100,1,v=>v+'%'],[P+'Position','Position',1,24,1,v=>'P'+v],
 ['custom:health','Health',0,100,1,v=>v],['custom:armor','Armor',0,100,1,v=>v],['custom:special','Special',0,1,.01,v=>Math.round(v*100)+'%'],['custom:ammo','Ammo',0,60,1,v=>v]];
const TOG=[[P+'TCActive','TC'],[P+'ABSActive','ABS'],[P+'PitLimiterOn','Pit limiter'],[P+'Flag_Yellow','Yellow flag']];
function renderBench(){const b=$('#bench');b.hidden=!(src=='test'&&benchOpen);if(b.hidden)return;
 b.innerHTML=`<h3>Test values <button class="icon" id="benchX" aria-label="Close test values">${icon('x')}</button></h3>
 ${BENCH.map(([k,l,mn,mx,st,f])=>`<label class="sl">${l}<input type="range" min="${mn}" max="${mx}" step="${st}" data-man="${esc(k)}" value="${man[k]}"><b>${f(man[k])}</b></label>`).join('')}
 <div class="tg">${TOG.map(([k,l])=>`<button data-mt="${esc(k)}" aria-pressed="${!!man[k]}">${l}</button>`).join('')}</div>
 <button class="hit" id="hitBtn">Take a hit!</button><p class="p" style="margin-top:8px">RPM at ${cfg.FallbackShiftPercent}%+ triggers the shift flash. ${LIVE?'These values drive the real ring and screen.':''}</p>`}
function manTel(now){const o=Object.assign(demo(now/1000),man),g=+man[P+'Gear'];o[P+'Gear']=g<0?'R':g==0?'N':String(g);o._Shift=man._RpmPct>=cfg.FallbackShiftPercent;o[P+'Rpms']=man._RpmPct*80;o[P+'MaxRpm']=8000;
 o[P+'CurrentLapTime']=(now/1000)%100;o[P+'LastLapTime']=101.381;o[P+'BestLapTime']=100.902;o['PersistantTrackerPlugin.SessionBestLiveDeltaSeconds']=-.124;o[P+'Clutch']=0;o['custom:hit']=now<hitUntil?1:0;o[P+'CarDamagesAvg']=man[P+'CarDamagesMax']*.6;o[P+'Fuel']=man[P+'FuelPercent']*.6;return o}
function renderSrc(){document.querySelectorAll('[data-src]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.src==src));$('#demoCtl').style.display=src=='demo'?'':'none';renderBench()}

function renderPages(){const el=$('#pages');if(!el)return;const ps=P_().Dash.pages;el.hidden=mode!='screen';if(mode!='screen')return;
 el.innerHTML=ps.map((g,i)=>`<button data-page="${i}" aria-pressed="${i==curPage}">${esc(g.name||'Page '+(i+1))}</button>`).join('')+`<button id="addPg" aria-label="Add page" title="Add page">${icon('plus')}</button>`}

/* ---------- ring svg ---------- */
let leds=[],glows=[];
function buildRing(){const s=$('#ringsvg');let h=`<defs><linearGradient id="bz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262c35"/><stop offset=".5" stop-color="#14181e"/><stop offset="1" stop-color="#0c0e12"/></linearGradient><filter id="gw" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter></defs>
 <rect x="1" y="1" width="${DW-2}" height="${DH-2}" rx="36" fill="url(#bz)" stroke="#3a424e" stroke-width="2"/><rect x="${PAD-8}" y="${PAD-8}" width="1936" height="496" rx="10" fill="#000" stroke="#000"/><g filter="url(#gw)">`;
 const geo=i=>{const[x,y,hz]=ledPos(i),w=hz?64:22,hh=hz?22:64;return{x:x-w/2,y:y-hh/2,w,h:hh}};
 for(let i=0;i<60;i++){const g=geo(i);h+=`<rect x="${g.x-5}" y="${g.y-5}" width="${g.w+10}" height="${g.h+10}" rx="9" opacity="0"/>`}
 h+='</g><g id="leds">';for(let i=0;i<60;i++){const g=geo(i);h+=`<rect data-led="${i}" x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="6" fill="#1d222a" stroke="#ffffff12"/>`}
 h+='</g><g id="zsel"></g>';s.innerHTML=h;leds=[...s.querySelectorAll('#leds rect')];glows=[...s.querySelectorAll('g[filter] rect')]}
function paintRing(f){f.forEach((c,i)=>{const on=c[0]+c[1]+c[2]>24,hx=hex(c);leds[i].setAttribute('fill',on?hx:'#1d222a');glows[i].setAttribute('fill',hx);glows[i].setAttribute('opacity',on?.9:0)})}
// outline LEDs. kind: sel (selected zone, dashed white) | new (red) | add (green) | cut (grey, crossed)
function zoneMarks(list,kind){if(!list.length)return'';const st={sel:['none','#fff','8 6'],new:['#ff3b3033','#ff3b30',''],add:['#30d15833','#30d158',''],cut:['#00000088','#8b95a4','4 5']}[kind];let h='';
 for(const i of list){const[x,y,hz]=ledPos(i),w=hz?78:36,hh=hz?36:78;h+=`<rect x="${x-w/2}" y="${y-hh/2}" width="${w}" height="${hh}" rx="10" fill="${st[0]}" stroke="${st[1]}" stroke-width="3" ${st[2]?`stroke-dasharray="${st[2]}"`:''} pointer-events="none"/>`;
  if(kind=='cut')h+=`<path d="M${x-10} ${y-10}L${x+10} ${y+10}M${x+10} ${y-10}L${x-10} ${y+10}" stroke="#fff" stroke-width="3" pointer-events="none"/>`}
 if(kind=='cut')return h;const[x0,y0]=ledPos(list[0]);return h+`<circle cx="${x0}" cy="${y0}" r="10" fill="#fff" stroke="#000" stroke-width="3" pointer-events="none"/>`}
function markZone(){const g=$('#zsel'),z=Z_();g.innerHTML=mode=='ring'&&z?zoneMarks(zl(z),'sel'):''}
/* ---------- ring editing: draw new zones, add / remove LEDs on the selected one ---------- */
const BRUSH={new:['New zone','plus'],add:['Add LEDs','plus'],cut:['Remove LEDs','minus']};
function brushNow(e){const z=Z_();if(!z||z.Auto)return'new';if(e&&e.altKey)return'cut';if(e&&e.shiftKey)return'add';return brush}
function brushSeg(){return`<div class="segc" role="group" aria-label="Brush">${Object.entries(BRUSH).map(([k,[l]])=>`<button data-brush="${k}" aria-pressed="${brushNow()==k}">${l}</button>`).join('')}</div>`}
function brushTip(){return{new:'Drag across the LEDs to draw another zone. Clicking a zone selects it.',add:'Click or drag over LEDs to add them to this zone. They are taken from any zone that had them.',cut:'Click or drag over this zone\'s LEDs to free them up.'}[brushNow()]+' Shortcuts: hold Shift to add, Alt to remove.'}
function ringHint(){const b=brushNow();return b=='add'?'Adding LEDs to '+Z_().Name+'. Click or drag. Esc when done':b=='cut'?'Removing LEDs from '+Z_().Name+'. Click or drag. Esc when done':'Drag across the LEDs to draw a zone. Click a zone to select it'}
// topmost zone on an LED
const zoneAt=(p,i)=>{for(let k=p.Zones.length-1;k>=0;k--)if(zl(p.Zones[k]).includes(i))return k;return-1};
// turn a range zone into an explicit LED list so single LEDs can be added or removed
const toList=z=>{z.Leds=zl(z);z.Reverse=false;return z.Leds};
// LEDs move to the zone being drawn. Lamps are overlays (they flash over everything), and linked edge-light zones are managed in Effects, so both keep theirs.
function takeLeds(p,run,keep){const gone=[];for(const z of p.Zones){if(z===keep||z.Auto||z.Type=='flag')continue;const L=zl(z);if(!L.some(i=>run.includes(i)))continue;
  z.Leds=L.filter(i=>!run.includes(i));z.Reverse=false;if(!z.Leds.length)gone.push(z)}
 p.Zones=p.Zones.filter(z=>!gone.includes(z));return gone.map(z=>z.Name)}
// contiguous run around the ring from the start LED, following the pointer's direction (wraps past the corner)
function stroke(d,i){if(i==d.last)return;let step=((i-d.last+90)%60)-30;d.pos+=step;d.last=i;d.moved=true;const n=Math.min(59,Math.abs(d.pos)),s=Math.sign(d.pos)||1;d.run=Array.from({length:n+1},(_,k)=>(((d.a+s*k)%60)+60)%60)}

/* ---------- canvas fit + floating toolbar ---------- */
let scale=1;
function fit(){const c=$('#canvas'),narrow=innerWidth<=1020,s=narrow?(c.clientWidth-20)/DW:Math.min((c.clientWidth-40)/DW,(c.clientHeight-170)/DH);scale=Math.max(.1,s);
 $('#device').style.width=DW*scale+'px';$('#device').style.height=DH*scale+'px';$('#scaler').style.transform=`scale(${scale})`;placeTool()}
function placeTool(){const t=$('#ftool'),w=mode=='screen'&&W_();if(!w||drag){t.classList.remove('on');return}
 const c=$('#canvas').getBoundingClientRect(),d=$('#device').getBoundingClientRect(),x=d.left-c.left+(PAD+w.x+w.w/2)*scale,y=d.top-c.top+(PAD+w.y)*scale-10;
 t.innerHTML=`<b>${esc(WT[w.type].n)}</b><button class="icon" data-z="front" title="Bring forward" aria-label="Bring forward">${icon('front')}</button><button class="icon" data-z="back" title="Send back" aria-label="Send back">${icon('back')}</button><button class="icon" id="dupW2" title="Duplicate" aria-label="Duplicate">${icon('copy')}</button><button class="icon" id="delW2" title="Delete" aria-label="Delete">${icon('trash')}</button>`;
 t.style.left=Math.max(110,Math.min(c.width-110,x))+'px';t.style.top=Math.max(44,y)+'px';t.classList.add('on')}

/* ---------- popovers & dialogs ---------- */
let popEl=null;
function closePop(){popEl&&popEl.remove();popEl=null}
function openPop(anchor,html,cls=''){closePop();const p=document.createElement('div');p.className='pop '+cls;p.innerHTML=html;document.body.appendChild(p);const r=anchor.getBoundingClientRect();
 let x=Math.min(r.left,innerWidth-p.offsetWidth-10),y=r.bottom+6;if(y+p.offsetHeight>innerHeight-10)y=Math.max(10,r.top-p.offsetHeight-6);p.style.left=Math.max(10,x)+'px';p.style.top=y+'px';popEl=p;return p}
function openPicker(btn){const b=btn.dataset.pick,curV=getB(b);
 const list=q=>DATA.map(([g,l])=>{const it=l.filter(([k,n])=>!q||n.toLowerCase().includes(q)||k.toLowerCase().includes(q));return it.length?`<h4>${g}</h4>`+it.map(([k,n])=>`<button data-pv="${esc(k)}" aria-current="${k==curV}"><span>${esc(n)}</span>${lv(k)||''}</button>`).join(''):''}).join('')||'<p class="empty">No match. Use a custom property below.</p>';
 const p=openPop(btn,`<div class="q"><div>${icon('search')}<input placeholder="Search data…" aria-label="Search data"></div></div><div class="ls">${list('')}</div><div class="ft"><input placeholder="Custom SimHub property" value="${DATA.some(([,l])=>l.some(([k])=>k==curV))?'':esc(curV||'')}"><button class="btn" data-pv-custom="1">Use</button></div>`);
 p.dataset.target=b;const q=p.querySelector('.q input');q.focus();q.addEventListener('input',()=>p.querySelector('.ls').innerHTML=list(q.value.trim().toLowerCase()));
 q.addEventListener('keydown',e=>{if(e.key=='Enter'){const f=p.querySelector('[data-pv]');f&&f.click()}})}
const profName=p=>{const a=p.Game.split('|');return (typeof gameName=='function'&&gameName(a[0]))||a[0]};
function openProfiles(btn){const list=q=>cfg.Profiles.map((p,i)=>!q||p.Game.toLowerCase().includes(q)||profName(p).toLowerCase().includes(q)?`<button data-tab="${i}" aria-current="${i==cur}">${p.Dash.logo?`<img src="${esc(p.Dash.logo)}" alt="" style="width:34px;height:20px;object-fit:contain">`:`<i style="background:${esc(p.Dash.accent)}"></i>`}<span style="display:grid;text-align:left;min-width:0"><b style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(profName(p))}</b><small>${p.Dash.pages.length} page${p.Dash.pages.length>1?'s':''} · ${p.Zones.length} zones</small></span></button>`:'').join('')||'<p class="empty">No game matches.</p>';
 const P2=openPop(btn,`<div class="q"><div>${icon('search')}<input placeholder="Find a game…" aria-label="Find a game"></div></div><div class="ls">${list('')}</div><div class="ft"><button class="btn" style="flex:1" id="newp">${icon('plus')}New profile</button></div>`,'pmenu');
 const q=P2.querySelector('.q input');q.focus();q.addEventListener('input',()=>P2.querySelector('.ls').innerHTML=list(q.value.trim().toLowerCase()));q.addEventListener('keydown',e=>{if(e.key=='Enter'){const f=P2.querySelector('[data-tab]');f&&f.click()}})}
// font picker: searchable, each name shown in its own font
function openFonts(btn){const cur0=P_().Dash.font,list=q=>Object.keys(FONTS).filter(f=>!q||f.toLowerCase().includes(q)).map(f=>`<button data-font="${esc(f)}" aria-current="${f==cur0}"><span style="font:600 20px ${FONTS[f]}">${esc(f)}</span><small style="font:600 14px ${FONTS[f]}">4 · 212 km/h</small></button>`).join('')||'<p class="empty">No font matches.</p>';
 const P2=openPop(btn,`<div class="q"><div>${icon('search')}<input placeholder="Find a font…" aria-label="Find a font"></div></div><div class="ls">${list('')}</div>`);const q=P2.querySelector('.q input');q.focus();q.addEventListener('input',()=>P2.querySelector('.ls').innerHTML=list(q.value.trim().toLowerCase()))}
function dialog(title,body){const D=$('#dlg');D.innerHTML=`<div class="dh"><h2>${title}</h2><button class="icon" id="close" aria-label="Close">${icon('x')}</button></div><div class="db">${body}</div>`;D.showModal();return D}
let tplGame=null;
function openTemplates(forNew,game){const gk=game||tplGame||(GAMES.find(g=>g.g.split('|').some(a=>P_().Game.toLowerCase().includes(a.toLowerCase())))||{k:'all'}).k;tplGame=gk;
 const list=TEMPLATES().filter(x=>gk=='all'||x.game==gk);
 const D=dialog(forNew?'New profile':'Layouts',`<div class="segc tplf" role="group" style="margin-bottom:14px;flex-wrap:wrap">${[{k:'all',n:'All'},...GAMES].map(g=>`<button data-tplg="${g.k}" data-new="${forNew?1:''}" aria-pressed="${g.k==gk}">${esc(g.n)}</button>`).join('')}</div>
 <p class="p" style="margin-bottom:14px">${forNew?'Pick a starting point for the new profile. Everything can be changed afterwards.':'Replaces this profile\'s screen and ring (Ctrl+Z undoes it).'}</p><div class="tpl">${list.map(x=>`<button data-tpl="${x.key}" data-new="${forNew?1:''}"><div class="th"><div></div></div><b>${esc(x.title)}</b><small>${esc(x.blurb)}</small><small class="tg">${esc(GAMES.find(g=>g.k==x.game).n)} · ${x.p.Dash.pages.length} page${x.p.Dash.pages.length>1?'s':''}</small></button>`).join('')}</div>`);
 const t=demo(6.3);D.querySelectorAll('.tpl button').forEach(b=>{const x=list.find(q=>q.key==b.dataset.tpl),host=b.querySelector('.th>div'),s=b.querySelector('.th').clientWidth/1920;host.style.transform=`scale(${s})`;b.querySelector('.th').style.height=480*s+'px';buildDash(host,Object.assign({},x.p,{Dash:Object.assign({},x.p.Dash,{fx:Object.assign({},x.p.Dash.fx,{boot:false})})}),false,0)(t,true)})}
function openIO(){dialog('Import / export',`<p class="p" style="margin-bottom:10px">${LIVE?'Back up or restore every profile.':'In planning mode, paste this over the contents of <b>LianLiRing.json</b> in your SimHub folder. Or open the Cluster Studio app on the rig to save directly.'}</p><textarea id="iojson" spellcheck="false" aria-label="Config JSON">${esc(JSON.stringify(cfg,null,2))}</textarea><p class="p" id="iomsg"></p>
 <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="pri" id="copy">${icon('copy')}Copy</button><button class="btn" id="apply">Load pasted config</button><div class="grow"></div><button class="btn" id="reset">Reset all to presets</button></div>${LIVE?`<h3 style="margin:18px 0 8px;font-size:13px">Backups</h3><p class="p" style="margin-bottom:8px">SimHub keeps a copy of your setup from before each round of edits (one every 10 minutes, newest 30) and before every update.</p><div style="display:flex;gap:8px"><select id="bkSel" style="flex:1"><option>Loading…</option></select><button class="btn" id="bkRestore">Restore</button></div>`:''}`);
 if(LIVE)fetch('/api/backups',{cache:'no-store'}).then(r=>r.json()).then(l=>{const s=$('#bkSel');if(s)s.innerHTML=l.length?l.map(b=>`<option value="${esc(b.name)}">${esc(b.name.replace('LianLiRing-','').replace('.json','').replace('_',' ').replace(/(\d\d)(\d\d)(\d\d)$/,'$1:$2:$3'))}</option>`).join(''):'<option value="">No backups yet</option>'}).catch(()=>{})}
function openKeys(){dialog('Keyboard shortcuts',`<div class="keys">${[['Ctrl Z','Undo'],['Ctrl Shift Z','Redo'],['Ctrl S','Save'],['Delete','Remove the selected gauge or zone'],['Ctrl D','Duplicate gauge'],['Arrow keys','Nudge 10 px (one grid step in Grid mode)'],['Alt + arrows / drag','Fine moves, no snapping'],['Esc','Deselect'],['1 2 3 4','Screen · Ring · Effects · Devices'],['Space','Play / pause the demo lap'],['?','This list']].map(([k,v])=>`<span>${k.split(' ').map(x=>`<kbd>${x}</kbd>`).join(' ')}</span><span>${v}</span>`).join('')}</div>`)}

/* ---------- live link ---------- */
function allProps(c){const s=new Set([P+'Gear',P+'SpeedKmh',P+'Throttle',P+'Brake',P+'Clutch']);c.Profiles.forEach(p=>{(p.Dash.pages||[]).forEach(g=>g.widgets.forEach(w=>w.prop&&s.add(w.prop)));p.Zones.forEach(z=>z.Property&&s.add(z.Property))});DATA.forEach(([,l])=>l.forEach(([k])=>s.add(k)));return[...s]}
function resubscribe(){if(!LIVE)return;const k=allProps(cfg).join(',');if(k==subKey&&es)return;subKey=k;es&&es.close();
 es=new EventSource('/api/stream?p='+encodeURIComponent(k));es.onmessage=e=>{const was=live&&live._Running;live=JSON.parse(e.data);if(was!=live._Running){renderInsp();toast(live._Running?`${live._Game} detected`:'Game closed')}};es.onerror=()=>{live=null}}
function previewBody(){if(testPat)return{Config:Object.assign({},cfg,{Profiles:[{Game:'cal',ShiftFlash:'off',ShiftColor:[0,0,0],Zones:[Z({Type:'flag',Start:1,Length:6,Property:'custom:cal',Colors:[[120,0,0]]}),Z({Type:'flag',Start:0,Length:1,Property:'custom:cal',Colors:[[255,255,255]]})]}]}),Profile:0};return{Config:cfg,Profile:cur,Page:curPage}}
function pushPreview(){syncAuto();if(!LIVE||gameMode)return;clearTimeout(pvT);pvT=setTimeout(()=>fetch('/api/preview',{method:'POST',body:JSON.stringify(previewBody())}).catch(()=>{}),90)}
function pushSim(t){if(!LIVE||gameMode||simBusy||(live&&live._Running))return;simBusy=true;fetch('/api/simtel',{method:'POST',body:JSON.stringify(testPat?{_RpmPct:0,_Shift:false,'custom:cal':1}:t)}).catch(()=>{}).finally(()=>simBusy=false)}
function status(){const s=$('#status');
 if(!LIVE){s.dataset.s='off';s.lastChild.textContent='Planning mode';s.title='Open the Cluster Studio app on the rig PC to edit the hardware live';return}
 if(!live){s.dataset.s='off';s.lastChild.textContent='Connecting to SimHub…';return}
 if(live){const open=!!live._Open;if(open&&!wasOpen&&!gameMode)setGameMode(true,`${live._OpenGame||'A game'} started: switched to Game mode. Press Edit to tweak.`);wasOpen=open}
 const ringBad=dev&&dev.ring&&!dev.ring.connected;s.dataset.s=ringBad?'off':live._Running?'game':'live';s.lastChild.textContent=(gameMode?(live._Open?`Game · ${live._OpenGame}${live._Phase=='drive'?'':' · '+(live._Hold||'hold')}`:'Game · waiting for a game'):live._Running?`Live · ${live._Game}`:src=='test'?'Live · test bench':'Live · demo')+(ringBad?' · ring not connected':'');s.title=ringBad?(dev.ring.error||''):''}
// Cluster Studio (the app) found a newer ClusterStudio zip in Downloads
document.addEventListener('click',e=>{if(e.target.closest('#updBtn'))runUpdate()});
async function initLive(){if(!LOCAL)return;
 let fix=false;try{const r=await fetch('/api/config',{cache:'no-store'});if(!r.ok)return;const c=await r.json();if(Array.isArray(c.Profiles)&&c.Profiles.length){const raw=JSON.stringify(c);cfg=norm(c);saved=raw;last=JSON.stringify(cfg);fix=true;hist=[];fut=[]}}catch(e){return}
 // changes that never reached SimHub last time (window closed, SimHub restarted for an update): bring them back
 let draft=null;try{if(localStorage.getItem('clusterstudio_dirty')=='1')draft=JSON.parse(localStorage.getItem('clusterstudio'))}catch(e){}
 if(draft&&Array.isArray(draft.Profiles)&&draft.Profiles.length){cfg=norm(draft);last=JSON.stringify(cfg);setTimeout(()=>toast('Restored your unsaved changes'),600)}
 LIVE=true;cur=0;$('#save').textContent='Saved';setGameMode(false);checkUpdate(true);setInterval(()=>checkUpdate(true),6*3600e3);render();persist();setInterval(pushPreview,1500);setInterval(pollStatus,2000);pollStatus();toast('Connected to SimHub');
 addEventListener('pagehide',()=>{if(navigator.sendBeacon){if(last!=saved)navigator.sendBeacon('/api/config',last);navigator.sendBeacon('/api/preview/stop','');navigator.sendBeacon('/api/screentest','')}})}
// changes save to SimHub by themselves a moment after you make them
async function autoSave(){if(!LIVE||saving||last==saved)return;saving=true;const b=$('#save'),body=last;b.textContent='Saving…';
 try{const r=await fetch('/api/config',{method:'POST',body});if(!r.ok)throw 0;saved=body;b.textContent='Saved'}catch(e){b.textContent='Not saved';toast('Couldn\'t save. Is SimHub running? Retrying…');setTimeout(autoSave,3000)}
 saving=false;persist()}
async function save(){if(!LIVE){openIO();return}await autoSave();if(last==saved)toast('All changes are saved in SimHub')}

/* ---------- main loop ---------- */
function frame(now){let T=Tp;if(playing){T=(now-T0)/1000;Tp=T;$('#scrub').value=Math.round((T%24)*10)}
 const useLive=LIVE&&live&&live._Running;let t=useLive?live:src=='test'?manTel(now):demo(T);if(prevFx&&now-prevFx.t0<4500)t=fxPreviewTel(t,now-prevFx.t0);else prevFx=null;const fl=Math.floor(now*cfg.FlashHz*2/1000)%2==0;
 dashUp(t,fl);
 if(ringFx!='normal'){const f=fxFrame(now);paintRing(f);if(now-lastFx>40){lastFx=now;pushFx(f)}}
 else paintRing(testPat?ringFrame(cfg,previewBody().Config.Profiles[0],{'custom:cal':1},fl):ringFrame(cfg,P_(),t,fl));
 const stx=useLive?'<span class="lv">● Live game telemetry</span>':src=='test'?`<button class="btn" id="benchBtn" style="min-height:30px">${benchOpen?'Hide values':'Adjust values'}</button>`:`Demo lap · ${fmt({fmt:'time'},(T%24)*4.21)}`;if(stx!=lastStx){lastStx=stx;$('#simtxt').innerHTML=stx}
 if(now-lastSim>50){lastSim=now;pushSim(t);status()}requestAnimationFrame(frame)}

/* ---------- canvas interaction ---------- */
const toLocal=e=>{const r=$('#device').getBoundingClientRect();return[(e.clientX-r.left)/scale-PAD,(e.clientY-r.top)/scale-PAD]};
let drag=null;
function snap(w,alt){const g=[];if(alt)return g;const others=WS_().filter(o=>o!==w);
 const xs=[0,960,1920],ys=[0,240,480];others.forEach(o=>{xs.push(o.x,o.x+o.w/2,o.x+o.w);ys.push(o.y,o.y+o.h/2,o.y+o.h)});
 const best=(c,arr,edges)=>{let m=null;for(const e of edges)for(const a of arr){const d=a-(c+e);if(Math.abs(d)<=12&&(!m||Math.abs(d)<Math.abs(m.d)))m={d,a}}return m};
 const mx=best(w.x,xs,[0,w.w/2,w.w]);if(mx){w.x+=mx.d;g.push(`<i style="left:${mx.a-1}px;top:0;width:2px;height:480px"></i>`)}
 const my=best(w.y,ys,[0,w.h/2,w.h]);if(my){w.y+=my.d;g.push(`<i style="top:${my.a-1}px;left:0;height:2px;width:1920px"></i>`)}return g}
$('#device').addEventListener('pointerdown',e=>{closePop();
 if(mode=='screen'){const el=e.target.closest('.w');if(!el){if(e.target.closest('#screen')){selW=null;render()}return}
  if(selW!=el.dataset.id){selW=el.dataset.id;rebuildDash();renderSide();renderInsp()}
  const w=W_(),[x,y]=toLocal(e);drag={w,rz:e.target.closest('.rz')?.dataset.h||'',x,y,o:{x:w.x,y:w.y,w:w.w,h:w.h}};$('#device').setPointerCapture(e.pointerId);placeTool();e.preventDefault()}
 else if(mode=='ring'){const l=e.target.closest('[data-led]');if(!l)return;const i=+l.dataset.led;drag={a:i,last:i,pos:0,run:[i],moved:false,br:brushNow(e)};$('#zsel').innerHTML=zoneMarks([i],drag.br);e.preventDefault()}});
$('#device').addEventListener('pointermove',e=>{if(!drag)return;
 if(mode=='screen'){const[x,y]=toLocal(e),d=drag,w=d.w,dx=x-d.x,dy=y-d.y,r=v=>e.altKey?Math.round(v):Math.round(v/2)*2;let g=[];
  const G=GRID.on&&!e.altKey,q=v=>G?gs(v):r(v),o=d.o;
  if(d.rz){const h=d.rz;let L=o.x,T=o.y,R=o.x+o.w,B=o.y+o.h;
   if(h.includes('w'))L=Math.max(0,Math.min(R-40,q(o.x+dx)));if(h.includes('e'))R=Math.min(1920,Math.max(L+40,q(R+dx)));
   if(h.includes('n'))T=Math.max(0,Math.min(B-30,q(o.y+dy)));if(h.includes('s'))B=Math.min(480,Math.max(T+30,q(B+dy)));
   w.x=L;w.y=T;w.w=R-L;w.h=B-T;rebuildDash()}
  else{w.x=q(o.x+dx);w.y=q(o.y+dy);if(!G)g=snap(w,e.altKey);w.x=Math.max(0,Math.min(1920-w.w,w.x));w.y=Math.max(0,Math.min(480-w.h,w.y));const el=$(`.w[data-id="${CSS.escape(w.id)}"]`);if(el){el.style.left=w.x+'px';el.style.top=w.y+'px'}}
  g.push(`<span class="gsz" style="left:${w.x}px;top:${Math.max(0,w.y-46)}px">${w.x}, ${w.y} · ${w.w} × ${w.h}</span>`);
  $('#guides').innerHTML=g.join('')}
 else{const l=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-led]');if(l)stroke(drag,+l.dataset.led);const z=Z_();
  $('#zsel').innerHTML=(drag.br!='new'&&z?zoneMarks(zl(z).filter(i=>!(drag.br=='cut'&&drag.run.includes(i))),'sel'):'')+zoneMarks(drag.br=='cut'&&z?drag.run.filter(i=>zl(z).includes(i)):drag.run,drag.br)}});
$('#device').addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;$('#guides').innerHTML='';
 if(mode=='screen'){commit();renderInsp();placeTool();return}
 ringEdit(d)});
function ringEdit(d){const p=P_(),sel=Z_(),run=d.run,done=()=>{commit();render()};
 if(d.br=='new'){
  if(!d.moved){const k=zoneAt(p,d.a);selZ=k;if(k<0)brush='new';render();return}   // click: select whatever is there
  const z=Z({Name:'Zone '+(p.Zones.length+1),Leds:run.slice(),Property:P+'SpeedKmh',Max:250,Colors:[[10,132,255]]});
  const gone=takeLeds(p,run,null);p.Zones.push(z);selZ=p.Zones.length-1;done();
  toast(gone.length?`Zone added. Replaced ${gone.join(', ')}`:'Zone added. Pick its data on the right');return}
 if(!sel)return;
 if(d.br=='add'){
  const L=toList(sel),add=run.filter(i=>!L.includes(i));if(!add.length)return markZone();
  const gone=takeLeds(p,add,sel);sel.Leds=L.concat(add);selZ=p.Zones.indexOf(sel);done();if(gone.length)toast('Removed '+gone.join(', ')+' (no LEDs left)');return}
 if(d.br=='cut'){
  const L=zl(sel);if(!d.moved&&!L.includes(d.a)){const k=zoneAt(p,d.a);if(k>=0){selZ=k;render()}else markZone();return}   // click outside the zone: select that one instead
  const left=L.filter(i=>!run.includes(i));if(left.length==L.length)return markZone();
  if(!left.length){p.Zones.splice(selZ,1);selZ=-1;brush='new';done();toast(sel.Name+' removed (no LEDs left) · Ctrl+Z to undo');return}
  sel.Leds=left;sel.Reverse=false;done()}}
// drag gauges in from the library
document.addEventListener('dragstart',e=>{const b=e.target.closest&&e.target.closest('[data-add]');if(b){e.dataTransfer.setData('text/plain',b.dataset.add);e.dataTransfer.effectAllowed='copy'}});
$('#canvas').addEventListener('dragover',e=>{if(mode=='screen'){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
$('#canvas').addEventListener('drop',e=>{const t=e.dataTransfer.getData('text/plain');if(!WT[t]||mode!='screen')return;e.preventDefault();const[x,y]=toLocal(e);addW(t,x,y)});
function addW(t,cx,cy){const w=Wg(t,0,0,WT[t].def.w,WT[t].def.h);w.w=Math.min(w.w,1920);w.h=Math.min(w.h,480);
 w.x=Math.round(Math.max(0,Math.min(1920-w.w,(cx??960)-w.w/2)));w.y=Math.round(Math.max(0,Math.min(480-w.h,(cy??240)-w.h/2)));WS_().push(w);selW=w.id;commit();render();toast(WT[t].n+' added')}

/* ---------- events ---------- */
function act(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset,p=P_();
 if(d.src){src=d.src;benchOpen=src=='test';renderSrc();return}
 if(b.id=='benchBtn'){benchOpen=!benchOpen;lastStx='';renderBench();return}
 if(b.id=='benchX'){benchOpen=false;lastStx='';renderBench();return}
 if(d.mt){man[d.mt]=man[d.mt]?0:1;b.setAttribute('aria-pressed',!!man[d.mt]);return}
 if(b.id=='hitBtn'){hitUntil=performance.now()+700;return}
 if(d.fx){ringFx=d.fx;fxT0=performance.now();if(ringFx!='normal'&&testPat){testPat=false;pushPreview()}renderSide();if(mode=='device')renderInsp();return}
 if(d.fxc){fxCol=d.fxc;renderSide();return}
 if(d.tp!=null){setScreenTest(d.tp);renderSide();return}
 if(d.dev=='log'){logOpen=!logOpen;if(logOpen&&LIVE)fetch('/api/log').then(r=>r.json()).then(l=>{logTxt=l.join('\n');renderSide()}).catch(()=>{});renderSide();return}
 if(d.sdtest){if(!LIVE){toast('Connect on the rig to test');return}fetch('/api/action/'+d.sdtest).then(r=>r.json()).then(r=>{toast(r.ok?`${d.sdtest.split('?')[0]} → page ${r.page}, ring ${r.brightness}%${r.ringOff?' (off)':''}`:r.error);pushPreview()}).catch(()=>toast('Could not reach SimHub'));return}
 if(d.copy){navigator.clipboard.writeText(d.copy).then(()=>toast('Address copied'),()=>toast(d.copy));return}
 if(d.dev){const m={reconnect:'/api/ringreconnect',open:'/api/launch',close:'/api/closedash',hide:'/api/dash/hide',show:'/api/dash/show'}[d.dev];fetch(m,{method:'POST',body:''}).then(r=>r.json()).then(r=>{toast(r.message||(d.dev=='reconnect'?'Reconnecting the ring…':'Done'));setTimeout(pollStatus,600)}).catch(()=>toast('Could not reach SimHub'));return}
 if(d.b&&d.b.startsWith('c.')){const k=d.b.slice(2);cpost('/api/settings',{[k]:d.v=='true'}).then(r=>{compSet=r;renderSide();toast(k=='tray'?(r.tray?'Tray icon on':'Tray icon off'):'Saved')}).catch(()=>toast('The Cluster Studio app isn\'t answering'));return}
 if(d.b!=null&&d.v!=null){setB(d.b,conv(b,d.v));commit();after(true);return}
 if(d.fxsel){selFx=d.fxsel;renderSide();renderInsp();return}
 if(b.id=='addEdge'){openPop(b,`<div class="ls"><h4>Add edge light</h4>${EDGE_PRESETS.map(([k,n,dsc])=>`<button data-epre="${k}"><span style="display:grid;text-align:left"><b style="font-weight:600">${n}</b><small>${dsc}</small></span></button>`).join('')}</div>`,'epop');return}
 if(d.epre){const D=P_().Dash;ensureEdges(D);D.edges.push(edgePreset(d.epre));selFx='e:'+(D.edges.length-1);closePop();commit();rebuildDash();renderSide();renderInsp();toast('Edge light added');return}
 if(b.id=='dupEdge'){const D=P_().Dash,i=EI(),n=JSON.parse(JSON.stringify(D.edges[i]));n.id='e'+Date.now().toString(36);n.name+=' copy';D.edges.splice(i+1,0,n);selFx='e:'+(i+1);commit();after(true);return}
 if(b.id=='delEdge'){const D=P_().Dash,i=EI();const n=D.edges[i].name;D.edges.splice(i,1);selFx=D.edges.length?'e:'+Math.max(0,i-1):'pop';commit();after(true);toast(n+' deleted · Ctrl+Z to undo');return}
 if(d.side){const L=EL_(),i=L.sides.indexOf(d.side);if(i>=0)L.sides.splice(i,1);else L.sides.push(d.side);L.sides.sort((x,y)=>SIDES.indexOf(x)-SIDES.indexOf(y));commit();after(true);return}
 if(d.sides){EL_().sides={all:SIDES.slice(),top:['top'],lr:['right','left'],bottom:['bottom']}[d.sides];commit();after(true);return}
 if(d.gofx){mode='effects';const i=P_().Dash.edges.findIndex(e=>e.id==d.gofx);selFx='e:'+Math.max(0,i);render();return}
 if(b.id=='prevFx'){if(selFx.startsWith('e:')){const L=EL_();if(L&&!L.on){L.on=true;commit()}}else{const fx=P_().Dash.fx;if(!fx[selFx]){fx[selFx]=true;commit()}}prevFx={k:selFx,t0:performance.now()};rebuildDash();renderSide();renderInsp();return}
 if(d.mode){mode=d.mode;if(mode!='device'){if(testPat){testPat=false;pushPreview()}ringFx='normal';if(scrTest)setScreenTest('')}render();return}
 if(d.pick){openPicker(b);return}
 if(d.cp){popEl&&popEl.classList.contains('cpop')&&popEl.dataset.target==d.cp?closePop():openColor(b);return}
 if(d.page!=null){curPage=+d.page;selW=null;render();pushPreview();return}
 if(b.id=='addPg'){P_().Dash.pages.push(pg('Page '+(P_().Dash.pages.length+1),[]));curPage=P_().Dash.pages.length-1;selW=null;commit();render();toast('Page added');return}
 if(b.id=='dupPg'){const ps=P_().Dash.pages,c=JSON.parse(JSON.stringify(PG_()));c.name+=' copy';c.widgets.forEach(w=>w.id='w'+Date.now().toString(36)+(wid++));ps.splice(curPage+1,0,c);curPage++;commit();render();toast('Page duplicated');return}
 if(b.id=='delPg'){const ps=P_().Dash.pages;if(ps.length>1){ps.splice(curPage,1);curPage=Math.max(0,curPage-1);selW=null;commit();render();toast('Page deleted · Ctrl+Z to undo')}return}
 if(d.pv!=null||d.pvCustom){const pop=b.closest('.pop'),v=d.pvCustom?pop.querySelector('.ft input').value.trim():d.pv;if(!v)return;setB(pop.dataset.target,v);closePop();commit();after(true);return}
 if(d.tab!=null){cur=+d.tab;curPage=0;selW=null;selZ=-1;closePop();render();pushPreview();return}
 const id=b.id;
 if(id=='profBtn'){popEl&&popEl.classList.contains('pmenu')?closePop():openProfiles(b);return}
 if(id=='newp'){closePop();openTemplates(true);return}
 if(d.add){addW(d.add);return}
 if(d.selw){selW=d.selw;render();return}
 if(d.selz!=null){selZ=+d.selz;if(!Z_()||Z_().Auto)brush='new';render();return}
 if(d.tplg){openTemplates(!!d.new,d.tplg);return}
 if(d.tpl){const x=TEMPLATES().find(q=>q.key==d.tpl);curPage=0;if(d.new){cfg.Profiles.push(JSON.parse(JSON.stringify(x.p)));cur=cfg.Profiles.length-1}else cfg.Profiles[cur]=Object.assign(JSON.parse(JSON.stringify(x.p)),{Game:p.Game});selW=null;selZ=-1;cfg.Profiles.forEach(q=>q.Dash&&ensureEdges(q.Dash));$('#dlg').close();commit();render();toast(x.title+' layout loaded');return}
 if(id=='tplBtn'){openTemplates(false);return}
 if(d.z){const a=WS_(),w=W_(),i=a.indexOf(w);if(d.z=='front'&&i<a.length-1)[a[i],a[i+1]]=[a[i+1],a[i]];if(d.z=='back'&&i>0)[a[i],a[i-1]]=[a[i-1],a[i]];commit();render();return}
 if(id=='dupW'||id=='dupW2'){const w=W_();if(!w)return;const n=Object.assign(JSON.parse(JSON.stringify(w)),{id:'w'+Date.now().toString(36)+(wid++),x:Math.min(1920-w.w,w.x+30),y:Math.min(480-w.h,w.y+30)});WS_().push(n);selW=n.id;commit();render();toast('Duplicated');return}
 if(id=='delW'||id=='delW2'){const a=WS_();a.splice(a.indexOf(W_()),1);selW=null;commit();render();toast('Deleted · Ctrl+Z to undo');return}
 if(d.gadd){const arr=getB(d.gadd);arr.push(d.rgb?[...arr[arr.length-1]]:arr[arr.length-1]);commit();after(true);return}
 if(d.gdel){getB(d.gdel).pop();commit();after(true);return}
 if(d.zt){const z=Z_();z.Type=d.zt;if(d.zt=='flag'){z.Colors=[z.Colors[0]];if(!z.Property)z.Property=P+'TCActive'}if(d.zt=='rpm')z.Colors=[G,Y,R];commit();after(true);return}
 if(d.usefor){const al=p.Game.split('|');if(!al.some(a=>a.toLowerCase()==d.usefor.toLowerCase()))p.Game=al.concat(d.usefor).join('|');commit();render();save();toast(`${p.Game.split('|')[0]} now loads for ${d.usefor}`);return}
 if(d.upd){if(d.upd=='run')runUpdate();else if(d.upd=='check')checkUpdate(false,true);else if(d.upd=='pc')window.open('http://127.0.0.1:34600/pc','_blank');else pickUpdate();return}
 if(d.grid){GRID.on=d.grid=='grid';saveGrid();renderGrid();toast(GRID.on?'Snap to grid · Alt to place freely':'Free placement');return}
 if(d.hit){if(d.hit=='wreck'){DEMO_EV.wreck=performance.now()+6000;toast('Wrecked for 6 s')}else{DEMO_EV.hit={t:performance.now(),ang:+d.hit,sev:.85};DEMO_EV.seq++;toast('Hit from the '+{0:'front','-90':'left',90:'right',180:'rear'}[d.hit])}return}
 if(b.id=='limForget'){fetch('/api/action/limiter-forget').then(r=>r.json()).then(j=>toast(j.message||'Done')).catch(()=>toast('Couldn\'t reach SimHub'));return}
 if(b.id=='wf2Setup'){fetch('/api/action/wf2-setup').then(r=>r.json()).then(j=>toast(j.message||'Done')).catch(()=>toast('Couldn\'t reach SimHub'));return}
 if(d.act){if(gameMode){toast('Switch to Edit to preview screens');return}fetch('/api/action/'+d.act).then(()=>toast({'show-idle':'Showing the standby screen for 20 s','show-hold':'Showing the hold screen for 20 s',startup:'Playing the startup','show-drive':'Back to the dash'}[d.act])).catch(()=>{});return}
 if(d.gm){setGameMode(d.gm=='game');return}
 if(b.id=='logoX'){const t=P_().Dash;delete t.logo;commit();render();return}
 if(b.id=='logoPick'){const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.onchange=()=>{const f=inp.files[0];if(!f)return;const img=new Image();img.onload=()=>{const k=Math.min(1,720/img.width,360/img.height),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);P_().Dash.logo=c.toDataURL('image/png');URL.revokeObjectURL(img.src);commit();render();toast('Standby image set')};img.src=URL.createObjectURL(f)};inp.click();return}
 if(b.id=='fontBtn'){openFonts(b);return}
 if(d.font){P_().Dash.font=d.font;closePop();commit();render();return}
 if(b.id=='addRule'){const D=P_().Dash;hubPrep(D);D.carRules.push({when:'before',v:1990,page:0});commit();render();return}
 if(d.delrule!=null){P_().Dash.carRules.splice(+d.delrule,1);commit();render();return}
 if(b.id=='logoFind'){const term=profName(P_());b.textContent='Searching…';fetch('/api/logo?term='+encodeURIComponent(term)).then(r=>r.json()).then(j=>{if(j.error){toast(j.error);render();return}
   const img=new Image();img.onload=()=>{const k=Math.min(1,640/img.width,300/img.height),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);P_().Dash.logo=c.toDataURL('image/png');commit();render();toast('Logo found: '+j.name)};img.src=j.image}).catch(()=>{toast('Couldn\'t reach Steam');render()});return}
 if(b.id=='sdZip'){sdZip();return}
 if(d.brush){brush=d.brush;render();return}
 if(id=='revZ'){const z=Z_();if(z){z.Leds=zl(z).reverse();z.Reverse=false;commit();render()}return}
 if(id=='delZ'){p.Zones.splice(selZ,1);selZ=-1;brush='new';commit();render();toast('Zone deleted · Ctrl+Z to undo');return}
 if(id=='upZ'||id=='dnZ'){const z=p.Zones,j=id=='upZ'?selZ+1:selZ-1;if(j>=0&&j<z.length){[z[selZ],z[j]]=[z[j],z[selZ]];selZ=j;commit();render()}return}
 if(d.qz){const q={rpm:rpmZ(),health:Z({Name:'Health',Start:54,Length:6,Property:P+'CarDamagesMax',Invert:true,ColorMode:'value',Colors:[R,Y,G]}),lamp:Z({Name:'Warning',Type:'flag',Start:24,Length:6,Property:P+'TCActive',Colors:[[255,214,10]],Flash:true})}[d.qz];p.Zones.push(q);selZ=p.Zones.length-1;commit();render();toast(q.Name+' added');return}
 if(id=='dupP'){cfg.Profiles.splice(cur+1,0,Object.assign(JSON.parse(JSON.stringify(p)),{Game:p.Game.split('|')[0]+' copy'}));cur++;commit();render();toast('Profile duplicated');return}
 if(id=='delP'){if(cfg.Profiles.length>1){const n=p.Game.split('|')[0];if(!confirm(`Delete the whole ${n} game profile, with all its pages?`))return;cfg.Profiles.splice(cur,1);cur=Math.max(0,cur-1);commit();render();toast(n+' deleted · Ctrl+Z to undo')}return}
 if(d.adddet){p.Game=p.Game+'|'+live._Game;commit();after(true);toast('Added '+live._Game);return}
 if(d.off){cfg.RingOffset+=+d.off;commit();after(true);return}
 if(id=='testPat'){testPat=!testPat;if(testPat)ringFx='normal';pushPreview();renderInsp();renderSide();return}
 if(id=='launch'){$('#launchMsg').textContent='Opening…';fetch('/api/launch',{method:'POST',body:''}).then(r=>r.json()).then(r=>$('#launchMsg').textContent=r.message).catch(()=>$('#launchMsg').textContent='Could not reach SimHub.');return}
 if(id=='play'){togglePlay();return}
 if(id=='undo'){undo();return}if(id=='redo'){redo();return}if(id=='save'){save();return}if(id=='io'){openIO();return}if(id=='help'){openKeys();return}
 if(id=='close'){$('#dlg').close();return}
 if(id=='copy'){const ta=$('#iojson');navigator.clipboard.writeText(ta.value).then(()=>toast('Copied'),()=>{ta.select();toast('Press Ctrl+C to copy')});return}
 if(id=='bkRestore'){const n=$('#bkSel').value;if(!n)return;fetch('/api/backup?name='+encodeURIComponent(n),{cache:'no-store'}).then(r=>r.json()).then(c=>{if(!Array.isArray(c.Profiles))throw 0;cfg=norm(c);cur=0;commit();render();$('#dlg').close();toast('Backup restored (Ctrl+Z undoes it)')}).catch(()=>toast('Couldn\'t read that backup'));return}
 if(id=='apply'){try{const c=JSON.parse($('#iojson').value);if(!Array.isArray(c.Profiles))throw 0;cfg=norm(c);cur=0;commit();render();$('#dlg').close();toast('Config loaded')}catch(er){$('#iomsg').textContent='That isn’t a valid config: it needs a "Profiles" list.'}return}
 if(id=='reset'){cfg=norm(fresh());cur=0;commit();render();$('#dlg').close();toast('Reset to presets · Ctrl+Z to undo')}
}
function fxPreviewTel(t,ms){const o=Object.assign({},t),s=ms/1000,k=prevFx.k;
 if(k.startsWith('e:')){const L=(P_().Dash.edges||[])[+k.slice(2)];if(!L)return o;
  if(L.src=='rpm'){const r=Math.min(1,s/2.4);o._RpmPct=50+50*r;o._Shift=r>=.97}
  else if(L.kind=='level'){o[L.prop]=L.min+(L.max-L.min)*Math.abs(Math.sin(s*1.2))}
  else if(L.kind=='trigger'){o[L.prop]=(s%1.4)<.8?L.thr+1:L.thr-1}
  else{o[L.prop]=Math.floor(s/1.1)*(Number(L.thr)+1)}
  return o}
 if(k=='edge'){const r=Math.min(1,s/2.2);o._RpmPct=55+45*r;o._Shift=r>=.97}
 if(k=='brake')o[P+'Brake']=Math.abs(Math.sin(s*1.4))*100;
 if(k=='hit')o['custom:hit']=(s%1.5)<.15?1:0;
 if(k=='lines')o[P+'SpeedKmh']=Math.min(330,60+s*120);
 if(k=='pop')o[P+'Gear']=String(1+Math.floor(s/.6)%6);
 return o}
function togglePlay(){playing=!playing;if(playing)T0=performance.now()-Tp*1000;$('#play').innerHTML=icon(playing?'pause':'play')}
document.addEventListener('click',e=>{if(popEl&&!popEl.contains(e.target)&&!e.target.closest('[data-pick],#profBtn,[data-cp]'))closePop();if(popEl&&popEl.classList.contains('cpop')&&popEl.contains(e.target))return;act(e)});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id=='gameQ'){const S=$('#side');S.dataset.q=t.value.trim().toLowerCase();const pos=t.selectionStart;renderSide();const n=$('#gameQ');n.focus();n.setSelectionRange(pos,pos);return}
 if(t.id=='scrub'){playing=false;$('#play').innerHTML=icon('play');Tp=t.value/10;return}
 if(t.dataset.man){man[t.dataset.man]=+t.value;const f=BENCH.find(x=>x[0]==t.dataset.man);t.nextElementSibling.textContent=f[5](+t.value);return}
 if(t.type=='range'&&t.nextElementSibling&&t.nextElementSibling.dataset.suf!=null)t.nextElementSibling.textContent=t.value+t.nextElementSibling.dataset.suf;
 if(t.dataset.b){setB(t.dataset.b,conv(t,t.type=='checkbox'?t.checked:t.value));after(!!t.dataset.re||t.tagName=='SELECT')}});
document.addEventListener('change',e=>{if(e.target.id=='gsize'){GRID.size=+e.target.value;saveGrid();renderGrid();return}if(e.target.dataset.b){commit();if(e.target.type=='color'||e.target.type=='number')renderInsp()}});
document.addEventListener('mouseover',e=>{const b=e.target.closest&&e.target.closest('[data-selw]');const id=b?b.dataset.selw:null;if(id!=hovW){document.querySelectorAll('.w.hov').forEach(x=>x.classList.remove('hov'));hovW=id;if(id)$(`.w[data-id="${CSS.escape(id)}"]`)?.classList.add('hov')}});
document.addEventListener('keydown',e=>{
 if(e.key=='Escape'&&popEl){closePop();return}
 const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey,typing=/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)||$('#dlg').open;
 if(mod&&k=='s'){e.preventDefault();save();return}
 if(typing)return;
 if(mod&&k=='z'){e.preventDefault();e.shiftKey?redo():undo();return}
 if(mod&&k=='y'){e.preventDefault();redo();return}
 if(e.key=='?'){openKeys();return}
 if(['1','2','3','4'].includes(e.key)&&!mod){document.querySelector(`[data-mode=${['screen','ring','effects','device'][+e.key-1]}]`).click();return}
 if(e.key==' '){e.preventDefault();togglePlay();return}
 if(e.key=='Escape'&&mode=='ring'&&brush!='new'){brush='new';render();return}
 if(e.key=='Escape'){selW=null;selZ=-1;render();return}
 if(mode=='ring'&&(e.key=='Delete'||e.key=='Backspace')&&Z_()){$('#delZ').click();return}
 const w=mode=='screen'&&W_();if(!w)return;
 if(e.key=='Delete'||e.key=='Backspace'){e.preventDefault();$('#delW').click()}
 else if(mod&&k=='d'){e.preventDefault();$('#dupW').click()}
 else if(e.key.startsWith('Arrow')){e.preventDefault();const s=e.altKey?1:GRID.on?GRID.size:10,m={ArrowLeft:['x',-s],ArrowRight:['x',s],ArrowUp:['y',-s],ArrowDown:['y',s]}[e.key];w[m[0]]=Math.max(0,Math.min(m[0]=='x'?1920-w.w:480-w.h,GRID.on&&!e.altKey?gs(w[m[0]])+m[1]:w[m[0]]+m[1]));rebuildDash();commit();renderInsp()}});

function boot(){
 try{cfg=JSON.parse(localStorage.getItem('clusterstudio'))}catch(e){}
 cfg=norm(cfg&&cfg.Profiles?cfg:fresh());last=saved=JSON.stringify(cfg);
 $('#undo').innerHTML=icon('undo');$('#redo').innerHTML=icon('redo');$('#io').innerHTML=icon('io');$('#help').innerHTML=icon('keys');$('#play').innerHTML=icon('pause');
 buildRing();render();persist();renderSrc();T0=performance.now();requestAnimationFrame(frame);
 new ResizeObserver(fit).observe($('#canvas'));initLive()}
