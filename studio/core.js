/* ---------- data catalogue (SimHub properties, friendly names) ---------- */
const DATA=[
 ['Engine & pedals',[['Gear','Gear'],['Rpms','RPM'],['MaxRpm','Max RPM'],['SpeedKmh','Speed (km/h)'],['SpeedMph','Speed (mph)'],['Throttle','Throttle'],['Brake','Brake'],['Clutch','Clutch'],['Handbrake','Handbrake'],['TurboPercent','Boost %'],['Turbo','Boost (bar)']]],
 ['Lap timing',[['CurrentLapTime','Current lap'],['LastLapTime','Last lap'],['BestLapTime','Best lap'],['AllTimeBest','All-time best'],['@PersistantTrackerPlugin.SessionBestLiveDeltaSeconds','Delta to session best'],['@PersistantTrackerPlugin.AllTimeBestLiveDeltaSeconds','Delta to all-time best'],['@PersistantTrackerPlugin.EstimatedLapTime','Predicted lap']]],
 ['Sectors',[['CurrentSectorIndex','Current sector'],['Sector1LastLapTime','Sector 1 (last)'],['Sector2LastLapTime','Sector 2 (last)'],['Sector3LastLapTime','Sector 3 (last)'],['Sector1BestLapTime','Sector 1 (best)'],['Sector2BestLapTime','Sector 2 (best)'],['Sector3BestLapTime','Sector 3 (best)']]],
 ['Hits & health',[['@Cluster.Health','Health 0–100 (any game)'],['@Cluster.Impact','Hit detected'],['@Cluster.HitSeverity','Hit strength 0–1'],['@Cluster.HitFront','Hit from the front'],['@Cluster.HitRear','Hit from behind'],['@Cluster.HitLeft','Hit from the left'],['@Cluster.HitRight','Hit from the right'],['@Cluster.ImpactG','Hit strength (g)'],['@Cluster.Damage','Damage taken 0–1'],['@Cluster.Wrecked','Wrecked']]],
 ['Wreckfest 2',[['@Cluster.CarsLeft','Cars left'],['@Cluster.CarsTotal','Cars at the start'],['@Cluster.Wrecks','Wrecks (yours)'],['@Cluster.Frags','Times wrecked'],['@Cluster.Dmg.Engine','Engine damage 0–4'],['@Cluster.Dmg.Gearbox','Gearbox damage 0–4'],['@Cluster.Dmg.ArmorFL','Armour front-left 0–4'],['@Cluster.Dmg.ArmorFR','Armour front-right 0–4'],['@Cluster.Dmg.ArmorSL','Armour left side 0–4'],['@Cluster.Dmg.ArmorSR','Armour right side 0–4'],['@Cluster.Dmg.ArmorRL','Armour rear-left 0–4'],['@Cluster.Dmg.ArmorRR','Armour rear-right 0–4'],['@Cluster.Dmg.TireFL','Tyre FL 0–4'],['@Cluster.Dmg.TireFR','Tyre FR 0–4'],['@Cluster.Dmg.TireRL','Tyre RL 0–4'],['@Cluster.Dmg.TireRR','Tyre RR 0–4']]],
 ['Race',[['Position','Position'],['OpponentsCount','Cars in session'],['CurrentLap','Lap'],['TotalLaps','Total laps'],['RemainingLaps','Laps remaining'],['SessionTimeLeft','Session time left'],['IsInPitLane','In pit lane']]],
 ['Spotter',[['SpotterCarLeft','Car on the left'],['SpotterCarRight','Car on the right'],['@PersistantTrackerPlugin.DriverBehind_00_Gap','Gap to car behind (s)'],['@PersistantTrackerPlugin.DriverAhead_00_Gap','Gap to car ahead (s)']]],
 ['Car',[['@_CarPI','Performance index (Forza)'],['@_Cyl','Cylinders (Forza)'],['@_Drive','Drivetrain 0 FWD · 1 RWD · 2 AWD (Forza)']]],
 ['Fuel & car',[['FuelPercent','Fuel %'],['Fuel','Fuel (L)'],['MaxFuel','Tank size'],['EstimatedFuelRemaingLaps','Fuel laps left'],['CarDamagesMax','Damage (worst)'],['CarDamagesAvg','Damage (average)'],['WaterTemperature','Water temp'],['OilTemperature','Oil temp'],['OilPressure','Oil pressure'],['BrakeBias','Brake bias'],['TCLevel','TC level'],['ABSLevel','ABS level']]],
 ['Tyres',[['TyreTemperatureFrontLeft','Tyre temp FL'],['TyreTemperatureFrontRight','Tyre temp FR'],['TyreTemperatureRearLeft','Tyre temp RL'],['TyreTemperatureRearRight','Tyre temp RR'],['TyrePressureFrontLeft','Pressure FL'],['TyrePressureFrontRight','Pressure FR'],['TyrePressureRearLeft','Pressure RL'],['TyrePressureRearRight','Pressure RR'],['TyreWearFrontLeft','Wear FL'],['TyreWearFrontRight','Wear FR'],['TyreWearRearLeft','Wear RL'],['TyreWearRearRight','Wear RR']]],
 ['Assists & flags',[['TCActive','TC active'],['ABSActive','ABS active'],['PitLimiterOn','Pit limiter'],['Flag_Green','Green flag'],['Flag_Yellow','Yellow flag'],['Flag_Blue','Blue flag'],['Flag_White','White flag'],['Flag_Checkered','Chequered flag']]],
 ['Your game (UDP)',[['@custom:health','Health'],['@custom:armor','Armor'],['@custom:special','Special charge'],['@custom:weapon','Weapon (name)'],['@custom:weapon_slot','Weapon slot'],['@custom:ammo','Ammo'],['@custom:ammo_max','Ammo (max)'],['@custom:kills','Kills'],['@custom:hit','Hit']]]
].map(([g,l])=>[g,l.map(([k,n])=>[k[0]=='@'?k.slice(1):P+k,n])]);
const friendly=p=>{for(const[,l]of DATA)for(const[k,n]of l)if(k==p)return n;return p?String(p).replace(P,''):'None'};
const CONV={none:[x=>x,''],kmh_mph:[x=>x*.621371,'mph'],c_f:[x=>x*9/5+32,'°F'],l_gal:[x=>x*.264172,'gal'],bar_psi:[x=>x*14.5038,'psi'],kpa_psi:[x=>x*.145038,'psi']};
// A data field that's already in the converted unit (Speed (mph), a °F or psi field) isn't converted twice
function convFor(w){const c=w.conv||'none',p=String(w.prop||'');if(c=='kmh_mph'&&/Mph$/i.test(p))return'none';if(c=='c_f'&&/(F|Fahrenheit)$/.test(p))return'none';if(/_psi$/.test(c)&&/Psi$/i.test(p))return'none';return c}
const CONV_OPTS=[['none','None'],['kmh_mph','km/h → mph'],['c_f','°C → °F'],['l_gal','L → gal'],['bar_psi','bar → psi'],['kpa_psi','kPa → psi']];

/* ---------- gauge types ---------- */
const WT={
 gear:{n:'Gear',def:{w:260,h:330,prop:P+'Gear'},f:['prop','color','card']},
 speed:{n:'Speed',def:{w:300,h:260,prop:P+'SpeedKmh',label:'',unit:'auto'},f:['prop','unit','label','color','card']},
 tach:{n:'Shift lights',def:{w:1840,h:70,segments:24,start:60,style:'bar',colors:['#30d158','#ffb21e','#ff3b30']},f:['style','segments','start','colors','card']},
 value:{n:'Readout',def:{w:320,h:130,prop:P+'Position',label:'Position',fmt:'number',dec:0,unit:'',conv:'none'},f:['prop','label','fmt','dec','conv','unit','color','card']},
 bar:{n:'Meter',def:{w:560,h:90,prop:P+'FuelPercent',label:'Fuel',min:0,max:100,invert:false,orient:'h',cmode:'value',colors:['#ff3b30','#ffb21e','#30d158']},f:['prop','label','min','max','invert','orient','cmode','colors','card']},
 delta:{n:'Delta bar',def:{w:600,h:90,prop:'PersistantTrackerPlugin.SessionBestLiveDeltaSeconds',label:'Δ best',max:1},f:['prop','label','max','card']},
 sectors:{n:'Sectors',def:{w:600,h:110},f:['card']},
 tyres:{n:'Tyres',def:{w:260,h:220,mode:'temp',conv:'none'},f:['mode','conv','card']},
 laps:{n:'Lap / position',def:{w:320,h:130,mode:'laps',label:'Lap',field:0},f:['mode','field','label','color','card']},
 lamp:{n:'Warning lamp',def:{w:150,h:120,prop:P+'TCActive',label:'TC',thr:0.5,color:'#ffd60a',flash:true},f:['prop','label','thr','color','flash']},
 pedals:{n:'Pedals',def:{w:160,h:320,card:true},f:['card']},
 graph:{n:'Trace',def:{w:560,h:140,prop:P+'SpeedKmh',label:'Speed',min:0,max:320,color:'#0a84ff'},f:['prop','label','min','max','color','card']},
 dial:{n:'Analog dial',def:{w:400,h:400,prop:P+'Rpms',label:'RPM ×1000',min:0,max:8000,red:6500,ticks:8,div:1000,face:'dark',auto:true,digital:false,color:'#ff3b30'},f:['prop','label','min','max','red','redLow','ticks','div','face','auto','digital','color']},
 damage:{n:'Car damage',def:{w:520,h:460,health:true,notices:true,color:''},f:['health','notices','color','card']},
 weapon:{n:'Weapon',def:{w:560,h:200,prop:'custom:weapon',label:'Weapon',names:'Machine gun, Missiles, Napalm, Mines, Ricochet',color:'#a6ff00'},f:['label','names','color','card']},
 clock:{n:'Clock',def:{w:300,h:110,h24:true},f:['h24','color','card']},
 text:{n:'Label',def:{w:320,h:70,text:'Label'},f:['text','color']}
};
const ICON={gear:'<text x="22" y="24" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">4</text>',speed:'<text x="22" y="20" text-anchor="middle" font-size="17" font-weight="800" fill="currentColor">212</text><rect x="12" y="23" width="20" height="3" rx="1" fill="currentColor" opacity=".5"/>',
 tach:[0,1,2,3,4,5,6,7].map(i=>`<rect x="${2+i*5.2}" y="10" width="4" height="9" rx="1" fill="${i<4?'#30d158':i<6?'#ffb21e':'#ff3b30'}"/>`).join(''),
 value:'<text x="4" y="10" font-size="8" fill="currentColor" opacity=".6">LAP</text><text x="4" y="25" font-size="14" font-weight="800" fill="currentColor">1:41.9</text>',
 bar:'<rect x="3" y="11" width="38" height="8" rx="3" fill="currentColor" opacity=".2"/><rect x="3" y="11" width="24" height="8" rx="3" fill="#30d158"/>',
 delta:'<rect x="3" y="11" width="38" height="8" rx="3" fill="currentColor" opacity=".2"/><rect x="22" y="11" width="10" height="8" fill="#30d158"/><rect x="21.5" y="8" width="1" height="14" fill="currentColor"/>',
 sectors:'<rect x="2" y="8" width="12" height="12" rx="2" fill="#bf5af2"/><rect x="16" y="8" width="12" height="12" rx="2" fill="#30d158"/><rect x="30" y="8" width="12" height="12" rx="2" fill="currentColor" opacity=".3"/>',
 tyres:'<rect x="12" y="3" width="8" height="10" rx="2" fill="#30d158"/><rect x="24" y="3" width="8" height="10" rx="2" fill="#ffb21e"/><rect x="12" y="15" width="8" height="10" rx="2" fill="#30d158"/><rect x="24" y="15" width="8" height="10" rx="2" fill="#0a84ff"/>',
 laps:'<text x="22" y="19" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">4/20</text>',
 lamp:'<rect x="10" y="4" width="24" height="20" rx="5" fill="#ffd60a"/><text x="22" y="18" text-anchor="middle" font-size="9" font-weight="800" fill="#000">TC</text>',
 pedals:'<rect x="9" y="4" width="7" height="22" rx="2" fill="currentColor" opacity=".2"/><rect x="9" y="12" width="7" height="14" rx="2" fill="#30d158"/><rect x="19" y="4" width="7" height="22" rx="2" fill="currentColor" opacity=".2"/><rect x="19" y="20" width="7" height="6" rx="2" fill="#ff3b30"/><rect x="29" y="4" width="7" height="22" rx="2" fill="currentColor" opacity=".2"/>',
 graph:'<polyline points="3,20 9,14 15,17 21,8 27,12 33,6 41,10" fill="none" stroke="#0a84ff" stroke-width="2.2"/>',
 dial:'<circle cx="22" cy="15" r="11" fill="none" stroke="currentColor" stroke-width="2"/><path d="M22 15l6-6" stroke="#ff3b30" stroke-width="2.2" stroke-linecap="round"/><circle cx="22" cy="15" r="2" fill="currentColor"/>',
 damage:'<rect x="15" y="3" width="14" height="22" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15 9V7a4 4 0 0 1 4-4h3" fill="none" stroke="#ff3b30" stroke-width="2.6"/><path d="M29 12v6" stroke="#ffb21e" stroke-width="2.6"/><rect x="11" y="6" width="3" height="5" fill="currentColor"/><rect x="30" y="6" width="3" height="5" fill="currentColor"/><rect x="11" y="17" width="3" height="5" fill="currentColor"/><rect x="30" y="17" width="3" height="5" fill="#ffb21e"/>',
 weapon:'<path d="M5 17h22l6-4v-2H5z" fill="currentColor" opacity=".85"/><rect x="7" y="19" width="4" height="5" rx="1" fill="currentColor"/><circle cx="37" cy="12" r="2.5" fill="#a6ff00"/>',
 clock:'<circle cx="22" cy="14" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M22 8v6l4 3" stroke="currentColor" stroke-width="2" fill="none"/>',
 text:'<text x="22" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">Aa</text>'};
const FXDEF={edge:false,brake:false,hit:false,pop:true,neon:false,scan:false,vig:false,lines:false,boot:true,bg:'solid'};
// per-effect settings
const FXODEF={edge:{style:'glow',color:'accent',custom:'#00b4ff',colors:['#30d158','#ffb21e','#ff3b30'],start:82,size:60,segments:32,flash:true},
 brake:{color:'#ff1e1e',start:25,where:'bottom',size:50},hit:{color:'#ff0000',ms:450,dmg:1.5,where:'vignette'},pop:{amt:35},neon:{amt:60},
 lines:{start:90,amt:80,speed:50},scan:{amt:35},vig:{amt:70},boot:{ms:1400}};
const SIDES=['top','right','bottom','left'];
let eid=1;
const EL=o=>Object.assign({id:'e'+Date.now().toString(36)+(eid++),name:'Edge light',on:true,sides:['top','right','bottom','left'],src:'rpm',prop:'',kind:'level',min:0,max:100,invert:false,thr:.5,hold:300,style:'glow',dir:'ends',segments:24,size:60,color:'accent',custom:'#00b4ff',colors:['#30d158','#ffb21e','#ff3b30'],flash:true,start:82,ring:false},o);
const EDGE_PRESETS=[
 ['shift','Shift lights (top)','Segments fill in from both ends as revs climb',{name:'Shift',sides:['top'],style:'segments',dir:'ends',color:'gradient',start:70,size:50}],
 ['rev','Rev glow (all sides)','Whole edge glows near the shift point',{name:'Rev glow',style:'glow'}],
 ['left','Car on the left','Left edge lights when a car is alongside',{name:'Car left',sides:['left'],src:'prop',prop:P+'SpotterCarLeft',kind:'trigger',hold:250,color:'custom',custom:'#ffb21e',flash:false,size:80}],
 ['right','Car on the right','Right edge lights when a car is alongside',{name:'Car right',sides:['right'],src:'prop',prop:P+'SpotterCarRight',kind:'trigger',hold:250,color:'custom',custom:'#ffb21e',flash:false,size:80}],
 ['brake','Brake (bottom)','Bottom edge glows red under braking',{name:'Brake',sides:['bottom'],src:'prop',prop:P+'Brake',min:20,max:95,color:'custom',custom:'#ff1e1e',flash:false,size:50}],
 ['throttle','Throttle (bottom)','Bottom edge fills from the centre with throttle',{name:'Throttle',sides:['bottom'],src:'prop',prop:P+'Throttle',style:'fill',dir:'center',color:'custom',custom:'#30d158',flash:false,size:40}],
 ['hit','Hit flash (all sides)','Flashes when your game sends a hit',{name:'Hit',src:'prop',prop:'custom:hit',kind:'trigger',hold:450,color:'custom',custom:'#ff0000',flash:false,size:80}],
 ['damage','Damage taken (all sides)','Flashes when damage jumps',{name:'Damage',src:'prop',prop:P+'CarDamagesMax',kind:'jump',thr:1.5,hold:450,color:'custom',custom:'#ff0000',flash:false,size:80}],
 ['yellow','Yellow flag','Blinks yellow under a yellow flag',{name:'Yellow flag',src:'prop',prop:P+'Flag_Yellow',kind:'trigger',color:'custom',custom:'#ffd60a',flash:true,size:60}],
 ['blue','Blue flag','Blinks blue when you are being lapped',{name:'Blue flag',src:'prop',prop:P+'Flag_Blue',kind:'trigger',color:'custom',custom:'#0a84ff',flash:true,size:60}],
 ['pit','Pit limiter (top)','Top edge blinks blue with the limiter on',{name:'Pit limiter',sides:['top'],src:'prop',prop:P+'PitLimiterOn',kind:'trigger',style:'fill',dir:'start',color:'custom',custom:'#0a84ff',flash:true,size:40}],
 ['custom','Custom data','Any value, on any sides',{name:'Custom',src:'prop',prop:'',color:'custom',custom:'#bf5af2',flash:false}]];
const edgePreset=k=>EL(JSON.parse(JSON.stringify(EDGE_PRESETS.find(x=>x[0]==k)[3])));
// older configs used single edge/brake/hit effects: turn them into edge lights
function edgesOf(D){if(Array.isArray(D.edges))return D.edges;const fo=fxoNorm(D.fxo),fx=D.fx||{},out=[];
 if(fx.edge){const e=fo.edge;out.push(EL({name:'Rev glow',style:e.style,color:e.color,custom:e.custom,colors:e.colors,start:e.start,size:e.size,segments:e.segments,flash:e.flash}))}
 if(fx.brake){const b=fo.brake;out.push(EL({name:'Brake',sides:b.where=='edges'?SIDES.slice():['bottom'],src:'prop',prop:P+'Brake',min:b.start,max:95,color:'custom',custom:b.color,flash:false,size:b.size}))}
 if(fx.hit){const h=fo.hit;out.push(EL({name:'Hit',src:'prop',prop:'custom:hit',kind:'trigger',hold:h.ms,color:'custom',custom:h.color,flash:false,size:80}),EL({name:'Damage',src:'prop',prop:P+'CarDamagesMax',kind:'jump',thr:h.dmg,hold:h.ms,color:'custom',custom:h.color,flash:false,size:80}))}
 return out}
function ensureEdges(D){if(!Array.isArray(D.edges))D.edges=edgesOf(D);D.edges=D.edges.map(e=>EL(e));if(D.fx){delete D.fx.edge;delete D.fx.brake;delete D.fx.hit}}
// LED ring mirroring: edge lights with "ring" on become auto ring zones (logical LEDs: top 0-23 L→R, right 24-29 T→B, bottom 30-53 R→L, left 54-59 B→T)
const RSIDE={top:{lo:0,d:1,n:24},bottom:{lo:53,d:-1,n:24},left:{lo:54,d:1,n:6},right:{lo:29,d:-1,n:6}};
function edgeZones(p){const D=p.Dash,out=[];if(!D)return out;
 for(const L of edgesOf(D)){if(!L.on||!L.ring||L.kind=='jump')continue;
  const col=L.color=='gradient'?L.colors.map(rgb):[rgb(L.color=='custom'?L.custom:D.accent)];
  for(const sd of L.sides){const S=RSIDE[sd],halves=L.dir=='start'?[[0,1,'lo']]:L.dir=='ends'?[[0,.5,'lo'],[.5,1,'hi']]:[[0,.5,'hi'],[.5,1,'lo']];
   for(const[p0,p1,from]of halves){const j0=Math.round(S.n*p0),j1=Math.round(S.n*p1),cnt=j1-j0;if(cnt<1)continue;
    const a=S.lo+j0*S.d,b=S.lo+(j1-1)*S.d,start=Math.min(a,b),loMost=a;const rev=from=='lo'?loMost!=start:loMost==start;
    const hn=halves.length<2?'':(S.n==6?(p0==0?' (lower)':' (upper)'):(p0==0?' (left)':' (right)'));const z={Name:'↳ '+L.name+' · '+sd+hn,Auto:L.id,Start:start,Length:cnt,Reverse:rev,Colors:col.map(c=>c.slice()),ColorMode:'position',Background:[0,0,0],Min:L.min,Max:L.max,Invert:!!L.invert,Threshold:L.thr,Flash:!!L.flash,BarStartPercent:L.start,Property:L.prop||''};
    z.Type=L.src=='rpm'?'rpm':L.kind=='trigger'?'flag':'bar';out.push(z)}}}
 return out}
const fxoNorm=o=>{const r={};for(const k in FXODEF)r[k]=Object.assign({},FXODEF[k],(o||{})[k]||{});return r};

/* ---------- builders ---------- */
let wid=1;
const Wg=(type,x,y,w,h,o)=>Object.assign({id:'w'+Date.now().toString(36)+(wid++)},JSON.parse(JSON.stringify(WT[type].def)),{type,x,y,w,h},o||{});
const G=[0,255,0],Y=[255,170,0],R=[255,0,0],OFF=[0,0,0];
const Z=o=>Object.assign({Name:'Zone',Type:'bar',Start:0,Length:6,Reverse:false,Property:'',Min:0,Max:100,Invert:false,ColorMode:'position',Colors:[G,Y,R],Background:OFF,Threshold:0.5,Flash:false,BarStartPercent:60},o);
const rpmZ=o=>Z(Object.assign({Name:'Shift lights',Type:'rpm',Start:0,Length:24},o));
const pedalsZ=()=>[Z({Name:'Throttle',Start:30,Length:12,Reverse:true,Property:P+'Throttle',Colors:[[0,200,80]]}),Z({Name:'Brake',Start:42,Length:12,Property:P+'Brake',Colors:[[255,30,30]]})];
const theme=(accent,font,o)=>Object.assign({bg:'#05070a',panel:'#11161d',text:'#f4f6f8',accent,font:font||'Saira Condensed',units:'kmh',fx:Object.assign({},FXDEF)},o||{});
const pg=(name,widgets)=>({name,widgets});
const lapBlock=(x,card=true)=>[Wg('value',x,120,500,140,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card}),Wg('value',x,280,240,90,{label:'Last',prop:P+'LastLapTime',fmt:'time'}),Wg('value',x+260,280,240,90,{label:'Best',prop:P+'BestLapTime',fmt:'time'}),Wg('delta',x,380,500,80,{label:'Δ best'})];
const carPage=(acc)=>pg('Car',[Wg('tyres',40,30,330,420,{card:true}),Wg('tyres',390,30,330,200,{mode:'pres',card:true}),Wg('tyres',390,250,330,200,{mode:'wear',card:true}),
 Wg('value',740,30,360,130,{label:'Water',prop:P+'WaterTemperature',unit:'°C',card:true}),Wg('value',740,180,360,130,{label:'Oil',prop:P+'OilTemperature',unit:'°C',card:true}),Wg('value',740,330,360,120,{label:'Brake bias',prop:P+'BrakeBias',dec:1,unit:'%',card:true}),
 Wg('bar',1120,30,760,110,{card:true}),Wg('value',1120,160,370,140,{label:'Fuel laps',prop:P+'EstimatedFuelRemaingLaps',dec:1,card:true}),Wg('value',1510,160,370,140,{label:'Fuel',prop:P+'Fuel',dec:1,unit:'L',card:true}),Wg('graph',1120,320,760,130,{color:acc,card:true})]);
const timingPage=(acc)=>pg('Timing',[Wg('sectors',40,30,1100,140,{card:true}),Wg('value',40,190,540,130,{label:'Last',prop:P+'LastLapTime',fmt:'time',card:true}),Wg('value',600,190,540,130,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true}),
 Wg('delta',40,340,1100,110,{card:true}),Wg('laps',1160,30,720,200,{mode:'pos',label:'Position',card:true}),Wg('laps',1160,250,720,200,{label:'Lap',card:true})]);

/* ---------- templates (screen + ring), grouped by game ---------- */
const GAMES=[{k:'ac',n:'Assetto Corsa',g:'AssettoCorsa|AssettoCorsaCompetizione'},{k:'fm',n:'Forza Motorsport',g:'ForzaMotorsport|FM8|FM2023|FM7'},{k:'fh6',n:'Forza Horizon 6',g:'ForzaHorizon6|FH6|ForzaHorizon5|FH5|FH4'},{k:'wf2',n:'Wreckfest 2',g:'Wreckfest2|Wreckfest'},{k:'combat',n:'Combat (BeamNG)',g:'BeamNG|BeamNgDrive'},{k:'any',n:'Universal',g:'Default'}];
function TEMPLATES(){const T=[];const add=(game,key,title,blurb,p)=>T.push({game,key,title,blurb,p:Object.assign({Game:GAMES.find(g=>g.k==game).g,ShiftFlash:'zone',ShiftColor:[0,80,255]},p)});
 /* Assetto Corsa: race-focused */
 add('ac','ac-gt3','GT3 Race','Full-width shift lights, lap timing left, big gear, fuel and TC/ABS lamps right. A Car page with tyres and temps.',
  {Zones:[rpmZ(),...pedalsZ(),Z({Name:'TC',Type:'flag',Start:54,Length:6,Property:P+'TCActive',Colors:[[255,214,10]],Flash:true}),Z({Name:'ABS',Type:'flag',Start:24,Length:6,Property:P+'ABSActive',Colors:[[255,120,0]],Flash:true}),Z({Name:'Pit limiter',Type:'flag',Start:30,Length:24,Property:P+'PitLimiterOn',Colors:[[0,120,255]],Flash:true})],
   Dash:theme('#ff3b30','Saira Condensed',{fx:Object.assign({},FXDEF,{edge:true}),pages:[pg('Race',[Wg('tach',40,20,1840,70),...lapBlock(40),Wg('speed',580,140,270,300,{card:true}),Wg('gear',870,110,280,350),Wg('pedals',1170,120,130,340),
    Wg('bar',1320,120,560,90,{card:true}),Wg('laps',1320,230,260,140,{mode:'pos',label:'Pos',card:true}),Wg('lamp',1600,230,130,140),Wg('lamp',1750,230,130,140,{label:'ABS',prop:P+'ABSActive',color:'#ff7a00'}),
    Wg('lamp',1320,390,560,70,{label:'Pit limiter',prop:P+'PitLimiterOn',color:'#1e78ff'})]),timingPage('#ff3b30'),carPage('#ff3b30')]})});
 add('ac','ac-formula','Formula','Single-seater style: shift lights that close in from both ends, a giant gear, delta bar, sectors and tyre temps.',
  {ShiftFlash:'all',ShiftColor:[0,90,255],Zones:[rpmZ({Colors:[[0,255,80],[255,0,0],[130,0,255]]}),Z({Name:'DRS / pit',Type:'flag',Start:30,Length:24,Property:P+'PitLimiterOn',Colors:[[0,90,255]],Flash:true})],
   Dash:theme('#00d2be','Saira Condensed',{bg:'#000000',panel:'#0c1416',fx:Object.assign({},FXDEF,{edge:true,pop:true}),pages:[pg('Race',[Wg('tach',40,20,1840,60,{style:'center',segments:30,colors:['#30d158','#ff3b30','#5e5ce6']}),
    Wg('gear',810,90,300,360,{color:'#ffffff'}),Wg('speed',560,110,240,170,{card:true}),Wg('laps',560,300,240,150,{mode:'pos',label:'Pos',card:true}),
    Wg('delta',40,100,500,100,{card:true}),Wg('sectors',40,220,500,110,{card:true}),Wg('value',40,350,500,100,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),
    Wg('tyres',1130,100,240,350,{card:true}),Wg('value',1390,100,490,110,{label:'Brake bias',prop:P+'BrakeBias',dec:1,unit:'%',card:true}),Wg('bar',1390,230,490,100,{label:'Fuel',card:true}),Wg('value',1390,350,490,100,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true})]),carPage('#00d2be')]})});
 add('ac','ac-endurance','Endurance','Built for long stints: fuel laps, session time left, position, lap and delta, with tyres on a second page.',
  {Zones:[rpmZ({Colors:[[0,220,120],[255,190,0],[255,60,0]]}),Z({Name:'Fuel',Start:54,Length:6,Property:P+'FuelPercent',ColorMode:'value',Colors:[R,Y,G]}),Z({Name:'Yellow flag',Type:'flag',Start:24,Length:6,Property:P+'Flag_Yellow',Colors:[[255,214,10]],Flash:true})],
   Dash:theme('#ffb21e','Rajdhani',{bg:'#060708',panel:'#14130f',pages:[pg('Stint',[Wg('tach',40,20,1840,56,{style:'gradient',colors:['#30d158','#ffb21e','#ff3b30']}),
    Wg('value',40,100,520,170,{label:'Fuel laps left',prop:P+'EstimatedFuelRemaingLaps',dec:1,color:'#ffb21e',card:true}),Wg('value',40,290,520,170,{label:'Session left',prop:P+'SessionTimeLeft',fmt:'time',card:true}),
    Wg('gear',590,90,260,370),Wg('speed',860,110,280,250),Wg('laps',860,370,280,90,{label:'Lap'}),
    Wg('laps',1170,100,340,170,{mode:'pos',label:'Position',card:true}),Wg('value',1530,100,350,170,{label:'Last',prop:P+'LastLapTime',fmt:'time',card:true}),Wg('delta',1170,290,710,80,{card:true}),Wg('bar',1170,390,710,70,{label:'Fuel'})]),timingPage('#ffb21e'),carPage('#ffb21e')]})});
 add('ac','ac-cup','Cup car','One-make cup style, inspired by Porsche Cup dashes: a big rev arc with the gear inside, a minimal black-and-white look and a red shift cue.',
  {ShiftFlash:'all',ShiftColor:[255,30,30],Zones:[rpmZ({Colors:[[255,255,255],[255,255,255],[255,30,30]]})],
   Dash:theme('#ff2d2d','Saira Condensed',{bg:'#000000',panel:'#101010',pages:[pg('Race',[Wg('tach',560,10,800,460,{style:'arc',colors:['#ffffff','#ffffff','#ff2d2d']}),Wg('gear',840,150,240,260),
    Wg('speed',1400,60,480,230,{card:true}),Wg('value',1400,310,480,150,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),
    Wg('value',40,60,480,150,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true}),Wg('delta',40,230,480,100,{card:true}),Wg('bar',40,350,480,110,{label:'Fuel',card:true})])]})});
 add('ac','ac-edge','Edge-glow GT','Inspired by Mercedes-AMG GT warnings: the whole screen edge glows brighter as you approach the shift point. Clean white type on black.',
  {ShiftFlash:'all',ShiftColor:[0,180,255],Zones:[rpmZ({Colors:[[0,180,255],[0,180,255],[255,255,255]]})],
   Dash:theme('#00b4ff','Rajdhani',{bg:'#020304',panel:'#0b0f14',fx:Object.assign({},FXDEF,{edge:true,vig:true}),pages:[pg('Race',[Wg('tach',120,30,1680,40,{style:'gradient',colors:['#0050ff','#00b4ff','#ffffff']}),
    Wg('gear',820,90,280,370),Wg('speed',480,120,320,260),Wg('value',120,140,340,120,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time'}),Wg('delta',120,290,340,80),
    Wg('laps',1120,120,320,130,{mode:'pos',label:'Position'}),Wg('value',1460,120,340,130,{label:'Best',prop:P+'BestLapTime',fmt:'time'}),Wg('bar',1120,290,680,80,{label:'Fuel'})]),carPage('#00b4ff')]})});
 add('ac','ac-retro','Retro digital','80s digital dash: amber segments, monospace numbers, scanlines. Great with classic cars.',
  {ShiftFlash:'zone',ShiftColor:[255,120,0],Zones:[rpmZ({Colors:[[255,150,0],[255,150,0],[255,40,0]]})],
   Dash:theme('#ff9a00','Share Tech Mono',{bg:'#0a0500',panel:'#1a0e00',text:'#ffb340',fx:Object.assign({},FXDEF,{scan:true,neon:true,boot:true}),pages:[pg('Drive',[Wg('tach',40,30,1840,80,{segments:40,colors:['#ff9a00','#ff9a00','#ff3b00']}),
    Wg('speed',40,140,620,320,{color:'#ffb340'}),Wg('gear',700,130,280,330,{color:'#ff9a00'}),Wg('value',1020,140,420,150,{label:'RPM',prop:P+'Rpms',color:'#ffb340'}),Wg('value',1460,140,420,150,{label:'Water',prop:P+'WaterTemperature',unit:'°C'}),
    Wg('bar',1020,320,860,130,{label:'Fuel',cmode:'position',colors:['#ff9a00']})])]})});
 /* Forza Motorsport */
 add('fm','fm-clean','Forza clean','Crisp cyan-and-white race layout: lap and delta left, gear and speed centre, fuel and boost meters right.',
  {ShiftFlash:'all',Zones:[rpmZ({Colors:[[0,217,255],[166,77,255],[255,45,85]]}),...pedalsZ(),Z({Name:'Fuel',Start:54,Length:6,Property:P+'FuelPercent',ColorMode:'value',Colors:[R,Y,G]}),Z({Name:'Boost',Start:24,Length:6,Property:P+'TurboPercent',Colors:[[0,200,255],[200,0,255]]})],
   Dash:theme('#00d9ff','Rajdhani',{pages:[pg('Race',[Wg('tach',40,20,1840,70,{style:'gradient',colors:['#00d9ff','#a64dff','#ff2d55']}),...lapBlock(40),Wg('gear',600,110,300,350,{color:'#00d9ff'}),Wg('speed',920,140,300,300,{card:true}),Wg('pedals',1240,120,130,340),
    Wg('bar',1390,120,490,100,{card:true}),Wg('bar',1390,240,490,100,{label:'Boost',prop:P+'TurboPercent',cmode:'position',colors:['#00d9ff','#a64dff'],card:true}),Wg('laps',1390,360,490,100,{mode:'pos',label:'Position',card:true})]),timingPage('#00d9ff'),carPage('#00d9ff')]})});
 add('fm','fm-night','Night race','Neon endurance at night: violet-to-cyan gradients, glowing type, edge glow at the shift point.',
  {ShiftFlash:'all',ShiftColor:[255,0,170],Zones:[rpmZ({Colors:[[0,240,255],[120,0,255],[255,0,170]]}),Z({Name:'Brake',Start:30,Length:24,Reverse:true,Property:P+'Brake',ColorMode:'value',Colors:[[60,0,120],[255,0,120]]})],
   Dash:theme('#7a5cff','Orbitron',{bg:'#05030c',panel:'#120c24',text:'#e8e6ff',fx:Object.assign({},FXDEF,{edge:true,neon:true,bg:'gradient'}),pages:[pg('Race',[Wg('tach',40,24,1840,50,{style:'gradient',colors:['#00f0ff','#7a00ff','#ff00aa']}),
    Wg('gear',820,90,280,370,{color:'#00f0ff'}),Wg('speed',480,110,320,280),Wg('value',40,110,420,140,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('delta',40,270,420,90,{card:true}),Wg('laps',40,380,420,80,{mode:'pos',label:'P'}),
    Wg('bar',1130,110,750,100,{label:'Boost',prop:P+'TurboPercent',cmode:'position',colors:['#00f0ff','#ff00aa'],card:true}),Wg('graph',1130,230,750,230,{color:'#ff00aa',card:true})]),timingPage('#7a5cff')]})});
 /* Forza Horizon 6: neon festival */
 add('fh6','fh-festival','Festival neon','Festival energy: hot pink and cyan, a big arc tach with the gear inside, a huge speedo, speed lines and glowing type.',
  {ShiftFlash:'all',ShiftColor:[255,0,200],Zones:[rpmZ({Colors:[[0,255,200],[255,0,200],R]}),Z({Name:'Speed',Start:30,Length:24,Reverse:true,Property:P+'SpeedKmh',Max:350,ColorMode:'value',Colors:[[0,120,255],[0,255,255],[255,0,200]]}),Z({Name:'Boost',Start:54,Length:6,Property:P+'TurboPercent',Colors:[[0,200,255],[200,0,255]]}),Z({Name:'Brake',Start:24,Length:6,Property:P+'Brake',Colors:[[255,30,30]]})],
   Dash:theme('#ff2fb3','Orbitron',{bg:'#09030d',panel:'#1a0a22',fx:Object.assign({},FXDEF,{neon:true,lines:true,pop:true}),pages:[pg('Drive',[Wg('tach',40,20,440,440,{style:'arc',colors:['#00ffd0','#ff2fb3','#ff2020']}),Wg('gear',160,140,200,220,{color:'#ffffff'}),Wg('speed',520,40,680,400,{color:'#ffffff'}),
    Wg('bar',1240,40,640,90,{label:'Throttle',prop:P+'Throttle',cmode:'position',colors:['#00ffd0']}),Wg('bar',1240,150,640,90,{label:'Brake',prop:P+'Brake',cmode:'position',colors:['#ff2d55']}),Wg('bar',1240,260,640,90,{label:'Boost',prop:P+'TurboPercent',cmode:'position',colors:['#00ffd0','#ff2fb3']}),
    Wg('laps',1240,370,310,90,{mode:'pos',label:'Pos',card:true}),Wg('value',1570,370,310,90,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true})]),pg('Trace',[Wg('graph',40,40,1840,260,{color:'#ff2fb3',card:true}),Wg('speed',40,320,600,140,{card:true}),Wg('gear',660,320,200,140),Wg('clock',1580,320,300,140,{card:true})])]})});
 add('fh6','fh-synth','Synthwave','Sunset gradients, a retro grid background and chrome-purple type. Pure style.',
  {ShiftFlash:'all',ShiftColor:[255,220,0],Zones:[rpmZ({Colors:[[255,0,150],[255,120,0],[255,230,0]]}),Z({Name:'Speed',Start:24,Length:36,Property:P+'SpeedKmh',Max:300,Colors:[[120,0,255],[255,0,150],[255,200,0]]})],
   Dash:theme('#ff3fa4','Orbitron',{bg:'#12002a',panel:'#22004a',text:'#ffe8ff',fx:Object.assign({},FXDEF,{neon:true,scan:true,bg:'grid'}),pages:[pg('Cruise',[Wg('tach',40,24,1840,56,{style:'gradient',colors:['#ff0096','#ff7800','#ffe600']}),
    Wg('speed',560,90,800,370,{color:'#ffe600'}),Wg('gear',1400,100,260,360,{color:'#ff3fa4'}),Wg('clock',40,110,480,140,{color:'#ff3fa4'}),Wg('bar',40,280,480,80,{label:'Boost',prop:P+'TurboPercent',cmode:'position',colors:['#ff0096','#ffe600']}),Wg('laps',1680,110,200,140,{mode:'pos',label:'Pos'})])]})});
 add('fh6','fh-hyper','Hypercar','Minimal and fast: a thin gradient shift line, an oversized speed readout and a gear that pops on every shift.',
  {ShiftFlash:'zone',ShiftColor:[255,110,0],Zones:[rpmZ({Colors:[[255,255,255],[255,160,0],[255,60,0]]})],
   Dash:theme('#ff6e00','Saira Condensed',{bg:'#000000',panel:'#0d0d0d',fx:Object.assign({},FXDEF,{pop:true,vig:true,lines:true}),pages:[pg('Drive',[Wg('tach',40,26,1840,16,{style:'gradient',colors:['#ffffff','#ffa000','#ff3c00']}),
    Wg('speed',380,60,900,400,{color:'#ffffff'}),Wg('gear',1320,90,260,360,{color:'#ff6e00'}),Wg('bar',1620,90,260,360,{label:'Boost',prop:P+'TurboPercent',orient:'v',cmode:'position',colors:['#ff6e00','#ffffff']}),Wg('pedals',40,90,300,360,{card:false})])]})});
 /* Wreckfest 2 */
 add('wf2','wf-banger','Banger','A huge health bar that drains to red, plus position, lap, gear and speed. Rugged, rusty orange.',
  {ShiftFlash:'zone',ShiftColor:[255,255,255],Zones:[rpmZ(),Z({Name:'Health',Start:42,Length:18,Property:'Cluster.Health',ColorMode:'value',Colors:[R,Y,G],Background:[25,0,0]}),Z({Name:'Speed',Start:24,Length:18,Reverse:true,Property:P+'SpeedKmh',Max:200,Colors:[[0,160,255]]})],
   Dash:theme('#ffb000','Chakra Petch',{bg:'#0b0806',panel:'#1c1510',fx:Object.assign({},FXDEF,{hit:true,pop:true}),pages:[pg('Race',[Wg('bar',40,30,900,150,{label:'Health',prop:'Cluster.Health',card:true}),Wg('laps',40,200,300,260,{mode:'pos',label:'Pos',card:true}),
    Wg('value',360,200,580,130,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',360,350,580,110,{label:'Last',prop:P+'LastLapTime',fmt:'time'}),
    Wg('gear',970,50,300,410,{color:'#ffb000'}),Wg('speed',1300,50,580,260,{card:true}),Wg('tach',1300,330,580,130,{segments:14,card:true})])]})});
 add('wf2','wf-derby','Demolition derby','Survival first: the whole left side is your health, the screen flashes red when you take a hit, and the ring shows damage.',
  {ShiftFlash:'off',ShiftColor:[255,255,255],Zones:[Z({Name:'Health',Start:0,Length:60,Property:'Cluster.Health',ColorMode:'value',Colors:[R,Y,G],Background:[20,0,0]})],
   Dash:theme('#ff3b30','Chakra Petch',{bg:'#080404',panel:'#1d0d0d',fx:Object.assign({},FXDEF,{hit:true,vig:true}),hits:{flash:'side',color:'#ff2a00',shake:true,cracks:true,crack:70,wasted:'wasted',ring:'side',wreck:true},pages:[pg('Survive',[Wg('bar',40,30,240,430,{label:'Health',prop:'Cluster.Health',orient:'v',card:true}),
    Wg('damage',300,10,420,460,{health:false,notices:true}),Wg('value',740,30,520,210,{label:'Cars left',prop:'Cluster.CarsLeft',color:'#ff3b30',card:true}),Wg('value',740,260,520,200,{label:'Wrecks',prop:'Cluster.Wrecks',card:true}),Wg('gear',1290,40,260,420),Wg('speed',1570,40,310,420,{card:true})])]})});
 add('wf2','wf-wreck','Wreck HUD','Like the game\'s own damage display: the car from above with every panel, tyre, engine and gearbox, health with the hit it just took, and damage notices. Cracks build up and WASTED when you\'re done.',
  {ShiftFlash:'zone',ShiftColor:[255,255,255],Zones:[rpmZ(),Z({Name:'Health',Start:42,Length:18,Property:'Cluster.Health',ColorMode:'value',Colors:[R,Y,[236,236,236]],Background:[20,0,0]})],
   Dash:theme('#ff9f1c','Chakra Petch',{bg:'#0c0c0e',panel:'#1a1a1e',fx:Object.assign({},FXDEF,{pop:true}),hits:{flash:'side',color:'#ff2a00',shake:true,cracks:true,crack:60,wasted:'wasted',ring:'side',wreck:true},between:'driveby',pages:[pg('Wreck',[
    Wg('laps',40,30,420,200,{mode:'pos',label:'Position',color:'#ff9f1c',card:true}),Wg('value',40,250,420,210,{label:'Cars left',prop:'Cluster.CarsLeft',card:true}),
    Wg('damage',720,6,480,468,{health:true,notices:true}),Wg('gear',1230,40,260,420,{color:'#ff9f1c'}),Wg('speed',1510,40,370,260,{card:true}),Wg('tach',1510,320,370,140,{segments:12,card:true})])]})});
 /* Combat */
 add('combat','cb-twisted','Twisted','Acid green and purple: health, armor and special charge bars, ammo and kills, scanlines, and a screen flash when you get hit.',
  {ShiftFlash:'off',Zones:[Z({Name:'Special charge',Start:0,Length:24,Property:'custom:special',Max:1,Colors:[[140,0,255],[255,0,200]],Background:[10,0,20]}),Z({Name:'Health',Start:42,Length:18,Property:'custom:health',ColorMode:'value',Colors:[R,Y,G],Background:[25,0,0]}),Z({Name:'Armor',Start:24,Length:18,Reverse:true,Property:'custom:armor',Colors:[[0,200,255]],Background:[0,10,25]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[R],Flash:true})],
   Dash:theme('#b04bff','Orbitron',{bg:'#07040c',panel:'#150b22',fx:Object.assign({},FXDEF,{hit:true,scan:true,neon:true}),pages:[pg('Fight',[Wg('bar',40,30,820,140,{label:'Health',prop:'custom:health',card:true}),Wg('bar',40,190,820,90,{label:'Armor',prop:'custom:armor',cmode:'position',colors:['#00c8ff'],card:true}),
    Wg('bar',40,300,820,90,{label:'Special',prop:'custom:special',max:1,cmode:'position',colors:['#8c00ff','#a6ff00'],card:true}),Wg('lamp',40,405,820,55,{label:'Hit!',prop:'custom:hit',color:'#ff2020'}),
    Wg('speed',900,50,420,410,{card:true}),Wg('gear',1340,50,220,410,{color:'#a6ff00'}),Wg('weapon',1580,50,300,195,{color:'#a6ff00',card:true}),Wg('value',1580,265,300,195,{label:'Kills',prop:'custom:kills',card:true})])]})});
 add('combat','cb-arcade','Arcade HUD','Chunky yellow-and-red arcade look with big readouts for health, ammo and special, and a gear that pops.',
  {ShiftFlash:'off',Zones:[Z({Name:'Health',Start:0,Length:30,Property:'custom:health',ColorMode:'value',Colors:[R,Y,G]}),Z({Name:'Special',Start:30,Length:30,Property:'custom:special',Max:1,Colors:[[255,210,0],[255,60,0]]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[[255,255,255]],Flash:true})],
   Dash:theme('#ffd400','Chakra Petch',{bg:'#0a0a12',panel:'#1b1b2e',fx:Object.assign({},FXDEF,{hit:true,pop:true}),pages:[pg('Fight',[Wg('value',40,30,440,200,{label:'Health',prop:'custom:health',color:'#30d158',card:true}),Wg('value',40,250,440,210,{label:'Ammo',prop:'custom:ammo',color:'#ffd400',card:true}),
    Wg('gear',520,40,280,420,{color:'#ffd400'}),Wg('speed',830,40,520,420,{card:true}),Wg('bar',1380,40,500,200,{label:'Special',prop:'custom:special',max:1,cmode:'position',colors:['#ffd400','#ff3b30'],card:true}),Wg('value',1380,260,500,200,{label:'Kills',prop:'custom:kills',card:true})])]})});
 /* Universal */
 add('any','any-default','Default','Works for any game: shift lights, gear, speed, lap and fuel.',
  {Zones:[rpmZ()],Dash:theme('#ff3b30','Saira Condensed',{pages:[pg('Main',[Wg('tach',40,20,1840,70),Wg('value',40,140,480,140,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('laps',40,300,480,140,{mode:'pos',label:'Position',card:true}),Wg('speed',560,140,250,300),Wg('gear',830,110,260,350),Wg('bar',1120,140,760,100,{card:true}),Wg('pedals',1120,260,760,200,{card:true})])]})});
 add('any','any-minimal','Minimal','Just the essentials: a gradient shift line, gear and speed. Quiet and easy to read.',
  {Zones:[rpmZ()],Dash:theme('#30d158','Saira Condensed',{pages:[pg('Main',[Wg('tach',40,30,1840,24,{style:'gradient'}),Wg('gear',560,80,320,380),Wg('speed',920,120,440,300)])]})});

 /* ---- analog ---- */
 const NR=1e9,dl=(o)=>Object.assign({auto:false,div:1,red:NR},o);
 add('any','any-classic','Classic gauges','Analog warmth: cream-faced tach and speedo with red needles, small fuel and water dials, and a big gear between them.',
  {ShiftFlash:'zone',ShiftColor:[255,40,0],Zones:[rpmZ({Colors:[[255,200,120],[255,140,0],[255,30,0]]}),Z({Name:'Fuel',Start:54,Length:6,Property:P+'FuelPercent',ColorMode:'value',Colors:[R,Y,[255,200,120]]})],
   Dash:theme('#c62828','Saira Condensed',{bg:'#15120e',panel:'#221d16',text:'#efe6cf',fx:Object.assign({},FXDEF,{vig:true}),pages:[pg('Drive',[
    Wg('dial',40,130,220,220,dl({prop:P+'FuelPercent',label:'FUEL %',max:100,red:15,redLow:true,ticks:4,face:'cream',color:'#c62828'})),
    Wg('dial',290,20,440,440,{face:'cream',color:'#c62828'}),
    Wg('gear',790,90,340,300,{color:'#efe6cf'}),Wg('laps',790,390,340,70,{mode:'pos',label:'Pos'}),
    Wg('dial',1190,20,440,440,dl({prop:P+'SpeedKmh',label:'km/h',max:260,ticks:13,face:'cream',color:'#c62828'})),
    Wg('dial',1660,130,220,220,dl({prop:P+'WaterTemperature',label:'WATER °C',min:40,max:130,red:110,ticks:9,face:'cream',color:'#c62828'}))])]})});
 add('ac','ac-five-dial','Five-dial classic','Inspired by classic rear-engine sports cars: five round black gauges with the big tach in the middle and orange needles.',
  {ShiftFlash:'zone',ShiftColor:[255,138,0],Zones:[rpmZ({Colors:[[255,255,255],[255,138,0],[255,30,0]]}),...pedalsZ()],
   Dash:theme('#ff8a00','Saira Condensed',{bg:'#000000',panel:'#0d0d0d',text:'#f2f2f2',fx:Object.assign({},FXDEF,{vig:true}),pages:[pg('Drive',[
    Wg('dial',40,110,300,300,dl({prop:P+'FuelPercent',label:'FUEL',max:100,red:15,redLow:true,ticks:4,color:'#ff8a00'})),
    Wg('dial',360,90,340,340,dl({prop:P+'OilTemperature',label:'OIL °C',min:40,max:160,red:130,ticks:6,color:'#ff8a00'})),
    Wg('dial',730,10,460,460,{color:'#ff8a00'}),Wg('gear',905,335,110,125,{color:'#ff8a00'}),
    Wg('dial',1220,90,340,340,dl({prop:P+'SpeedKmh',label:'km/h',max:300,ticks:6,color:'#ff8a00'})),
    Wg('dial',1580,110,300,300,dl({prop:P+'WaterTemperature',label:'WATER °C',min:40,max:130,red:110,ticks:9,color:'#ff8a00'}))]),timingPage('#ff8a00')]})});
 add('fh6','fh-muscle','Muscle car','Big twin dials with amber needles on a diamond-plate dash, a huge gear, and boost and throttle columns. Made for V8s.',
  {ShiftFlash:'all',ShiftColor:[255,176,0],Zones:[rpmZ({Colors:[[255,176,0],[255,90,0],[255,0,0]]}),Z({Name:'Speed',Start:30,Length:24,Reverse:true,Property:P+'SpeedMph',Max:180,Colors:[[255,176,0],[255,60,0]]})],
   Dash:theme('#ffb000','Saira Condensed',{bg:'#0d0b09',panel:'#1c1813',units:'mph',fx:Object.assign({},FXDEF,{bg:'plate',pop:true,vig:true}),pages:[pg('Cruise',[
    Wg('dial',40,20,440,440,{color:'#ffb000'}),
    Wg('bar',520,80,200,370,{label:'Boost',prop:P+'TurboPercent',orient:'v',cmode:'position',colors:['#ffb000','#ff3b30'],card:true}),Wg('gear',750,40,420,420,{color:'#ffb000'}),
    Wg('bar',1200,80,200,370,{label:'Throttle',prop:P+'Throttle',orient:'v',cmode:'position',colors:['#30d158'],card:true}),
    Wg('dial',1440,20,440,440,dl({prop:P+'SpeedMph',label:'MPH',max:180,ticks:9,color:'#ffb000'}))])]})});
 /* ---- retro ---- */
 add('fm','fm-vfd','VFD 80s','Vacuum-fluorescent teal, like an 80s Japanese digital dash: 48-segment tach, chunky numbers, a live RPM trace and scanlines.',
  {ShiftFlash:'zone',ShiftColor:[255,77,109],Zones:[rpmZ({Colors:[[46,242,208],[46,242,208],[255,77,109]]}),Z({Name:'Throttle',Start:30,Length:24,Reverse:true,Property:P+'Throttle',Colors:[[46,242,208]]})],
   Dash:theme('#2ef2d0','VT323',{bg:'#020807',panel:'#06201c',text:'#7dfcf0',fx:Object.assign({},FXDEF,{scan:true,neon:true}),pages:[pg('Drive',[
    Wg('tach',40,24,1840,70,{segments:48,colors:['#2ef2d0','#2ef2d0','#ff4d6d']}),Wg('speed',40,120,560,340,{color:'#7dfcf0'}),Wg('gear',620,110,260,350,{color:'#2ef2d0'}),
    Wg('graph',900,120,600,200,{label:'RPM',prop:P+'Rpms',max:9000,color:'#2ef2d0',card:true}),
    Wg('bar',900,340,290,120,{label:'Throttle',prop:P+'Throttle',cmode:'position',colors:['#2ef2d0'],card:true}),Wg('bar',1210,340,290,120,{label:'Brake',prop:P+'Brake',cmode:'position',colors:['#ff4d6d'],card:true}),
    Wg('value',1520,120,360,150,{label:'Fuel',prop:P+'Fuel',dec:1,unit:'L',card:true}),Wg('value',1520,290,360,170,{label:'Water',prop:P+'WaterTemperature',unit:'°C',card:true})])]})});
 add('any','any-terminal','Terminal','Green phosphor CRT: a command-line look with scanlines, glowing type and a running speed trace.',
  {ShiftFlash:'zone',ShiftColor:[180,255,180],Zones:[rpmZ({Colors:[[0,120,30],[51,255,102],[200,255,200]]})],
   Dash:theme('#33ff66','VT323',{bg:'#010a02',panel:'#03140a',text:'#33ff66',fx:Object.assign({},FXDEF,{scan:true,neon:true,boot:true,vig:true}),pages:[pg('Main',[
    Wg('text',40,20,700,70,{text:'> TELEMETRY_',color:'#33ff66'}),Wg('tach',760,34,1120,44,{segments:32,colors:['#1a8a3a','#33ff66','#c8ffc8']}),
    Wg('speed',40,110,520,350,{color:'#33ff66'}),Wg('gear',580,110,260,350,{color:'#c8ffc8'}),
    Wg('value',860,110,500,110,{label:'LAP',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',860,240,500,110,{label:'BEST',prop:P+'BestLapTime',fmt:'time',card:true}),Wg('value',860,370,500,90,{label:'RPM',prop:P+'Rpms',card:true}),
    Wg('graph',1380,110,500,350,{label:'SPEED',color:'#33ff66',card:true})])]})});
 /* ---- modern retro ---- */
 add('fh6','fh-restomod','Restomod','Old soul, new tech: a cream analog tach with a digital readout, a thin modern shift line, and clean cards for the rest.',
  {ShiftFlash:'zone',ShiftColor:[211,84,0],Zones:[rpmZ({Colors:[[243,234,215],[226,166,74],[211,84,0]]}),...pedalsZ()],
   Dash:theme('#e2a64a','Rajdhani',{bg:'#17140f',panel:'#231f18',text:'#f3ead7',fx:Object.assign({},FXDEF,{pop:true}),pages:[pg('Drive',[
    Wg('tach',480,24,1400,14,{style:'gradient',colors:['#f3ead7','#e2a64a','#d35400']}),Wg('dial',40,30,420,420,{face:'cream',digital:true,color:'#d35400'}),
    Wg('gear',490,70,260,390,{color:'#e2a64a'}),Wg('speed',770,90,510,300),
    Wg('value',1300,60,580,130,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('laps',1300,210,280,120,{mode:'pos',label:'Pos',card:true}),Wg('clock',1600,210,280,120,{card:true}),
    Wg('bar',1300,350,580,110,{label:'Fuel',card:true})])]})});
 add('ac','ac-heritage','Heritage GT','A classic black tach in the middle with modern timing around it: lap, delta and splits left, speed, fuel and position right.',
  {ShiftFlash:'all',ShiftColor:[200,16,46],Zones:[rpmZ({Colors:[[255,255,255],[255,255,255],[200,16,46]]}),...pedalsZ()],
   Dash:theme('#c8102e','Saira Condensed',{bg:'#0a0a0a',panel:'#151515',fx:Object.assign({},FXDEF,{vig:true}),pages:[pg('Race',[
    Wg('clock',40,20,500,90),...lapBlock(40),Wg('dial',720,10,480,460,{digital:false,color:'#c8102e'}),Wg('gear',905,330,110,130,{color:'#ffffff'}),
    Wg('speed',1240,30,640,230,{card:true}),Wg('bar',1240,280,640,90,{card:true}),Wg('laps',1240,385,310,75,{mode:'pos',label:'P',card:true}),Wg('value',1570,385,310,75,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true})]),carPage('#c8102e')]})});
 /* ---- futuristic / concept ---- */
 add('fh6','fh-concept','Concept car','Show-car minimalism: wide futuristic type on a faint hex grid, a glass dial, floating numbers and thin light lines.',
  {ShiftFlash:'all',ShiftColor:[255,255,255],Zones:[rpmZ({Colors:[[0,229,255],[0,229,255],[255,255,255]]}),Z({Name:'Speed',Start:30,Length:24,Reverse:true,Property:P+'SpeedKmh',Max:320,Colors:[[0,60,120],[0,229,255]]})],
   Dash:theme('#00e5ff','Michroma',{bg:'#03060a',panel:'#0a1520',text:'#e9f6ff',fx:Object.assign({},FXDEF,{edge:true,bg:'hex',vig:true,pop:true}),pages:[pg('Drive',[
    Wg('dial',40,40,400,400,{face:'glass',digital:true,color:'#00e5ff'}),Wg('tach',480,30,1080,10,{style:'gradient',colors:['#003c78','#00e5ff','#ffffff']}),
    Wg('speed',480,70,860,300,{color:'#ffffff'}),Wg('gear',1360,90,220,280,{color:'#00e5ff'}),Wg('delta',480,390,1100,70),
    Wg('bar',1620,60,110,380,{label:'Thr',prop:P+'Throttle',orient:'v',cmode:'position',colors:['#00e5ff']}),Wg('bar',1760,60,110,380,{label:'Brk',prop:P+'Brake',orient:'v',cmode:'position',colors:['#ff2d55']})])]})});
 add('fm','fm-proto','Prototype HUD','Fighter-jet HUD meets race prototype: twin glass dials, magenta and cyan glow, sectors and tyres in the middle.',
  {ShiftFlash:'all',ShiftColor:[255,45,149],Zones:[rpmZ({Colors:[[0,229,255],[255,45,149],[255,45,149]]}),...pedalsZ()],
   Dash:theme('#ff2d95','Audiowide',{bg:'#050510',panel:'#10102a',text:'#e6f0ff',fx:Object.assign({},FXDEF,{neon:true,edge:true,bg:'grid'}),pages:[pg('Race',[
    Wg('dial',40,30,420,420,{face:'glass',digital:true,color:'#ff2d95'}),
    Wg('delta',480,40,340,90,{card:true}),Wg('gear',840,30,240,290,{color:'#ff2d95'}),Wg('value',1100,40,340,90,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),
    Wg('tyres',480,150,340,170,{card:true}),Wg('pedals',1100,150,340,170,{card:true}),Wg('sectors',480,340,960,120,{card:true}),
    Wg('dial',1460,30,420,420,dl({face:'glass',prop:P+'SpeedKmh',label:'KM/H',max:360,ticks:9,digital:true,color:'#00e5ff'}))]),timingPage('#ff2d95')]})});
 add('ac','ac-lmh','Le Mans prototype','Dense endurance-prototype display in a wide techno font: lap, delta and splits, fuel laps, time left, tyres and position.',
  {ShiftFlash:'all',ShiftColor:[0,90,255],Zones:[rpmZ({Colors:[[255,212,0],[255,212,0],[255,40,0]]}),Z({Name:'Pit limiter',Type:'flag',Start:30,Length:24,Property:P+'PitLimiterOn',Colors:[[0,90,255]],Flash:true}),...pedalsZ()],
   Dash:theme('#ffd400','Michroma',{bg:'#000000',panel:'#111108',fx:Object.assign({},FXDEF,{pop:true}),pages:[pg('Stint',[
    Wg('tach',40,20,1840,50,{style:'center',segments:32,colors:['#ffd400','#ffd400','#ff2800']}),
    Wg('value',40,90,420,120,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',40,225,420,110,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true}),Wg('delta',40,350,420,110,{card:true}),
    Wg('speed',480,90,340,190,{card:true}),Wg('value',480,300,340,160,{label:'Fuel laps',prop:P+'EstimatedFuelRemaingLaps',dec:1,card:true}),Wg('gear',840,90,240,370,{color:'#ffd400'}),
    Wg('sectors',1100,90,780,110,{card:true}),Wg('tyres',1100,220,260,240,{card:true}),Wg('laps',1380,220,240,115,{mode:'pos',label:'Pos',card:true}),
    Wg('value',1640,220,240,115,{label:'Time left',prop:P+'SessionTimeLeft',fmt:'time',card:true}),Wg('bar',1380,350,500,110,{card:true})]),carPage('#ffd400')]})});
 /* ---- combat: grunge ---- */
 add('combat','cb-junkyard','Junkyard','Rust and grime: a rusted health dial with a real needle, stencil type, your weapon up top and a screen that shakes red on hits.',
  {ShiftFlash:'off',Zones:[Z({Name:'Health',Start:42,Length:18,Property:'custom:health',ColorMode:'value',Colors:[[255,30,0],[255,120,0],[224,192,144]],Background:[20,8,0]}),Z({Name:'Special',Start:0,Length:24,Property:'custom:special',Max:1,Colors:[[255,90,31],[255,210,127]],Background:[12,5,0]}),Z({Name:'Ammo',Start:24,Length:18,Reverse:true,Property:'custom:ammo',Max:30,Colors:[[224,192,144]]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[[255,40,0]],Flash:true})],
   Dash:theme('#ff5a1f','Black Ops One',{bg:'#140c07',panel:'#2a1a10',text:'#ecd2a8',fx:Object.assign({},FXDEF,{bg:'grunge',hit:true,vig:true,pop:true}),pages:[pg('Scrap',[
    Wg('dial',40,20,440,440,dl({face:'rust',prop:'custom:health',label:'HEALTH',max:100,red:25,redLow:true,ticks:5,digital:true,color:'#ff5a1f'})),
    Wg('weapon',500,30,620,190,{color:'#ffb347',card:true}),Wg('bar',500,240,620,100,{label:'ARMOR',prop:'custom:armor',cmode:'position',colors:['#6b4426','#e0c090'],card:true}),
    Wg('bar',500,360,620,100,{label:'SPECIAL',prop:'custom:special',max:1,cmode:'position',colors:['#ff5a1f','#ffd27f'],card:true}),
    Wg('speed',1140,30,420,280,{card:true}),Wg('gear',1580,30,300,430,{color:'#ff5a1f'}),Wg('value',1140,330,420,130,{label:'KILLS',prop:'custom:kills',card:true})])]})});
 add('combat','cb-warzone','Warzone','Olive drab and typewriter stencils: the weapon and ammo front and centre, health and armor bars, and an UNDER FIRE lamp.',
  {ShiftFlash:'off',Zones:[Z({Name:'Ammo',Start:0,Length:24,Property:'custom:ammo',Max:30,Colors:[[195,211,107]],Background:[6,8,2]}),Z({Name:'Health',Start:30,Length:24,Reverse:true,Property:'custom:health',ColorMode:'value',Colors:[R,Y,[195,211,107]]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[R],Flash:true})],
   Dash:theme('#c3d36b','Special Elite',{bg:'#11140b',panel:'#1f2414',text:'#d9dcc0',fx:Object.assign({},FXDEF,{bg:'grunge',scan:true,hit:true}),pages:[pg('Ops',[
    Wg('weapon',40,30,700,220,{color:'#c3d36b',card:true}),Wg('value',40,270,340,190,{label:'AMMO',prop:'custom:ammo',color:'#c3d36b',card:true}),Wg('value',400,270,340,190,{label:'KILLS',prop:'custom:kills',card:true}),
    Wg('bar',780,30,700,120,{label:'HEALTH',prop:'custom:health',colors:['#ff3b30','#ffb21e','#c3d36b'],card:true}),Wg('bar',780,170,700,90,{label:'ARMOR',prop:'custom:armor',cmode:'position',colors:['#5c6b3a','#c3d36b'],card:true}),
    Wg('bar',780,280,700,90,{label:'SPECIAL',prop:'custom:special',max:1,cmode:'position',colors:['#8a7a3a','#f0e68c'],card:true}),Wg('lamp',780,390,700,70,{label:'UNDER FIRE',prop:'custom:hit',color:'#ff3b30'}),
    Wg('speed',1500,30,380,260,{card:true}),Wg('gear',1500,310,380,150,{color:'#c3d36b'})])]})});
 add('combat','cb-hellfire','Hellfire','Scorched black and fire: towering health and special columns, a burning ammo dial, and the screen flares red when you are hit.',
  {ShiftFlash:'off',Zones:[Z({Name:'Special',Start:0,Length:24,Property:'custom:special',Max:1,Colors:[[120,0,0],[255,60,0],[255,200,60]],Background:[15,2,0]}),Z({Name:'Health',Start:30,Length:24,Reverse:true,Property:'custom:health',ColorMode:'value',Colors:[[255,0,0],[255,100,0],[255,200,60]]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[[255,255,255]],Flash:true})],
   Dash:theme('#ff3b00','Black Ops One',{bg:'#0b0302',panel:'#1c0805',text:'#ffd9b0',fx:Object.assign({},FXDEF,{bg:'grunge',vig:true,hit:true,pop:true,edge:false}),pages:[pg('Burn',[
    Wg('bar',40,20,200,440,{label:'HP',prop:'custom:health',orient:'v',cmode:'position',colors:['#7a0000','#ff3b00','#ffcc66'],card:true}),
    Wg('bar',260,20,200,440,{label:'SPEC',prop:'custom:special',max:1,orient:'v',cmode:'position',colors:['#3a0000','#ff7a00','#fff0a0'],card:true}),
    Wg('speed',480,30,560,300,{color:'#ffcc66'}),Wg('weapon',480,350,560,110,{color:'#ff7a00',card:true}),Wg('gear',1060,30,300,430,{color:'#ff3b00'}),
    Wg('dial',1380,20,500,440,dl({prop:'custom:ammo',label:'AMMO',max:30,red:5,redLow:true,ticks:6,digital:true,color:'#ff3b00'}))])]})});
 add('combat','cb-wasteland','Wasteland','Dust, rust and desperation: rusted fuel and speed dials, a big gear, and your weapon, health, kills and ammo on battered plates.',
  {ShiftFlash:'off',Zones:[Z({Name:'Fuel',Start:54,Length:6,Property:P+'FuelPercent',ColorMode:'value',Colors:[R,Y,[224,164,88]]}),Z({Name:'Health',Start:0,Length:24,Property:'custom:health',ColorMode:'value',Colors:[R,Y,[224,164,88]],Background:[15,10,4]}),Z({Name:'Speed',Start:30,Length:24,Reverse:true,Property:P+'SpeedKmh',Max:240,Colors:[[224,164,88],[255,90,31]]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[R],Flash:true})],
   Dash:theme('#e0a458','Special Elite',{bg:'#1a140c',panel:'#2b2216',text:'#f0dcb4',fx:Object.assign({},FXDEF,{bg:'grunge',vig:true,hit:true}),pages:[pg('Road',[
    Wg('dial',40,60,360,360,dl({face:'rust',prop:P+'FuelPercent',label:'FUEL',max:100,red:15,redLow:true,ticks:4,color:'#e0a458'})),
    Wg('dial',420,20,440,440,dl({face:'rust',prop:P+'SpeedKmh',label:'KM/H',max:240,ticks:8,color:'#ff5a1f'})),Wg('gear',880,40,240,420,{color:'#e0a458'}),
    Wg('weapon',1140,30,740,170,{color:'#e0a458',card:true}),Wg('bar',1140,220,740,110,{label:'HEALTH',prop:'custom:health',colors:['#ff3b30','#ffb21e','#e0a458'],card:true}),
    Wg('value',1140,350,360,110,{label:'KILLS',prop:'custom:kills',card:true}),Wg('value',1520,350,360,110,{label:'AMMO',prop:'custom:ammo',card:true})])]})});

 /* ---- race-type sets: pages switch by themselves with the session type (Show in) ---- */
 const auto=(page,mode)=>Object.assign(page,{auto:mode});
 const spot=(c)=>[EL({name:'Car left',sides:['left'],src:'prop',prop:P+'SpotterCarLeft',kind:'trigger',hold:250,size:80,color:'custom',custom:c}),EL({name:'Car right',sides:['right'],src:'prop',prop:P+'SpotterCarRight',kind:'trigger',hold:250,size:80,color:'custom',custom:c})];
 const hitEdge=()=>EL({name:'Hit',src:'prop',prop:'custom:hit',kind:'trigger',hold:450,size:80,color:'custom',custom:'#ff0000'});
 // Josef's Horizon layout (cruise) plus a race page in the same style
 const fhZones=[rpmZ({Colors:[[255,178,30],[255,110,0],[218,37,152]],Leds:Array.from({length:23},(_,i)=>i)}),
  Z({Name:'Car Left',Type:'flag',Property:P+'SpotterCarLeft',Max:250,Colors:[[255,178,30]],Leds:[59,58,57,56,55,54]}),
  Z({Name:'Car Right',Type:'flag',Property:P+'SpotterCarRight',Max:250,Colors:[[255,178,30]],Leds:[24,25,26,27,28,29]}),
  Z({Name:'HIT',Type:'flag',Property:'custom:hit',Max:250,Colors:[[255,45,85]],Leds:Array.from({length:25},(_,i)=>54-i)})];
 const fhTheme=(pages,extra)=>theme('#ff3fa4','Orbitron',Object.assign({bg:'#12002a',panel:'#22004a',text:'#ffe8ff',fx:Object.assign({},FXDEF,{pop:true,neon:true,scan:true,lines:true,boot:true,bg:'grid'}),between:'driveby',
  edges:[...spot('#ffb21e'),EL({name:'Rev glow',size:37,flash:true,start:82}),hitEdge()],pages},extra||{}));
 const fhTach=()=>Wg('tach',40,24,1840,56,{style:'gradient',colors:['#ff0096','#ff7800','#ffe600']});
 add('fh6','fh-yours','Your Horizon','Your own cruise layout, a race page in the same style, and an analog Classic page for cars built before 1990. The cluster switches between them by itself.',
  {ShiftFlash:'all',ShiftColor:[255,220,0],Zones:fhZones,Dash:fhTheme([
   auto(pg('Cruise',[fhTach(),Wg('speed',560,90,800,370,{unit:'mph',color:'#ffe600'}),Wg('gear',1230,60,260,360,{color:'#ff3fa4'}),Wg('clock',751,28,418,104,{h24:false,color:'#ff3fa4',card:true}),
    Wg('laps',76,28,320,130,{mode:'laps',label:'Lap'}),Wg('pedals',1720,90,160,320,{card:true}),Wg('lamp',1540,275,150,120,{label:'TC',prop:P+'TCActive',color:'#ffd60a',flash:true}),Wg('lamp',1540,132,150,120,{label:'ABS',prop:P+'ABSActive',color:'#ff6e00',flash:true}),
    Wg('value',76,182,478,128,{label:'Current Lap',prop:P+'CurrentLapTime',fmt:'time'}),Wg('laps',370,25,320,130,{mode:'pos',label:'Position',color:'#ff2fb3'}),Wg('value',82,310,478,128,{label:'Best Lap',prop:P+'BestLapTime',fmt:'time'})]),'free roam'),
   auto(pg('Race',[fhTach(),Wg('laps',40,100,440,200,{mode:'pos',label:'Position',color:'#ff2fb3',card:true}),Wg('laps',40,320,440,140,{mode:'laps',label:'Lap',card:true}),
    Wg('speed',500,90,740,370,{unit:'mph',color:'#ffe600'}),Wg('gear',1250,80,240,380,{color:'#ff3fa4'}),
    Wg('value',1510,90,370,120,{label:'Current Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',1510,225,370,110,{label:'Best Lap',prop:P+'BestLapTime',fmt:'time',card:true}),Wg('value',1510,350,370,110,{label:'Last Lap',prop:P+'LastLapTime',fmt:'time',card:true})]),'race'),
   pg('Classic',[Wg('dial',40,30,420,420,{face:'dark',color:'#ff3fa4',digital:true}),Wg('gear',500,60,300,380,{color:'#ffe600'}),Wg('value',820,90,560,150,{label:'Current Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),
    Wg('laps',820,260,270,190,{mode:'pos',label:'Position',color:'#ff2fb3',card:true}),Wg('clock',1110,260,270,190,{h24:false,color:'#ff3fa4',card:true}),Wg('dial',1460,30,420,420,dl({prop:P+'SpeedMph',label:'MPH',max:200,ticks:10,face:'dark',color:'#ffe600'}))])],
   {carRules:[{when:'before',v:1990,page:2}],standby:{style:'synth'},anim:{intro:'ignite',outro:'poweroff'},prox:{on:true,color:'#ffb21e',rear:true,gap:0.6}})});
 add('fh6','fh-events','Horizon events','Three pages that follow what you are doing: a clean cruise view in free roam, position and laps in races, and a big-number speed page you can flip to from a Stream Deck.',
  {ShiftFlash:'all',ShiftColor:[255,220,0],Zones:[rpmZ({Colors:[[0,229,255],[255,63,164],[255,230,0]]}),Z({Name:'HIT',Type:'flag',Start:30,Length:24,Property:'custom:hit',Colors:[[255,45,85]],Flash:true})],
   Dash:theme('#00e5ff','Orbitron',{bg:'#060019',panel:'#140a35',text:'#f2f0ff',fx:Object.assign({},FXDEF,{neon:true,pop:true,bg:'gradient'}),between:'streaks',edges:[...spot('#ffb21e'),hitEdge()],pages:[
   auto(pg('Cruise',[Wg('tach',40,24,1840,40,{style:'gradient',colors:['#00e5ff','#ff3fa4','#ffe600']}),Wg('speed',560,80,800,380,{unit:'mph',color:'#ffffff'}),Wg('gear',1390,90,260,370,{color:'#00e5ff'}),Wg('clock',40,90,480,120,{h24:false,card:true}),Wg('pedals',1700,90,180,370,{card:true}),Wg('graph',40,230,480,230,{label:'Speed',color:'#00e5ff',card:true})]),'free roam'),
   auto(pg('Race',[Wg('tach',40,24,1840,40,{style:'gradient',colors:['#00e5ff','#ff3fa4','#ffe600']}),Wg('laps',40,90,460,230,{mode:'pos',label:'Position',color:'#ff3fa4',card:true}),Wg('laps',40,340,460,120,{mode:'laps',label:'Lap',card:true}),
    Wg('speed',520,80,700,380,{unit:'mph'}),Wg('gear',1240,90,240,370,{color:'#00e5ff'}),Wg('value',1500,90,380,120,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',1500,225,380,110,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true}),Wg('delta',1500,350,380,110,{card:true})]),'race'),
   pg('Speed',[Wg('speed',40,20,1400,440,{unit:'mph',color:'#ffffff'}),Wg('gear',1460,40,420,420,{color:'#00e5ff'})])]})});
 const weekend=(game,key,title,blurb,acc,font,extra)=>add(game,key,title,blurb,Object.assign({ShiftFlash:'all',ShiftColor:[0,90,255],Zones:[rpmZ(),...pedalsZ(),Z({Name:'Pit limiter',Type:'flag',Start:30,Length:24,Property:P+'PitLimiterOn',Colors:[[0,120,255]],Flash:true})],
  Dash:theme(acc,font,{between:'hold',pages:[
   auto(pg('Practice',[Wg('tach',40,20,1840,60,{style:'gradient'}),Wg('tyres',40,100,330,360,{card:true}),Wg('tyres',390,100,330,170,{mode:'pres',card:true}),Wg('tyres',390,290,330,170,{mode:'wear',card:true}),
    Wg('gear',760,100,240,360,{color:acc}),Wg('value',1030,100,420,120,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',1030,235,420,110,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true}),Wg('value',1030,360,420,100,{label:'Last',prop:P+'LastLapTime',fmt:'time',card:true}),
    Wg('value',1470,100,410,170,{label:'Water',prop:P+'WaterTemperature',unit:'°C',card:true}),Wg('bar',1470,290,410,170,{label:'Fuel',card:true})]),'practice'),
   auto(pg('Qualifying',[Wg('tach',40,20,1840,60,{style:'center',segments:32}),Wg('delta',40,100,1200,150,{card:true}),Wg('sectors',40,270,1200,190,{card:true}),
    Wg('gear',1260,100,240,360,{color:acc}),Wg('value',1520,100,360,170,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',1520,290,360,170,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true})]),'qualify'),
   auto(pg('Race',[Wg('tach',40,20,1840,60,{style:'bar'}),Wg('laps',40,100,420,200,{mode:'pos',label:'Position',color:acc,card:true}),Wg('laps',40,320,420,140,{mode:'laps',label:'Lap',card:true}),
    Wg('speed',480,110,300,330,{card:true}),Wg('gear',800,100,260,360,{color:acc}),Wg('delta',1080,100,800,100,{card:true}),Wg('value',1080,220,390,120,{label:'Last',prop:P+'LastLapTime',fmt:'time',card:true}),
    Wg('value',1490,220,390,120,{label:'Fuel laps',prop:P+'EstimatedFuelRemaingLaps',dec:1,card:true}),Wg('bar',1080,360,800,100,{label:'Fuel',card:true})]),'race')]})},extra||{}));
 weekend('ac','ac-weekend','Race weekend','Practice, qualifying and race pages that switch by themselves with the session: tyres and temps in practice, a big delta and splits in qualifying, position, fuel and gaps in the race.','#ff3b30','Saira Condensed');
 weekend('fm','fm-weekend','Race weekend','Practice, qualifying and race pages that follow the session on their own, in Motorsport blue: tyres in practice, delta and splits in qualifying, position and fuel in the race.','#00d9ff','Rajdhani');
 add('wf2','wf-events','Race & derby','A race page with position, laps and health for banger races, and a derby page with the car damage view, cars left and wrecks that comes up by itself in derby and deathmatch events.',
  {Zones:[rpmZ(),Z({Name:'Health',Start:42,Length:18,Property:'Cluster.Health',ColorMode:'value',Colors:[R,Y,G],Background:[25,0,0]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[[255,0,0]],Flash:true})],
   Dash:theme('#ffb000','Chakra Petch',{bg:'#0b0806',panel:'#1c1510',between:'driveby',edges:[hitEdge()],modePages:{race:0,derby:1,deathmatch:1},hits:{flash:'side',color:'#ff2a00',shake:true,cracks:true,crack:50,wasted:'wasted',ring:'side',wreck:true},pages:[
   auto(pg('Race',[Wg('laps',40,30,420,230,{mode:'pos',label:'Position',color:'#ffb000',card:true}),Wg('laps',40,280,420,180,{mode:'laps',label:'Lap',card:true}),Wg('bar',480,30,820,130,{label:'Health',prop:'Cluster.Health',colors:['#ff3b30','#ffb21e','#30d158'],card:true}),
    Wg('speed',480,180,420,280,{card:true}),Wg('gear',920,180,380,280,{color:'#ffb000'}),Wg('value',1320,30,560,140,{label:'Lap',prop:P+'CurrentLapTime',fmt:'time',card:true}),Wg('value',1320,190,560,130,{label:'Best',prop:P+'BestLapTime',fmt:'time',card:true}),Wg('tach',1320,340,560,120,{segments:14,card:true})]),'race'),
   pg('Derby',[Wg('damage',40,6,460,468,{health:true,notices:true}),Wg('value',540,30,520,210,{label:'Cars left',prop:'Cluster.CarsLeft',color:'#ffb000',card:true}),Wg('value',540,260,520,200,{label:'Wrecks',prop:'Cluster.Wrecks',card:true}),Wg('speed',1100,30,780,250,{card:true}),Wg('gear',1100,300,780,160,{color:'#ffb000'})])]})});
 add('combat','cb-modes','Arena & roam','For your combat mod: the fight page in arena matches (anything with a race position), and a lighter roam page with speed, gear and health in free roam.',
  {ShiftFlash:'off',Zones:[Z({Name:'Health',Start:42,Length:18,Property:'custom:health',ColorMode:'value',Colors:[R,Y,G],Background:[25,0,0]}),Z({Name:'Special',Start:0,Length:24,Property:'custom:special',Max:1,Colors:[[140,0,255],[255,0,200]]}),Z({Name:'Hit',Type:'flag',Start:0,Length:60,Property:'custom:hit',Colors:[R],Flash:true})],
   Dash:theme('#b04bff','Orbitron',{bg:'#07040c',panel:'#150b22',fx:Object.assign({},FXDEF,{neon:true,scan:true,hit:true}),between:'driveby',edges:[hitEdge()],pages:[
   auto(pg('Arena',[Wg('bar',40,30,820,140,{label:'Health',prop:'custom:health',colors:['#ff3b30','#ffb21e','#30d158'],card:true}),Wg('bar',40,190,820,100,{label:'Special',prop:'custom:special',max:1,cmode:'position',colors:['#8c00ff','#a6ff00'],card:true}),
    Wg('weapon',40,310,820,150,{color:'#a6ff00',card:true}),Wg('speed',900,50,420,410,{card:true}),Wg('gear',1340,50,220,410,{color:'#a6ff00'}),Wg('laps',1580,50,300,200,{mode:'pos',label:'Pos',card:true}),Wg('value',1580,265,300,195,{label:'Kills',prop:'custom:kills',card:true})]),'race'),
   auto(pg('Roam',[Wg('speed',40,40,900,420,{color:'#ffffff'}),Wg('gear',960,40,300,420,{color:'#b04bff'}),Wg('bar',1280,40,600,200,{label:'Health',prop:'custom:health',colors:['#ff3b30','#ffb21e','#30d158'],card:true}),Wg('clock',1280,260,600,200,{card:true})]),'free roam')]})});
 return T;
}
const PRESETS=TEMPLATES;
const defTpl=gk=>{const t=TEMPLATES();return t.find(x=>x.game==gk)||t[t.length-1]};
const fresh=()=>({RingOffset:0,RingReverse:false,RingMaxFps:30,RingWatchOnly:false,Brightness:100,FlashHz:8,FallbackShiftPercent:97,IdleColor:[20,0,40],IdleMode:'ambient',AmbientSpeed:1,ImpactG:2,HitSensitivity:7,HitSwapSides:false,Wf2Port:23124,IdleOffMinutes:0,ScreenSleepMinutes:0,CustomUdpPort:34567,EditorPort:34568,AutoLaunchDash:true,DashKeep:true,DashScreen:'auto',DashWhenMissing:'hide',PresetsAdded:true,Profiles:GAMES.map(g=>defTpl(g.k).p)});
function norm(c){
 c=c||{};if(!c.DashKeep){c.AutoLaunchDash=true;c.DashKeep=true}   // 6.10: the cluster stays open by default
const d=fresh();for(const k in d)if(!['Profiles','PresetsAdded'].includes(k)&&c[k]==null)c[k]=d[k];
 if(!Array.isArray(c.Profiles))c.Profiles=[];
 c.Profiles.forEach(p=>{p.Zones=p.Zones||[];p.ShiftColor=p.ShiftColor||[0,80,255];p.ShiftFlash=p.ShiftFlash||'zone';p.Game=p.Game||'Default';
  if(!p.Dash){const g=GAMES.find(g=>g.g.split('|').some(a=>a.toLowerCase()==p.Game.split('|')[0].toLowerCase()));p.Dash=JSON.parse(JSON.stringify(defTpl(g?g.k:'any').p.Dash))}
  const D=p.Dash;if(!Array.isArray(D.pages)){D.pages=[pg('Main',D.widgets||[])];delete D.widgets}if(!D.pages.length)D.pages.push(pg('Main',[]));
  D.fx=Object.assign({},FXDEF,D.fx||{});D.fxo=fxoNorm(D.fxo);ensureEdges(D);D.units=D.units||'kmh';healthFix(p)});
 // first load of an older/plain config: add the game profiles that aren't there yet (once)
 if(!c.PresetsAdded){GAMES.forEach(g=>{const al=g.g.split('|').map(a=>a.toLowerCase());if(!c.Profiles.some(p=>p.Game.split('|').some(a=>al.includes(a.trim().toLowerCase()))))c.Profiles.push(JSON.parse(JSON.stringify(defTpl(g.k).p)))});c.PresetsAdded=true}
 if(!c.Profiles.length)c.Profiles=d.Profiles;
 return c;
}

// 6.23: health gauges read Cluster.Health (works in Wreckfest 2, mods sending health, and games with a damage value)
function healthFix(p){const D=p.Dash,isH=(n,pr,inv)=>pr==P+'CarDamagesMax'&&inv&&/health|hp/i.test(n||'');
 (D.pages||[]).forEach(g=>(g.widgets||[]).forEach(w=>{if(isH(w.label,w.prop,w.invert)){w.prop='Cluster.Health';w.invert=false;w.min=0;w.max=100}}));
 (p.Zones||[]).forEach(z=>{if(isH(z.Name,z.Property,z.Invert)){z.Property='Cluster.Health';z.Invert=false;z.Min=0;z.Max=100}})}
// test buttons in the studio: a hit from a given side, or being wrecked, shown on the preview and the cluster
const DEMO_EV={hit:null,wreck:0,seq:0};
/* ---------- demo lap (also fills anything the test bench doesn't set) ---------- */
function demo(T){
 const t=T%24;let g,rp,thr,brk,spd,clu=0;
 if(t<12){g=1+Math.floor(t/2);const p=(t%2)/2;rp=48+52*p;thr=100;brk=0;spd=40+260*t/12;if(p<.04&&g>1)clu=100}
 else if(t<15){const x=(t-12)/3;g=6-Math.floor(x*4);rp=72-18*Math.abs(Math.sin(x*12));thr=0;brk=95-50*x;spd=300-210*x}
 else if(t<17){g=2;rp=55+3*Math.sin(t*6);thr=35;brk=0;spd=90}
 else{const x=(t-17)/7,q=x*3.99;g=2+Math.floor(q);rp=50+50*(q%1);thr=100;brk=0;spd=90+170*x}
 const dmg=(T*1.7)%100,lt=t*4.21,o={_RpmPct:rp,_Shift:rp>=97};
 const s=(k,v)=>o[P+k]=v;
 s('Gear',String(g));s('SpeedKmh',spd);s('SpeedMph',spd*.621371);s('Rpms',rp*80);s('MaxRpm',8000);s('Throttle',thr);s('Brake',brk);s('Clutch',clu);s('Handbrake',0);
 s('FuelPercent',85-(T*.4)%60);s('Fuel',40-(T*.2)%30);s('MaxFuel',60);s('EstimatedFuelRemaingLaps',14.6-(T*.05)%10);s('CarDamagesMax',dmg);s('CarDamagesAvg',dmg*.6);s('TurboPercent',thr*.9*rp/100);s('Turbo',thr*.012*rp/100);
 s('TCActive',thr>90&&g<=2&&Math.sin(T*23)>.3?1:0);s('ABSActive',brk>70&&Math.sin(T*31)>0?1:0);s('PitLimiterOn',t>22.5?1:0);
 s('Position',3);s('OpponentsCount',20);s('CurrentLap',4+Math.floor(T/24));s('TotalLaps',20);s('RemainingLaps',16-Math.floor(T/24));s('SessionTimeLeft',1800-T%1800);s('IsInPitLane',0);
 s('CurrentLapTime',lt);s('LastLapTime',101.381);s('BestLapTime',100.902);s('AllTimeBest',99.877);
 s('CurrentSectorIndex',lt<34?1:lt<68?2:3);s('Sector1LastLapTime',33.912);s('Sector2LastLapTime',34.201);s('Sector3LastLapTime',33.268);s('Sector1BestLapTime',33.912);s('Sector2BestLapTime',33.877);s('Sector3BestLapTime',33.113);
 s('WaterTemperature',88+4*Math.sin(T/7));s('OilTemperature',104+3*Math.sin(T/9));s('OilPressure',4.2+.3*Math.sin(T));s('BrakeBias',56.5);s('TCLevel',3);s('ABSLevel',2);
 ['FrontLeft','FrontRight','RearLeft','RearRight'].forEach((c,i)=>{s('TyreTemperature'+c,82+i*4+8*Math.sin(T/5+i));s('TyrePressure'+c,26.8+i*.2+.3*Math.sin(T/6+i));s('TyreWear'+c,92-i*3-(T*.1)%20)});
 ['Green','Yellow','Blue','White','Checkered'].forEach(f=>s('Flag_'+f,0));s('SpotterCarLeft',(T%10)>6&&(T%10)<7.6?1:0);s('SpotterCarRight',(T%10)>7.2&&(T%10)<8.8?1:0);
 o['PersistantTrackerPlugin.SessionBestLiveDeltaSeconds']=Math.sin(T/3)*.45;o['PersistantTrackerPlugin.AllTimeBestLiveDeltaSeconds']=.3+Math.sin(T/3)*.45;o['PersistantTrackerPlugin.EstimatedLapTime']=101+Math.sin(T/3)*.45;
 // hits, health and damage: a knock every few seconds from a different side, health and panels wearing down
 const hs=Math.floor(T/4.5),hf=T-hs*4.5,ha=((hs*137)%360)-180,hv=.2+.6*((hs*.37)%1),hl=Math.max(0,100-dmg),ev=DEMO_EV,evh=ev.hit&&performance.now()-ev.hit.t<1200;
 const imp=evh||hf<.25+.5*hv,sev=evh?ev.hit.sev:hv,ang=evh?ev.hit.ang:ha,na=((ang%360)+540)%360-180,st=k=>Math.max(0,Math.min(4,Math.floor(dmg/100*5+k)));
 Object.assign(o,{'Cluster.Health':Math.round(hl),'Cluster.Damage':dmg/100,'Cluster.Wrecked':performance.now()<ev.wreck?1:0,'Cluster.HitSeq':hs+ev.seq,'Cluster.Impact':imp?1:0,'Cluster.HitSeverity':imp?sev:0,'Cluster.HitAngle':ang,'Cluster.ImpactG':imp?sev*6:0,
  'Cluster.HitFront':imp&&Math.abs(na)<=60?1:0,'Cluster.HitRear':imp&&Math.abs(na)>=120?1:0,'Cluster.HitLeft':imp&&na<-30&&na>-150?1:0,'Cluster.HitRight':imp&&na>30&&na<150?1:0,
  'Cluster.Dmg.ArmorFL':st(.4),'Cluster.Dmg.ArmorFR':st(-.2),'Cluster.Dmg.ArmorSL':st(.8),'Cluster.Dmg.ArmorSR':st(-.6),'Cluster.Dmg.ArmorRL':st(.1),'Cluster.Dmg.ArmorRR':st(-.9),'Cluster.Dmg.TireFL':st(-1.5),'Cluster.Dmg.TireFR':st(-2.2),'Cluster.Dmg.TireRL':st(-2.8),'Cluster.Dmg.TireRR':st(-1.9),
  'Cluster.Dmg.SuspFL':st(-1.2),'Cluster.Dmg.Engine':st(-1.7),'Cluster.Dmg.Gearbox':st(-2.5),'Cluster.CarsLeft':Math.max(2,12-Math.floor(T/20)%11),'Cluster.CarsTotal':12,'Cluster.Wrecks':Math.floor(T/30)%9});
 Object.assign(o,{'custom:health':100-dmg,'custom:armor':50+40*Math.sin(T/5),'custom:special':(T%8)/8,'custom:hit':T%9<.35?1:0,'custom:ammo':30-Math.floor(T%30),'custom:ammo_max':30,'custom:weapon_slot':1+Math.floor(T/30)%5,'custom:weapon':['Machine gun','Missiles','Napalm','Mines','Ricochet'][Math.floor(T/30)%5],'custom:kills':Math.floor(T/9)%20});
 return o;
}

/* ---------- formatting ---------- */
function ftime(n){if(!(n>0))return'–:––.–––';const m=Math.floor(n/60),s=n-m*60;return m+':'+(s<10?'0':'')+s.toFixed(3)}
function fmt(w,v,units){
 if(v==null||v==='')return'–';
 let n=Number(v);
 if(w.type=='speed'){if(isNaN(n))return'–';const mph=w.unit=='mph'||(w.unit!='kmh'&&units=='mph');return Math.round(mph&&/SpeedKmh$/.test(w.prop)?n*.621371:n)}
 if(w.fmt=='text'||isNaN(n))return String(v);
 const cv=CONV[convFor(w)];if(cv)n=cv[0](n);
 if(w.fmt=='time')return ftime(n);
 if(w.fmt=='delta')return(n>=0?'+':'−')+Math.abs(n).toFixed(w.dec>0?w.dec:3);
 if(w.fmt=='percent')return n.toFixed(w.dec||0)+'%';
 const u=w.unit||(cv&&cv[1])||'';return n.toFixed(w.dec||0)+(u?' '+u:'');
}
const gearTxt=v=>v==null?'N':v==='0'||v===0?'N':v==='-1'||v===-1?'R':String(v);
const tyreCol=(mode,v)=>{if(v==null||isNaN(v))return'#ffffff14';if(mode=='temp')return v<70?'#0a84ff':v<100?'#30d158':v<110?'#ffb21e':'#ff3b30';if(mode=='wear')return hex(mix([[255,59,48],[255,178,30],[48,209,88]],clamp((v-40)/60)));return'#ffffff22'};

/* ---------- dash renderer (studio canvas, thumbnails and the cluster screen) ---------- */
// Which page the cluster shows: a matching car rule, then the page set for this kind of session, then the manual page
const carInfo=t=>{const n=String(t._Car||''),m=n.match(/\b(19[0-9]{2}|20[0-9]{2})\b/);return{name:n,year:m?+m[1]:null,pi:+t._CarPI||0,cyl:+t._Cyl||0,drive:t._Drive==null?null:+t._Drive}};
const CAR_RULES={before:['Built before',(c,v)=>c.year!=null&&c.year<+v],from:['Built in or after',(c,v)=>c.year!=null&&c.year>=+v],name:['Name contains',(c,v)=>!!v&&c.name.toLowerCase().includes(String(v).toLowerCase())],
 cyl:['Cylinders at least',(c,v)=>c.cyl>=+v&&c.cyl>0],cylmax:['Cylinders at most',(c,v)=>c.cyl>0&&c.cyl<=+v],pi:['Performance index at least',(c,v)=>c.pi>=+v],drive:['Drivetrain is',(c,v)=>c.drive!=null&&c.drive==+v]};
const RACE_TYPES=[['free roam','Free roam'],['race','Any race'],['circuit','Circuit (laps)'],['sprint','Sprint (A to B)'],['qualify','Qualifying'],['practice','Practice'],['time trial','Time trial'],['drift','Drift'],['derby','Derby / last man standing'],['deathmatch','Deathmatch']];
function autoPage(p,t){const d=p.Dash,n=(d.pages||[]).length;if(!n)return-1;const ok=i=>i!=null&&i!==''&&+i>=0&&+i<n;
 const c=carInfo(t);for(const r of d.carRules||[]){const R=CAR_RULES[r.when];if(R&&R[1](c,r.v)&&ok(r.page))return+r.page}
 const mp=d.modePages||{};if(t._Sub&&ok(mp[t._Sub]))return+mp[t._Sub];if(t._Mode&&ok(mp[t._Mode]))return+mp[t._Mode];
 let i=(d.pages||[]).findIndex(x=>x.auto&&(x.auto==t._Sub||x.auto==t._Mode));if(i>=0)return i;
 // time trial / hot lap with no page of its own uses the practice page (and the other way round)
 const alt={'time trial':'practice',practice:'time trial'}[t._Mode];if(alt){if(ok(mp[alt]))return+mp[alt];i=(d.pages||[]).findIndex(x=>x.auto==alt)}return i}
/* ---------- car damage: top-down car like Wreckfest 2's HUD; parts 0 ok .. 4 destroyed ---------- */
const DSTATE=['#ececec','#ffd84a','#ff9f1c','#ff3b1f','#3a3a40'];
const DCAR=`<rect x="34" y="14" width="52" height="142" rx="14" fill="#00000055"/>`+
 [['FL','M58 10H48A18 18 0 0 0 30 28V50'],['FR','M62 10H72A18 18 0 0 1 90 28V50'],['SL','M30 55V115'],['SR','M90 55V115'],['RL','M30 120V142A18 18 0 0 0 48 160H58'],['RR','M90 120V142A18 18 0 0 1 72 160H62']].map(([k,d])=>`<path data-p="${k}" d="${d}" fill="none" stroke-width="7" stroke-linecap="butt"/>`).join('')+
 [['tFL',16,30],['tFR',96,30],['tRL',16,112],['tRR',96,112]].map(([k,x,y])=>`<rect data-p="${k}" x="${x}" y="${y}" width="8" height="28" rx="2"/>`).join('')+
 `<g data-p="eng" data-f="1"><path data-p="eng" data-f="1" d="M50 60h4v-4h12v4h4l3 4h3v-3h3v12h-3v-3h-3l-3 4H50l-3-3v-3h-3v-4h3v-3z"/></g>`+
 `<g><path data-p="gbx" d="M51 92v18M60 92v18M69 92v18M51 101h18" fill="none" stroke-width="3" stroke-linecap="round"/><circle data-p="gbx" data-f="1" cx="51" cy="92" r="3"/><circle data-p="gbx" data-f="1" cx="60" cy="92" r="3"/><circle data-p="gbx" data-f="1" cx="69" cy="92" r="3"/><circle data-p="gbx" data-f="1" cx="51" cy="110" r="3"/><circle data-p="gbx" data-f="1" cx="60" cy="110" r="3"/></g>`;
function dmgGroups(t){const v=k=>{const x=t['Cluster.Dmg.'+k];return x==null||x===''||isNaN(+x)?null:+x},mx=(...ks)=>{let m=null;for(const k of ks){const x=v(k);if(x!=null)m=Math.max(m??0,x)}return m};
 return{FL:v('ArmorFL'),FR:v('ArmorFR'),SL:v('ArmorSL'),SR:v('ArmorSR'),RL:v('ArmorRL'),RR:v('ArmorRR'),tFL:mx('TireFL','SuspFL','HubFL'),tFR:mx('TireFR','SuspFR','HubFR'),tRL:mx('TireRL','SuspRL','HubRL'),tRR:mx('TireRR','SuspRR','HubRR'),
  eng:mx('Engine','HeadGasket','Radiator','Pistons','OilPan','Coolant','Oil','EndBearings','Misfire','RadiatorLeak'),gbx:mx('Gearbox','ShaftFL','ShaftFR','ShaftRL','ShaftRR'),
  susp:mx('SuspFL','SuspFR','SuspRL','SuspRR','HubFL','HubFR','HubRL','HubRR'),tire:mx('TireFL','TireFR','TireRL','TireRR'),leak:mx('RadiatorLeak'),brake:mx('BrakeFL','BrakeFR','BrakeRL','BrakeRR')}}
function dmgNote(a,b){const up=(k,n=2)=>(b[k]??0)>=n&&(b[k]??0)>(a[k]??0);
 return up('eng',4)?'ENGINE FAILING':up('tire',4)?'TIRE BLOWN':up('leak',1)?'RADIATOR LEAKING':up('eng')?'ENGINE DAMAGED':up('gbx')?'GEARBOX DAMAGED':up('susp')?'SUSPENSION DAMAGED':up('tire')?'TIRE DAMAGED':up('brake')?'BRAKES DAMAGED':null}

/* ---------- hits: flash on the side you were hit from, shake, cracks that build up, and a wrecked screen ---------- */
const HITDEF={flash:'side',color:'#ff2a00',shake:true,cracks:false,crack:60,wasted:'off',text:'WASTED',ring:'side',wreck:true};
const CRACKS={list:[],ang:0};
const edgePt=(a,ix=.93,iy=.86)=>{const r=a*Math.PI/180,dx=Math.sin(r),dy=-Math.cos(r),k=Math.min(960/Math.max(1e-6,Math.abs(dx)),240/Math.max(1e-6,Math.abs(dy)));return[960+dx*k*ix,240+dy*k*iy]};
function drawCrack(x,c){const g=x,R=(()=>{let s=c.seed;return()=>(s=(s*16807)%2147483647)/2147483647})(),n=4+Math.round(c.sev*6),L=50+c.sev*210;
 const line=(pts,w,a)=>{g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts)g.lineTo(p[0],p[1]);g.lineWidth=w;g.strokeStyle=a;g.stroke()};
 const ray=(x0,y0,ang,len,w)=>{const pts=[[x0,y0]];let x1=x0,y1=y0,a=ang,d=0;while(d<len){const st=10+R()*24;a+=(R()-.5)*.7;x1+=Math.cos(a)*st;y1+=Math.sin(a)*st;d+=st;pts.push([x1,y1]);
   if(R()<.12&&w>.8)ray(x1,y1,a+(R()-.5)*1.6,(len-d)*.55,w*.7)}
  g.save();g.translate(1.2,1.2);line(pts,w+.8,'rgba(0,0,0,.55)');g.restore();line(pts,w,'rgba(235,245,255,.62)');line(pts,w*.4,'rgba(255,255,255,.9)')};
 for(let i=0;i<n;i++)ray(c.x,c.y,i/n*Math.PI*2+R()*.5,L*(.45+R()*.7),1.6+c.sev);
 for(let r=14+R()*8;r<26+c.sev*40;r+=12+R()*14){g.beginPath();for(let i=0;i<n;i++){const a0=i/n*Math.PI*2+R()*.4,a1=a0+.5+R()*.4;if(R()<.6){g.moveTo(c.x+Math.cos(a0)*r,c.y+Math.sin(a0)*r);g.lineTo(c.x+Math.cos(a1)*(r+R()*6),c.y+Math.sin(a1)*(r+R()*6))}}g.lineWidth=1.2;g.strokeStyle='rgba(235,245,255,.5)';g.stroke()}
 const sp=g.createRadialGradient(c.x,c.y,0,c.x,c.y,10+c.sev*16);sp.addColorStop(0,'rgba(255,255,255,.55)');sp.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sp;g.beginPath();g.arc(c.x,c.y,10+c.sev*16,0,7);g.fill()}
function newCrack(ang,sev){const[x,y]=edgePt(ang+(Math.random()-.5)*50,.35+Math.random()*.6,.35+Math.random()*.55);return{x,y,sev:Math.max(.25,Math.min(1,sev)),seed:1+Math.floor(Math.random()*2e9)}}

function buildDash(host,prof,editable,page){
 const d=prof.Dash,pages=d.pages||[{widgets:d.widgets||[]}],P0=pages[((page||0)%pages.length+pages.length)%pages.length],fx=Object.assign({},FXDEF,d.fx||{}),shiftCol=hex(prof.ShiftColor||[0,80,255]);
 host.innerHTML='';host.style.color=d.text;host.style.fontFamily=FONTS[d.font]||FONTS['Saira Condensed'];host.style.setProperty('--wp',d.panel);host.style.setProperty('--acc',d.accent);
 const acc=rgb(d.accent);
 host.style.background=fx.bg=='gradient'?`radial-gradient(ellipse at 50% 120%,${hex(acc.map(v=>v*.35))} 0%,${d.bg} 65%)`:fx.bg=='carbon'?`repeating-linear-gradient(45deg,#ffffff06 0 6px,transparent 6px 12px),repeating-linear-gradient(-45deg,#00000040 0 6px,transparent 6px 12px),${d.bg}`:fx.bg=='hex'?`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='56' height='97'><path d='M28 0l28 16v33L28 65 0 49V16zM28 65v32' fill='none' stroke='${d.accent}' stroke-opacity='.16' stroke-width='1.5'/></svg>`)}") 0 0/56px 97px,radial-gradient(ellipse at 50% 0%,${hex(acc.map(v=>v*.22))},${d.bg} 70%)`:fx.bg=='plate'?`repeating-linear-gradient(45deg,#ffffff07 0 3px,transparent 3px 26px),repeating-linear-gradient(-45deg,#00000055 0 3px,transparent 3px 26px),linear-gradient(180deg,#ffffff0c,#0000 40%,#00000066),${d.bg}`:fx.bg=='grunge'?`radial-gradient(circle at 12% 30%,#00000088 0 5%,transparent 16%),radial-gradient(circle at 78% 72%,${hex(acc.map(v=>v*.3))}55 0 4%,transparent 20%),radial-gradient(circle at 55% 18%,#3a1e0e55 0 3%,transparent 12%),radial-gradient(circle at 30% 85%,#2b150866 0 6%,transparent 22%),repeating-linear-gradient(97deg,#ffffff05 0 1px,transparent 1px 7px),repeating-linear-gradient(3deg,#00000030 0 2px,transparent 2px 11px),radial-gradient(ellipse at 50% 50%,transparent 40%,#000000aa 100%),${d.bg}`:fx.bg=='grid'?`linear-gradient(${d.accent}22 2px,transparent 2px) 0 0/80px 60px,linear-gradient(90deg,${d.accent}22 2px,transparent 2px) 0 0/80px 60px,linear-gradient(180deg,${d.bg},${hex(acc.map(v=>v*.25))})`:d.bg;
 host.classList.toggle('fx-neon',!!fx.neon);const fo=fxoNorm(d.fxo);host.style.setProperty('--neon',(fo.neon.amt/100*1.6).toFixed(2));host.style.setProperty('--pop',(1+fo.pop.amt/100).toFixed(2));
 const ups=[];
 for(const w of P0.widgets){
  const el=document.createElement('div');el.className='w w-'+w.type+(w.card?' card':'');el.dataset.id=w.id;
  Object.assign(el.style,{left:w.x+'px',top:w.y+'px',width:w.w+'px',height:w.h+'px'});
  const col=w.color||d.text,lb=Math.max(16,Math.min(34,w.h*.2));
  let u=()=>{};
  if(w.type=='gear'){el.innerHTML=`<b style="font-size:${Math.min(w.h*.86,w.w*1.15)}px;color:${col}"></b>`;const b=el.firstChild;let last='';
   u=(t,fl,F)=>{const g=gearTxt(t[w.prop]);if(g!=last){last=g;b.textContent=g;if(F.pop){b.classList.remove('gp');void b.offsetWidth;b.classList.add('gp')}}b.style.color=t._Shift&&fl?shiftCol:col}}
  else if(w.type=='speed'){const mph=w.unit=='mph'||(w.unit!='kmh'&&d.units=='mph');el.innerHTML=`<b style="font-size:${Math.min(w.h*.6,w.w*.42)}px;color:${col}"></b><span class="lb" style="font-size:${lb}px;margin-top:6px">${esc(w.label||(mph?'mph':'km/h'))}</span>`;const b=el.firstChild;
   u=t=>{b.textContent=fmt(w,t[w.prop],d.units)}}
  else if(w.type=='value'){el.innerHTML=`<span class="lb" style="font-size:${lb}px">${esc(w.label)}</span><b style="font-size:${Math.min(w.h*.52,w.w*.2)}px;color:${col}"></b>`;const b=el.lastChild;
   u=t=>{const v=t[w.prop];b.textContent=fmt(w,v);if(w.fmt=='delta')b.style.color=v==null?col:Number(v)<=0?'#30d158':'#ff3b30'}}
  else if(w.type=='text'){el.innerHTML=`<b style="font-size:${w.h*.6}px;color:${col}">${esc(w.text)}</b>`}
  else if(w.type=='dial'){
   const FACE={dark:['#08090b','#f2f2f2','#ff3b30','#3a3f47'],cream:['#efe6cf','#1b1b1b','#c62828','#8d8165'],glass:['#ffffff06',col,'#ff2d55',col+'66'],rust:['#24160d','#ecd2a8','#ff5a1f','#6b4426']}[w.face||'dark']||[];
   const [fc,tk,rc,rim]=FACE,pt=(a,r)=>[50+r*Math.sin(a*Math.PI/180),50-r*Math.cos(a*Math.PI/180)],ang=k=>-135+270*clamp(k);
   let mx=+w.max||1,nd,dg;
   const draw=()=>{const n=Math.max(2,w.ticks|0),span=(mx-w.min)||1,dv=+w.div||1,lw=String(Math.round(Math.max(Math.abs(w.min),Math.abs(mx))/dv)).length,fs=Math.min(7.5,(lw>2?44:58)/n,lw>2?6.5:7.5);let s=`<circle cx="50" cy="50" r="48" fill="${fc}" stroke="${rim}" stroke-width="2.5"/>`;
    const rd=w.auto&&+w.max?w.red/w.max*mx:+w.red;if(w.red!=null&&(w.redLow?rd>w.min:rd<mx)){const a0=w.redLow?-135:ang((rd-w.min)/span),a1=w.redLow?ang((rd-w.min)/span):135,[x0,y0]=pt(a0,41),[x1,y1]=pt(a1,41);s+=`<path d="M${x0} ${y0}A41 41 0 ${a1-a0>180?1:0} 1 ${x1} ${y1}" fill="none" stroke="${rc}" stroke-width="5"/>`}
    for(let i=0;i<=n*5;i++){const a=-135+270*i/(n*5),maj=i%5==0,[x0,y0]=pt(a,maj?36:39.5),[x1,y1]=pt(a,44);s+=`<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${tk}" stroke-width="${maj?1.8:.7}" stroke-opacity="${maj?1:.6}"/>`;
     if(maj){const v=(w.min+span*i/(n*5))/dv,[tx,ty]=pt(a,28.5);s+=`<text x="${tx}" y="${ty+2.6}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="${tk}">${Math.round(v*10)/10}</text>`}}
    s+=`<text x="50" y="63.5" text-anchor="middle" font-size="5" letter-spacing=".6" fill="${tk}" fill-opacity=".7">${esc(w.label||'')}</text>`;
    if(w.digital)s+=`<text class="dg" x="50" y="82" text-anchor="middle" font-size="9" font-weight="800" fill="${tk}"></text>`;
    s+=`<g class="nd" style="transform-origin:50px 50px"><path d="M49 56L50 7L51 56Z" fill="${col}"/><circle cx="50" cy="50" r="5" fill="${tk==='#1b1b1b'?'#1b1b1b':'#22262c'}" stroke="${col}" stroke-width="1"/></g>`;
    el.innerHTML=`<svg viewBox="-2 -2 104 104">${s}</svg>`;nd=el.querySelector('.nd');dg=el.querySelector('.dg')};
   draw();
   u=t=>{if(w.auto){const m=Number(t[P+'MaxRpm']);if(m>1000&&Math.abs(m-mx)>50){mx=Math.ceil(m/1000)*1000;draw()}}
    const v=Number(t[w.prop]),k=isNaN(v)?0:clamp((v-w.min)/((mx-w.min)||1));nd.style.transform=`rotate(${ang(k)}deg)`;if(dg)dg.textContent=isNaN(v)?'–':Math.round(v)}}
  else if(w.type=='weapon'){const names=String(w.names||'').split(',').map(x=>x.trim()).filter(Boolean),nS=Math.max(1,names.length);
   el.innerHTML=`<span class="lb" style="font-size:${lb}px">${esc(w.label)}</span><b class="wn" style="font-size:${Math.min(w.h*.3,w.w*.1)}px;color:${col}"></b><div class="wr"><div class="pips">${'<i></i>'.repeat(nS)}</div><span class="am" style="font-size:${Math.min(w.h*.2,w.w*.07)}px"></span></div>`;
   const b=el.querySelector('.wn'),pips=[...el.querySelectorAll('.pips i')],am=el.querySelector('.am');let lastN='';
   u=(t,fl,F)=>{const txt=t['custom:weapon'],slot=Number(t['custom:weapon_slot']),n=txt!=null&&txt!==''&&isNaN(Number(txt))?String(txt):slot>0?(names[slot-1]||'Weapon '+slot):txt!=null?(names[Number(txt)-1]||'Weapon '+txt):'–';
    if(n!=lastN){lastN=n;b.textContent=n;if(F&&F.pop){b.classList.remove('gp');void b.offsetWidth;b.classList.add('gp')}}
    const idx=slot>0?slot-1:names.findIndex(x=>x.toLowerCase()==n.toLowerCase());pips.forEach((p,i)=>{p.style.background=i==idx?col:'#ffffff1c'});
    const a=t['custom:ammo'],mx=t['custom:ammo_max'];am.textContent=a==null?'':Math.round(a)+(mx>0?' / '+Math.round(mx):'')}}
  else if(w.type=='damage'){const dc=w.color||'#ececec',fsz=Math.min(w.w*.075,w.h*.07),hh=w.health?Math.min(w.h*.17,96):0,nh=w.notices?Math.min(w.h*.12,60):0;
   el.innerHTML=`${w.notices?`<div class="dn" style="height:${nh}px;font-size:${nh*.46}px"><span></span></div>`:''}<svg class="dcar" viewBox="10 4 100 162" style="height:calc(100% - ${hh+8}px)">${DCAR}</svg>${w.health?`<div class="dh" style="height:${hh}px"><b style="font-size:${hh*.62}px"></b><div class="dseg">${'<i></i>'.repeat(8)}</div><em style="font-size:${hh*.34}px"></em></div>`:''}`;
   const q=k=>el.querySelector(k),pr=k=>[...el.querySelectorAll('[data-p="'+k+'"]')],parts={};['FL','FR','SL','SR','RL','RR','tFL','tFR','tRL','tRR','eng','gbx'].forEach(k=>parts[k]=pr(k));
   const hb=q('.dh b'),segs=[...el.querySelectorAll('.dseg i')],chip=q('.dh em'),nt=q('.dn'),ntx=nt&&nt.firstChild;let prevG=null,prevH=null,lossT=-1e9,loss=0,noteT=-1e9;
   u=(t,fl,F,now)=>{const g=dmgGroups(t);for(const k in parts){const v=g[k];parts[k].forEach(e=>{const c=v==null?'#ffffff2a':DSTATE[v];e.getAttribute('fill')=='none'||e.tagName=='path'&&!e.dataset.f?e.style.stroke=c:e.style.fill=c})}
    if(prevG){const n=dmgNote(prevG,g);if(n&&ntx){ntx.textContent=n;noteT=now}}prevG=g;if(nt)nt.classList.toggle('on',now-noteT<3200);
    if(hb){const h=t['Cluster.Health'],hv=h==null||h===''||isNaN(+h)?null:Math.max(0,Math.min(100,+h));hb.textContent=hv==null?'–':Math.round(hv);
     const col=hv==null?'#ffffff30':hv<35?'#ff3b30':hv<60?'#ffb21e':dc;hb.style.color=hv!=null&&hv<35?'#ff3b30':dc;
     segs.forEach((e,i)=>{const f=hv==null?0:Math.max(0,Math.min(1,hv/12.5-i));e.style.background=f>0?col:'#ffffff26';e.style.opacity=f>0?(.35+.65*f).toFixed(2):1});
     if(prevH!=null&&hv!=null&&hv<prevH-.5){loss=(now-lossT<2500?loss:0)+(prevH-hv);lossT=now}prevH=hv;chip.textContent='−'+Math.round(loss);chip.style.opacity=now-lossT<2500?1:0}}}
  else if(w.type=='clock'){el.innerHTML=`<b style="font-size:${Math.min(w.h*.6,w.w*.26)}px;color:${col}"></b>`;const b=el.firstChild;u=()=>{b.textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:!w.h24})}}
  else if(w.type=='laps'){el.innerHTML=`<span class="lb" style="font-size:${lb}px">${esc(w.label)}</span><b style="font-size:${Math.min(w.h*.5,w.w*.2)}px;color:${col}"></b>`;const b=el.lastChild;
   let most=0;   // largest position seen this race: some games (Forza) under-report the field size
   u=t=>{const a=w.mode=='pos'?t[P+'Position']:t[P+'CurrentLap'];if(w.mode=='pos'&&a>most)most=a;const z=w.mode=='pos'?(+w.field>0?+w.field:+w.field<0?0:Math.max(t[P+'OpponentsCount']||0,most)):t[P+'TotalLaps'];b.innerHTML=a==null?'–':esc(Math.round(a))+(z>0?`<small style="opacity:.5;font-size:.55em"> / ${esc(Math.round(z))}</small>`:'')}}
  else if(w.type=='lamp'){el.innerHTML=`<b style="font-size:${Math.min(w.h*.42,w.w*.3)}px">${esc(w.label)}</b>`;el.style.color='#ffffff55';
   u=(t,fl)=>{const v=Number(t[w.prop]),on=v>(w.thr??.5)&&(!w.flash||fl);el.style.background=on?w.color:'transparent';el.style.borderColor=on?w.color:'#ffffff22';el.style.color=on?'#000':'#ffffff55'}}
  else if(w.type=='bar'){const v=w.orient=='v';el.innerHTML=`<div class="hd"><span class="lb" style="font-size:${lb}px">${esc(w.label)}</span><b style="font-size:${lb*1.25}px"></b></div><div class="tr"><div class="fl"></div></div>`;
   const fl=el.querySelector('.fl'),b=el.querySelector('b'),cs=(w.colors||['#fff']).map(rgb);fl.style.inset='0';
   if(w.cmode!='value')fl.style.background=cs.length>1?`linear-gradient(${v?'0deg':'90deg'},${cs.map(hex).join(',')})`:hex(cs[0]);
   u=t=>{const raw=t[w.prop];let k=clamp((Number(raw)-w.min)/((w.max-w.min)||1));if(w.invert)k=1-k;if(raw==null||raw===''||isNaN(Number(raw)))k=0;
    b.textContent=raw==null?'–':Math.round(k*100)+'%';fl.style.clipPath=v?`inset(${(1-k)*100}% 0 0 0)`:`inset(0 ${(1-k)*100}% 0 0)`;if(w.cmode=='value')fl.style.background=hex(mix(cs,k))}}
  else if(w.type=='delta'){el.innerHTML=`<div class="hd"><span class="lb" style="font-size:${lb}px">${esc(w.label)}</span><b style="font-size:${lb*1.3}px"></b></div><div class="tr"><i class="mid"></i><div class="fl"></div></div>`;
   const fl=el.querySelector('.fl'),b=el.querySelector('b');
   u=t=>{const n=Number(t[w.prop]);if(t[w.prop]==null||isNaN(n)){b.textContent='–';fl.style.width='0';return}const k=clamp(Math.abs(n)/(w.max||1))*50,ah=n<=0;
    b.textContent=(n>=0?'+':'−')+Math.abs(n).toFixed(3);b.style.color=ah?'#30d158':'#ff3b30';fl.style.background=ah?'#30d158':'#ff3b30';fl.style.width=k+'%';fl.style.left=ah?(50-k)+'%':'50%'}}
  else if(w.type=='sectors'){el.innerHTML=[1,2,3].map(i=>`<div class="sc"><span class="lb" style="font-size:${lb}px">S${i}</span><b style="font-size:${Math.min(w.h*.34,w.w*.07)}px"></b></div>`).join('');const sc=[...el.children];
   u=t=>{const cur=Number(t[P+'CurrentSectorIndex'])||0;sc.forEach((s,i)=>{const v=t[P+`Sector${i+1}LastLapTime`],bst=t[P+`Sector${i+1}BestLapTime`];s.lastChild.textContent=v>0?Number(v).toFixed(3):'–';
    s.style.background=i+1==cur?d.accent+'55':v>0&&bst>0&&Math.abs(v-bst)<.001?'#bf5af2aa':v>0?'#30d15855':'#ffffff10'})}}
  else if(w.type=='tyres'){const keys=['FrontLeft','FrontRight','RearLeft','RearRight'],base=w.mode=='pres'?'TyrePressure':w.mode=='wear'?'TyreWear':'TyreTemperature';
   el.innerHTML=`<span class="lb" style="font-size:${lb}px">${w.mode=='pres'?'Pressure':w.mode=='wear'?'Wear':'Tyre temp'}</span><div class="ty">${keys.map(()=>`<div><b style="font-size:${Math.min(w.h*.14,w.w*.12)}px"></b></div>`).join('')}</div>`;const cells=[...el.querySelectorAll('.ty>div')];
   u=t=>{keys.forEach((k,i)=>{let v=t[P+base+k];const n=Number(v),cv=CONV[w.conv||'none'];cells[i].style.background=tyreCol(w.mode,n);cells[i].firstChild.textContent=v==null||isNaN(n)?'–':(w.mode=='wear'?Math.round(n)+'%':w.mode=='pres'?cv[0](n).toFixed(1):Math.round(cv[0](n))+'°')})}}
  else if(w.type=='graph'){el.innerHTML=`<span class="lb" style="font-size:${lb}px;position:absolute;left:16px;top:12px">${esc(w.label)}</span><svg viewBox="0 0 120 100" preserveAspectRatio="none" style="position:absolute;inset:${lb+18}px 12px 12px 12px;width:calc(100% - 24px);height:calc(100% - ${lb+30}px)"><polyline fill="none" stroke="${esc(w.color)}" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`;
   const pl=el.querySelector('polyline'),hist=[];let lt=0;
   u=(t,fl,F,now)=>{if(now-lt<66)return;lt=now;const k=clamp((Number(t[w.prop])-w.min)/((w.max-w.min)||1));hist.push(100-k*96-2);if(hist.length>120)hist.shift();pl.setAttribute('points',hist.map((y,i)=>`${i+120-hist.length},${y.toFixed(1)}`).join(' '))}}
  else if(w.type=='pedals'){el.innerHTML='<div><i style="background:#0a84ff"></i></div><div><i style="background:#ff3b30"></i></div><div><i style="background:#30d158"></i></div>';const is=el.querySelectorAll('i');
   u=t=>{[P+'Clutch',P+'Brake',P+'Throttle'].forEach((p,i)=>is[i].style.height=clamp(Number(t[p])/100)*100+'%')}}
  else if(w.type=='tach'){const cs=(w.colors||['#0f0']).map(rgb),n=Math.max(4,w.segments|0),start=w.start??60,lev=t=>clamp(((t._RpmPct??0)-start)/(100-start));
   if(w.style=='arc'){el.classList.add('arc');el.innerHTML=`<svg viewBox="0 0 100 100" width="${w.w}" height="${w.h}"><path d="M21.7 78.3 A40 40 0 1 1 78.3 78.3" fill="none" stroke="#ffffff16" stroke-width="9" stroke-linecap="round" pathLength="100"/><path d="M21.7 78.3 A40 40 0 1 1 78.3 78.3" fill="none" stroke-width="9" stroke-linecap="round" pathLength="100"/></svg>`;
    const pth=el.querySelectorAll('path')[1];
    u=(t,fl)=>{const k=lev(t);if(t._Shift){pth.style.strokeDasharray='100 0';pth.style.stroke=fl?shiftCol:'#ffffff10'}else{pth.style.strokeDasharray=(k*100)+' 100';pth.style.stroke=hex(mix(cs,k))}}}
   else if(w.style=='gradient'){el.classList.add('grad');el.innerHTML=`<div class="tr"><div class="fl" style="background:linear-gradient(90deg,${cs.map(hex).join(',')}${cs.length<2?','+hex(cs[0]):''})"></div></div>`;const fl=el.querySelector('.fl');
    u=(t,fl2)=>{const k=lev(t);if(t._Shift){fl.style.clipPath='inset(0)';fl.style.background=fl2?shiftCol:'#ffffff10'}else{fl.style.background=`linear-gradient(90deg,${cs.map(hex).join(',')}${cs.length<2?','+hex(cs[0]):''})`;fl.style.clipPath=`inset(0 ${(1-k)*100}% 0 0 round 8px)`}}}
   else{el.innerHTML='<i></i>'.repeat(n);const seg=[...el.children],center=w.style=='center';
    const sc=seg.map((_,i)=>{const pos=center?Math.min(i,n-1-i)/((n-1)/2):i/(n-1);return hex(cs[Math.min(cs.length-1,Math.floor(pos*cs.length*.999))])});
    u=(t,fl)=>{const k=lev(t);seg.forEach((s,i)=>{const on=center?Math.min(i,n-1-i)<Math.round(k*n/2):i<Math.round(k*n);s.style.background=t._Shift?(fl?shiftCol:'#ffffff12'):on?sc[i]:'#ffffff12'})}}}
  if(editable&&w.id==selW){el.classList.add('sel');el.insertAdjacentHTML('beforeend',['nw','n','ne','e','se','s','sw','w'].map(h=>`<div class="rz rz-${h}" data-h="${h}"></div>`).join(''))}
  host.appendChild(el);ups.push(u);
 }
 // flair overlays
 const ov=n=>{const e=document.createElement('div');e.className='ov ov-'+n;host.appendChild(e);return e};
 // edge lights: one element per side per layer
 const layers=[];
 for(const L of edgesOf(d)){if(!L.on||!L.sides.length)continue;const parts=[];
  const lcol=k=>L.color=='custom'?L.custom:L.color=='gradient'?hex(mix(L.colors.map(rgb),k)):d.accent;
  for(const sd of L.sides){const v=sd=='left'||sd=='right',e=ov('el');const th=L.style=='glow'?Math.round(30+L.size*2.2):Math.max(6,Math.round(L.size/4));
   Object.assign(e.style,v?{top:0,bottom:0,width:th+'px',left:sd=='left'?0:'auto',right:sd=='right'?0:'auto'}:{left:0,right:0,height:th+'px',top:sd=='top'?0:'auto',bottom:sd=='bottom'?0:'auto'});
   const part={sd,v,e,th,segs:[]};
   if(L.style=='glow'){const dir={top:'180deg',bottom:'0deg',left:'90deg',right:'270deg'}[sd];part.grad=dir}
   else if(L.style=='fill'){e.innerHTML='<i></i><i></i>';e.classList.add('el-fill',v?'v':'h');part.halves=[...e.children]}
   else{const n=v?Math.max(3,Math.round(L.segments*480/1920)):Math.max(4,L.segments|0);e.classList.add('el-seg',v?'v':'h');e.innerHTML='<i></i>'.repeat(n);part.segs=[...e.children].map((s,i)=>{const pp=(i+.5)/n;return{s,p:v?1-pp:pp}})}
   parts.push(part)}
  layers.push({L,parts,lcol,last:-1e9,prev:null})}
 const lvlOf=(Ly,t,now,fl)=>{const L=Ly.L;
  if(L.src=='rpm'){const rp=t._RpmPct??0;if(t._Shift)return{k:1,c:L.flash?(fl?shiftCol:null):Ly.lcol(1)};const k=clamp((rp-L.start)/Math.max(1,97-L.start));return{k,c:Ly.lcol(k)}}
  const raw=t[L.prop],n=Number(raw);if(raw==null||isNaN(n))return{k:0,c:null};
  if(L.kind=='level'){let k=clamp((n-L.min)/((L.max-L.min)||1));if(L.invert)k=1-k;return{k,c:Ly.lcol(k)}}
  if(L.kind=='jump'){if(Ly.prev!=null&&n-Ly.prev>=L.thr)Ly.last=now;Ly.prev=n;const k=Math.max(0,1-(now-Ly.last)/Math.max(50,L.hold));return{k,c:Ly.lcol(1)}}
  const act=n>L.thr;if(act)Ly.last=now;const k=act?(L.flash?(fl?1:0):1):Math.max(0,1-(now-Ly.last)/Math.max(1,L.hold));return{k,c:Ly.lcol(1)}};
 const clipLo=(v,x)=>v?`inset(${x}% 0 0 0)`:`inset(0 ${x}% 0 0)`,clipHi=(v,x)=>v?`inset(0 0 ${x}% 0)`:`inset(0 0 0 ${x}%)`;
 const oLines=fx.lines&&ov('lines'),oScan=fx.scan&&ov('scan'),oVig=fx.vig&&ov('vig');
 if(oLines)oLines.style.animationDuration=(0.15+(100-fo.lines.speed)/100*.6).toFixed(2)+'s';
 if(oScan)oScan.style.opacity=fo.scan.amt/50;if(oVig)oVig.style.background=`radial-gradient(ellipse at center,transparent ${Math.round(75-fo.vig.amt*.35)}%,#000000${Math.round(Math.min(255,fo.vig.amt*2.4)).toString(16).padStart(2,'0')} 100%)`;
// proximity: chevrons that run along the screen edges while a car is beside you (left/right) or close behind (bottom)
 const px=Object.assign({on:false,color:'#ffb21e',rear:true,gap:0.6},d.prox||{});let pxEl=null;
 if(px.on){pxEl=ov('prx');pxEl.style.setProperty('--pc',px.color);pxEl.innerHTML=['l','r','b'].map(k=>`<div class="px px-${k}">${'<i></i>'.repeat(k=='b'?7:4)}</div>`).join('')}
 const pxL=pxEl&&pxEl.querySelector('.px-l'),pxR=pxEl&&pxEl.querySelector('.px-r'),pxB=pxEl&&pxEl.querySelector('.px-b');
 // hits: flash from the side you were hit, shake, cracks, wrecked
 const hc=Object.assign({},HITDEF,d.hits||{}),hcol=rgb(hc.color||'#ff2a00').join(',');
 const oHit=hc.flash!='off'&&ov('hit'),oCr=hc.cracks?(()=>{const c=document.createElement('canvas');c.className='ov ov-crack';c.width=1920;c.height=480;host.appendChild(c);return c})():null,crx=oCr&&oCr.getContext('2d');
 const oW=hc.wasted!='off'&&ov('wst');if(oW)oW.innerHTML=`<b>${esc(hc.wasted=='wrecked'?'WRECKED':hc.wasted=='custom'?(hc.text||'WASTED'):'WASTED')}</b>`;
 if(crx)CRACKS.list.forEach(c=>drawCrack(crx,c));let crN=CRACKS.list.length;
 let hSeq=null,hT=-1e9,hSev=0,hAng=0,wOn=false;
 let hitT=-1e9,lastDmg=null;const bt0=performance.now();
 return(t,fl)=>{const now=performance.now(),F=t._FxOff?{}:fx;
  if(F.boot&&now-bt0<fo.boot.ms){const k=Math.sin(Math.min(1,(now-bt0)/fo.boot.ms)*Math.PI);t=Object.assign({},t,{_RpmPct:60+40*k,_Shift:false})}
  for(const u of ups)u(t,fl,F,now);
  const on=!t._FxOff;
  for(const Ly of layers){const L=Ly.L,{k,c:col}=on?lvlOf(Ly,t,now,fl):{k:0,c:null};
   for(const pt of Ly.parts){const v=pt.v;
    if(L.style=='glow'){pt.e.style.opacity=col?k:0;if(col)pt.e.style.background=`linear-gradient(${pt.grad},${col} 0%,${col}55 35%,transparent 100%)`}
    else if(L.style=='fill'){const[A,B]=pt.halves,x=v2=>((1-v2)*100).toFixed(1);pt.e.style.filter=col?`drop-shadow(0 0 ${L.size/3}px ${col})`:'none';
     [A,B].forEach(h=>h.style.background=col||'transparent');
     // halves are ordered lo→hi (left→right, bottom→top)
     const lo=v?B:A,hi=v?A:B;
     if(L.dir=='start'){lo.style.clipPath=clipLo(v,x(clamp(k*2)));hi.style.clipPath=clipLo(v,x(clamp(k*2-1)))}
     else if(L.dir=='ends'){lo.style.clipPath=clipLo(v,x(k));hi.style.clipPath=clipHi(v,x(k))}
     else{lo.style.clipPath=clipHi(v,x(k));hi.style.clipPath=clipLo(v,x(k))}}
    else{pt.e.style.filter=col?`drop-shadow(0 0 ${L.size/4}px ${col})`:'none';
     for(const sg of pt.segs){const p=sg.p,q=L.dir=='start'?p:L.dir=='ends'?Math.min(p,1-p)*2:Math.abs(p-.5)*2,lit=L.dir=='start'?p<k:L.dir=='ends'?Math.min(p,1-p)<k/2:Math.abs(p-.5)<k/2;
      sg.s.style.background=lit&&col?(L.color=='gradient'&&!(t._Shift&&L.src=='rpm')?hex(mix(L.colors.map(rgb),q)):col):'#ffffff10'}}}}
  if(oLines)oLines.style.opacity=on?clamp((Number(t[P+'SpeedKmh'])-fo.lines.start)/220)*fo.lines.amt/100:0;
  if(oScan)oScan.style.display=on?'':'none';if(oVig)oVig.style.display=on?'':'none';
  if(pxEl){const L=Number(t[P+'SpotterCarLeft'])>0,Rr=Number(t[P+'SpotterCarRight'])>0,g=Number(t['PersistantTrackerPlugin.DriverBehind_00_Gap']),B=px.rear&&g>0&&g<px.gap;
   pxL.classList.toggle('on',L);pxR.classList.toggle('on',Rr);pxB.classList.toggle('on',B);if(B)pxB.style.opacity=(0.35+0.65*(1-g/px.gap)).toFixed(2)}
  const sq=t['Cluster.HitSeq'];if(sq!=null&&sq!==hSeq){if(hSeq!=null&&on){hT=now;hSev=Math.max(.15,+t['Cluster.HitSeverity']||.4);hAng=+t['Cluster.HitAngle']||0;CRACKS.ang=hAng;
    if(crx&&hSev>=.55&&CRACKS.list.length<4+hc.crack/7){const c=newCrack(hAng,hSev);CRACKS.list.push(c)}}hSeq=sq}
  const hk=on?Math.max(0,1-(now-hT)/(260+760*hSev)):0;
  if(oHit){oHit.style.opacity=hk.toFixed(3);if(hk>0){if(hc.flash=='all')oHit.style.background=`radial-gradient(ellipse at center,transparent ${Math.round(62-40*hSev)}%,rgba(${hcol},.9) 100%)`;
    else{const[x,y]=edgePt(hAng,1,1);oHit.style.background=`radial-gradient(ellipse ${Math.round(28+55*hSev)}% ${Math.round(70+150*hSev)}% at ${(x/19.2).toFixed(1)}% ${(y/4.8).toFixed(1)}%,rgba(${hcol},.95) 0%,rgba(${hcol},.45) 38%,rgba(${hcol},0) 100%)`}}}
  if(hc.shake){const a=hk>0?hk*hk*(4+16*hSev):0;host.style.translate=a>.3?`${((Math.random()-.5)*2*a).toFixed(1)}px ${((Math.random()-.5)*a).toFixed(1)}px`:''}
  if(crx){const dmg=+t['Cluster.Damage']||0;if(dmg<.02&&CRACKS.list.length){CRACKS.list=[];crx.clearRect(0,0,1920,480);crN=0}
   const want=Math.floor(dmg*(2+hc.crack/9));while(CRACKS.list.length<want)CRACKS.list.push(newCrack(CRACKS.ang+(Math.random()-.5)*200,.3+dmg*.5));
   while(crN<CRACKS.list.length)drawCrack(crx,CRACKS.list[crN++]);oCr.style.opacity=on?1:0}
  if(oW){const w2=on&&Number(t['Cluster.Wrecked'])>0;if(w2!=wOn){wOn=w2;oW.classList.toggle('on',w2);host.classList.toggle('wrecked',w2)}}
 };
}
