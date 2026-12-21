/* Masirat Najm V84 — smarter AI substitution choices.
   Uses the game's existing match-minute windows, five-sub limit, queueSub,
   substitution-window checks, and sub animation. It improves who leaves and
   which role-fit replacement enters; it does not bypass the match engine.
*/
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.aiSub==='function'&&typeof Match.prototype.queueSub==='function'&&
  typeof Match.prototype.liveR==='function'&&window.__V83_PATCHED===true;
 window.V84_BUILD=ready?'V84-SMART-AI-SUBSTITUTIONS':'V84-CORE-MISSING';
 window.__V84_SMART_SUBS=!!ready;
 if(!ready){console.warn('V84 smart substitutions not attached; verify V83 and script order.');return;}
 if(window.__V84_PATCHED)return;
 const oldAiSub=Match.prototype.aiSub;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function controlled(m,p){const h=m.human;return !!(h&&(p===h.ctrl||p===h.p2));}
 function roleAbility(p,role){
  const s=p&&p.st||{};const v=k=>Number.isFinite(s[k])?s[k]:55;
  if(role==='DF')return v('def')*.46+v('phys')*.25+v('pace')*.19+v('pass')*.10;
  if(role==='FW')return v('shot')*.42+v('drib')*.24+v('pace')*.24+v('pass')*.10;
  return v('pass')*.34+v('drib')*.27+v('pace')*.22+v('def')*.17;
 }
 function chooseSub(m,t){
  const h=m.human,mn=m.minute(),limit=mn>=78?82:mn>=68?74:66;
  const queued=m.subQ||[],usedOut=new Set(queued.map(q=>q.out)),usedIn=new Set(queued.map(q=>q.inp));
  const candidates=(t.pl||[]).filter(p=>p&&p.role!=='GK'&&!p.star&&!p.noSub&&!p.subbedIn&&!p.off&&
   !controlled(m,p)&&!usedOut.has(p)&&
   (p.stam<limit||(p.yc>0&&p.stam<86)|| (mn>=60&&m.liveR(p)<5.85)||(p.injT||0)>.5));
  let out=null,bestRisk=-1;
  for(const p of candidates){
   const form=Number.isFinite(m.liveR(p))?m.liveR(p):6;
   const fatigue=(100-clamp(p.stam||0,0,100))*.105;
   const booking=p.yc>1?13:p.yc>0?8:0;
   const injury=(p.injT||0)>.5?14:0;
   const formRisk=clamp((6.25-form)*4.4,-1.5,5.5);
   const lateRisk=mn>=76&&p.stam<80?1.2:0;
   const risk=fatigue+booking+injury+formRisk+lateRisk;
   if(risk>bestRisk){bestRisk=risk;out=p;}
  }
  if(!out||bestRisk<3.3)return null;
  let inp=null,bestFit=-1e9;
  for(const q of t.bench||[]){
   if(!q||q.off||q.subbed||usedIn.has(q))continue;
   const fit=roleAbility(q,out.role)+(q.role===out.role?9:0)+(q.nat===out.role?3:0)+clamp(q.stam||100,0,100)*.035;
   if(fit>bestFit){bestFit=fit;inp=q;}
  }
  return inp?{out,inp,risk:bestRisk,fit:bestFit}:null;
 }
 Match.prototype.aiSub=function(t){
  if(!t)return oldAiSub.apply(this,arguments);
  // Retain every original engine gate; the extension only changes the choice.
  if(this.benchWaiting&&t.idx===0)return oldAiSub.apply(this,arguments);
  if(t.subs>=5||!t.bench||!t.bench.length)return oldAiSub.apply(this,arguments);
  const h=this.human;
  if(h&&h.team===t.idx&&!h.lock&&this.manualSubs)return oldAiSub.apply(this,arguments);
  const mn=this.minute();
  if(t.subs>=(mn>=80?5:mn>=70?4:2))return oldAiSub.apply(this,arguments);
  try{
   const pick=chooseSub(this,t);
   if(!pick||(this.subQ||[]).some(q=>q.out===pick.out||q.inp===pick.inp))
    return oldAiSub.apply(this,arguments);
   if(this.queueSub(t,pick.out,pick.inp)){
    pick.out._v84SubRisk=pick.risk;
    pick.inp._v84SubFit=pick.fit;
    return;
   }
  }catch(e){console.warn('V84 smart substitution skipped; using original selection',e);}
  return oldAiSub.apply(this,arguments);
 };
 window.__V84_CHOOSE_SUB=chooseSub;
 window.__V84_PATCHED=true;
})();
