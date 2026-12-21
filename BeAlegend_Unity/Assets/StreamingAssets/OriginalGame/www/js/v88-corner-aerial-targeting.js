/* Masirat Najm V88 — corner aerial-role targeting.
   Reassigns only the attacking corner targets by aerial ability and keeps each
   original marker goal-side of his attacker. Existing corner laws and delivery stay intact. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.boxSetup==='function'&&window.__V87_PATCHED===true;
 window.V88_BUILD=ready?'V88-CORNER-AERIAL-TARGETING':'V88-CORE-MISSING';
 window.__V88_CORNER_TARGETING=!!ready;
 if(!ready){console.warn('V88 corner targeting not attached; verify V87 and script order.');return;}
 if(window.__V88_PATCHED)return;
 const oldBoxSetup=Match.prototype.boxSetup;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 function aerial(p){const s=p&&p.st||{};return (Number.isFinite(s.head)?s.head:55)*.48+(Number.isFinite(s.jump)?s.jump:(Number.isFinite(s.phys)?s.phys:55))*.32+(Number.isFinite(s.phys)?s.phys:55)*.20;}
 Match.prototype.boxSetup=function(t,o,tk,x,y,corner){
  const out=oldBoxSetup.apply(this,arguments);
  if(!corner)return out;
  try{
   const ga=this.attG(t),d=t.dir,side=Math.sign(y-(typeof CY==='number'?CY:34))||1;
   const candidates=(t.pl||[]).filter(p=>p&&p!==tk&&p.role!=='GK'&&!p.off&&p.spT&&
    (p.role!=='DF'||p.i===2||p.i===3));
   if(candidates.length<2)return out;
   const ranked=candidates.slice().sort((a,b)=>aerial(b)-aerial(a));
   const spots=[[5,side*3],[6.5,-side*3.5],[11,side*.5],[8.5,-side*.5],[16,side*6]];
   const usedMarkers=new Set(),W0=typeof W==='number'?W:68,L0=typeof L==='number'?L:105;
   ranked.slice(0,spots.length).forEach((p,i)=>{
    const old=[p.spT[0],p.spT[1]],sp=spots[i],target=[clamp(ga[0]-d*sp[0],2,L0-2),clamp((typeof CY==='number'?CY:34)+sp[1],3,W0-3)];
    let marker=null,md=2.3;
    for(const q of o.pl||[]){if(!q||q.role==='GK'||q.wallP||usedMarkers.has(q)||!q.spT)continue;const dd=hyp(q.spT[0]-old[0],q.spT[1]-old[1]);if(dd<md){md=dd;marker=q;}}
    p.spT=target;
    if(marker){usedMarkers.add(marker);const gx=ga[0]-target[0],gy=(typeof CY==='number'?CY:34)-target[1],gd=hyp(gx,gy)||1;marker.spT=[clamp(target[0]+gx/gd*.9,1,L0-1),clamp(target[1]+gy/gd*.9,2,W0-2)];}
   });
  }catch(e){console.warn('V88 corner aerial targeting skipped',e);}
  return out;
 };
 window.__V88_AERIAL_SCORE=aerial;
 window.__V88_PATCHED=true;
})();
