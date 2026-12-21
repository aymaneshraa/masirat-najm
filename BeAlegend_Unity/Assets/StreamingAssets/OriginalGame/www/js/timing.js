// A fixed 60 Hz simulation, independent of display refresh. Long suspension is
// intentionally discarded; visibilitychange pauses the match rather than catching up.
'use strict';
class MatchClock{
 constructor(){this.step=1/60;this.acc=0;this.match=null;this.steps=0;}
 advance(m,elapsed,tick){if(m!==this.match){this.match=m;this.acc=0;}if(!m||m.paused){this.acc=0;return 0;}this.acc+=Math.min(.2,Math.max(0,elapsed));let n=0;while(this.acc+1e-9>=this.step&&n<12){tick(this.step);this.acc-=this.step;n++;}this.steps=n;return clamp(this.acc/this.step,0,1);}
}
// Temporarily interpolate only visual positions. Physics, saves and event records
// keep the exact fixed-step state. Never interpolate across a teleport/stoppage.
/* (v214) وضع الرسم الآمن: لو اللعبة اتقفلت فجأة (كراش من درايفر كارت الشاشة) في أول ثواني الرسم ثلاثي الأبعاد، التشغيلة اللي بعدها بتفتح بلاعيبة بسيطة وأقل جودة وبدون antialias.
   مفتاح 'masiret-glrun' بيتحط قبل أول فريم 3D وبيتشال بعد 10 ثواني رسم شغالة أو لما اللعبة تروح الخلفية. لو لقيناه موجود عند التشغيل يبقى حصل كراش، فبنثبّت 'masiret-glsafe'.
   ده تعديل وقت التشغيل بس: مفيش حاجة بتتكتب في الحفظ أو الإعدادات، والموبايلات السليمة ما بتتغيرش. */
/* (v262) الوضع الآمن (لاعيبة بسيطة) بقى يدوي بس من الإعدادات. اتشال التثبيت التلقائي بعد كراش/قفل التطبيق. أي تثبيت تلقائي قديم بيتفك مرة واحدة. */
/* (v266) تلميح بس: لو اللعبة اتقفلت غير طبيعي في أول 10 ثواني رسم مرتين ورا بعض، بنقترح على اللاعب يقلل الجودة. مفيش أي تغيير تلقائي في الجودة. */
const CrashHint=(()=>{const K='masiret-hrun',C='masiret-hcnt';let armed=false,t=0,last=0,done=false,pending=false;
 const ls=(f)=>{try{return f(localStorage);}catch(e){return null;}};
 if(ls(l=>l.getItem(K))==='1'){const n=(parseInt(ls(l=>l.getItem(C))||'0',10)||0)+1;ls(l=>l.setItem(C,String(n)));if(n>=2){pending=true;ls(l=>l.removeItem(C));}}
 ls(l=>l.removeItem(K));
 const disarm=()=>{if(armed){ls(l=>l.removeItem(K));armed=false;last=0;}};
 try{document.addEventListener('visibilitychange',()=>{if(document.hidden)disarm();});addEventListener('pagehide',disarm);}catch(e){}
 return{get pending(){return pending;},ack(){pending=false;},tick(ts){if(done)return;if(!armed){armed=true;t=0;last=ts;ls(l=>l.setItem(K,'1'));return;}if(!last){last=ts;return;}t+=Math.min(.1,Math.max(0,(ts-last)/1000));last=ts;if(t>=10){done=true;ls(l=>l.removeItem(C));disarm();}}};})();
const SafeGL=(()=>{const S='masiret-glsafe',MAN='masiret-glman',MIG='masiret-glmig262';let on=false;
 const ls=(f)=>{try{return f(localStorage);}catch(e){return null;}};
 if(ls(l=>l.getItem(MIG))!=='1'){ls(l=>l.setItem(MIG,'1'));if(ls(l=>l.getItem(MAN))!=='1')ls(l=>{l.removeItem(S);});}
 ls(l=>{l.removeItem('masiret-glrun');l.removeItem('masiret-glcrash');});
 on=ls(l=>l.getItem(S)==='1')===true;
 return{get on(){return on;},get stored(){return ls(l=>l.getItem(S)==='1')===true;},set(v){if(v)ls(l=>{l.setItem(S,'1');l.setItem(MAN,'1');});else ls(l=>{l.removeItem(S);l.removeItem(MAN);});},tick(){},_reset(){ls(l=>{l.removeItem(S);l.removeItem(MAN);});on=false;}};})();
class RenderBudget{
 constructor(){this.level=2;this.mean=1/60;this.slow=0;this.fast=0;this.cool=2;this.setting=null;/* (v262) مفيش تخفيض تلقائي للموبايلات الضعيفة: الجودة العالية هي الأساس، والتغيير من الإعدادات بس. this.weak بيفضل false */this.weak=false;}
 /* (v262) مفيش اختيار تلقائي للجودة ولا تنزيل تلقائي: المستوى بيتحدد من الإعدادات بس (عالية افتراضياً) */
 tick(dt,setting,active){const before=this.level;let lv=setting>=2?2:setting===0?0:1;if(this.setting!==setting){this.drop=false;this.slowT=0;}this.setting=setting;
 /* (v302) مراقب زمن الفريم: لو الجودة العالية بطيئة (فريمات فوق 25 مللي لحوالي ثانيتين) تنزل للمتوسطة لحد آخر الجلسة. مش بيغيّر الإعداد المحفوظ */
 if(lv===2&&active&&!this.drop){if(dt>.025)this.slowT=(this.slowT||0)+dt;else this.slowT=Math.max(0,(this.slowT||0)-dt*.5);if(this.slowT>2)this.drop=true;}
 if(this.drop&&lv===2)lv=1;this.level=lv;return before!==this.level;}
 dpr(device){return Math.min(device||1,[1,1.25,1.75][this.level]);}
}
function rememberFrame(m){if(m.phase!=='play'){m._visualPrev=null;return;}m._visualPrev={phase:m.phase,owner:m.ball.owner,contact:m.contactSerial||0,ball:[m.ball.x,m.ball.y,m.ball.z],players:m.all.map(p=>[p,p.x,p.y])};}
function renderInterpolated(m,a,draw){const prev=m._visualPrev;if(!prev||m.phase!=='play'||prev.phase!==m.phase||prev.contact!==(m.contactSerial||0)){draw();return;}const restore=[];const lerp=(obj,k,v)=>{const now=obj[k];if(Math.abs(now-v)>3)return;restore.push([obj,k,now]);obj[k]=v+(now-v)*a;};try{for(const [p,x,y] of prev.players){lerp(p,'x',x);lerp(p,'y',y);}if(prev.owner===m.ball.owner){for(const [i,k] of ['x','y','z'].entries())lerp(m.ball,k,prev.ball[i]);}draw();}finally{for(const [o,k,v] of restore)o[k]=v;}}

// Screen-space stick -> pitch-space. Renderer publishes the unshaken camera basis.
function inputWorld(m){const c=m&&m.inputBasis||{rx:1,ry:0,ux:0,uy:1};return{x:Input.jx*c.rx-Input.jy*c.ux,y:Input.jx*c.ry-Input.jy*c.uy};}
