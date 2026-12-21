/* مسيرة نجم V38 — لمسة أولى متكيفة + استجابة جسدية خفيفة للاستلام والالتحام */
(function(){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const hyp=(x,y)=>Math.hypot(x,y);
 const finite=(v,d)=>Number.isFinite(v)?v:d;

 // 1) ضبط نافذة تهدئة الكرة بعد الاستلام وفق مهارة اللاعب وسرعة الكرة والضغط.
 // لا يغيّر قرار take أو احتمالات اللمسة التقيلة؛ يضبط فقط انتقال الكرة بعد الاستلام النظيف.
 try{
  if(typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.firstTouch==='function'&&!Match.prototype._v38FirstTouchPatch){
   const originalFirstTouch=Match.prototype.firstTouch;
   Match.prototype.firstTouch=function(p,wasT){
    const b=this.ball;
    const incomingSpeed=b?hyp(finite(b.vx,0),finite(b.vy,0)):0;
    const ix=b&&incomingSpeed>.01?b.vx/incomingSpeed:finite(p&&p.fx,1);
    const iy=b&&incomingSpeed>.01?b.vy/incomingSpeed:finite(p&&p.fy,0);
    let nearest=99;
    if(p&&p.team&&Array.isArray(p.team.pl)){
     const opp=this.other(p.team);
     for(const q of (opp&&opp.pl)||[]){
      if(!q||q.off||!Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
      nearest=Math.min(nearest,hyp(q.x-p.x,q.y-p.y));
     }
    }
    const result=originalFirstTouch.call(this,p,wasT);
    try{
     if(!p||!b||b.inHands||this.restartKind||this.phase!=='play')return result;
     const stats=p.st||{};
     const drib=finite(stats.drib,60),bal=finite(stats.bal,60),agi=finite(stats.agi,60);
     const skill=clamp(drib*.55+bal*.25+agi*.20,35,99);
     const quality=clamp((skill-48)/48,0,1);
     const speedLoad=clamp((incomingSpeed-8)/17,0,1);
     const pressureLoad=clamp((3.2-nearest)/3.2,0,1);
     const fx=finite(p.fx,1),fy=finite(p.fy,0);
     const facing=hyp(fx,fy)||1;
     const alignment=clamp((ix*fx+iy*fy)/facing,-1,1);
     const turnLoad=clamp((1-alignment)*.5,0,1);
     const side=clamp((fx*iy-fy*ix)/facing,-1,1);
     if(b.owner===p&&b.z<=.25&&Number.isFinite(p.rcvT)){
      const adjusted=p.rcvT + speedLoad*.024 + pressureLoad*.018 + turnLoad*.012 - quality*.035;
      p.rcvT=clamp(adjusted,.17,.31);
     }
     // مؤثر بصري فقط: كتف/جذع يستقبل اتجاه الكرة ثم يرجع لوضعه خلال جزء من الثانية.
     if(b.owner===p||b.last===p){
      p._v38TouchUntil=finite(this.time,0)+.34;
      p._v38TouchSide=side;
      p._v38TouchForward=alignment;
      p._v38TouchLean=clamp(.12+speedLoad*.18+pressureLoad*.12+turnLoad*.10-quality*.12,.025,.42);
     }
    }catch(e){console.warn('V38 first-touch adaptation skipped',e);}
    return result;
   };
   Match.prototype._v38FirstTouchPatch=true;
  }
 }catch(e){console.warn('V38 first-touch layer unavailable',e);}

 // 2) استجابة توازن قصيرة للطرفين عند الالتحام. نتيجة الالتحام الأصلية لا تتغير.
 try{
  if(typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.shoulder==='function'&&!Match.prototype._v38ShoulderPatch){
   const originalShoulder=Match.prototype.shoulder;
   Match.prototype.shoulder=function(ch,own,cv){
    const result=originalShoulder.call(this,ch,own,cv);
    if(result==='held'||result==='won'||result==='foul'){
     const amp=clamp(.16+Math.max(0,finite(cv,0))*.045,.16,.34);
     const until=finite(this.time,0)+.32;
     for(const p of [ch,own])if(p){
      p._v38DuelUntil=until;
      p._v38DuelLean=amp;
      p._v38DuelSide=p===ch?1:-1;
     }
    }
    return result;
   };
   Match.prototype._v38ShoulderPatch=true;
  }
 }catch(e){console.warn('V38 shoulder response unavailable',e);}

 window.V38_BUILD='V38';
})();
