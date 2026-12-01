/* ---------- kiosk: the cluster on the 8.8" screen ---------- */
// The cluster cycles through three screens:
//  standby (no game open): animated backdrop, clock, and the game picked in SimHub
//  hold (game open, not driving yet: menus, loading, paused, on the grid): car, track, session, best lap, a live rev bar
//  dash (driving): the layout, brought in with a startup animation the first time you move
const GNAME={FH4:'Forza Horizon 4',FH5:'Forza Horizon 5',FH6:'Forza Horizon 6',FM7:'Forza Motorsport 7',FM8:'Forza Motorsport',FM2023:'Forza Motorsport',
 AssettoCorsa:'Assetto Corsa',AssettoCorsaCompetizione:'Assetto Corsa Competizione',ACC:'Assetto Corsa Competizione',AssettoCorsaEvo:'Assetto Corsa EVO',AssettoCorsaRally:'Assetto Corsa Rally',
 BeamNgDrive:'BeamNG.drive',BeamNG:'BeamNG.drive',Wreckfest:'Wreckfest',Wreckfest2:'Wreckfest 2',IRacing:'iRacing',RFactor2:'rFactor 2',LMU:'Le Mans Ultimate',Automobilista2:'Automobilista 2',
 DiRT2:'DiRT Rally 2.0',EAWRC23:'EA SPORTS WRC',F12024:'F1 24',F12025:'F1 25',RRRE:'RaceRoom',ProjectCars2:'Project CARS 2',AssettoCorsa2:'Assetto Corsa 2',GranTurismo7:'Gran Turismo 7',GT7:'Gran Turismo 7',ETS2:'Euro Truck Simulator 2',ATS:'American Truck Simulator'};
const gameName=g=>!g?'':GNAME[g]||GNAME[String(g).replace(/[^A-Za-z0-9]/g,'')]||String(g).replace(/([a-z])([A-Z0-9])/g,'$1 $2');
// simple original glyphs by kind of game (no logos)
function gameGlyph(g){const n=String(g||'').toLowerCase();
 const k=/horizon|fh\d|beamng|truck|ets|ats/.test(n)?'road':/wreck|combat|derby/.test(n)?'burst':/wrc|dirt|rally/.test(n)?'gravel':n?'flag':'wheel';
 const P={road:'<path d="M34 6 L14 58 M30 6 L50 58" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M32 14v6M32 28v8M32 44v10" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="14" r="6" fill="currentColor" opacity=".5"/>',
  burst:'<path d="M32 4l6 16 16-8-8 16 16 6-16 6 8 16-16-8-6 16-6-16-16 8 8-16-16-6 16-6-8-16 16 8z" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="32" r="6" fill="currentColor"/>',
  gravel:'<path d="M6 46c10-8 18 4 28-4s16-10 24-6" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="14" cy="22" r="4" fill="currentColor"/><circle cx="30" cy="16" r="3" fill="currentColor" opacity=".7"/><circle cx="46" cy="24" r="5" fill="currentColor" opacity=".5"/>',
  flag:'<path d="M14 58V8" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M14 10h36v26H14z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M14 10h9v6.5h-9zM32 10h9v6.5h-9zM23 16.5h9V23h-9zM41 16.5h9V23h-9zM14 23h9v6.5h-9zM32 23h9v6.5h-9zM23 29.5h9V36h-9zM41 29.5h9V36h-9z" fill="currentColor"/>',
  wheel:'<circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="32" cy="32" r="6" fill="currentColor"/><path d="M10 30h16M38 30h16M32 38v18" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'}[k];
 return`<svg viewBox="0 0 64 64" aria-hidden="true">${P}</svg>`}
const lapT=v=>{v=Number(v);if(!(v>0))return'–';const m=Math.floor(v/60),s=v-m*60;return m+':'+(s<10?'0':'')+s.toFixed(3)};

async function kiosk(){
 document.body.className='kiosk';const host=$('#kscreen');let kc=null,ver=-1,shown='',up=null,snap={},sub='',es2=null,lastPhase='',introSeq=null,introT=-1e9;
 const kt=$('#ktest');let tst='';const fitK=()=>{const s=Math.min(innerWidth/1920,innerHeight/480),tr=`translate(${(innerWidth-1920*s)/2}px,${(innerHeight-480*s)/2}px) scale(${s})`;host.style.transform=tr;kt.style.transform=tr};addEventListener('resize',fitK);fitK();
 async function load(){try{kc=norm(await(await fetch('/api/activeconfig',{cache:'no-store'})).json())}catch(e){kc=kc||fresh()}shown='';const k=allProps(kc).join(',');if(k!=sub){sub=k;es2&&es2.close();es2=new EventSource('/api/stream?p='+encodeURIComponent(k));es2.onmessage=onMsg;es2.onerror=()=>{}  /* keep showing the last values; the stream reconnects by itself */}}
 function onMsg(e){snap=JSON.parse(e.data);if(snap._CfgVer!=ver){ver=snap._CfgVer;load()}}
 const prof=i=>kc&&i>=0&&i<kc.Profiles.length?kc.Profiles[i]:null;
 const deflt=()=>kc&&(kc.Profiles.find(p=>/^default/i.test(p.Game))||kc.Profiles[0]);
 function skin(p){const d=(p||deflt()||{Dash:theme('#ff3b30')}).Dash;host.style.background=d.bg;host.style.color=d.text;host.style.fontFamily=FONTS[d.font]||FONTS['Saira Condensed'];host.style.setProperty('--acc',d.accent);host.style.setProperty('--wp',d.panel);host.style.setProperty('--sp',(kc&&+kc.AmbientSpeed)||1);return d}
 function standby(p,g){const d=skin(p),nm=gameName(g);
  host.innerHTML=`<div class="sb"><div class="sb-bg"><i></i><i></i><i></i><i></i><i></i></div><div class="sb-grid"></div>
   <div class="sb-game">${d.logo?`<img class="sb-logo" src="${esc(d.logo)}" alt="${esc(nm)}">`:`<div class="sb-ico">${gameGlyph(g)}</div><b>${esc(nm||'Cluster Studio')}</b>`}</div>
   <div class="sb-clock"><b class="clk"></b><span class="dte"></span></div><div class="sb-line"></div></div>`;
  const c=host.querySelector('.clk'),dt=host.querySelector('.dte');
  up=()=>{const n=new Date();c.textContent=n.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});dt.textContent=n.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'})}}
 function hold(p,g){skin(p);
  host.innerHTML=`<div class="hs"><div class="sb-bg dim"><i></i><i></i><i></i><i></i><i></i></div>
   <div class="hs-l"><div class="sb-ico">${gameGlyph(g)}</div><b>${esc(gameName(g)||'Game')}</b><span class="hs-ses"></span></div>
   <div class="hs-c"><small>Car</small><b class="hs-car">–</b><small>Track</small><b class="hs-trk">–</b></div>
   <div class="hs-r"><div><small>Best lap</small><b class="hs-best">–</b></div><div><small>Position</small><b class="hs-pos">–</b></div></div>
   <div class="hs-st"></div><div class="hs-rpm"><i></i></div></div>`;
  const q=s=>host.querySelector(s),car=q('.hs-car'),trk=q('.hs-trk'),ses=q('.hs-ses'),best=q('.hs-best'),pos=q('.hs-pos'),st=q('.hs-st'),bar=q('.hs-rpm i');
  const MSG={loading:'Loading…',between:'Loading the next event…'};
  up=t=>{car.textContent=t._Car||'–';trk.textContent=t._Track||'–';ses.textContent=t._Session||'';best.textContent=lapT(t._Best);pos.textContent=t._Pos>0?'P'+Math.round(t._Pos):'–';
   st.textContent=t._Forced?'Preview: loading screen':MSG[t._Hold]||'Loading…';bar.style.transform=`scaleX(${Math.max(0,Math.min(1,(t._RpmPct||0)/100))})`}}
 // loading animations (choose per game: Standby & loading > Loading a race)
 const CARS={
  coupe:'<path d="M20 78 Q24 58 58 54 L104 34 Q140 22 196 26 Q232 30 262 50 L298 58 Q314 62 316 76 L316 84 Q300 88 290 88 M20 78 L20 86 Q40 88 52 88" fill="var(--acc)" stroke="#fff" stroke-width="2.5" stroke-opacity=".6"/><path d="M112 38 L150 30 Q180 28 206 32 L224 52 L104 54 Z" fill="#000" opacity=".55"/>',
  rally:'<path d="M22 80 Q22 56 46 52 L84 30 Q110 20 170 22 Q208 24 236 46 L282 54 Q300 58 302 74 L302 86 L22 88 Z" fill="var(--acc)" stroke="#fff" stroke-width="2.5" stroke-opacity=".6"/><path d="M96 34 L166 28 L176 50 L84 52 Z" fill="#000" opacity=".55"/><rect x="40" y="58" width="44" height="10" rx="3" fill="#fff" opacity=".7"/><path d="M110 16h70" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  combat:'<path d="M16 84 L16 54 L58 50 L76 26 L196 24 L214 48 L292 52 Q306 54 306 70 L306 88 Z" fill="var(--acc)" stroke="#fff" stroke-width="2.5" stroke-opacity=".6"/><path d="M88 30 L188 28 L200 48 L80 50 Z" fill="#000" opacity=".55"/><path d="M306 64 l18 -6 -6 10 18 4 -18 4 6 10 -18 -6" fill="#fff" opacity=".85"/><path d="M128 24 L134 8 L140 24 M168 24 L174 8 L180 24" stroke="#fff" stroke-width="4"/>'};
 function loader(p,g,kind){skin(p);const k=gameGlyph(g).includes('M6 46')?'rally':/wreck|combat|derby|beamng/i.test(g)||/combat|wreck/i.test(p&&p.Game||'')?'combat':'coupe';
  const meta=`<div class="ld-meta"><b>${esc(gameName(g)||'')}</b><span class="ld-trk"></span></div><div class="ld-st">Loading</div>`;
  if(kind=='streaks'){host.innerHTML=`<div class="ls">${Array.from({length:46},(_,i)=>`<i style="--a:${(i*137.5)%360}deg;--d:${-(i*.083).toFixed(2)}s;--l:${180+(i*53)%260}px"></i>`).join('')}<div class="ls-c"></div></div>${meta}`}
  else host.innerHTML=`<div class="ldb">${LAVA_DIM}<div class="lb-lines">${Array.from({length:14},(_,i)=>`<i style="top:${30+(i*29)%300}px;--d:${-(i*.17).toFixed(2)}s;--w:${120+(i*67)%260}px"></i>`).join('')}</div>
   <div class="lb-car lb-${k}"><svg viewBox="0 0 340 120">${CARS[k]}<g class="wh" style="transform-origin:86px 88px"><circle cx="86" cy="88" r="20" fill="#111" stroke="#fff" stroke-width="3"/><path d="M86 70v36M68 88h36" stroke="#fff" stroke-width="3"/></g><g class="wh" style="transform-origin:254px 88px"><circle cx="254" cy="88" r="20" fill="#111" stroke="#fff" stroke-width="3"/><path d="M254 70v36M236 88h36" stroke="#fff" stroke-width="3"/></g></svg>${k=='rally'?'<div class="lb-dust"><i></i><i></i><i></i></div>':k=='combat'?'<div class="lb-spark"><i></i><i></i><i></i><i></i></div>':''}</div>
   <div class="lb-road"></div></div>${meta}`;
  const trk=host.querySelector('.ld-trk');up=t=>{trk.textContent=[t._Track,t._Car].filter(Boolean).join(' · ')}}
 function dash(p,pg){up=buildDash(host,p,false,pg);host.appendChild(ktoast)}
 function intro(now){introT=now;host.classList.remove('ignite');void host.offsetWidth;
  [...host.querySelectorAll('.w')].forEach(w=>w.style.setProperty('--d',(450+parseFloat(w.style.left||0)/1920*650|0)+'ms'));
  host.classList.add('ignite');const l=document.createElement('div');l.className='kign';host.appendChild(l);setTimeout(()=>{host.classList.remove('ignite');l.remove()},2600)}
 const LAVA_DIM='<div class="sb-bg dim"><i></i><i></i><i></i><i></i><i></i></div>';
 let mode='',manual=false,lastPg=null;
 await load();
 let ktT=0,kAsleep=false;const ksl=document.createElement('div');ksl.style.cssText='position:fixed;inset:0;background:#000;opacity:0;transition:opacity 2s;pointer-events:none;z-index:99';document.body.appendChild(ksl);const ktoast=document.createElement('div');ktoast.className='ktoast';ktoast.style.opacity=0;
 (function loop(now){
  // which screen: Edit mode (studio sending demo data) always shows the dash unless a preview was asked for
  let phase=snap._Phase||(snap._Running?'drive':'idle');if(snap._Sim&&!snap._Forced)phase='drive';if(phase=='drive'&&!prof(snap._Profile))phase=snap._Open?'menu':'idle';
  const pi=phase=='drive'?snap._Profile:snap._Forced?snap._Profile:snap._SelProfile,p=prof(pi);
  // loading a race with "Keep dash": stay on the dash you had
  const btw=p&&p.Dash.between||'hold';if(phase=='menu'&&btw=='dash'&&lastPhase=='drive'&&snap._Hold=='between'&&!snap._Forced)phase='drive';
  const pages=p?p.Dash.pages.length:1;
  // page: one set to "Show in" this session type, unless you've changed page by hand since the session type last changed
  if((snap._Mode||'')!=mode){mode=snap._Mode||'';manual=false}if(lastPg!=null&&snap._Page!=lastPg)manual=true;lastPg=snap._Page;
  const ai=p&&mode&&!manual?p.Dash.pages.findIndex(x=>x.auto==mode):-1;
  const pgi=phase=='drive'?(ai>=0?ai:(((snap._Page||0)%pages)+pages)%pages):0;
  const g=phase=='idle'?(snap._Forced?(p&&p.Game.split('|')[1])||'':snap._Selected):snap._OpenGame||(p&&p.Game.split('|')[1])||'';
  const key=phase+':'+pi+':'+pgi+':'+g;
  if(key!=shown){const pageOnly=shown.startsWith('drive:'+pi+':')&&phase=='drive';shown=key;
   if(phase=='idle')standby(p,g);else if(phase=='menu'){if(btw=='driveby'||btw=='streaks')loader(p,g,btw);else hold(p,g)}else{dash(p,pgi);if(pageOnly){ktoast.textContent=p.Dash.pages[pgi].name;ktT=now}else if(lastPhase&&lastPhase!='drive'&&!snap._Sim)intro(now)}
   lastPhase=phase}
  if(introSeq==null)introSeq=snap._Intro;else if(snap._Intro!=null&&snap._Intro!=introSeq){introSeq=snap._Intro;if(phase=='drive'){dash(p,pgi);intro(now)}}
  ktoast.style.opacity=now-ktT<1100?1:0;
  const want2=snap._ScreenTest||'';if(want2!=tst){tst=want2;kt.innerHTML=testPattern(tst)}
  const sm=kc&&+kc.ScreenSleepMinutes||0,asleep=phase=='idle'&&!snap._Forced&&sm>0&&(snap._IdleSec||0)>=sm*60;if(asleep!=kAsleep){kAsleep=asleep;ksl.style.opacity=asleep?1:0}
  // startup: needles and bars sweep up and back while the widgets arrive
  let t=snap;const it=(now-introT)/1000;if(phase=='drive'&&it<1.9&&it>.45){const k=Math.sin(Math.PI*Math.min(1,(it-.45)/1.3));t=Object.assign({},snap,{_RpmPct:k*100,[P+'Rpms']:k*(Number(snap[P+'MaxRpm'])||8000),_Shift:false})}
  up&&up(t,Math.floor(now*(kc?kc.FlashHz:8)*2/1000)%2==0);requestAnimationFrame(loop)})(performance.now());
}

function testPattern(m){
 if(m=='bars')return'<div class="tp-bars">'+['#fff','#ffd60a','#00c7be','#30d158','#bf5af2','#ff3b30','#0a84ff','#000'].map(c=>`<i style="background:${c}"></i>`).join('')+'</div>';
 if(m=='grid')return'<div class="tp-grid"><span style="left:14px;top:14px">↖ 0,0</span><span style="right:14px;bottom:14px">1920,480 ↘</span><span style="left:50%;top:50%;transform:translate(-50%,-50%)">1920 × 480</span></div>';
 if(m=='white')return'<div style="position:absolute;inset:0;background:#fff"></div>';
 if(m=='id')return'<div class="tp-id"><div>Cluster screen<small>Connected to Cluster Studio ✓</small></div></div>';
 return'';
}
