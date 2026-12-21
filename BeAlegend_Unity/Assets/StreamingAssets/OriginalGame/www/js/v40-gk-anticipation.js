/* مسيرة نجم V40 — قراءة نية التسديد قبل خروج الكرة */
(function(){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 if(typeof Match==='undefined'||!Match.prototype||window.__V40_GK_EARLY_READ)return;
 const previous=Match.prototype.gkAI;
 if(typeof previous!=='function')return;
 Match.prototype.gkAI=function(p,dt){
  if(!p||p.role!=='GK'||!p.team)return previous.call(this,p,dt);
  const b=this.ball,t=p.team,g=this.ownG(t),cy=(typeof CY!=='undefined'?CY:34),half=(typeof GW!=='undefined'?GW/2:3.66);
  let shooter=null,crossY=null,shootETA=0;
  try{
   // أثناء حركة تجهيز التسديدة تكون الكرة ما زالت مع المهاجم، لكن نية التسديد واتجاهها معروفان.
   const q=b&&b.owner;
   if(this.phase==='play'&&!this.restartKind&&!this.pen&&!b.shot&&q&&q.team!==t&&q.role!=='GK'&&q.kType==='shot'&&q.pend&&q.pend.go&&q.stun<=0&&q.slide<=0){
    const P=q.pend,dx=finite(g[0],0)-finite(q.x,0),dir=finite(P.fx,0);
    const rayT=Math.abs(dir)>.05?dx/dir:-1;
    const dGoal=hyp(dx,finite(g[1],cy)-finite(q.y,cy));
    if(rayT>.05&&rayT<42&&dGoal<39){
     const y=finite(q.y,cy)+finite(P.fy,0)*rayT;
     if(Number.isFinite(y)&&Math.abs(y-cy)<half+1.9){
      shooter=q;crossY=y;shootETA=clamp(finite(q.windT,finite(P.dur,.15)),0,.65);
     }
    }
   }
   if(shooter){
    if(p._v40GKPrepShooter!==shooter||!Number.isFinite(p._v40GKPrepAt)){
     const elapsed=Math.max(0,finite(shooter.windD,finite(shooter.pend.dur,.15))-finite(shooter.windT,0));
     p._v40GKPrepShooter=shooter;
     p._v40GKPrepAt=this.time-elapsed;
     p._v40GKReactCredit=0;
    }
   }else if(b&&b.shot){
    if(b.shot.by&&p._v40GKPrepShooter===b.shot.by&&Number.isFinite(p._v40GKPrepAt)){
     // نحتسب زمن قراءة وضعية التسديد كجزء من زمن الاستجابة، من غير تغيير توقيت التسديدة أو سجلها.
     p._v40GKReactCredit=clamp(this.time-p._v40GKPrepAt,0,.14);
    }else{
     p._v40GKReactCredit=0;p._v40GKPrepShooter=null;p._v40GKPrepAt=null;
    }
   }else{
    p._v40GKReactCredit=0;
    if(!b||!b.owner||b.owner!==p._v40GKPrepShooter){p._v40GKPrepShooter=null;p._v40GKPrepAt=null;}
   }
  }catch(e){console.warn('V40 goalkeeper pre-shot read skipped',e);}

  const result=previous.call(this,p,dt);

  // خطوة تحضيرية صغيرة ناحية مسار التسديدة المتوقع؛ لا يوجد ارتماء قبل خروج الكرة.
  try{
   if(shooter&&crossY!=null&&this.phase==='play'&&!b.shot&&p.diveT<=0&&p.upT<=0&&p.stun<=0&&Array.isArray(p.tgt)){
    const ref=clamp(finite(p.st&&p.st.ref,60),20,99);
    const gpos=clamp(finite(p.st&&p.st.gpos,60),20,99);
    const skill=clamp(((ref-50)/110)+((gpos-50)/150),0,.55);
    const prep=clamp(.34+skill,.32,.58);
    const lane=clamp(crossY,cy-half+.45,cy+half-.45);
    const wanted=clamp(p.tgt[1]+(lane-p.tgt[1])*prep,cy-half+.35,cy+half-.35);
    p.tgt=[p.tgt[0],wanted];
    p.spd=Math.max(finite(p.spd,0),finite(p.mse,p.ms||5.5)*(.88+ref/900));
    p._v40GKPrepLane=lane;
    p._v40GKPrepUntil=this.time+shootETA+.08;
   }
   if(p.diveT>0){p._v40GKPrepCredit=0;p._v40GKPrepShooter=null;p._v40GKPrepAt=null;}
   if(b&&b.shot&&b.shot.by!==p._v40GKPrepShooter){p._v40GKPrepCredit=0;p._v40GKPrepShooter=null;p._v40GKPrepAt=null;}
  }catch(e){console.warn('V40 goalkeeper pre-position skipped',e);}
  return result;
 };
 window.__V40_GK_EARLY_READ=true;
 window.V40_BUILD='V40-GK-EARLY-READ';
})();
