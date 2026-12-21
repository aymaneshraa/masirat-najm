/* Masirat Najm V66 — skill-linked Step-over, Body feint and Elastico.
   Reuses the existing authored clips and skill button directions. Adds Body feint
   as an unlockable/equippable move and scales execution only from relevant player
   attributes. No input remap, ball impulse, foul rule, or possession rule changes. */
(function(){
 'use strict';
 const ready=typeof Match!=='undefined'&&Match.prototype&&
  typeof Match.prototype.skillMove==='function'&&
  typeof Match.prototype.skillPick==='function'&&
  typeof Match.prototype.skillChanceOf==='function'&&
  typeof SKL_LIST==='object'&&typeof SKL_MV==='object';
 window.V66_BUILD=ready?'V66-SKILL-LINKED-DRIBBLE-MOVES':'V66-CORE-MISSING';
 window.__V66_SKILL_LINKED_DRIBBLE_MOVES=!!ready;
 if(!ready){console.warn('V66 skill dribble moves not attached; verify core.js and script order.');return;}
 if(window.__V66_SKILL_DRIBBLE_PATCHED)return;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const norm=v=>clamp((finite(v,55)-30)/70,0,1);

 // Body feint uses the existing feintR/feintL Mixamo clips in skel.js.
 // It becomes available at skill level 2 for the career player and 4 for AI.
 if(!SKL_LIST.fe)SKL_LIST.fe={hu:2,ai:4};
 if(!SKL_MV.fe)SKL_MV.fe={d:.64,stun:.62,pen:.035,lat:2.15,b:'خداع الجسم!'};
 if(typeof SKL_N!=='undefined'&&SKL_N&&!SKL_N.fe)SKL_N.fe='خداع الجسم';

 function moveQuality(match,p,mv){
  const st=p&&p.st||{};
  const dr=norm(st.drib),pace=norm(st.pace),phys=norm(st.phys);
  const agi=(dr+pace)*.5,bal=(dr+phys)*.5;
  let skl=0;
  try{skl=clamp(finite(match.skillLvlOf(p),0)/10,0,1);}catch(e){}
  let q=.5;
  switch(mv){
   case 'so': q=.56*dr+.27*agi+.17*skl;break;
   case 'st2':q=.50*dr+.31*agi+.19*skl;break;
   case 'fe':q=.42*dr+.42*agi+.16*skl;break;
   case 'el':q=.66*dr+.22*agi+.12*skl;break;
   case 'rl':q=.42*dr+.34*agi+.12*bal+.12*skl;break;
   case 'dg':case 'db':q=.58*dr+.18*agi+.14*bal+.10*skl;break;
   case 'lt':q=.50*dr+.24*agi+.14*bal+.12*skl;break;
   case 'rb':q=.43*dr+.20*agi+.20*bal+.17*skl;break;
  }
  return clamp(q,0,1);
 }

 // Context-aware Body feint: most useful when a defender approaches from a lane
 // offset rather than directly head-on. Directional inputs remain unchanged.
 const oldPick=Match.prototype.skillPick;
 Match.prototype.skillPick=function(c,q){
  const picked=oldPick.apply(this,arguments);
  if(!c||!q||!this.skillOpen(c,'fe'))return picked;
  const dx=finite(q.x,0)-finite(c.x,0),dy=finite(q.y,0)-finite(c.y,0),d=Math.hypot(dx,dy)||99;
  if(d<1.05||d>3.25)return picked;
  const sp=Math.hypot(finite(c.vx,0),finite(c.vy,0));
  if(sp<1.55)return picked;
  const forward=(dx*finite(c.fx,1)+dy*finite(c.fy,0))/d;
  const lateral=Math.abs(dx*(-finite(c.fy,0))+dy*finite(c.fx,1))/d;
  if(forward<.12||lateral<.22)return picked;
  const quality=moveQuality(this,c,'fe');
  const chance=clamp(.24+(lateral-.22)*.48+(quality-.5)*.16, .18,.62);
  if(Math.random()<chance){c.skLast='fe';return 'fe';}
  return picked;
 };

 // Stat-sensitive execution quality. The existing skill level still controls
 // unlocks and the main chance; relevant technical/athletic stats add a modest
 // move-specific adjustment rather than making any move guaranteed.
 const oldChance=Match.prototype.skillChanceOf;
 Match.prototype.skillChanceOf=function(p){
  const base=oldChance.apply(this,arguments);
  if(!p||!p._v66SkillEval)return base;
  const mv=p._v66EvalMove||p.skLast||'so';
  const quality=moveQuality(this,p,mv);
  return clamp(base+(quality-.52)*.10,.48,.94);
 };

 // Mark the actual move selected by the original skill system. This works for
 // both the human button and AI calls, including no-defender solo skill moves.
 const oldMove=Match.prototype.skillMove;
 Match.prototype.skillMove=function(c,dk){
  if(!c)return oldMove.apply(this,arguments);
  const prevT=finite(c.skT,0),prevK=c.skK;
  if(prevT<=0)c._v66EvalMove=null;
  c._v66SkillEval=true;
  try{oldMove.apply(this,arguments);}
  finally{c._v66SkillEval=false;}
  if(c.skT>0&&(prevT<=0||c.skK!==prevK)){
   const mv=c.skK||c.skLast||'so',quality=moveQuality(this,c,mv);
   c._v66EvalMove=mv;
   c._v66MoveQuality=quality;
   c._v66MoveScale=clamp(.94+quality*.10,.94,1.04);
  }else if(!(c.skT>0)){
   c._v66EvalMove=null;c._v66MoveQuality=null;c._v66MoveScale=1;
  }
 };

 // Scale only the lateral displacement already produced by skillTick. The
 // core still owns the move timer, target, ball pickup, cooldown and duel result.
 const oldTick=Match.prototype.skillTick;
 Match.prototype.skillTick=function(p,dt,bo){
  if(!p)return oldTick.apply(this,arguments);
  const x=finite(p.x,0),y=finite(p.y,0),active=finite(p.skT,0)>0&&!!p._v66EvalMove&&p.skK===p._v66EvalMove;
  const scale=active?clamp(finite(p._v66MoveScale,1),.94,1.04):1;
  const result=oldTick.apply(this,arguments);
  if(active&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&scale!==1){
   p.x=x+(p.x-x)*scale;p.y=y+(p.y-y)*scale;
  }
  if(!(p.skT>0)){p._v66EvalMove=null;p._v66MoveQuality=null;p._v66MoveScale=1;}
  return result;
 };

 window.__V66_MOVE_QUALITY=moveQuality;
 window.__V66_SKILL_DRIBBLE_PATCHED=true;
})();
