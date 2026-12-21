/* Masirat Najm V92 — attribute-aware AI carry-lane choice.
   When an AI-controlled carrier's existing forward path is genuinely blocked,
   this layer may shift that same short carry target a little toward the safer
   side. It does not create a run, alter the player's speed, touch human input,
   choose a pass/shot, or change ball/duel physics.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.carrierAI==='function'&&typeof Match.prototype.other==='function'&&
  typeof window!=='undefined'&&window.__V91_PATCHED===true&&
  window.__V91_SUPPORT_ANGLE===true;
 window.V92_BUILD=ready?'V92-ATTRIBUTE-AWARE-CARRY-LANE':'V92-CORE-MISSING';
 window.__V92_CARRY_LANE=!!ready;
 if(!ready){console.warn('V92 carry-lane layer not attached; V91/V90 remain unchanged.');return;}
 if(window.__V92_PATCHED)return;
 const oldCarrierAI=Match.prototype.carrierAI;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 const fieldL=()=>typeof L==='number'?L:105;
 const fieldW=()=>typeof W==='number'?W:68;
 function segmentDistance(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;
  const u=den?clamp(((px-ax)*dx+(py-ay)*dy)/den,0,1):0;
  return hyp(px-(ax+dx*u),py-(ay+dy*u));
 }
 function humanControlled(m,p){
  const h=m&&m.human;
  return !!(h&&(h.ctrl===p||h.p2===p));
 }
 function activeOutfield(p){
  return !!(p&&p.role!=='GK'&&!p.off&&!p.subbed&&finite(p.stun,0)<=0&&
   finite(p.slide,0)<=0&&finite(p.upT,0)<=0&&finite(p.enterT,0)<=0&&
   !p.pend&&!p.tkL&&finite(p.diveT,0)<=0);
 }
 function eligible(m,p){
  const b=m&&m.ball,t=p&&p.team;
  if(!m||!p||!t||!b||m.phase!=='play'||m.restartKind||b.owner!==p||b.inHands||b.shot||
     finite(b.z,0)>.75||p.role==='GK'||humanControlled(m,p)||!activeOutfield(p)||
     p.pend||finite(p.hold,0)>0||finite(p.windT,0)>0||finite(p.kickT,0)>0||
     finite(p.slide,0)>0||finite(p.skT,0)>0||p.spinT>0||
     !Array.isArray(p.tgt)||p.tgt.length<2||!Number.isFinite(p.tgt[0])||!Number.isFinite(p.tgt[1])||
     p.des||!Number.isFinite(p.spd)||p.spd<=0)return false;
  // Tactical runs and set-piece duties keep their original destinations.
  if(t.run&&t.run.carrier===p||t.third&&t.third.b===p||t.cut&&t.cut.carrier===p)return false;
  if(t._v80Screen&&t._v80Screen.p===p||t._v85Runner&&t._v85Runner.p===p||
     t._v82WideRun&&t._v82WideRun.p===p)return false;
  return true;
 }
 function predictedPlayers(players,exclude){
  const out=[];
  for(const q of players||[]){
   if(!activeOutfield(q)||q===exclude)continue;
   // Short, damped prediction: enough to read a closing lane without guessing
   // a long run or treating current velocity as permanent.
   const vx=clamp(finite(q.vx,0),-4.5,4.5),vy=clamp(finite(q.vy,0),-4.5,4.5);
   out.push({p:q,x:q.x+vx*.28,y:q.y+vy*.28});
  }
  return out;
 }
 function routeMetrics(m,p,opp,pt){
  const x=p.x,y=p.y,baseD=hyp(pt[0]-x,pt[1]-y)||1;
  let lane=99,endSpace=99,blocker=null,blockT=0;
  for(const q of opp){
   const dx=pt[0]-x,dy=pt[1]-y,den=dx*dx+dy*dy||1;
   const u=clamp(((q.x-x)*dx+(q.y-y)*dy)/den,0,1);
   const d=segmentDistance(q.x,q.y,x,y,pt[0],pt[1]);
   const sd=hyp(q.x-pt[0],q.y-pt[1]);
   if(d<lane){lane=d;blocker=q;blockT=u;}
   endSpace=Math.min(endSpace,sd);
  }
  return {lane,endSpace,blocker,blockT,d:baseD};
 }
 function findCarryLane(m,p){
  if(!eligible(m,p))return null;
  const t=p.team,o=m.other(t),base=[p.tgt[0],p.tgt[1]],d=hyp(base[0]-p.x,base[1]-p.y);
  // This is deliberately limited to the core's short, open-play carry target.
  if(d<2.4||d>7.2)return null;
  const forward=((base[0]-p.x)*t.dir)/d;
  if(forward<.28)return null;
  const opp=predictedPlayers(o&&o.pl,p);
  if(!opp.length)return null;
  const baseM=routeMetrics(m,p,opp,base);
  // No reason to steer away when the forward corridor is already available.
  if(baseM.lane>=1.72||baseM.blockT<.16||baseM.blockT>.96||baseM.endSpace>99)return null;
  // Avoid reacting to an almost-contact tackle; the duel system owns that moment.
  const q=baseM.blocker;
  if(!q||hyp(q.x-p.x,q.y-p.y)<1.05||hyp(q.x-p.x,q.y-p.y)>6.2)return null;

  const st=p.st||{},quality=clamp((finite(st.drib,55)*.58+finite(st.agi,55)*.27+
   finite(st.bal,55)*.15-38)/58,0,1);
  const maxShift=.86+.54*quality;
  const dx=base[0]-p.x,dy=base[1]-p.y,n=hyp(dx,dy)||1;
  const nx=-dy/n,ny=dx/n;
  const radii=[.52,.76,.98,maxShift].filter((v,i,a)=>v<=maxShift+.001&&a.indexOf(v)===i);
  let best=null,bestScore=-1e9;
  const baseScore=Math.min(baseM.lane,4)*1.05+Math.min(baseM.endSpace,6)*.28;
  for(const side of [-1,1])for(const r of radii){
   const pt=[base[0]+nx*side*r,base[1]+ny*side*r];
   if(pt[0]<2.8||pt[0]>fieldL()-2.8||pt[1]<3.0||pt[1]>fieldW()-3.0)continue;
   const fwd=((pt[0]-p.x)*t.dir)/n;
   if(fwd<forward-.08)continue;
   const mt=routeMetrics(m,p,opp,pt);
   if(mt.lane<Math.max(.78,baseM.lane+.42)||mt.endSpace<1.45)continue;
   // Do not steer into a teammate's feet or steal a nearby teammate's lane.
   let mateSpace=99;
   for(const mate of t.pl||[]){
    if(!activeOutfield(mate)||mate===p)continue;
    mateSpace=Math.min(mateSpace,hyp(mate.x-pt[0],mate.y-pt[1]));
   }
   if(mateSpace<1.35)continue;
   const shift=hyp(pt[0]-base[0],pt[1]-base[1]);
   const score=Math.min(mt.lane,4)*1.05+Math.min(mt.endSpace,6)*.28+
    Math.min(mateSpace,5)*.12-Math.abs(shift)*.52-Math.max(0,forward-fwd)*.8;
   if(score>bestScore){bestScore=score;best={p,base,pt,side,shift,baseMetrics:baseM,metrics:mt,gain:score-baseScore,quality};}
  }
  // Only apply a clearly safer route, not a cosmetic side-to-side wobble.
  if(!best||best.gain<.42)return null;
  return best;
 }
 Match.prototype.carrierAI=function(p,dt){
  const out=oldCarrierAI.apply(this,arguments);
  try{
   const choice=findCarryLane(this,p);
   if(choice){
    // Change only the destination for this carrier's existing short carry.
    // Keep target distance and speed in the same range; the movement integrator
    // and all ball/duel code remain authoritative.
    p.tgt=[choice.pt[0],choice.pt[1]];
    p._v92CarryLane={time:finite(this.time,0),side:choice.side,shift:choice.shift,gain:choice.gain};
    this._v92CarryLaneCount=(this._v92CarryLaneCount||0)+1;
   }
  }catch(e){console.warn('V92 AI carry-lane adjustment skipped',e);}
  return out;
 };
 window.__V92_FIND_CARRY_LANE=findCarryLane;
 window.__V92_PATCHED=true;
})();
