/* ---------- ring ---------- */
const DW=2060,DH=620,PAD=70;
function ledPos(i){
 if(i<24)return[PAD+(i+.5)*1920/24,PAD/2,1];
 if(i<30)return[DW-PAD/2,PAD+(i-24+.5)*480/6,0];
 if(i<54)return[DW-PAD-(i-30+.5)*1920/24,DH-PAD/2,1];
 return[PAD/2,DH-PAD-(i-54+.5)*480/6,0];
}
// a zone's logical LEDs in fill order: an explicit list (drawn/edited zones) or a Start/Length range (templates, mirrored edge lights)
const zl=z=>Array.isArray(z.Leds)&&z.Leds.length?z.Leds.map(i=>((i%60)+60)%60):Array.from({length:Math.max(0,Math.min(60,z.Length|0))},(_,i)=>(((z.Start+(z.Reverse?(z.Length|0)-1-i:i))%60)+60)%60);
function ringFrame(c,p,t,fl){
 const f=Array(60).fill(null);if(!p)return f.fill(c.IdleColor);
 const rp=t._RpmPct??0,shift=!!t._Shift;
 for(const z of p.Zones){const L=zl(z),len=L.length;if(!len)continue;const put=(i,col)=>{f[L[i]]=col};
  const bg=z.Background||OFF;if(bg[0]+bg[1]+bg[2]>0)for(let i=0;i<len;i++)put(i,bg);
  const cs=z.Colors&&z.Colors.length?z.Colors:[[255,255,255]];
  if(z.Type=='rpm'&&shift&&p.ShiftFlash=='zone'){if(fl)for(let i=0;i<len;i++)put(i,p.ShiftColor);continue}
  let lv;
  if(z.Type=='rpm')lv=clamp((rp-z.BarStartPercent)/Math.max(1,100-z.BarStartPercent));
  else{const raw=Number(t[z.Property]);if(t[z.Property]==null||isNaN(raw))continue;
   if(z.Type=='flag')lv=(z.Invert?raw<z.Threshold:raw>z.Threshold)?1:0;else{lv=clamp((raw-z.Min)/((z.Max-z.Min)||1));if(z.Invert)lv=1-lv}}
  if(z.Type=='flag'){if(lv>.5&&(!z.Flash||fl))for(let i=0;i<len;i++)put(i,cs[0]);continue}
  const lit=Math.round(lv*len),vc=mix(cs,lv);for(let i=0;i<lit;i++)put(i,z.ColorMode=='value'?vc:cs[Math.min(cs.length-1,Math.floor(i*cs.length/len))]);
 }
 if(shift&&p.ShiftFlash=='all')f.fill(fl?p.ShiftColor:OFF);
 return f.map(x=>x||OFF);
}
