/* مسيرة نجم V37 — مراوغة وسط محسوبة + دعم هجومي يبحث عن المساحة */
(function(){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const finite=(v,d)=>Number.isFinite(v)?v:d;

 // 1) لاعبو الوسط المهاريون: محاولة مراوغة عند وجود مدافع أمامهم وفي مدى مناسب.
 // تظل آلية skillMove الأصلية مسؤولة عن الحركة والنجاح والفشل واستهلاك اللياقة.
 try{
  if(typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.skillAI==='function'&&!Match.prototype._v37SkillPatch){
   const originalSkillAI=Match.prototype.skillAI;
   Match.prototype.skillAI=function(p,dt,bo){
    const result=originalSkillAI.call(this,p,dt,bo);
    try{
     const h=this.human;
     if(!p||p.role!=='MF'||bo!==p||this.phase!=='play'||this.restartKind||p.stun>0||p.slide>0||p.windT>0||p.kickT>0||p.pend||p.sklPend||(p.sklCd||0)>0)return result;
     if(h&&(p===h.ctrl||p===h.p2))return result;
     const drib=finite(p.st&&p.st.drib,60),stam=finite(p.stam,70);
     if(drib<72||stam<32)return result;
     const now=finite(this.time,0);
     if(now<finite(p._v37SkillTryAt,-1))return result;
     p._v37SkillTryAt=now+.42+Math.random()*.20;
     const q=this.skillTarget(p,2.8);
     if(!q)return result;
     const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy)||99;
     const front=(dx*finite(p.fx,1)+dy*finite(p.fy,0))/d;
     if(front<.35||d<1.15||d>2.8)return result;
     const chance=clamp(.18+(drib-72)*.009+(3.35-d)*.055-(100-stam)*.0018,.16,.43);
     if(Math.random()<chance)this.skillMove(p);
    }catch(e){console.warn('V37 midfield skill skipped',e);}
    return result;
   };
   Match.prototype._v37SkillPatch=true;
  }
 }catch(e){console.warn('V37 skill layer unavailable',e);}

 // 2) تحسين نقطة الدعم الهجومي: التحرك قطرياً إلى قناة أكثر فراغاً،
 // مع سقف مبني على خط التسلل. لا يغيّر الأدوار أو يختار لاعباً جديداً.
 function laneSpace(team,opp,p,x,y){
  let enemy=99,mate=99;
  for(const q of (opp&&opp.pl)||[]){
   if(!q||q.off||q.role==='GK')continue;
   enemy=Math.min(enemy,hyp(finite(q.x,x)-x,finite(q.y,y)-y));
  }
  for(const q of team.pl||[]){
   if(!q||q===p||q.off||q.role==='GK')continue;
   mate=Math.min(mate,hyp(finite(q.x,x)-x,finite(q.y,y)-y));
  }
  return Math.min(enemy,9)-Math.max(0,2.1-mate)*1.15;
 }
 function improveSupport(match,t,o){
  const b=match.ball,c=b&&b.owner;
  if(!t||!c||c.team!==t||match.phase!=='play'||match.restartKind||!Array.isArray(t.sup)||!t.sup.length)return;
  const ax=t.dir===1?c.x: (typeof L!=='undefined'?L-c.x:105-c.x);
  if(ax<58)return;
  const candidates=t.sup.filter(p=>p&&p.supT&&Array.isArray(p.supT)&&!p.off&&p.stun<=0&&p.slide<=0&&p.role!=='GK'&&!(match.human&&(p===match.human.ctrl||p===match.human.p2))&&(p.supRole==='run'||p.supRole==='box2'||(p.supRole==='box'&&p.role==='FW')));
  if(!candidates.length)return;
  let best=null,bestScore=-1e9;
  for(const p of candidates){
   const base=p.supT;
   const bx=finite(base[0],p.x),by=finite(base[1],p.y);
   const line=typeof match.offLine==='function'?match.offLine(t):Math.max(ax, (t.dir===1?bx:105-bx));
   const L0=typeof L!=='undefined'?L:105, W0=typeof W!=='undefined'?W:68;
   const maxAdv=Math.max(52.5,line-.85);
   const limitX=t.dir===1?maxAdv:L0-maxAdv;
   const baseAdv=t.dir===1?bx:L0-bx;
   const baseX=t.dir===1?Math.min(bx,limitX):Math.max(bx,limitX);
   const choices=[
    [baseX,by],
    [t.dir===1?Math.min(baseX+1.8,limitX):Math.max(baseX-1.8,limitX),by],
    [baseX,by-2.4],[baseX,by+2.4],
    [t.dir===1?Math.min(baseX+1.2,limitX):Math.max(baseX-1.2,limitX),by-2.2],
    [t.dir===1?Math.min(baseX+1.2,limitX):Math.max(baseX-1.2,limitX),by+2.2]
   ];
   let local=null,ls=-1e9;
   for(const pt of choices){
    const x=clamp(pt[0],2,L0-2),y=clamp(pt[1],2.5,W0-2.5);
    const score=laneSpace(t,o,p,x,y)-hyp(x-p.x,y-p.y)*.045;
    if(score>ls){ls=score;local=[x,y];}
   }
   const oldScore=laneSpace(t,o,p,baseX,by);
   if(local&&ls>oldScore+.42&&ls>bestScore){best={p,pt:local};bestScore=ls;}
  }
  if(best){
   const p=best.p;
   p._v37BaseSup=[finite(p.supT[0],p.x),finite(p.supT[1],p.y)];
   p.supT=best.pt;
   t._v37Applied=t._v37Applied||[];
   t._v37Applied.push(p);
  }
 }
 try{
  if(typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.tactic==='function'&&!Match.prototype._v37TacticPatch){
   const originalTactic=Match.prototype.tactic;
   Match.prototype.tactic=function(t,o,bx){
    // استعادة نقطة الدعم الأصلية قبل كل إعادة تقييم حتى لا يتراكم الإزاحة بمرور الوقت.
    if(t&&Array.isArray(t._v37Applied)){
     for(const p of t._v37Applied){if(p&&Array.isArray(p._v37BaseSup)){p.supT=p._v37BaseSup.slice();p._v37BaseSup=null;}}
     t._v37Applied=[];
    }
    const result=originalTactic.call(this,t,o,bx);
    try{improveSupport(this,t,o);}catch(e){console.warn('V37 support run skipped',e);}
    return result;
   };
   Match.prototype._v37TacticPatch=true;
  }
 }catch(e){console.warn('V37 support layer unavailable',e);}

 window.V37_BUILD='V37';
})();
