/* مسيرة نجم V39 — استجابة الحارس، التمركز التوقعي، والخطوات الجانبية */
(function(){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const finite=(v,d)=>Number.isFinite(v)?v:d;
 const hyp=(x,y)=>Math.hypot(x,y);
 const angleDelta=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

 if(typeof Match==='undefined'||!Match.prototype||window.__V39_GK_PATCHED)return;

 // 1) قراءة اللعب قبل اتخاذ خطوة الحارس: توقّع محدود لمسار حامل الكرة،
 // تنعيم نقطة التمركز فقط في الحالات الهادئة، وزيادة خفيفة للخطوات الجانبية.
 if(typeof Match.prototype.gkAI==='function'){
  const originalGKAI=Match.prototype.gkAI;
  Match.prototype.gkAI=function(p,dt){
   const result=originalGKAI.call(this,p,dt);
   try{
    if(!p||p.role!=='GK'||!p.team)return result;
    const b=this.ball,t=p.team,g=this.ownG(t),cy=(typeof CY!=='undefined'?CY:34),width=(typeof W!=='undefined'?W:68);
    const carrier=b&&b.owner&&b.owner!==p&&b.owner.team!==t?b.owner:null;
    const carrierGoalDist=carrier?hyp(carrier.x-g[0],carrier.y-g[1]):99;
    const closeLoose=!b.owner&&b&&this.inArea(t,b.x,b.y)&&hyp(p.x-b.x,p.y-b.y)<9;
    const urgent=!!(this.phase!=='play'||this.restartKind||this.pen||b.shot||p.diveT>0||p.rushOn||p.upT>0||b.target===p||b.owner===p||closeLoose||(carrier&&carrierGoalDist<8));
    if(urgent||!p.tgt||!Number.isFinite(p.tgt[0])||!Number.isFinite(p.tgt[1])){
      p._v39GKTarget=null;p._v39GKOwner=null;
      return result;
    }

    let tx=p.tgt[0],ty=p.tgt[1];
    // خطوة استباقية صغيرة أمام اتجاه المهاجم العرضي، من غير الخروج من منطقة التمركز.
    if(carrier&&carrierGoalDist<28){
      const ref=clamp(finite(p.st&&p.st.ref,60),20,99);
      const lead=.14+clamp((ref-50)/49,0,1)*.06;
      const futureY=clamp(finite(carrier.y,ty)+finite(carrier.vy,0)*lead,3,65);
      ty=clamp(ty+clamp((futureY-carrier.y)*.48,-.65,.65),cy-3.5,cy+3.5);
    }else if(!b.owner&&!b.shot&&!b.cross&&b.z<.8){
      const speed=hyp(finite(b.vx,0),finite(b.vy,0));
      if(speed>2){
       const lead=clamp(Math.abs(g[0]-b.x)/(speed+5),.025,.14);
       const futureY=clamp(b.y+b.vy*lead,3,width-3);
       ty=clamp(ty+clamp((futureY-b.y)*.30,-.5,.5),cy-3.5,cy+3.5);
      }
    }

    const owner=b.owner||null;
    const prev=p._v39GKTarget;
    const targetJump=prev&&hyp(tx-prev[0],ty-prev[1])>4.5;
    if(!prev||p._v39GKOwner!==owner||targetJump){
      p._v39GKTarget=[tx,ty];
    }else{
      const alpha=1-Math.exp(-Math.max(0,Math.min(.05,finite(dt,1/60)))*15);
      p._v39GKTarget[0]+= (tx-p._v39GKTarget[0])*alpha;
      p._v39GKTarget[1]+= (ty-p._v39GKTarget[1])*alpha;
    }
    p._v39GKOwner=owner;
    p.tgt=[p._v39GKTarget[0],p._v39GKTarget[1]];

    // استجابة جانبية أكثر حيوية؛ التقييمات العالية تساعد الحارس على الوصول أسرع.
    const lateralGap=Math.abs(p.tgt[1]-p.y);
    const ref=clamp(finite(p.st&&p.st.ref,60),20,99);
    const gpos=clamp(finite(p.st&&p.st.gpos,60),20,99);
    const speedFactor=clamp(.79+clamp(lateralGap/4,0,1)*.09+clamp((ref-50)/49,0,1)*.035+clamp((gpos-50)/49,0,1)*.025,.76,.94);
    p.spd=Math.max(finite(p.spd,0),finite(p.mse,p.ms||5.5)*speedFactor);
   }catch(e){console.warn('V39 goalkeeper tracking skipped',e);}
   return result;
  };
 }

 // 2) أثناء التحرك الجانبي، يظل صدر الحارس ووجهه باتجاه الكرة؛
 // هذا يفعّل حركات gkSideL/R الموجودة بالفعل بدل أن يلف جسمه ويجري بظهره للملعب.
 if(typeof Match.prototype.move==='function'){
  const originalMove=Match.prototype.move;
  Match.prototype.move=function(dt){
   const result=originalMove.call(this,dt);
   try{
    if(this.phase!=='play'||!this.ball||!Array.isArray(this.all))return result;
    const b=this.ball,step=Math.max(0,Math.min(.05,finite(dt,1/60)));
    for(const p of this.all){
     if(!p||p.role!=='GK'||p.off||p.diveT>0||p.slide>0||p.stun>.15||p.upT>0)continue;
     let lx,ly;
     if(b.owner===p){
      // عند امتلاك الكرة: يواجه الملعب، وليس خط المرمى.
      lx=p.x+(p.team&&p.team.dir||1)*10;ly=p.y+((typeof CY!=='undefined'?CY:34)-p.y)*.12;
     }else{
      const lead=(b.owner&&b.owner!==p)?0.06:0.035;
      lx=finite(b.x, p.x)+finite(b.vx,0)*lead;
      ly=finite(b.y, p.y)+finite(b.vy,0)*lead;
     }
     const dx=lx-p.x,dy=ly-p.y;
     if(hyp(dx,dy)<.25)continue;
     const wanted=Math.atan2(dy,dx),current=Math.atan2(finite(p.fy,0),finite(p.fx,1));
     const ref=clamp(finite(p.st&&p.st.ref,60),20,99);
     const turnRate=clamp(7.6+(ref-50)*.024,6.6,8.9);
     const next=current+clamp(angleDelta(wanted,current),-turnRate*step,turnRate*step);
     p.fx=Math.cos(next);p.fy=Math.sin(next);
    }
   }catch(e){console.warn('V39 goalkeeper facing skipped',e);}
   return result;
  };
 }

 window.__V39_GK_PATCHED=true;
 window.V39_BUILD='V39-GOALKEEPER';
})();
