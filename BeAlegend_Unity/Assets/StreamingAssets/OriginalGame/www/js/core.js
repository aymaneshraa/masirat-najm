'use strict';
// Shared free-flight integrator. Prediction never touches the live ball or plays effects.
function flightForces(b,dt){
  // Magnus: لفّة جانبية بتقوّس الكورة، لفّة لقدّام بتنزّلها، لفّة لورا بتطيّرها
  {const v=hyp(b.vx,b.vy);if((b.sw||b.tw)&&v>.5&&(b.z>.05||b.vz>.5)){const lx=-b.vy/v,ly=b.vx/v;b.vx+=lx*KMAG*(b.sw||0)*v*dt;b.vy+=ly*KMAG*(b.sw||0)*v*dt;b.vz-=KMAG*(b.tw||0)*v*dt;const dk=Math.exp(-dt*.22);b.sw*=dk;b.tw*=dk;}
   else if(b.z<=.05){b.sw=(b.sw||0)*Math.exp(-dt*4);b.tw=(b.tw||0)*Math.exp(-dt*3);}}
  if(b.cx||b.cy){if(b.z>.05||b.vz>.5){b.vx+=b.cx*dt;b.vy+=b.cy*dt;}else{b.cx=b.cy=0;}}
}
let PHYS=0;/* v216: فيزيا الكورة الواقعية (وضع الواقعية فقط): مقاومة هوا تربيعية + إبطاء على النجيلة */
function flightAdvance(b,dt,rain,effects=false){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vz-=9.8*dt;
  // ارتداد من الأرض: النجيلة بتمتص جزء من السرعة، واللفّة بتغيّر الارتداد (لقدّام = بتجري، لورا = بتقف)
  if(b.z<=0){b.z=0;if(b.vz<-1.6){const iv=-b.vz;b.vz=iv*(iv>7?.56:.62)*(rain?.85:1);const tw=b.tw||0;const fr=clamp(.9+tw*.006,.7,1.05)*(rain?1.02:1);b.vx*=fr;b.vy*=fr;b.tw=tw*.45;b.sw=(b.sw||0)*.5;if(effects&&iv>4){SFX.bounce&&SFX.bounce(iv/14);b.skidN=(b.skidN||0)+1;/* v346: علامة ارتداد قوي للمؤثرات */}}else b.vz=0;}
  if(PHYS&&(b.z<.05?PHYS&1:PHYS&2)){const v=hyp(b.vx,b.vy);if(v>0){let nv;if(b.z<.05)nv=Math.max(0,v-(.3+(rain?.56:.4)*v)*dt);else{/* مقاومة تربيعية، معامل السحب 0.45 للبطيء ينزل لـ 0.17 فوق 20 م/ث */const cd=clamp(.45-(v-10)*.028,.17,.45);nv=Math.max(0,v-(typeof AIRK!=='undefined'?AIRK:.040)*cd*v*v*dt);/* (v355) معامل مقاومة الهوا الحقيقي: ½ρA/m = ½×1.2×0.038/0.43 ≈ 0.053 (كان 0.035 = ثلثين الحقيقي، فالكورة السريعة كانت بتفقد نص السرعة اللي المفروض تفقدها) */}b.vx*=nv/v;b.vy*=nv/v;}b.spin+=hyp(b.vx,b.vy)*dt*3;}
  else{const k=b.z<.05?(rain?.62:.85):.1;const f=Math.exp(-k*dt);b.vx*=f;b.vy*=f;if(b.z<.05){const v=hyp(b.vx,b.vy);if(v>0){const nv=Math.max(0,v-.22*dt);b.vx*=nv/v;b.vy*=nv/v;}}b.spin+=hyp(b.vx,b.vy)*dt*3;}
}
// كن أسطورة — الثوابت، الصوت، التحكم، ومحرك الماتش (فيزيا، ذكاء اصطناعي، فاولات، إعادة)
/* ================= CONSTANTS ================= */
const L=105,W=68,GW=7.32,GH=2.44,CX=L/2,CY=W/2;
// فيزيا الكورة: Magnus (الكورة بتلف حوالين نفسها → قوة جانبية/لتحت/لفوق)
const KMAG=.0055,BR=.11;
// مدى التدخل الواقف: نفس الرقم في قرار الكمبيوتر وفي تنفيذ التدخل (كان القرار 1.3 م والتنفيذ 1.25 م)
const TKR=1.25;
// (contact) أنصاف أقطار الاستلام (م): المستلم المقصود، غيره، الكورة البطيئة، الكورة فوق 0.5 م
const RR_T=.85,RR_O=.75,RR_S=1,RR_H=.7;window.CONTACT_RR={T:RR_T,O:RR_O,S:RR_S,H:RR_H};// skel.js بيستخدمها عشان يعرف الكورة هتتلمس فين
// (contact) الرأسية: مدى الراس أفقياً ورأسياً (للمقصود / لغيره)، ونافذة وقت القفزة قبل وصول الكورة وأبعد مسافة للقفز
const HD_T=.8,HD_O=.8,HZ_T=.45,HZ_O=.45,HP_T0=.15,HP_T1=.35,HP_D=1.2;
// التدخل الواقف بياخد وقت: الرجل بتوصل للكورة بعد TKL ثانية من بداية الحركة، والنتيجة بتتحسب ساعتها
const TKL=.16;
const R=(a,b)=>a+Math.random()*(b-a);
const RI=(a,b)=>Math.floor(R(a,b+1));
const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const hyp=Math.hypot;
const pick=a=>a[Math.floor(Math.random()*a.length)];
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// طول الدورة (خطوتين) بالمتر عند كل سرعة — متقاس من حركات الموديل نفسها عشان الرجل ما تتزحلقش على الأرض
const STRIDE=[[0,1.5],[1.2,2.07],[1.6,3.0],[2.5,4.1],[3.6,4.4],[4.6,3.0],[6.6,3.15],[8,3.5],[10,3.8]];
function strideLen(sp){for(let i=1;i<STRIDE.length;i++){if(sp<=STRIDE[i][0]){const a=STRIDE[i-1],b=STRIDE[i],t=(sp-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t;}}return 5.8;}
/* (motion) مرحلة الخطوة اللي بتترسم (p.animV) منفصلة عن مرحلة اللعب (p.anim، اللي لمسات المراوغة متزامنة معاها وفضلت زي ما هي): طول الخطوة الحقيقي
   لحركات Mixamo اتقاس (tools/testlab/motion/stride_calib.js): الجري السريع والسبرنت 2.4 م لكل دورة مش 3.0–3.8، والمشي البطيء 0.66–1.24 م مش 1.5–2.07،
   فالرجل اللي على الأرض كانت بتتزحلق لقدّام 1–3 م/ث في الجري و0.4 م/ث في المشي. من 7 م/ث الإيقاع ماينفعش يعدّي ~2.8 دورة/ث فالفرق الباقي بيغطيه تثبيت الرجل */
const STRIDE_V=[[0,.5],[.6,.66],[1.0,1.05],[1.4,1.28],[1.8,1.45],[2.2,1.66],[2.6,1.70],[3.0,1.78],[3.4,1.85],[3.8,1.90],[4.2,1.88],[4.6,2.34],[5.0,2.55],[5.6,2.69],[6.2,2.72],[6.8,2.72],[7.4,2.72],[8.0,2.88],[10,3.65]];
function strideLenV(sp){for(let i=1;i<STRIDE_V.length;i++){if(sp<=STRIDE_V[i][0]){const a=STRIDE_V[i-1],b=STRIDE_V[i],t=(sp-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t;}}return 3.57;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay;const l2=dx*dx+dy*dy||1;let t=((px-ax)*dx+(py-ay)*dy)/l2;t=clamp(t,0,1);return hyp(px-(ax+t*dx),py-(ay+t*dy));}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

const SKINS=['#F1C27D','#E0AC69','#C68642','#8D5524','#5C3A21'];
const HAIRS=['#1B1B1B','#3B2314','#6B4423','#C9A26B','#8A8A8A'];
const F433=[{r:'GK',x:4,y:34},{r:'DF',x:18,y:58},{r:'DF',x:16,y:42},{r:'DF',x:16,y:26},{r:'DF',x:18,y:10},{r:'MF',x:34,y:50},{r:'MF',x:30,y:34},{r:'MF',x:36,y:18},{r:'FW',x:50,y:56},{r:'FW',x:52,y:34},{r:'FW',x:50,y:12}];
/* (v417k، عمر 8:00) أربع تشكيلات للماتش السريع بس — المسيرة تفضل 4-3-3. نفس إحداثيات الملعب (105×68) وكل خانة دورها GK/DF/MF/FW */
const F442=[{r:'GK',x:4,y:34},{r:'DF',x:18,y:58},{r:'DF',x:16,y:42},{r:'DF',x:16,y:26},{r:'DF',x:18,y:10},{r:'MF',x:34,y:58},{r:'MF',x:32,y:42},{r:'MF',x:32,y:26},{r:'MF',x:34,y:10},{r:'FW',x:50,y:44},{r:'FW',x:50,y:24}];
const F352=[{r:'GK',x:4,y:34},{r:'DF',x:16,y:50},{r:'DF',x:14,y:34},{r:'DF',x:16,y:18},{r:'MF',x:30,y:62},{r:'MF',x:34,y:46},{r:'MF',x:32,y:34},{r:'MF',x:34,y:22},{r:'MF',x:30,y:6},{r:'FW',x:50,y:44},{r:'FW',x:50,y:24}];
const F4231=[{r:'GK',x:4,y:34},{r:'DF',x:18,y:58},{r:'DF',x:16,y:42},{r:'DF',x:16,y:26},{r:'DF',x:18,y:10},{r:'MF',x:30,y:44},{r:'MF',x:30,y:24},{r:'MF',x:44,y:58},{r:'MF',x:46,y:34},{r:'MF',x:44,y:10},{r:'FW',x:56,y:34}];
const FORMS={ '433':F433, '442':F442, '352':F352, '4231':F4231 };
const FORM_XI={ '433':{DF:4,MF:3,FW:3}, '442':{DF:4,MF:4,FW:2}, '352':{DF:3,MF:5,FW:2}, '4231':{DF:4,MF:5,FW:1} };
const NUMS=[1,3,5,4,2,8,6,14,11,9,7];

/* ================= AUDIO ================= */
const SFX={ctx:null,on:true,crowdOn:true,crowdG:null,init(){if(this.ctx)return;try{this.ctx=new(window.AudioContext||window.webkitAudioContext)();const len=this.ctx.sampleRate*2,buf=this.ctx.createBuffer(1,len,this.ctx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;this.noise=buf;const src=this.ctx.createBufferSource();src.buffer=buf;src.loop=true;const bp=this.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=650;bp.Q.value=.5;const g=this.ctx.createGain();g.gain.value=0;src.connect(bp);bp.connect(g);const dk=this.ctx.createGain();dk.gain.value=1;g.connect(dk);this.plug(dk);this.duckG=dk;src.start();this.crowdG=g;}catch(e){this.ctx=null;}},
 crowd(v,t){if(!this.ctx||!this.crowdG)return;try{this.crowdG.gain.setTargetAtTime(this.on&&this.crowdOn?v:0,this.ctx.currentTime,t||.4);}catch(e){}},
 /* تحميل الهدف: أي عقدة صوت بتوصل للسبيكر، ولو في تسجيل شغال بتوصل كمان لحنفية التسجيل (MediaStreamDestination أو AudioWorklet) */
 plug(n){if(!this.ctx)return;(this.nodes=this.nodes||[]).push(n);try{n.connect(this.ctx.destination);}catch(e){}for(const t of(this.taps||[])){try{n.connect(t);}catch(e){}}},
 addTap(t){(this.taps=this.taps||[]).push(t);for(const n of(this.nodes||[])){try{n.connect(t);}catch(e){}}return t},
 recTap(){if(!this.ctx)return null;try{if(!this.recD)this.recD=this.addTap(this.ctx.createMediaStreamDestination());return this.recD.stream;}catch(e){return null;}},
 /* (v181) عينات صوت حرة (CC0): صفارة وهتاف جمهور. بتشتغل على الجودة العالية بس (renderBudget.level>=2)، بتتحمّل وتتفك مرة واحدة أول ماتتطلب، ولو فشل أي شيء بنرجع للصوت المولّد زي ما كان */
 samp:{},sampQ(){try{return !!(this.ctx&&this.on&&typeof renderBudget!=='undefined'&&renderBudget.level>=2);}catch(e){return false;}},
 loadS(k){if(!this.ctx||this.samp[k]!==undefined)return;this.samp[k]=null;try{fetch('audio/'+k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,no)=>{const pr=this.ctx.decodeAudioData(b,ok,no);if(pr&&pr.catch)pr.catch(no);})).then(d=>{this.samp[k]=d;}).catch(()=>{});}catch(e){}},
 warm(){if(!this.sampQ())return;for(const k of['whistle-long','whistle-double','whistle-trill','crowd-goal','crowd-near','crowd-chant'])this.loadS(k);},
 playS(k,v,dl){if(!this.sampQ())return false;const d=this.samp[k];if(!d){this.loadS(k);return false;}try{const c=this.ctx,src=c.createBufferSource(),g=c.createGain();src.buffer=d;g.gain.value=v;src.connect(g);this.plug(g);src.start(c.currentTime+(dl||0));return true;}catch(e){return false;}},
 whistle(n){if(!this.ctx||!this.on)return;if(this.sampQ()){const k=(n||1)>=3?'whistle-trill':'whistle-long';if(this.samp[k]){if((n||1)===2)this.playS('whistle-double',.5,0),this.playS('whistle-long',.5,.5);else this.playS(k,.5,0);return;}this.loadS(k);}try{const c=this.ctx,now=c.currentTime;for(let k=0;k<(n||1);k++){const t0=now+k*0.38,dur=k===(n||1)-1&&n>1?0.7:0.28;const o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='square';o.frequency.value=2300;l.frequency.value=28;lg.gain.value=90;l.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.05,t0+.02);g.gain.setValueAtTime(.05,t0+dur-.05);g.gain.linearRampToValueAtTime(0,t0+dur);o.connect(g);this.plug(g);o.start(t0);l.start(t0);o.stop(t0+dur+.05);l.stop(t0+dur+.05);}}catch(e){}},
 kick(p){if(!this.ctx||!this.on)return;try{const c=this.ctx,t=c.currentTime;const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);g.gain.setValueAtTime(.25*clamp(p,.2,1),t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);this.plug(g);o.start(t);o.stop(t+.16);const s=c.createBufferSource();s.buffer=this.noise;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=1200;const g2=c.createGain();g2.gain.setValueAtTime(.18*clamp(p,.2,1),t);g2.gain.exponentialRampToValueAtTime(.001,t+.05);s.connect(f);f.connect(g2);this.plug(g2);s.start(t,Math.random());s.stop(t+.06);}catch(e){}},
 roar(){if(this.crowdOn){if(this.playS('crowd-goal',.55,0)&&Math.random()<.35)this.playS('crowd-chant',.4,1.6);}this.crowd(.42,.15);setTimeout(()=>this.crowd(.07,1.2),2600);},
 ooh(){{const nw=performance.now();if(this.crowdOn&&nw-(this._oohT||-1e9)>7000&&this.playS('crowd-near',.35,0))this._oohT=nw;}this.crowd(.22,.1);setTimeout(()=>this.crowd(.07,.8),900);},
 rain(on){if(!this.ctx)return;try{if(!this.rainG){const src=this.ctx.createBufferSource();src.buffer=this.noise;src.loop=true;const hp=this.ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=2500;const g=this.ctx.createGain();g.gain.value=0;src.connect(hp);hp.connect(g);this.plug(g);src.start();this.rainG=g;}this.rainG.gain.setTargetAtTime(0,this.ctx.currentTime,.5);}catch(e){}},
 chant(){if(!this.ctx||!this.on||!this.crowdOn)return;try{const c=this.ctx,t=c.currentTime;[0,.45,.9,1.6].forEach((d,i)=>{const s=c.createBufferSource();s.buffer=this.noise;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=380+i*40;f.Q.value=3;const g=c.createGain();g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.12,t+d+.06);g.gain.exponentialRampToValueAtTime(.001,t+d+.38);s.connect(f);f.connect(g);this.plug(g);s.start(t+d,Math.random());s.stop(t+d+.4);});}catch(e){}}
};
function vib(n){/* Vibration disabled at the player's request. */}

/* ================= INPUT ================= */
const Input={jx:0,jy:0,sprint:false,q:{},hold:{},keys:{},joy:null,
 push(n){this.q[n]=true;},take(n){if(this.q[n]){this.q[n]=false;return true;}return false;},clear(){this.q={};this.hold={};this.xcPow=null;this.mdir=null;this.jx=this.jy=0;this.sprint=false;this.joy=null;try{const k=document.getElementById('joyKnob');if(k)k.style.transform='';}catch(e){}},
 down(b){this.hold[b]=true;this.push(b+'d');},up(b){this.hold[b]=false;this.push(b+'u');}};
// (v131 A0) الماتش بيتحسب بخطوة ثابتة 1/60 ث مهما كان معدل الفريمات (زي الـ Test Lab بالظبط). قبل كده الموبايل كان بيعمل خطوة واحدة
// في كل فريم بـ dt لحد 33 مللي ث: فريمات 50–66 مللي ث (كتير على الموبايل) كانت بتضيّع وقت من الماتش (19% في فيديو اللعب) والحركة
// بتتقطّع، والفيزيا بتشتغل بخطوة 1/30 اللي عمرها ما اتختبرت (الكورة بتنط أكتر من 20 سم لحظة الاستلام في 67% من المرات).
// S = حالة اللوب (acc = الوقت المتراكم). أقصى 6 خطوات في الفريم (0.1 ث) عشان ما يحصلش تراكم لو الجهاز علّق
const SIM_DT=1/60;
/* (v409، عمر 6:21) معامل التسارع: كان اللاعب بيوصل أقصى سرعة في ~0.33 ث فمكانش بيحس بالتسارع. 0.55 = نفس التسارع لكل اللاعبين (البشري والـAI) متضروب في 0.55، فالفرق النسبي بينهم زي ما هو بالظبط */
const ACC_K=0.55;
/* (v249) حركات المراوغة الجديدة بقت جزء من المهارات: نفس القاعدة — نجحت تعدّي المدافع، فشلت المدافع ياخد الكورة */
const FK_STAR_D=30;/* (v351، عمر 2 ديسمبر) النجم بياخد الضربات الحرة القريبة من منطقة جزاء الخصم بس: لحد 30 م من منتصف المرمى (خط الـ18 على 16.5 م). غير كده أقرب لاعب بياخدها */
const SKL_LIST={so:{hu:0,ai:0},rl:{hu:0,ai:3},dg:{hu:0,ai:4},st2:{hu:0,ai:3},el:{hu:1,ai:4},db:{hu:2,ai:4},lt:{hu:3,ai:5},rb:{hu:4,ai:6}};/* (v351) مستوى فتح كل مهارة */
const SKL_MV={so:{d:.55,stun:.5,pen:0,b:'عدّى المدافع!'},rl:{d:.75,stun:.7,pen:.04,b:'روليت!'},dg:{d:.8,stun:.75,pen:.03,b:'سحب الكورة!'},
 st2:{d:1.3,stun:.6,pen:.05,lat:2.2,b:'ستيب أوفر مزدوج!'},el:{d:1.1,stun:.75,pen:.06,lat:2.6,b:'إلاستيكو!'},
 rb:{d:1.2,stun:.9,pen:.12,lat:1.2,b:'رينبو فليك!'},db:{d:1.17,stun:.8,pen:.04,lat:.9,b:'سحب ولف!'},
 lt:{d:.93,stun:.8,pen:.04,lat:1.5,b:'لفة كرويف!'}};
/* (v250) سبب رفض زرار المهارة — عشان الضغطة ما تعدّيش من غير ما يبان له حاجة */
const SKL_WHY={ball:'الكورة مش معاك',hand:'الكورة في إيد الحارس',phase:'مش وقته',busy:'مش قادر دلوقتي',far:'قرّب الكورة من رجلك',nodef:'مفيش مدافع قدامك',cd:'استنى شوية',run:'المهارة شغالة'};
/* (recovery) زمن الفريم بيتقرّب لأقرب مضاعف لـ 1/60 لو قريب منه بأقل من 4 م.ث: توقيتات requestAnimationFrame في الـ WebView بتتقرّب لـ 0.1 م.ث فالفريم بييجي 16.6 أو 16.7
   بدل 16.667، والتراكم كان بيدّي نمط 1،0،2 خطوة (ثلث الفريمات من غير أي خطوة وثلثها خطوتين). الملعب كله كان بيقف فريم ويتنطّ فريم والكاميرا (بالوقت الحقيقي) ماشية:
   الكورة على الشاشة بترجع لورا وبعدين لقدّام. الكمية الكلية للوقت مابتتغيرش (متوسط الفريم هو نفسه) */
/* الرسم بين الخطوتين بيتشغل بس لو الشاشة أسرع من ~70 هرتز (متوسط زمن الفريم < 14 م.ث): على شاشة 60 هرتز كل فريم = خطوة بالظبط بعد التقريب، فالرسم المباشر ملوش تأخير */
function simAdvance(m,raw,S){raw=Math.min(Math.max(raw||0,0),.1);if(raw>0&&raw<.05){S.avgDt=S.avgDt?S.avgDt*.95+raw*.05:raw;if(S.auto){if(S.lerp&&S.avgDt>.0155)S.lerp=false;else if(!S.lerp&&S.avgDt<.014)S.lerp=true;}}
 const tol=Math.abs((S.avgDt||SIM_DT)-SIM_DT)<.001?.004:0;/* التقريب بس لو الشاشة 60 هرتز فعلاً (متوسط الفريم 15.7–17.7 م.ث)، فشاشة 72 أو 90 هرتز مابتتقرّبش لـ 60 */
 for(let k=1;k<=4&&tol;k++){if(Math.abs(raw-k*SIM_DT)<tol){raw=k*SIM_DT;break;}}S.acc=(S.acc||0)+raw;let n=0;
 /* (perf) لحد 4 خطوات في الفريم (الماتش بسرعته الحقيقية لحد 15 فريم في الثانية). كانت 6: الموبايل الضعيف لما فريم يتأخر كان بيحسب 6 خطوات مرة واحدة فاللي بعده يتأخر أكتر */
 while(S.acc>=SIM_DT-1e-9&&n<4){if(S.lerp)simSnap(m,S);m.update(SIM_DT);S.acc-=SIM_DT;n++;}if(n>=4)S.acc=0;return n;}
/* (recovery) الرسم بين خطوتين: قبل كل خطوة بنحفظ أماكن الكورة واللاعيبة، ووقت الرسم بنرسم في النقطة بين الخطوة اللي فاتت واللي دلوقتي بنسبة الوقت المتبقي (acc/SIM_DT)،
   وبعد الرسم بنرجّع الأماكن الحقيقية — المحاكاة نفسها مابتتأثرش. ده بيشيل التقطيع على شاشات 90/120 هرتز (فريمات من غير خطوات). أي نقلة أكبر من 2 م (رمية، ركنية، تبديل) بتترسم من غير تنعيم */
function simSnap(m,S){const L=S.prevL||(S.prevL=[]);L.length=0;const b=m.ball;L.push([b,b.x,b.y,b.z]);for(const p of m.all)L.push([p,p.x,p.y,0]);}
function simLerp(m,S,on){const L=S.prevL;if(!L||!L.length)return;if(on){const a=Math.min(1,Math.max(0,S.acc/SIM_DT)),C=S.curL||(S.curL=[]);C.length=0;
  for(const e of L){const o=e[0];C.push([o,o.x,o.y,o.z]);const dx=o.x-e[1],dy=o.y-e[2];if(dx*dx+dy*dy>4)continue;o.x=e[1]+dx*a;o.y=e[2]+dy*a;if(o===m.ball)o.z=e[3]+(o.z-e[3])*a;}}
 else{const C=S.curL;if(!C)return;for(const e of C){const o=e[0];o.x=e[1];o.y=e[2];if(o===m.ball)o.z=e[3];}C.length=0;}}
function keyAxis(){if(Input.joy)return;const k=Input.keys;let x=(k.ArrowRight||k.KeyD?1:0)-(k.ArrowLeft||k.KeyA?1:0),y=(k.ArrowDown||k.KeyS?1:0)-(k.ArrowUp||k.KeyW?1:0);const m=hyp(x,y)||1;Input.jx=x/m*(x||y?1:0);Input.jy=y/m*(x||y?1:0);}
const KEYMAP={KeyJ:'X',Space:'X',KeyK:'S',KeyL:'O',KeyI:'T',KeyU:'F',KeyM:'M'};
addEventListener('keydown',e=>{if(e.repeat){if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();return;}Input.keys[e.code]=true;if(App.match){if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(KEYMAP[e.code])Input.down(KEYMAP[e.code]);if(e.code==='ShiftLeft'||e.code==='ShiftRight')Input.sprint=true;if(e.code==='Escape')togglePause();}keyAxis();});
addEventListener('keyup',e=>{Input.keys[e.code]=false;if(KEYMAP[e.code])Input.up(KEYMAP[e.code]);if(e.code==='ShiftLeft'||e.code==='ShiftRight')Input.sprint=false;keyAxis();});

/* ================= CAMERA ================= */
class Camera{constructor(){this.x=CX;this.D=62;this.H=36;this.th=0.383;this.w=1;this.h=1;this.c=Math.cos(this.th);this.s=Math.sin(this.th);}
 ratio(y){const ry=y+this.D,rz=-this.H;return (ry*this.s+rz*this.c)/(ry*this.c-rz*this.s);}
 fit(w,h){this.w=w;this.h=h;this.cx=w/2;/* (v327) كاميرا أقرب (D62/H36): الزووم من F القديم المحسوب على D90/H50، والحدود على الكاميرا الجديدة */const D1=this.D,H1=this.H;this.D=90;this.H=50;{const a0=this.ratio(-1.5),b0=this.ratio(W+2);this.F=(h*0.80)/(b0-a0)*1.42;}this.D=D1;this.H=H1;const a=this.ratio(-1.5),b=this.ratio(W+2);this.cyLo=h*0.17+b*this.F;this.cyHi=h*0.985+a*this.F;this.cy=this.want(CY);}
 want(by){return clamp(this.h*0.56+this.ratio(by)*this.F,this.cyHi,this.cyLo);}
 p(x,y,z){const ry=y+this.D,rz=z-this.H;const d=ry*this.c-rz*this.s;const u=ry*this.s+rz*this.c;const k=this.F/d;return{x:this.cx+(x-this.x)*k,y:this.cy-u*k,k};}}

/* crowd points (shared) */
const CROWD=[];(function(){const cols=['#E53935','#FDD835','#F5F5F5','#1E88E5','#212121','#F4BD32','#FB8C00','#8E24AA','#2E7D32','#90A4AE','#5D4037'];for(let i=0;i<1600;i++){const u=Math.random();CROWD.push({x:R(-45,L+45),y:W+7+u*26,z:1+u*17,c:pick(cols),ph:Math.random()*6});}})();

/* ================= TEAMS & PLAYERS ================= */
// (3D) خصائص إضافية للماتش. بتتشتق من الستة الأساسية (اللي بتتحفظ وبتتطور في الكارير) + فرق ثابت ±5 من اسم اللاعب ورقمه (مش عشوائي،
// فمابيغيّرش ترتيب الأرقام العشوائية). لو الخاصية موجودة أصلاً (لاعب جاي بيها) ماتتغيرش. مفيش أي حاجة بتتحفظ → السيفات القديمة زي ما هي
// acc تسارع · agi رشاقة (اللف) · bal توازن · str قوة · jump قفز · head ضربات راس · fin إنهاء · lpass تمرير طويل · cross عرضيات · wf القدم الضعيفة (1–5)
// tackle افتكاك · aware وعي دفاعي · react رد فعل · ref/hand/gpos ردود فعل/إمساك/تمركز الحارس
function extStats(st,key){const h=k=>{let x=0;const z=key+'|'+k;for(let i=0;i<z.length;i++)x=(x*31+z.charCodeAt(i))>>>0;return x%11-5;};
 const d=(k,v)=>{if(st[k]==null)st[k]=clamp(Math.round(v+h(k)),20,99);};
 d('acc',st.pace);d('agi',(st.pace+st.drib)/2);d('bal',(st.phys+st.drib)/2);d('str',st.phys);d('jump',st.phys);d('head',st.phys*.5+st.shot*.3+st.def*.2);
 d('fin',st.shot);d('lpass',st.pass-2);d('cross',st.pass*.6+st.drib*.4-2);d('tackle',st.def);d('aware',st.def);d('react',(st.def+st.pass+st.drib)/3);
 d('ref',st.gk);d('hand',st.gk);d('gpos',st.gk);if(st.wf==null)st.wf=clamp(3+Math.round(h('wf')/4),1,5);return st;}
function genStats(Rt,role){const v=d=>clamp(Math.round(Rt+R(-6,6)+d),25,97);return{pace:v(role==='DF'?-3:2),shot:v(role==='FW'?5:role==='DF'?-14:-3),pass:v(role==='MF'?4:0),drib:v(role==='FW'?3:role==='DF'?-8:0),def:v(role==='DF'?7:role==='FW'?-18:-6),phys:v(0),gk:role==='GK'?v(3):20};}
function randName(nm,full){const N=NM[nm]||NM.ar;/* (v417s، عمر: «أسماء عربية معقولة بنفس صيغة الحرف الأول + اللقب»): اللاعبين المولّدين بقوا بنفس صيغة قوايم الأندية الحقيقية. الاسم الكامل بس لو اتنادى صريح */return full?pick(N.f)+' '+pick(N.l):pick(N.f)[0]+'. '+pick(N.l);}
function newStats(){return{g:0,a:0,sh:0,sot:0,p:0,pc:0,pf:0,tk:0,lost:0,yc:0,rc:0,fl:0};}
/* ---------- خطط اللعب ---------- */
const TACTICS={bal:{n:'متوازن',d:'دفاع منظم وهجوم بالعدد',press:.5,line:0,width:1,direct:.5,runs:.5,cross:.4},
 press:{n:'ضغط عالي',d:'الفريق كله بيضغط في نص ملعب الخصم',press:1,line:9,width:1,direct:.55,runs:.6,cross:.4},
 counter:{n:'دفاع ومرتدات',d:'نرجع ورا ونخطف ونطلع بسرعة',press:.2,line:-9,width:.9,direct:.95,runs:1,cross:.3},
 poss:{n:'استحواذ',d:'تمريرات قصيرة كتير وصبر لحد ما الفرصة تيجي',press:.65,line:4,width:1.15,direct:.15,runs:.35,cross:.25},
 wings:{n:'لعب على الأطراف',d:'الأجناب بيوسّعوا الملعب والعرضيات كتير',press:.5,line:2,width:1.3,direct:.55,runs:.55,cross:1},
 atk:{n:'هجوم شامل',d:'الكل بيهاجم وبنخاطر ورا',press:.8,line:7,width:1.1,direct:.6,runs:.9,cross:.5},
 def:{n:'دفاع منخفض',d:'كتلة قريبة من الجون وبنستنى الغلطة',press:.15,line:-12,width:.85,direct:.6,runs:.5,cross:.3},
 cpress:{n:'ضغط مضاد',d:'أول ما نضيّع الكورة بنضغط عليها فوراً',press:.9,line:5,width:1,direct:.7,runs:.8,cross:.35},
 hline:{n:'خط دفاع عالي',d:'الدفاع طالع لقدام والفريق متقارب',press:.8,line:8,width:1.05,direct:.5,runs:.6,cross:.4},
 mid:{n:'كتلة وسط ضيقة',d:'فريق متماسك في النص وبيقفل الطرق',press:.35,line:-4,width:.88,direct:.55,runs:.5,cross:.3},
 long:{n:'كرات طويلة',d:'كرات طويلة للمهاجمين وضغط على الكورة التانية',press:.4,line:-2,width:.95,direct:1,runs:.8,cross:.5},
 /* v398: ستة أساليب هجوم جديدة (مضافة بعد الأساليب القديمة؛ الحقول الإضافية بس هي اللي بتفرّق، والأساليب القديمة ماتتغيرتش) */
 tiki:{n:'تيكي تاكا',d:'مثلثات تمرير قصيرة قريبة وصبر لحد ما الفرصة تيجي',press:.7,line:5,width:1.05,direct:.15,runs:.45,cross:.2,tri:1,supK:.8},
 overlap:{n:'أطراف بالتبادل',d:'الظهير يعدّي من ورا الجناح وكورة رجعة للمنطقة بدل العرضية العمياء',press:.5,line:2,width:1.3,direct:.5,runs:.8,cross:.55,ovl:1},
 vcounter:{n:'مرتدة عمودية',d:'أول 4 ثواني بعد الخطف كل الفريق يطلع لقدام وكورة لقدام',press:.3,line:-6,width:.95,direct:.9,runs:1,cross:.3,trans:1},
 thru:{n:'تمريرات بينية',d:'مهاجمين بيتحركوا على خط التسلل ويجروا ورا الدفاع لكورة بينية',press:.6,line:6,width:1,direct:.6,runs:.9,cross:.3,thr:.3},
 onetwo:{n:'حيطة وتبادل',d:'تمريرة وجري للفراغ ورجوع الكورة (1-2) والراجل التالت',press:.55,line:3,width:1.05,direct:.4,runs:.85,cross:.3,oneTwo:.3},
 tgt:{n:'مهاجم هدف',d:'كورة عالية للمهاجم الهدف والكل يطلع على الكورة التانية',press:.55,line:1,width:1,direct:.9,runs:.7,cross:.5,tgt:1},
 star:{n:'هجومي قصير',d:'ضغط عالي وتشكيل هجومي وتمريرات قصيرة كتير',press:.78,line:6,width:1.12,direct:.3,runs:.9,cross:.4,tri:.6,oneTwo:.25,supK:.95}};
/* (v281) تبديل الخطة أثناء الماتش: كل فريق عنده 2-3 أساليب (الأساسي + هجومي لما يكون متأخر + دفاعي لما يكون متقدم أو ناقص لاعب). مفيش تحكم للاعب */
const TAC_AGG=t=>{const T=TACTICS[t];return T.press+T.line/12+T.runs*.5;};
function tacSetOf(init,ch,pr){const k=TACTICS[init]?init:'bal';let a=ch&&TACTICS[ch]?ch:'atk',d=pr&&TACTICS[pr]?pr:'def';if(a===k||TAC_AGG(a)<=TAC_AGG(k)+.15)a=TAC_AGG('atk')>TAC_AGG(k)+.15?'atk':'cpress';if(d===k||TAC_AGG(d)>=TAC_AGG(k)-.15)d=TAC_AGG('def')<TAC_AGG(k)-.15?'def':'counter';return{main:k,ch:a,pr:d};}
function mkTeam(def,dir,idx){const kit=def.kitOverride?def.kitOverride.slice():patKit(def.kitArr||KITS[(def.kit||0)%KITS.length],def.name);
 const t={name:def.name,short:def.short||shortOf(def.name),kit,R:def.R,dir,idx,pl:[],off:[],gkKit:dir===1?'#26A69A':'#F06292'};
 const SQ=def.sq&&def.sq.length>=11?pickXI(def.sq,def.form):null;/* (v417m) تبديلات قبل الماتش: بتبدل اللاعب في التشكيلة ببديل من غير ما تتغير خانته */
 if(SQ&&def.sqSwap)for(const sw of def.sqSwap){const i=SQ.xi.findIndex(p=>p&&p.n===sw.out),j=SQ.bench.findIndex(p=>p&&p.n===sw.in);if(i>=0&&j>=0){const tp=SQ.xi[i];SQ.xi[i]=SQ.bench[j];SQ.bench[j]=tp;}}const SH=FORMS[def.form]||F433;const bo=def.sqBoost||0;const boost=st=>{if(bo)for(const k in st)if(k!=='gk'||st.gk>20)st[k]=clamp(st[k]+bo,20,99);return st;};const used=new Set();const nmU=()=>{let n;for(let k=0;k<10;k++){n=randName(def.nm);if(!used.has(n))break;}used.add(n);return n;};
 SH.forEach((s,i)=>{const sp=SQ&&SQ.xi[i];const st=sp?boost(Object.assign({gk:20},sp.st)):genStats(def.R,s.r);const p={team:t,i,role:s.r,nat:(sp&&sp.r)||s.r,bx:s.x,by:s.y,x:0,y:0,vx:0,vy:0,fx:dir,fy:0,st,name:sp?sp.n:nmU(),num:NUMS[i],star:false,cool:0,tcool:0,stun:0,slide:0,anim:Math.random()*6,dec:R(0,.4),hold:0,skin:pick(SKINS),hair:pick(HAIRS),tgt:null,des:null,spd:0,stam:100,yc:0,inj:false,off:false,stats:newStats()};p.ms=5.35+p.st.pace/100*2.6;p.mse=p.ms;if(sp&&sp.real)p.real=1;if(sp&&sp.skl!=null)p.sklB=sp.skl|0;t.pl.push(p);});
 t.bench=['DF','MF','MF','FW','FW'].map((r,k)=>{const slot=SH.find(f=>f.r===r)||F433.find(f=>f.r===r);const bp=SQ&&SQ.bench[k];const st=bp?boost(Object.assign({gk:20},bp.st)):genStats(def.R-2,r);const p={team:t,i:-1,role:r,nat:r,bx:slot.x,by:slot.y,x:CX,y:-2,vx:0,vy:0,fx:dir,fy:0,st,name:randName(def.nm||(def.cc==='EG'?'eg':'ar')),num:[12,15,16,18,20][k],star:false,cool:0,tcool:0,stun:0,slide:0,anim:0,dec:0,hold:0,skin:pick(SKINS),hair:pick(HAIRS),tgt:null,des:null,spd:0,stam:100,yc:0,inj:false,off:false,stats:newStats()};if(bp)p.name=bp.n;else p.name=nmU();if(bp&&bp.r)p.role=bp.r;if(bp&&bp.r)p.nat=bp.r;p.ms=5.35+p.st.pace/100*2.6;p.mse=p.ms;return p;});t.subs=0;
 for(const q of [...t.pl,...t.bench]){let hh=0;const nn=String(q.name||'')+q.num;for(let i=0;i<nn.length;i++)hh=(hh*31+nn.charCodeAt(i))>>>0;q.lefty=hh%9<2;}
 if(def.star){const s=def.star,p=t.pl[s.slot];p.st=Object.assign({gk:20},s.st);p.ms=5.35+p.st.pace/100*2.6;p.mse=p.ms;p.name=s.name;p.num=s.num;p.star=true;if(s.en!=null){p.stam=clamp(45+s.en*.55,45,100);p.mse=p.ms*(.78+.22*p.stam/100);}p.skin=s.skin;p.hair=s.hair;if(s.slot===6)p.bx=38;if(s.slot===5)p.bx=34;t.star=p;}
 for(const q of [...t.pl,...t.bench])extStats(q.st,String(q.name||'')+q.num);
 return t;}
/* (v178) الحكم: نفس موديل اللاعب بطقم أسود، بيتحرك حوالين الكورة بس للعرض. مش في m.all ومالوش أي تأثير على اللعب أو التصادم أو الـAI */
function mkReferee(){const t={name:'REF',short:'REF',kit:['#14141A','#14141A','#14141A'],gkKit:'#14141A',dir:1,idx:-1,pl:[],off:[],R:50};return{team:t,isRef:true,i:-2,role:'MF',bx:52,by:34,x:CX-6,y:CY+10,vx:0,vy:0,fx:1,fy:0,st:{pace:60,shot:50,pass:50,drib:50,def:50,phys:50,gk:20},name:'REF',num:0,star:false,cool:0,tcool:0,stun:0,slide:0,anim:0,dec:0,hold:0,skin:SKINS[1%SKINS.length],hair:HAIRS[0],tgt:null,des:null,spd:0,stam:100,yc:0,inj:false,off:false,stats:newStats(),ms:5.2,mse:5.2};}
function pickXI(sq,form){const by=r=>sq.filter(p=>p.r===r).sort((a,b)=>b.ov-a.ov);const CX2=FORM_XI[form]||FORM_XI['433'];const pool=new Set(sq);const take=(r,n)=>{const out=[];for(const p of by(r)){if(out.length>=n)break;if(pool.has(p)){out.push(p);pool.delete(p);}}while(out.length<n){const p=[...pool].sort((a,b)=>b.ov-a.ov)[0];if(!p)break;out.push(p);pool.delete(p);}return out;};
 const xi=[].concat(take('GK',1),take('DF',CX2.DF),take('MF',CX2.MF),take('FW',CX2.FW));const bench=[].concat(take('DF',1),take('MF',2),take('FW',2));return{xi,bench};}
function kitClash(a,b){const h=c=>{const n=parseInt(c.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];};const x=h(a),y=h(b);return hyp(x[0]-y[0],x[1]-y[1],x[2]-y[2])<140;}

/* ================= MATCH ENGINE ================= */
/* v213: tk = كثرة محاولات القطع من الخصم، tw = قوة كسب الكورة في التلامس. عادي = 1 (من غير تغيير). */
/* v229: سهل: فريق اللاعب بياخد +EASYOWN في التمرير والتسديد والمراوغة (وقت الماتش بس، مش بيتحفظ) */const EASYOWN=10;
/* v231 EASY-ATTACKS: سهل بس — فريق اللاعب يهاجم أكتر وبوضوح، والخصم يضغط ويقطع أقل. وقت الماتش فقط، مابيتحفظش في السيف. */
const EASY_TUNE={pass:EASYOWN,dec:.66,tk:1.3,tw:1.5,gk:1.15,shot:1.9,run:1.7};
/* v232 EASY-OPP-THREAT: سهل بس — هجوم الخصم يبقى فيه خطورة جنب/جوه المنطقة: بيقرر أسرع في التلت الأخير (boxDec) ويسدد أكتر لما يوصل (boxShot) بدل ما يفضل يباصي من غير خطورة. الدفاع ورد الفعل ضعاف زي ما هم. */
const EASY_OPP={decision:1.25,reaction:1.35,tk:.4,tw:.55,gk:.75,st:-6,boxDec:.65,boxShot:1.8};
const DIFFICULTY={easy:Object.assign({name:'سهل',acc:.5,own:EASY_TUNE},EASY_OPP),normal:{name:'عادي',decision:1,reaction:1,tk:1,tw:1},hard:{name:'صعب',decision:.82,reaction:.84,tk:1.18,tw:1.12,st:7,acc:1.15,gk:1.08,run:1.15},legend:{name:'أسطوري',decision:.7,reaction:.74,tk:1.3,tw:1.2,st:11,acc:1.3,gk:1.15,run:1.3}};
function difficultyFor(v){return DIFFICULTY[v<=-3?'easy':v>=8?'legend':v>=3?'hard':'normal'];}
function aiLvl(t){const d=(t&&t.difficulty)||DIFFICULTY.normal;return d.decision>1.1?-1:d.decision<.8?2:d.decision<1?1:0;}
class Match{
 constructor(o){
  const hk=o.home.kitOverride||o.home.kitArr||KITS[(o.home.kit||0)%KITS.length];let ak=o.away.kitOverride||o.away.kitArr||KITS[(o.away.kit||0)%KITS.length];
  if(kitClash(hk[0],ak[0])||(kitClash(hk[0],ak[1])&&kitClash(hk[1],ak[0])))ak=kitClash(hk[0],'#F5F5F5')?KITS[8]:KITS[6];
  this.t=[mkTeam(Object.assign({},o.home,{kitArr:hk,kitOverride:hk}),1,0),mkTeam(Object.assign({},o.away,{kitArr:ak,kitOverride:ak}),-1,1)];
  for(const [i,d] of [[0,o.home],[1,o.away]]){const k=d&&d.tac&&TACTICS[d.tac]?d.tac:((o.human&&i===o.human.team)?'star':'bal');/* v129: احترام التكتيك المختار ونمط تطبيقه */this.t[i].tacK=k;this.t[i].T=TACTICS[k];this.t[i].tacMode=d&&d.tacMode==='fixed'?'fixed':'adaptive';this.t[i].tacS=tacSetOf(k,d&&d.tacCh,d&&d.tacPr);this.t[i].tacM=-99;this.t[i].tacSw=0;}this.tacSw=0;this.tacChk=0;
  this.all=[...this.t[0].pl,...this.t[1].pl];this.referee=mkReferee();
  this.ball={x:CX,y:CY,z:0,vx:0,vy:0,vz:0,owner:null,last:null,passer:null,passT:-99,passFrom:null,target:null,shot:null,spin:0};
  this.time=0;this.ht=0;RI(1,3);RI(2,5);/* keep the seeded draw order stable for the deterministic law suite */this.added=[0,0,0,0];this.lost=[0,0,0,0];this.announced=[0,0,0,0];this.needWin=!!o.needWin;this.starBoost=o.boost||0;/* (v357) مدرب تسجيل + إحماء: نسبة بتقلل صد الحارس ضد النجم بس */this.aggOff=o.aggOff||[0,0];this.et=false;this.pso=null;/* v214: وقت إضافي + ترجيح */this.subT=0;this.half=1;this.halfLen=o.halfLen||120;this.score=[0,0];this.events=[];this.possF=[0,0];this.shotsT=[0,0];
  this.cam=new Camera();this.demo=!!o.demo;this.onEnd=o.onEnd;this.onEvent=o.onEvent;this.banner=null;this.paused=false;
  this.rookie=!!o.rookie;this.rain=o.weather==='rain';this.comp=o.comp||'';this.shake=0;this.rec=[];this.recT=0;this.ff=false;this.pen=null;this.lastEv={};this.starInj=false;
  this.human=o.human?{team:0,lock:!!o.human.lock,auto:false,ctrl:null,charge:-1,call:0}:null;this.advT=(o.advT!=null)?o.advT:(o.human?0:-1);/* (v353) فريق المستخدم: فرص وأهداف أكتر له هو بس */
  {const dv=o.diff!=null?+o.diff:(typeof App!=='undefined'&&App.settings?+App.settings.diff||0:0);this.difficulty=difficultyFor(dv);for(const t of this.t)t.difficulty=this.human&&t.idx!==this.human.team?this.difficulty:(this.human&&this.difficulty.own?Object.assign({},DIFFICULTY.normal,{att:this.difficulty.own.pass,decision:this.difficulty.own.dec,tk:this.difficulty.own.tk,tw:this.difficulty.own.tw,gk:this.difficulty.own.gk,shot:this.difficulty.own.shot,run:this.difficulty.own.run}):DIFFICULTY.normal);for(const t of this.t)this.diffBoost(t);this.real=o.real!=null?!!o.real:true;/* v218: الوضع الواقعي هو الوضع الوحيد؛ إعداد real القديم في السيفات بيتتجاهل */this.phys=o.phys!=null?!!o.phys:this.real;this.gkHold=o.gkHold!=null?!!o.gkHold:this.real;PHYS=this.phys?(+o.physBits||3):0;}
  this.firstKick=Math.random()<.5?0:1;this.kickoff(this.firstKick);
  if(o.intro&&!this.demo){this.phase='intro';this.pt=5;}
 }
 ev(type,d,throttle){if(this.demo||!this.onEvent)return;if(throttle){const k=type,n=this.time;if(this.lastEv[k]!==undefined&&n-this.lastEv[k]<throttle)return;this.lastEv[k]=n;}try{this.onEvent(type,d||{},this);}catch(e){console.error(e);}}
 /* v214: الصعوبة كانت بتغيّر قرارات الـAI بنسب صغيرة بس فالفرق مش باين (قيس: أسطوري = عادي). دلوقتي صعب/أسطوري بيزودوا مهارات لاعيبة الخصم (تمرير/تسديد/مراوغة/دفاع/إمساك) +4/+8 من غير السرعة. وقت الماتش بس على نسخة الإحصائيات، مابتتحفظش في السيف. */
 diffBoost(t){const d=t.difficulty,add=d&&d.st||0;if(d&&d.att&&!t._dA){t._dA=d.att;for(const p of t.pl){const st=p.st;if(!st)continue;for(const k of ['pass','shot','drib'])if(typeof st[k]==='number')st[k]=Math.min(97,st[k]+d.att);}}if(!add||t._dB===add)return;t._dB=add;for(const p of t.pl){const st=p.st;if(!st)continue;for(const k of ['pass','shot','drib','def','hand'])if(typeof st[k]==='number')st[k]=Math.min(97,st[k]+add);}}
 other(t){return this.t[1-t.idx];}
 toW(t,x,y){return t.dir===1?[x,y]:[L-x,W-y];}
 attG(t){return t.dir===1?[L,CY]:[0,CY];}
 ownG(t){return t.dir===1?[0,CY]:[L,CY];}
 gkOf(t){return t.pl.find(p=>p.role==='GK')||t.pl[0];}
 byI(t,i){return t.pl.find(p=>p.i===i)||t.pl.find(p=>p.role==='FW')||t.pl.find(p=>p.role!=='GK')||t.pl[0];}
 minute(){if(this.half>2){const hx=this.halfLen/3;return 90+(this.half-3)*15+Math.min(15,Math.floor(this.ht/hx*15)+(this.ht>0?1:0));}const base=(this.half-1)*45;const m=Math.floor(this.ht/this.halfLen*45)+(this.ht>0?1:0);return base+Math.min(45,m)+Math.max(0,Math.ceil((this.ht-this.halfLen)/this.halfLen*45));}
 clock(){if(this.half>2)return this.minute()+"'";const base=(this.half-1)*45;if(this.ht<=this.halfLen)return (base+Math.min(45,Math.floor(this.ht/this.halfLen*45)+(this.ht>0?1:0)))+"'";return (base+45)+'+'+Math.max(1,Math.ceil((this.ht-this.halfLen)/this.halfLen*45))+"'";}
 kickoff(ti,walk){this.penExtension=null;this.indirect=false;this.restartClock=null;this.lastKick=null;this.handReleased=null;this.ruleRelease=null;this.advantage=null;this.showPendingCards();this.phase='kickoff';this.ball.owner=null;this.flushSubs();const prev=walk?this.snap():null;
  for(const t of this.t)for(const p of t.pl){let kx=p.role==='GK'?4:Math.min(10+p.bx*0.75,49);if(t.idx!==ti&&p.role!=='GK')kx=Math.min(kx,42);const w=this.toW(t,kx,p.by);p.x=w[0];p.y=w[1];p.vx=p.vy=0;p.stun=p.slide=p.cool=0;p.hold=0;p.fx=t.dir;p.fy=0;p.tgt=null;p.des=null;}
  for(const p of this.all){p.spT=null;p.wallP=0;p.windT=0;p.windFn=null;p.pend=null;}const k=this.t[ti],st=this.byI(k,9);const w=this.toW(k,52.1,CY+.4);st.x=w[0];st.y=w[1];st.fx=k.dir;st.fy=0;
  const mate=this.byI(k,6)!==st?this.byI(k,6):this.byI(k,5);const w2=this.toW(k,45,CY-1.5);mate.x=w2[0];mate.y=w2[1];this.koMate=mate;
  const b=this.ball;Object.assign(b,{x:CX,y:CY,z:0,vx:0,vy:0,vz:0,owner:st,last:st,target:null,shot:null,passFrom:null});
  this.phase='kickoff';this.pt=1.3;this.restartKind='ko';st.hold=R(.25,.45);this.celebrator=null;this.pen=null;this.rec=[];
  if(this.human){const h=this.human,my=this.t[h.team];h.ctrl=h.auto?null:(h.lock&&my.star&&!my.star.off?my.star:(ti===h.team?st:this.byI(my,9)));h.charge=h.crossCharge=-1;if(h.ctrl===st)st.hold=0;}
  this.bq=null;if(walk)this.pt=.5;/* v246: بعد الجول/الإعادة اللاعبين في مراكزهم فورا من غير مشي للسنتر */
 }
 snap(){const m=new Map();for(const p of this.all)m.set(p,[p.x,p.y]);return m;}
 beginWalk(prev,max){const b=this.ball;let far=0;for(const p of this.all){const q=prev.get(p);if(!q||q[1]<-.5&&Math.abs(q[0]-CX)<1)continue;if(p.role==='GK'&&this.restartKind==='pen')continue;/* (v328) ضربة جزاء: الحارس على خط المرمى فوراً، كان بيمشي من مكانه ٢٫٦ ث وبعدين يطير للمرمى */const d=hyp(p.x-q[0],p.y-q[1]);if(d<.3)continue;p.wT=[p.x,p.y,p.fx,p.fy];p.wV=clamp(d/(max*.8),4,Math.max(p.mse||7,10));p.x=q[0];p.y=q[1];if(d>far)far=d;}
  if(far<.3)return;this.walk={t:0,max,own:b.owner,bx:b.x,by:b.y};b.owner=null;}
 walkTick(dt){const w=this.walk;w.t+=dt;let done=true;for(const p of this.all){if(!p.off)this.restTimers(p,dt);const T=p.wT;if(!T){/* (v259) كان بيوقّف الرجلين فجأة: دلوقتي دورة الخطوة بتكمل مع التباطؤ */const s0=hyp(p.vx,p.vy);if(s0>.08){p.anim+=s0*dt*6.283/strideLen(s0);p.animV=(p.animV||0)+s0*dt*6.283/strideLenV(s0);p.x+=p.vx*dt;p.y+=p.vy*dt;}p.vx*=Math.exp(-9*dt);p.vy*=Math.exp(-9*dt);p.ampS=(p.ampS||0)*.9;continue;}const dx=T[0]-p.x,dy=T[1]-p.y,d=hyp(dx,dy);
   if(d<.2){p.vx=p.vy=0;p.fx=T[2];p.fy=T[3];const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n;p.ampS=(p.ampS||0)*.88;p.wT=null;continue;}done=false;
   const sp=Math.min(d*2+.5,p.wV||5);p.vx=dx/d*sp;p.vy=dy/d*sp;p.x+=p.vx*dt;p.y+=p.vy*dt;const k=Math.min(1,dt*8);p.fx+=(dx/d-p.fx)*k;p.fy+=(dy/d-p.fy)*k;const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n;
   p.anim+=sp*dt*6.283/strideLen(sp);p.animV=(p.animV||0)+sp*dt*6.283/strideLenV(sp);p.ampS=(p.ampS||0)+(Math.min(1,sp/7)-(p.ampS||0))*Math.min(1,dt*7);}
  this.sep(.78,p=>!p.wT||p.wallP);
  if(done&&w.t>.4||w.t>w.max)this.endWalk();}
 endWalk(){const w=this.walk,b=this.ball;if(!w)return;if(this.phase==='kickoff'&&this.restartKind==='ko'&&this.pt>.4)this.pt=.4;/* (v187) بعد المشي لمراكز الإرسال مفيش داعي لـ1.3 ثانية سكون */for(const p of this.all){const T=p.wT;if(!T)continue;if(hyp(p.x-T[0],p.y-T[1])>.5){p.x=T[0];p.y=T[1];}p.fx=T[2];p.fy=T[3];p.vx=p.vy=0;p.wT=null;}b.owner=w.own;b.x=w.bx;b.y=w.by;this.walk=null;}
 later(bn,d){this.bq=bn;this.bqT=d;}
 // مؤقتات الحركات (وقعة/قيام/اعتراض) بتكمّل حتى والماتش واقف للكورة الثابتة
 fxTick(dt){for(const p of this.all){if(p.protT>0)p.protT-=dt;if(p.injT>0)p.injT-=dt;if(p.missT>0)p.missT-=dt;if(p.upT>0)p.upT-=dt;if(p.fallK==='knock'&&p.stun>0){p.stun-=dt;if(p.stun<=.4){p.stun=0;p.fallK=null;p._fallen=false;p._fl=false;if((p.fallV==='fallB'||p.fallV==='shHit')){p.upClip='upB';p.upA=0;p.upB=1;p.upD=p.upT=1.4;}else if(p.fallV){p.upClip='upF';p.upA=0;p.upB=1;p.upD=p.upT=2;}else{p.upClip='layUp';p.upA=.12;p.upB=.98;p.upD=p.upT=1.15;}p.fallV=null;}}}}
 skip(){if(this.walk)this.walk.t=1e9;else if(this.phase==='intro'){this.phase='kickoff';this.pt=1.2;}else if(this.phase==='replay')this.endReplay();else if(this.phase==='goal'&&this.pt>.4)this.pt=.4;}
 /* (v350) فصل اللاعبين: لاعبين (مش حراس) أقرب من 0.7 م بيتفصلوا بالتساوي — كانوا بيتداخلوا (تداخل أجسام) */sepPlayers(){const A=this.all;for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],c=A[j];if(a.off||c.off||a.role==='GK'||c.role==='GK')continue;const dx=c.x-a.x,dy=c.y-a.y,d2=dx*dx+dy*dy;if(d2>=.49||d2<1e-6)continue;const d=Math.sqrt(d2),ov=(.7-d)/2,ux=dx/d*ov,uy=dy/d*ov;a.x-=ux;a.y-=uy;c.x+=ux;c.y+=uy;}}
update(dt){
  if(this.pendSave){const ps=this.pendSave;ps.t-=dt;if(ps.t<=0||this.phase!=='play'){this.pendSave=null;if(this.phase!=='goal')this.ev(ps.pen?'save_pen':'save',{p:ps.p,sh:ps.sh,great:ps.great});}}this.sepPlayers();{const b3=this.ball;if(b3.last!==this._lt320){const pl=this._lt320,nl=b3.last;if(pl&&nl&&pl!==nl&&pl.team===nl.team){b3.asst=pl;b3.asstT=this.time;}else if(!pl||!nl||pl.team!==nl.team){b3.asst=null;}this._lt320=nl;}}/* (v320) آخر لاعب من نفس الفريق لمس الكورة قبل اللي لمسها حاليا (للأسيست) */
  if(this.paused)return;/* (v259) rcvA/_setT decay in every phase */for(const p of this.all){if(p.rcvA>0){p.rcvA-=dt;if(p.rcvA<=0){p.rcvA=0;p.rcvK=null;}}if(p._setT>0)p._setT-=dt;}this.refTick(dt);
  if(this.subPause>0){if(this.subNotice)this.banner=this.subNotice;const step=Math.min(dt,this.subPause),left=this.subPause;this.subPause=Math.max(0,left-step);for(const z of this.subMoves||[]){const p=z.p,k=step/left,dx=z.x-p.x,dy=z.y-p.y;p.x+=dx*k;p.y+=dy*k;p.vx=p.vy=0;p.anim+=step*8;p.enterT=0;}for(const l of this.leave||[]){const p=l.p,k=step/left;p.x+=(l.x-p.x)*k;p.y+=(l.y-p.y)*k;p.vx=p.vy=0;p.anim+=step*8;}for(const p of this.all){if(!p.subbedIn&&!(this.leave||[]).some(l=>l.p===p))p.anim+=step*2;}if(!this.subPause){this.leave=[];this.subMoves=[];this.subNotice=null;Input.clear();}this.camUpd(step);return;}
  if(this.ff)dt*=4;
  if(this.abandoned!=null&&this.phase!=='end'){const loser=this.abandoned;this.score[loser]=0;this.score[1-loser]=Math.max(3,this.score[1-loser]);this.phase='end';this.ff=false;this.banner={t:'إلغاء المباراة: أقل من ٧ لاعبين',s:'خسارة اعتبارية',life:3};this.events.push({type:'abandoned',team:loser,min:this.minute()});SFX.whistle(3);const r=this.result();r.abandoned=loser;setTimeout(()=>{/* (١٢-١٢) نتيجة الماتش بتوصل للمعالج اللي اتسجّل على الماتش نفسه، مش مربوطة بإن App.match لسه هو هو — كده نتيجة الكأس/البطولة ما بتضيعش لو حد لمس الحالة في ال٢.٦ ث اللي بعد الصافرة */const cb=this.onEnd;if(cb&&this.onEnd===cb)cb(r);},2600);return;}
  if(this.banner){this.banner.life-=dt;if(this.banner.life<=0)this.banner=null;}
  if(this.bq){this.bqT-=dt;if(this.bqT<=0){this.banner=this.bq;this.bq=null;}}
  this.shake=Math.max(0,this.shake-dt*1.6);
  if(this.subBoard){this.subBoard.life-=dt;if(this.subBoard.life<=0)this.subBoard=null;}
  const P=this.phase;if(this.started&&['goal','restart','kickoff','replay'].includes(P)){this.ht+=dt;this.lost[this.half-1]+=dt;if(this.addShown!==this.half&&this.half<=2)this.added[this.half-1]=Math.max(this.announced[this.half-1],Math.min(8,Math.ceil(this.lost[this.half-1]*45/this.halfLen)));/* (v188) بعد الإعلان الوقت المضاف بيتثبت — قبل كده كان بيكمّل يزيد (+8 بتوصل 90+14) */}if(P!=='replay')this.leaveTick(dt);
  if(this.pso&&this.pso.on){if(this.phase==='pso'){this.pso.t-=dt;this.animIdle(dt);this.camUpd(dt);if(this.pso.t<=0)this.psoNext();return;}this.psoTick(dt);if(this.phase==='pso')return;}
  if(P==='intro'){this.pt-=dt;this.animIdle(dt);if(this.pt<=0){this.phase='kickoff';this.pt=1.2;}return;}
  if(P==='kickoff'||P==='restart')this.fxTick(dt);
  if((P==='kickoff'||P==='restart')&&this.walk){this.walkTick(dt);this.camUpd(dt);return;}
  if(P==='restart'||P==='kickoff')this.stopTick(dt);/* (v259) smooth stop instead of freezing mid-stride */
  if(P==='restart'||P==='kickoff')this.sep(.74,p=>p===this.ball.owner||p.wallP||p.role==='GK');
  if(P==='kickoff'||P==='restart'){this.pt-=dt;if(this.pt<=0){if(P==='kickoff'){SFX.whistle(1);this.ev(this.half===1&&this.ht<.5?'kickoff':(this.half===2&&this.ht<.5?'second':'restart'));}this.phase='play';this.started=true;}this.camUpd(dt);this.animIdle(dt);return;}
  if(P==='goal'){this.pt-=dt;this.goalT+=dt;this.celebrate();this.move(dt);this.ballSim(dt);this.camUpd(dt);if(this.goalT<.8)this.record(dt);
   if(this.pt<=0){if(!this.demo&&!this.ff&&this.rec.length>45){this.rpFrames=this.rec.slice(-150);this.rpT=0;this.phase='replay';for(const q of this.all){q.stopT=0;q.gkHi=0;q.protT=0;q.turnT=0;}this.banner=null;}else this.kickoff(this.kickTeam,true);}return;}
  if(P==='replay'){if(this._rpHold!=null)this.rpT=this._rpHold;else this.rpT+=dt;this._rpAp=this.rpT;this.applyReplay();return;}
  if(P==='half'){this.pt-=dt;this.animIdle(dt);if(this.pt<=0){const nh=this.half+1;this.half=nh;this.ht=0;this.addShown=0;for(const t of this.t){t.dir*=-1;t.gkKit=t.dir===1?'#26A69A':'#F06292';t._c=null;}for(const p of this.all)p.stam=Math.min(100,p.stam+14);this.kickoff(nh%2===0?1-this.firstKick:this.firstKick);}return;}
  if(P==='end'){this.animIdle(dt);return;}
  this.time+=dt;this.ht+=dt;
  if(this.demo){if(this.ht>this.halfLen*2){this.ht=0;}}
  else{const hl=(this.half>2?this.halfLen/3:this.halfLen)*(1+this.added[this.half-1]/45);if(!this.addShown&&this.half<=2&&this.ht>=this.halfLen){this.addShown=this.half;this.announced[this.half-1]=this.added[this.half-1];this.banner={t:'وقت بدل ضائع',s:'+'+this.added[this.half-1]+' دقايق',life:2,small:true};}
   if(!this.pso&&this.ht>=hl&&this.pen&&!this.penExtension)this.penExtension={team:this.ball.shot?this.ball.shot.by.team.idx:this.ball.owner?this.ball.owner.team.idx:0,live:!!this.pen.live};
    /* v229: الصافرة بتستنى اللعبة الحالية تخلص: هجمة خطيرة، ضربة حرة، ركنية، جزاء. لحد سقف ثابت بعد الوقت المحتسب */const hold=this.endHold(hl);
   if(this.half===1&&this.ht>=hl&&!this.penExtension&&!hold){this.shotEnd('other');this.phase='half';this.pt=3;this.banner={t:'نهاية الشوط الأول',s:'\u2066'+this.score[0]+' - '+this.score[1]+'\u2069',life:2.8};SFX.whistle(2);this.ev('half');return;}
   if(this.half===2&&this.ht>=hl&&!this.penExtension&&!hold&&this.needWin&&!this.et&&this.score[0]+this.aggOff[0]===this.score[1]+this.aggOff[1]){this.shotEnd('other');this.et=true;this.phase='half';this.pt=3.4;this.banner={t:'وقت إضافي',s:'شوطين ١٥ دقيقة',life:3};SFX.whistle(2);this.ev('half');return;}/* v214: التعادل في ماتش لازم فيه فايز = وقت إضافي */
   if(this.half===3&&this.ht>=hl&&!this.penExtension&&!hold){this.shotEnd('other');this.phase='half';this.pt=2.6;this.banner={t:'نهاية الشوط الإضافي الأول',s:'\u2066'+this.score[0]+' - '+this.score[1]+'\u2069',life:2.4};SFX.whistle(2);this.ev('half');return;}
   if(this.half===4&&!this.pso&&this.ht>=hl&&!this.penExtension&&!hold&&this.score[0]+this.aggOff[0]===this.score[1]+this.aggOff[1]){this.shotEnd('other');this.psoStart();return;}
   if((this.half===2||this.half===4)&&!this.pso&&this.ht>=hl&&!this.penExtension&&!hold){this.shotEnd('other');this.phase='end';this.ff=false;SFX.whistle(3);SFX.crowd(.2,.3);this.banner={t:'نهاية الماتش',s:'\u2066'+this.score[0]+' - '+this.score[1]+'\u2069',life:3};this.ev('end');const r=this.result();setTimeout(()=>{/* (١٢-١٢) نتيجة الماتش بتوصل للمعالج اللي اتسجّل على الماتش نفسه، مش مربوطة بإن App.match لسه هو هو — كده نتيجة الكأس/البطولة ما بتضيعش لو حد لمس الحالة في ال٢.٦ ث اللي بعد الصافرة */const cb=this.onEnd;if(cb&&this.onEnd===cb)cb(r);},2600);return;}}
  const b=this.ball;if(b.owner)this.possF[b.owner.team.idx]++;
  if(!this.demo&&!this.pso&&this.minute()>=55&&this.time-this.subT>this.halfLen*2/9){this.subT=this.time;for(const t of this.t)this.aiSub(t);}
  {const st=this.t[0].star;if(st&&!this.demo&&this.t[0].pl.includes(st)){st.tT=(st.tT||0)+dt;if((st.x-CX)*this.t[0].dir<0)st.ownT=(st.ownT||0)+dt;}}
  if(this.lawTick(dt))return;
  this.airPick();this.think(dt);this.windTick(dt);this.tkPre();this.move(dt);if(this.restartKind)this.enforceRestart();this.fkKeep();this.tkPost(dt);this.ballSim(dt);this.hdrPrep();this.contacts();this.bounds();this.camUpd(dt);this.record(dt);
 }
 record(dt){if(this.demo)return;this.recT+=dt;if(this.recT<1/30)return;this.recT=0;const a=this.all,n=a.length,f=new Float32Array(3+n*13),b=this.ball;f[0]=b.x;f[1]=b.y;f[2]=b.z;
  for(let j=0;j<n;j++){const p=a[j],o=3+j*13;f[o]=p.x;f[o+1]=p.y;f[o+2]=p.fx;f[o+3]=p.fy;f[o+4]=p.vx;f[o+5]=p.vy;f[o+6]=p.anim;f[o+7]=p.slide;f[o+8]=p.kickT||0;f[o+9]=p.windT||0;f[o+10]=(p.diveT||0)*(p.diveDir||1);f[o+11]=p.diveH==null?1:p.diveH;f[o+12]=(p.jumpT||0)+(p.catchT>0?10:0);}
  this.rec.push({f,ref:a});if(this.rec.length>170)this.rec.shift();}
 applyReplay(){const F=this.rpFrames,k=this.rpT*30,i=Math.floor(k);if(!F||i>=F.length-1){this.endReplay();return;}const a=k-i,A=F[i],B=F[i+1].ref===A.ref?F[i+1]:A,b=this.ball;const l=(o)=>A.f[o]+(B.f[o]-A.f[o])*a;
  b.owner=null;b.x=l(0);b.y=l(1);b.z=l(2);b.vx=(B.f[0]-A.f[0])*15;b.vy=(B.f[1]-A.f[1])*15;
  A.ref.forEach((p,j)=>{const o=3+j*13;p.x=l(o);p.y=l(o+1);let fx=l(o+2),fy=l(o+3);const n=hyp(fx,fy)||1;p.fx=fx/n;p.fy=fy/n;p.vx=l(o+4);p.vy=l(o+5);p.anim=l(o+6);p.animV=null;p.slide=A.f[o+7];p.kickT=A.f[o+8];p.windT=A.f[o+9];p.windD=p.windD||.2;const dv=A.f[o+10];p.diveT=Math.abs(dv);if(dv)p.diveDir=Math.sign(dv);p.diveH=A.f[o+11];const jc=A.f[o+12];p.catchT=jc>=10?.2:0;p.jumpT=jc%10;});}
 endReplay(){this._rpHold=null;this.rpFrames=null;for(const p of this.all){p.kickT=p.windT=p.diveT=p.catchT=p.jumpT=p.slide=0;p.windFn=null;}this.kickoff(this.kickTeam,true);}
 animIdle(dt){for(const p of this.all){p.vx*=Math.exp(-5*dt);p.vy*=Math.exp(-5*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;}if(this.ball.owner)this.ballSim(dt);}
 camUpd(dt){const b=this.ball,c=this.cam,ow=b.owner,st=(typeof App!=='undefined'&&App.settings)||{},mode=clamp(+st.cam||0,0,4),track=clamp(st.camTrack==null?0:+st.camTrack,0,2),pl=this.human&&this.human.ctrl;const wl=this.phase==='play'?(ow?ow.team.dir*6+ow.vx*.35:b.vx*.3):0;c.lx=(c.lx||0)+(clamp(wl,-9,9)-(c.lx||0))*Math.min(1,dt*1.2);let fx=b.x+c.lx,fy=b.y;if(pl&&(mode===3||track===2)){fx=pl.x;fy=pl.y;}else if(pl&&track===1){fx=b.x*.62+pl.x*.38;fy=b.y*.62+pl.y*.38;}const tx=clamp(fx,20,L-20);c.x+=(tx-c.x)*Math.min(1,dt*(mode===3||track===2?2.8:2.2));if(c.F)c.cy+=(c.want(fy)-c.cy)*Math.min(1,dt*1.8);}
 /* ---------- AI ---------- */
 think(dt){this._dt=dt;
  const b=this.ball;const poss=b.owner?b.owner.team.idx:(b.last?b.last.team.idx:-1);this.poss=poss;if(poss!==this.possC){this.possC=poss;this.possCT=0;}else this.possCT=(this.possCT||0)+dt;if(this.possS==null||this.possCT>.45||b.owner)this.possS=b.owner?poss:(this.possCT>.45?poss:this.possS);
  if(this.pen&&this.pen.live&&!b.shot)this.pen=null;
  const pbx=b.owner?b.x:b.x+b.vx*.4,pby=b.owner?b.y:b.y+b.vy*.4;
  // Hand pressure to a defender ahead of a runner; a beaten chaser must not reserve the role.
  for(const t of this.t){let c1=null,d1=1e9,c2=null,d2=1e9;for(const p of t.pl){if(p.role==='GK'||p.stun>0||p.enterT>0||p.upT>0||this.human&&(p===this.human.ctrl||p===this.human.p2))continue;const carrier=b.owner&&b.owner.team!==t?b.owner:null,lead=carrier?.35:0,passed=carrier&&((p.x-carrier.x)*t.dir>0)?3.5:0;const d=hyp(p.x-pbx-(carrier?carrier.vx*lead:0),p.y-pby-(carrier?carrier.vy*lead:0))+passed-(p===t.chaser?.65:p===t.second?.3:0);if(d<d1){c2=c1;d2=d1;c1=p;d1=d;}else if(d<d2){c2=p;d2=d;}}t.chaser=c1;t.second=c2;
   const o=this.other(t);const bx=t.dir===1?b.x:L-b.x;t.str=clamp(((t.R||60)-(o.R||60))/15,-1,1);t.q=clamp(((t.R||60)-50)/35,0,1);if(!b.owner&&b.target&&b.target.team===t&&b.passer&&b.passer.team===t&&t.tmK!==b.passT&&!this.restartKind){t.tmK=b.passT;this.thirdMan(t,o,b.passer,b.target);}if(t.third&&(this.time>t.third.until||(b.owner&&b.owner.team!==t)||this.restartKind))t.third=null;this.tactic(t,o,bx);}
  const h=this.human;
  if(h)this.humanCtl(dt);
  const penWait=this.pen&&!this.pen.live;
  for(const p of this.all){
   if(h&&(p===h.ctrl||p===h.p2))continue;
   p.tgt=null;p.des=null;
   if(penWait&&b.owner!==p){p.des=[0,0];continue;}
   if(p.enterT>0){p.enterT-=dt;p.des=[0,0];p.fx=0;p.fy=1;continue;}
   if(p.role==='GK'&&p.diveT>0){this.gkAI(p,dt);continue;}
   if(p.stun>0||p.slide>0||p.upT>0){if(p.upT>0){p.des=[0,0];p.vx*=.8;p.vy*=.8;}if(p.role==='GK'&&b.owner===p&&p.upT>0)continue;continue;}
   const t=p.team;
   if(p.role==='GK'){this.gkAI(p,dt);continue;}
   // أي مدافع الكورة عدّت جنبه بيحاول يمد رجله ويقطعها (مش بس اللي بيضغط)
   if(b.owner&&b.owner.team!==t&&!b.inHands&&!this.restartKind&&this.phase==='play'&&b.z<.6){const dB=hyp(p.x-b.x,p.y-b.y);
    // لما حامل الكورة يعدّي جنب مدافع، المدافع بيحاول يقطعها فعلاً (مرة واحدة في كل مواجهة)
    // مايحاولش يقطع لو مش في المدى، أو لو هو ورا حامل الكورة والكورة مستخبية ورا جسمه (تدخل مستحيل من غير فاول)
    if(dB<3&&p.tcool<=0&&this.time-((p.chalT!=null?p.chalT:-9))>.32&&!p.tkL&&!this.tkBlocked(p,b.owner)&&this.tkTime(p)){p.chalOn=b.owner;p.chalT=this.time;const fr=((b.x-p.x)*p.fx+(b.y-p.y)*p.fy)/(dB||1)>.2;/* (v227) المدافع اللي بيضغط مابيدخلش غير لو فرصته المتوقعة ≥30% (كان بيدخل في أي حالة، ونص تدخلاته كانت من ورا وبتفشل)، غير كده بيفضل يضغط ويستنى لمسة أبعد */if(this.tkEst(p,TKL,true)>=.3&&Math.random()<(.55+aiLvl(t)*.04+p.st.react/400+((t.T||TACTICS.bal).press-.5)*.12-(b.owner.st.drib-60)/500)*(t.difficulty||DIFFICULTY.normal).tk*(fr?1:.65)*(.65+.35*(1-this.dribCtrl(b.owner)))){p.tcool=.6;this.tackle(p,false,true);if(p.stun>0)continue;}}
    else if(p.chalOn===b.owner&&((dB>2.6&&this.time-(p.chalT||0)>.8)||this.time-(p.chalT||0)>1.4))p.chalOn=null;}
   if(b.owner===p){this.carrierAI(p,dt);continue;}
   if(b.target===p&&!b.owner){this.receive(p);continue;}
   if(t.run&&t.run.p===p&&!this.restartKind&&(b.owner?b.owner.team===t:b.last&&b.last.team===t&&b.target&&b.target.team===t)){this.go(p,this.curvePt(p,t.run,t),1);continue;}/* (v131 E2) جاري overlap/underlap */
   if(t.third&&t.third.p===p&&!this.restartKind&&(b.owner?b.owner.team===t:b.target&&b.target.team===t)){this.go(p,this.curvePt(p,t.third,t),1);continue;}/* (v131 E2) جري الراجل التالت */
   if(p.spT&&!this.restartKind&&!b.owner&&b.target&&b.target.team!==t&&b.z>.4&&!p.wallP){const bt=b.target;if(hyp(p.x-bt.x,p.y-bt.y)<3.5){const og=this.ownG(t),q=[bt.x,bt.y],dx=og[0]-q[0],dy=og[1]-q[1],dd=hyp(dx,dy)||1;this.go(p,[q[0]+dx/dd*.55,q[1]+dy/dd*.55],1);continue;}}
   if(p.spT){if(this.restartKind||(!b.owner&&this.time-(this.spKick||-9)<2.2)){this.go(p,p.spT,this.restartKind?.75:.9);continue;}p.spT=null;p.wallP=0;}
   if(!b.owner&&b.target&&b.target.team===t&&!b.target.off&&this.time-b.passT<3.2){if((t.T||TACTICS.bal).tgt&&!window.__noTac2&&b.passFrom&&b.target!==p&&p.role!=='GK'&&p.role!=='DF'&&hyp(b.target.x-b.passFrom.x,b.target.y-b.passFrom.y)>22){if(t.sbK!==b.passT){t.sbK=b.passT;const tg0=b.target;t.sb=t.pl.filter(q=>q!==tg0&&q.role!=='GK'&&q.role!=='DF'&&!q.off).sort((a,z)=>hyp(a.x-tg0.x,a.y-tg0.y)-hyp(z.x-tg0.x,z.y-tg0.y)).slice(0,2);}const ix=t.sb.indexOf(p);if(ix>=0){this.goS(p,[clamp(b.target.x-t.dir*4,3,L-3),clamp(b.target.y+(ix?6:-6),3,W-3)],.95);continue;}}this.goS(p,this.shape(p,true),.8);continue;}
      if(b.owner&&poss===t.idx){const sp=t.sup&&t.sup.includes(p)&&p.supT;if(sp)this.goS(p,sp,.97);else this.goS(p,this.shape(p,true),.82);continue;}
   // (3B) عرضية الخصم في الهوا: المدافع اللي يقدر يوصل للكورة في متناول راسه الأول (مش بالضرورة الأقرب لمكانها دلوقتي) هو اللي يهاجمها،
   // والباقيين يفضلوا على رجالتهم. قبل كده اللي بيطلع للكورة كان بس "الضاغط" (الأقرب لمكان الكورة بعد 0.4 ث) — والمهاجم كان بيلمس 51% من العرضيات الأول
   if(!b.owner&&b.cross&&b.last&&b.last.team!==t&&!this.restartKind&&b.z>.3){if(t.airP!==b.passT){t.airP=b.passT;let bq=null,bt=9;for(const q of t.pl){if(q.role==='GK'||q.stun>0||(h&&(q===h.ctrl||q===h.p2)))continue;const rt=this.reachT(q,2.35,.95);if(rt<bt){bt=rt;bq=q;}}t.air=bq;}
    if(p===t.air){const pt=this.airPt(p,2.35);if(pt){this.go(p,pt,1);continue;}}}
   /* v346: عرضيتنا في الهوا: أقرب لاعب مش هو المستلم يجري على القائم التاني/نقطة الجزاء عشان نبقى اتنين في منطقة الخطورة بدل واحد */
   if(!b.owner&&b.cross&&b.last&&b.last.team===t&&!this.restartKind&&b.z>.5){if(t.xrunP!==b.passT){t.xrunP=b.passT;let xq=null,xd=1e9;for(const q of t.pl){if(q.role==='GK'||q===b.target||q.off||q.stun>0||(h&&(q===h.ctrl||q===h.p2)))continue;const d=hyp(q.x-b.x,q.y-b.y);if(d<xd){xd=d;xq=q;}}t.xrun=xq;}
    if(p===t.xrun){const g0=this.attG(t),tg0=b.target,farSide=tg0&&Math.abs(tg0.y-CY)>.5?-Math.sign(tg0.y-CY):-Math.sign(b.y-CY||1);this.go(p,[g0[0]-t.dir*7,clamp(CY+farSide*3.6,CY-9,CY+9)],1);continue;}}
   if(p!==t.chaser&&p!==t.second&&t.cut&&t.cut.p===p&&b.owner&&b.owner.team!==t&&!this.restartKind){this.go(p,t.cut.pt,.8);continue;}
   if(p===t.chaser){const c=b.owner;
    if(c&&c.team!==t&&(b.inHands||this.restartKind)){const md=this.restartKind==='throw'?3:10;const dx=p.x-b.x,dy=p.y-b.y,d=hyp(dx,dy)||1;this.go(p,b.inHands?this.shape(p,false):[b.x+dx/d*md,b.y+dy/d*md],.75);continue;}
    if(c&&c.team!==t){const g=this.ownG(t);const gx=g[0]-c.x,gy=g[1]-c.y,gd=hyp(gx,gy)||1;const dC=hyp(p.x-c.x,p.y-c.y);
     const goalSide=((p.x-c.x)*gx+(p.y-c.y)*gy)/gd>0;
     // لو الحامل لمس الكورة لمسة طويلة (بعدت عن رجله أكتر من 0.9 م) وهو مش طاير، المدافع القريب يقرّب على الكورة نفسها بدل ما يفضل يراقب
     const pressLevel=clamp((t.T||TACTICS.bal).press,0,1),approachRange=clamp(3.5+(0.5-pressLevel)*1.4,2.8,4.2),bAt=hyp(b.x-c.x,b.y-c.y),engage=goalSide&&p.tcool<=0&&p.stam>20&&!b.inHands&&bAt>.9&&(dC<2.5&&hyp(c.vx,c.vy)<5||
      // v129: الضغط العالي يهاجم حامل الكرة أبكر، والبلوك المنخفض يحافظ على مسافة أكبر.
      dC<approachRange&&(hyp(b.x-p.x,b.y-p.y)-.6)/(p.mse*.8)+.1<Math.min(this.nextTouch(p),(bAt-.5)/Math.max(.5,hyp(c.vx,c.vy)-hyp(b.vx,b.vy)*.5)));
     const fr=engage?null:this.fastBlock(p,c,g,dt);
     if(fr){}else if(!goalSide&&dC<(hyp(g[0]-c.x,g[1]-c.y)<26?8:3.2)&&(hyp(c.vx,c.vy)>1.5||hyp(g[0]-c.x,g[1]-c.y)<26)){/* (3C) قريب من مرماه بيلف من الجنب من مسافة أبعد (8 م) وحتى لو المهاجم ماشي ببطء: الجري المباشر في ضهر المهاجم جوه الصندوق كان مصدر كل ضربات الجزاء تقريباً */// (3A) جاي من ورا: يلف على جنب المهاجم بدل ما يخبط في ضهره (كان بيدي فاولات كتير)، ولما يبقى جنبه يميل عليه بالكتف
      const cs2=hyp(c.vx,c.vy),sl=cs2<1.5,ux=sl?c.fx:c.vx/cs2,uy=sl?c.fy:c.vy/cs2,lx=-uy,ly=ux,rl=(p.x-c.x)*lx+(p.y-c.y)*ly,ra=(p.x-c.x)*ux+(p.y-c.y)*uy,sg=Math.sign(rl)||1,lean=ra>-.7&&Math.abs(rl)<1.6&&p.stam>20&&p.tcool<=0;
      this.go(p,[c.x+c.vx*.25+lx*sg*(lean?.45:1)+ux*(lean?.15:.3),c.y+c.vy*.25+ly*sg*(lean?.45:1)+uy*(lean?.15:.3)],1);}
     else if(dC>approachRange||!goalSide)this.go(p,[c.x+gx/gd*1.3+c.vx*.3,c.y+gy/gd*1.3+c.vy*.3],1);else if(engage)this.go(p,[b.x+b.vx*.2+gx/gd*.35,b.y+b.vy*.2+gy/gd*.35],1);
     else{// مراقبة (jockey): يقف بين المهاجم والمرمى على مسافة مناسبة لسرعته، بيتوقع مكانه بعد 0.3 ث، ومايل ناحية نص الملعب عشان يوجّهه للخط الجانبي.
      // لو المهاجم واقف بالكورة أكتر من 1.2 ث يقرّب عليه يضغطه
      const cs=hyp(c.vx,c.vy),pcx=c.x+c.vx*.3,pcy=c.y+c.vy*.3,qd0=hyp(g[0]-pcx,g[1]-pcy)||1,wv=cs>2&&(c.vx*(g[0]-pcx)+c.vy*(g[1]-pcy))>0?.5:0,qx=(g[0]-pcx)/qd0*(1-wv)+(wv?c.vx/cs:0)*wv,qy=(g[1]-pcy)/qd0*(1-wv)+(wv?c.vy/cs:0)*wv,qd=hyp(qx,qy)||1;c.stillT=cs<1?(c.stillT||0)+dt:0;
      // (3B) في مدى التسديد (≤28 م من المرمى) بيقرّب أكتر (1–1.5 م بدل 1.45–2.1) عشان يقفل زاوية التسديدة — كان نص التسديدات من غير مدافع في 3 م
      const shR=hyp(g[0]-c.x,g[1]-c.y)<28,jd=c.stillT>1.2?1:shR?clamp(.9+cs*.07,.9,1.3):clamp(1.2+cs*.08,1.2,1.8),shade=clamp((CY-c.y)/20,-1,1)*.45;/* (23 نوفمبر — طلب عمر: ضغط أقرب ولعب إيجابي) */
      this.go(p,[pcx+qx/qd*jd,pcy+qy/qd*jd+shade],Math.min(1,(cs+1.2)/p.mse));}
     if(p.tcool<=0){const og=this.ownG(t),inBox=Math.abs(c.x-og[0])<17&&Math.abs(c.y-CY)<20.5;const dB=hyp(p.x-b.x,p.y-b.y),exposed=hyp(b.x-c.x,b.y-c.y)>.62,front=((p.x-c.x)*c.fx+(p.y-c.y)*c.fy)/(dC||1)>-.35;const skill=(.5+t.R/200)*(1+(t.str||0)*.25)*(h&&c===h.ctrl?.85:1);
      // (2.4) فرصة الصراع: المدافع جنبه أو قدامه (مش وراه)، الكورة مش متغطية بجسم المهاجم، في المدى (≤1 م) وبعيدة عن رجل المهاجم (≥0.6 م)،
      // والأهم: لحظة التلامس (بعد مدة الخطوة) هتيجي في نص المسافة بين لمستين للمهاجم (الكورة بعيدة عن رجله)، مش قبل اللمسة الجاية مباشرة.
      // قبل كده القرار كان كل 0.6 ث في لحظة عشوائية فكان بيفوّت اللحظات دي ويجري جنبه ثواني (اتشاف في الـ 3D)، ولو اتدخل والكورة ممدودة
      // كان التلامس بيحصل بعد ما المهاجم يلمسها ويرجعها (مكسب ~10%). باقي الحالات زي ما هي: يستنى اللمسة الطويلة
      const bAtt=hyp(b.x-c.x,b.y-c.y),phC=this.touchPhaseAt(c,TKL),contest=front&&dB<=1&&bAtt>=.6&&!this.tkBlocked(p,c)&&phC>=.25&&phC<=.75&&this.tkEst(p,TKL,true)>=.45;
      if(front&&dB<3&&this.time-(p.tkW||-9)>(contest?.15:.45)&&this.tkTime(p)){p.tkW=this.time;// يستنى اللمسة الطويلة: لو الكورة لازقة في رجل المهاجم نادراً ما يتدخل
       const pr=contest?.65:(.15+.55*(1-this.dribCtrl(c)));/* (23 نوفمبر — طلب عمر: محاولات قطع أكتر) */
       if(Math.random()<pr*skill*(t.difficulty||DIFFICULTY.normal).tk*(.6+.4*p.stam/100))this.tackle(p,false,inBox&&Math.random()<.8);}
      else if(!inBox&&dC>1.6&&dC<2.8&&hyp(c.vx,c.vy)>4&&Math.random()<dt*(front?.12:.25)*skill*(t.difficulty||DIFFICULTY.normal).tk&&this.slideAim(p))this.tackle(p,true);/* (final) الـ AI بيزحلق بس لو نقطة التقاطع في متناوله (slideAim) — من ورا أو من الجنب/قدّام لما التدخل الواقف مش هيوصل (أبعد من 1.6 م). قبل كده كان بيزحلق من ورا بس، ومعظمها مستحيل (3.8–9% نجاح) */}}
    else if(!b.owner&&b.target&&b.target.team!==t&&b.z>.6&&!(b.target===b.last&&b.target.bigT>0)&&this.time-b.passT<.2)this.go(p,this.shape(p,false),.9);/* (2.3) لمسة طويلة لنفسه (bigTouch بس، مش السيطرة/التخميد) مش تمريرة: المدافع مايرجعش لمكانه، بيروح لمكان الكورة المتوقع */else this.go(p,b.owner?[pbx,pby]:this.intercept(p),1);continue;}
   if(p===t.second&&b.owner&&b.owner.team!==t&&!this.restartKind){const g=this.ownG(t);const dx=g[0]-b.x,dy=g[1]-b.y,d=hyp(dx,dy)||1;const sd=clamp(7-(t.str||0)*3-((t.T||TACTICS.bal).press-.5)*4,3,10);// المدافع التاني بيغطي: بين الكورة والمرمى، ولو الكورة على الطرف قريب من مرمانا بيقفل الطريق الداخلي
    const ins=Math.abs(b.y-CY)>9&&d<40?Math.sign(CY-b.y)*Math.min(2.5,(Math.abs(b.y-CY)-9)*.25):0;this.go(p,[b.x+dx/d*sd,b.y+dy/d*sd+ins],.92+Math.max(0,t.str||0)*.06);continue;}
   // الرقابة بتفضل شغالة وهي الكورة في الهوا من تمريرة/عرضية الخصم (قبل كده أول ما الكورة تسيب رجل الممرر كل المدافعين يرجعوا لمكانهم في الخطة)
   if(t.mk&&t.mk.has(p)&&!this.restartKind&&(b.owner?b.owner.team!==t:(b.last&&b.last.team!==t&&b.target&&b.target.team!==t))){const q=t.mk.get(p),og=this.ownG(t),gx=og[0]-q.x,gy=og[1]-q.y,gd=hyp(gx,gy)||1,bx2=b.x-q.x,by2=b.y-q.y,bd2=hyp(bx2,by2)||1;
    this.go(p,[q.x+q.vx*.25+gx/gd*.9+bx2/bd2*.35,q.y+q.vy*.25+gy/gd*.9+by2/bd2*.35],.95);continue;}
   /* (v131 E2) الارتداد الدفاعي: بعد ضياع الكورة المدافع/لاعب الوسط اللي متقدم عن الكورة (مش بين الكورة ومرماه) بيرجع لمكانه بسرعة شبه كاملة بدل 0.76
      (الظهير اللي طلع overlap كان بيرجع ماشي). المهاجمين بيفضلوا بسرعتهم العادية — مش الفريق كله بيجري ورا الكورة. محتاج لياقة (>25) */
   {const opp=this.possS!==t.idx&&(b.owner?b.owner.team!==t:b.last&&b.last.team!==t);const X=v=>t.dir===1?v:L-v;
    if(opp&&!this.restartKind&&(p.role==='DF'||p.role==='MF')&&p.stam>25&&X(p.x)>X(b.x)-2){this.goS(p,this.shape(p,false),p.role==='DF'?.98:.9);continue;}}
   /* (v187) ضغط المدافعين: لما حامل كورة الخصم يبقى جوه ~14 م من أقرب مدافع/لاعب وسط (غير المضغوط والمغطّي)، اللاعب ده بيتقدم يضيّق عليه من ناحية المرمى بدل ما يستنى الكورة تيجي */
   if(!this.restartKind&&this.phase==='play'&&b.owner&&b.owner.team!==t&&!b.inHands&&(p.role==='DF'||p.role==='MF')&&p.stam>30&&!(this.human&&b.owner===this.human.ctrl)){/* v346: مفيش ضاغط تالت على لاعبك: الضغط المزدوج يفضل بس */if(t._cl3T!==this.time){t._cl3T=this.time;t._cl3=null;let bd=clamp(14-((t.T||TACTICS.bal).press<.5?(.5-(t.T||TACTICS.bal).press)*5:0)+Math.max(0,(t.T||TACTICS.bal).press-.5)*4,9,16),c=b.owner;for(const q of t.pl){if(q.role==='GK'||q.role==='FW'||q===t.chaser||q===t.second||q.stun>0||q.upT>0||q.off||this.human&&(q===this.human.ctrl||q===this.human.p2))continue;if(t.dir*(q.x-c.x)>4)continue;const d=hyp(q.x-c.x,q.y-c.y);if(d<bd){bd=d;t._cl3=q;}}}
    if(t._cl3===p){const c=b.owner,g=this.ownG(t),gx=g[0]-c.x,gy=g[1]-c.y,gd=hyp(gx,gy)||1,sd=3.4+(1-(t.T||TACTICS.bal).press)*1.6;this.goS(p,[c.x+c.vx*.3+gx/gd*sd,c.y+c.vy*.3+gy/gd*sd],.86);continue;}}
   {const coh=!window.__noCoh&&this.possS!==t.idx&&(p.role==='DF'||p.role==='MF');this.goS(p,this.shape(p,this.possS===t.idx),coh?.88:.76);/* (v358) المدافع/لاعب الوسط بيرجع أسرع شوية وقت الارتداد عشان الخطوط ما تتباعدش */}
  }
  if(this.restartKind&&b.owner&&this.restartKind!=='pen'){const md=this.restartKind==='throw'?3:this.restartKind==='ko'?9.15:9.15;const ot=this.other(b.owner.team);for(const q of ot.pl){if(!q.tgt||q.wallP||q.role==='GK')continue;const dx=q.tgt[0]-b.x,dy=q.tgt[1]-b.y,d=hyp(dx,dy)||1;if(d<md)q.tgt=[b.x+dx/d*md,b.y+dy/d*md];}
   if(this.restartKind==='ko'){for(const tt of this.t)for(const q of tt.pl){if(!q.tgt||q===b.owner||q===this.koMate)continue;const own=tt.dir===1?q.tgt[0]>CX-.5:q.tgt[0]<CX+.5;if(own)q.tgt=[CX-tt.dir*.6,q.tgt[1]];}}}
 }
 // (v131 E2) انطلاقة الظهير: لما جناحنا معاه الكورة في نص ملعب الخصم قريب من الخط، الـ AI بيقرر (مش كل مرة):
 //  • overlap — الظهير يجري برّه الجناح لقدام، بس لو الممر اللي برّه فاضي (مافيش خصم في 5 م من النقطة) والجناح مش لازق في الخط،
 //    وفيه تغطية ورا (3 مدافعين غيره + لاعب وسط تحت الكورة) ولياقته فوق 45. الاحتمال بيزيد مع خطة الأطراف/الانطلاقات (runs × width)
 //  • underlap — لو الممر برّه مقفول أو الجناح على الخط: الظهير (لو التغطية موجودة) أو لاعب الوسط اللي في نفس الناحية يجري في القناة الداخلية
 // الانطلاقة بتفضل 3.5–4 ث طول ما نفس الجناح معاه الكورة، والجاري بيتشال من أدوار المساندة. t.run.done بيتسجّل لما ياخد الكورة
 /* v347: جري منحني: بدل خط مستقيم للنقطة، الجاري بيتجه لنقطة مزاحة جنب (بعيد عن أقرب خصم للخط) والإزاحة بتقل كل ما يقرب لحد ما توصل للنقطة الأصلية (قوس، مش زاوية) */
 curvePt(p,r,t){const pt=r.pt;if(window.__noCurve||!pt)return pt;const dx=pt[0]-p.x,dy=pt[1]-p.y,d=hyp(dx,dy);if(d<5)return pt;const nx=-dy/d,ny=dx/d;const o=this.other(t);let sg=r.cs;if(!sg){let sc=0;for(const q of o.pl){if(q.role==='GK')continue;const rx=q.x-p.x,ry=q.y-p.y,al=(rx*dx+ry*dy)/d;if(al<0||al>d)continue;const lat=rx*nx+ry*ny;if(Math.abs(lat)<9)sc+=Math.sign(lat)*(9-Math.abs(lat));}sg=sc>0?-1:sc<0?1:(Math.sign((CY-p.y)*ny)||1);r.cs=sg;}const mag=clamp(d*.3,0,5);return[clamp(pt[0]+nx*sg*mag,2,L-2),clamp(pt[1]+ny*sg*mag,2.5,W-2.5)];}
 runPt(t,c,kind,fw,lat){const side=Math.sign(c.y-CY)||1,ax=c.x+t.dir*(fw||(kind==='overlap'?9:7)),y=CY+side*(lat||(kind==='overlap'?30.5:11)),offX=t.dir===1?L-2:2;/* مفيش تسلل: الانطلاقة ممكن توصل لحد خط المرمى */
  return[clamp(t.dir===1?Math.min(ax,offX):Math.max(ax,offX),2,L-2),clamp(y,2.5,W-2.5)];}
 /* v347: مرّر وانطلق: بعد تمريرة أرضية قصيرة/متوسطة في نص الخصم، الممرر بيجري بقوس لمساحة قدّام المستلم، والمستلم بيرجّعها له (نفس منطق الجاري overlap/underlap) */
 followRun(p,q,thru,lob,kind){if(window.__noFollow||kind||lob||p.role==='GK'||q.role==='GK'||q===p||p.stun>0||p.stam<45)return;const t=p.team,h=this.human;if(h&&(p===h.ctrl||p===h.p2))return;if(t.run&&this.time<t.run.until)return;const bx=t.dir===1?q.x:L-q.x;if(bx<48||bx>90)return;const d0=hyp(q.x-p.x,q.y-p.y);if(d0<5||d0>22)return;const TT=t.T||TACTICS.bal;if(Math.random()>clamp(.14+.35*TT.runs+(window.__noTac2?0:(TT.oneTwo||0)),.1,.75)*(t.difficulty&&t.difficulty.run||1)*(t.idx===this.hT()?1.3:1))return;/* (v417n) جري الزميل قدّام الكورة لفريقك أكتر */const o=this.other(t);let best=null,bv=5;for(const [fw,lat] of [[9,0],[11,8],[11,-8],[7,11],[7,-11]]){const pt=[clamp(q.x+t.dir*fw,2,L-2),clamp(q.y+lat,4,W-4)];let op=9;for(const z of o.pl)op=Math.min(op,hyp(z.x-pt[0],z.y-pt[1]));const tR=hyp(pt[0]-p.x,pt[1]-p.y)/((p.mse||7)*.95);if(tR>3||op<4.5)continue;let lane=9;for(const z of o.pl)lane=Math.min(lane,segDist(z.x,z.y,q.x,q.y,pt[0],pt[1]));if(lane<1.8)continue;const v=Math.min(op,8)+Math.min(lane,4)-tR*1.2;if(v>bv){bv=v;best=pt;}}if(!best)return;t.run={p,kind:'follow',carrier:q,until:this.time+3.2,pt:best,t0:this.time,fol:1};this.followN=(this.followN||0)+1;}
 flankRun(t,o,c,TT){const h=this.human,r=t.run;
  if(r&&this.time<r.until&&!(r.p.stun>0)&&r.p!==c){if(r.carrier===c&&r.kind!=='follow')r.pt=this.runPt(t,c,r.kind,r.fw,r.lat);return r;}/* الانطلاقة بتكمّل لحد آخر وقتها حتى لو الكورة اتنقلت لزميل تاني */
  t.run=null;const starCar=h&&h.lock&&c===h.ctrl&&c.team.idx===h.team;
  if((!starCar&&((c.role!=='FW'&&!(TT.ovl&&c.role==='MF'&&!window.__noTac2))||Math.abs(c.by-34)<=13))||(h&&c.team.idx===h.team&&h.lockRuns))return null;
  const bxT=t.dir===1?c.x:L-c.x;if(bxT<55||bxT>94||(!starCar&&Math.abs(c.y-CY)<17))return null;
  if(c.runChk!==c.takeAt){c.runChk=c.takeAt;c.runRoll=Math.random();}/* قرعة واحدة لكل استلام للجناح، والظروف بتتراجع كل 0.3 ث طول ما هو معاه الكورة */
  const side=Math.sign(c.y-CY),gs=q=>(t.dir===1?q.x:L-q.x)<bxT-5,fb=t.pl.find(p=>p.role==='DF'&&Math.abs(p.by-34)>13&&Math.sign(p.y-CY)===side);
  const cov=t.pl.filter(q=>q.role==='DF'&&q!==fb&&gs(q)).length>=3&&t.pl.some(q=>q.role==='MF'&&gs(q));
  const okP=q=>q&&!(q.stun>0)&&q.stam>45&&!(h&&(q===h.ctrl||q===h.p2));
  const touch=Math.abs(c.y-CY)>29.5,fbOk=okP(fb)&&cov&&(t.dir===1?fb.x:L-fb.x)<bxT+2&&(t.dir===1?fb.x:L-fb.x)>bxT-20&&hyp(fb.x-c.x,fb.y-c.y)<26,want=clamp((.2+.5*TT.runs*Math.min(1.3,TT.width)+(starCar?.3:0)+(TT.ovl&&!window.__noTac2?.25:0))*(t.difficulty.run||1)*(t.idx===this.hT()?1.35:1),.1,.95);/* (v417n) فريقك بيجري أكتر */
  const ov=this.runPt(t,c,'overlap'),free=(pt,rd)=>o.pl.every(q=>hyp(q.x-pt[0],q.y-pt[1])>rd);
  if(fbOk&&!touch&&free(ov,5)&&o.pl.every(q=>segDist(q.x,q.y,fb.x,fb.y,ov[0],ov[1])>1.5)){if(c.runRoll<want)return t.run={p:fb,kind:'overlap',carrier:c,until:this.time+4,pt:ov,t0:this.time};return null;}
  /* (final) الـ underlap: بدل نقطة واحدة ثابتة (11 م من النص) بيختار من 6 نقط (5/8 م قدّام × 9/12/15 م من النص) ومن جاريين (الظهير أو لاعب الوسط) اللي بتعمل أحسن
     خيار تمرير: الجاري لازم يوصل مش متأخر عن أقرب خصم (غير اللي بيضغط الجناح — ده مشغول بيه) بأكتر من 1.8 ث (لو متأخر أكتر الخصم بيستلمها)، الممر من الجناح مفتوح 1.6 م وطريق الجاري مش مقفول.
     القيمة = المساحة عند النقطة + فتحة الممر − وقت الوصول، ولازم تعدّي 5 — غير كده مفيش جري (الجناح يلعب لوحده) بدل جري لمكان فيه مدافع.
     قبل كده: سيناريو C (الجناح على الخط) كان بيبعت underlap لنقطة المدافع بيوصلها في 0.2–0.5 ث، والكورة كانت بتضيع 15 من 40 */
  if(touch||!free(ov,5)){const mf=t.pl.filter(p=>p.role==='MF'&&okP(p)&&Math.sign(p.y-CY)===side).sort((a,z)=>hyp(a.x-c.x,a.y-c.y)-hyp(z.x-c.x,z.y-c.y))[0];
   let best=null,bv=5;for(const [fw,lat] of [[5,9],[8,9],[5,12],[8,12],[5,15],[8,15]]){const pt=this.runPt(t,c,'underlap',fw,lat);for(const q of [fbOk?fb:null,mf]){if(!q)continue;
    const tR=hyp(pt[0]-q.x,pt[1]-q.y)/((q.mse||7)*.95);if(tR>3)continue;let tO=9,sp=9,lane=9,path=9;
    for(const z of o.pl){const dz=hyp(z.x-pt[0],z.y-pt[1]);sp=Math.min(sp,dz);if(hyp(z.x-c.x,z.y-c.y)>3.5)tO=Math.min(tO,dz/((z.mse||7)*.9));lane=Math.min(lane,segDist(z.x,z.y,c.x,c.y,pt[0],pt[1]));path=Math.min(path,segDist(z.x,z.y,q.x,q.y,pt[0],pt[1]));}
    if(tR>tO+1.8||lane<1.6||path<1.2)continue;const v=Math.min(sp,8)+Math.min(lane,4)-tR*1.2;if(v>bv){bv=v;best={p:q,kind:'underlap',carrier:c,until:this.time+3.5,pt,fw,lat,t0:this.time};}}}
   if(best&&c.runRoll<want)return t.run=best;}
  return null;}
 // (v131 E2) الراجل التالت: لما A يمرر لـ B، بيدوّر على زميل C يقدر يجري لمساحة فاضية قدّام B (9–15 م ناحية المرمى، في نص ملعب الخصم بس،
 // مافيش خصم في 4 م منها، والممر من B ليها مفتوح بهامش 2.4 م، ويوصلها في ≤2.6 ث ولياقته فوق 40). مش كل تمريرة: احتمال حسب runs في الخطة،
 // ولو مافيش مساحة حقيقية مافيش جري. B لما يستلم يقدر يديها لـ C على طول (مش إجباري)
 thirdMan(t,o,a,bR){const h=this.human,TT=t.T||TACTICS.bal;const tl=this.landT();if(tl>.05&&this.ball.z>1)return;
  const ex=bR.x,ey=bR.y,offX=L-2;/* مفيش تسلل: الجري مش بيتقفل على خط التسلل */let best=null,bs=-1e9;
  for(const c of t.pl){if(c===a||c===bR||c.role==='GK'||c.stun>0||c.stam<40||(h&&(c===h.ctrl||c===h.p2))||(t.run&&t.run.p===c))continue;
   const cx=t.dir===1?c.x:L-c.x,bxT=t.dir===1?ex:L-ex;if(bxT<45)return;if(c.role==='DF'&&Math.abs(c.by-34)<13)continue;
   for(const fw of [9,12,15])for(const lat of [-9,-4,4,9]){const tx=Math.min(bxT+fw,offX),ty=clamp((t.dir===1?ey:W-ey)+lat,4,W-4);if(tx<bxT+6)continue;const w=t.dir===1?[tx,ty]:[L-tx,W-ty];
    const dc=hyp(w[0]-c.x,w[1]-c.y);if(dc/(c.mse*.95)>2.6||dc<4)continue;let sp=9;for(const q of o.pl)sp=Math.min(sp,hyp(q.x-w[0],q.y-w[1]));if(sp<4)continue;
    if(o.pl.some(q=>segDist(q.x,q.y,ex,ey,w[0],w[1])<2.4))continue;const sc=Math.min(sp,8)+fw*.15-dc*.12+(c.role==='FW'?.5:0);if(sc>bs){bs=sc;best={p:c,pt:w};}}}
  /* (v133) كل ما المساحة اللي قدام C أوضح (bs أعلى من 7) الجري أكتر احتمالاً (+ لحد 0.35): مساحة 8 م فاضية قدام الجاري كانت بتتساب 73% من المرات في الخطة المتوازنة */
  const starIn=h&&h.lock&&h.ctrl&&(a===h.ctrl||bR===h.ctrl);
  if(best&&bs>6&&Math.random()<Math.min(.95,(.12+.3*TT.runs+(window.__noTac2?0:(TT.thr||0))+clamp((bs-7)*.12,0,.35)+(starIn?.3:0))*(t.difficulty.run||1))){t.third={p:best.p,pt:best.pt,b:bR,a,until:this.time+3.5,t0:this.time};}}
 tacAuto(t,o){if(this.demo||!t.tacS||this.phase!=='play')return;if(t.tacMode==='fixed'){const stable=TACTICS[t.tacK]||TACTICS.bal;if(t.T!==stable)t.T=stable;return;}if(this.time<(t.tacNext||0))return;t.tacNext=this.time+3;const m=this.minute(),me=this.score[t.idx],op=this.score[o.idx],diff=me-op,S=t.tacS;if(m-t.tacM<6)return;
  let want=S.main;const down=t.pl.length<o.pl.length,up=t.pl.length>o.pl.length;
  if(down)want=S.pr;else if(up&&diff<=0)want=S.ch;
  else if(diff<0&&(m>=55||diff<=-2&&m>=30))want=S.ch;
  else if(diff>0&&(m>=70||diff>=2&&m>=55))want=S.pr;
  else if(diff===0&&m>=78&&t.R>o.R+4)want=S.ch;
  if(want===t.tacK)return;t.tacK=want;t.T=TACTICS[want];t.tacM=m;t.tacSw++;this.tacSw++;
  if(!this.banner)this.banner={t:t.name+' غيّر الخطة',s:TACTICS[want].n,life:2.6,small:true};this.ev('tacsw',{team:t.idx,tac:want});}
 tactic(t,o,bx){const b=this.ball,c=b.owner;
  if(c){if(c.team===t){if(!t._had){t._had=1;t.wonAt=this.time;}}else t._had=0;}/* v398: لحظة خطف الكورة (للمرتدة العمودية) */
  this.tacAuto(t,o);
  let mn=105;for(const q of o.pl){if(q.role==='GK')continue;const qx=t.dir===1?q.x:L-q.x;if(qx<mn)mn=qx;}
  const TT=t.T||TACTICS.bal;let dl=clamp(16+(bx-52.5)*.5+(bx>70?4:0)+(t.str||0)*5+TT.line,bx<20?6.5:bx<30?10.5:12.5,50);dl=Math.max(8,Math.min(dl,mn-.4));t.dl=t.dl==null?dl:t.dl+(dl-t.dl)*.12;
  if(this.time<(t.tacAt||0))return;t.tacAt=this.time+.3;t.sup=null;t.cut=null;if(this.restartKind||!c)return;const h=this.human;
  if(c.team!==t)t.run=null;
  if(c.team===t){this.flankRun(t,o,c,TT);const pool=t.pl.filter(p=>p!==c&&p.role!=='GK'&&p.stun<=0&&!(t.run&&t.run.p===p)&&!(h&&(p===h.ctrl||p===h.p2)));const cand=[];
   const bxn=t.dir===1?c.x:L-c.x;/* (v178) في التلت الأخير (الكورة بعد 70 م) الدور الرابع بقى جري تاني جوه الصندوق (القائم البعيد) بدل التغطية: كان في الصندوق لاعب واحد بس */const P2=t.idx===this.hT()&&!(typeof window!=='undefined'&&window.__noPhase2);const roles=['near','wide','box',bxn>70&&t.pl.some(q=>q.role==='FW')?'box2':'cover'].concat(P2?['run','back']:[]);/* v410 فاز2: دورين جداد — جري ورا الدفاع (run) ودعم خلف الكورة (back) */for(const role of roles){let best=null,bs=-1e9;for(const p of pool){if(cand.includes(p))continue;const d=hyp(p.x-c.x,p.y-c.y),fwd=(p.x-c.x)*t.dir,wing=Math.abs(p.by-CY)>13,cb=p.role==='DF'&&!wing;let v=-d*.3;if(role==='near')v-=Math.abs(fwd-3)*.12;else if(role==='wide')v+=(wing?7:0)+Math.min(Math.abs(p.y-c.y),18)*.15;else if(role==='box'||role==='box2')v+=(p.role==='FW'?8:p.role==='MF'?4:-7)+clamp(fwd,0,14)*.12;else v+=(p.role==='MF'?6:p.role==='DF'?4:-5)-Math.abs(fwd+8)*.15;if(cb&&role!=='cover'&&bx>50)v-=16;if(v>bs){bs=v;best=p;}}if(best){best.supRole=role;cand.push(best);}}
   t.sup=cand;const used=[]; // Four distinct support jobs, evaluated only at the existing tactic cadence.
   const uC=!!(h&&c===h.ctrl&&c.team.idx===h.team&&!window.__noSup);const prs=uC&&o.pl.some(q=>q.role!=='GK'&&hyp(q.x-c.x,q.y-c.y)<3.2);/* v347: لما لاعبك ماسك الكورة: الزميل القريب بيقرب (7 م، أو 6 م تحت الضغط) ويسمح له بزاوية أخلف شوية = خيار تمرير قريب */cand.forEach((p,k)=>{let best=null,bs=-1e9;const SUPB=t.idx===this.hT()&&!(typeof window!=='undefined'&&window.__noSupBoost);const SUP=SUPB?[7,11,15,9]:[9,12,18,10];/* v410: دعم هجومي لفريقك — الزميل القريب أقرب (7 م) ودعم المنطقة أقرب (15 م) والتغطية أضيق */const role=p.supRole,rr=({box2:14,run:18,back:10,cover:SUP[3],wide:SUP[1],box:SUP[2],near:(uC&&role==='near')?(prs?6:7.5):SUP[0]})[role]*(window.__noTac2?1:(TT.supK||1));for(let a=0;a<14;a++){const an=a/14*6.2832,px=c.x+Math.cos(an)*rr,py=c.y+Math.sin(an)*rr;if(px<2||px>L-2||py<2.5||py>W-2.5)continue;const fwd=(px-c.x)*t.dir;if(role==='back'?(fwd>-3||fwd<-14):role==='cover'?(fwd> -3||fwd< -10):fwd<(role==='near'?(uC&&prs?-7:(TT.tri&&!window.__noTac2?-7:-3)):role==='wide'?0:7))continue;if(role==='box2'&&Math.abs(py-c.y)<6)continue;const tx=t.dir===1?px:L-px;
     let open=9;for(const q of o.pl){open=Math.min(open,segDist(q.x,q.y,c.x,c.y,px,py)*1.5,hyp(q.x-px,q.y-py));}
     const inBox=tx>87&&Math.abs(py-CY)<18,wide=Math.abs(py-c.y)>9;let sc=Math.min(open,6)-hyp(px-p.x,py-p.y)*.12+(role==='box'||role==='box2'?fwd*.42*(SUPB?1.45:1)*(TT.trans&&!window.__noTac2&&this.time-(t.wonAt||-99)<4.5?1.8:1)+(inBox?(SUPB?9:5):0):role==='wide'?(wide?4:0)+fwd*.12:role==='cover'?-Math.abs(fwd+7)*.3:role==='run'?(fwd>12?fwd*.55+7:0)+(inBox?3:0)+(open>4?2:-3):role==='back'?-fwd*.35+(open>4?2:-2):fwd*.12);for(const u of used)if(hyp(u[0]-px,u[1]-py)<7)sc-=4;if(sc>bs){bs=sc;best=[px,py];}}
    p.supT=best;if(best)used.push(best);});}
  else if(bx<(t.idx===this.hT()&&!(typeof window!=='undefined'&&window.__noDefBoost)?80:68)){const rc=o.pl.filter(q=>q!==c&&q.role!=='GK').sort((a,q)=>hyp(a.x-c.x,a.y-c.y)-hyp(q.x-c.x,q.y-c.y)).slice(0,2);let tgt=null;for(const q of rc){if(!tgt||(q.x-tgt.x)*o.dir>0)tgt=q;}
   if(tgt){const og=this.ownG(t);if(hyp(tgt.x-og[0],tgt.y-og[1])>hyp(c.x-og[0],c.y-og[1])+2)tgt=null;}if(tgt){const pt=[c.x+(tgt.x-c.x)*.5,c.y+(tgt.y-c.y)*.5];let bp=null,bd=8;for(const p of t.pl){if(p.role==='GK'||p===t.chaser||p===t.second||p.stun>0||(h&&(p===h.ctrl||p===h.p2)))continue;const d=hyp(p.x-pt[0],p.y-pt[1]);if(d<bd){bd=d;bp=p;}}if(bp)t.cut={p:bp,pt};}}
  // (3B) رقابة داخل/حوالين منطقة الجزاء: لما الخصم معاه الكورة قريب من مرمانا (≤45 م)، كل مهاجم خطير (≤25 م من المرمى) بياخد مدافع
  // واحد (الأقرب، مش اللي بيضغط ولا اللي بيغطي ولا اللي بيقطع خط التمرير ولا اللاعب اللي البشري ماسكه) يقف بينه وبين المرمى.
  // قبل كده الدفاع كان منطقة بس: الخط يقف على مسافة ثابتة والمهاجم اللي يجري جوه الصندوق محدش بيتبعه (95% من العينات من غير رقيب في 2 م)
  {const pm=t.mk;t.mk=null;if(c.team!==t){const og=this.ownG(t);if(hyp(b.x-og[0],b.y-og[1])<45){const dng=o.pl.filter(q=>q!==c&&q.role!=='GK'&&!q.off&&hyp(q.x-og[0],q.y-og[1])<25&&Math.abs(q.y-CY)<26).sort((a,q)=>hyp(a.x-og[0],a.y-og[1])-hyp(q.x-og[0],q.y-og[1]));
   const free=t.pl.filter(p=>p.role!=='GK'&&p.role!=='FW'&&p!==t.chaser&&p!==t.second&&!(t.cut&&t.cut.p===p)&&!(p.stun>0)&&!(h&&(p===h.ctrl||p===h.p2)));t.mk=new Map();const taken=new Set();
   // ثبات: نفس المدافع يفضل على نفس المهاجم طول ما هو قريب منه (مش كل 0.3 ث يتبدلوا)
   if(pm)for(const [p,q] of pm)if(free.includes(p)&&dng.includes(q)&&hyp(p.x-q.x,p.y-q.y)<20){t.mk.set(p,q);taken.add(q);}
   for(const q of dng){if(taken.has(q))continue;let bp=null,bd=18;for(const p of free){if(t.mk.has(p))continue;const d=hyp(p.x-q.x,p.y-q.y);if(d<bd){bd=d;bp=p;}}if(bp){t.mk.set(bp,q);taken.add(q);}}}}}}
 go(p,tg,f){if(tg&&!this.restartKind&&!(typeof window!=='undefined'&&window.__noOffside)){const o=this.ball.owner;if(o&&o.team===p.team&&o!==p){const t=p.team,lim=Math.max(CX,this.offLine(t)-.6);if(this.offAdv(t,tg[0])>lim)tg=[t.dir===1?lim:L-lim,tg[1]];}}/* (v354) الـAI بيستنى على خط التسلل وزميله معاه الكورة */p.tgt=tg;p.spd=p.mse*f;}
 goS(p,tg,f){const k=Math.min(1,(this._dt||.016)*2.2);if(!p.sT||hyp(p.sT[0]-tg[0],p.sT[1]-tg[1])>14)p.sT=[tg[0],tg[1]];else{p.sT[0]+=(tg[0]-p.sT[0])*k;p.sT[1]+=(tg[1]-p.sT[1])*k;}const d=hyp(p.sT[0]-p.x,p.sT[1]-p.y);if(d<.9){p.tgt=null;p.des=[0,0];return;}this.go(p,[p.sT[0],p.sT[1]],f*(d<3?.55+d*.15:1));}
 landT(){const b=this.ball;if(b.z<.3&&b.vz<=.5)return 0;return(b.vz+Math.sqrt(b.vz*b.vz+19.6*b.z))/9.8;}
 // أول لحظة يقدر لاعب يوصل فيها للكورة وهي في متناول راسه/جسمه (للكور العالية)
 // أحسن مستلم للكورة العالية: لو المقصود مش هيلحقها وزميل تاني أقرب لمكان نزولها، الزميل ده ياخدها
 airPick(){const b=this.ball,tg=b.target;if(b.owner||!tg||b.cross||b.shot||b.z<.5||this.restartKind||b.apk===b.passT)return;b.apk=b.passT;if(this.landT()<.6)return;const h=this.human;if(h&&tg===h.ctrl)return;
  const tT=this.reachT(tg,2.35);let bq=null,bt=tT-.5;for(const q of tg.team.pl){if(q===tg||q.role==='GK'||q.off||q.stun>0||q===b.passer)continue;const t=this.reachT(q,2.35);if(t<bt){bt=t;bq=q;}}
  if(bq&&tT>this.landT()+.2){b.target=bq;if(h&&!h.lock&&!h.auto&&bq.team.idx===h.team)h.ctrl=bq;}}
 reachT(q,zCap,slow){const b=this.ball,tl=this.landT(),ms=q.mse*(slow||.9);for(let t=.05;t<=3.2;t+=.05){if(tl>0&&t<tl){const zt=b.z+b.vz*t-4.9*t*t;if(zt>zCap)continue;}const c=this.ballAt(t);if(hyp(c[0]-q.x,c[1]-q.y)/ms+.12<=t)return t;}return 9;}
 // (v131 A2) أحسن نقطة استلام في اتجاه الجويستيك (ux,uy): من النقط اللي يقدر يوصلها قبل الكورة، الأكتر توافقاً مع الاتجاه (وأبدر شوية)
 stickRecv(p,ux,uy){const ms=p.mse*.95,NW=!window.__oldRecv;let best=null,bs=-1e9,bt=0,tE=-1;const opp=NW?this.other(p.team).pl.filter(o=>o.role!=='GK'&&!(o.stun>0)&&hyp(o.x-p.x,o.y-p.y)<25):[];for(let t=.1;t<=3;t+=.05){const q=this.ballAt(t);if(q[0]<.5||q[0]>L-.5||q[1]<.5||q[1]>W-.5)break;const dx=q[0]-p.x,dy=q[1]-p.y,d=hyp(dx,dy);if(d/ms+.1>t)continue;if(NW){/* (v397) العصا بتختار نقطة الاستلام بس من النقط اللي لاعبك بيوصلها قبل أي خصم، ومش أبعد من 0.6 ث بعد أبدر نقطة يقدر يوصلها: كان بيجري مع العصا لنقطة بعيدة على مسار الكورة والمدافع ياخدها قبله (استلام 53% وانت ماسك العصا مقابل 74% من غيرها) */if(tE<0)tE=t;if(t>tE+.6)break;let beat=false;for(const o of opp){if(hyp(q[0]-o.x,q[1]-o.y)/(o.mse*.95)+.05<t){beat=true;break;}}if(beat)continue;}const al=d<.5?1:(dx*ux+dy*uy)/d;if(al<.2)continue;const sc=al*2+Math.min(d,8)*.1-t*.35;if(sc>bs){bs=sc;best=q;bt=t;}}
  if(!best)return false;const d=hyp(best[0]-p.x,best[1]-p.y),need=d/Math.max(bt-.05,.05);this.go(p,[best[0]+ux*.6,best[1]+uy*.6],clamp(Math.max(need,hyp(p.vx,p.vy)*.8)/p.mse,.35,1.03));p.runThru=true;p.des=null;return true;}
 receive(p){const b=this.ball;if(p.rcvFix){const f=p.rcvFix;if(f.k!==b.passT||f.target!==b.target||f.vx*b.vx+f.vy*b.vy<=0||Math.abs(f.vx-b.vx)+Math.abs(f.vy-b.vy)>5)p.rcvFix=null;}const tl=this.landT();const t0=.05;const ms=p.mse*.9*(this.human&&p===this.human.ctrl&&b.target===p?1.4:this.human&&p.team.idx===this.human.team&&b.target===p?1.15:1);/* (v292) استلام لاعبك أسهل: مدى سيطرة أكبر 25% والكورة جاية له */let zMax=b.cross?2.3:1.7;const huR=!!(this.human&&p===this.human.ctrl&&b.target===p);
  let o=this.other(p.team),pr=1e9;for(const q of o.pl){const d=hyp(q.x-p.x,q.y-p.y);if(d<pr)pr=d;}
  // كورة عالية والخصم ممكن يسبقه عليها: يهاجم الكورة في أبدر نقطة (حتى لو بالراس) بدل ما يستناها تنزل
  let oT=9;if(tl>.25){for(const q of o.pl){if(q.role==='GK'&&!(Math.abs(b.x-this.ownG(o)[0])<17))continue;oT=Math.min(oT,this.reachT(q,2.5,.95));}if(oT<9)zMax=Math.max(zMax,b.cross?2.55:2.35);}if(huR&&!b.cross&&!window.__oldRecv&&oT>=9)zMax=Math.min(zMax,1.55);/* (v397) عمر: «الباص لازم استلمه حتى لو بجري». كورة عالية جاية للاعبك (مش عرضية): بيروح لمكان نزولها تحت مستوى الصدر ويستلمها، مش يستناها على ارتفاع الراس — كانت بتعدّي من فوقه (2.2 م) وتنزل 7 م وراه *//* (final) العرضية كمان: لو خصم ممكن يوصل الأول، المهاجم بيهاجم الكورة في أبدر نقطة (لحد 2.55 م = راس مع نطة). قبل كده في العرضيات كان بيستنى الكورة تنزل لـ 2.3 م فبيرجع لورا تحتها، والمدافع اللي قدامه بيضربها الأول حتى لو كان واقف وراه */
  const w=pr>11?.2:pr>7?.08:0;let best=null,bs=1e9,bt=0;
  for(let t=t0;t<=3.2;t+=.05){if(tl>0&&t<tl){const zt=b.z+b.vz*t-4.9*t*t;if(zt>zMax||b.vz-9.8*t>0&&zt>1.7)continue;}const q=this.ballAt(t);if(q[0]<-.5||q[0]>L+.5||q[1]<-.5||q[1]>W+.5)break;const d=hyp(q[0]-p.x,q[1]-p.y);if(d/ms+.1>t)continue;const zq=tl>0&&t<tl?b.z+b.vz*t-4.9*t*t:0;const s=oT<9?t+(t>oT-.08?3:0):t+d*w+(b.cross?0:Math.max(0,zq-.9)*.5);if(s<bs){bs=s;best=q;bt=t;}}
  if(!best){this.go(p,this.intercept(p),1);return;}
  const bv=hyp(b.vx,b.vy);if(bv>1){best=[best[0]+b.vx/bv*.18,best[1]+b.vy/bv*.18];}
  // (v131 A1) الاستلام وهو ماشي: قبل كده اللاعب كان بيفرمل في آخر 2.5 م قبل نقطة الاستلام (زي أي هدف حركة) فبيوصل شبه واقف
  // (سرعته 5 م/ث قبل نص ثانية → 1.4 لحظة الاستلام → 4.6 بعدها: وقفة وبعدين يجري تاني). دلوقتي بيجري للنقطة بالسرعة اللي توصّله في ميعاد الكورة
  // ومن غير فرملة الوصول، والهدف ممدود شوية بعد النقطة في نفس اتجاه جريه فبيعدّي فيها؛ لو وصل بدري وفاضل وقت كتير بس بيقف على النقطة (مايجريش يعدّيها)
  // في آخر 0.35 ث قبل وصول الكورة النقطة بتتثبت (ماتتحسبش من جديد كل فريم وتلفّه في آخر لحظة)
  // (كورة عالية: زي الأول — نقطة نزولها بتتحسب كل فريم والفرملة عادي، عشان مايعدّيش تحتها ويقابلها بالراس)
  if(tl>.05){const d=hyp(best[0]-p.x,best[1]-p.y);this.go(p,best,clamp(d/(bt*p.mse)*1.6+.25,.35,1));p.recvT=bt;return;}
  if(p.rcvFix&&p.rcvFix.k===b.passT&&p.rcvFix.t>this.time){best=p.rcvFix.pt;bt=Math.max(.05,p.rcvFix.t-this.time);}else if(bt<.35)p.rcvFix={k:b.passT,pt:best,t:this.time+bt,target:b.target,vx:b.vx,vy:b.vy};
  const d=hyp(best[0]-p.x,best[1]-p.y),need=d/Math.max(bt-.05,.05),sf=clamp(Math.max(need,hyp(p.vx,p.vy)*.8)/p.mse,.35,1),early=d<.6&&bt>.5;
  if(early)this.go(p,best,sf);else{const ux=(best[0]-p.x)/(d||1),uy=(best[1]-p.y)/(d||1),ext=Math.min(1.2,need*.15);this.go(p,[best[0]+ux*ext,best[1]+uy*ext],sf);p.runThru=true;}p.recvT=bt;}
 ballAt(t){const b=this.ball;const air=b.z>.3;const k=air?.1:(this.rain?.62:.85);const f=(1-Math.exp(-k*t))/k;return[b.x+b.vx*f,b.y+b.vy*f];}
 // (3B) أول نقطة على مسار الكورة يقدر اللاعب يوصلها وهي تحت zCap (للكور العالية) — زي reachT بس بيرجع المكان
 airPt(q,zCap){const b=this.ball,tl=this.landT(),ms=q.mse*.95;for(let t=.05;t<=3.2;t+=.05){if(tl>0&&t<tl){const zt=b.z+b.vz*t-4.9*t*t;if(zt>zCap)continue;}const c=this.ballAt(t);if(hyp(c[0]-q.x,c[1]-q.y)/ms+.12<=t)return c;}return null;}
 /* (v360) مساعدة الدفاع للاعب البشري فقط: مش بتغيّر قوة الخصم ولا زمايلك. مفتاح إطفاء __noDefHelp */
 hT(){const h=this.human;if(!h||h.team==null)return -1;return typeof h.team==='number'?h.team:h.team.idx;}/* v410: فهرس فريق اللاعب البشري */
 dh(p){const h=this.human;return !window.__noDefHelp&&!!h&&!h.lock&&!h.auto&&h.ctrl===p;}
 /* (v360) هجوم أفضل لفريق اللاعب البشري فقط: تمريرات لقدام أكتر وطلوع أسرع للمهاجمين والأجنحة. مفتاح إطفاء __noAtkHelp */
 ah(t){const h=this.human;if(!h||h.lock||window.__noAtkHelp)return false;/* v410: كانت بتقارن فريق (أوبجكت) بفهرس (رقم) فعمّرها ما اشتغلت. اتقاس إنها بتزوّد الطلوع لقدام بس بتضيّع الكورة (0 هدف مقابل 3 تسديدات للخصم في 3 ماتشات) — فمقفولة افتراضياً لحد قرار عمر */return !h.auto&&!!window.__atkHelpOn&&t.idx===this.hT();}
 intercept(p){const b=this.ball;if(b.owner)return[b.x,b.y];const k=this.dh(p)?1.20:(p.team.idx===this.hT()&&!(typeof window!=='undefined'&&window.__noDefBoost)?1.12:1);/* v410: قطع الكورة لفريقك +12% *//* (v364) مساعدة دفاع فريقك: استقبال أسرع 20% بدل 12% (قرار عمر 4 ديسمبر) */for(let t=.1;t<=3;t+=.1){const q=this.ballAt(t);const d=hyp(q[0]-p.x,q[1]-p.y);if(d/(p.mse*.92*k)<=t+.08)return q;}return this.ballAt(3);}
 shape(p,att){const t=p.team,b=this.ball;const bx=t.dir===1?b.x:L-b.x,by=t.dir===1?b.y:W-b.y;
  if(!att&&!this.restartKind&&t.dl!=null&&p.role!=='FW'){const dl=t.dl;let x,y;const T0=t.T||TACTICS.bal;
   // (v131 E2) شكل الدفاع بيختلف حسب طريقة اللعب: المسافة بين خط الدفاع والوسط (كانت 14 م ثابتة في كل الخطط) والانكماش بالعرض ناحية الكورة
   // (العرض كان 44 م وهو بيدافع تقريباً زي ما هو بيهاجم). الضغط العالي أضيق قدام، الدفاع والمرتدات بلوك واطي متماسك، الاستحواذ/الأطراف في النص
   const gapDM=(T0.press>=.9?11:T0.line<=-5?10:12.5)*(window.__noCoh||bx>52?1:.78)/* (v358) تماسك الخطوط وهو بيدافع في نص ملعبه */,widthK=clamp(1+((T0.width||1)-1)*.35,.92,1.12),kw=clamp((T0.line<=-5?.72:T0.press>=.9?.86:.84)*widthK,.66,.94),sh=clamp((T0.line<=-5?.42:.32)+(T0.press-.5)*.05,.27,.4);/* v129: عرض الكتلة الدفاعية يتبع width، وميل التقدم يتبع مستوى الضغط؛ مع حدود تمنع تمدد/انكماش مبالغ فيه */
   if(p.role==='DF'){x=dl+(p.bx-16)*.5;y=34+(p.by-34)*(kw+(T0.line<=-5?.04:.04))+(by-34)*(sh-.04);/* v214: الأظهرة أضيق شوية وهو بيدافع (كانت kw+.1) */}
   else if(p.role==='MF'){x=dl+gapDM+(p.bx-32)*.4;y=34+(p.by-34)*kw+(by-34)*sh;}
   else{x=Math.min(dl+30+(p.bx-50)*.3,68);y=34+(p.by-34)*(kw+.04)+(by-34)*sh;}
   return this.toW(t,clamp(x,6,90),clamp(y,2.5,W-2.5));}
  // (3C) في الهجمة الفريق بيطلع ورا الكورة أكتر لما تعدّي نص الملعب (0.75 من حركة الكورة بدل 0.55 + 2 م): قبل كده والكورة على بعد 25 م من المرمى
  // لاعيبة الوسط كانوا على بعد ~50 م. (0.9 اتجربت: تسديدات أكتر بس قطع كورة ومرتدات أكتر بكتير — اترفضت)
  const TT=t.T||TACTICS.bal;let x=p.bx+(bx-52.5)*(att&&bx>52.5?.75:.55)+(att?(bx>52.5?10:8)+(t.str||0)*4+TT.line*.3:-3+(t.str||0)*3+TT.line*.4),y=p.by+(by-34)*.3;
  // (v131 E1) في الهجمة الفريق بيقرّب ناحية الكورة بالعرض: الجناح اللي في ناحية الكورة يفضل واسع، لكن الجناح البعيد بيدخل لجوه
  // ولاعيبة النص بيتحركوا مع الكورة أكتر (0.45 بدل 0.3) عشان حامل الكورة يلاقي حد قريب يمرر له على الأرض
  {const far=(p.by-34)*(by-34)<0;if(att&&p.role!=='DF'&&Math.abs(p.by-34)>13)y=far?34+(p.by-34)*.8*TT.width+(by-34)*.4:34+(p.by-34)*1.12*TT.width+(by-34)*.15;else if(att)y=34+(p.by-34)*(.6+.4*TT.width)+(by-34)*(p.role==='DF'?.35:.45);}
  if(!att&&p.role==='FW'){const k2=TT.line<=-5?.88:TT.press>=.9?.92:.9;y=34+(p.by-34)*k2+(by-34)*.32;}/* (v131 E2) المهاجمين وهو بيدافع بيقفلوا لجوه شوية (الأجنحة كانت فاضلة على الخط) */
  if(att&&p.role==='DF'&&bx>40)x+=4+(TT.line>=0?2:0);/* (v131 E1) خط الدفاع بيطلع ورا الوسط في الهجمة: المسافة بين الخطين كانت 17 م. (E2) +2 م كمان في كل الخطط ماعدا المرتدات */
  // (v131 E2) الظهير اللي في ناحية الكورة في نص ملعب الخصم بيقرّب ورا الجناح (~13 م، أبعد في خطة المرتدات) عشان يبقى فيه overlap/underlap ممكن؛
  // الظهير التاني بيفضل ورا مع قلبين الدفاع (كان الظهير على بعد 25 م ورا الجناح فمفيش أي انطلاقة توصل في وقتها)
  if(att&&p.role==='DF'&&Math.abs(p.by-34)>13&&(p.by-34)*(by-34)>0&&Math.abs(by-34)>10&&bx>50&&p.stam>40)x=Math.max(x,Math.min(bx-10-(TT.line<0?6:0),72));
  if(p.role==='DF')x=clamp(x,9,72);else if(p.role==='MF')x=clamp(x,16,84);else x=clamp(x,30,97);
  if(att&&p.role==='MF'&&bx>55&&p.i%2===0)x=Math.max(x,Math.min(92,bx+9));
  if(att&&p.role==='MF'&&bx>42&&Math.abs(p.by-34)>13&&p.stam>35)x=Math.max(x,Math.min(88,bx+4));/* (v187) لاعب الوسط الجناح بيشارك في الهجمة ويتقدم مع الكورة */
  if(att&&p.role==='FW'&&bx>50)x=Math.max(x,Math.min(98,bx+9+(p.i%2)*4));
  /* (v321) هجوم أكتر لاعيبة: في تلت الملعب الأخير لاعب وسط تاني بيدخل مع الكورة، والظهير البعيد عن الكورة بيطلع ورا الهجمة (3 مهاجمين مقابل 5 مدافعين بدل ~2 مقابل 5) */
  if(t.v321!==false&&att&&bx>62){if(p.role==='MF'&&p.i%2===1)x=Math.max(x,Math.min(90,bx+2));}
  /* (v301) المرتدة: المهاجمين بيطلعوا قدّام الكورة بدري (من نص ملعبنا تقريباً) بدل ما يستنوا لحد ما الكورة تعدّي نص الملعب، فحامل الكورة يلاقي حد يمرر له ومايفضلش لوحده */
  if(att&&p.role==='FW'&&bx>=15&&bx<=52&&p.stam>40)x=Math.max(x,Math.min(82,bx+24+(p.i%2)*5+(this.ah(t)?4:0)));
  // انطلاقات المهاجمين ورا المدافعين (أكتر في خطة المرتدات)
  if(att&&p.role==='FW'&&bx>30){const ph=(this.time*.55+p.i*1.7)%6;if(ph<1.6+2.6*TT.runs+(this.ah(t)?.7:0))x=Math.min(x+8,98);}
  if(att&&p.role==='MF'&&bx>62&&TT.runs>.5&&(p.i%2===0)){const ph=(this.time*.5+p.i)%7;if(ph<1.5)x=Math.min(x+10,92);}
  /* (v208) الأجنحة (فورورد أو وسط) بيعملوا انطلاقة قطرية لجوه ورا الدفاع كل كام ثانية لما الفريق بيهاجم، عشان فيه ممر تمرير للاعب */
  if(att&&(p.role==='FW'||p.role==='MF')&&Math.abs(p.by-34)>13&&bx>35&&p.stam>35){const ph2=(this.time*.5+p.i*2.3)%5;if(ph2<2.2){x=Math.min(x+9,98);y+=(34-y)*.3;}}
  y=clamp(y,2.5,W-2.5);return this.toW(t,x,y);}
 gkAI(p,dt){const t=p.team,b=this.ball,g=this.ownG(t);
  /* v308: في الضربة الحرة الحارس كان بيفضل واقف 4-5 م قدام مرماه والكورة الملفوفة بتعديه وتنزل وراه — وقت الفاول بيقف على خط مرماه */
  
  /* v301: ترجيعة من زميل للحارس: الحارس كان بيفضل واقف في مكانه ومبيستلمش (ركنية أو هدف عكسي). دلوقتي بيروح للكورة زي أي مستلم. */
  if(!b.owner&&b.target===p&&!b.shot&&!this.restartKind&&b.last&&b.last.team===t&&p.diveT<=0){this.receive(p);return;}
  if(b.owner===p){p.tgt=null;if(p.pend)return;if(p.hold>0){p.hold-=dt;p.des=[0,0];}else{let pr=99;for(const q of this.other(t).pl)pr=Math.min(pr,hyp(q.x-p.x,q.y-p.y));const tg=pr<3.5&&!b.inHands?null:this.bestPass(p,true);if(tg)this.pass(p,tg.p,false,tg.lob);else this.gkSafeClear(p);}return;}
  if(this.pen&&b.shot&&b.shot.by.team!==t&&this.pen.dive!==null){if(!p.pdone){p.pdone=1;const need=this.pen.dive-p.y;if(Math.abs(need)>.5){p.diveH=R(.2,1.6);{const cr=this.shotCrossing(g[0]);if(cr&&Math.abs(cr.y-this.pen.dive)<1.2)p.diveH=clamp(cr.z-.3,.2,1.9);/* (v298) الحارس اللي خمّن الجهة صح بيرتمي على ارتفاع الكورة (كانت إيده على ارتفاع عشوائي فبتعدّي فوقها/تحتها) */}p.diveT=.75;p.diveDir=Math.sign(need);p.diveN=Math.abs(need);p.diveSp=clamp(Math.abs(need)/.38,2,6);return;}}if(!(p.diveT>0)){p.des=[0,0];return;}/* (v188) كان بيصفّر الحركة كل فريم وبيمنع الارتماءة من إنها تتحرك جانبياً */}
  if(this.pen&&!this.pen.live){p.des=[0,0];return;}
  const dB=hyp(b.x-g[0],b.y-g[1]);let depth=clamp(1.5+(dB<25?(25-dB)*.12:0),1,4.5);const dxB=Math.max(Math.abs(b.x-g[0]),depth+.1);let gy=CY+(b.y-CY)*clamp(depth/dxB,0,.65);
  /* (final) التمركز على منصّف الزاوية بين الكورة والقائمين (مش على الخط لنص المرمى): من الزاوية الضيقة الحارس بيقفل القائم القريب أكتر، ومن قدّام زي ما هو */
  {const dir=g[0]<1?1:-1,a1=hyp(g[0]-b.x,CY-GW/2-b.y)||1,a2=hyp(g[0]-b.x,CY+GW/2-b.y)||1,bx2=(g[0]-b.x)/a1+(g[0]-b.x)/a2,by2=(CY-GW/2-b.y)/a1+(CY+GW/2-b.y)/a2;
   if(Math.abs(bx2)>.05&&dxB>depth+.2){const sT=(g[0]+dir*depth-b.x)/bx2;if(sT>0)gy=b.y+by2*sT;}}
  gy=clamp(gy,CY-2.8,CY+2.8);
  let spd=p.ms*.75;
  if(p.diveT>0&&p.smT>0){p.tgt=null;p.smT-=dt;p.vx=p.smX;p.vy=p.smY;p.des=[p.smX,p.smY];return;}
  if(p.diveT>0){p.tgt=null;const e=.75-p.diveT;if(e<.38){p.vx=0;p.vy=p.diveDir*p.diveSp;}p.des=[0,e<.38?p.diveDir*p.diveSp:0];return;}
  if(!b.owner&&!b.shot&&b.z>.8&&b.last&&b.last.team!==t){const tl=this.landT();if(tl>.25){const lp=this.ballAt(tl);const inA=Math.abs(lp[0]-g[0])<8.5&&Math.abs(lp[1]-CY)<10;
    if(p.claimK!==b.passT){p.claimK=b.passT;p.claim=inA&&(Math.random()<.35+p.st.gpos/160||!!(b.lng&&b.lng.team!==t));}/* (v356) الكورة الطويلة اللي جاية على المرمى الحارس بيطلعلها */
    if(p.claim&&inA){let best=null;for(let tt=.1;tt<tl+.3;tt+=.05){const zt=b.z+b.vz*tt-4.9*tt*tt;if(zt>2.7||b.vz-9.8*tt>0)continue;const q=this.ballAt(tt);if(hyp(q[0]-p.x,q[1]-p.y)/(p.mse*.95)<=tt){best=q;break;}}if(best){this.go(p,best,1);return;}}}}
  if(!b.owner&&!b.shot&&b.z<1.2&&!this.restartKind&&b.last&&b.last.team!==t){const vxg=(g[0]-b.x)*Math.sign(b.vx||1);const tcl=vxg>0&&Math.abs(b.vx)>.8?Math.abs((g[0]-b.x)/b.vx):99;
   if(tcl<2.2){const yl=b.y+b.vy*tcl;if(Math.abs(yl-CY)<GW/2+.8){const tx=g[0]+(g[0]<1?1:-1)*.7,ty=clamp(yl,CY-GW/2,CY+GW/2);const need=ty-p.y,tp=Math.abs(p.x-b.x)/Math.max(.8,Math.abs(b.vx));
     if(Math.abs(need)>.8&&tp<.55&&p.tcool<=0){p.tcool=.6;p.diveT=.75;p.diveDir=Math.sign(need);p.diveN=Math.abs(need);p.diveSp=clamp(Math.abs(need)/.34,2,5.6);p.diveH=.2;return;}
     this.go(p,[tx,ty],1.05);return;}}}
  if(!b.owner&&b.shot&&b.shot.by.team!==t){const reactBase=(.34-p.st.ref/450)*(t.difficulty||DIFFICULTY.normal).reaction;const reactCredit=clamp(Number.isFinite(p._v40GKReactCredit)?p._v40GKReactCredit:0,0,.14);const react=Math.max(.055,reactBase-reactCredit);
   if(this.time-b.shot.t>react){const cross=this.shotCrossing(p.x);if(cross&&cross.t>0&&cross.t<2.2){const tc=cross.t,yc=cross.y;if(Math.abs(yc-CY)<GW/2+.35)gy=clamp(yc,CY-3.4,CY+3.4);depth=Math.abs(p.x-g[0]);spd=7.8;const need=yc-p.y;
    if(Math.abs(need)>.7&&Math.abs(yc-CY)<GW/2+.35&&tc<clamp(Math.abs(need)/6.5+.12,.2,.62)){p.diveT=.75;p.diveDir=Math.sign(need);p.diveN=Math.abs(need);p.diveSp=clamp(Math.abs(need)/.34,2,5.6)*(.85+p.st.ref/500)*((t.difficulty&&t.difficulty.gk)||1)*((this.ball.shot&&this.ball.shot.d>=11&&this.human&&this.ball.shot.by&&this.ball.shot.by.team.idx===this.human.team)?.78:1);/* v333: تسديدة لاعبك من 11 م فأكتر: الحارس أبطأ 10% في الغطسة */p.diveH=clamp(cross.z,0,2.4);p.gkVisSpeed=hyp(b.vx,b.vy);p.vx*=.3;return;}
    {const zc=cross.z;if(!(p.diveT>0)&&!(p.gkHi>0)&&tc<.32&&zc>1.5&&Math.abs(yc-p.y)<1.4){p.gkHi=.5;p.gkLeap=zc>2.05?2:false;}}}}}
  else if(b.owner&&b.owner.team!==t&&!b.inHands&&!this.restartKind){const c=b.owner,dG=hyp(c.x-g[0],c.y-g[1]);
   if(dG<21&&Math.abs(c.y-CY)<17){const ux=(c.x-g[0])/(dG||1),uy=(c.y-CY)/(dG||1);const cover=t.pl.some(q=>q.role!=='GK'&&q.stun<=0&&q.slide<=0&&segDist(q.x,q.y,c.x,c.y,g[0],CY)<1.2&&hyp(q.x-g[0],q.y-CY)<dG-.8&&hyp(q.x-c.x,q.y-c.y)<dG);
    let adv=cover?clamp(dG*.12,1,2.6):clamp(1.2+(21-dG)*.22,1.2,4.2);const inBox=Math.abs(c.x-g[0])<16.5&&Math.abs(c.y-CY)<20.2;
    const dBall=hyp(p.x-b.x,p.y-b.y),dAtt=hyp(c.x-b.x,c.y-b.y),exposed=dAtt>.6,cs=hyp(c.vx,c.vy);if(this.gkHold&&!cover&&!exposed&&dG>3.6&&dG<18&&(p.st.gpos||50)>=45)adv=Math.min(6.5,Math.max(adv,dG-clamp(dG*.4,3,6.5)));
    // المهاجم دخل المنطقة ومفيش مدافع بينه وبين المرمى: الحارس بيطلع على الكورة نفسها ويرمي نفسه عليها ويمسكها بإيده
    let charge=dG<6||!cover&&(inBox&&dG<15||dG<8||inBox&&exposed&&dBall<dAtt+2.5);
    /* v217 (واقعية/gkHold): الحارس يثبّت مسافة قدّام المهاجم ويمشي معاه جنب بدل ما يجري عليه بدري. بيهجم بس لو الكورة بعدت عن رجله (أكتر من 0.6 م) أو المهاجم بقى أقرب من 3.6 م، والحارس ضعيف التمركز (gpos أقل من 45) بيطلع بدري زي الأول */
    if(this.gkHold&&charge&&!cover&&!exposed&&dG>3.6&&dG<18&&(p.st.gpos||50)>=45){charge=false};
    if(charge&&p.tcool<=0&&dBall<(exposed?2.6:2.1)){p.tcool=.5;const dx=b.x-p.x,dy=b.y-p.y;p.diveT=.5;p.diveDir=Math.sign(dy||c.y-p.y||1);p.diveSp=clamp(hyp(dx,dy)/.3,2,5);p.diveH=0;p.smT=.28;const ss=clamp(dBall/.28,2,7)/(dBall||1);p.smX=dx*ss;p.smY=dy*ss;p.fx=dx/(dBall||1);p.fy=dy/(dBall||1);
     // Starting a dive only starts movement. Outcome is tested after movement,
     // when the current ball actually reaches the keeper's body/glove envelope.
     p.rushOn=c;return;}
    if(charge){const tx=b.x+b.vx*.15,ty=b.y+b.vy*.15;p.tgt=[tx,ty];p.spd=p.mse*1.05;return;}
    this.go(p,[g[0]+ux*adv,CY+uy*adv],cover?.8:1);return;}}
  if(!b.owner&&this.inArea(t,b.x,b.y)){const near=this.other(t).pl.reduce((m,q)=>Math.min(m,hyp(q.x-b.x,q.y-b.y)),99),dMe=hyp(p.x-b.x,p.y-b.y),mate=t.pl.some(q=>q!==p&&q.role!=='GK'&&!q.off&&q.stun<=0&&hyp(q.x-b.x,q.y-b.y)<dMe);/* (v288) الحارس يجري على كورة سايبة بس جوه المنطقة ومفيش زميل أقرب منها */if(dMe<near+1&&dMe<9&&!mate){/* (v295) كان بيجري على أي كورة سايبة جوه المنطقة حتى لو بعيدة (جناح)، دلوقتي بس لو أقل من 9 م منه */this.go(p,[b.x,b.y],1);return;}}
  {const offL=hyp(p.x-g[0],p.y-g[1]);if(offL>5)spd=p.mse;/* (v288) رجوع سريع للخط */if(offL>6&&b.owner&&b.owner.team===t&&b.owner!==p){this.go(p,[g[0]+t.dir*depth,gy],1);return;}}this.go(p,[g[0]+t.dir*depth,gy],spd/p.mse);}
 carrierAI(p,dt){const t=p.team,o=this.other(t),g=this.attG(t),b=this.ball;if(p.pend){return;}
  if(p.hold>0){p.hold-=dt;p.des=[0,0];if(p.hold<=0){const k=this.restartKind,dG=hyp(g[0]-p.x,g[1]-p.y);
    if(k==='ko'){const m2=this.koMate&&!this.koMate.off&&this.koMate.team===t?this.koMate:null;if(m2){this.pass(p,m2,false,false);return;}}
    if(k==='pen'){this.shoot(p,R(.5,.85),pick([-1,-.75,-.4,0,.4,.75,1]));return;}
    if(k==='fk'&&dG<28){this.shoot(p,R(.55,.85),pick([-1,-.6,.6,1]));return;}
    if(k==='gk'&&p.role==='GK'){const r0=Math.random();/* v346: ركلة المرمى متنوعة: طويلة على المهاجمين، أو للجناح، أو قصيرة للدفاع */
     if(r0<.42){const tgL=this.bestPass(p,true,true);if(tgL){this.pass(p,tgL.p,false,true);return;}}
     else if(r0<.72){let bw=null,bs2=-1e9;for(const q of t.pl){if(q===p||q.role==='GK'||q.off)continue;const ax2=t.dir===1?q.x:L-q.x,wd=Math.abs(q.y-CY);if(ax2<32||wd<11)continue;let ro=99;for(const z of o.pl)ro=Math.min(ro,hyp(z.x-q.x,z.y-q.y));const sc=ax2+wd*.4+Math.min(ro,8)*4+R(0,6);if(sc>bs2){bs2=sc;bw=q;}}if(bw){this.pass(p,bw,false,true);return;}}
     else{const tgS=this.bestPass(p,false,false);if(tgS){this.pass(p,tgS.p,false,false);return;}}}
    const corner=k==='corner';const tg=this.bestPass(p,true,corner);if(tg)this.pass(p,tg.p,false,corner||tg.lob);else if(k==='throw'){const q=p.team.pl.filter(x=>x!==p&&x.role!=='GK').sort((a2,c2)=>hyp(a2.x-p.x,a2.y-p.y)-hyp(c2.x-p.x,c2.y-p.y))[0];if(q)this.pass(p,q,false,false);}else this.restartKind=null;}return;}
  {const h0=this.human;if(h0&&h0.lock&&t.idx===h0.team&&h0.ctrl!==p&&!this.restartKind&&h0.call<=0){const s0=h0.ctrl;if(s0&&t.pl.includes(s0)){const d0=hyp(s0.x-p.x,s0.y-p.y);let nr=99;for(const q of this.other(t).pl)nr=Math.min(nr,hyp(q.x-s0.x,q.y-s0.y));const ahead=t.dir*(s0.x-p.x)>-1&&(t.dir===1?s0.x:L-s0.x)>26;/* (v187) مايمررش للنجم لو هو وراه أو في ثلث ملعبه */
   // زمايلك بيدوّروا عليك لما تكون فاضي: تمريرة ليك لو مفيش حد جنبك
   if(nr>3.5&&ahead&&d0>5&&d0<36&&Math.random()<dt*.85&&!(!window.__noOffside&&this.isOffPos(s0,t))){this.pass(p,s0,d0>14&&t.dir*(s0.x-p.x)>6,d0>30);return;}}}}/* (23 نوفمبر — تخفيف بسيط لتحويل كل كورة للنجم عشان الزملاء يلعبوا لبعض) */
  /* v306: طلب الكورة كان بيخلي أي زميل بيمرر لك في فريم واحد من أي مسافة (لحد 50 م)، حتى لو وراه أو في تلت ملعبه أو فيه خصم على خط التمريرة. ده كان بيسمح بجولات متكررة: تقف عند نقطة الجزاء وتدوس X باستمرار. دلوقتي الطلب بيحترم نفس شروط التمريرة العادية: مسافة أقرب، قدام صاحب الكورة، مش في تلت ملعبه، والخط فاضي. */  const h=this.human;if(h&&h.lock&&h.call>0&&h.ctrl&&t.idx===h.team&&h.ctrl!==p){const s=h.ctrl,d=hyp(s.x-p.x,s.y-p.y);const aheadCall=t.dir*(s.x-p.x)>-1&&(t.dir===1?s.x:L-s.x)>26;const clearCall=this.other(t).pl.every(z=>segDist(z.x,z.y,p.x,p.y,s.x,s.y)>1.8);const offCall=!window.__noOffside&&this.isOffPos(s,t);if(offCall&&!h._offWarn){h._offWarn=1;this.banner={t:'انت متسلل — ارجع ورا آخر مدافع',life:1.4,small:true};}if(!offCall)h._offWarn=0;/* (v356) زميلك مابيمررش لك وانت متسلل */if(d<32&&aheadCall&&clearCall&&!offCall){this.pass(p,s,d>14&&(t.dir*(s.x-p.x))>6,d>30);h.call=0;return;}}
  let nd=1e9,no=null;for(const q of o.pl){const d=hyp(q.x-p.x,q.y-p.y);if(d<nd){nd=d;no=q;}}
  const dG=hyp(g[0]-p.x,g[1]-p.y);
  // (v131 E2) B استلم وفيه راجل تالت جاري: يديهاله في طريقه لو الممر لسه فاضي (أول لمستين/أول 1.2 ث، ومش كل مرة: 75%)
  {const tm=t.third;if(tm&&tm.b===p&&b.owner===p&&!p.pend&&this.time-(p.takeAt||0)<1.2&&tm.p.team===t){const q=tm.p,qx=t.dir===1?q.x:L-q.x,lead=[q.x+q.vx*.5,q.y+q.vy*.5];
    if(tm.roll==null)tm.roll=Math.random();if(tm.roll<.75&&t.dir*(q.x-p.x)>4&&o.pl.every(z=>segDist(z.x,z.y,p.x,p.y,lead[0],lead[1])>2.2&&hyp(z.x-lead[0],z.y-lead[1])>3.5)){tm.passed=true;this.pass(p,q,false,false);return;}}}/* (E2 fix) تمريرة عادية بقيادة على حركة C — كانت thru فالكورة بتروح 8 م ناحية المرمى بعيد عن الممر اللي اتفحص (51% منها كانت بتتقطع) */
  // (v131 E2) (كل فريم) الجناح وفيه ظهير/لاعب وسط بيعمل overlap/underlap: لو الجاري بقى قدامه وممر التمريرة فاضي يمررها في طريقه،
   // ولو لسه ماوصلش ومفيش ضغط عليه (أقرب خصم > 3.4 م) يمشي بالكورة على مهله لحد 3 ث (لجوه شوية لو overlap عشان يفتح الممر برّه، ولبرّه لو underlap) يستناه بدل ما يعرّض أو يرجّع
  {const rn=t.run&&t.run.carrier===p?t.run:null;if(rn&&b.owner===p){const q=rn.p,ahead=t.dir*(q.x-p.x)>(nd<3.4?-2.5:1.5);/* تحت الضغط بيمررها في طريقه أول ما يبقى جنبه تقريباً */
     if(ahead&&o.pl.every(z=>segDist(z.x,z.y,p.x,p.y,q.x+q.vx*.5,q.y+q.vy*.5)>1.6)){rn.passed=true;this.pass(p,q,false,false);return;}
     if(!ahead&&nd>(hyp(q.x-p.x,q.y-p.y)<7?1.8:3.4)&&this.time-rn.t0<3){p.tgt=[p.x+t.dir*3,p.y-Math.sign(p.y-CY)*(rn.kind==='overlap'?.8:Math.abs(p.y-CY)>27?.4:-.3)];p.spd=p.mse*.45;return;}}}
  p.dec-=dt;
  if(p.dec<=0){p.dec=R(.22,.45)*(1.5-t.R/100)*(t.difficulty||DIFFICULTY.normal).decision;if(t.difficulty&&t.difficulty.boxDec&&(t.dir===1?p.x:L-p.x)>71)p.dec*=t.difficulty.boxDec;/* v232: الخصم في سهل بيقرر أسرع وهو في تلت الهجوم */
   if(dG<33&&Math.abs(p.y-CY)<20){const sk=p.st.shot/100;
    // مساحة قدّامه؟ يكمّل لجوه المنطقة بدل ما يشوط من بعيد
    let blk=0;for(const q of o.pl){if(q.role==='GK')continue;const ax=(q.x-p.x)*t.dir;if(ax>0&&ax<9&&Math.abs(q.y-p.y)<3.2+ax*.25){blk++;}}
    const ang=Math.abs(p.y-CY)/Math.max(1,Math.abs(g[0]-p.x));
    const tq=t.q||0;let ch=dG<11?.96:dG<16.5?.8+tq*.12:dG<22?(blk?(.34+sk*.22)*.45:.3+sk*.22+tq*.1):dG<28?(blk?.08+sk*.14+tq*.04:.06+sk*.08)*.35:(blk?sk*.06:0)*.35/* (v227) التسديد من بعيد أقل (الاحتمال ده بيتكرر كل 0.2–0.45 ث وهو بيجري): 60% من التسديدات بقت من جوه المنطقة بدل 40% */;ch*=1+aiLvl(t)*.12;if(t.difficulty&&t.difficulty.boxShot&&dG<22)ch=Math.min(.97,ch*t.difficulty.boxShot);/* v232: الخصم في سهل بيسدد لما يوصل للمنطقة */if(t.difficulty&&t.difficulty.att)ch=Math.min(.97,ch*(t.difficulty.shot||1.3));{if(this.advT===t.idx)ch=Math.min(.97,ch*2.6+(dG<20?.13:0)+(dG<25?.1:0));/* (v417n، عمر: «المهم الزيادة الهجومية لفريقى») *//* (23 نوفمبر — طلب عمر: الزملاء يسجّلوا هم كمان — زيادة معدل التسديد في كل الأوضاع مش بس lock) */}if(ang>1.1&&dG<16.5)ch*=.45;
    if(Math.random()<ch){this.shoot(p,dG<12?R(.35,.75):R(.5,.95),R(-1,1));return;}}
   const TT=t.T||TACTICS.bal,ax=t.dir===1?p.x:L-p.x,wing=TT.cross>.8&&!window.__noTac,wide=Math.abs(p.y-CY)>(wing?12:13.5);/* v348: تكتيك الأطراف: العرضية من أبعد (70 م بدل 79) ومن مساحة جنب أوسع */
   // عرضية من الجناح جوه منطقة الخصم
   if(TT.ovl&&!window.__noTac2&&wide&&ax>82&&ax<97&&Math.random()<.55){let cb=null,cs=-1e9;for(const q of t.pl){if(q===p||q.role==='GK'||q.off||q.stun>0)continue;const qa=t.dir===1?q.x:L-q.x;if(qa>ax-2||qa<ax-18||Math.abs(q.y-CY)>16)continue;let op=9,ln=9;for(const z of o.pl){op=Math.min(op,hyp(z.x-q.x,z.y-q.y));ln=Math.min(ln,segDist(z.x,z.y,p.x,p.y,q.x,q.y));}if(op<3.2||ln<1.4)continue;const sc=op+Math.min(ln,4)-hyp(g[0]-q.x,g[1]-q.y)*.12;if(sc>cs){cs=sc;cb=q;}}if(cb){this.pass(p,cb,false,false);this.cutN=(this.cutN||0)+1;return;}}/* v398: كورة رجعة (cutback) للمنطقة */
   if(wide&&ax>(wing?70:79)&&Math.random()<.25+TT.cross*.55){const tgC=this.bestPass(p,true,true);if(tgC&&Math.abs(g[0]-tgC.p.x)<17){this.pass(p,tgC.p,false,true);return;}}
   // لو قدامه مساحة في التلت الأخير بيدخل بيها بدل ما يرجّعها
   const space=nd>4.2||(no&&t.dir*(no.x-p.x)<-1);
   const fin=ax>68,dr=(p.st.drib||p.st.pace||60)/100;const wantPass=(nd<3.4&&Math.random()<(fin?.62-dr*.25:.78)-(space?.3:0))||Math.random()<(.12+.3*(1-TT.direct)+(this.real?.16:0)+(this.ah(t)?.05:0))*(ax>70&&space?.35:1);
   const tg=wantPass?this.bestPass(p,true):null;const fwdMin=(TT.direct>.8?4:TT.direct<.3?-6:6)-(this.ah(t)?3:0);
   if(tg&&(nd<3.4||t.dir*(tg.p.x-p.x)>fwdMin)){this.pass(p,tg.p,tg.thru||(TT.runs>.8&&tg.p.role==='FW'&&!tg.lob&&Math.random()<.5),tg.lob);return;}}
  let dx=g[0]-p.x,dy=(g[1]-p.y)*(dG>25?.35:.9);let d=hyp(dx,dy)||1;dx/=d;dy/=d;
  if(no&&nd<6&&t.dir*(no.x-p.x)>-1){const ax=p.x-no.x,ay=p.y-no.y;const px=-dy,py=dx;const side=(ax*px+ay*py)>=0?1:-1;const f=(1-nd/6)*1.2;dx+=px*side*f;dy+=py*side*f;d=hyp(dx,dy)||1;dx/=d;dy/=d;}
  if(p.y<3)dy=Math.abs(dy)*.5+.2;if(p.y>W-3)dy=-Math.abs(dy)*.5-.2;
  p.tgt=[p.x+dx*5,p.y+dy*5];const tq=t.q||0;p.spd=p.mse*(nd>6?.95+tq*.04:nd>3.5?.8+tq*.12:.64+tq*.14);}
 bestPass(p,lobOK,forceLob){const t=p.team,o=this.other(t),b=this.ball;let best=null,bs=-1e9;let pnd=99;for(const q of o.pl)pnd=Math.min(pnd,hyp(q.x-p.x,q.y-p.y));const axp=t.dir===1?p.x:L-p.x;const rmax=(pnd<2.2?.55:pnd<4?.45:.36)+(axp>68?.14:0);const sx=b.owner===p?b.x:p.x,sy=b.owner===p?b.y:p.y;const g=this.attG(t);
  const offL=this.offLine(t);for(const q of t.pl){if(q===p||q.role==='GK'||q.off||q.stun>0||(!(typeof window!=='undefined'&&window.__noOffside)&&this.isOffPos(q,t,offL)))continue;/* (v354) مفيش تمريرة لزميل متسلل */const tx=q.x+q.vx*.35,ty=q.y+q.vy*.35,dx=tx-sx,dy=ty-sy,d=hyp(dx,dy);if(d<4.5||d>(p.role==='GK'?62:48))continue;
   const prog=t.dir*dx;if(prog<-24)continue;if(d>(p.role==='GK'?62:44))continue;const vb=clamp(9+d*.45,10,24)*.82;let risk=0,recO=99;
   for(const r of o.pl){recO=Math.min(recO,hyp(r.x-tx,r.y-ty));if(r.stun>0)continue;let u=((r.x-sx)*dx+(r.y-sy)*dy)/(d*d);u=clamp(u,0,1);const dd=hyp(r.x-(sx+dx*u),r.y-(sy+dy*u));const tb=u*d/vb,tr=Math.max(0,dd-.85)/((r.mse||7)*.9)+(dd<2?.1:.25);const m=tb-tr;if(dd<1.05&&u*d<4)risk=1;else if(m>-.2)risk=Math.max(risk,clamp(.45+m*1.4,0,1));}
   let lob=!!forceLob;if(!lob&&lobOK&&risk>.4&&d>22&&recO>3.2){lob=true;risk=clamp((5-recO)/5,0,.7)+.2+Math.max(0,d-25)/150;/* (final) معايرة: الكورة العالية لزميل فاضي (أقرب خصم 7+ م) على 30–40 م كانت بتنجح 86% والخطر المحسوب كان 0.43 — كانت بتتمنع تقريباً كل تحويلات اللعب الطويلة */
    /* (final) الكورة العالية بتطلع من الأرض ببطء (أقل من 0.4 م في أول 0.05 ث، وقبلها 0.15 ث تحضير): خصم على خط الكورة (أقل من 1 م من الخط بعد حساب حركته)
       في أول 2.8 م بيصدّها عند الرِجل، ومفيش قوس يقدر يعدّي فوقه من المسافة دي. التمريرة دي بقت ممنوعة للـ AI.
       قبل كده خطر العالية كان بيتحسب من مكان نزولها بس: 47 من 137 تحويلة عالية كانت أول لمسة فيها لخصم عند الرِجل (28 من 34 كورة ضايعة) */
    for(const r of o.pl){if(r.stun>0)continue;const u=((r.x-sx)*dx+(r.y-sy)*dy)/d;if(u<-.3||u>2.8)continue;const dd=Math.abs((r.x-sx)*dy-(r.y-sy)*dx)/d,cl=dd-Math.max(0,hyp(r.vx,r.vy)*.15);if(cl<1.0){risk=1;break;}}}/* (v131 B1) الكورة الطويلة العالية خطرها كان محسوب أقل من الحقيقة (نجاحها الفعلي 61% مقابل 87% للأرضية) فكانت 58% من التمريرات: الخطر بقى بيزيد مع المسافة ومع قرب الخصم من مكان نزولها */
   if(!forceLob&&risk>rmax)continue;if(recO<1.2&&!forceLob)continue;
   const dG=hyp(g[0]-tx,g[1]-ty);const TD=(t.T||TACTICS.bal).direct;let s=-risk*(14+(t.str||0)*2)*(1.3-TD*.6)+prog*(.22+TD*.3)*(1+(t.str||0)*.35)+clamp(prog,0,25)*.15-Math.max(0,d-20)*.2+(d<16?1.4:0)+Math.min(recO,6)*.6+(dG<20?6:dG<30?2.5:0)+(q.star?1.2:0)+R(0,2.5);/* (v417n، عمر: «بيعتمدوا على البينية الطويلة ودايما بتروح للمنافس»): الباص القصير بقى أولى — جزاء المسافة بيبدأ من 16 م بدل 24 ومكافأة للباص القريب */
   if(forceLob){const inBox=Math.abs(g[0]-q.x)<17&&Math.abs(q.y-CY)<20;s+=inBox?10:-10;}
   {const T8=t.T||TACTICS.bal;if(!window.__noTac){if(T8.direct<.3&&!forceLob)s+=(d<18?1:0)+(risk<.2?.6:0)-(lob?1:0);/* v348: استحواذ: قصيرة وآمنة */if(T8.width>1.2&&!forceLob&&Math.abs(q.y-CY)>14)s+=1.6;/* v348: أطراف: الجناح هو الاختيار */}}
   {const T9=t.T||TACTICS.bal;if(!window.__noTac2&&!forceLob){/* v398: الأساليب الجديدة */
    if(T9.tri){if(d<17&&risk<.3)s+=2.4;if(prog>14)s-=1.5;}
    if(T9.oneTwo&&d<14&&risk<.3&&prog>-2)s+=1.2;
    if(T9.ovl&&Math.abs(q.y-CY)>14&&prog>0)s+=1.3;
    if(T9.trans&&this.time-(t.wonAt||-99)<4.5){s+=clamp(prog,0,30)*.28;if(prog<2)s-=3;}
    if(T9.tgt&&q.role==='FW'&&d>18&&prog>12)s+=3;
    if(T9.thr&&!lob&&prog>10&&risk<.4&&recO>4&&(q.role==='FW'||q.role==='MF')){let mnx=-99;const qa=t.dir===1?q.x:L-q.x;for(const z of o.pl){if(z.role==='GK')continue;const za=t.dir===1?z.x:L-z.x;if(za>mnx)mnx=za;}if(qa>mnx-4&&qa<mnx+4)s+=3.5;}}}
   s+=(t.q||0)*clamp(prog,0,20)*.12;if(lob&&!forceLob)s-=3.5;if(this.real&&!forceLob)s+=(d<20?2.2:0)-(lob?2:0)-Math.max(0,prog-8)*.12+(risk<.2?1.5:0);/* v214 واقعية: تمريرات قصيرة وآمنة أكتر */
   {const axP=t.dir===1?sx:L-sx;if(axP>62&&prog<-2)s-=5;if(axP>62&&dG<18)s+=3;if(!window.__noAtk&&axP>52&&risk<.35){s+=clamp(prog,0,20)*.15+(dG<16?2:0);}/* (v354) لعب هجومي: في نص الخصم التمريرة اللي بتقدّم ومخاطرتها قليلة أولى، وجوه المنطقة أكتر */}if(s>bs){let thr=!lob&&d<24&&prog>8&&recO>5&&Math.random()<(.12+(t.q||0)*.3+(window.__noTac2?0:((t.T||TACTICS.bal).thr||0)))*((t.T||TACTICS.bal).direct<.3&&!window.__noTac?.75:1);/* v348: تكتيك الاستحواذ: بينيات أقل */const hu=this.human;if(hu&&q===hu.ctrl&&!lob&&d<24&&prog>5&&recO>3.2){thr=Math.random()<.45;s+=3.5;/* v346: زميلك بيلعبها بينية في الفراغ ليك وانت بتجري */}bs=s;best={p:q,lob,thru:thr,risk};}}
  return best;}
 /* ---------- ACTIONS ---------- */
 gkThrow(p,q){if(p.pend)return;const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy)||1;p.throwT=.65;p.gkThrowT=.65;p.pend={fn:()=>{p.windNow=1;this.gkThrowGo(p,q);p.windNow=0;},t:.6,fx:dx/d,fy:dy/d,dur:.35,go:true};p.windT=p.windD=.35;}/* (v328) الرمية بتبدأ بحركة الدراع (0.35 ث) والكورة بتسيب الإيد في لحظة الإفلات */
 gkThrowGo(p,q){const b=this.ball;const tx=q.x+q.vx*.4,ty=q.y+q.vy*.4,dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy)||1;p.fx=dx/d;p.fy=dy/d;const sp=clamp(7+d*.75,9,22);
  const held=b.inHands;b.inHands=false;b.z=1.3;this.kick(p,dx/d*sp,dy/d*sp,Math.max(0,4.9*d/sp-1.3/(d/sp))*.6);this.lastKick={p,kind:null,foot:!held};if(held)this.ruleRelease={p,kind:'gkhand',team:p.team,indirect:true,noDouble:true};p.kickT=0;p.throwT=.3;p.gkThrowT=.3;b.target=q;b.passer=p;b.passT=this.time;b.passFrom=p;p.stats.p++;
  const h=this.human;if(h&&!h.lock&&!h.auto&&q.team.idx===h.team){h.ctrl=q;h.charge=-1;h.recv=q;h.stickRel=hyp(Input.jx,Input.jy)<.15;}else if(h&&!h.lock&&!h.auto&&q.team.idx!==h.team)this.switchOnPass(q);}
 curlKick(p,dx,dy,sp,vz,ty,shift,a){const b=this.ball,d=hyp(dx,dy)||1,ux=dx/d,uy=dy/d;let nx=-uy,ny=ux;let sg=Math.sign(ny*(CY-ty));if(!sg)sg=Math.random()<.5?1:-1;nx*=sg;ny*=sg;
  const vx0=dx-nx*shift,vy0=dy-ny*shift,v=hyp(vx0,vy0)||1;this.kick(p,vx0/v*sp,vy0/v*sp,vz);const lx=-vy0/v,ly=vx0/v;b.sw=(nx*lx+ny*ly)*a/(KMAG*sp*.86);}
 kick(p,vx,vy,vz){const b=this.ball;p.kickAt=this.time;if(this.restartKind==='pen'&&vx*p.team.dir<=0){this.restart('fk',1-p.team.idx,b.x,b.y,true);return false;}if(!this.lawTouch(p,true))return false;{const gA=this.attG(p.team),dGk=hyp(gA[0]-p.x,gA[1]-p.y);b.lng=(this.restartKind!=='pen'&&(this.offAdv(p.team,p.x)<CX||(p.kType==='pass'&&dGk>25)||(dGk>30&&!this.restartKind&&!window.__farGoals))&&!(typeof window!=='undefined'&&window.__longGoals))?{team:p.team,gk:p.role==='GK'}:null;}/* (v360) طلب عمر: التسديدة في اللعب المفتوح من أبعد من 30 م من المرمى (مش من نص ملعبك بس) مابتدخلش جون (الضربة الحرة المباشرة مستثناة: القانون بيسمح بيها) — الحارس بيصدها أو بتطلع ركنية */ /* (v356) كمان التمريرة الطويلة (أبعد من 25 م عن المرمى) مايبقاش منها جون مباشر *//* (v354) كورة اتلعبت من نص ملعب صاحبها (تسديدة بعيدة/شوطة حارس): مايبقاش منها جون مباشر */if(this.restartKind==='pen'&&this.penExtension)this.penExtension.live=true;if(this.restartKind){this.enforceRestart();}if(this.restartKind)this.ruleRelease={p,kind:this.restartKind,team:p.team,indirect:!!this.indirect};if(b.inHands)this.handReleased=p;this.lastKick={p,kind:this.restartKind,foot:this.restartKind!=='throw'};this.contactMark(p);if(this.restartKind)this.spKick=this.time;b.cx=b.cy=0;b.sw=0;b.tw=vz>4?-6:0;if(b.inHands){b.inHands=false;if(vz>3){b.z=1.1;p.puntT=.4;}}p.kickT=this.restartKind==='throw'?0:.34;p.throwT=this.restartKind==='throw'?.4:0;b.owner=null;b.vx=vx;b.vy=vy;b.vz=vz;/* (v358) قياس التأخير: من لحظة رفع الصباع عن الزرار لحد خروج الكورة فعلاً — بيتخزن في window.__lat (آخر 80 قياس) عشان يتقاس على الموبايل الحقيقي */if(p._latT){const L2=window.__lat=window.__lat||[];L2.push({k:p._latK,ms:Math.round(performance.now()-p._latT)});if(L2.length>80)L2.shift();p._latT=null;}b.z=Math.max(b.z,.03);p.cool=.3;b.last=p;b.target=null;b.shot=null;b.passFrom=null;this.restartKind=null;SFX.kick(hyp(vx,vy)/28);}
 // الضربة بتتأجل لحد ما رجل اللاعب توصل للحظة لمس الكورة في الأنيميشن (Impact keyframe): الأول بيلف ناحية الهدف ويرجّع رجله، وبعدين الكورة تطلع
 windup(p,dur,fx,fy,fn){if(p.pend)return;p.pf0=[p.fx,p.fy];const n=hyp(fx,fy)||1;p.pend={fn,t:.6,fx:fx/n,fy:fy/n,dur:clamp(dur||.2,.07,.6),go:false};this.windTick(0);}
 reach(p){const b=this.ball;if(b.owner!==p)return false;if(b.inHands||this.restartKind||this.phase!=='play')return true;return hyp(b.x-p.x,b.y-p.y)<1.65&&b.z<1.3;}/* v214: 1.4 كانت بتضيّع ضغطة التمرير/التسديد لو الكورة بعدت شوية في اللمسة (الزرار ما يعملش حاجة) */
 windTick(dt){for(const p of this.all){const P=p.pend;if(!P)continue;if(this.ball.owner!==p||p.stun>0){p.pend=null;p.windT=0;continue;}
  if(P.go){p.windT-=dt;const k=Math.min(1,dt*14);p.fx+=(P.fx-p.fx)*k;p.fy+=(P.fy-p.fy)*k;const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n;p.vx*=1-Math.min(1,dt*5);p.vy*=1-Math.min(1,dt*5);
   if(p.windT<=0){p.windT=0;if(this.reach(p)){p.pend=null;p.fx=P.fx;p.fy=P.fy;P.fn();}else{P.go=false;P.t=.35;}}continue;}
  if(this.reach(p)){if((this.restartKind&&this.restartKind!=='pen')||(this.phase!=='play'&&this.restartKind!=='pen')||this.ball.inHands){p.pend=null;p.fx=P.fx;p.fy=P.fy;P.fn();continue;}P.go=true;p.windT=p.windD=P.dur;continue;}
  P.t-=dt;if(P.t<=0){p.pend=null;const b=this.ball;const d=hyp(b.x-p.x,b.y-p.y);if(d<.95&&b.z<1.3&&!this.other(p.team).pl.some(q=>hyp(q.x-b.x,q.y-b.y)<d-.2))P.fn();}}}
 pass(p,q,thru,lob,power){const b=this.ball;p.kType='pass';if(this.restartKind!=='throw'&&b.owner===p&&!p.windNow){if(p.pend)return;const d0=hyp(q.x-p.x,q.y-p.y);if(p.role==='GK'&&!this.restartKind&&d0<26&&!lob){this.gkThrow(p,q);return;}this.windup(p,lob?.15:clamp(.06+d0*.003,.07,.12),q.x-p.x,q.y-p.y,()=>{p.windNow=1;this.pass(p,q,thru,lob,power);p.windNow=0;});return;}const kind=this.restartKind;let lead=clamp(hyp(q.x-p.x,q.y-p.y)/18,.25,.75);{const hh=this.human;if(hh&&q===hh.ctrl)lead=clamp(hyp(q.x-p.x,q.y-p.y)/26,.1,.38);if(hh&&q===hh.ctrl&&lob&&!kind&&hyp(q.vx,q.vy)>2.5){let ld=1;for(let it=0;it<3;it++){const dd=hyp(q.x+q.vx*ld-p.x,q.y+q.vy*ld-p.y),sp0=clamp(dd*.72,11,25);let T=dd/sp0;for(let k2=0;k2<3;k2++){const s2=dd*.1/(1-Math.exp(-.1*T));T=dd/(s2*.93);}ld=clamp(T+.2,.6,2.4);}lead=ld;}/* (v313) كورة عالية للاعبك وهو بيجري: تيجي قدّامه في مكان وصوله بدل ما تنزل وراه *//* (v292) التمريرة للاعبك بتيجي عليه مش في مسافة قدامه — كانت بتروح في مكان فاضي لو وقفت أو غيّرت اتجاهك */}if(!thru&&!lob&&!kind){const qs=hyp(q.vx||0,q.vy||0);const dG0=hyp(q.x-p.x,q.y-p.y);const hvG=!!(this.human&&p===this.human.ctrl);const vaG=hvG?clamp(8.6+dG0*.24,8.6,15):clamp(6.8+dG0*.2,6.8,12.5);/* (v351) المستلم بيجري: الكورة بتتحسب على مكان وصوله بعد زمن وصول الكورة الفعلي، مش 0.12–0.4 ث بس (كانت بتسيب الكورة ورا اللاعب الجاري) *//* (v417d، عمر: «بيباصى الكورة لقدام خالص ومش بتجيلى، بتيجى للمدافع») السبب كان إن التمريرة ليك كانت بتتحسب بزمن طيران كامل
   (لحد 1.2 ث) وانت مش مضمون إنك تفضل جاري في نفس الخط، فالكورة تنزل قدامك 5-7 م عند المدافع. دلوقتي: الكورة ليك بتيجي على رجلك
   تقريبًا (تقديم بسيط 0.06-0.3 ث)، ولأي زميل تاني التقديم 85% من زمن الطيران بحد أقصى 1 ث. */
lead=qs>2.5&&(hvG||(this.human&&p.team.idx===this.human.team))?clamp(dG0/vaG,.15,1.2):(qs>3?clamp(dG0/34,.12,.4):0);}/* (v327) المستلم بيجري: الباص الأرضي بيروح قدامه شوية بدل رجله *//* (v298) تمريرة أرضية: الكورة بتروح على رجل المستلم نفسه */let tx=q.x+q.vx*lead,ty=q.y+q.vy*lead;if(thru){/* (v407) بينية: الكورة بتعدّي المستلم في الهوا وتنزل في المساحة قدامه بعد خط الدفاع، وطيرانها متحسوب على إنه يوصل مع نزولها */const g=this.attG(q.team);let ux=g[0]-q.x,uy=(g[1]-q.y)*.4;const gd=hyp(ux,uy)||1;ux/=gd;uy/=gd;const qs0=hyp(q.vx||0,q.vy||0);if(qs0>2.2){const mx=q.vx/qs0,my=q.vy/qs0;if(mx*ux+my*uy>-.2){ux=mx*.8+ux*.2;uy=my*.8+uy*.2;const un=hyp(ux,uy)||1;ux/=un;uy/=un;}}const qv=clamp(qs0,4.6,8.4),d0=hyp(q.x-p.x,q.y-p.y);if(d0<9){const fb=clamp(qv*.4,2,3.2);tx=q.x+ux*fb;ty=q.y+uy*fb;p._thruChip=false;p._thruClear=true;p._thruT=null;}else{const T=clamp(d0/(window.__thruTd||12),.55,1.3),run=qv*T*((this.human&&q===this.human.ctrl)?.45:1);/* (v417j، عمر: «الباصات بتيجي بعيد عني») البينية ليك بتيجي على بعد ~45% من مسافة جريك بدل 100% */const opps=this.other(p.team).pl.filter(o=>o.role!=='GK'&&!o.off);let bst=null;for(const off of [0,-2,2,-4,4,-6,6]){const px=clamp(q.x+ux*run-uy*off,1,L-1),py=clamp(q.y+uy*run+ux*off,1,W-1);let near=99;for(const o of opps)near=Math.min(near,hyp(o.x-px,o.y-py));if(near<2.1)continue;const sx=px-p.x,sy=py-p.y,sl=hyp(sx,sy)||1,rx=q.x-p.x,ry=q.y-p.y,al=clamp((rx*sx+ry*sy)/sl,0,sl),clr=hyp(p.x+sx/sl*al-q.x,p.y+sy/sl*al-q.y);if(clr<1.2)continue;const sc=Math.min(near,6)*1.2+Math.min(clr,4)*1.2+(px-q.x)*.4-Math.max(0,2.2-clr)*6-Math.max(0,4-Math.abs(off))*.5;if(!bst||sc>bst.sc)bst={px,py,sc};}if(bst){tx=bst.px;ty=bst.py;p._thruChip=false;p._thruClear=true;p._thruT=T;}else{tx=q.x+ux*run;ty=q.y+uy*run;p._thruChip=false;p._thruClear=false;p._thruT=T;}}}else p._thruClear=false;tx=clamp(tx,1,L-1);ty=clamp(ty,1,W-1);
  if(kind==='throw'){const into=p.y<CY?1:-1;ty=into>0?Math.max(ty,2.2):Math.min(ty,W-2.2);b.y=into>0?Math.max(b.y,.15):Math.min(b.y,W-.15);const dd=hyp(tx-p.x,ty-p.y);if(dd>24){tx=p.x+(tx-p.x)/dd*24;ty=p.y+(ty-p.y)/dd*24;}const d2=hyp(tx-p.x,ty-p.y)||1,sp2=clamp(d2*.95,7,15);b.z=2.05;this.kick(p,(tx-p.x)/d2*sp2,(ty-p.y)/d2*sp2,(4.9*(d2/sp2))-2.05/(d2/sp2));b.target=q;b.passer=p;b.passT=this.time;b.passFrom=p;p.stats.p++;const h=this.human;if(h&&!h.lock&&!h.auto&&q.team.idx===h.team)h.ctrl=q;return;}
  const ox=b.owner===p?b.x:p.x,oy=b.owner===p?b.y:p.y;const fat=1.3-.3*p.stam/100;
  const k=this.rain?.62:.85;const cross=lob&&Math.abs(this.attG(p.team)[0]-tx)<18&&Math.abs(ty-CY)<20&&p.role!=='GK';let acc=(1-(cross?p.st.cross:lob||hyp(tx-ox,ty-oy)>25?p.st.lpass:p.st.pass)/100)*fat;if(this.real&&kind!=='throw'&&!this.restartKind){/* v217 واقعية: دقة التمرير تتأثر بالضغط (خصم أقل من 2 م)، وضع الجسم (تمرير عكس اتجاه وقفته)، والقدم الضعيفة */let pr=0;for(const q of this.other(p.team).pl)if(hyp(q.x-ox,q.y-oy)<2){pr=1;break;}acc*=Math.min(1.8,1+pr*.35+(this.offBal(p,tx-ox,ty-oy)-1)+(this.wfK(p,tx-ox,ty-oy)-1));}
  if(this.human&&p===this.human.ctrl)acc*=.62;if(thru&&p._thruClear)acc*=.25;/* (v292) تمريرات لاعبك أدق شوية (التشتت كان بيباين كأن الكورة بتروح لمكان فاضي) */
  if(lob&&!cross){const ux=tx-ox,uy=ty-oy,ud=hyp(ux,uy)||1,pull=Math.min(2.2,ud*.06);tx-=ux/ud*pull;ty-=uy/ud*pull;}
  if(cross&&power!=null&&kind!=='throw'&&this.human&&p.team.idx===this.human.team){const g0=this.attG(p.team),sd0=Math.sign(p.y-CY)||1,pw0=clamp(power,0,1);let zx,zy;if(pw0<.32){zx=g0[0]-p.team.dir*8;zy=CY+sd0*3;}else if(pw0<.45){zx=g0[0]-p.team.dir*6.5;zy=CY+sd0*(GW/2-1.4);}else if(pw0<.78){zx=g0[0]-p.team.dir*10.5;zy=CY-sd0*1.2;}else{zx=g0[0]-p.team.dir*6.5;zy=CY-sd0*(GW/2-1.4);}tx=clamp(zx,1,L-1);ty=clamp(zy,1,W-1);let bq0=q,bqd=1e9;for(const q2 of p.team.pl){if(q2===p||q2.role==='GK'||q2.off)continue;const dd=hyp(q2.x-zx,q2.y-zy);if(dd<bqd){bqd=dd;bq0=q2;}}q=bq0;/* المستلم بقى أقرب مهاجم للمنطقة المقصودة */}/* v346: قوة العرضية بتختار المنطقة: سحبة قصيرة=أرضية قريبة، تالتة=القائم القريب، وسط=نقطة الجزاء، كاملة=القائم البعيد */
  else if(cross){tx=clamp(tx+q.vx*.4,1,L-1);ty=clamp(ty+q.vy*.4,1,W-1);}/* v346: العرضية بتتلعب في الفراغ قدّام جري المهاجم مش على مكانه */
  else if(lob&&power!=null&&kind!=='throw'){const scale=.55+clamp(power,0,1)*.9;tx=clamp(ox+(tx-ox)*scale,1,L-1);ty=clamp(oy+(ty-oy)*scale,1,W-1);}
  /* v410: الكورة الطويلة العالية كانت بتتلعب على مكان الزميل بعد 0.1–0.38 ث بس، والكورة بتقعد في الهوا 1.2–1.8 ث،
     فبتنزل ورا الزميل بـ 4–6 م (ومحدش بيوصلها). دلوقتي الهدف بيتحسب على مسافة الطيران الفعلية */
  if(lob&&kind!=='throw'&&!cross&&power==null&&!(typeof window!=='undefined'&&window.__noLobLead)){const _dl=hyp(q.x-ox,q.y-oy);if(_dl>15){const _sp=clamp(_dl*.72,11,25),_T=_dl/_sp;tx=clamp(q.x+q.vx*_T,1,L-1);ty=clamp(q.y+q.vy*_T,1,W-1);}}
  const dx=tx-ox,dy=ty-oy,d=hyp(dx,dy)||1;const a=Math.atan2(dy,dx)+acc*.1*R(-1,1);let sp,vz=0;
  const driven=cross&&power!=null&&power<.32&&kind!=='throw'&&this.human&&p.team.idx===this.human.team;/* v346: سحبة قصيرة على العرضية = عرضية أرضية سريعة */
  if(driven){sp=clamp(d*.85+7,13,27)*(1+acc*.1*R(-1,1));vz=.4;}
  else if(lob){sp=clamp(d*.72,11,25);let T=d/sp;for(let i=0;i<3;i++){sp=d*.1/(1-Math.exp(-.1*T));T=d/(sp*.93);}

   if(kind==="corner"){/* (v295) الركنية: كانت بتتضرب زي كروس عادي (٢٠ م/ث تقريباً مواسية للخط)، فتعدي على راس الزميل بسرعة ما حدش يعرف يستلمها وتطلع برّه. دلوقتي قوس أعلى وأبطأ يوصل لحد الصندوق */T=clamp(d/12,1.3,2.4);sp=d*.1/(1-Math.exp(-.1*T));}
   sp*=1+acc*.12*R(-1,1);vz=cross?(1.7+4.9*T*T)/T:4.9*T;}
  else if(thru&&p._thruChip){const T=clamp(p._thruT||.8,.45,1.4);sp=clamp(d*.1/(1-Math.exp(-.1*T)),9,26);vz=4.9*T*(window.__thruArc||1.25);}
  else{const hv=!!(this.human&&p===this.human.ctrl&&!kind&&!thru);/* v334: تمريرة لاعبك الأرضية أسرع وصولاً (كانت بطيئة: 20 م في ~2 ث) */const va=(hv?clamp(8.6+d*.24,8.6,15):clamp(6.8+d*.2,6.8,12.5))*(thru?(p._thruClear?1.25:1.08):1);let kk=k;if(this.phys&&(PHYS&1)){/* v216: التمريرة الأرضية بتتحسب على إبطاء النجيلة الواقعي (a + b*v) بدل التناقص الأسي القديم، عشان توصل بنفس سرعة الوصول */const bq=this.rain?.56:.4,s0=va+bq*d;kk=bq+.3/Math.max(2,(s0+va)/2);}sp=clamp(va+kk*d,8,32);if(thru&&window.__thruSpd)sp*=window.__thruSpd;sp*=(1+acc*.1*R(-1,1));}if(window.__dbgPass)window.__dbgPass.push({tx:+tx.toFixed(1),ty:+ty.toFixed(1),d:+d.toFixed(1),sp:+sp.toFixed(1),thru:!!thru});
  this.kick(p,Math.cos(a)*sp,Math.sin(a)*sp,vz);b.target=q;b.cross=cross;b.passer=p;b.passT=this.time;b.passFrom=p;p.stats.p++;this.ev('pass',{p,q,lob:!!lob,thru:!!thru},3);this.followRun(p,q,thru,lob,kind);
  const h=this.human;if(h&&!h.lock&&!h.auto&&q.team.idx===h.team){h.ctrl=q;h.charge=-1;h.recv=q;h.stickRel=hyp(Input.jx,Input.jy)<.15;}else if(h&&!h.lock&&!h.auto&&q.team.idx!==h.team)this.switchOnPass(q);}
 // (3D) القدم الضعيفة: لو التسديدة رايحة ناحية رجله الضعيفة بزاوية أكتر من ~25° عن اتجاه جسمه بيشوط بيها → الخطأ بيزيد 6% لكل نجمة ناقصة عن 5
 /* v217: وضع الجسم: كل ما الاتجاه المطلوب بعيد عن اتجاه وقفة اللاعب (أكتر من ~78 درجة) الخطأ بيزيد لحد +35%، أقل لو توازنه ورشاقته عاليين. بيرجع 1 لو مش وضع الواقعية */
 offBal(p,dx,dy){if(!this.real)return 1;const d=hyp(dx,dy)||1,F=p.pf0||[p.fx,p.fy],c=(F[0]*dx+F[1]*dy)/d,off=clamp((.2-c)/1.2,0,1),bal=((p.st.bal||60)+(p.st.agi||60))/2;return 1+off*.35*clamp((100-bal)/50,.3,1.2);}
 wfK(p,dx,dy){const d=hyp(dx,dy)||1,lat=(p.fx*dy-p.fy*dx)/d,weakLeft=!p.lefty;return(weakLeft?lat>.42:lat<-.42)?1+(5-(p.st.wf||3))*.06:1;}
 humAim(p){const h=this.human;if(!h||h.ctrl!==p)return null;const rk=this.restartKind;if(rk==='pen'||rk==='fk')return h.fkAim!=null?h.fkAim:null;if(h.stickTy==null)return null;const sy=h.stickTy;/* (v387) مساعدة التصويب بالمسافة: كاملة جوه الـ18، بتقل تدريجيًا، وبتختفي عند 25 متر (كانت شغالة من أي مسافة) */if(window.__noAimAssist)return sy;const g=this.attG(p.team),d=hyp(g[0]-p.x,g[1]-p.y);if(d>=28)return sy;const k=d<=20?1:clamp((28-d)/8,0,1);if(Math.abs(sy-CY)<GW/2+4.5)return sy+(clamp(sy,CY-GW/2+.45,CY+GW/2-.45)-sy)*k;return sy;}/* v342 */
 aimY(){const h=this.human;if(!h)return CY;const rk=this.restartKind;if(rk==='fk'||rk==='pen'){if(h.fkAim!=null)return h.fkAim;return CY+(rk==='pen'?(h.aimNow||0)*2.9:(h.aimNow!=null?h.aimNow:(h.autoA||0))*2.7);}if(h.stickTy!=null)return h.stickTy;return CY+(h.aimM!=null?h.aimM:(h.autoA||0))*2.7;}
 shoot(p,pow,aim,fin,chip){const b=this.ball;p.kType='shot';if(b.owner===p&&!p.windNow){if(p.pend)return;const g0=this.attG(p.team);this.windup(p,this.restartKind==='pen'?.55:.11+pow*.06,g0[0]-p.x,(this.humAim(p)!=null?this.humAim(p):CY+aim*3)-p.y,()=>{p.windNow=1;this.shoot(p,pow,aim,fin,chip);p.windNow=0;});return;}
  const t=p.team,g=this.attG(t);const isFk=this.restartKind==='fk';const hsT=this.humAim(p);if(isFk)for(const q of this.other(t).pl)if(q.wallP)q.jumpT=.45;const isPen=this.restartKind==='pen';const fat=1.35-.35*p.stam/100;
  const ox=b.owner===p?b.x:p.x,oy=b.owner===p?b.y:p.y;const dist0=hyp(g[0]-ox,g[1]-oy);let press=1;if(!isPen&&!isFk)for(const q of this.other(t).pl){if(q.role!=='GK'&&hyp(q.x-ox,q.y-oy)<1.8){press=1.35;break;}}
  if(this.rookie&&t.star===p&&!isPen&&!isFk)press*=.75;/* (v194) الموسم الأول بس: دقة تسديدة نجمك أحسن (تشتت الزاوية أقل 25%) عشان اللي بيلعب لأول مرة ميحسش إن اللعبة صعبة */
  let err=isPen||isFk?R(-1,1)*(1.08-p.st.shot/100)*6.4*(.55+pow*.6)*fat:R(-1,1)*(1.1-p.st.fin/100)*.48*(.55+pow*.6)*fat*press*Math.max(6,dist0)*(1+Math.max(0,dist0-17)*.045)*this.wfK(p,g[0]-ox,CY-oy)*this.offBal(p,g[0]-ox,CY-oy);if(isPen)err*=.45;if(isFk)err*=1.35*(1+Math.max(0,dist0-18)*.07)*(1+Math.max(0,dist0-26)*.25);/* v308: الضربة الحرة من بعيد كانت بدقة الضربة القريبة (مفيش حد مسافة في الخطأ) فمعظم فاولات 22-30م بتدخل — دلوقتي الخطأ بيكبر مع المسافة */if(!isPen&&!isFk&&this.human&&t.idx===this.human.team&&dist0<15)err*=.5+.5*dist0/15;/* v333: لاعبك: التسديدة من 12 م فأكتر كانت بتطلع برا كتير (حتى 60% من 25 م) فالأهداف قليلة؛ التشتت بيقل تدريجياً مع المسافة (حد أدنى 62%) */if(!isPen&&!isFk&&this.human&&t.idx===this.human.team&&dist0>10)err*=clamp(1-(dist0-10)*.03,.5,1);/* (v292) تسديدة لاعبك من قريب أدق: الشوتة المظبوطة من قدام المرمى كانت بتطلع برا كتير من التشتت العشوائي */if(this.human&&t.idx===this.human.team&&this.difficulty&&this.difficulty.acc&&!isPen)err*=this.difficulty.acc;/* v218: مستوى الصعوبة بيأثر على دقة تسديدك (سهل أدق، أسطوري أصعب) */const hPen=isPen&&this.human&&this.human.ctrl===p,chP=clamp((pow-.5)*2,0,1);if(hPen)err=0;/* (v281) مرمى مفتوح: الحارس برا مكانه (7م+ عن الخط) أو واقع/مصاب = الخطأ العشوائي 35% بس والكورة ماتطلعش برا القائمين. تسديدة بحارس في مكانه زي ما هي */const gkO=!isPen&&!isFk?this.gkOf(this.other(t)):null;const openNet=!isPen&&!isFk&&(!gkO||gkO.off||gkO.stun>0||Math.abs(gkO.x-g[0])>=7);if(openNet)err*=.35;/* (v188) جزاء اللاعب: الكورة بتروح مكان المؤشر بالظبط */
  if(!window.__oldErr&&this.human&&t.idx===this.human.team){if((isFk||isPen)&&hsT!=null)err=isPen?err*.4:R(-1,1)*(1.08-p.st.shot/100)*2.2*(.7+pow*.4)*fat*(1+Math.max(0,dist0-25)*.03);else if(!isFk&&!isPen&&this.human.ctrl===p){const ak=dist0<=16.5?1:clamp((25-dist0)/8.5,0,1);err*=hsT!=null?(.3+.7*(1-ak)):(.7+.3*(1-ak));err*=1+Math.max(0,dist0-25)*.7;err*=.6;}/* (v415) تشتت تسديدة لاعبك اتضيّق 40% — كانت بتطلع برا المرمى بكتير حتى والسهم على المرمى *//* (v351) مع السهم التشتت أقل بكتير: الكورة تروح على اتجاه العصا */}/* v342: السهم: التشتت أقل عشان الكورة تروح ناحيته */
  if(!isPen&&!isFk&&this.advT===t.idx)err*=.62;/* (v353 fix v364) كانت بتتحسب بعد ما ty اتحدد فمكانتش بتأثر — دلوقتي تسديد زملايته أدق فعلاً (تشتت أقل 38%)، والخصم زي ما هو */
  let ty=(hsT!=null?hsT:CY+aim*(isPen?2.9:2.7))+err;/* (v387) من 25 متر وطالع: تسديدة اللاعب البشري بتتشعب اكتر كل ما بعد، عشان التسديد البعيد مايبقاش دقة التسديد القريب *//* v308: تسديدات كتير كانت بتطلع برة الملعب خالص. لو الحارس في مرماه والتسديدة رايحة برة القائم، بنسبة 55% بنرجّعها جوه المرمى جنب الحارس عشان تبقى تصدي بدل ما تطلع برة (الأهداف نفسها مش بتتغير) */const gkS=!isPen?this.gkOf(this.other(t)):null,gkIn=!!(gkS&&!gkS.off&&!(gkS.stun>0)&&Math.abs(gkS.x-g[0])<2.4);const uAdv=(this.advT===t.idx);let tameW=false;if(!isPen&&!hPen&&hsT==null&&gkIn&&Math.abs(ty-CY)>GW/2-.35&&Math.random()<(uAdv?.22:.55)){tameW=true;ty=clamp(ty,CY-GW/2+.5,CY+GW/2-.5);if(uAdv){const sy2=gkS.y;if(Math.abs(ty-sy2)<1.05)ty=sy2+Math.sign(ty-sy2||1)*1.05;}else{const sy=gkS.y,off=1.2;if(Math.abs(ty-sy)>off)ty=sy+Math.sign(ty-sy||1)*off;}}if(openNet&&hsT==null)ty=clamp(ty,CY-GW/2+.35,CY+GW/2-.35);/* (v364) مساعدة التصويب بطلب عمر: تسديدة فريق اللاعب في اللعب المفتوح تروح دايماً جوه إطار المرمى — العصا بتختار النص، ولو في النص تروح على نص المرمى. الحرة والجزاء زي ما هما */if(!isPen&&!isFk&&this.human&&t.idx===this.human.team){const ck=dist0<=20?1:clamp((30-dist0)/10,0,1);const cone=Math.abs(ty-CY)<GW/2+2.2;if(ck>0&&cone)ty=ty+(clamp(ty,CY-GW/2+.45,CY+GW/2-.45)-ty)*ck;if(hsT!=null&&dist0<=25&&cone)ty=clamp(ty,CY-GW/2+.45,CY+GW/2-.45);}/* (v415) مساعدة تصويب: تسديدة والسهم جوه قوس المرمى بتتقفل جوه القائمين لحد 25 متر، والارتفاع تحت العارضة */const psoOn=!!(this.pso&&this.pso.on);let dvP=isPen?CY+(Math.random()<(hPen?.3:.42)+(psoOn&&hPen?aiLvl(this.other(p.team))*.05:0)?(Math.sign(ty-CY)||1):pick([-1,0,1]))*2.9:null;if(isPen&&(!hPen||chP<=.85)&&dvP!=null&&Math.sign(dvP-CY)===(Math.sign(ty-CY)||0)&&Math.abs(ty-CY)>.5)dvP=CY+clamp(ty-CY,-2.9,2.9);/* (v298) الحارس لما يخمّن الجهة صح بيرتمي لمكان الكورة نفسه مش لـ 2.9 م ثابتة: كان بيعدّي الكورة (التي في 1-2 م من النص) وما بيصدّش خالص */if(isPen&&psoOn&&this.human&&!hPen&&p.team.idx!==this.human.team){const gy=inputWorld(this).y;if(Math.abs(gy)>.45)dvP=CY+Math.sign(gy)*2.9;}/* v214: في الترجيح لو انت بتدافع، اتجاه العصا قبل ما الخصم يشوط = تخمين الحارس */if(hPen&&chP>=.45&&chP<=.85&&Math.abs(dvP-ty)<1.3&&Math.random()<.45)ty=dvP+R(-.2,.2);/* (v188) الحارس خمّن صح = الكورة بتوصله */if(hPen&&chip&&!window.__noPenType)ty=CY+clamp((ty-CY)*.35,-1.1,1.1);if(hPen&&chip&&!window.__noPenType&&dvP!=null&&Math.abs(dvP-CY)<.5&&Math.random()<.9)ty=CY+R(-.25,.25);/* بانينكا: لو الحارس ثبت في النص الكورة بتروحله (مخاطرة حقيقية، مش هدف مضمون) *//* v347: بانينكا: لوب بطيء ناحية النص تقريباً */let dx=g[0]-ox,dy=ty-oy,d=hyp(dx,dy)||1;let sp=16+pow*14+p.st.shot/100*4;if(!isPen&&!isFk&&!chip&&!fin&&this.human&&t.idx===this.human.team&&!window.__noPW)sp=20+clamp((pow-.5)*2,0,1)*13+p.st.shot/100*4;/* (v354) الضغطة السريعة كانت ضعيفة (~20 م/ث) — بقت ~23، والشحن الكامل زي ما هو (~35) *//* v341: فرق حقيقي بين ضغطة (≈20) وشحن كامل (≈35) بدل 26-32 */if(hPen)sp=14+pow*9+p.st.shot/100*2;const penPan=!!(hPen&&chip&&!window.__noPenType),penPlaced=!!(hPen&&fin&&!chip&&!window.__noPenType);if(penPan)sp=9.5+pow*1.5;/* v347: جزاء موجّه (أبطأ ومحصور في الارتفاع) أو بانينكا */const T=d/sp;
  let hz=R(.12,1.25)+Math.max(0,pow-.9)*6*(1.05-p.st.shot/100)+R(0,1)*(1-p.st.shot/100)*.8*fat+(dist0>17?R(0,1)*(1.1-p.st.shot/100)*Math.min(2.6,(dist0-17)*.18)*(.6+pow*.6):0);if(dist0>28&&!isPen&&!isFk)hz=Math.min(hz,R(.2,1))+Math.max(0,pow-.9)*6*(1.05-p.st.shot/100);/* v247: تسديدة من بعيد (+28م) ماتطلعش لوب فوق إيد الحارس وتنزل تحت العارضة: ارتفاع الوصول محدود بـ1م (القوة الزيادة فوق 90% لسه بتطلع فوق العارضة) */if(!isPen&&!isFk&&!chip&&!fin&&this.human&&t.idx===this.human.team&&!window.__noPW){const chg=clamp((pow-.5)*2,0,1);hz=clamp(.2+chg*1.6+R(-.1,.1),.15,1.9);/* v337: ارتفاع التسديدة بيزيد مع شحن القوة (كان عشوائي) */}
  if(!isPen&&!isFk&&!chip&&!fin&&dist0>18&&this.human&&t.idx===this.human.team&&!window.__noLS&&(window.__noPW||pow>.7))hz=clamp(Math.max(hz,R(.8,1.5)),.8,1.8);/* v336: تسديدة بعيدة بترتفع بدري فتعدّي فوق المدافعين وتنزل تحت العارضة */if(isPen)hz=R(.15,1.5)+(pow>.95?(pow-.95)*16:0);if(hPen)hz=this.human.fkAimZ!=null?clamp(this.human.fkAimZ+R(-.08,.08),.15,2.35):(chP>.85?2.9+(chP-.85)/.15*1.6:R(.2,.8)+chP*.5);if(penPan)hz=.75+R(-.12,.12);if(penPlaced)hz=Math.min(hz,1.05);/* v343 */if(!isPen&&!hPen&&gkIn&&hz>2.25&&(tameW||Math.random()<.55))hz=clamp(hz,.3,1.9);if(!isPen&&!isFk&&this.human&&t.idx===this.human.team&&hz>2.15)hz=clamp(hz,.3,2.15);/* v308: التسديدة اللي طالعة فوق العارضة بترجع جوه الحارس بدل ما تطلع برة *//* (v188) قوة زيادة عن اللزوم (فوق 85%) = الكورة فوق العارضة */
  /* (v417c، عمر: «فكك من السهم، عايز كل التسديد يبقى رايح على المرمى») تسديدة فريقك بقت على المرمى دايمًا:
   الهدف بيتحدد جوه القائمين (والسهم مابقاش بيحدد الاتجاه)، والقرب من المرمى بيحطها في الركنة البعيدة عن الحارس،
   والبعيد بيقرّبها للنص فالحارس يلحقها. مهارة اللاعب (fin) بتحدد قد إيه يقدر يقرّبها من القايم. */
if(!isPen&&!isFk&&!hPen&&this.human&&t.idx===this.human.team&&!window.__arrowAim){
 const gkq=this.gkOf(this.other(t)),corner=GW/2-.45;
 const near=clamp(1-(dist0-5)/25,0,1);
 const skill=clamp((p.st.fin-45)/45,0,1);
 const away=(gkq&&Math.abs(gkq.x-g[0])<3)?(gkq.y>CY?-1:1):(Math.random()<.5?-1:1);
 const off=clamp(corner*(.5+.42*near)*(.72+.28*skill)*(.9+.22*Math.random()),.35,corner);
 ty=CY+away*off;
 hz=clamp(.22+Math.random()*(.5+1.2*near)+Math.max(0,pow-.85)*.8,.15,2.05);
 dx=g[0]-ox;dy=ty-oy;d=hyp(dx,dy)||1;
}
if(window.__shotDbg&&!isPen&&!isFk)window.__shotDbg.push({ty,hz,d:dist0,hsT,mine:!!(this.human&&t.idx===this.human.team)});/* v242: تسديدة ماهرة عشوائية (لاعبك بس): فوق الحارس لو الحارس طالع من على الخط، وبمستوى التسديد */if(!chip&&fin&&!isPen&&!isFk&&!window.__noSkillShot&&this.human&&t.idx===this.human.team&&dist0>=6&&dist0<=19){const gkq=this.gkOf(this.other(t));if(gkq&&Math.abs(gkq.x-g[0])>=7&&Math.random()<clamp(.2+Math.max(0,p.st.shot-55)/100*.6,0,.5)){chip=true;this.banner={t:'تسديدة ماهرة!',life:.9,small:true};this.ev('skill',{p,k:'chipfin'},2);}}
  /* v256: كليب التسديدة بيتاختار من نوعها (تشييب/ملفوفة/من قريب/قوية) والمسافة وسرعة اللاعب — كل واحدة شكل مختلف */
  /* v315: transient visual variation, ball physics and contact timing stay unchanged. */
  const sv=Math.sin((p.i||0)*12.9898+(p.kc||0)*78.233+this.time*3.17)*43758.5453;const sf=sv-Math.floor(sv);p.shotV=.92+sf*.16;p.shotLean=(sf-.5)*.12;{/* v347: تسديدة وهو مش متوازن (جسمه بعيد عن اتجاه المرمى او ضغط): ميلان وخطوة متابعة بصرية بنفس معامل الدقة اللي في الحساب */const ob0=this.real?this.offBal(p,g[0]-ox,CY-oy)-1:0;p.obK=(!isPen&&!isFk)?clamp(ob0/.3+(press>1?.4:0),0,1):0;p.obS=this.time;p.obSg=sf<.5?-1:1;}
  p.shotK=null;if(!isPen&&!isFk){const pv=hyp(p.vx||0,p.vy||0);if(chip)p.shotK='shotChip';else if(fin&&dist0>7)p.shotK='shotCurl';else if(dist0<9)p.shotK='shotClose';else if(pow>=.8&&dist0>=18)p.shotK='shotPower';else if(pv>3.2)p.shotK='shotRun';else if(!this._animVar)p.shotK=p.lefty?'kickL':(((p.i||0)+(p.kc||0))%2?'shotSide':'kickM');else{/* (v314) تنويع شكل التسديدة حسب ارتفاعها وقوتها بدل ما تتحدد بترتيب اللاعب بس */const pool=p.lefty?['kickL','kickL','kickM','shotSide']:['shotSide','kickM','shotP','shotSide','kickM'];if(hz<.75&&dist0<17&&Math.random()<.6)p.shotK='shotClose';else if(hz>1.7&&dist0<24&&pow<.8&&Math.random()<.6)p.shotK='shotChip';else if(pow>=.8&&dist0>=13&&Math.random()<.7)p.shotK='shotPower';else p.shotK=pool[Math.floor(Math.random()*pool.length)];}}
  if(chip&&!isPen&&!isFk&&dist0>=5&&dist0<=24){const speed=clamp(10+pow*5,11,15),tf=-Math.log(Math.max(.05,1-.1*d/speed))/.1;this.kick(p,dx/d*speed,dy/d*speed,(.45+4.9*tf*tf)/tf);}
  else if(fin&&!isPen&&!isFk&&d>7){const sk=p.st.shot/100;let fAim=hsT!=null?hsT:CY+aim*3.05;if(!window.__arrowAim&&this.human&&t.idx===this.human.team)fAim=ty;
   /* (v366) تسديدة R2 للاعبك: الهدف هو زاوية المرمى نفسها. اتجاه العصا بيحدد الناحية (يمين/شمال)، والقوس بيتقفل عند 0.55 م جوه القايم بدل ما يطير برّه المرمى (قبل كده الهدف كان متسحب على مسافة القوس وطلع برّه القايم) */
   {const mine=!!(this.human&&t.idx===this.human.team);
    if(mine&&d<=16.5){const side=hsT!=null?(fAim<CY-0.2?-1:fAim>CY+0.2?1:0):(aim<-.2?-1:aim>.2?1:0);let want;
     if(side)want=CY+side*(GW/2-.55);else{const gkq=this.gkOf(this.other(t));want=CY+((gkq&&gkq.y<CY)?1:-1)*(GW/2-.55);}
     fAim=want;}}
   const fErr=err*(hsT!=null?.4:.55)*(1+Math.max(0,dist0-25)*.8);/* (v354) تسديدة R2 (اللفّة) كانت بتتجاهل العصا وتروح ناحية النص (انحراف ~2.6 م لما تصوّب جنب القايم) — دلوقتي بتروح على اتجاه العصا وأدق من العادية */const ty2=(!window.__arrowAim&&this.human&&t.idx===this.human.team)?clamp(fAim,CY-GW/2+.35,CY+GW/2-.35):(openNet?clamp(fAim+fErr,CY-GW/2+.35,CY+GW/2-.35):(tameW?clamp(ty,CY-GW/2+.35,CY+GW/2-.35):fAim+fErr)),dy2=ty2-oy,d2=hyp(dx,dy2)||1;const fCor=!!(this.human&&t.idx===this.human.team&&hsT!=null&&Math.abs(fAim-CY)>2.2);const fsp=16+pow*7.5+sk*3.5+(fCor?3.5:0);/* (v354) R2 متوجهة على الزاوية (فريقك بس): أسرع شوية */const Tf=-Math.log(Math.max(.05,1-.1*d2/fsp))/.1;const hz2=(this.human&&t.idx===this.human.team&&!window.__noPW?.3+clamp((pow-.5)*2,0,1)*1.2+R(-.1,.1):R(.5,1.6))+Math.max(0,pow-.9)*5*(1.05-sk)+(dist0>18?R(0,.5):0);const vzf=(hz2+4.9*Tf*Tf)/Tf;const shift=(.8+sk*.9)*R(.85,1.15)*Math.min(1,d2/14),a=2*shift/(Tf*Tf);this.curlKick(p,dx,dy2,fsp,vzf,ty2,shift,a);}
  else if(isFk&&d<36){const sk=p.st.shot/100;const fkU=!!(this.human&&t.idx===this.human.team&&this.human.ctrl===p&&!window.__noFkType),fkLob=fkU&&!!chip,fkCurl=fkU&&!!fin&&!chip;/* v347: ضربة حرة: عادية / لفّة (زرار اللفّة) / تنزيل فوق الجدار (زرار التمرير العالي) */const fsp=(13+pow*5+sk*3)*(fkLob?.84:1);const Tf=-Math.log(Math.max(.05,1-.1*d/fsp))/.1;hz=R(1.0,2.3)+(1-sk)*R(-.6,1.5)+Math.max(0,pow-.85)*3;if(dist0>22)hz=Math.min(hz,R(.55,1.45));if(!window.__oldErr&&this.human&&t.idx===this.human.team&&this.human.ctrl===p){if(this.human.fkAimZ!=null)hz=clamp(this.human.fkAimZ+R(-.12,.12),.15,2.35);else{const chg=clamp((pow-.5)*2,0,1);hz=clamp(.7+chg*1.3+R(-.15,.15),.5,2.1);if(dist0>22)hz=Math.min(hz,1.5);}}/* v343: ارتفاع الفاول من السحب الرأسي *//* v342: ارتفاع الفاول بيزيد مع الشحن */if(fkLob)hz=this.human.fkAimZ!=null?clamp(this.human.fkAimZ+R(-.12,.12),.3,2.3):clamp(1.75+R(-.15,.15),1.3,2.15);const vzf=(hz+4.9*Tf*Tf)/Tf+(fkLob?.5*KMAG*9*fsp*Tf:0);/* v308: الفاول البعيد كان بيوصل في الركنة العالية اللي الحارس مش طايلها — دلوقتي ارتفاعه محدود زي تسديدات المسافات الطويلة */
   const shift=(1+sk)*R(.7,1.2)*clamp(1-(dist0-18)*.045,.45,1)*(dist0>24?.45:1)*(fkCurl?1.7:fkLob?.5:1),a=2*shift/(Tf*Tf);this.curlKick(p,dx,dy,fsp,vzf,ty,shift,a);if(fkLob&&b.last===p&&!b.owner){b.tw=9;b.dipS=this.time;}}/* v308: اللفة في الضربة الحرة كانت ثابتة (حوالي 1.5م) على أي مسافة، فالكورة كانت بتوصل بعيد عن المكان اللي بتصوّب عليه وتعدّي الحارس — دلوقتي اللفة بتقل مع المسافة فالكورة توصل قريب من مكان التصويب */
  else{let vz=(hz+4.9*T*T)/T;if(!isPen&&!isFk&&!hPen&&this.human&&t.idx===this.human.team&&!window.__noPW)vz*=.66+.34*clamp((pow-.5)*2,0,1);/* v337: شحن قليل = تسديدة أرضية، شحن كامل = ترتفع (القوس كان واحد مهما كان الشحن) */
  {/* v347: تسديدة بعيدة بتنزل (dip): لفّة لقدّام (b.tw>0) بتنزّل الكورة في آخر الطريق، والارتفاع الابتدائي بيتعوّض عشان تعدّي الخط على نفس الارتفاع */const hu2=!!(this.human&&t.idx===this.human.team);const cg=clamp((pow-.5)*2,0,1);const dipOn=!isPen&&!isFk&&!chip&&!fin&&!hPen&&!window.__noDip&&dist0>=(hu2?13:20)&&(hu2?(cg>=.4&&cg<=.9):false);const TW=22;if(dipOn){const A=KMAG*TW*sp;vz+=.5*A*T;}
   const okK=this.kick(p,dx/d*sp,dy/d*sp,vz);if(dipOn&&okK!==false&&this.ball.last===p&&!this.ball.owner){this.ball.tw=TW;this.ball.dipS=this.time;}}}b.shot={by:p,t:this.time,pen:isPen,d,fin:!!fin&&!isPen,fk:isFk};this.shotNew(p);p.stats.sh++;this.shotsT[t.idx]++;
  if(isPen)this.pen={live:true,dive:dvP,h:hPen};if(isPen&&psoOn){this.pso.kicked=true;this.pso.kt=this.time;this.pso.sr=b.sr;this.pso.sh=p;}
  if(dG2(p,g)<30)SFX.ooh();vib(25);this.ev('shot',{p,far:d>22});}
 // التدخل من ورا مستحيل لو الكورة مستخبية ورا جسم الحامل (الخط من المدافع للكورة بيعدي في جسمه) — نفس شروط التنفيذ في tackle()
 tkBlocked(p,c){const b=this.ball,dM=hyp(c.x-p.x,c.y-p.y)||.01;const behind=((p.x-c.x)*c.fx+(p.y-c.y)*c.fy)/dM<-.35;return behind&&segDist(c.x,c.y,p.x,p.y,b.x,b.y)<.33;}
 // (final) نقطة تقاطع الزحلقة: أول لحظة t (0.08–0.55 ث) الرِجل (مسافة الزحلقة + 0.8 م مدّ رِجل) توصل فيها لمكان الكورة المتوقع (سرعة الحامل/الكورة ثابتة). مفيش = null
 slideAim(p){const b=this.ball,c=b.owner,vx=c?c.vx:b.vx,vy=c?c.vy:b.vy,bx0=c?b.x:b.x,by0=c?b.y:b.y;
  for(let t=.08;t<=.55;t+=.02){const x=bx0+vx*t,y=by0+vy*t,sd=9*(1-Math.exp(-2.2*t))/2.2;if(hyp(x-p.x,y-p.y)<=sd+.8)return[x,y,t];}return null;}
 tackle(p,slide,clean){const b=this.ball,c=b.owner;/* (v408، عمر 5:56) البج: الضغط المتكرر على الزحلقة كان بيعيد الزحلقة وهو لسه بيلعب القومة (upT>0)، فاللاعب يفضل ممدد على الأرض. مفيش زحلقة جديدة قبل ما يقوم */if(slide&&((p.upT||0)>0||(p.stun||0)>0||(p.slideCd||0)>0))return;/* (v409، عمر 6:18) بين الزحلقة والزحلقة اللي بعدها: يقوم، يقف ثانية، وبعدين يزحلق */if(slide)p.slideCd=.6+.30+1.0;p.tcool=slide?1.3:clean?.85:.8;if(c&&b.inHands)return;
  if(slide){/* (final) الزحلقة بتتوجّه لنقطة التقاطع: المكان اللي الكورة هتبقى فيه لما رجل المزحلق توصله (الزحلقة 9 م/ث وبتهدى، أقصى مسافة ~3 م في 0.6 ث).
     قبل كده كانت بتروح لمكان الكورة بعد 0.3 ث ثابتة، فالمهاجم السريع كان بيبعد قبل ما توصل (7–9% بس من الزحلقات كانت بتكسب الكورة) */
   const I=this.slideAim(p);let tx,ty;if(I){tx=I[0]-p.x;ty=I[1]-p.y;}else{tx=b.x+b.vx*.3-p.x;ty=b.y+b.vy*.3-p.y;}const d=hyp(tx,ty)||1;const fx=d<7?tx/d:p.fx,fy=d<7?ty/d:p.fy;p.vx=fx*9;p.vy=fy*9;p.fx=fx;p.fy=fy;p.slide=.6;p.slideDone=false;return;}
  p.kType='tackle';
  if(!c||c.team===p.team){/* حركة التدخل بس لو الكورة قريبة (أقل من 2.5 م): كانت بتتلعب والكورة على بعد 10 م */if(hyp(b.x-p.x,b.y-p.y)<2.5)p.kickT=.28;if(!c&&hyp(b.x-p.x,b.y-p.y)<1.3&&b.z<.6)this.take(p);return;}
  // بداية التدخل: المدافع بيخطو ناحية المكان اللي الكورة هتكون فيه بعد TKL، والاتجاه بيتثبت (لو المهاجم غيّر اتجاهه، التدخل ممكن يفوت)
  // اللاعب البشري: خطوة أقصر (0.12 ث) والدراع بيوجّه الرجل أثناءها، عشان التحكم يفضل سريع ومتوقع. التلامس بيتحسب بنفس الطريقة
  {const hu=!!(this.human&&this.human.ctrl===p),T=hu?.16:TKL;/* (v417f) خطوة الضغط بتاعة لاعبك أطول (0.16 ث) عشان توصل للكورة */const [bx,by]=this.tkAim(p,T),dx=bx-p.x,dy=by-p.y,d=hyp(dx,dy)||1;const v0=(p.vx*dx+p.vy*dy)/d,sp=Math.min(clamp(v0+(hu?2.1:1.2),1.5,Math.min(hu?6.2:5,p.mse||6)),d/T);
   p.tkL={t:T,hu,clean:!!clean,c,dx:dx/d,dy:dy/d,sp};if(hu){p.fx=dx/d;p.fy=dy/d;}p.windT=p.windD=T;/* الـ AI: الجسم بيلف ناحية الخطوة تدريجياً في tkPre (مش فجأة) */p.kickT=0;return;}}
 // سرعة الكورة المستخدمة في التوقع: لو مع لاعب، متوسط سرعة الكورة وسرعة الحامل (لمسات المراوغة بتروح وترجع حوالين رجله)
 // مهاجم سريع (أكتر من 5.2 م/ث) جاي ناحية مرمانا: المدافع مايجريش عليه ولا يلف ضهره ويهرب. بيقف في طريقه:
 // خط الصد = بين اتجاه جري المهاجم والطريق المباشر للمرمى. المدافع يتحرك للجنب عشان يدخل الخط قبل ما المهاجم يوصل، وبيرجع لورا ببطء (لحد 3.2 م/ث وهو باصص للكورة) عشان يقلل سرعة الاقتراب،
 // وقبل الوصول بحوالي 2.5 م بيثبّت رجليه عشان يقدر يتدخل. لو مش هيلحق يدخل الخط من مكانه، بيختار نقطة أبعد على الخط يقدر يوصلها قبل المهاجم (بسرعته وعجلته الحقيقية).
 // لو مفيش نقطة ممكنة أو المهاجم عدّاه خلاص: يرجع للسلوك العادي. بيرجّع true لو اتحكم في حركة المدافع
 fastBlock(p,c,g,dt){const b=this.ball,cs=hyp(c.vx,c.vy);if(cs<5.2||b.inHands||p.stun>0||p.tkL||p.slide>0||p.recT>0)return false;
  const gx=g[0]-c.x,gy=g[1]-c.y,gd=hyp(gx,gy)||1,ux=c.vx/cs,uy=c.vy/cs,toG=(ux*gx+uy*gy)/gd;if(toG<.3)return false;
  let wx=ux*.6+gx/gd*.4,wy=uy*.6+gy/gd*.4;const wn=hyp(wx,wy)||1;wx/=wn;wy/=wn;
  const rx=p.x-c.x,ry=p.y-c.y,dC=hyp(rx,ry);if(dC>15)return false;const along=rx*wx+ry*wy,lat=rx*wy-ry*wx;if(along<.8)return false;
  const vAl=p.vx*wx+p.vy*wy,tA=along/Math.max(.6,cs-Math.max(0,vAl)),ms=p.mse||p.ms,need=Math.abs(lat);
  if(need/(ms*.85)+.12<tA){// يلحق يدخل الخط من مكانه: جنب + رجوع بطيء + تثبيت قريب
   const plant=dC<2.1+cs*.06,vr=plant?0:clamp(cs-4,0,3.2)*(.7+.3*p.stam/100),k=need/Math.max(.18,tA*.4);
   // الجنب: يقفل المسافة للخط + يقلّد حركة المهاجم الجانبية (لو بيميل يميل معاه)
   // الحركة الجانبية وهو باصص للكورة (shuffle) محدودة بـ 3.5 م/ث تقريباً، وبيقلّد ميل المهاجم بنص سرعته بس (رد فعل مش قراءة أفكار)
   const cLat=c.vx*wy-c.vy*wx,sl=need>.02?-Math.sign(lat):0,sh=Math.min(3.5*(.8+.2*p.stam/100),ms*.55),lv=clamp(sl*k+cLat*.45,-sh,sh);let dx=wy*lv+wx*vr,dy=-wx*lv+wy*vr;const dn=hyp(dx,dy);if(dn>ms){dx*=ms/dn;dy*=ms/dn;}
   p.des=[dx,dy];p.tgt=null;p.jockT=.1;p.fbM=plant?2:1;return true;}
  // نقطة أبعد على الخط
  for(let s=along+.5;s<along+12;s+=.5){const qx=c.x+wx*s,qy=c.y+wy*s,tD=hyp(qx-p.x,qy-p.y)/(ms*.9)+.15,tAt=s/cs;if(tD<=tAt-.2){this.go(p,[qx,qy],1);p.fbM=3;return true;}}
  return false;}
 // الوقت لحد ما حامل الكورة يلحق الكورة ويلمسها تاني (لما تكون بعيدة عن رجله بعد لمسة طويلة). 9 = مش قريب
 nextTouch(p){const b=this.ball,c=b.owner;if(!c||c===p||b.inHands)return 9;const ex=b.x-c.x,ey=b.y-c.y,e=hyp(ex,ey);if(e<.6)return 9;const rel=((c.vx-b.vx)*ex+(c.vy-b.vy)*ey)/e;return rel>.3?(e-.5)/rel:9;}
 // هل الرجل توصل الكورة لو التدخل بدأ دلوقتي (خطوة مدتها T)؟ نفس حساب المدى في tkTime
 tkReach(p,T){const b=this.ball,dx=b.x-p.x,dy=b.y-p.y,dB=hyp(dx,dy),[bvx,bvy]=this.tkBV();const cl=-(dx*(bvx-p.vx)+dy*(bvy-p.vy))/(dB||1),st=Math.min(cl*T+6*T*T,Math.min(5,p.mse||6)*T);return dB-st<=TKR-.15+(this.dh(p)?.34:0)/* (v364) مدى التدخل لصاحبك +0.34م بدل +0.22م */;}
 // تقدير فرصة الكسب لو بدأ التدخل دلوقتي (من غير عشوائية): نفس tkProb بمسافة التلامس المتوقعة
 tkEst(p,T,realFace){const b=this.ball,c=b.owner;if(!c||c.team===p.team)return 0;const dx=b.x-p.x,dy=b.y-p.y,dB=hyp(dx,dy),[bvx,bvy]=this.tkBV();const cl=-(dx*(bvx-p.vx)+dy*(bvy-p.vy))/(dB||1),st=Math.min(Math.max(0,cl)*T+6*T*T,Math.min(5,p.mse||6)*T),dC=Math.max(.3,dB-st),dM=hyp(c.x-p.x,c.y-p.y)||.01;
  const shield=segDist(c.x,c.y,p.x,p.y,b.x,b.y)<.33;return this.tkProb(p,c,dC,dM,realFace?(p.fx*dx+p.fy*dy)/(dB||1):1,shield,true).win;}
 // نقطة التصويب: مكان الكورة بعد T، بس لو الكورة جاية عليه مباشرة (هتعدّي أقل من نص متر منه قبل T) يصوّب على أقرب نقطة في طريقها (مش على نقطة وراه)
 tkAim(p,T){const b=this.ball,[bvx,bvy]=this.tkBV(),dx=b.x-p.x,dy=b.y-p.y,rvx=bvx-p.vx,rvy=bvy-p.vy,r2=rvx*rvx+rvy*rvy;let t=r2>.01?clamp(-(dx*rvx+dy*rvy)/r2,0,T):T;if(hyp(dx+rvx*t,dy+rvy*t)>.5)t=T;const ax=b.x+bvx*t,ay=b.y+bvy*t;
  // الكورة جاية في رجله بالظبط: يحط رجله في طريقها (ناحية الكورة دلوقتي) بدل اتجاه عشوائي
  if(hyp(ax-p.x,ay-p.y)<.4){const d=hyp(dx,dy)||1;return[p.x+dx/d*.4,p.y+dy/d*.4];}return[ax,ay];}
 tkBV(){const b=this.ball,o=b.owner;return o&&!b.inHands?[(o.vx+b.vx)/2,(o.vy+b.vy)/2]:[b.vx,b.vy];}
 // هل التوقيت مناسب للتدخل؟ الكورة في متناول الرجل (مع خطوة صغيرة)، والمدافع متوازن وبصّته ناحيتها،
 // ولو الكورة لسه جاية ناحيته يستنى لحد ما تبقى قريبة (≤1 م) أو توصل لأقرب نقطة هتعدّي منها — مايتدخلش من آخر المدى وهي لسه بتقرّب
 tkStep(p,dx,dy){const d=hyp(dx,dy)||1,v0=(p.vx*dx+p.vy*dy)/d,sp=clamp(v0+1.2,1.5,Math.min(5,p.mse||6));return clamp(Math.max(0,v0)*TKL+6*TKL*TKL,0,sp*TKL);}
 /* v215: حركات مهارية (ستيب أوفر / خدعة جسم) بحركة العصا. اللاعب بتاعك: ندّة سريعة للجنب (العصا تروح لجنب وترجع في أقل من 0.28 ث) وانت جري بالكورة. الـAI: نادراً ولاعيبة المراوغة العالية بس. الحركة بتزحزح حامل الكورة جنب نص متر تقريباً وبتخلي المدافعين القريبين (حسب مراوغتك ودفاعهم) يتأخروا نص ثانية عن التدخل، وفرصة التدخل عليه بتقل 30% أثناءها. */
 skillTick(p,dt,bo){
  if(p.skCd>0)p.skCd-=dt;
  if(p.skT>0){p.skT-=dt;/* (v258) المهارة الفردية: الكورة بتبقى متزوقة قدّامه (مش معاه في الرجل) فالحركة لازم تكمّل */const mine=bo===p||(p.skSolo&&!bo&&this.ball.target===p);if(!mine||this.phase!=='play'||this.restartKind||p.stun>0){p.skT=0;p.skSolo=false;}else{const q=1-p.skT/p.skD,sn=Math.sin(Math.PI*q),MV0=SKL_MV[p.skK],LW=(MV0&&MV0.lat)||(p.skK==='fe'?2.4:p.skK==='rl'?2.6:p.skK==='dg'?.9:1.7),w=sn*LW*dt*p.skS;p.x+=-p.fy*w;p.y+=p.fx*w;if(p.skK==='dg'){const bk=sn*2.1*dt;p.x-=p.fx*bk;p.y-=p.fy*bk;}if(p.skT<=0)p.skSolo=false;}return;}
  if(bo!==p||this.phase!=='play'||this.restartKind||p.stun>0||p.spinT>0||p.slide>0||p.windT>0||p.kickT>0){p.fkT=null;return;}
  const sp=hyp(p.vx,p.vy);if(sp<3||p.skCd>0)return;
  const h=this.human;let side=0;
  if(h&&h.ctrl===p){if(!p.des){p.fkT=null;return;}const dl=hyp(p.des[0],p.des[1]);if(dl<2.5){p.fkT=null;return;}const t=this.time,rx=p.fkT!=null?p.fkRx:p.vx/sp,ry=p.fkT!=null?p.fkRy:p.vy/sp,lat=(-ry*p.des[0]+rx*p.des[1])/dl;
   /* المرجع (اتجاه الجري) بيتثبّت عند بداية الندّة لأن اللاعب بيلف ناحية العصا في ثواني قليلة */
   if(p.fkT==null){if(Math.abs(lat)>.8){p.fkT=t;p.fkS=Math.sign(lat);p.fkRx=rx;p.fkRy=ry;}}
   else if(p.fkT>=0){if(Math.abs(lat)<.5){if(t-p.fkT<.28)side=p.fkS;p.fkT=null;}else if(t-p.fkT>=.28)p.fkT=-1;}
   else if(Math.abs(lat)<.5)p.fkT=null;}
  else if(p.st.drib>=78&&Math.random()<dt*.35){let near=null,nd=3.6;for(const q of this.other(p.team).pl){if(q.role==='GK')continue;const d=hyp(q.x-p.x,q.y-p.y);if(d<nd&&d>1.2&&((q.x-p.x)*p.fx+(q.y-p.y)*p.fy)/d>.4){nd=d;near=q;}}if(near)side=Math.random()<.5?1:-1;}
  if(!side)return;
  let front=false;for(const q of this.other(p.team).pl){if(q.role==='GK')continue;const d=hyp(q.x-p.x,q.y-p.y);if(d<3.8&&((q.x-p.x)*p.fx+(q.y-p.y)*p.fy)/d>.3){front=true;break;}}
  p.skK=front?'so':'fe';p.skS=side;p.skD=front?.55:.45;p.skT=p.skD;p.skCd=2;p.fkT=null;
  this.skN=this.skN||[0,0];this.skN[p.team.idx]++;
  for(const q of this.other(p.team).pl){if(q.role==='GK')continue;const d=hyp(q.x-p.x,q.y-p.y);if(d>3.8||((q.x-p.x)*p.fx+(q.y-p.y)*p.fy)/d<0)continue;if(Math.random()<clamp(.2+((p.st.drib||60)-(q.st.def||60))/150+(front?.1:0),.08,.5)){q.tcool=Math.max(q.tcool,.5);this.skF=(this.skF||0)+1;}}
 }
 tkTime(p){const b=this.ball;if(b.z>.6||p.stun>0||p.spinT>0||p.slide>0||p.recT>0)return false;
  // الحامل في نص حركة تمرير/تسديد والكورة هتخرج قبل ما الرجل توصل: تدخل مستحيل
  const huT=this.human&&this.human.ctrl===p,T=huT?.12:TKL;// huT: اللاعب البشري بيستخدم نفس حسابات 2.1 بالظبط (تعديلات 2.2 للـ AI بس)
  {const c=b.owner;if(c&&c.pend&&c.pend.go&&(c.windT||0)<T+.02)return false;}const dx=b.x-p.x,dy=b.y-p.y,dB=hyp(dx,dy),[bvx,bvy]=this.tkBV();
  {// المسافة المتوقعة لحظة التلامس: لو الكورة بتبعد عنه أسرع من خطوته يبقى التدخل هيفوت فمايبدأش
   const cl=-(dx*(bvx-p.vx)+dy*(bvy-p.vy))/(dB||1),st=Math.min(cl*T+6*T*T,Math.min(5,p.mse||6)*T);if(dB-st>TKR-.15)return false;}if((p.fx*dx+p.fy*dy)/(dB||1)<-.2)return false;
  // الكورة هتعدّي جنبه: في لحظة ما خلال الخطوة، المسافة للكورة (بالسرعة النسبية اللي فيها حركة المدافع الحالية) ناقص الزيادة اللي الخطوة بتضيفها فوق حركته (لحد 1.2 م/ث + عجلة) لازم تبقى جوه المدى
  {const rvx=bvx-p.vx,rvy=bvy-p.vy,v0=Math.max(0,(p.vx*dx+p.vy*dy)/(dB||1));
   if(huT){const vs=Math.min(Math.min(5,p.mse||6),v0+1.2);let ok=false;for(let i=1;i<=5&&!ok;i++){const t=T*i/5;if(hyp(dx+rvx*t,dy+rvy*t)-vs*t<=TKR-.15)ok=true;}if(!ok)return false;}
   else{const ex=Math.max(0,Math.min(Math.min(5,p.mse||6)-v0,1.2));
   // (2.3: اتشال شرط الـ 40% وشرط سرعة الكورة الخام: إعادة تشغيل الفرص اللي كانوا بيمنعوها وريت إنها كانت في المدى)
   let ok=false;for(let i=1;i<=5&&!ok;i++){const t=T*i/5;if(hyp(dx+rvx*t,dy+rvy*t)-(ex*t+3*t*t)<=TKR-.15)ok=true;}if(!ok)return false;}}
  // المدافع لسه بيرجع لورا (بيراقب): لازم يثبّت رجله الأول، مايقدرش يمد رجله لقدام وهو ماشي لورا
  if((p.vx*dx+p.vy*dy)/(dB||1)<-.3)return false;
  // اللمسة الجاية للمهاجم: لو الكورة بعيدة عن رجله وهو هيلحقها ويلمسها قبل ما رجل المدافع توصل، اللمسة هتغيّر مسارها، فيستنى لحد بعد اللمسة
  if(dB>.8&&this.nextTouch(p)<T+.03)return false;
  if(dB<=1)return true;
  const rvx=bvx-p.vx,rvy=bvy-p.vy,rv2=rvx*rvx+rvy*rvy;if(rv2<.01)return true;const tm=clamp(-(dx*rvx+dy*rvy)/rv2,0,.4),dmin=hyp(dx+rvx*tm,dy+rvy*tm);return dmin>dB-.15;}
 // أثناء التدخل: المدافع ملتزم بالخطوة (مايقدرش يغير اتجاهه)
 // أثناء التدخل: المدافع ملتزم بالخطوة، بس يقدر يعدّل اتجاه رجله شوية (≈3.5 راديان/ث) لو المهاجم غيّر اتجاهه
 tkPre(){const b=this.ball,dt=this._dt||1/60;for(const p of this.all){const L0=p.tkL;if(!L0)continue;if(p.stun>0||p.slide>0||p.off||this.phase!=='play'||this.restartKind||b.inHands){p.tkL=null;p.windT=0;continue;}
  {const [ax,ay]=this.tkAim(p,Math.max(0,L0.t));let tx=ax-p.x,ty=ay-p.y;let rate=3.5;if(L0.hu){const iw=inputWorld(this),jx=iw.x,jy=iw.y,m=hyp(jx,jy),tn=hyp(tx,ty)||1;
   // اللاعب: من غير دراع الرجل بتتبع الكورة زي الـ AI (3.5 راديان/ث)؛ بالدراع بتلف أسرع (9 راديان/ث) ناحية نص المسافة بين الكورة واتجاه الدراع، فالدراع بيفرق فعلاً (صح أو غلط)
   if(m>.25){rate=9;tx=tx/tn*.5+jx/m*.5;ty=ty/tn*.5+jy/m*.5;}}
   if(hyp(tx,ty)>.05){const a0=Math.atan2(L0.dy,L0.dx),da=angDiff(Math.atan2(ty,tx),a0),mx=rate*dt,a1=a0+clamp(da,-mx,mx);L0.dx=Math.cos(a1);L0.dy=Math.sin(a1);}}
  p.des=[L0.dx*L0.sp,L0.dy*L0.sp];
  // الجسم: اللاعب البشري زي 2.1 (بيبص فوراً ناحية الخطوة). الـ AI: الجسم بيلف ناحية اتجاه الخطوة بحد أقصى 12 راديان/ث (حوالي 90° في 0.13 ث)
  // بدل اللفّة اللحظية، والرجل نفسها رايحة للكورة من الأول. نتيجة التلامس بتاخد بصّة الجسم الحقيقية ساعتها
  if(L0.hu){p.fx=L0.dx;p.fy=L0.dy;}else{const a0=Math.atan2(p.fy,p.fx),da=angDiff(Math.atan2(L0.dy,L0.dx),a0),a1=a0+clamp(da,-12*dt,12*dt);p.fx=Math.cos(a1);p.fy=Math.sin(a1);}}}
 // الرجل بتقابل الكورة في أقرب نقطة: لو الكورة بقت قريبة وبدأت تبعد قبل نهاية الخطوة، التلامس بيحصل دلوقتي
 tkPost(dt){const b=this.ball;for(const p of this.all){const L0=p.tkL;if(!L0)continue;L0.t-=dt;p.windT=Math.max(0,L0.t);const d=hyp(b.x-p.x,b.y-p.y);const met=L0.pd!=null&&L0.pd<TKR&&d>L0.pd+.02;
  // التلامس (AI واللاعب البشري، من 2.3): بيحصل في أقرب نقطة وصلتها الكورة للرجل خلال الخطوة (لو كانت جوه المدى)، مش في آخر فريم بعد ما عدّت
  if(L0.bd==null||d<L0.bd){L0.bd=d;L0.brb=[b.x-p.x,b.y-p.y];}
  if(L0.t<=0||met){this.tkResolve(p,met?L0.rb:(L0.bd<TKR?L0.brb:null));p.tkL=null;p.windT=0;p.kickT=(b.owner===p||(!b.owner&&b.last===p))?.28:.16;}else{L0.pd=d;L0.rb=[b.x-p.x,b.y-p.y];}}}
 // لحظة التلامس: النتيجة بتتحسب بمكان الرجل والكورة الحقيقيين دلوقتي
 // سيطرة المهاجم على الكورة لحظة التلامس (0 = الكورة سايبة/لمسة طويلة، 1 = لازقة في رجله):
 // من بُعد الكورة عن رجله + هل هو على وشك يلمسها (نفس مرحلة الخطوة اللي بتستخدمها المراوغة في dribble)
 // مرحلة خطوة المراوغة بعد T ثانية (0 = لحظة اللمسة، 0.5 = الكورة أبعد حاجة عن الرجل، 1 = اللمسة الجاية)، من نفس حسابات dribble()
 touchPhaseAt(c,T){const sp=hyp(c.vx,c.vy);if(sp<1.2)return 0;const ua=((c.anim||0)+sp*T*6.283/strideLen(sp))/(2*Math.PI),u=((ua%1)+1)%1,two=sp<3.2&&!c.dHi,uT=c.dHi?.42:.05;let ph=((u-uT)%1+1)%1;if(two&&ph>=.5)ph-=.5;return ph/(two?.5:1);}
 dribCtrl(c){const b=this.ball,e=hyp(b.x-c.x,b.y-c.y),sp=hyp(c.vx,c.vy);let k=clamp((.95-e)/.5,0,1);if(sp>1.2){const ua=(c.anim||0)/(2*Math.PI),u=((ua%1)+1)%1,two=sp<3.2&&!c.dHi,uT=c.dHi?.42:.05;let ph=((u-uT)%1+1)%1;if(two&&ph>=.5)ph-=.5;const phi=ph/(two?.5:1);if(phi<.18||phi>.88)k=Math.min(1,k+.25);}return k;}
 // احتمال كسب الكورة لحظة التلامس: مدى الرجل، سيطرة المهاجم، زاوية التدخل، بصّة المدافع، اتجاه حركة المهاجم، المهارات، اللياقة
 tkProb(p,c,dB,dM,face,shield,clean){const reach=clamp((TKR-dB)/.5,0,1),ctrl=this.dribCtrl(c),cosA=((p.x-c.x)*c.fx+(p.y-c.y)*c.fy)/dM;
  let ang=cosA>.5?1:cosA<-.35?.45:.9;if(shield)ang*=.5;const fc=dB<.45?Math.max(.85,clamp((face+.3)/1.1,0,1)):clamp((face+.3)/1.1,0,1);// الكورة تحت رجليه (أقل من 45 سم): بصّة الجسم مش فارقة، الرجل بتقفلها
  const away=(c.vx*(c.x-p.x)+c.vy*(c.y-p.y))/dM,mot=clamp(1-Math.max(0,away-2)/9,.55,1);
  const attr=1+clamp((p.st.tackle-c.st.drib)/150,-.25,.25)+aiLvl(p.team)*.06,phys=1+clamp((p.st.str-c.st.bal)/300,-.1,.1),stam=.75+.25*p.stam/100;
  const win=clamp((.33+.6*(1-ctrl))*(.7+.3*reach)*ang*fc*mot/* (v227) أساس أعلى شوية: التدخل الواقف من قدام بنفس المستوى كان بيكسب 27% بس في المتوسط */*attr*phys*stam*(clean?.95:1)*(c.skT>0?.7:1)*(p.team.difficulty||DIFFICULTY.normal).tw*(this.human&&p===this.human.ctrl?1.75:1)/* v417f: تدخل لاعبك اقوى */,0,.92);
  return{win,keep:(cosA>-.35&&reach>.5?.2+.45*(1-ctrl):.05)+(this.human&&p===this.human.ctrl?.18:0)/* v346: لاعبك لما يكسب الكورة تفضل في رجله أكتر */,poke:.35*reach*(1-ctrl*.5),ctrl};}
 tkResolve(p,rb){const b=this.ball,clean=p.tkL.clean,c=b.owner;
  // rb: مكان الكورة بالنسبة للمدافع في أقرب نقطة (الفريم اللي قبل ما تبدأ تبعد). الكورة السريعة بتتحرك 15-20 سم في الفريم، فالتلامس بيتحسب هناك مش بعد ما عدّت رجله
  const rx=rb?rb[0]:b.x-p.x,ry=rb?rb[1]:b.y-p.y;
  // الحامل لعب الكورة قبل ما الرجل توصل: مفيش استحواذ أوتوماتيك، الكورة بتمشي بقواعد الاعتراض العادية في contacts()
  if(!c){this.tkFail(p,clean,.6);return;}
  if(c.team===p.team||b.inHands)return;
  const dB=hyp(rx,ry),dM=hyp(c.x-p.x,c.y-p.y)||.01;
  // سرعة اصطدام المدافع بجسم المهاجم (نسبية): هي اللي بتحدد إذا كان فيه خبطة تستاهل فاول
  const crash=(p.vx*(c.x-p.x)+p.vy*(c.y-p.y))/dM;/* (v131) سرعة اندفاع المدافع نفسه ناحية المهاجم، مش السرعة النسبية: مهاجم بيجري في مدافع واقف كان بيتحسب "خبطة" وفاول على المدافع */
  const behind=((p.x-c.x)*c.fx+(p.y-c.y)*c.fy)/dM<-.35,exposedD=hyp(b.x-c.x,b.y-c.y);
  if(dB<TKR+(this.human&&p===this.human.ctrl?.16:0)){const ux=rx/(dB||1),uy=ry/(dB||1);const face=p.fx*ux+p.fy*uy;const shield=segDist(c.x,c.y,p.x,p.y,p.x+rx,p.y+ry)<.33;
   if(clean&&behind&&shield){this.tkFail(p,clean,1);return;}
   const P=this.tkProb(p,c,dB,dM,face,shield,clean);
   const solid=!behind&&!shield&&face>.75&&dB<.55&&exposedD>.8&&p.st.tackle>=c.st.drib-8&&p.stam>25&&crash<5;
   if(solid){const rel=hyp(p.vx-c.vx,p.vy-c.vy);this.winBall(p,c,rel<3&&dB<.4);return;}
   if(Math.random()<P.win){this.winBall(p,c,Math.random()<P.keep);return;}
   // رجله لمست الكورة بس مش كفاية ياخدها: الكورة بتفلت من الحامل (لمسة إصبع)
   if(Math.random()<P.poke){b.owner=null;b.last=p;b.passFrom=null;const a=Math.atan2(c.vy||b.vy,c.vx||b.vx)+R(-1.2,1.2),s2=R(1.5,3);b.vx=Math.cos(a)*s2;b.vy=Math.sin(a)*s2;b.vz=0;c.cool=.25;p.cool=.2;p.stun=.15;return;}
   if(!clean&&dM<.8&&(behind||crash>4.5||crash>1.5&&Math.random()<clamp(.12+(c.st.drib-p.st.def)/300,.04,.3)*(this.human&&p===this.human.ctrl?.5:1)/* v346: فاولات أقل على تدخلات لاعبك */)){this.foul(p,c,false,behind);return;}
   /* (v133) التدخل "الحريص" (clean) برضه ممكن يلمس رجل المهاجم لو فشل والمهاجم جوه مدى الرجل: نفس احتمال العرقلة × 0.4 */
   if(clean&&dM<TKR+.15&&Math.random()<(this.human&&p===this.human.ctrl?.22:.4)){const cosA=((p.x-c.x)*c.fx+(p.y-c.y)*c.fy)/dM;if(Math.random()<(cosA<-.35?.55:cosA<.5?.3:.12)*clamp(1.25-(p.st.tackle||60)/120,.5,1)*(this.human&&p===this.human.ctrl?.55:1)){this.foul(p,c,false,cosA<-.35);return;}}
   this.tkFail(p,clean,1);return;}
  // الكورة بعدت عن الرجل لحظة التلامس (المهاجم سبق أو غيّر اتجاهه): التدخل فاته. الفاول بس لو المدافع خبط المهاجم فعلاً
  if(!clean&&dM<.8&&(behind||crash>4.5)){this.foul(p,c,false,behind);return;}/* (v356، عمر 18:05) الفاول بيحتاج مسافة أقل من 0.8م، والفاول العشوائي بيحتاج سرعة اندفاع فعلية (أكبر من 1.5م/ث) */
  /* (v133) عرقلة: الكورة بعدت عن مدى الرجل بس رجل المهاجم نفسها لسه في المدى (≤ مدى التدخل + 0.15 م) — الرجل الممدودة بتلمس رجل المهاجم. احتمالها حسب الزاوية
     (من ورا 0.55، من الجنب 0.3، من قدّام 0.12) وأقل لِلمدافع الأشطر (الافتكاك). قبل كده الفاول في التدخل الواقف كان محتاج مركز جسم المدافع في 1 م من المهاجم،
     فـ 444 من 682 تدخل فاشل كانوا بيعدّوا من غير أي تلامس (17 فاول بس، 2.5%). التدخل الحريص (clean، 75% من تدخلات الـ AI) ×0.4 */
  if(dM<TKR+.15&&(!clean||Math.random()<(this.human&&p===this.human.ctrl?.22:.4))){const cosA=((p.x-c.x)*c.fx+(p.y-c.y)*c.fy)/dM,pt=(cosA<-.35?.55:cosA<.5?.3:.12)*clamp(1.25-(p.st.tackle||60)/120,.5,1)*(this.human&&p===this.human.ctrl?.55:1);if(Math.random()<pt){this.foul(p,c,false,cosA<-.35);return;}}
  this.tkFail(p,clean,1);}
 // التدخل فشل: المدافع بيتهز لحظة (مش بيقع ومش بيتجمد)، وبعدين يقدر يلف ويجري بس بعجلة أقل لحد ما يرجع توازنه
 tkFail(p,clean,k){p.stun=(clean?.15:.22)*k;p.recT=(clean?.4:.5)*k;}
 winBall(p,c,keep){const b=this.ball;c.stats.lost++;p.stats.tk++;c.stun=.5;c.cool=.55;SFX.kick(.3);
  if(keep)this.take(p);else{b.owner=null;b.last=p;b.passFrom=null;
    /* (v133) الكورة اللي اتخطفت بالرجل بتتزق في اتجاه الرجل (من المدافع للكورة) وبسرعة على قد سرعة التدخل، وبتاخد جزء من سرعة الحامل.
       قبل كده كانت بتروح في اتجاه وش المدافع ±45° بسرعة 2.5–5 م/ث عشوائية: مدافع بيتدخل من جوه ناحية الخط عمره ما كان بيطلّعها رمية تماس (0 من 81 كورة سايبة رايحة للخط في 20 ماتش كانت من تدخل) */
    let ux=b.x-p.x,uy=b.y-p.y;const un=hyp(ux,uy);if(un<.15){ux=p.fx;uy=p.fy;}else{ux/=un;uy/=un;}const ap=Math.max(0,p.vx*ux+p.vy*uy),a=Math.atan2(uy,ux)+R(-.5,.5),sp=clamp(2.5+ap*.6+R(0,1.5),2.5,7);
    b.vx=Math.cos(a)*sp+c.vx*.35;b.vy=Math.sin(a)*sp+c.vy*.35;b.vz=0;p.cool=.1;}
  if(this.human&&p.team.idx===this.human.team)this.ev('tackle',{p},8);}
 slideCheck(p){if(p.slideDone||this.restartKind)return;/* (v286) مفيش زحلقة تاخد الكورة أثناء تجهيز ضربة ثابتة */const b=this.ball,c=b.owner;const dB=hyp(b.x-p.x,b.y-p.y);
  if(dB<1.05&&b.z<.5&&(!c||c.team!==p.team)){p.slideDone=true;if(c){c.stats.lost++;c.stun=.55;c.cool=.6;p.stats.tk++;}b.owner=null;b.last=p;b.passFrom=null;b.vx=p.vx*1.15+R(-1.5,1.5);b.vy=p.vy*1.15+R(-1.5,1.5);b.vz=.3;p.cool=.4;SFX.kick(.5);if(this.human&&p.team.idx===this.human.team)this.ev('tackle',{p},8);return;}
  if(c&&c.team!==p.team&&hyp(c.x-p.x,c.y-p.y)<.95){p.slideDone=true;const dM=hyp(c.x-p.x,c.y-p.y)||.01;const behind=((p.x-c.x)*c.fx+(p.y-c.y)*c.fy)/dM<-.3;this.foul(p,c,true,behind);}}
 foul(p,c,slide,behind,force){p.stats.fl++;let card=null;const shF=this._shF;this._shF=0;
  const g0=this.ownG(p.team),cG=hyp(c.x-g0[0],c.y-g0[1]);const lastMan=cG<30&&Math.abs(c.y-CY)<20&&p.role!=='GK'&&!p.team.pl.some(q=>q!==p&&q.role!=='GK'&&hyp(q.x-g0[0],q.y-g0[1])<cG+1);const inBox0=this.foulInBox(p,c);
  const fast=hyp(p.vx,p.vy)>7.5;
  /* (final) DOGSO (منع فرصة هدف محققة) بمعايير القانون 12 كلها مش "آخر مدافع" بس: (1) المسافة للمرمى ≤30 م وفي النص، (2) اتجاه اللعب ناحية المرمى (المهاجم رايح للمرمى
     أو واقف قدّامه ≤20 م)، (3) الكورة في حيازته أو هيسيطر عليها (≤1.5 م منه)، (4) عدد المدافعين: مفيش مدافع غير اللي عمل الفاول بين المهاجم والمرمى، والحارس مش
     قريب كفاية يلحقه (≥4 م). جوه المنطقة لو المدافع كان بيلعب الكورة (مش من ورا ولا دفعة) = أصفر بس (قاعدة "العقوبة المزدوجة")، غير كده أحمر.
     قبل كده: آخر مدافع + زحلقة/من ورا = أحمر حتى لو المهاجم مدّي ضهره للمرمى أو الكورة بعيدة عنه، وآخر مدافع بتدخل واقف = أصفر دايماً حتى لو كانت فرصة محققة */
  const cv0=hyp(c.vx,c.vy),toG0=cv0>1.5?((g0[0]-c.x)*c.vx+(g0[1]-c.y)*c.vy)/(cv0*(cG||1))>.4:cG<20,ctl=this.ball.owner===c||hyp(this.ball.x-c.x,this.ball.y-c.y)<1.5,gkP=this.gkOf(p.team),gkFar=!gkP||gkP.off||hyp(gkP.x-c.x,gkP.y-c.y)>=4;
  const dogso=lastMan&&toG0&&ctl&&gkFar;
  const relSp=hyp(p.vx-c.vx,p.vy-c.vy),excessive=slide&&relSp>10.5&&behind;
  if(excessive)card='red';else if(dogso)card=inBox0&&!behind&&!(force>0)?'yellow':'red';
  else if(slide&&(behind||(fast&&relSp>8.5)))card='yellow';/* v214: الزحلقة من الجنب بسرعة عادية = فاول بس، مش كارت أصفر تلقائي */
  else if(p.stats.fl>=3&&!p.yc)card='yellow';
  // (3H) كارت أصفر كمان لـ: (1) تدخل متهوّر — دفعة جسم بسرعة اقتراب >5.5 م/ث أو تدخل واقف والمدافع جاي بأكتر من 6.5 م/ث،
  // (2) إيقاف هجمة واعدة — المهاجم في نص ملعبنا، رايح ناحية المرمى (≤35 م)، وقدامه مدافع واحد بالكتير غير اللي عمل الفاول.
  // قبل كده الكارت كان بييجي بس من الزحلقة من ورا/آخر رجل/3 فاولات: 2 كارت في 100 ماتش
  else{const fz=force||0,reck=fz>7.5||(fz>5.5&&Math.random()<.45)||(!slide&&p.tkL&&hyp(p.vx,p.vy)>6.5);/* (v227) دفعة الجسم: كارت أكيد فوق 7.5 م/ث، و45% بين 5.5 و7.5 (كان كارت أكيد فوق 5.5: 26 من 28 كارت أصفر كانوا من القاعدة دي، 35% من الفاولات بكارت) */const cv=hyp(c.vx,c.vy),toG=cv>2&&((g0[0]-c.x)*c.vx+(g0[1]-c.y)*c.vy)/(cv*(cG||1))>.5;
   const spa=!inBox0&&cG<35&&toG&&p.team.pl.filter(q=>q!==p&&q.role!=='GK'&&hyp(q.x-g0[0],q.y-g0[1])<cG-.5).length<=1;if(reck||spa)card='yellow';}
  const s2y=card==='yellow'&&p.yc>=1;if(s2y)card='red';
  let inj=false;if(c.star&&!c.inj&&slide&&(behind||fast)&&Math.random()<.25+(1-c.stam/100)*.3){c.inj=true;this.starInj=true;inj=true;}
  const g=this.ownG(p.team),inBox=this.foulInBox(p,c);
  if(this.referee&&!card)this.referee.ptUntil=this.time+2.2;/* (v180) الحكم بيشاور لقدام على الفاول */this.events.push({type:'foul',team:p.team.idx,min:this.minute(),card,sev:card==='red'?(s2y?.35:excessive?.9:.6):card?.3:0,name:p.name});/* (v357) sev: شدة الطرد لقواعد الإيقاف والتظلم في ركن الفيفا */
  if(card==='yellow'){p.yc++;p.stats.yc++;}
  if(card==='red'){p.stats.rc++;this.sendOff(p);}
  const ag=this.attG(c.team),adv=!inBox&&card!=='red'&&!inj&&this.ball.owner===c&&hyp(ag[0]-c.x,ag[1]-c.y)<65&&!this.other(c.team).pl.some(q=>{if(q===p||q.role==='GK'||q.off)return false;const dq=hyp(q.x-c.x,q.y-c.y);if(dq<3)return true;/* (v288) مدافع قدّام المهاجم ناحية المرمى في 8 م */return dq<8&&((q.x-c.x)*(ag[0]-c.x)+(q.y-c.y)*(ag[1]-c.y))>0;});
  if(adv){for(const q of this.all)q.ftQ=0;/* (v284) رصاصة اللمسة الأولى المحجوزة تتلغي عند الفاول */this.advantage={team:c.team.idx,x:c.x,y:c.y,at:this.time,shot:this.shotsT[c.team.idx]};if(card==='yellow')(this.pendingCards=this.pendingCards||[]).push({p,card});p.stun=.6;this.banner={t:'أفضلية',s:card?(card==='yellow'?'وكارت أصفر بعدين':''):'',life:1.6,small:true,card};this.ev('advantage',{p,c});return;}
  if(c.role!=='GK'&&(shF||slide||behind||fast||Math.random()<.4)){/* (anim) نوع الوقعة حسب الفاول: من ورا بيقع على وشه، الزحلقة بتكعبله لقدام، من قدام/جنب بيقع على ضهره. الوقعات الجديدة أطول شوية (1.9 بدل 1.35) عشان الحركة تكمل */c.fallV=shF?'shHit':behind?(Math.random()<.5?'fallF':'fallK2'):slide?'fallF':'fallB';c.stun=Math.max(c.stun,1.9);c.fallK='knock';}if(card!=='red'){p.protT=R(2.2,3.2);/* اعتراض اللاعب اللي عمل الفاول: نوع مختلف كل مرة، ولو خد كارت بيهز راسه */p.protC=card?pick(['annoyed','headNo','argA']):pick(['protest','argA','argB','angryPt','angryG','headNo']);}
  if(inBox)this.restart('pen',c.team.idx);else this.restart('fk',c.team.idx,clamp(c.x,1,L-1),clamp(c.y,1,W-1));
  this.ev(inBox?'pen':'foul',{p,c});
  if(card){if(this.referee){this.referee.cardUntil=this.time+2.4;this.referee.cardK=card;}this.banner={t:card==='yellow'?'كارت أصفر':'كارت أحمر',s:p.name,life:2.4,card};this.pt=Math.max(this.pt,2);this.ev(card,{p});}
  if(inj){c.injT=12;/* (anim) المصاب بيعرج شوية بعد ما يقوم */this.ev('injury',{p:c});}}
 sendOff(p){const t=p.team;t.pl=t.pl.filter(q=>q!==p);t.off.push(p);p.off=true;this.all=[...this.t[0].pl,...this.t[1].pl];const b=this.ball;if(b.owner===p)b.owner=null;if(b.target===p)b.target=null;
  const h=this.human;if(h&&h.ctrl===p){if(h.lock){this.human=null;this.ff=true;}else this.switchCtl();}
  if(p.star)this.ev('star_red',{p});if(t.pl.length<7)this.abandoned=t.idx;}
 /* التسلل ملغي بالكامل (27 نوفمبر — القاعدة كانت بتحسب غلط): مفيش تسلل بيتحسب أبداً، ومفيش خط تسلل بيقيّد الجري ولا التمرير ولا ضربات حرة بتتمنح عنه */
 sub(t,out,inp){if((this.ball.owner===out||(this.walk==null?void 0:this.walk.own)===out)&&this.restartKind)return false;const k=t.pl.indexOf(out);if(k<0||!inp||t.subs>=5||inp.off||inp.subbed||t.pl.includes(inp))return false;if(this.phase==='play'&&!this.restartKind&&!this.applyingSubs){this.queueSub(t,out,inp);return true;}if(!this.subWindowFree&&(t.subWindows||0)>=3&&t.lastSubStop!==this.stoppageId)return false;if(t.lastSubStop!==this.stoppageId){if(!this.subWindowFree)t.subWindows=(t.subWindows||0)+1;t.lastSubStop=this.stoppageId;}const side=t.idx?1:-1;const dest=[out.x,out.y];
  // البديل بيقف على خط التماس عند منتصف الملعب لحد ما زميله يخرج، وبعدين يجري على مكانه
  Object.assign(inp,{i:out.i,role:out.role,bx:out.bx,by:out.by,x:CX+side*1.2,y:-.55,vx:0,vy:0,fx:0,fy:1,team:t,stam:100,off:false,enterT:1.8,subbedIn:true});t.pl[k]=inp;t.bench=t.bench.filter(x=>x!==inp);t.off.push(out);out.subbed=true;t.subs++;this.all=[...this.t[0].pl,...this.t[1].pl];const b=this.ball;if(b.owner===out)b.owner=null;if(b.target===out)b.target=null;
  // اللاعب الخارج بيمشي لبرّه الملعب ناحية الدكة
  out.slide=0;out.stun=0;out.kickT=0;out.windT=0;out.diveT=0;(this.leave=this.leave||[]).push({p:out,x:CX+side*3.2,y:-3.2});
  const h=this.human;if(h&&h.ctrl===out)this.autoSwitch(true);this.events.push({type:'sub',team:t.idx,min:this.minute(),name:inp.name,out:out.name});
  this.subPause=Math.max(this.subPause||0,1.6);(this.subMoves=this.subMoves||[]).push({p:inp,x:clamp(dest[0],1,L-1),y:clamp(dest[1],1,W-1)});if(h){h.charge=h.crossCharge=-1;}Input.clear();
  this.subBoard={team:t.idx,o:out.num,i:inp.num,on:out.name,inn:inp.name,life:2.8,id:(this.subBoard?this.subBoard.id:0)+1};this.ev('sub',{t,out,inp});return true;}
 queueSub(t,out,inp,after,before){this.subQ=this.subQ||[];if(this.subQ.some(q=>q.out===out||q.inp===inp))return false;this.subQ.push({t,out,inp,after,before,at:this.time});return true;}
 flushSubs(){const Q=this.subQ;if(!Q||!Q.length)return false;this.subQ=[];let n=0;for(const q of Q){if(q.before&&!q.before())continue;if(q.out.off||q.out.subbed||!q.t.pl.includes(q.out)||!q.t.bench.includes(q.inp))continue;if(this.ball.owner===q.out||(this.walk==null?void 0:this.walk.own)===q.out){this.subQ.push(q);continue;}this.applyingSubs=true;try{if(this.sub(q.t,q.out,q.inp)){n++;if(q.after)q.after();}}finally{this.applyingSubs=false;}}return n>0;}
 refTick(dt){const r=this.referee,b=this.ball;if(!r||this.phase==='replay')return;const bx=b.x,by=b.y;let tx=clamp(bx-Math.sign(bx-CX)*5,6,L-6),ty=clamp(by<CY?by+11:by-11,5,W-5);if(this.restartKind==='pen'||(this.pen&&!this.pen.live)){tx=clamp(bx-Math.sign(bx-CX)*14,6,L-6);ty=clamp(CY+(by<CY?14:-14),5,W-5);}const dx=tx-r.x,dy=ty-r.y,d=hyp(dx,dy);let tv=d>2?Math.min(d>22?8.2:5.2,(d-1.2)*1.1):0;/* بعيد (ضربة ركنية/جزاء بعد ما اللعب اتنقل) بيجري أسرع عشان يلحق */const sp0=hyp(r.vx,r.vy),k=Math.min(1,dt*2.5);let nvx=r.vx+((d>0?dx/d*tv:0)-r.vx)*k,nvy=r.vy+((d>0?dy/d*tv:0)-r.vy)*k;r.vx=nvx;r.vy=nvy;r.x=clamp(r.x+nvx*dt,1,L-1);r.y=clamp(r.y+nvy*dt,1,W-1);/* الحكم مايقربش من الكورة أبداً (للعرض بس): لو الكورة الواطية عدّت جنبه أقل من 3.2 م بيتزاح بره */if(b.z<2.6){const qx=b.x+b.vx*dt*3,qy=b.y+b.vy*dt*3,ex=r.x-qx,ey=r.y-qy,ed=hyp(ex,ey);if(ed<3.6){const ux=ed>.01?ex/ed:1,uy=ed>.01?ey/ed:0;r.x=clamp(qx+ux*3.6,1,L-1);r.y=clamp(qy+uy*3.6,1,W-1);}}const sp=hyp(nvx,nvy),fx=bx-r.x,fy=by-r.y,fd=hyp(fx,fy)||1,kf=Math.min(1,dt*4);let nx=r.fx+(fx/fd-r.fx)*kf,ny=r.fy+(fy/fd-r.fy)*kf;const nn=hyp(nx,ny)||1;r.fx=nx/nn;r.fy=ny/nn;r.anim+=sp*dt*6.283/strideLen(sp);r.animV=(r.animV||0)+sp*dt*6.283/strideLenV(sp);r.ampS=(r.ampS||0)+(Math.min(1,sp/7)-(r.ampS||0))*Math.min(1,dt*7);}
 leaveTick(dt){const L0=this.leave;if(!L0||!L0.length)return;for(let j=L0.length-1;j>=0;j--){const l=L0[j],p=l.p,dx=l.x-p.x,dy=l.y-p.y,d=hyp(dx,dy);if(d<.25){L0.splice(j,1);continue;}
   const sp=Math.max(1.9,Math.min(4.2,d/8));p.vx=dx/d*sp;p.vy=dy/d*sp;p.x+=p.vx*dt;p.y+=p.vy*dt;const k=Math.min(1,dt*5);p.fx+=(dx/d-p.fx)*k;p.fy+=(dy/d-p.fy)*k;const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n;p.anim+=sp*dt*6.283/strideLen(sp);p.animV=(p.animV||0)+sp*dt*6.283/strideLenV(sp);p.ampS=(p.ampS||0)+(Math.min(1,sp/7)-(p.ampS||0))*Math.min(1,dt*7);}}
 liveR(p){const s=p.stats||{};return 6+(s.g||0)*1.1+(s.a||0)*.7+(s.pc||0)*.05-(s.pf||0)*.1+(s.tk||0)*.25+(s.sot||0)*.2-(s.lost||0)*.06-(s.yc||0)*.3;}
 aiSub(t){if(this.benchWaiting&&t.idx===0)return;if(t.subs>=5||!t.bench.length)return;const h=this.human;if(h&&h.team===t.idx&&!h.lock&&this.manualSubs)return;const mn=this.minute(),lim=mn>=78?82:mn>=68?74:66;if(t.subs>=(mn>=80?5:mn>=70?4:2))return;const cand=t.pl.filter(p=>p.role!=='GK'&&!p.star&&!p.noSub&&!p.subbedIn&&(p.stam<lim||p.yc>0&&p.stam<80||mn>=60&&this.liveR(p)<5.7)).sort((a,b)=>(a.stam+this.liveR(a)*9)-(b.stam+this.liveR(b)*9))[0];if(!cand)return;const grp=cand.role;const inp=t.bench.find(x=>x.role===grp)||t.bench[0];if((this.subQ||[]).some(q=>q.out===cand||q.inp===inp))return;this.queueSub(t,cand,inp);}
 take(p){if(!this.lawTouch(p,true))return;this.contactMark(p);const b=this.ball;const prev=b.last?b.last.team:null;
  if(b.passFrom){if(b.passFrom.team===p.team&&b.passFrom!==p)b.passFrom.stats.pc++;else if(b.passFrom.team!==p.team)b.passFrom.stats.pf++;b.passFrom=null;}
  {const r=this.shotLive();if(r)this.shotEnd(p.team.idx===r.team?'retained':r.gkTouched?'saved':r.wood?'off_target':'blocked',p);}
  b.gkTouch=null;const wasT=b.target===p;b.inHands=false;b.cx=b.cy=0;b.sw=0;b.tw=0;if(this.restartKind!=='ko'&&!this.restartKind)for(const q of this.all){if(q.spT){q.spT=null;q.wallP=0;}}b.owner=p;b.last=p;b.target=null;b.cross=false;b.shot=null;p.ctrlT=0;p.touchT=.2;p.rcvT=b.z<=.25?.24:.3;p.bdx=null;p.takeAt=this.time;this.firstTouch(p,wasT);if(this.human)this.human.recv=null;
  if(p.star&&p.team.idx===0)this.ev('star_ball',{p},7);if(p.star&&p.team.idx===0&&p.stam<25)this.ev('tired',{p},70);
  const h=this.human;if(h&&!h.lock&&!h.auto){if(p.team.idx===h.team){h.ctrl=p;if(p.role==='GK')p.gkHoldT=0;}else if(prev&&prev===this.t[h.team]&&p.team.idx!==h.team){h.swAt=0;this.autoSwitch(false);}}}
 /* v256/v257: اختيار كليب الاستلام حسب حالة الكورة والضغط وسرعة اللاعب — بيتنادى كمان من الرسم قبل وصول الكورة */
 rcvPick(p){const b=this.ball;if(b.z>.25)return b.z>1.5?'rcvHigh':null;let oppN=false;for(const z of this.other(p.team).pl){if(hyp(z.x-p.x,z.y-p.y)<2.2){oppN=true;break;}}const psp=hyp(p.vx||0,p.vy||0);return oppN?(Math.random()<.45?'rcvSole':'skFirstTouch'):(psp>1.8&&psp<4.4?'rcvRun':'rcvInside');}
 firstTouch(p,wasT){const b=this.ball;if(b.inHands||this.restartKind)return;p.rcvA=(wasT?.45:.34);p.rcvK=this.rcvPick(p);const v=hyp(b.vx,b.vy);const q=.45+p.st.drib/180+(wasT?.08:0);const h=this.human;let dx=p.fx,dy=p.fy;
  if(h&&h.ctrl===p&&hyp(Input.jx,Input.jy)>.25){const cb=this.inputBasis||{rx:1,ry:0,ux:0,uy:1};dx=Input.jx*cb.rx-Input.jy*cb.ux;dy=Input.jx*cb.ry-Input.jy*cb.uy;}else if(!h||h.ctrl!==p){const g=this.attG(p.team);const gx=g[0]-p.x,gy=g[1]-p.y,gd=hyp(gx,gy)||1;dx=p.fx*.6+gx/gd*.4;dy=p.fy*.6+gy/gd*.4;}
  /* (v133) لاعب B في تركيبة الراجل التالت (الـ AI): اللمسة الأولى بتتحضّر ناحية جرية C (تمهيد للتمريرة) بدل ناحية المرمى، ومن غير عقوبة الضغط ولا لمسة تقيلة —
     اللمسة الأولى الأصعب في v132 كانت بتأخر تمريرة B فالتركيبة كانت بتفوت (سيناريو D: 34 → 20 تمريرة B→C في 120 محاولة) */
  const tmB=(!h||h.ctrl!==p)&&p.team.third&&p.team.third.b===p&&!p.team.third.passed?p.team.third:null;if(tmB){const c3=tmB.p;dx=(c3.x+c3.vx*.4)-p.x;dy=(c3.y+c3.vy*.4)-p.y;}
  /* V44: قراءة مساحة الاستلام — لاعب الذكاء الاصطناعي يوجّه اللمسة الأولى بزاوية صغيرة نحو الجانب الأوسع، من غير كسر اتجاه تركيبة الرجل الثالث أو مدخلات اللاعب البشري. */
  const touchSkill=clamp(((Number.isFinite(p.st.drib)?p.st.drib:60)*.55+(Number.isFinite(p.st.agi)?p.st.agi:60)*.25+(Number.isFinite(p.st.bal)?p.st.bal:60)*.2-45)/50,0,1);
  let nearestPress=null,nearestPressD=99;for(const z of this.other(p.team).pl){if(z.off||!Number.isFinite(z.x)||!Number.isFinite(z.y))continue;const zd=hyp(z.x-p.x,z.y-p.y);if(zd<nearestPressD){nearestPressD=zd;nearestPress=z;}}
  if(!tmB&&(!h||h.ctrl!==p)&&nearestPressD<4.2){const dn=hyp(dx,dy)||1,nx=dx/dn,ny=dy/dn,lx=-ny,ly=nx;const probe=(side)=>{const px=p.x+nx*1.05+lx*.78*side,py=p.y+ny*1.05+ly*.78*side;let clear=8;for(const z of this.other(p.team).pl){if(z.off||z.role==='GK')continue;const dd=hyp((z.x||0)+(z.vx||0)*.16-px,(z.y||0)+(z.vy||0)*.16-py);if(dd<clear)clear=dd;}return clear;};const leftClear=probe(1),rightClear=probe(-1);const side=leftClear===rightClear?((p.i||0)%2?1:-1):(leftClear>rightClear?1:-1);const pressureK=clamp((4.2-nearestPressD)/2.8,0,1),turnA=pressureK*(.10+touchSkill*.18)*side,ca=Math.cos(turnA),sa=Math.sin(turnA);dx=nx*ca-ny*sa;dy=nx*sa+ny*ca;}
  const n=hyp(dx,dy)||1;dx/=n;dy/=n;const ps=hyp(p.vx,p.vy);
  /* (final) صعوبة اللمسة الأولى: غير التحكم (drib) وسرعة الكورة، بتعتمد على (1) قد إيه الكورة لازم تتلف من اتجاهها للاتجاه اللي عايزه (لمسة بترجّع الكورة عكس اتجاهها
     أصعب من إنه يسيبها تكمّل) مضروبة في سرعتها، (2) الضغط (خصم أقل من 2 م)، (3) التوازن والرشاقة. كل ده بيكبّر هامش الخطأ (keep) — مش بيغيّر سرعة الاستجابة */
  let keep=clamp(1-q,0,.45),turn=0,pr=nearestPressD<2?1:0;{const vn=v||1,cosT=(b.vx*dx+b.vy*dy)/vn;turn=(1-cosT)/2*Math.min(v,14)/14;const pressureK=clamp((3.8-nearestPressD)/2.4,0,1);
   if(!tmB)keep=clamp(keep*(1+.5*turn+.25*pr+(70-((p.st.bal||60)+(p.st.agi||60))/2)/200)*(1-.08*touchSkill*pressureK),0,.6);}
  const out=Math.min(v,9)*keep*.6+ps+.4;
  /* (final) لمسة تقيلة: فرصة حسب التحكم والكورة لازم تتلف قد إيه والضغط والتوازن/الرشاقة، مضروبة في سرعة الكورة (حوالي 2–4% لكورة عادية لِلاعب كويس، 10–15% لكورة سريعة بيلفها تحت ضغط)، إن الكورة تفلت 1.5–3 م منه (سايبة، أي حد يلحقها). قبل كده أي كورة أرضية لمست رجله
     كانت بتبقى معاه على طول مهما كانت سرعتها أو اتجاهها أو الضغط — تحكم 50 و 90 كانوا نفس النتيجة تقريباً */
  if(b.z<=.25&&!b.inHands&&!tmB){const pressureK=clamp((3.8-nearestPressD)/2.4,0,1),speedRisk=clamp((v-6)/10,0,1),turnRisk=clamp(turn,0,1),poorControl=1-touchSkill;/* V93: اللمسة الثقيلة لا تحدث لمجرد رمية عشوائية؛ ترتفع فقط مع ضغط حقيقي أو سرعة/تغيير اتجاه صعب أو تحكم منخفض. */let pH=clamp((.003+turnRisk*.042+pressureK*.052+speedRisk*.028+poorControl*.038+pr*.018)*(1-.42*touchSkill),0,.14);/* التمريرة الأرضية المقصودة النظيفة أسهل، خصوصًا للاعب البشري. */if(wasT&&!pr)pH*=h&&h.ctrl===p?.22:.38;/* اللاعب البشري لا يعاقب بلمسة تقيلة لمجرد ضغط عابر؛ الخطر الشديد يظل ممكنًا. */if(h&&p.team.idx===h.team&&pr)pH*=.65;if(pH>0&&Math.random()<pH){if(this.phys){/* V93: الخطأ الصعب يظل قابلًا للاسترداد؛ زاوية وسرعة اللمسة التقيلة محدودتان بمهارة اللاعب وصعوبة الاستلام. */const vn=v||1,bx=v>.5?b.vx/vn:dx,by=v>.5?b.vy/vn:dy;const hu1=!!(h&&h.ctrl===p&&hyp(Input.jx,Input.jy)>.25);let ex=(hu1?.25:.55)*bx+(hu1?.75:.45)*dx,ey=(hu1?.25:.55)*by+(hu1?.75:.45)*dy;const en=hyp(ex,ey)||1;ex/=en;ey/=en;const an=R(-1,1)*(.16+turn*.38)*(1-.24*touchSkill)*(hu1?.72:1),ca=Math.cos(an),sa=Math.sin(an);const sv2=clamp(out*.95+.85,1.4,4.8);b.owner=null;b.last=p;b.vx=(ex*ca-ey*sa)*sv2;b.vy=(ex*sa+ey*ca)*sv2;b.vz=0;p.cool=.2;p.heavyT=this.time;p.rcvK='rcvHeavy';p.rcvA=.45;if(this.human&&p.team.idx===this.human.team)this.ev('heavy_touch',{p},25);return;}const sv=clamp(out*.95+1,1.4,4.55),side=R(-1,1)*(.12+turn*.22)*(1-.25*touchSkill);b.owner=null;b.last=p;b.vx=dx*sv-dy*side;b.vy=dy*sv+dx*side;b.vz=0;p.cool=.28;p.heavyT=this.time;p.rcvK='rcvHeavy';p.rcvA=.45;return;}}
  if(b.z>.25){const pv=hyp(p.vx,p.vy);{const ak=(h&&p.team.idx===h.team)?.4:.8;b.vx=p.vx*.9+dx*(.9+pv*.1)+R(-1,1)*keep*ak;b.vy=p.vy*.9+dy*(.9+pv*.1)+R(-1,1)*keep*ak;}b.vz=b.z>.6?-2.6:clamp(b.vz,-2,1)*.15;p.rcvAir=.9;p.rcvT=.45;return;}/* v242: كورة عالية: تهدئة (الكورة تنزل بسرعة) وتتبع الكورة لسرعة اللاعب لحد ما تنزل لرجله، عشان ماتتأخرش وراه */
  /* V93: انحراف اللمسة الناجحة يكون جانبيًا ومحدودًا، بدل ضوضاء مستقلة على المحورين قد تقلب اتجاه الاستلام. */const scatterPressure=clamp((3.8-nearestPressD)/2.4,0,1),touchScatter=clamp(keep*(.88-.42*touchSkill)*(1+.18*scatterPressure),.02,.46),lateral=R(-1,1)*touchScatter;b.vx=dx*out+b.vx*keep*.25-dy*lateral;b.vy=dy*out+b.vy*keep*.25+dx*lateral;b.vz=0;}
 /* ---------- HUMAN ---------- */
 humanCtl(dt){const h=this.human,b=this.ball,I=Input;if(h.auto){h.ctrl=null;h.p2=null;return;}/* الوضع التلقائي: النجم بيلعب بالذكاء الاصطناعي زي أي لاعب */if(h.lock){const star=this.t[h.team].star;if(!star||star.off||!this.t[h.team].pl.includes(star)){h.ctrl=null;h.p2=null;return;}h.ctrl=star;h.p2=null;}if(!h.ctrl||h.ctrl.off||(h.ctrl.role==='GK'&&b.owner!==h.ctrl&&!(h.ctrl.windT>0)))this.autoSwitch(true);let c=h.ctrl;if(!c)return;if(h.crossCharge>=0&&h.crossPlayer!==c)h.crossCharge=-1;
  if(this.sklLock>0)this.sklLock-=dt;
  let has=b.owner===c;
  if(has&&c.role==='GK'){c.gkHoldT=(c.gkHoldT||0)+dt;if((this.restartKind==='gk'||b.inHands)&&this.phase==='play'&&c.gkHoldT>6&&!c.pend&&!c.windNow){c.gkHoldT=0;const tg=this.bestPass(c,true,false);if(tg)this.pass(c,tg.p,false,tg.lob);}/* (v206) لاعب مدوسش حاجة في ركلة المرمى: بعد 6 ثواني الحارس بيكمّل لوحده */if(!c.gkHint&&(b.inHands||this.restartKind==='gk')){c.gkHint=1;this.banner={t:'الكورة مع حارسك: ✕ تمرير · ○ طويلة · □ تشتيت',life:2.6,small:true};}
   if(I.take('Sd')){this.gkClear(c);I.take('Su');}}
  if(!h.lock&&!has&&I.q.Xd&&b.owner&&b.owner.team!==c.team){this.autoSwitch(true);c=h.ctrl;}
  const ownPass=!b.owner&&b.target&&b.target.team.idx===h.team&&!b.target.off;if(h.recv&&hyp(I.jx,I.jy)<.15)h.stickRel=true;
  if(!h.lock&&!has&&!I.hold.X&&!ownPass){h.swT=(h.swT||0)-dt;if(h.swT<=0){h.swT=.2;this.autoSwitch(false);c=h.ctrl;has=b.owner===c;}}
  // Short taps just before a reception survive until contact (no stale actions).
  if(!has&&ownPass&&b.target===c){for(const k of ['X','O','T','S'])if(I.q[k+'d']){h.buffer={k,until:this.time+.5};I.take(k+'d');}}
  if(h.buffer){if(this.time>h.buffer.until||b.owner&&b.owner.team.idx!==h.team)h.buffer=null;else if(has&&!c.pend){I.push(h.buffer.k+'d');if(h.buffer.k==='S')I.push('Su');h.buffer=null;}}
  c.tgt=null;const penWait=this.pen&&!this.pen.live;const axes=inputWorld(this),jx=axes.x,jy=axes.y,mag=hyp(jx,jy);
  const oppBall=b.owner&&b.owner.team!==c.team;const setPiece=has&&!!this.restartKind;const sprint=I.sprint||mag>=.97;/* (v407) السبرنت لما العصا تتزق لآخرها (أو Shift) */if(h.spB==null){h.spB=1;h.spLock=false;}{const wS=sprint&&mag>.15&&c.stam>4&&!h.spLock&&h.spB>0&&!(c.slide>0);h.spOn=wS;if(wS){h.spB=Math.max(0,h.spB-dt/7);if(h.spB<=0){h.spB=0;h.spLock=true;h.spOn=false;}}else{h.spB=Math.min(1,h.spB+dt/5);if(h.spLock&&h.spB>=1)h.spLock=false;}}/* (v409c، عمر 6:22) مدة الجري بأقصى سرعة بقت 7 ث بدل 5 (الراحة لسه 5 ث) */
  // △ (hold) while defending: teammate presses the ball carrier
  h.p2=null;if(!has&&I.hold.T&&oppBall){let best=null,bd=1e9;for(const q of c.team.pl){if(q===c||q.role==='GK')continue;const d=hyp(q.x-b.x,q.y-b.y);if(d<bd){bd=d;best=q;}}if(best){h.p2=best;best.des=null;this.go(best,[b.x+b.owner.vx*.3,b.y+b.owner.vy*.3],1);}}
  if(c.stun<=0&&c.slide<=0&&!(c.upT>0)&&!setPiece&&!penWait){
   if(!has&&I.hold.F&&oppBall&&!b.inHands){const o=b.owner,g=this.ownG(c.team),gx=g[0]-o.x,gy=g[1]-o.y,gd=hyp(gx,gy)||1;c.des=null;this.go(c,[o.x+gx/gd*2.2+o.vx*.3,o.y+gy/gd*2.2+o.vy*.3],(I.sprint&&!h.spLock)?1:.86);c.contain=.2;c.jockT=.1;}
   else if(!has&&I.hold.X&&(oppBall||!b.owner&&!ownPass)){c.des=null;const o=b.owner;if(o){const g=this.ownG(c.team),gx=g[0]-o.x,gy=g[1]-o.y,gd=hyp(gx,gy)||1,dC=hyp(c.x-o.x,c.y-o.y);const appr=((o.vx-c.vx)*(c.x-o.x)+(o.vy-c.vy)*(c.y-o.y))/(dC||1);
     // ✕ قريب والمهاجم جاي عليه: يثبّت رجليه في طريق الكورة (مايفضلش يرجع لورا، عشان يقدر يتدخل)؛ غير كده يقرّب على النقطة اللي بين المهاجم والمرمى
     if(dC<=1.9&&appr>1){const bx=b.x+b.vx*.1,by=b.y+b.vy*.1,ux=(o.vx||gx)/(hyp(o.vx,o.vy)||gd),uy=(o.vy||gy)/(hyp(o.vx,o.vy)||gd),w=(c.x-bx)*ux+(c.y-by)*uy;this.go(c,[bx+ux*Math.max(.6,w),by+uy*Math.max(.6,w)],.6);}
     else this.go(c,dC>2.4?[o.x+o.vx*.35+gx/gd*.8,o.y+o.vy*.35+gy/gd*.8]:[o.x+gx/gd*.95+o.vx*.15,o.y+gy/gd*.95+o.vy*.15],1);if(dC<=3.5)c.jockT=.1;if(!b.inHands&&o.role!=='GK'&&c.tcool<=0&&!(c.recT>0)){const dB=hyp(b.x-c.x,b.y-c.y),front=((c.x-o.x)*o.fx+(c.y-o.y)*o.fy)/(dC||1)>-.3;
     // ✕ مضغوط: التدخل الأوتوماتيكي بيختار اللحظة: الكورة في المدى بعد الخطوة، مش قبل لمسة المهاجم الجاية، المدافع مش راجع لورا ولا بيتعافى، وفرصة الكسب المتوقعة (سيطرة المهاجم، الزاوية، السرعة، اللياقة) معقولة.
     // لو الكورة لازقة في رجل المهاجم يفضل يضغط لحد ما يلمسها لمسة أبعد أو يبقى في وشه خالص
     if(front&&dB<TKR+.7&&this.tkTime(c)){const q=this.tkEst(c,.12);if(q>=.2||dB<.7)this.tackle(c,false,true);}}}else this.go(c,this.intercept(c),1);c.stam=Math.max(0,c.stam-dt*10/this.halfLen);}
   // (v131 A2) الكورة جاية للاعبك: لو انت ماسك الجويستيك هو اللي بيحرّك اللاعب (تقدر تجري على الكورة أو تفتح لمساحة)، ومنطقة الاستلام في
   // ballSim بتساعد الكورة توصل لرجله. قبل كده الاستلام الأوتوماتيك كان بيلغي الجويستيك لحد ما الكورة توصل (اللاعب اتحرك 0.17 م بس وانت دافع لقدام)
   else if(!has&&ownPass&&b.target===c&&(mag<=.15||(this.landT()>.05&&b.z>.4))){c.des=null;this.receive(c);}/* (v328) كورة عالية جاية للاعبك: الاستلام تلقائي لحد ما تنزل، حتى لو ماسك العصا لقدام. قبل كده العصا كانت بتخليه يجري بعيد عن مكان نزول الكورة */
   // ماسك الجويستيك والكورة جاية على الأرض: اللاعب بيجري في اتجاه الجويستيك على أقرب نقطة في مسار الكورة توافق الاتجاه ده ويقدر يوصلها
   // (يجري على الكورة لقدّام أو يفتح لجنب)؛ لو مافيش نقطة كده الاستلام الأوتوماتيك يكمّل (عشان الكورة ماتضيعش لو الاتجاه بعيد عن مسارها)
   else if(!has&&ownPass&&b.target===c&&!(this.landT()>.05)){if(!this.stickRecv(c,jx/mag,jy/mag)){c.des=null;this.receive(c);}}
   else if(mag>.15){const spr=!!h.spOn&&c.stam>4;const sp=c.mse*(spr?1.12:.16+.58*clamp((mag-.15)/.78,0,1))*(has?(spr?.95:.97):1);/* v342: العصا الكاملة .84 */const n=mag>1?mag:1;c.des=[jx/n*sp,jy/n*sp];if(spr)c.stam=Math.max(0,c.stam-dt*16/this.halfLen);}
   /* v214: بعد ما لاعبك يمرر أو يعرّض أو يشوط وانت سايب العصا، بيهدّى ويقف (بدل ما يجري لوحده للمكان التلقائي). الجري التلقائي بيرجع بعد ثانيتين */
   else if(!has&&this.time-(c.kickAt||-9)<2&&!(ownPass&&b.target===c)){const k=Math.max(0,.82-(this.time-c.kickAt)*.7);c.des=[c.vx*k,c.vy*k];}
   else if(!has){if(typeof App!=='undefined'&&App.settings&&+App.settings.mv===1)c.des=[0,0];else{c.des=null;this.assistAI(c);}}
   // (v131 A2) استلمت والجويستيك سايب: اللاعب يكمّل جريته 0.5 ث ويهدّي (بدل ما يقف مكانه فجأة لحظة الاستلام)
   else if(this.time-(c.takeAt||-9)<.5){const k=.9-(this.time-c.takeAt)*1.2;c.des=[c.vx*Math.max(0,k),c.vy*Math.max(0,k)];}
   else c.des=[0,0];
  }else c.des=(has||penWait)?[0,0]:null;
  if(has&&setPiece){const iw=inputWorld(this),ax=iw.x,ay=iw.y;if(hyp(ax,ay)>.3){const n=hyp(ax,ay);c.fx+=(ax/n-c.fx)*.2;c.fy+=(ay/n-c.fy)*.2;const m=hyp(c.fx,c.fy)||1;c.fx/=m;c.fy/=m;}}
  const pen=this.restartKind==='pen'&&has;
  // تسديدة وهمية: وانت بتشحن الشوطة دوس تمرير → اللاعب يعمل إنه هيشوط ويلغيها، والمدافع القريب ممكن يصدّق
  if(has&&!pen&&h.charge>=0&&I.q.Xd){I.take('Xd');I.take('Su');I.take('Fu');h.charge=-1;this.fakeShot(c);}
  // لمسة طويلة: ضغطة سريعة على R2 وانت ماشي بالكورة → تزق الكورة قدّام وتجري وراها
  if(I.take('Rtap')&&has&&!pen&&!this.restartKind&&h.charge<0&&!c.pend)this.bigTouch(c);
  if(I.take('Xd')){if(has&&!pen)this.humanPass(c,false,false);else if(h.lock&&b.owner&&b.owner.team===c.team){if((h.callCd||0)<=0){h.call=.9;h.callCd=1.6;c.callT=1;this.banner={t:'طلبت الكورة!',life:.9,small:true};}}else if(!has&&!pen&&b.owner&&b.owner.team!==c.team&&!b.inHands&&!this.restartKind&&hyp(b.x-c.x,b.y-c.y)<2.2&&c.tcool<=0&&!window.__noXT){/* v338: ضغطة X وانت بتدافع وقريب = محاولة تدخل (المسك على X لسه ضغط) */if(!this.tkReach(c,.12))c.apT=.4;else this.tackle(c,false);}}
  if(I.take('Od')){if(has&&!pen){if(this.restartKind==='throw'||c.role==='GK'&&b.inHands)this.humanPass(c,false,true);else if(h.charge<0){h.crossCharge=0;h.crossPlayer=c;}}else if(!has){if(!b.owner&&hyp(b.x-c.x,b.y-c.y)<1.6&&b.z<1.2){const g=this.ownG(c.team);const dx=b.x-g[0],dy=b.y-g[1],d=hyp(dx,dy)||1;this.kick(c,dx/d*24,dy/d*24,7);}else{const o=b.owner,dB=hyp(b.x-c.x,b.y-c.y);if(o&&o.team!==c.team&&dB>1.25&&dB<2.6&&c.tcool<=0){const ux=(b.x-c.x)/dB,uy=(b.y-c.y)/dB;c.vx=ux*8.5;c.vy=uy*8.5;c.fx=ux;c.fy=uy;c.lungeT=.28;c.tcool=.15;}else this.tackle(c,false);}}}
  if(h.crossCharge>=0){if(!has||pen||c.pend||!I.hold.O&&!I.q.Ou){h.crossCharge=-1;I.take('Ou');}else{h.crossCharge=Math.min(1,h.crossCharge+dt/1.15);if(I.take('Ou')||h.crossCharge>=1){const pow=h.crossCharge;h.crossCharge=-1;this.humanPass(c,false,true,pow);}}}
  if(c.lungeT>0){c.lungeT-=dt;const o=b.owner;if(o&&o.team!==c.team&&hyp(b.x-c.x,b.y-c.y)<1.25){c.lungeT=0;c.tcool=0;this.tackle(c,false);}else if(c.lungeT<=0){c.tcool=.5;c.stun=.2;}}
  /* v333: عرضية = سحب لفوق على زرار التمرير (القوة من طول السحبة) */if(I.take('Xc')){const pw=I.xcPow;I.xcPow=null;if(has&&!pen&&h.charge<0&&!c.pend){if(this.restartKind==='throw'||c.role==='GK'&&b.inHands)this.humanPass(c,false,true);else this.humanPass(c,false,true,pw!=null?pw:.7);}}
  if(I.take('Td')){/* (v408، عمر 5:56) المثلث = بينية بس: شيلنا فرع h.chip اللي كان بيحوّل التسديدة المشحونة لساقطة (كان بيبان زي R2) */if(has&&!pen&&h.charge<0&&h.crossCharge<0)this.humanPass(c,true,false);}
  if(!has&&!h.lock&&ownPass&&b.target===c&&!b.inHands&&this.phase==='play'&&!this.restartKind&&b.z<.8&&hyp(b.x-c.x,b.y-c.y)<10&&hyp(b.vx,b.vy)>3&&I.q.Md&&!window.__noLetRun){I.take('Md');I.mdir=null;this.letRun(c);}
  if(I.take('Md')){const dk=I.mdir||null;I.mdir=null;this.skillMove(c,dk);}
  if(has&&!this.restartKind&&h.charge<0&&h.crossCharge<0&&!c.pend)this.skillCut(c,jx,jy,mag);
  const canSh=has&&this.restartKind!=='throw'&&this.restartKind!=='corner'&&this.restartKind!=='gk'&&!(c.role==='GK'&&b.inHands);
  // زرار □ حسب حالة الكورة: معاك = تسديد، جاية لك/سايبة من فريقك = تسديدة أول لمسة/فولي/راس، مع الخصم = تدخّل
  if(I.take('Sd')){if(canSh){h.crossCharge=-1;h.charge=0;h.fin=false;h.chip=false;h.aimM=null;h.autoA=this.autoAim(c);}else if(!has){const k=this.sqMode(c);if(k==='ft'){c.ftQ=this.time+1.4;c.ftPow=.8;}else if(k==='tackle'){const dB=hyp(b.x-c.x,b.y-c.y);
    // □ مع الخصم: أبعد من 2 م = زحلقة (زي ما هي). أقرب: لو الرجل توصل خلال خطوة 0.12 ث = تدخل واقف فوراً، لو لأ = اقتراب سريع (من غير أنيميشن تدخل) والتدخل يبدأ أول ما الكورة تدخل المدى، أو يتلغي بعد 0.4 ث
    if(dB>2)this.tackle(c,true);else if(b.owner&&b.owner.team!==c.team&&!b.inHands&&!this.tkReach(c,.12)){c.apT=.4;}else this.tackle(c,false);}}}
  /* (v408، عمر 6:02) الساقطة = سحب زرار التسديد لفوق وانت بتشحن (نفس شرط اللفّة) */if(I.take('Schip')){if(canSh&&h.charge>=0&&!h.fin&&(!this.restartKind||this.restartKind==='fk'||pen)&&b.owner===c){h.chip=true;}}
  /* v333: تسديدة لفّة = سحب لفوق على زرار التسديد وانت بتشحن (القوة المشحونة بتفضل) */if(I.take('Sfin')){if(canSh&&h.charge>=0&&!h.chip&&(!this.restartKind||this.restartKind==='fk'||pen)&&b.owner===c){h.fin=true;h.autoA=this.autoAim(c,true);}}/* (v406) رجّعنا مسار Sfin اللي اتشال مع R2: المثلث بقى تسديدة لفّة */
  if(c.apT>0){const o=b.owner;if(!o||o.team===c.team||b.inHands||c.stun>0||c.slide>0||has){c.apT=0;}else if(this.tkTime(c)||(c.apT<.15&&this.tkReach(c,.12))){c.apT=0;this.tackle(c,false);}
   else{c.apT-=dt;if(c.apT<=0){c.tcool=Math.max(c.tcool,.15);}else{const [ax,ay]=this.tkAim(c,.12);let ux=ax-c.x,uy=ay-c.y;const n=hyp(ux,uy)||1;ux/=n;uy/=n;
    // الدراع بيوجّه الاقتراب (35%): يقدر يقفل الزاوية اللي المهاجم رايح لها
    if(mag>.25){ux=ux*.65+jx/mag*.35;uy=uy*.65+jy/mag*.35;const n2=hyp(ux,uy)||1;ux/=n2;uy/=n2;}c.des=[ux*c.mse,uy*c.mse];}}}
  if(I.take('Fd')){if(canSh){h.crossCharge=-1;h.charge=0;h.fin=true;h.chip=false;h.aimM=null;h.autoA=this.autoAim(c,true);}}
  if(pen){if(!c.pend&&!c.windNow&&h.charge<1.001){h.penT=(h.penT||0)+dt;h.aimNow=Math.sin(h.penT*2.9)*.95;}}else h.penT=0;/* (v188) ضربة الجزاء: المؤشر بيتحرك لوحده قدام الحارس واللاعب بيتحكم في القوة بس */
  if(this.restartKind!=='fk'&&this.restartKind!=='pen'&&!c.pend){h.fkAim=null;h.fkAimZ=null;}/* v342 */
  if(h.charge>=0){if(b.owner!==c){h.charge=-1;h.chip=false;I.take('Su');I.take('Fu');}else{h.charge+=dt/(pen?1.6:1.15);if(!pen){const iw=inputWorld(this);if(Math.abs(iw.y)>.22)h.aimM=clamp(iw.y*1.15,-1,1);/* (v327) الجوي ستيك يحدد اتجاه الشوطة فعلاً: الكورة بتروح على النقطة اللي العصا بتشاور عليها على خط المرمى (من مكان الكورة). العصا في النص = الاتجاه التلقائي زي ما كان */{const mg=hyp(iw.x,iw.y),fw=iw.x*c.team.dir,g0=this.attG(c.team);if(mg>.22&&fw>mg*.2){{const dxs=Math.abs(g0[0]-b.x),lim=Math.max(GW/2+2.5,dxs*2.7);h.stickTy=window.__oldAim?clamp(b.y+iw.y/fw*dxs,CY-GW/2-2.5,CY+GW/2+2.5):clamp(b.y+iw.y/fw*dxs,b.y-lim,b.y+lim);}/* v338: الكورة بتتبع زاوية العصا (لحد ~70°) بدل القص عند القائم */}else h.stickTy=null;}}if(!pen)h.aimNow=h.aimM!=null?h.aimM:h.autoA;const rel=(I.take('Su')|I.take('Fu'))>0;if(rel||h.charge>=1){c._latT=performance.now();c._latK='S';this.shoot(c,.5+Math.min(1,h.charge)*.5,h.aimNow,h.fin,h.chip);h.charge=-1;h.chip=false;}}}else{I.take('Su');I.take('Fu');if(!c.pend)h.stickTy=null;}
  I.take('Xu');I.take('Ou');I.take('Tu');I.take('Mu');if(!I.hold.F)c.contain=0;
  h.call=Math.max(0,h.call-dt);h.callCd=Math.max(0,(h.callCd||0)-dt);}
 assistAI(c){const b=this.ball,t=c.team;if(b.target===c&&!b.owner){this.receive(c);return;}
  if(b.owner&&b.owner.team===t){this.go(c,this.shape(c,true),.82);return;}
  if(!b.owner){this.go(c,this.intercept(c),.95);return;}
  const g=this.ownG(t);const dx=g[0]-b.x,dy=g[1]-b.y,d=hyp(dx,dy)||1;const near=hyp(c.x-b.x,c.y-b.y)<9;this.go(c,near?[b.x+dx/d*2,b.y+dy/d*2]:this.shape(c,false),near?.9:.8);}
 autoSwitch(force){const h=this.human;if(!h||h.lock||h.auto)return;const b=this.ball;const px=b.x+b.vx*.35,py=b.y+b.vy*.35;const g=this.ownG(this.t[h.team]);const cur=h.ctrl;
  const tt=q=>{const d=hyp(q.x-px,q.y-py);const gs=hyp(q.x-g[0],q.y-g[1])<hyp(px-g[0],py-g[1])?.25:0;return d/(q.mse||7)-gs;};
  let best=null,bt=1e9;for(const q of this.t[h.team].pl){if(q.role==='GK'||q.off)continue;const v=tt(q);if(v<bt){bt=v;best=q;}}if(!best)return;
  if(force||!cur||cur.off||cur.role==='GK'){h.ctrl=best;h.charge=-1;h.swAt=this.time;return;}if(best===cur)return;
  if(this.time-(h.swAt||0)<.65)return;const ct=tt(cur);const stick=hyp(Input.jx,Input.jy)>.2;
  // اللاعب اللي إنت ماسكه بيفضل معاك طول ما إنت بتحرّكه، إلا لو بعيد خالص عن اللعب
  if(stick&&hyp(cur.x-px,cur.y-py)<13&&ct<bt+.55)return;
  if(ct-bt<.55&&hyp(cur.x-px,cur.y-py)<14)return;h.ctrl=best;h.charge=-1;h.swAt=this.time;}
 switchOnPass(q){const h=this.human;if(!h||h.lock||h.auto)return;const tx=q.x+q.vx*.5,ty=q.y+q.vy*.5;const g=this.ownG(this.t[h.team]);const tt=p=>hyp(p.x-tx,p.y-ty)/(p.mse||7)-(hyp(p.x-g[0],p.y-g[1])<hyp(tx-g[0],ty-g[1])?.25:0);let best=null,bs=1e9;for(const p of this.t[h.team].pl){if(p.role==='GK'||p.off)continue;const v=tt(p);if(v<bs){bs=v;best=p;}}if(best&&best!==h.ctrl&&(!h.ctrl||tt(h.ctrl)-bs>(hyp(Input.jx,Input.jy)>.2?.6:.35)*(window.__noDefHelp?1:.7))&&this.time-(h.swAt||0)>(window.__noDefHelp?.3:.2)){h.ctrl=best;h.charge=-1;h.swAt=this.time;}}
 // الحارس بيشتّت بعيد عن المهاجمين وعالية فوق راسهم (عمره ما يشوطها في وش مهاجم قريب)
 gkSafeClear(p){const t=p.team,o=this.other(t);let best=null,bs=-1e9;for(let k=-7;k<=7;k++){const a=k/7*1.25;const dx=t.dir*Math.cos(a),dy=Math.sin(a);const ex=p.x+dx*25,ey=p.y+dy*25;if(ey<1||ey>W-1)continue;
   let md=99;for(const q of o.pl)md=Math.min(md,segDist(q.x,q.y,p.x,p.y,ex,ey)+hyp(q.x-p.x,q.y-p.y)*.15);const sc=Math.min(md,8)+Math.abs(dy)*1.6+R(0,.5);if(sc>bs){bs=sc;best=[dx,dy];}}
  if(!best)best=[t.dir,p.y>CY?-.6:.6];const n=hyp(best[0],best[1])||1,dx=best[0]/n,dy=best[1]/n;
  this.windup(p,.14,dx,dy,()=>{p.windNow=1;const sp=R(23,27);this.kick(p,dx*sp,dy*sp,R(10.5,12.5));p.windNow=0;this.ev('clear',{p});});}
 gkClear(c){const t=c.team;const iw=inputWorld(this);let dx=iw.x,dy=iw.y;if(hyp(dx,dy)<.3||dx*t.dir<.15){dx=t.dir;dy=(c.y>CY?-1:1)*R(.1,.45);}const n=hyp(dx,dy)||1;dx/=n;dy/=n;
  this.windup(c,.16,dx,dy,()=>{c.windNow=1;this.kick(c,dx*R(24,28),dy*R(24,28),R(10,12));c.windNow=0;this.ev('clear',{p:c});});}
 autoAim(c,fin){const gk=this.gkOf(this.other(c.team));if(!window.__noLS){const g0=this.attG(c.team);let nd=1e9,ns=0;for(const q of this.other(c.team).pl){if(q.role==='GK')continue;const dx=g0[0]-c.x,dy=CY-c.y,l2=dx*dx+dy*dy||1,u=clamp(((q.x-c.x)*dx+(q.y-c.y)*dy)/l2,0,1),px=c.x+dx*u-q.x,py=c.y+dy*u-q.y,dd=Math.hypot(px,py);if(u>.08&&u<.9&&dd<nd){nd=dd;ns=py>=0?1:-1;}}if(nd<2.2&&ns){/* v336: مدافع قريب من خط التسديدة: الزاوية للناحية البعيدة عنه */const w=(c.y>CY?-1:1);return -ns*Math.abs(fin?.85:.72)*(g0[1]>=CY?1:1);}}if(fin)return (c.y>CY?-1:1)*.85;return (gk&&Math.abs(gk.y-CY)>.4?(gk.y>CY?-1:1):(c.y>CY?-1:1))*.72;}
 sqMode(c){const b=this.ball;if(b.owner)return b.owner.team===c.team?'none':'tackle';if(this.restartKind)return 'none';
  const mine=b.target===c||(b.last&&b.last.team===c.team)||b.cross;if(mine||b.z>.5)return 'ft';return 'tackle';}
 // تنفيذ تسديدة أول لمسة: أرضي = شوطة، نص ارتفاع = فولي، عالي = راس على المرمى
 firstTime(c){const b=this.ball,g=this.attG(c.team),gk=this.gkOf(this.other(c.team));const aim=(gk&&Math.abs(gk.y-CY)>.4?(gk.y>CY?-1:1):(c.y>CY?-1:1))*.7;c.ftQ=0;
  if(b.z>1.25){c.hdrShot=true;this.header(c);c.hdrShot=false;return;}
  const vol=b.z>.35;this.take(c);c.windNow=1;c.kType='shot';if(vol){c.volT=.4;}this.shoot(c,c.ftPow||.8,aim);if(vol)c.shotK='skVolley';c.windNow=0;if(vol&&b.vz!==undefined)b.vz=Math.min(b.vz,b.vz*.7+.6);this.ev('firsttime',{p:c,k:b.z>1.25?'header':vol?'volley':'shot'},2);}
 // A short close-control cut, not an invulnerability move. Ball becomes contestable.
 /* v347: سيب الكورة تعدّي (dummy): المستلم المتحكم فيه بيعدّي الكورة من غير ما يلمسها (لحد 1 ث) عشان الكورة تكمّل لمساحة وراه/قدّامه وتاخدها بعدين. مفيش تأثير على نسب المهارة */
 letRun(c){const b=this.ball;if(c.letT>0||c.cool>.5)return;c.letT=1;c.cool=Math.max(c.cool,1);c.feintT=.45;c.dumAt=this.time;c.dumFx=c.fx;c.dumFy=c.fy;this.banner={t:'سيب الكورة!',life:.8,small:true};this.ev('skill',{p:c,k:'dummy'},2);}
 skillCut(c,jx,jy,mag){const ox=c.cutX,oy=c.cutY,at=c.cutAt;c.cutX=mag>.25?jx/mag:null;c.cutY=mag>.25?jy/mag:null;c.cutAt=this.time;if(ox==null||mag<.35||mag>.9||this.time-at>.12||this.time<(c.cutReady||0)||this.ball.owner!==c||this.ball.z>.2||c.stun>0||c.stam<20||c.st.drib<50)return false;
  const ux=jx/mag,uy=jy/mag,dot=ox*ux+oy*uy,speed=hyp(c.vx,c.vy);if(dot<-.1||dot>.72||speed<1.2||speed>5.5)return false;let near=null,nd=2.8;for(const q of this.other(c.team).pl){if(q.role==='GK'||q.stun>0)continue;const dx=q.x-c.x,dy=q.y-c.y,d=hyp(dx,dy);if(d<nd&&d>1.1&&(dx*ox+dy*oy)/d>.25){nd=d;near=q;}}if(!near)return false;
  const dBall=hyp(this.ball.x-c.x,this.ball.y-c.y);if(dBall>.9)return false;c.cutReady=this.time+2.2;c.feintT=.25;const pace=clamp(speed*.7+1.1,2.4,4.5);this.kick(c,ux*pace,uy*pace,.12);this.ball.target=c;this.ball.passT=this.time;this.ball.last=c;c.cool=.1;c.kType='pass';c.kickT=.14;c.stam=Math.max(0,c.stam-.3);this.banner={t:'تغيير اتجاه!',life:.65,small:true};this.ev('skill',{p:c,k:'cut'},2);return true;
 }
 // (v228) المهارة 1 ضد 1: ستيب أوفر بيعدّي المدافع اللي قدّام اللاعب. لاعبك بيستخدمها بزرار مهارة في نص الأزرار (مفيش كول داون، بس قفل 0.3 ث على قد الأنيميشن)،
 // ومهاجمو الـAI في الفريقين بيستخدموها لوحدهم. النجاح 50% + 3.5% لكل مستوى مهارة (بحد أقصى 85%): مستوى لاعبك من تطوير «مهارة تجاوز المدافع» في صفحة لاعبي،
 // ومستوى لاعيبة الـAI من المراوغة بتاعتهم (+1 للنجوم المعروفين) وبيتطوّر مع المواسم. الفشل: حركة قصيرة 0.2 ث وبعدين المدافع بياخد الكورة (من غير فاول ولا كارت).
 skillLvlOf(p){const h=this.human,a=typeof App!=='undefined'&&App?App.c:null;
  if((h&&p===h.ctrl)||p.star&&a)return clamp(a?a.skl|0:0,0,10);/* نجم الكارير بمستواه المطوَّر، متحكَّم فيه أو لأ */
  if(p.sklB!=null)return clamp(p.sklB|0,0,10);return clamp(Math.round(((p.st.drib||50)-45)/5)+(p.real?1:0),0,10);}
 skillChanceOf(p){return Math.min(.9,.62+.035*this.skillLvlOf(p));}/* (v417e) اساس فرصة المهارة 62% بدل 50% وسقف 90% بدل 85% */
 /* (v238) اختيار حركة المهارة بزرار واحد: حسب بعد المدافع وسرعة اللاعب ومستوى المهارة. مستوى 0-2 ستيب أوفر بس (زي ما كان). */
 /* (v351) قائمة المهارات منفصلة: كل مهارة ليها مستوى فتح للاعب (hu) وللـAI (ai). بعدين تتحول لمفتوح/مقفول حسب اللاعب. الـAI فتحه زى ما كان بالظبط. */
 skillOpen(c,k){const L=SKL_LIST[k];if(!L)return false;const hu=!!(this.human&&c===this.human.ctrl)||!!(c.star&&typeof App!=='undefined'&&App&&App.c);const open=this.skillLvlOf(c)>=(hu?L.hu:L.ai);if(!hu)return open;
  /* (v357) النجم: الحركات بتتفتح بالمستوى أو بالبطولات (sklU)، ولو اللاعب جهّز قائمة (sklEq) يستخدمها بس */const a=typeof App!=='undefined'&&App?App.c:null;const eq=a&&a.sklEq;if(eq&&k!=='so'&&eq.indexOf(k)<0)return false;return open||!!(a&&a.sklU&&a.sklU[k]);}
 skillPick(c,q){const lv=this.skillLvlOf(c);const d=q?hyp(q.x-c.x,q.y-c.y):1.6,sp=hyp(c.vx,c.vy);const W={so:2};const o=k=>this.skillOpen(c,k);
  if(o('rl')&&sp>=1.5&&d<2.3)W.rl=sp>=3?3:1.5;
  if(o('dg')&&d<1.8&&sp<4.2)W.dg=sp<2.5?3:1.2;
  /* (v249) الحركات الجديدة: كل واحدة بتيجي في الموقف اللي بتصلح له، وكل ما المستوى يعلى تفتح أكتر */
  if(o('st2')&&sp>=2.2&&d<2.6)W.st2=1.4;
  if(o('el')&&d<2.1)W.el=1.3;
  if(o('db')&&sp<2.6&&d<1.9)W.db=1.2;
  if(o('lt')&&sp<3.2&&d<2.0)W.lt=1.0;
  if(o('rb')&&sp<2.2&&d>=1.5&&d<2.5)W.rb=.9;
  /* (v351) نفس الحركة ماتتكررش ورا بعض: وزنها يقل لو هى آخر حركة */
  if(c.skLast&&W[c.skLast]!=null&&Object.keys(W).length>1)W[c.skLast]*=.2;
  let t=0;for(const k in W)t+=W[k];let x=Math.random()*t;let r='so';for(const k in W){x-=W[k];if(x<=0){r=k;break;}}c.skLast=r;return r;}
 skillTarget(c,rad){const b=this.ball;if(!c||b.owner!==c||c.role==='GK'||this.restartKind||this.phase!=='play'||b.inHands||b.z>.3||hyp(b.x-c.x,b.y-c.y)>.9||c.stun>0||c.slide>0||c.kickT>0||c.windT>0||c.pend)return null;
  let best=null,bd=rad||2.8;for(const q of this.other(c.team).pl){if(q.role==='GK'||q.off)continue;const dx=q.x-c.x,dy=q.y-c.y,d=hyp(dx,dy);if(d<1.1||d>=bd)continue;if((dx*c.fx+dy*c.fy)/d<=.25)continue;bd=d;best=q;}return best;}
 /* (v250) ليه الزرار مرفوض: بيرجّع كود السبب، أو null لو الضغطة المفروض تشتغل */
 skillWhy(c){const b=this.ball;if(!c)return'ball';if(b.owner!==c)return'ball';if(c.role==='GK'||b.inHands)return'hand';
  if(this.restartKind||this.phase!=='play')return'phase';if(c.stun>0||c.slide>0||c.kickT>0||c.windT>0||c.pend)return'busy';
  if(b.z>.3||hyp(b.x-c.x,b.y-c.y)>.9)return'far';return'nodef';}
 /* (v258) المهارة الفردية وانت جري: مفيش مدافع في المدى — نفس حركات المهارة (روليت/سحب ولف/ستيب أوفر) والكورة بتتزق قدّامه
    بسرعة أقل من جريته شوية، فيلحقها ويكمّل استحواذه. بتشتغل كمان لو الكورة لسه متزوقة من قبله ولسه راجع يلمّها. */
 skillSoloOK(c){const b=this.ball;if(!c||this.phase!=='play'||this.restartKind)return false;
  if(c.role==='GK'||b.inHands||c.off)return false;
  if(c.stun>0||c.slide>0||c.pend||c.windT>0)return false;
  if(b.owner===c)return b.z<=.45;
  return !b.owner&&b.target===c&&b.last===c&&b.z<=.5&&hyp(b.x-c.x,b.y-c.y)<2.2;}
 skillSolo(c,fmv,fside){const sp=hyp(c.vx,c.vy),lv=this.skillLvlOf(c);
  const mv=fmv||this.skillPick(c,null),MV=SKL_MV[mv]||SKL_MV.so;
  c.skK=mv;c.skS=fside!=null?fside:Math.random()<.5?-1:1;c.skD=MV.d;c.skT=MV.d;c.fkT=null;c.skSolo=true;c.skCd=.45;this.sklLock=.3;
  /* الكورة مش بتتسيب من رجله: بنزق نقطة المراوغة قدّامه نص متر تقريباً لنص ثانية (dribble بيمشي عليها) — كده يقدّمها قدّامه ويفضل مستحوذ عليها
     من غير ما حد يقدر يقطعها في اللحظة دي */
  c.boffKick=.5;c.boffAdd=.55;c.stam=Math.max(0,c.stam-.1);
  this.banner={t:mv==='so'?'لمسة مهارية!':(MV.b||'مهارة!'),life:.7,small:true};/* مفيش مدافع اتعدّى، فالرسالة ماتقولش كده */
  this.ev('skill',{p:c,k:'solo',mv},2);}
 skillMove(c,dk){const h=this.human,hu=h&&h.ctrl===c;const DM={up:['rl',3,null],right:['st2',3,1],left:['el',4,-1],down:['dg',4,null]};let fmv=null,fside=null;if(dk&&DM[dk]){fmv=this.skillOpen(c,DM[dk][0])?DM[dk][0]:'so';c.skLast=fmv;fside=DM[dk][2];}
  if(c.sklPend){if(hu)this.banner={t:SKL_WHY.run,life:.7,small:true};return;}
  if((c.sklCd||0)>0)return;/* (v258) المتحكَّم فيه: الكول داون بيعدّي الضغطة من غير رسالة رفض */
  if(hu&&this.sklLock>0)return;
  /* (v258) شكوى عمر: زرار المهارة كان بيرفض («مفيش مدافع قدامك» / «قرّب الكورة من رجلك») وهو جري بالكورة.
     دلوقتي للمتحكَّم فيه: المدى بقى 4.2 م (المدافع بمسافة كويسة برضه بتشتغل بنفس الفرص)، ولو مفيش مدافع الحركة بتتنفّذ
     لوحدها والكورة بتتزق قدّامه ويرجع يلمّها — من غير أي رسالة رفض. */
  const q=this.skillTarget(c,hu?5.2:2.8);/* (v417e) مدى اوسع للمتحكم فيه */
  if(!q){
   if(hu&&this.skillSoloOK(c)){this.skillSolo(c,fmv,fside);return;}
   if(hu){const why=this.skillWhy(c);this.banner={t:SKL_WHY[why]||'مش متاح دلوقتي',life:.9,small:true};}
   return;}
  if(hu)this.sklLock=.3;else c.sklCd=3.5;
  const show=!!h&&(c.team.idx===h.team||q.team.idx===h.team);
  const mv=fmv||this.skillPick(c,q),MV=SKL_MV[mv];
  if(Math.random()<this.skillChanceOf(c)-MV.pen){
   /* ستيب أوفر ناحية البعيد عن المدافع (نفس حركة skillTick)، والمدافع بيتثبّت لحظة. (v238) كمان روليت وسحب الكورة: الاختيار حسب الموقف ومستوى المهارة */
   const dx=q.x-c.x,dy=q.y-c.y,d=hyp(dx,dy)||1;c.skK=mv;c.skS=fside!=null?fside:(dx*-c.fy+dy*c.fx)/d>0?-1:1;c.skD=MV.d;c.skT=MV.d;c.skCd=Math.max(c.skCd||0,MV.d+.25);c.fkT=null;
   q.stun=Math.max(q.stun,MV.stun*1.3);q.tcool=Math.max(q.tcool,MV.stun*1.3+.5);q.vx*=.55;q.vy*=.55;if(show)this.banner={t:MV.b,life:1,small:true};this.ev('skill',{p:c,k:'beat'},2);}
  else{c.feintT=Math.max(c.feintT||0,.2);c.kType='pass';c.kickT=Math.max(c.kickT||0,.18);c.sklPend={q,t:.2};this.ev('skill',{p:c,k:'caught'},2);}}
 // تقدّم المهارة لكل لاعب في اللوب: حسم الفشل المؤجل (المدافع بياخد الكورة) + مهاجمو الـAI بيستخدموها لوحدهم كل شوية ثواني
 skillAI(p,dt,bo){if(p.sklCd>0)p.sklCd-=dt;
  if(p.sklPend){const P=p.sklPend;P.t-=dt;if(P.t<=0){p.sklPend=null;const b=this.ball;if(b.owner===p&&this.phase==='play'&&!b.inHands){this.winBall(P.q,p,true);const h0=this.human;if(h0&&(p.team.idx===h0.team||P.q.team.idx===h0.team))this.banner={t:'المدافع قطعها!',life:1,small:true};}}}
  const h=this.human;if(h&&(p===h.ctrl||p===h.p2))return;/* المتحكَّم فيه بيستخدم الزرار بنفسه */
  if(bo!==p||p.role!=='FW'||this.phase!=='play'||this.restartKind||(p.sklCd||0)>0||p.sklPend||p.stun>0)return;
  if(Math.random()<dt*1.1&&this.skillTarget(p))this.skillMove(p);}
 fakeShot(c){c.kType='shot';c.kickT=.22;c.feintT=.5;SFX.kick&&SFX.kick(.02);const ot=this.other(c.team);let fooled=0;
  for(const q of ot.pl){if(q.role==='GK'&&hyp(q.x-c.x,q.y-c.y)>14)continue;const dx=q.x-c.x,dy=q.y-c.y,d=hyp(dx,dy);if(d>(q.role==='GK'?14:4.5))continue;const front=(dx*c.fx+dy*c.fy)/(d||1)>-.2;if(!front)continue;
   const ch=clamp(.55+(c.st.drib-q.st.def)/120+(q.role==='GK'?-.1:0),.2,.85);q.tcool=Math.max(q.tcool,.7);if(Math.random()<ch){fooled++;if(q.role==='GK'){q.diveT=.5;q.diveDir=Math.random()<.5?1:-1;q.diveN=1.5;}else{q.stun=Math.max(q.stun,.45);q.chalOn=c;q.vx=(c.fx*-.5+(Math.random()-.5))*3;q.vy=(c.fy*-.5+(Math.random()-.5))*3;}}}
  if(fooled)this.banner={t:'تسديدة وهمية!',life:.9,small:true};this.ev('skill',{p:c,k:'fake',n:fooled},2);}
 bigTouch(c){const b=this.ball,sp=hyp(c.vx,c.vy),dx=sp>1?c.vx/sp:c.fx,dy=sp>1?c.vy/sp:c.fy;const v=Math.max(sp,4)+5.5+c.st.drib/100*1.5;
  this.kick(c,dx*v,dy*v,.6);c.kType='pass';c.kickT=.2;c.cool=.22;b.target=c;b.last=c;b.passT=this.time;c.bigT=1.2;this.ev('skill',{p:c,k:'big'},2);}
 laneRisk(c,tx,ty){const o=this.other(c.team),b=this.ball;const sx=b.x,sy=b.y,dx=tx-sx,dy=ty-sy,d=hyp(dx,dy)||1;const vb=clamp(9+d*.45,10,24)*.85;let risk=0;
  for(const r of o.pl){if(r.stun>0)continue;let u=((r.x-sx)*dx+(r.y-sy)*dy)/(d*d);u=clamp(u,0,1);const dd=hyp(r.x-(sx+dx*u),r.y-(sy+dy*u));const tb=u*d/vb,tr=Math.max(0,dd-.85)/((r.mse||7)*.9)+(dd<2?.1:.25);const mm=tb-tr;if(dd<1.05&&u*d<4)risk=1;else if(mm>-.2)risk=Math.max(risk,clamp(.45+mm*1.4,0,1));}return risk;}
 humanPass(c,thru,lob,power){c._latT=performance.now();c._latK='X';const iw=inputWorld(this);let dx=iw.x,dy=iw.y;if(hyp(dx,dy)<.3){dx=c.fx;dy=c.fy;}
  if(lob){const g=this.attG(c.team);if(hyp(g[0]-c.x,g[1]-c.y)<38){const tg=this.bestPass(c,true,true);if(tg){this.pass(c,tg.p,false,true,power);return;}}}
  // اختيار المستلم: الأقرب لاتجاه الجويستيك، بس مع حساب مين فاضي ومين خط التمرير ليه مقفول
  const a0=Math.atan2(dy,dx);let best=null,bs=1e9,bLob=false;const o=this.other(c.team);
  for(const q of c.team.pl){if(q===c||q.off)continue;const tx=q.x+q.vx*.3,ty=q.y+q.vy*.3,vx=tx-c.x,vy=ty-c.y,d=hyp(vx,vy);if(d<3||d>(lob?65:58))continue;const da=Math.abs(angDiff(Math.atan2(vy,vx),a0));if(da>1.05)continue;
   if(q.role==='GK'&&da>.35)continue;const rk=this.laneRisk(c,tx,ty);let recO=99;for(const r of o.pl)recO=Math.min(recO,hyp(r.x-tx,r.y-ty));
   let useLob=lob,risk=rk;if(!lob&&rk>.8&&d>22&&recO>4){useLob=true;risk=clamp((4-recO)/4,0,.5)+.3;}
   const s=da*15+(useLob?Math.abs(d-28)*.12:d*.22)+Math.max(0,d-28)*.35+risk*16+(recO<1.5?5:recO<2.5?2:0)+(useLob&&!lob?2:0);if(s<bs){bs=s;best=q;bLob=useLob;}}
  /* (v321 C) مساعد التمرير: لو الزميل اللي في اتجاه العصا خط التمرير ليه مقفول (خطر > 0.5)، بنختار زميل فاضي قريب من نفس الاتجاه (لحد ~43 درجة) بدل ما الكورة تروح للخصم */
  if(best&&!lob&&c.team.v321!==false){const rb=this.laneRisk(c,best.x+best.vx*.3,best.y+best.vy*.3);if(rb>.5){let alt=null,as=1e9;for(const q of c.team.pl){if(q===c||q.off||q.role==='GK'||q===best)continue;const tx=q.x+q.vx*.3,ty=q.y+q.vy*.3,vx=tx-c.x,vy=ty-c.y,d=hyp(vx,vy);if(d<4||d>40)continue;const da=Math.abs(angDiff(Math.atan2(vy,vx),a0));if(da>.75)continue;const rk2=this.laneRisk(c,tx,ty);if(rk2>.3)continue;const sc=da*12+rk2*10+d*.1;if(sc<as){as=sc;alt=q;}}if(alt){best=alt;bLob=false;}}}
  if(best&&bLob&&!lob){this.pass(c,best,false,true);return;}
  /* v212: لو مفيش زميل جوه مخروط اتجاه العصا، التمريرة بتروح لأقرب زميل (مش لاختيار الـAI اللي ممكن يبعت لحد بعيد عن اللى انت قصدته) */if(!best){let bd=1e9;for(const q of c.team.pl){if(q===c||q.off||q.role==='GK'&&c.role!=='GK')continue;const d=hyp(q.x-c.x,q.y-c.y);if(d>2.5&&d<bd){bd=d;best=q;}}}if(!best){const tg=this.bestPass(c,true);best=tg&&tg.p;}if(!best)return;const d=hyp(best.x-c.x,best.y-c.y);this.pass(c,best,thru,lob||(!thru&&d>34&&this.laneRisk(c,best.x,best.y)>.5),power);}
 switchCtl(){this.autoSwitch(true);}
 switchCtlOld(){const h=this.human;if(!h||h.lock||h.auto)return;const b=this.ball;let best=null,bd=1e9;for(const q of this.t[h.team].pl){if(q===h.ctrl||q.role==='GK')continue;const d=hyp(q.x-b.x,q.y-b.y);if(d<bd){bd=d;best=q;}}if(best){h.ctrl=best;h.charge=-1;}}
 /* ---------- PHYSICS ---------- */
 move(dt){const H2=2*this.halfLen;const bo=this.ball.owner;for(const p of this.all){/* (v146) حارس الموضع: موضع اللاعب (أو سرعته) كان بيطلع رقم مش منتهي (NaN/Infinity) من مكان أعلى في السيموليشن، والمحرك بعد كده بيطلع ماتريكس باظ فيرسم اللاعب في وضع الثبات بدل الأنيميشن (الدراعات بتفضل واقفة وبتختلف من لاعب للتاني). الحارس هنا قبل ما الموضع يتقدّم: لو أي واحد من x أو y أو vx أو vy مش منتهي، اللاعب يرجع لمركزه في التشكيلة بسرعة صفر، والعداد nanFix بيزيد وسط log كل 5 ثواني عشان نعرف الحالة نادرة ولا مستمرة. مفيش أي تغيير في أي فريم سليم. */if(!(isFinite(p.x)&&isFinite(p.y)&&isFinite(p.vx)&&isFinite(p.vy))){const fw=this.toW(p.team,clamp(p.bx,6,90),clamp(p.by,2.5,W-2.5));p.x=fw[0];p.y=fw[1];p.vx=0;p.vy=0;this.nanFix=(this.nanFix||0)+1;if(!this._nanLog||this.time-this._nanLog>=5){this._nanLog=this.time;try{console.log('[nanfix] '+this.nanFix+' @'+this.time.toFixed(1)+'s');}catch(e){}}}
   p.cool=Math.max(0,p.cool-dt);if(p.bigT>0)p.bigT-=dt;if(p.letT>0)p.letT-=dt;if(p.feintT>0)p.feintT-=dt;
   /* (v258) إصلاح تجمّد اللاعب: rcvA و _setT كانوا بينقصوا جوه dribble() — اللي بيشتغل لحامل الكورة بس. اللمسة التقيلة بتسيب الكورة من رجله
      (owner=null) فـ rcvA كان يفضل .45 للأبد، والرسم يفضل لازق على أول فريم من كليب الاستلام = اللاعب بيبان مهنج. دلوقتي بينقصوا لكل لاعب. */
   /* (v259) timers moved to update() */
  // لفّة بالكورة: لما حامل الكورة يغيّر اتجاهه فجأة لورا
  this.skillTick(p,dt,bo);this.skillAI(p,dt,bo);
  if(p.spinT>0)p.spinT-=dt;p.spinCd=Math.max(0,(p.spinCd||0)-dt);if(bo===p&&p.spinCd<=0&&this.phase==='play'&&!this.restartKind&&p.des){const dl=hyp(p.des[0],p.des[1]);if(dl>2.5&&(p.des[0]*p.fx+p.des[1]*p.fy)/dl<-.35){p.spinT=.55;p.spinCd=2.2;}}p.tcool=Math.max(0,p.tcool-dt);p.slideCd=Math.max(0,(p.slideCd||0)-dt);p.stun=Math.max(0,p.stun-dt);if(p.recT>0&&!(p.stun>0))p.recT-=dt;p.slide=Math.max(0,p.slide-dt);
   if(p.slide>0){p.vx*=Math.exp(-2.2*dt);p.vy*=Math.exp(-2.2*dt);if(this.phase==='play')this.slideCheck(p);}
   else if(p.stun>0){p.vx*=Math.exp(-6*dt);p.vy*=Math.exp(-6*dt);}
   else{let tx=0,ty=0;if(p.des){tx=p.des[0];ty=p.des[1];}else if(p.tgt){const dx=p.tgt[0]-p.x,dy=p.tgt[1]-p.y,d=hyp(dx,dy);if(d>.05){let s=p.spd;if(d<2.5&&!p.runThru)s*=d/2.5;tx=dx/d*s;ty=dy/d*s;}}p.runThru=false;
    const own=this.ball.owner===p;
    p.ix=tx;p.iy=ty;
    const ts=hyp(tx,ty);p._steer=0;
    // لفّة 180 حقيقية لما اللاعب يعكس اتجاهه وهو بيجري (من غير كورة)
    if(p.turnT>0)p.turnT-=dt;else if(!own&&p.role!=='GK'&&ts>3&&this.phase==='play'){const sp1=hyp(p.vx,p.vy);if(sp1>3.6&&(tx*p.vx+ty*p.vy)/(ts*sp1)<-.72)p.turnT=.5;}
    // وقفة المراقبة (jockey، للاعب البشري وهو داس ✕ أو R1): المدافع يفضل باصص للكورة وهو بيتحرك لورا/للجنب (رجليه بتعمل jogB/strafe)، بدل ما يلف ضهره. لو محتاج يجري أسرع من 5 م/ث يلف ويجري عادي
    const jk=p.jockT>0&&!own&&p.role!=='GK'&&ts<5&&!(p.windT>0)&&!p.tkL&&this.ball.owner&&this.ball.owner.team!==p.team;if(p.jockT>0)p.jockT-=dt;
    if(jk){const b2=this.ball,ta=Math.atan2(b2.y-p.y,b2.x-p.x),ca=Math.atan2(p.fy,p.fx),na=ca+clamp(angDiff(ta,ca),-10*dt,10*dt);p.fx=Math.cos(na);p.fy=Math.sin(na);p._steer=1;
     }
    else if(ts>.3&&p.role!=='GK'&&!(p.windT>0)&&!(own&&this.restartKind)){const sp0=hyp(p.vx,p.vy);let ta=Math.atan2(ty,tx);const ca=Math.atan2(p.fy,p.fx);/* v347: انسيابية: الجسم مايسبقش اتجاه الجري الفعلي بأكتر من ~35° لما يجري (3.5+ م/ث): بيلف مع قوس الحركة بدل ما يبص ناحية والجري ناحية تانية (انزلاق جانبي) */if(!window.__noFaceLead&&sp0>3.5&&!p.tkL&&!(p.slide>0)){const va=Math.atan2(p.vy,p.vx);const hc=this.human&&(p===this.human.ctrl||p===this.human.p2),fl=hc?.52:9;/* v351: اللاعب مايبصش بعيد عن اتجاه جريه بأكتر من ~30° (عمر) والـAI زى ما هو */ta=va+clamp(angDiff(ta,va),-fl,fl);}
     const hc=(this.human&&this.human.ctrl===p?1.35:1)*(p.recT>0?.6:1);/* v334: دوران أنعم في السرعة العالية: من 4 م/ث لحد 7 م/ث معدل الدوران ينزل لحد 0.62 (قوس بدل زاوية) */const smT=this.mv334===false?1:1-.38*clamp((sp0-4)/3,0,1);const rate0=(own?(sp0<2.5?13:Math.max(5.4,12-sp0*.7)):(sp0<2.5?22:Math.max(6.5,15.5-sp0*1.05)))*hc*(1+((p.st.agi||65)-65)/200)/*(final) أثر الرشاقة على سرعة اللف اتضاعف (±10%) */*(this.rain?.9:1)*smT*dt;const rate=this.mv334===false||sp0<3?rate0:Math.min(rate0,(6.6-.0*sp0)*dt);
     const na=ca+clamp(angDiff(ta,ca),-rate,rate);p.fx=Math.cos(na);p.fy=Math.sin(na);p._steer=1;const rem=Math.abs(angDiff(ta,na));
     const along=rem>1.6?Math.min(ts,this.mv334===false?1.2:Math.max(1.2,sp0*.55)):ts*Math.max(.25,Math.cos(rem));/* v334: انعطاف كبير: بيحتفظ بجزء من السرعة (قوس) بدل ما يقف */const lat=rem<.5?.35:0;
     tx=p.fx*along+(tx-p.fx*ts*Math.cos(rem))*lat;ty=p.fy*along+(ty-p.fy*ts*Math.cos(rem))*lat;}
    {const tsp=hyp(tx,ty),cap=p.mse*1.04;if(tsp>cap){tx*=cap/tsp;ty*=cap/tsp;}}
    /* v214 (وضع الواقعية فقط): البعيدين عن الكورة بيهرولوا. اللي بيضغط واللاعب بتاعك والحارس مش متأثرين */
    if(this.real&&p.role!=='GK'&&this.phase==='play'&&!own&&!(this.human&&(p===this.human.ctrl||p===this.human.p2))&&p!==p.team.chaser&&p!==p.team.second){const bb=this.ball,db=hyp(bb.x-p.x,bb.y-p.y);if(db>22&&hyp(tx,ty)>2.2){const kk=Math.max(.66,1-(db-22)*.011);tx*=kk;ty*=kk;}}
    const slowing=tx*p.vx+ty*p.vy<p.vx*p.vx+p.vy*p.vy-.5;const acc=ACC_K*(own?9.5:12)*(this.mv334===false||slowing?1:.72+.28*clamp(hyp(p.vx,p.vy)/3,0,1))*(slowing?(own&&ts>2&&tx*p.vx+ty*p.vy<0?1.85:1.5):1)*(1+((p.st.acc||65)-65)/150)/*(v358) أثر صفة التسارع اتوسّع شوية (من /200 لـ /150: زمن الوصول لـ 6 م/ث بقى ~0.46 ث لصفة 85 مقابل ~0.60 لصفة 45) */*(p.role==='GK'?1:(.84+.16*p.stam/100))/* (v358) التعب بيبطّئ التسارع كمان مش بس السرعة القصوى: لاعب بـ 30% لياقة بيسرّع ~11% أبطأ */*(this.human&&this.human.ctrl===p?1.4:1)*(p.recT>0?.4:1)*(this.rain?.88:1);let dvx=tx-p.vx,dvy=ty-p.vy;const m=hyp(dvx,dvy),lim=acc*dt;if(m>lim){dvx*=lim/m;dvy*=lim/m;}p.vx+=dvx;p.vy+=dvy;}
   if(!(p.slide>0)&&!(p.diveT>0)){const v=hyp(p.vx,p.vy),cap=(p.mse||p.ms)*1.08;if(v>cap){p.vx*=cap/v;p.vy*=cap/v;}}
   p.x+=p.vx*dt;p.y+=p.vy*dt;const sp=hyp(p.vx,p.vy);{p.fastT=sp>5?0:(p.fastT==null?9:p.fastT)+dt;p.stopCd=(p.stopCd||0)-dt;if(p.fastT<.75&&sp<1.1&&p.stopCd<=0&&!(p.stopT>0)&&this.ball.owner!==p&&!p.kickT&&p.role!=='GK'&&this.phase!=='replay'){p.stopT=.6;p.fastT=9;p.stopCd=7;}if(p.stopT>0){p.stopT-=dt;if(sp>2.4)p.stopT=Math.min(p.stopT,.12);}}p.anim+=sp*dt*6.283/strideLen(sp);p.animV=(p.animV||0)+sp*dt*6.283/strideLenV(sp);p.ampS=(p.ampS||0)+(Math.min(1,sp/7)-(p.ampS||0))*Math.min(1,dt*7);
   if(!this.demo&&this.phase==='play'){const f=sp/p.ms;p.stam=Math.max(0,p.stam-(.2+.95*f*f)*100/H2*(1.25-p.st.phys/200)*(p.role==='GK'?.2:1)*dt);if(sp<1.2)p.stam=Math.min(100,p.stam+28/H2*dt);}
   p.mse=p.ms*(.86+.14*p.stam/100)*(p.inj?.84:1);
   const wasDive=p.diveT>0,wasSlide=p.slide>0||p._sl,wasFall=p.stun>.4||p._fl;p._sl=p.slide>0;p._fl=p.stun>.4;
   p.gkParT=Math.max(0,(p.gkParT||0)-dt);p.gkStepT=Math.max(0,(p.gkStepT||0)-dt);
   p.kickT=Math.max(0,(p.kickT||0)-dt);p.throwT=Math.max(0,(p.throwT||0)-dt);p.diveT=Math.max(0,(p.diveT||0)-dt);
   // القومة الطبيعية بعد الارتماء أو الزحلقة أو الوقعة (بدل ما يقف فجأة أو يفضل نايم)
   if(p.upT>0)p.upT=Math.max(0,p.upT-dt);
   if(wasDive&&p.diveT<=0){p.rushOn=null;}if(wasDive&&p.diveT<=0&&!(p.diveH>1.3)){const sm=p.smT>0||p._smo;p.upClip=sm?'gkBlock':(p._dvL?'gkDiveL':'gkDiveR');p.upA=sm?.62:.6;p.upB=.9;p.upD=p.upT=.7;}
   if(wasSlide&&!(p.slide>0)){p.upClip='slide';p.upA=.66;p.upB=.95;p.upD=p.upT=.30;}
   if(wasFall&&!(p.stun>.4)&&p._fallen){if(p.fallK==='knock'&&p.fallV){/* (anim) القومة المناسبة للوقعة: من على بطنه أو من على ضهره */if((p.fallV==='fallB'||p.fallV==='shHit')){p.upClip='upB';p.upA=0;p.upB=1;p.upD=p.upT=1.4;}else{p.upClip='upF';p.upA=0;p.upB=1;p.upD=p.upT=2;}p.fallV=null;}else if(p.fallK==='knock'){p.upClip='layUp';p.upA=.12;p.upB=.98;p.upD=p.upT=1.15;}else{p.upClip='standup';p.upA=.08;p.upB=1;p.upD=p.upT=.8;}p._fallen=false;p.fallK=null;}if(p.protT>0)p.protT-=dt;if(p.injT>0)p.injT-=dt;if(p.missT>0)p.missT-=dt;p.catchT=Math.max(0,(p.catchT||0)-dt);if(p.gkHi>0)p.gkHi-=dt;p.puntT=Math.max(0,(p.puntT||0)-dt);p.jumpT=Math.max(0,(p.jumpT||0)-dt);
   if(p._steer){}else if(sp>.4&&!(this.ball.owner===p&&this.restartKind)){const ta=Math.atan2(p.vy,p.vx),ca=Math.atan2(p.fy,p.fx);const da=angDiff(ta,ca);const mx=(this.ball.owner===p?(sp<3?14:9):22)*dt;const na=ca+clamp(da,-mx,mx);p.fx=Math.cos(na);p.fy=Math.sin(na);}else if(this.ball.owner!==p){const bx=this.ball.x-p.x,by=this.ball.y-p.y,bd=hyp(bx,by)||1;p.fx+=(bx/bd-p.fx)*.1;p.fy+=(by/bd-p.fy)*.1;const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n;}
   p.x=clamp(p.x,-3,L+3);p.y=clamp(p.y,-3,W+3);if(p.role==='GK'&&this.ball.owner===p&&this.ball.inHands){const g=this.ownG(p.team);if(g[0]<1)p.x=clamp(p.x,.5,15.8);else p.x=clamp(p.x,L-15.8,L-.5);p.y=clamp(p.y,CY-19.6,CY+19.6);}}
  this.collide(dt);this.sep(.74,p=>p.slide>0||p.diveT>0);}
 // فصل الأجسام: دايرة نصف قطرها حوالي 39 سم لكل لاعب، بتزق اللاعيبة بهدوء عن بعض من غير ما يدخلوا في بعض
 /* (v259) Omar 14:05: after ball out / foul all players froze ~1s mid-stride. Cause: the restart phase ran no think/move, so everyone stayed on the last running pose.
    Now they decelerate to a natural stop in ~0.25s (26 m/s2) with the stride cycle advancing. */
 restTimers(p,dt){
   /* (v268) المؤقتات اللي كانت بتقف في الوقفات (الكورة بره/فاول): كانت بتسيب الحارس نايم بعد الارتماء واللاعب على أنيميشن لفّة/وقفة/نطّة/زحلقة لحد ما اللعب يرجع. دلوقتي بتكمّل وبتشغّل القومة زي اللعب العادي. */
   {if(p.stun>0)p.stun=Math.max(0,p.stun-dt);const wasDive=p.diveT>0,wasSlide=p.slide>0||p._sl,wasFall=p.stun>.4||p._fl;p._sl=p.slide>0;p._fl=p.stun>.4;
    for(const f of ['kickT','diveT','jumpT','turnT','stopT','slide','spinT','smT','upT','protT','injT','missT','gkHi','gkParT','gkStepT']){if(p[f]>0)p[f]=Math.max(0,p[f]-dt);}
    if(wasDive&&p.diveT<=0){p.rushOn=null;}if(wasDive&&p.diveT<=0&&!(p.diveH>1.3)){const sm=p.smT>0||p._smo;p.upClip=sm?'gkBlock':(p._dvL?'gkDiveL':'gkDiveR');p.upA=sm?.62:.6;p.upB=.9;p.upD=p.upT=.7;}
    if(wasSlide&&!(p.slide>0)){p.upClip='slide';p.upA=.66;p.upB=.95;p.upD=p.upT=.30;}
    if(wasFall&&!(p.stun>.4)&&p._fallen){if(p.fallK==='knock'&&p.fallV){/* (anim) القومة المناسبة للوقعة: من على بطنه أو من على ضهره */if((p.fallV==='fallB'||p.fallV==='shHit')){p.upClip='upB';p.upA=0;p.upB=1;p.upD=p.upT=1.4;}else{p.upClip='upF';p.upA=0;p.upB=1;p.upD=p.upT=2;}p.fallV=null;}else if(p.fallK==='knock'){p.upClip='layUp';p.upA=.12;p.upB=.98;p.upD=p.upT=1.15;}else{p.upClip='standup';p.upA=.08;p.upB=1;p.upD=p.upT=.8;}p._fallen=false;p.fallK=null;}}
}
 stopTick(dt){const b=this.ball,DEC=26,own=b.owner;
  for(const p of this.all){if(p.off)continue;const sp=hyp(p.vx,p.vy);
   if(sp>.08){const k=Math.max(0,sp-DEC*dt)/sp;p.vx*=k;p.vy*=k;p.x=clamp(p.x+p.vx*dt,-3,L+3);p.y=clamp(p.y+p.vy*dt,-3,W+3);p.anim+=sp*dt*6.283/strideLen(sp);}
   else{p.vx=0;p.vy=0;}
   this.restTimers(p,dt);}
  if(own&&(this.restartKind==='fk'||this.restartKind==='pen')){const o=this.other(own.team);
   for(const q of o.pl){if(q.role==='GK'||q.off||q.wall)continue;const dx=q.x-b.x,dy=q.y-b.y,d=hyp(dx,dy);if(d<9.15){const n=d>.01?d:1;q.x=b.x+dx/n*9.15;q.y=b.y+dy/n*9.15;}}}}
 sep(R0,keep){const a=this.all;for(let it=0;it<2;it++)for(let i=0;i<a.length;i++){const p=a[i];if(p.off)continue;for(let j=i+1;j<a.length;j++){const q=a[j];if(q.off)continue;const dx=q.x-p.x,dy=q.y-p.y;if(Math.abs(dx)>R0||Math.abs(dy)>R0)continue;const d=hyp(dx,dy);if(d>=R0)continue;
   const nx=d>1e-4?dx/d:1,ny=d>1e-4?dy/d:0,pen=(R0-d)*.5;const fp=keep&&keep(p)?0:1,fq=keep&&keep(q)?0:1;const s=fp+fq;if(!s)continue;p.x-=nx*pen*2*fp/s;p.y-=ny*pen*2*fp/s;q.x+=nx*pen*2*fq/s;q.y+=ny*pen*2*fq/s;}}}
 collide(dt){const a=this.all,b=this.ball,RAD=.78;for(let i=0;i<a.length;i++){const p=a[i];for(let j=i+1;j<a.length;j++){const q=a[j];const dx=q.x-p.x,dy=q.y-p.y;if(Math.abs(dx)>RAD||Math.abs(dy)>RAD)continue;const d=hyp(dx,dy);if(d>=RAD||d<1e-4)continue;
   const nx=dx/d,ny=dy/d,mp=72+p.st.phys*.25+(b.owner===p?0:4),mq=72+q.st.phys*.25+(b.owner===q?0:4),wp=mq/(mp+mq),wq=mp/(mp+mq),pen=RAD-d;
   const own0=b.owner===p?p:b.owner===q?q:null,ch0=own0===p?q:p;const charge=own0?Math.max(0,(ch0.vx*(own0.x-ch0.x)+ch0.vy*(own0.y-ch0.y))/d):0;
   p.x-=nx*pen*wp;p.y-=ny*pen*wp;q.x+=nx*pen*wq;q.y+=ny*pen*wq;const rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;
   if(rv<0){const im=-rv*.85;p.vx-=nx*im*wp;p.vy-=ny*im*wp;q.vx+=nx*im*wq;q.vy+=ny*im*wq;
    // (3A) التلامس بين حامل الكورة والخصم بيتحسم في shoulder(): من ورا / من قدام / كتف في كتف — كل واحد ليه قواعده
    if(this.phase==='play'&&!this.restartKind&&p.team!==q.team){const own=b.owner===p?p:b.owner===q?q:null;if(own&&!b.inHands&&own.role!=='GK'){const ch=own===p?q:p;if(!(ch.tcool>0)&&!(own.shT>this.time)&&!ch.tkL&&!(ch.slide>0)&&!(ch.stun>0)){if(this.shoulder(ch,own,charge)==='foul')return;}}}}}}}
 // ---- (3A) صراع الجسم مع حامل الكورة. cv = سرعة الاقتراب على خط التلامس (م/ث). بيرجع 'none' | 'held' | 'won' | 'foul'
 //  • من ورا: مش صراع قانوني — مافيش سرقة كورة أبداً. خبطة خفيفة = ولا حاجة (المدافع بيتصد)، دفعة قوية = فاول (احتماله بيزيد مع سرعة الدفعة)
 //  • من قدام (المدافع في طريقه): بلوك — الكورة ممكن ترتد لو كانت بينهم، زي الأول
 //  • من الجنب (كتف في كتف): يتحسم بالقوة البدنية + فرق السرعة والاندفاع + اللياقة + توازن المهاجم (المراوغة)، والكورة لازم تكون في مدى اللعب.
 //    الكسب = المهاجم بيتزق برّه خط جريه ويفقد لمسته والكورة بتكمل طريقها لوحدها (مش بتتنقل للمدافع) — اللي يوصلها الأول ياخدها.
 //    الخسارة = المدافع بيرتد ويتأخر لحظة. الاتنين بياخدوا ميلة جسم بالكتف (shC) بتترسم في skel.js
 /* (v360) فاول الجسم لازم يبان إنه لمس: مسافة التصادم 0.78 م بين المراكز والجسم المرسوم بيسيب فراغ ~30 سم بين الاتنين، فالفاول كان بيتصفّر
    (خصوصاً وانت واقف بتحضّر شوطة R2) والمدافع باين إنه مالمسكش. دلوقتي لحظة الصفارة المدافع بيتقدّم لحد ما يلزق فيك (0.46 م بين المراكز = جسم في جسم)
    فاللي بيتشاف هو الزقة اللي اتصفّر عليها. نسبة الفاولات زي ما هي */
 bodyFoul(ch,own,beh,cv,sh){if(!window.__oldBodyFoul){const dx=ch.x-own.x,dy=ch.y-own.y,d=hyp(dx,dy);if(d>.46){ch.x=own.x+dx/d*.46;ch.y=own.y+dy/d*.46;}ch.fx=-dx/(d||1);ch.fy=-dy/(d||1);}this._shF=sh;this.foul(ch,own,false,beh,cv);return'foul';}
 shoulder(ch,own,cv){const b=this.ball,dx=ch.x-own.x,dy=ch.y-own.y,d=hyp(dx,dy)||1,nx=dx/d,ny=dy/d,cs=nx*own.fx+ny*own.fy,hc=!!(this.human&&this.human.ctrl===ch);
  const oS=hyp(own.vx,own.vy),cS=hyp(ch.vx,ch.vy),bx=b.x-own.x,by=b.y-own.y,bD=hyp(bx,by),same=(own.fx*ny-own.fy*nx)*(own.fx*by-own.fy*bx)>0;
  if(cs<-.3){if(cv<1.6)return'none';own.shT=this.time+.6;
   if(Math.random()<(hc?(cv>4?.1:0):clamp((cv-2)*.16,0,.45)))return this.bodyFoul(ch,own,true,cv,0);
   this.shVis(ch,own,.45);ch.vx*=.7;ch.vy*=.7;return'none';}
  if(cs>.5){if(cv<1.6)return'none';own.shT=this.time+.6;
   if(cv>4.2&&Math.random()<(hc?0:.14))return this.bodyFoul(ch,own,false,cv,1);
   const pr=clamp(.12+(ch.st.phys-own.st.phys)/130+(cv-1.6)*.07+(bD>.7?.12:0),.03,.55);
   if(Math.random()<pr){own.stats.lost++;ch.stats.tk++;b.owner=null;b.last=ch;b.passFrom=null;b.vx=own.vx*.5-nx*R(1,3)+R(-1.5,1.5);b.vy=own.vy*.5-ny*R(1,3)+R(-1.5,1.5);own.stun=.3;ch.tcool=.5;SFX.kick(.25);this.shVis(ch,own,.7);if(this.human&&ch.team.idx===this.human.team)this.ev('tackle',{p:ch},8);return'won';}
   return'none';}
  // ضغط كتف في كتف مستمر (الاتنين جنب بعض وسرعة الاقتراب صغيرة لأن التصادم بيلغيها كل فريم): بعد 0.18 ث تلامس متواصل بيتحسم كصراع
  if(cv<.8){if(ch.shP===own&&this.time-ch.shL<.06)ch.shD=(ch.shD||0)+this.time-ch.shL;else ch.shD=0;ch.shP=own;ch.shL=this.time;if(ch.shD<.18)return'none';ch.shD=0;cv=.9;}
  if(bD>1.4){own.shT=this.time+.4;this.shVis(ch,own,.4);return'none';}
  own.shT=this.time+.6;
  if(cv>3.6&&Math.random()<(hc?.08:.22))return this.bodyFoul(ch,own,false,cv,1);
  const par=oS>.5&&cS>.5?(own.vx*ch.vx+own.vy*ch.vy)/(oS*cS):0;
  const balance=clamp((ch.st.bal-own.st.bal)/180,-.22,.22),stamina=(ch.stam-own.stam)/420,pace=clamp(cS-oS,-2,2)*.045,impact=Math.min(cv,3)*.045;const s=(ch.st.str-own.st.str)/110*.9+pace+impact+stamina+balance+(same?.08:-.12)+(par>.5?.04:0);
  const pw=clamp(.3+s,.06,.7);this.shVis(ch,own,Math.min(1,.5+cv*.2));
  if(Math.random()<pw){own.stats.lost++;ch.stats.tk++;b.owner=null;b.last=ch;b.passFrom=null;b.target=null;b.vx=own.vx*.9+R(-.4,.4);b.vy=own.vy*.9+R(-.4,.4);
   own.vx-=nx*1.3;own.vy-=ny*1.3;own.stun=.28;ch.tcool=.4;SFX.kick(.2);if(this.human&&ch.team.idx===this.human.team)this.ev('tackle',{p:ch},8);return'won';}
  ch.vx+=nx*1.1;ch.vy+=ny*1.1;ch.tcool=.25;return'held';}
 // ميلة الكتف المرئية: s = ناحية التلامس بالنسبة لشمال اللاعب (+1 شمال / -1 يمين)، k = شدتها
 shVis(ch,own,k){const t=this.time,sd=(a,o)=>Math.sign((o.x-a.x)*-a.fy+(o.y-a.y)*a.fx)||1;ch.shC={t,s:sd(ch,own),k};own.shC={t,s:sd(own,ch),k:k*.75};}
 // المراوغة: الكورة بتمشي مع اللاعب على إيقاع خطوته — بتتقدّم لما الرجل تلمسها وترجع لحد ما اللمسة الجاية، وبتلف معاه بتأخير بسيط على قد مهارته
 dribble(o,dt){const b=this.ball;const sp=hyp(o.vx,o.vy),dribStat=clamp(Number.isFinite(o.st&&o.st.drib)?o.st.drib:60,0,100),agiStat=clamp(Number.isFinite(o.st&&o.st.agi)?o.st.agi:60,0,100),ctl=dribStat/100;/* V43: مهارة المراوغة والرشاقة تحسّنان تدوير الكرة والكبح عند تغيير الاتجاه بقدر محدود */const turnSkill=clamp((dribStat-55)/44,0,1)*.38+clamp((agiStat-55)/44,0,1)*.22,turnCap=3.5+turnSkill;if(b.z>.35){if(o.rcvAir>0&&b.owner===o){o.rcvAir-=dt;const k=Math.min(1,dt*(6+ctl*6));b.vx+=(o.vx*1.02+o.fx*.7-b.vx)*k;b.vy+=(o.vy*1.02+o.fy*.7-b.vy)*k;}return;}o.rcvAir=0;
  if(o.bdx==null||o.bdOwn!==b.passT+'|'+o.i){o.bdOwn=b.passT+'|'+o.i;o.ownAge=0;const rx=b.x-o.x,ry=b.y-o.y,rd=hyp(rx,ry);if(rd>.15){o.bdx=rx/rd;o.bdy=ry/rd;}else{o.bdx=o.fx;o.bdy=o.fy;}o.boff=Math.min(rd,1.6);}
  // ---- مراوغة باللمسات: الكورة بتتلمس فعلاً لما الجزمة اليمين (أو الشمال في الجري البطيء) تيجي قدّام في الأنيميشن،
  // وبين اللمستين بتتدحرج قدّام وترجع للرجل في اللمسة اللي بعدها (منحنى مكافئ مربوط بمرحلة الخطوة)
  let wx=o.fx,wy=o.fy;if(sp>.6){wx=o.vx/sp*.7+o.fx*.3;wy=o.vy/sp*.7+o.fy*.3;const n=hyp(wx,wy)||1;wx/=n;wy/=n;}
  const ua=(o.anim||0)/(2*Math.PI),u=((ua%1)+1)%1;
  if(o.dHi==null)o.dHi=sp>5.2;else if(o.dHi&&sp<4.8)o.dHi=false;else if(!o.dHi&&sp>5.2)o.dHi=true;
  const two=sp<3.2&&!o.dHi,uT=o.dHi?.42:.05,toeF=o.dHi?.47:.32;
  let ph=((u-uT)%1+1)%1;let side=-1;if(two&&ph>=.5){ph-=.5;side=1;}const per=two?.5:1,phi=ph/per;
  const near=phi<.18||phi>.9;const rate=(near?9+ctl*8:1.2+ctl*1.5)*(sp<2?2:1)*dt;
  const ca=Math.atan2(o.bdy,o.bdx),ta=Math.atan2(wy,wx),ad=angDiff(ta,ca),rt=Math.min(rate,turnCap*dt/Math.max(.25,o.boff||.4)),na=ca+clamp(ad,-rt,rt);o.bdx=Math.cos(na);o.bdy=Math.sin(na);if(Math.abs(ad)>1.7&&sp>2){const turnBrake=2.5-turnSkill*.48,k=1-Math.min(1,dt*turnBrake);o.vx*=k;o.vy*=k;}/* (v285) استلام كورة جاية من ورا: الكورة كانت بتلف حوالين رجل اللاعب لحد 13 راديان/ث (نص لفة في ربع ثانية، ~6 م/ث) فتبان إنها نطّت لقدّامه. دلوقتي سرعة اللف حوالين الرجل ≤3.5 م/ث، واللاعب بيهدّي شوية لحد ما يجيبها قدّامه. في 6 ماتشات: قفزات الكورة >15 سم/فريم 779→149، >30 سم 17→0، والتمريرات المقطوعة 94→88 */
  let fwd,lat;
  if(sp<1.2){fwd=.38;lat=0;}
  else{const r0=toeF+.13,Lpk=r0+.12+Math.min(sp,9)*.09*(1.35-ctl*.55);o.ownAge=(o.ownAge==null?9:o.ownAge)+dt;const tf=1-.5*Math.min(1,Math.max(0,(o.ownAge-.15)/.6));/* (v284) اللمسة الأقرب بتتدرّج بعد الاستلام: كانت بتشد الكورة لورا لحظة السيطرة */fwd=r0+(Lpk-r0)*tf*4*phi*(1-phi);/* (v281) لمسة أقرب: منحنى اللمسة نص الطول */lat=(two?side*.09:-.1)*(1-phi*.6);
   const bl=Math.min(1,(sp-1.2)/1);fwd=.38+(fwd-.38)*bl;lat*=bl;}
  if(o.boffKick>0){o.boffKick-=dt;fwd+=o.boffAdd*Math.min(1,o.boffKick/.35);}/* (v258) زقّة الكورة قدّام بعد المهارة الفردية */
  o.boff=fwd;const tx=o.x+o.bdx*fwd-o.bdy*lat,ty=o.y+o.bdy*fwd+o.bdx*lat;
  /* (v258) rcvA و _setT اتنقلوا لـ move() عشان ينقصوا لكل اللاعبين مش لحامل الكورة بس */
  const pPh=o._lph==null?phi:o._lph;o._lph=phi;
  /* (v358) لمسات حرة وقت الجري (سرعة ≥ 3.4 م/ث): الكورة مش ملزوقة للرجل — اللمسة بتدفعها قدّام لحظة ما الجزمة
     بتيجي قدّام في دورة الخطوة (نفس phi)، وبين اللمستين بتتدحرج حرة باحتكاك الأرض (التكامل والفرملة بيكملوا في
     flightAdvance بعد الرجوع من هنا). مسافة الدفعة على قد التحكم (drib أعلى = لمسة أقرب) والسرعة. اللاعب البشري
     يقدر يلمس بدري لو عكس اتجاهه والكورة في المتناول عشان إحساس التحكم ما يتأثرش، وفيه توجيه خفيف بين اللمستين
     وهي قريبة. لو الكورة بعدت عن 1.6 م بتفلت سايبة (زي اللمسة التقيلة). __noDrib2 يرجّع الوضع اللزق القديم. */
  const d2=window.__drib2===true&&sp>=3.4&&b.z<=.05&&!(o.rcvT>0)&&!(o.skT>0)&&!(o.spinT>0)&&!(o.feintT>0)&&!(o.boffKick>0)&&!(o.windT>0)&&!o.pend;/* (v358 fix) وقت تجهيز التسديدة/التمريرة (windT/pend) الكورة ترجع للرجل — من غير كده التجهيزة كانت بتتلغي 40% من المرات لأن الكورة بتكمل تدحرج بعيد عن المدى */
  if(d2){
   const hu=!!(this.human&&this.human.ctrl===o),dxB=b.x-o.x,dyB=b.y-o.y,distB=hyp(dxB,dyB);
   if(o.d2&&distB>1.9){o.d2=false;o.bdx=null;b.owner=null;b.last=o;b.target=null;o.cool=.2;o.heavyT=this.time;return;}
   const TT=strideLen(Math.max(sp,3.4))/Math.max(sp,1),wrap=sp>1.4&&phi<pPh-.5;
   const bv=hyp(b.vx,b.vy),ahead=(dxB*wx+dyB*wy)>0;
   const early=hu&&o.d2&&((distB<1.8&&(b.vx*wx+b.vy*wy)<.4*Math.max(bv,.3))||(ahead&&distB>1.4));/* (v358) البشري يلمس بدري: لو لَفّ والكورة مش في اتجاهه، أو الكورة بتسبقه وقربت تفلت — مفيش لحظة يحس فيها إن الكورة سابته *//* (v358) اللمسة البدريه للبشري بمدى أوسع (1.45 م): اللفة الحادة وقت الجري تلمس الكورة بدري بدل ما تفلت */
   if(wrap||early){
    if(distB<=.8+ctl*.3){
     const g=clamp(sp*.16,.5,1.25)*(1.15-ctl*.45)*(hu?.82:1)/* (v358) لمسات اللاعب البشري أقرب 18%: إحساس التحكم أولاً */,a=.3+.4*sp,dv=Math.min((g+.5*a*TT*TT)/TT,3),an=Math.atan2(wy,wx)+R(-1,1)*(1-ctl)*.14;
     b.vx=o.vx+Math.cos(an)*(dv+sp*.04);b.vy=o.vy+Math.sin(an)*(dv+sp*.04);b.vz=0;o.d2=true;}
    if(wrap){o.touchA=.16;/* V68: visual marker alternates feet each full stride at running speed; two-foot slow dribble keeps the core side marker. This marker is consumed only by visual rig layers. */o.touchSide=two?side:((Math.floor(ua)&1)?1:-1);SFX.kick&&sp>5&&Math.random()<.35&&SFX.kick(.05);}}
   if(o.d2&&(dxB*wx+dyB*wy)<0&&distB>1.1)o.d2=false;/* (v358) الكورة وقعت ورا اللاعب وهو بيجري: يرجع للوضع اللزق يجيبها من غير ما تفلت */
   if(o.d2){
    if(distB<(hu?1.1:.8)&&bv>.2){const cur=Math.atan2(b.vy,b.vx),want=Math.atan2(wy,wx),rt=(hu?3.4:1.5)*dt,na=cur+clamp(angDiff(want,cur),-rt,rt);b.vx=Math.cos(na)*bv;b.vy=Math.sin(na)*bv;}
    o.boff=distB;if(distB>.1){o.bdx=dxB/distB;o.bdy=dyB/distB;}
    return;}}
  o.d2=false;
  /* (recovery) بعد الاستلام (أول 0.3 ث) الكورة بتتبع نقطة الرجل بزنبرك متخمّد حرجاً (من غير ما تعدّي النقطة وترجع): السرعة كانت بتتشد لسرعة "توصّل النقطة في فريم واحد"
     بعامل 3→16/ث = زنبرك ضعيف التخميد، فبعد اللمسة الأولى الكورة بتتشد للرجل وتعدّيها وترجع لقدّام (رايح جاي 2–3 مرات في 0.4 ث). دلوقتي في الفترة دي:
     عجلة = −2ω·(السرعة النسبية) − ω²·(البعد عن النقطة)، ω من 12 لـ 25 (اللمسة الأولى بتمتص الكورة براحة). المراوغة العادية بعد كده زي ما هي (إيقاع اللمسات والتدخلات عليها
     متظبطة عليها: لما اتغيّرت هي كمان، فاولات تدخلات اللاعب في السيناريوهات نزلت من 33 لـ 11) */
  // Ground control blends into normal dribbling after 240ms; preserve the longer aerial settling window.
  if(o.rcvT>0){o.rcvT-=dt;const w=12+13*(1-Math.max(0,o.rcvT)/(b.z<=.25?.24:.3)),ex=b.x-tx,ey=b.y-ty;let wx=b.vx-o.vx,wy=b.vy-o.vy;wx+=(-2*w*wx-w*w*ex)*dt;wy+=(-2*w*wy-w*w*ey)*dt;b.vx=o.vx+wx;b.vy=o.vy+wy;}
  else{const nvx=(tx-b.x)/Math.max(dt,1e-3),nvy=(ty-b.y)/Math.max(dt,1e-3),k=Math.min(1,dt*16);b.vx+=(nvx-b.vx)*k;b.vy+=(nvy-b.vy)*k;}
  /* (recovery) الكورة النازلة من فوق (صدر/راس) بتكمل نزولها بالجاذبية لحد الأرض والرجل بتتحكم فيها بالعرض بس: قبل كده أول ما ارتفاعها يقل عن 35 سم كانت بتتحط على الأرض
     في فريم واحد (قفزة 25 سم لتحت في كل استلام عالي، 30 من 30 في السيناريوهات) */
  if(b.z>.02){b.vz=Math.min(b.vz,0);}else{b.vz=0;b.z=0;}
  if(sp>1.4&&phi<pPh-.5){o.touchA=.16;/* V68: visual marker alternates feet each full stride at running speed; two-foot slow dribble keeps the core side marker. This marker is consumed only by visual rig layers. */o.touchSide=two?side:((Math.floor(ua)&1)?1:-1);SFX.kick&&sp>5&&Math.random()<.35&&SFX.kick(.05);}}
 ballSim(dt){const b=this.ball;b.px=b.x;b.py=b.y;b.pz=b.z;
  if(b.owner&&b.inHands){const o=b.owner,hx=o.x+o.fx*.4,hy=o.y+o.fy*.4;
   /* (recovery) المسكة: الكورة بتتسحب من مكان التلامس لإيد الحارس على مدار حركة المسك (أول 70% من 0.35 ث) بدل ما تتنقل لصدره في فريم واحد
      (قبل كده الكورة كانت بتقفز 0.2–0.4 م — لحد 2 م — لحظة المسك، فالتصدي كان باين إنه حصل قبل ما الكورة توصل للإيد) */
   const cf=b.catchFrom;if(cf&&o.catchT>0){const u=Math.min(1,(1-o.catchT/.35)/.7),e=1-(1-u)*(1-u);b.x=cf[0]+(hx-cf[0])*e;b.y=cf[1]+(hy-cf[1])*e;b.z=cf[2]+(1.14-cf[2])*e;}
   else{b.catchFrom=null;b.x=hx;b.y=hy;b.z=1.14;}b.vx=o.vx;b.vy=o.vy;b.vz=0;return;}
  if(b.owner&&!this.restartKind&&this.phase==='play'&&!(b.owner.hold>0)){this.dribble(b.owner,dt);}
  else if(b.owner){const o=b.owner,sp=hyp(o.vx,o.vy);if(this.restartKind==='throw'&&o.hold!==undefined){b.x=o.x+o.fx*.05;b.y=o.y+o.fy*.05;b.z=2.05;b.vx=b.vy=b.vz=0;return;}const off=.5+(sp>1?(.18+(sp>7.5?.2:0))*Math.sin(o.anim*1.1):0);let tx=o.x+o.fx*off,ty=o.y+o.fy*off;if(o.windT>0){const w=1-Math.min(1,o.windT/(o.windD||.1));tx=o.x+o.fx*(.5-.14*w)-o.fy*.1*w;ty=o.y+o.fy*(.5-.14*w)+o.fx*.1*w;}if(o.ctrlT>0){o.ctrlT-=dt;const a=Math.min(1,dt*16);b.x+=(tx-b.x)*a;b.y+=(ty-b.y)*a;}else{b.x=tx;b.y=ty;}b.z=0;b.vx=o.vx;b.vy=o.vy;b.vz=0;b.spin+=sp*dt*3;return;}
  flightForces(b,dt);
  // منطقة الاستلام: لما الكورة تقرب من رجل اللاعب المستلم، سرعتها بتهدى بمرونة بدل ما تلزق فجأة
  if(!b.owner&&b.target&&b.z<.45&&this.phase==='play'){const p=b.target,fx=p.x+p.fx*.32,fy=p.y+p.fy*.32,dx=fx-b.x,dy=fy-b.y,d=hyp(dx,dy);const rvx=b.vx-p.vx,rvy=b.vy-p.vy,rv=hyp(rvx,rvy);
   /* (recovery) الفرملة بتتحسب من سرعة الكورة على الأرض مش السرعة النسبية: من v131 A1 المستلم بيجري ناحية الكورة، فالسرعة النسبية كانت بتكبر والكورة كانت بتفرمل
      لوحدها قبل ما توصل (من 7 لـ 2.3 م/ث في 0.3 ث وهي لسه على بعد 4 م) — شكلها بيقف قدّام اللاعب من غير لمسة */
   if(d<2.2&&rv>.5&&(rvx*dx+rvy*dy)>0){const want=1.2+d*3.2+p.st.drib/100*.8,gv=hyp(b.vx,b.vy);if(gv>want){const k=Math.min(1,dt*(3+7*(1-d/2.2)));const sc=1-(1-want/gv)*k;b.vx*=sc;b.vy*=sc;}
    const st=Math.min(1,dt*2.5*(1-d/2.2));b.vx+=(dx/d*Math.max(rv,1.5)-rvx)*st*.25;b.vy+=(dy/d*Math.max(rv,1.5)-rvy)*st*.25;}}
  flightAdvance(b,dt,this.rain,true);
  this.woodHit(b);
  if(this.phase==='goal'){if(b.x<-1.8){b.x=-1.8;b.vx=0;}if(b.x>L+1.8){b.x=L+1.8;b.vx=0;}if(b.z>GH-.1){b.z=GH-.1;b.vz=0;}if(Math.abs(b.y-CY)>GW/2-.2&&(b.x<0||b.x>L)){b.y=CY+Math.sign(b.y-CY)*(GW/2-.2);b.vy=0;}}}
 /* (recovery) ارتداد الكورة من إيد/جسم الحارس: الكورة بتنعكس على سطح التلامس — الجسم (palm=0) سطحه في وش الكورة فبترتد لورا، كف الإيد في الإبعاد (palm=1) مايل لبرّه
    فبتطلع للجنب بعيد عن نص المرمى. e = معامل الارتداد، kt = اللي بيفضل من المركبة المماسية. قبل كده اتجاه الكورة بعد الصدّة كان عشوائي ومش مربوط باتجاه التسديدة ولا مكانها */
 gkDeflect(p,e,kt,palm){const b=this.ball,v=hyp(b.vx,b.vy)||1,ux=b.vx/v,uy=b.vy/v;let nx=-ux,ny=-uy;this.contactMark(p);if(v>18){p.gkParT=.36;p.gkParZ=b.z;}
  if(palm){let side=Math.sign((b.y-p.y)||(b.y-CY)||(p.diveDir||1));if(Math.abs(b.y-p.y)<.15)side=Math.sign(b.y-CY)||side;const px=-uy*side*Math.sign(ux||1)*0,py=side;nx+=0*px;ny+=py*.7;const n=hyp(nx,ny)||1;nx/=n;ny/=n;}
  else{/* (v178) الإبعاد مابيرجعش في خط التسديدة على رجل المهاجم: بيتحول لجنب بعيد عن نص المرمى (زي الحارس اللي بيصد بالجسم) */const sd=Math.sign((b.y-p.y)||(b.y-CY)||(p.diveDir||1)),a0=R(.55,1.0);let bn=null,bv=-9;for(const a of [a0,-a0]){const c=Math.cos(a),s2=Math.sin(a),ty=nx*s2+ny*c;if(ty*sd>bv){bv=ty*sd;bn=[nx*c-ny*s2,ty];}}nx=bn[0];ny=bn[1];}
  const vn=b.vx*nx+b.vy*ny;if(vn<0){const tx=b.vx-vn*nx,ty=b.vy-vn*ny;b.vx=tx*kt-e*vn*nx;b.vy=ty*kt-e*vn*ny;}
  b.vz=b.z>1.2?R(.3,2.2):R(.4,2)*(v>15?1:.6);b.sw=0;b.tw=0;b.cx=b.cy=0;}
 gkReach(p){const b=this.ball;if(p.diveT>0){const e=.75-p.diveT;
  // (v131 D1) مدى الارتماء على قد إيد الحارس في الأنيميشن فعلاً (اتقاس من الهيكل في كل الارتماءات): الإيد بتبعد 0.4–0.8 م عن الجسم
  // وبتوصل أقصاها بعد ~0.15 ث وبعد 0.45 ث بتنزل مع الوقعة. قبل كده النموذج كان بيدّي 1.06 م بالعرض وارتفاع ثابت لحد ما الارتماءة تخلص،
  // فـ13% من لمسات الحارس كانت والإيد المرسومة أبعد من 0.6 م عن الكورة
  const fall=e>.45?Math.max(.4,1-(e-.45)/.3):1,ext=Math.min(1,e/.15)*.45*fall;const hx=p.x,hy=p.y+p.diveDir*ext;
  return{hx,hy,d:segDist(b.x,b.y,p.x,p.y,hx,hy),r:b.shot&&b.shot.d<12&&!b.shot.pen?.15:b.shot&&b.shot.d<16.5&&!b.shot.pen?.2:b.shot&&!b.shot.pen?.26:.5/* (v320) من أقل من 12 م مدى لمسة الحارس أصغر شوية */,z:clamp((p.diveH==null?1.2:p.diveH)+.45-(e>.45?(e-.45)*2:0),.6,2.4)};}/* (v131 D1) واقف: كورة عالية (>1.6 م) والحارس مش رافع إيده (gkHi) مداها 0.45 م بس وأقصى ارتفاع 2.1 م */const up=p.gkHi>0||p.catchT>0;return{hx:p.x,hy:p.y,up,d:hyp(p.x-b.x,p.y-b.y),r:b.z>1.6&&!up?.45:(b.shot&&b.shot.d<12&&!b.shot.pen?.52:.68)/* (v320) واقف وتسديدة من أقل من 12 م: مدى أصغر */,z:up?2.45:2.1};}
 /* (contact) القفز للرأسية قبل ما الكورة توصل: كل خطوة، لكل لاعب في الملعب، بنتوقع إمتى الكورة هتعدّي أقرب نقطة منه (حركة نسبية، مسار مقذوف) وعلى أي ارتفاع.
    لو هتعدّي في أقل من 0.7 م منه بعد 0.2–0.3 ث وعلى ارتفاع راس (1.55–2.6 م)، أقرب لاعب من كل فريق بيبدأ يقفز دلوقتي بحيث أعلى نقطة للراس (0.25 ث بعد بداية
    القفزة) تيجي مع وصول الكورة. قبل كده القفزة كانت بتبدأ لحظة اللمسة نفسها، فالراس كانت لسه تحت والكورة خلاص راحت (الراس كانت على بعد 1.1–1.2 م من الكورة) */
 hdrPrep(){const b=this.ball;if(b.owner||this.phase!=='play'||this.restartKind||(b.z<.6&&b.vz<=0))return;const sp=hyp(b.vx,b.vy);if(sp<3)return;
  for(const t of this.t){let best=null,bd=HP_D,bz=0,btc=0,bst=false;for(const p of t.pl){if(p.role==='GK'||p.cool>0||p.stun>0||p.slide>0||p.jumpT>0||p.wallP||p.diveT>0)continue;
    const rx=b.x-p.x,ry=b.y-p.y,vx=b.vx-p.vx,vy=b.vy-p.vy,v2=vx*vx+vy*vy;if(v2<1)continue;const tc=-(rx*vx+ry*vy)/v2;if(tc<.06||tc>HP_T1)continue;
    const dm=hyp(rx+vx*tc,ry+vy*tc),zc=b.z+b.vz*tc-4.9*tc*tc;if(dm>=bd)continue;
    // قفزة: الكورة هتوصل على ارتفاع 1.6–2.6 م بعد 0.15–0.35 ث. رأسية من غير قفزة: 1.3–1.6 م بعد 0.06–0.2 ث (مش لكورة زميل تحت 1.55 م: دي بتتاخد بالصدر)
    const mine=b.target===p||(b.last&&b.last.team===p.team&&!b.shot);
    if(zc>=1.6&&zc<2.6&&tc>=HP_T0){bd=dm;best=p;bz=zc;btc=tc;bst=false;}else if(zc>=1.3&&zc<1.6&&tc<=.2&&!(mine&&zc<1.55)&&dm<.75){/* من غير قفزة: كل اللي الكورة هتعدّي جنب راسه بيجهّز (الأقرب هو اللي هيلعبها) */p.hdrHit=false;p.hdrStand=true;p.jumpT=.22;p.hdrClip='headS';p.hdrTc=tc;p.hdrHi=false;p.hdrPk=zc;p.hdrPt=[b.x+b.vx*tc,b.y+b.vy*tc,zc];}}
   if(best){best.hdrHit=false;best.hdrStand=false;best.jumpT=.45;best.hdrClip=bz>1.97?'headJ':bz>1.9?'head2':bz>1.72?'headP':'head';best.hdrTc=btc;best.hdrHi=bz>1.97;best.hdrPk=bz;
    best.hdrPt=[b.x+b.vx*btc,b.y+b.vy*btc,bz];}}}
 // ارتفاع راس اللاعب دلوقتي (نفس منحنيات حركات الرأسية في skel.js: الراس بتبدأ 1.5 م وأعلى نقطة 0.25 ث بعد بداية القفزة: head 1.67، head2 1.94، headJ 2.10)
 headZ(p){if(!(p.jumpT>0)||p.hdrStand)return 1.58;const e=.45-p.jumpT;if(p.hdrClip==='headP'){/* headP: أعلى نقطة للراس 1.83 م لحظة اللمسة المتوقعة (hdrTc) */const tc=p.hdrTc||.25;return 1.5+.33*Math.max(0,Math.sin(Math.PI*.5*Math.min(2,e/tc)));}const pk=p.hdrClip==='headJ'?2.1:p.hdrClip==='head2'?1.94:1.67;return 1.5+(pk-1.5)*Math.max(0,Math.sin(Math.PI*Math.min(1,e/.5)));}
 rushContact(p,c){if(!this.inArea(p.team,this.ball.x,this.ball.y))return false;const b=this.ball,r=this.gkReach(p);if(b.z>.85||r.d>=r.r)return false;
  this.contactMark(p);p.tcool=.6;const dAtt=hyp(c.x-b.x,c.y-b.y),exposed=dAtt>.6,cs=hyp(c.vx,c.vy);const ch=clamp(.5+p.st.gk/220-c.st.drib/300+(exposed?.22:0)+(r.d<dAtt?.18:0)+(cs>6.5?.06:0),.25,.95);
  if(Math.random()<ch){c.stun=.4;c.stats.lost++;this.holdBall(p);p.hold=R(.8,1.3);SFX.ooh();this.ev('save',{p,sh:c,rush:true,caught:true});}
  else{c.stats.lost++;b.owner=null;b.last=p;b.passFrom=null;const g=this.ownG(p.team),dx=b.x-g[0],dy=b.y-CY,d=hyp(dx,dy)||1;b.vx=dx/d*R(3,6);b.vy=dy/d*R(3,6);b.vz=R(0,1.2);p.cool=.45;c.stun=.2;SFX.kick(.4);}
  return true;}
 aerialReach(p){return 2.0+(p.jumpT>0?.45*Math.sin(Math.PI*clamp(1-p.jumpT/.45,0,1)):0);}
 contacts(){if(this.walk)return;const b=this.ball;if(b.x<-BR||b.x>L+BR||b.y<-BR||b.y>W+BR)return;/* اللعب بيقف أول ما الكورة تعدّي الخط كلها — مفيش لمسة متأخرة تلغي هدف او ركنية */if(b.owner||b.z<.4)b.hdrN=0;if(b.owner){const o=b.owner;if(b.inHands||this.restartKind||this.phase!=='play')return;for(const p of this.other(o.team).pl){if(p.role==='GK'&&p.rushOn===o&&p.diveT>0&&this.rushContact(p,o))return;}const od=hyp(b.x-o.x,b.y-o.y);const dfx=this.other(o.team).difficulty||DIFFICULTY.normal;if(od<1+(1-Math.min(1,dfx.tw))*.8||b.z>.8)return;let st=null,sd=.45*dfx.tw;/* v213: سهل = مدى القطع أقصر */for(const p of this.other(o.team).pl){if(p.cool>0||p.stun>0||p.role==='GK'&&b.inHands)continue;const d=hyp(p.x-b.x,p.y-b.y);if(d<sd&&d<od-.15){sd=d;st=p;}}if(st&&this.phys){/* v216: التقاط الكورة من حامل الكورة محتاج تلامس ثابت 0.1 ث، مش لحظي */if(st.pnd!==o||this.time-(st.pndL||-9)>.12){st.pnd=o;st.pndT=this.time;}st.pndL=this.time;if(this.time-st.pndT<.1)st=null;}if(st&&dfx.tw<1){if(this.time-(st.cT||-9)>.4){st.cT=this.time;st.cOk=Math.random()<.55;}if(!st.cOk)st=null;}/* v213: سهل = القطع من غير تدخل بيحصل أقل */if(st){o.stats.lost++;st.stats.tk++;o.cool=.35;this.take(st);if(this.human&&st.team.idx===this.human.team)this.ev('tackle',{p:st},8);}return;}
  let best=null,bd=1e9;const fast=hyp(b.vx,b.vy)>14&&b.px!==undefined;
    for(const p of this.all){
   /* (recovery) الحارس في فترة الـ cool (بعد صدّة أو ارتماءة) كان بيتشال من الحساب خالص فالتسديدة اللي بعدها كانت بتعدّي من جسمه. دلوقتي جسمه بيصد تسديدات الخصم
      (من غير مسك) — الـ cool بيمنع اللعب بالكورة مش التصادم */
   const gkBody=p.role==='GK'&&p.cool>0&&b.last!==p&&!b.owner&&((b.shot&&b.shot.by.team!==p.team)||(b.last&&b.last.team!==p.team&&hyp(b.vx,b.vy)>5&&(b.vx*((p.team.dir||1)<0?1:-1)>0||Math.sign(b.vx)===Math.sign(this.ownG(p.team)[0]-b.x))));
   if((p.cool>0&&!gkBody)||(p.stun>0&&p.role!=='GK'))continue;
   if(p.role==='GK'){const g=this.ownG(p.team);if(Math.abs(b.x-g[0])>17.5&&!(b.z<1.3&&hyp(p.x-b.x,p.y-b.y)<.95))continue;const R0=this.gkReach(p);let dd=R0.d;if(fast&&R0.hx!==undefined&&b.pz!==undefined){/* (v298) تسديدة سريعة بتقطع ~0.5 م في الفريم: الفحص كان على موضع الكورة الحالي بس فبتعدّي من الحارس من غير تلامس. دلوقتي بنفحص على مسار الفريم كله */for(let u=.25;u<1;u+=.25){const d2=segDist(b.px+(b.x-b.px)*u,b.py+(b.y-b.py)*u,p.x,p.y,R0.hx,R0.hy);if(d2<dd)dd=d2;}}const hit=b.z<=R0.z&&dd<R0.r;
    if(hit&&dd-.3<bd){bd=dd-.3;best=p;}continue;}
   if(this.lsPass(p))continue;/* v336 */
   if(b.z>2.6)continue;const d=fast?segDist(p.x,p.y,b.px,b.py,b.x,b.y):hyp(p.x-b.x,p.y-b.y);const tg=b.target===p;if(b.z>1.25){if(p.wallP&&b.z>2.3)continue;/* (contact) الكورة العالية بتتلعب بس لو الراس (أو الصدر لحد 1.55 م) عندها فعلاً: أفقياً أقل من 0.55 م ورأسياً أقل من 0.35 م من ارتفاع الراس دلوقتي (القفزة محسوبة) — كان أي لاعب في 0.95 م بيلعبها مهما كان ارتفاعها */const dz=Math.abs(b.z-this.headZ(p)),okH=d<(tg?HD_T:HD_O)&&dz<(tg?HZ_T:HZ_O),okC=b.z<1.55&&d<.45,okU=tg&&!b.cross&&!b.shot&&!window.__oldRecv&&!!this.human&&p===this.human.ctrl&&b.z<2.45&&d<.7;if(okH||okC||okU){const sc=d+dz*.5-(tg?.12:0)-(p.st.jump+p.st.head)/200*.35-R(0,.35);if(sc<bd){bd=sc;best=p;}}continue;}const bsp=hyp(b.vx,b.vy);/* (contact) الاستلام بيحصل لما الكورة توصل لرجل اللاعب: نص قطر 0.6 م من مركزه للمستلم المقصود، 0.55 لغيره، 0.7 للكورة البطيئة (قبل كده 0.9 / 0.85 / 1.15، فالكورة كانت بتتاخد وهي على بعد 0.7 م من أقرب رجل في المتوسط وتتسحب للاعب لوحدها) */let rr=tg?RR_T:(b.shot&&b.shot.by.team!==p.team?.62:bsp<5&&b.z<.5?RR_S:RR_O);/* (v227) المدافع اللي وشه للكورة بيمد رجله لتمريرة الخصم الأرضية (أبطأ من 13 م/ث): 0.85 م بدل 0.75. 115 من 720 تمريرة كانت بتعدّي على بعد 0.6–1 م من مدافع من غير قطع */if(!tg&&!b.shot&&b.passFrom&&b.passFrom.team!==p.team&&b.z<.5&&bsp<13&&(p.fx*(b.x-p.x)+p.fy*(b.y-p.y))/(d||1)>.2)rr=Math.max(rr,.85);if(b.z>.5)rr=Math.min(rr,RR_H);/* الكورة العالية (صدر/فخد) لازم تيجي في جسمه */if(d<rr&&d-(tg?.25:0)<bd){bd=d-(tg?.25:0);best=p;}}
  if(!best)return;const sp=hyp(b.vx,b.vy);
  if(best.role==='GK'&&best.cool>0){const SR=this.shotLive();if(SR&&!SR.sot&&SR.team!==best.team.idx){b.shot.by.stats.sot++;SR.sot=true;}this.shotEnd('saved',best);b.shot=null;this.gkDeflect(best,R(.15,.3),R(.3,.5),0);b.last=best;b.passFrom=null;b.target=null;SFX.kick(.4);return;}
  if(best.role==='GK'&&b.shot&&b.shot.by.team!==best.team){const sh=b.shot.by,pen=b.shot.pen,SHF=b.shot.fin;const SR=this.shotLive();if(SR&&!SR.sot){sh.stats.sot++;SR.sot=true;}b.shot=null;this.pen=null;const diving=best.diveT>0;const far=sh&&hyp(sh.x-best.x,sh.y-best.y)>20;const shD=sh?hyp(sh.x-best.x,sh.y-best.y):10;const farK=window.__oldFar?0:clamp((shD-20)/10,0,1);const myFar=!!(this.human&&sh&&sh.team.idx===this.human.team);/* (v364) فريق اللاعب: صد التسديد البعيد +0.15 بدل +0.35، وميزة R2 في الزاوية بترجع من بعيد *//* (v360) التسديد من بعيد (أكتر من 20 م لحد 30 م): الحارس عنده وقت يشوف الكورة — الصد بيزيد لحد +0.35، وميزة R2 في الزاوية وميزة الشوطة السريعة بيقلّوا. كانت شوطة R2 من 35–45 م بتدخل بنسبة عالية */const ch=clamp(.3+best.st.ref/160+.26-(sp-20)/34*(1-farK*.6)+farK*(myFar?.15:.35)-(pen?.2:0)-(diving?.06:0)-(!pen&&shD<16.5?.07:0)/* (v298) من جوه المنطقة الحارس يصدّ أقل شوية */-(!pen&&shD<17?.1*clamp((17-shD)/9,0,1):0)/* (v320) من قريب أسهل شوية: لحد -0.10 من نسبة الصد عند 8 م أو أقل */+clamp((shD-14)*.008,0,.1)-((sh?sh.st.shot:60)-60)/170-(myFar?1:(1-farK))*((SHF&&Math.abs(b.y-CY)>2.2?.17:0)+(SHF&&sh&&this.human&&sh.team.idx===this.human.team&&Math.abs(b.y-CY)>2.2?.15:0))/* (v354) R2 فريقك في الزاوية: الحارس بيصد أقل */-(sh&&sh.star?(this.starBoost||0):0)-(sh&&this.advT===sh.team.idx?.08:0)/* (v353) طلب عمر: فرص وأهداف أكتر لفريقه — الحارس بيصد تسديدات فريقه أقل بـ8 نقط مئوية، والخصم زي ما هو */,!pen&&shD<12?.1:.2,.96);/* (v320) الحد الأدنى لنسبة الصد من قريب 0.10 بدل 0.20 */
   /* (final) المسك بيعتمد على الكورة جاية فين بالنسبة لجسم الحارس: في حضنه (مركز مدى الإيد) سهل يمسكها، على طرف المدى أو وهو مرتمي غالباً بيبعدها. قبل كده
      المسك كان بالسرعة بس (0.25 + إمساك/160 − (السرعة−16)/22) فالحارس كان بيبعد 82% من الكور اللي صدّها حتى اللي جاية في صدره */
   const RG=this.gkReach(best),cen=1-clamp(RG.d/((RG.r||.6)+.3),0,1);
   const catchCh=clamp(.18+best.st.hand/220+cen*.38-Math.max(0,sp-20)/26-(diving?.15:0)-(b.z>2?.12:0)+(sp<21&&b.z<1.8?Math.min(.6,(21-sp)/21*.6+.14)*(.4+cen*.6):0),.05,sp<19&&b.z<1.8&&!diving?.97:.9);/* (v187) الحارس بيمسك التسديدات السهلة (لحد ~19 م/ث في المتناول) بدل ما بترجع منه *//* (v178) التسديدة الضعيفة بتتمسك بالإيد بدل ما تتبعد */if(b.lng&&b.lng.team!==best.team||Math.random()<ch){/* (v354) الكورة اللي جاية من نص ملعب صاحبها الحارس بيصدها دايماً لو في متناوله */this.shotEnd('saved',best);if(b.z>1.55&&!diving){best.gkHi=.5;best.gkLeap=b.z>2.05?(Math.random()<.5?2:true):Math.random()<.3?2:Math.random()<.35;}if(Math.random()<catchCh){best.lowC=b.z<.35;if(!this.holdBall(best))return;best.hold=R(1.1,1.7);best.catchFrom=[b.x,b.y,b.z];}else{if(sp>18){best.gkParT=.36;best.gkParZ=b.z;}this.contactMark(best);const g=this.ownG(best.team);const out=g[0]<1?-1:1;if(Math.random()<.5){const vx=out*R(3,5),tl=Math.max(.15,Math.abs(g[0]-b.x)/Math.abs(vx)),side=Math.sign(b.y-CY)||(best.diveDir||1);b.vx=vx;b.vy=(CY+side*(GW/2+R(1.2,3.5))-b.y)/tl;b.vz=R(1.5,3.5);}
    /* (recovery) الإبعاد لجوه الملعب: الكورة بترتد من كف الإيد حسب اتجاه التسديدة ومكانها — لبرّه وللجنب بعيد عن نص المرمى. قبل كده اتجاهها كان عشوائي بالكامل (سرعة 3–7 لبرّه و±3–8 بالعرض) فنص الإبعادات كانت بترجع لنص منطقة الجزاء */
    else this.gkDeflect(best,R(.3,.5),R(.3,.5),1);best.cool=.6;b.last=best;b.passFrom=null;}SFX.ooh();this.later({t:'تصدي!',life:1.1,small:true},.6);this.pendSave={p:best,sh,great:diving||sp>26,pen:pen,t:1.1};/* (v407) إشعار التصدي مؤجل: كان بيطلع تصدى والكورة بتكمل جون */}
   else{best.cool=.9;
    /* (recovery) الحارس ماعرفش يصد نضيف: لو الكورة جت في جسمه/إيده من جوه (أقل من نص المدى) مابتعدّيش منه — بترتد حسب نقطة التلامس. بتعدّي (بأطراف الصوابع) بس
       لو لمسها على طرف المدى. قبل كده 42% من الحالات دي الكورة كانت بتكمل للجون بـ 72% من سرعتها حتى لو جت في نص جسمه */
    const core=RG.d<RG.r*.5;if(core||Math.random()<.58){this.shotEnd('saved',best);this.gkDeflect(best,R(.15,.35),R(.3,.5),0);b.last=best;b.passFrom=null;SFX.kick(.5);this.later({t:'الحارس لمسها!',life:.9,small:true},.6);}
    else{if(SR)SR.gkTouched=true;b.gkTouch={p:best,l:b.last,t:this.time};this.later({t:'الحارس لمسها بأطراف صوابعه!',life:1.1,small:true},.35);/* (v285) كانت بتتحسب ركنية من غير أي إشارة، فتبان غلط *//* (v244) لمسة الحارس بأطراف الصوابع: لو الكورة خرجت بعدها تتحسب ركنية */const sd=Math.sign((b.x-best.x)*-(b.vy)+(b.y-best.y)*b.vx)||1,v0=hyp(b.vx,b.vy)||1;b.vx=b.vx*.8-b.vy/v0*sd*R(.5,1.5);b.vy=b.vy*.8+b.vx/v0*sd*R(.5,1.5);}}return;}
  if(best.role==='GK'){const g=this.ownG(best.team);if(Math.abs(b.x-g[0])<17&&Math.abs(b.y-CY)<20.2){if(this.handRestricted(best)&&!b.shot&&b.z<1.3){/* (v300) تمريرة راجعة للحارس بالرجل (أو رمية): ممنوع يمسكها بإيده — بيستلمها برجله زي أي لاعب وبعدين يمرر/يشتت. كان بيمسكها فتتحسب ضربة حرة غير مباشرة عليه */this.take(best);best.hold=R(.15,.45);return;}const hard=sp>18||b.z>2.1;if(b.z>1.55){best.gkHi=.5;best.catchT=.3;best.gkLeap=b.z>2.05?(Math.random()<.5?2:true):Math.random()<.3?2:Math.random()<.35;}{const r=this.shotLive();if(r&&r.team!==best.team.idx)r.gkTouched=true;}if(hard&&Math.random()<.36){this.gkDeflect(best,R(.3,.5),R(.3,.5),1);b.vz=Math.max(b.vz,R(1.5,4));best.cool=.4;/* (v208) صدّ أقل شوية للضربات القوية (كان 45%) وتعافي أسرع للحارس */b.last=best;b.passFrom=null;b.target=null;SFX.kick(.4);return;}best.lowC=b.z<.35;if(!this.holdBall(best))return;best.hold=R(1,1.6);best.catchFrom=[b.x,b.y,b.z];return;}}
  if(best.ftQ>this.time&&best.role!=='GK'&&this.human&&best===this.human.ctrl&&!this.restartKind){this.firstTime(best);return;}
  if(b.z>1.25&&best.role!=='GK'){const mine=best===b.target||(b.last&&b.last.team===best.team&&!b.shot);if(mine&&!b.cross&&(b.z<1.55||(!window.__oldRecv&&best===b.target&&this.human&&best===this.human.ctrl&&!b.shot&&b.z<2.45))&&!(best.wantHdr>this.time)){/* (v397) كورة عالية جاية للاعبك: بيسيطر عليها بالصدر/الراس لحد 2.45 م (بيهدّيها لرجله) بدل ما تعدّي من فوقه أو يضربها راس لأي حد *//* (contact) الاستلام بالصدر لحد ارتفاع الصدر (1.55 م) بس، كان لحد 2.05 م = مستوى الراس */this.take(best);best.ctrlT=.22;best.chestT=.35;return;}
   // (F) كورة زميل (مش هو المقصود بيها — المقصود بيهدّيها براسه زي ما كان) فوق مستوى الصدر ومفيش خصم قريب (≤1.5 م): اللاعب مايضربهاش براسه — بيسيبها تنزل ويستلمها (receive بيستهدف نقطة أوطى).
   // قبل كده أي لمسة راس كانت بتعمل تمريرة راس تانية → سلسلة رؤوس بين الزملاء (لحد 15 راس ورا بعض في الماتش)
   if(mine&&!b.cross&&best!==b.target&&!best.hdrShot&&!(best.wantHdr>this.time)){let oq=99;for(const q of this.other(best.team).pl)oq=Math.min(oq,hyp(q.x-b.x,q.y-b.y));if(oq>1.5)return;}
   // (F) بعد أي لعبة راس الكورة مايتلعبش بالراس تاني قبل 0.12 ث (كانت بتخبط بين 3–4 روس في 3 فريمات وسط الزحمة)
   if(this.time-(b.hdrAt||-9)<.12)return;b.hdrAt=this.time;
   this.header(best);/* (v131) من تالت راس ورا بعض (أي نوع، حتى المتنازع عليها) الكورة مابتطلعش تاني لفوق: كانت بتتخبط 7–11 راس في نفس المكان وسط الزحمة */if(b.hdrN>=3&&!b.shot&&b.vz>1)b.vz=1;return;}
  if(sp>22&&Math.random()<(b.shot&&b.shot.d>18&&b.shot.by.team!==best.team&&this.human&&b.shot.by.team.idx===this.human.team&&!window.__noLS?.18:.5)/* v336: تسديدة من برة الـ18 بتتصد 18% بس بدل 50% */&&b.target!==best){{const r=this.shotLive();if(r)this.shotEnd(best.team.idx===r.team?'retained':'blocked',best);}b.vx*=-.25;b.vy*=-.25;b.last=best;best.cool=.3;b.passFrom=null;return;}
  // قطع الكورة مش مضمون: كل ما الكورة أسرع وأبعد عن رجل المدافع، فرصة إنه يقطعها تقل (ممكن تلمسه وتغيّر اتجاهها أو تعدّي)
  if(b.target!==best&&sp>7&&b.last&&b.last.team!==best.team&&!this.restartKind){const dd=fast&&b.z<1.25?segDist(best.x,best.y,b.px,b.py,b.x,b.y):hyp(best.x-b.x,best.y-b.y);const facing=((b.x-best.x)*best.fx+(b.y-best.y)*best.fy)/(dd||1);
   const pI=clamp(1.08-(sp-7)/24-dd*.42+(best.st.aware-60)/180+(facing>0?.08:-.1),.18,.96);if(Math.random()>pI){best.cool=.45;if(Math.random()<.55){{const r=this.shotLive();if(r&&r.team!==best.team.idx)r.deflected=true;}const a=Math.atan2(b.vy,b.vx)+R(-.9,.9),s2=sp*R(.35,.6);b.vx=Math.cos(a)*s2;b.vy=Math.sin(a)*s2;b.vz=R(0,1.2);b.last=best;b.target=null;b.passFrom=null;SFX.kick(.3);}return;}}
  this.take(best);}
 // ---- سجل التسديدات (إحصائيات فقط، مش بيأثر على اللعب) ----
 // كل تسديدة مقصودة بتتسجل مرة واحدة، وبتتقفل بنتيجة واحدة: goal / own_goal / saved / blocked / off_target / retained / other
 // أعلام: deflected (لمست مدافع وكملت) · gkTouched (الحارس لمسها وكملت) · wood (خبطت القايم/العارضة) · onT (كانت رايحة على المرمى لحظة التسديد)
 // Cache one bounded 3-second flight per shot/contact, never one simulation per player/frame.
 shotFlight(){const b=this.ball;if(!b.shot||b.owner)return null;let f=this._shotFlight;const elapsed=f?this.time-f.at:-1,idx=Math.floor(elapsed*60+1e-7),sample=f&&f.points[Math.max(0,idx)];
  if(f&&f.shot===b.shot&&f.contact===(this.contactSerial||0)&&elapsed>=0&&sample&&hyp(sample.x-b.x,sample.y-b.y)<.15&&Math.abs(sample.z-b.z)<.15&&hyp(sample.vx-b.vx,sample.vy-b.vy)<.25&&Math.abs(sample.vz-b.vz)<.25)return f;
  const q={x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,sw:b.sw||0,tw:b.tw||0,cx:b.cx||0,cy:b.cy||0,spin:0},points=[{x:q.x,y:q.y,z:q.z,vx:q.vx,vy:q.vy,vz:q.vz}];
  for(let i=0;i<180;i++){flightForces(q,1/60);flightAdvance(q,1/60,this.rain);points.push({x:q.x,y:q.y,z:q.z,vx:q.vx,vy:q.vy,vz:q.vz});if(q.x< -2||q.x>L+2||q.y< -3||q.y>W+3||hyp(q.vx,q.vy)<.1)break;}
  return this._shotFlight={shot:b.shot,contact:this.contactSerial||0,at:this.time,points};
 }
 shotCrossing(x){const f=this.shotFlight();if(!f)return null;const elapsed=this.time-f.at;for(let i=Math.max(1,Math.floor(elapsed*60)+1);i<f.points.length;i++){const a=f.points[i-1],b=f.points[i],dx=b.x-a.x;if(Math.abs(dx)<1e-8||(x-a.x)*(x-b.x)>0)continue;const u=(x-a.x)/dx,t=(i-1+u)/60-elapsed;if(t<0)continue;return{t,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u};}return null;}
 shotOnT(){const sh=this.ball.shot;if(!sh)return false;const c=this.shotCrossing(this.attG(sh.by.team)[0]);return!!(c&&Math.abs(c.y-CY)<GW/2&&c.z<GH&&c.z>=0);}
 shotNew(p){const b=this.ball;this.shotEnd('superseded');const sp=this.toW(p.team,p.x,p.y);const r={sx:sp[0],sy:sp[1],n:(this.shotLog=this.shotLog||[]).length+1,by:p,team:p.team.idx,t:this.time,min:this.minute(),hdr:!!b.shot.hdr,pen:!!b.shot.pen,d:b.shot.d,onT:this.shotOnT(),out:null,sot:false,deflected:false,gkTouched:false,wood:false};this.shotLog.push(r);b.sr=r;return r;}
 shotLive(){const r=this.ball.sr;return r&&!r.out?r:null;}
 shotEnd(out,by){const r=this.shotLive();if(!r)return;r.out=out;r.endBy=by||null;r.tEnd=this.time;}
 lsPass(p){const b=this.ball,sh=b.shot;if(window.__noLS||!sh||!(sh.d>18)||sh.pen||sh.fk||sh.by.team===p.team||p.role==='GK'||!this.human||sh.by.team.idx!==this.human.team)return false;const sk=sh.sk||(sh.sk={});if(sk[p.i]===undefined)sk[p.i]=Math.random()<.7;return sk[p.i];}/* v336: تسديدة من برة الـ18: 70% من المدافعين (غير الحارس) مبيلمسوهاش (قرار واحد لكل مدافع في التسديدة) */
 header(p){const b=this.ball;if(this.lsPass(p))return;if(hyp(b.x-p.x,b.y-p.y)>.95||b.z<1.25||b.z>this.aerialReach(p))return;
  if(!this.lawTouch(p,true))return;this.lastKick={p,kind:null,foot:false};this.contactMark(p);
  {const r=this.shotLive();if(r)this.shotEnd(p.team.idx===r.team?'retained':'blocked',p);}b.shot=null;/* (final) لعبة راس مقصودة بتنهي التسديدة القديمة: كانت b.shot بتفضل، فلو الكورة دخلت بعدها الهدف كان بيتحسب للمسدد الأول (اتشافت في ماتش المختبر 4053) */
  const t=p.team,g=this.attG(t),og=this.ownG(t);const wasT=b.target===p,ownBall=b.last&&b.last.team===t,wasX=!!b.cross;/* (contact) نقطة اللمسة: الراس بتفضل عندها لحظة بعد اللمسة */p.hdrPt=[b.x,b.y,b.z];p.hdrHit=true;if(!(p.jumpT>0)){/* رأسية من غير قفزة (الكورة جت على مستوى راسه): حركة الراس من نصها ومن غير ما يطلع من الأرض */p.jumpT=.22;p.hdrStand=true;p.hdrClip='headS';p.hdrTc=0;}p.hdrHi=p.hdrClip==='headJ';p.cool=.35;b.hdrN=(b.hdrN||0)+1;const chain=b.hdrN>=2;b.last=p;b.target=null;b.passFrom=null;SFX.kick(.4);
  const dG=hyp(g[0]-p.x,g[1]-p.y),h=this.human;
  // (v131 C1) قرار التسديد بالراس للـ AI: مش كل كورة جوه 17 م تبقى تسديدة. بيحسب زاوية المرمى المفتوحة من مكانه (عرض المرمى × جيب الزاوية ÷ المسافة)
  // واتجاه جسمه: من زاوية ضيقة أو وهو ضهره للمرمى بيمرر بالراس/ينزّلها لزميل بدل ما يسدد
  const hq=GW*Math.abs(g[0]-p.x)/(dG*dG||1),face=((g[0]-p.x)*p.fx+(g[1]-p.y)*p.fy)/(dG||1);
  const humH=h&&p===h.ctrl;
  const wants=p.hdrShot||(humH?Input.hold.S||Input.hold.O||dG<14:(hq>.33&&face>-.3)||dG<7);
  if((dG<17||p.hdrShot&&dG<24)&&wants&&!(chain&&dG>11)){/* (v131 C) كورة جاية من راس تاني من غير ما تلمس الأرض: تسديد بالراس بس لو قريب (≤11 م)، غير كده تمريرة/تنزيل */const ty=humH?CY+R(-1.7,1.7)*(1.1-p.st.head/100)+(Math.random()<.5?-1.1:1.1):CY+R(-3,3)*(1.15-p.st.head/100)+(Math.random()<.5?-2:2);const dx=g[0]-p.x,dy=ty-p.y,d=hyp(dx,dy)||1;const s2=(humH?13:12)+p.st.phys/100*5;b.vx=dx/d*s2;b.vy=dy/d*s2;b.vz=humH?R(-.6,1.1):R(-1,1.5);/* v346: رأسية لاعبك أدق وأقوى وأكثر نزولاً على المرمى */b.shot={by:p,t:this.time,hdr:true,d:dG};this.shotNew(p);p.stats.sh++;this.shotsT[t.idx]++;this.ev('shot',{p});return;}
  let pr=99;for(const q of this.other(t).pl)pr=Math.min(pr,hyp(q.x-p.x,q.y-p.y));
  // المستلم المقصود ومفيش ضغط: يهدّي الكورة براسه لتحت قدام رجله (الراس بتمتص سرعة الكورة) ويكمل استلام برجله
  // الكورة بتنزل (سرعة رأسية سالبة) فمستحيل ترجع لارتفاع الراس تاني، ومش مسموح يهدّيها براسه تاني قبل ثانية
  if(wasT&&!wasX&&!p.hdrShot&&pr>1.6&&!(this.time-(p.cushAt||-9)<1.2)){const vz0=-.8,z0=Math.max(.3,b.z),tf=(vz0+Math.sqrt(vz0*vz0+19.6*z0))/9.8;const bv=hyp(b.vx,b.vy)||1,ix=b.vx/bv,iy=b.vy/bv;
   let ax=p.fx*.8+ix*.2,ay=p.fy*.8+iy*.2;const an=hyp(ax,ay)||1;ax/=an;ay/=an;const hs=.85/tf;b.vx=ax*hs;b.vy=ay*hs;b.vz=vz0;b.sw=0;b.tw=0;b.target=p;b.passT=this.time;p.cool=.4;p.cushAt=this.time;p.cushT=.4;return;}
  if(hyp(og[0]-p.x,og[1]-p.y)<30&&!(ownBall&&hyp(og[0]-p.x,og[1]-p.y)>22)){let dx=p.x-og[0],dy=p.y-og[1];const d=hyp(dx,dy)||1;dx/=d;dy/=d;
   // (v131 C) التشتيت بالراس بيروح ناحية الخط الجانبي اللي في ناحيته مش في خط مستقيم من المرمى، ولو فيه خصم قدامه (≤7 م في نفس الاتجاه) بيلف أكتر.
   // قبل كده التشتيت كان بيرجع لنفس المهاجم بالظبط وهو بيرجّعها براسه للمرمى: 11 راس ورا بعض بين اتنين في 2.4 ث
   const sd=Math.sign(p.y-CY)||1;let ang=.4;for(const q of this.other(t).pl){const ox=q.x-p.x,oy=q.y-p.y,od=hyp(ox,oy);if(od<7&&od>.3&&(ox*dx+oy*dy)/od>.8){ang=.75;break;}}
   const a0=Math.atan2(dy,dx),a1=Math.sin(a0+ang)*sd>Math.sin(a0-ang)*sd?a0+ang:a0-ang,v=chain?14:11.5;b.vx=Math.cos(a1)*v;b.vy=Math.sin(a1)*v;b.vz=chain?2.2:4.8;return;}
  // تمريرة بالراس لأقرب زميل مناسب قدامه بدل ما يخبطها في أي اتجاه
  let bq=null,bs=-1e9;for(const q of t.pl){if(q===p||q.role==='GK'||q.off)continue;const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy);if(d<5||d>24)continue;let opp=99;for(const o of this.other(t).pl)opp=Math.min(opp,hyp(o.x-q.x,o.y-q.y));const fw=(dx*t.dir)/d;const sc=fw*6-Math.abs(d-12)*.25+Math.min(opp,6)*1.2+((dx*p.fx+dy*p.fy)/d)*3;if(sc>bs){bs=sc;bq=q;}}
  if(bq){const dx=bq.x-p.x,dy=bq.y-p.y,d=hyp(dx,dy);const s2=clamp(6+d*.45,8,15),T=d/s2;b.vx=dx/d*s2;b.vy=dy/d*s2;b.vz=chain?Math.min(-1.5,4.9*T-b.z/T):Math.max(1.5,4.9*T-b.z/T);/* (F) تاني راس ورا بعض من غير ما الكورة تلمس الأرض: الراس بينزّلها لرجل الزميل */b.target=bq;b.passer=p;b.passT=this.time;b.passFrom=p;return;}
  b.vx=p.fx*10;b.vy=p.fy*10;b.vz=2.5;}
 /* (v354) التسلل — القانون 11 من الأول (كان ملغي من 27 نوفمبر لأنه كان بيتحسب غلط).
    وضع التسلل: في نص ملعب الخصم، وأقرب لخط مرماه من الكورة ومن قبل آخر مدافع (الحارس محسوب). على نفس الخط = مش تسلل (سماحية 10 سم).
    بيتحدد لحظة ما زميل يلعب/يلمس الكورة. المخالفة: لاعب من اللي كانوا في الوضع ده هو اللي يلمس الكورة بعدها.
    مفيش تسلل من رمية تماس/ركنية/ضربة مرمى. لعب الخصم المقصود بيلغيه، لكن صدّة الحارس للتسديدة ما بتلغيهوش. العقوبة: ضربة حرة غير مباشرة مكان المخالفة. */
 offAdv(t,x){return t.dir===1?x:L-x;}
 offLine(t){const o=this.other(t);const a=[];for(const q of o.pl)if(!q.off)a.push(this.offAdv(t,q.x));a.sort((u,v)=>v-u);const second=a.length>1?a[1]:(a[0]||L);return Math.max(CX,second,this.offAdv(t,this.ball.x));}
 isOffPos(q,t,line){if(q.off)return false;const ax=this.offAdv(t,q.x);return ax>CX&&ax>(line==null?this.offLine(t):line)+.1;}
 offSnap(p){if(typeof window!=='undefined'&&window.__noOffside){this.offS=null;return;}const rk=this.restartKind;if(rk==='throw'||rk==='corner'||rk==='gk'){this.offS=null;return;}const t=p.team,line=this.offLine(t),set=new Set();for(const q of t.pl)if(q!==p&&this.isOffPos(q,t,line))set.add(q);this.offS=set.size?{team:t,by:p,set,t:this.time}:null;}
 offsideCall(p){const t=p.team,x=clamp(p.x,1,L-1),y=clamp(p.y,1,W-1);this.offS=null;this.offCount=(this.offCount||0)+1;try{SFX.whistle(1);}catch(e){}this.restart('fk',1-t.idx,x,y,true);this.banner={t:'تسلل!',life:1.6};}

 lawTouch(p,controlled){
  const b=this.ball;
  b.lng=null;
  {const os=this.offS;if(os&&!this.restartKind){if(p.team===os.team){if(p!==os.by&&os.set.has(p)){this.offsideCall(p);return false;}}else if(!(p.role==='GK'&&b.shot))this.offS=null;}}const offKeep=!!(this.offS&&this.offS.team!==p.team&&p.role==='GK'&&b.shot);/* (v354) التسلل: المخالفة لحظة اللمس؛ صدّة الحارس بتسيب حالة المهاجمين */
  if((this.penExtension==null?void 0:this.penExtension.live)&&p!==this.gkOf(this.t[1-this.penExtension.team])){this.penExtension=null;this.pen=null;b.vx=b.vy=b.vz=0;return false;}
  {const ps=b.passer;if(ps){if(p===b.target){b.rcvP=p;b.rcvK=b.passT;}if(p!==ps&&p!==b.target&&!(p===b.rcvP&&b.rcvK===b.passT))b.passer=null;}}/* (v298) المستلم بيفضل مرتبط بالتمريرة حتى بعد ما b.target يتصفّر، فالأسيست مابيتمسحش لما يسدد *//* (v268) الأسيست بيتمسح لو لاعب غير المستلم المقصود (أو الخصم) لمس الكورة */
  const rr=this.ruleRelease;
  if(rr){if(rr.p===p&&!rr.noDouble&&(!b.last||b.last===p)){this.restart('fk',1-p.team.idx,b.x,b.y,true);return false;}this.ruleRelease=null;}/* (v187) لو الكورة لمست زميل (حتى بالخطأ) قبل ما المنفّذ يلمسها تاني، مفيش لمسة مزدوجة */
  if(this.handReleased&&this.handReleased!==p)this.handReleased=null;
  if(this.lastKick&&this.lastKick.p.team!==p.team)this.lastKick=null;
  if(!offKeep)this.offSnap(p);/* (v354) التسلل: مين متسلل لحظة اللمسة دي */
  return true;
 }
 handRestricted(p){const k=this.lastKick;return this.handReleased===p||!!(k&&k.p!==p&&k.p.team===p.team&&(k.foot||k.kind==='throw'));}
 showPendingCards(){for(const c of this.pendingCards||[]){if(this.referee){this.referee.cardUntil=this.time+2.4;this.referee.cardK=c.card;}this.ev(c.card,{p:c.p});}this.pendingCards=[];}
 /* v217: أي خطأ من مدافع جوه منطقته = ضربة جزاء، سواء مكان اللمس (المهاجم) أو مكان المدافع جوه المنطقة (مع سماحية 0.3 م على الخط). قبل كده كان مكان المهاجم بس */
 foulInBox(p,c){/* (v288) الجزاء بمكان اللاعب اللي اتعمل عليه الفاول وبحدود الخط المرسوم (16.5×20.16) */return this.inArea(p.team,c.x,c.y);}
 inArea(t,x,y){return Math.abs(x-this.ownG(t)[0])<=16.5&&Math.abs(y-CY)<=20.16&&x>=0&&x<=L;}
 contactMark(p){this.contactSerial=(this.contactSerial||0)+1;this.lastContact={p,x:this.ball.x,y:this.ball.y,z:this.ball.z,t:this.time};p.contactT=this.time;}
 holdBall(p){if(!this.inArea(p.team,this.ball.x,this.ball.y)){this.restart('fk',1-p.team.idx,this.ball.x,this.ball.y);return false;}const last=this.lastKick;if(this.handReleased===p||last&&last.p.team===p.team&&last.p!==p&&(last.foot||last.kind==='throw')){this.restart('fk',1-p.team.idx,this.ball.x,this.ball.y,true);return false;}const b=this.ball;const h={p,dx:b.x-p.x,dy:b.y-p.y,z:b.z,liftAt:this.time+Math.max(.12,p.diveT||0)};const cf=[b.x,b.y,b.z],stepBack=!(p.diveT>0)&&b.z>.35&&b.z<1.55&&hyp(b.vx,b.vy)>10;this.take(p);if(b.owner!==p)return false;b.inHands=true;b.handSince=this.time;b.handContact=h;b.catchFrom=cf;p.gkParT=0;p.gkStepT=stepBack?.38:0;p.catchT=.35;p.vx=p.vy=0;p.des=[0,0];return true;}
 enforceRestart(){
  const b=this.ball,p=b.owner,k=this.restartKind;if(!p||!k)return;
  const t=p.team,g=this.attG(t),away=(q,d,cx=b.x,cy=b.y)=>{let dx=q.x-cx,dy=q.y-cy,n=hyp(dx,dy);if(n<d){if(n<.001){dx=-t.dir;dy=0;n=1;}q.x=cx+dx/n*d;q.y=cy+dy/n*d;if(q.x<0||q.x>L||q.y<0||q.y>W){if(k==='fk'&&q.team!==t&&Math.abs(this.ownG(q.team)[0]-b.x)<9.15&&Math.abs(b.y-CY)<GW/2){q.x=this.ownG(q.team)[0];q.y=clamp(q.y,CY-GW/2+.2,CY+GW/2-.2);}else{const ix=CX-cx,iy=CY-cy,dd=hyp(ix,iy)||1;q.x=cx+ix/dd*d;q.y=cy+iy/dd*d;}}}};
  for(const q of this.all){if(q===p)continue;
   if(k==='ko'){const local=q.team.dir===1?q.x:L-q.x;if(local>CX)q.x=q.team.dir===1?CX:L-CX;if(q.team!==t)away(q,9.15);}
   else if(k==='pen'){if(q.role==='GK'&&q.team!==t){q.x=g[0];q.y=clamp(q.y,CY-GW/2+.2,CY+GW/2-.2);q.vx=0;continue;}if(t.dir*(q.x-b.x)>0||this.inArea(this.other(t),q.x,q.y)||hyp(q.x-b.x,q.y-b.y)<9.15){q.x=b.x-t.dir*10;q.y=clamp(q.y,2,W-2);q.vx=q.vy=0;}}
   else if(q.team!==t){if(k==='gk'){if(this.inArea(t,q.x,q.y))q.x=this.ownG(t)[0]+t.dir*17;}
    else if(k==='corner')away(q,10.15,b.x<CX?0:L,b.y<CY?0:W);
    else if(k==='fk'&&this.inArea(t,b.x,b.y)&&this.inArea(t,q.x,q.y))q.x=this.ownG(t)[0]+t.dir*17;
    else if(!(k==='fk'&&Math.abs(q.x-this.ownG(q.team)[0])<.05&&Math.abs(q.y-CY)<GW/2))away(q,k==='throw'?2:9.15);}
  }
  if(k==='fk'){const wall=this.other(t).pl.filter(q=>q.wallP);if(wall.length>=3)for(const q of t.pl){if(q===p)continue;for(const w of wall)away(q,1,w.x,w.y);}}
 }
 lawTick(dt){
  const b=this.ball;
  if((this.penExtension==null?void 0:this.penExtension.live)&&(b.owner||hyp(b.vx,b.vy,b.vz)<.1)){this.penExtension=null;this.pen=null;}
  if(this.advantage){const a=this.advantage;if(this.shotsT[a.team]>a.shot||this.time-a.at>2.5)this.advantage=null;else if(b.owner&&b.owner.team.idx!==a.team){this.restart('fk',a.team,a.x,a.y);return true;}}
  if(b.owner&&b.inHands){if(b.handSince==null)b.handSince=this.time;const elapsed=this.time-b.handSince;
   if(elapsed>8){const p=b.owner,g=this.ownG(p.team);this.restart('corner',1-p.team.idx,g[0]<1?.5:L-.5,p.y<CY?.5:W-.5);return true;}
   if(elapsed>=3)this.banner={t:'الحارس: '+Math.max(0,Math.ceil(8-elapsed)),life:.2,small:true};
  }
  if(b.owner&&['throw','gk'].includes(this.restartKind)){
   if(!this.restartClock)this.restartClock={at:this.time,kind:this.restartKind};const r=this.restartClock,elapsed=this.time-r.at;
   // Five seconds allowed for a normal decision, then the visible IFAB countdown.
   if(elapsed>=5)this.banner={t:'نفّذ خلال '+Math.max(0,Math.ceil(10-elapsed)),life:.2,small:true};
   if(elapsed>10){const team=b.owner.team,g=this.ownG(team),x=b.x,y=b.y;if(r.kind==='throw')this.restart('throw',1-team.idx,x,y);else this.restart('corner',1-team.idx,g[0]<1?.5:L-.5,y<CY?.5:W-.5);return true;}
  }else this.restartClock=null;
  return false;
 }
 bounds(){const b=this.ball;if(this.walk||b.owner&&this.restartKind)return;
  /* (v133) الكورة بتطلع بس لما تعدّي الخط كلها (المركز أبعد من الخط بنص القطر BR) — القانون 9. قبل كده كانت بتطلع أول ما المركز يعدّي، وهي لسه نصها على الخط */
  if((b.x<-BR||b.x>L+BR||b.y<-BR||b.y>W+BR)&&this.advantage){const a=this.advantage;if(this.shotsT[a.team]===a.shot&&this.time-a.at<=2.5){this.restart('fk',a.team,a.x,a.y);return;}}
  if(b.x<-BR||b.x>L+BR){const side=b.x<0?0:1;const defT=this.t.find(t=>(t.dir===1)===(side===0));const def=defT.idx;/* (v288) الكورة بتتفحص بعد ما تعدّي الخط بخطوة (لحد ~1 م): الفحص كان على مكانها بعد التعدية فتطلع برّه رغم إنها دخلت من جوه القايمين. دلوقت العرض والارتفاع محسوبين عند لحظة التعدية (الاستيفاء بين الفريمين) */let gy=b.y,gz=b.z;{const xl=side===0?-BR:L+BR;if(b.px!=null&&b.pz!=null&&Math.abs(b.px-b.x)>1e-6){const u=clamp((b.px-xl)/(b.px-b.x),0,1);gy=b.py+(b.y-b.py)*u;gz=b.pz+(b.z-b.pz)*u;}}
   if(Math.abs(gy-CY)<GW/2+.1&&gz>=GH-.11&&gz<GH+.22&&!b.owner){b.x=side===0?.05:L-.05;b.vx*=-.45;b.vz=-Math.abs(b.vz)*.4-1;this.wood(b);return;}
   if(Math.abs(gy-CY)<GW/2&&gz<GH){const rr=this.ruleRelease;if(rr&&(rr.team.idx===def||rr.kind==='throw'||rr.indirect)){this.restart(rr.team.idx===def?'corner':'gk',rr.team.idx===def?1-def:def,rr.team.idx===def?(side===0?.5:L-.5):(side===0?5.5:L-5.5),rr.team.idx===def?(b.y<CY?.5:W-.5):CY);return;}if(b.lng&&b.lng.team.idx!==def){/* (v354) جون من نص الملعب أو من الحارس للحارس ممنوع: الحارس بيطلعها ركنية */b.lng=null;{const r=this.shotLive();if(r)this.shotEnd('saved',this.gkOf(this.t[def]));}this.lngSaves=(this.lngSaves||0)+1;{const gk=this.gkOf(this.t[def]);if(gk&&!gk.off){const gx=side===0?clamp(gk.x,.6,4):clamp(gk.x,L-4,L-.6);gk.x=gx;gk.y=clamp(b.y,CY-GW/2,CY+GW/2);Object.assign(b,{x:gx,y:gk.y,z:1,vx:0,vy:0,vz:0,owner:null});this.banner={t:'الحارس مسكها',life:1.1,small:true};if(this.holdBall(gk)){gk.hold=R(1.1,1.7);gk.catchT=.3;return;}if(this.restartKind)return;}}this.restart('corner',1-def,side===0?.5:L-.5,b.y<CY?.5:W-.5);return;}this.goal(1-def);return;}
   if(Math.abs(Math.abs(gy-CY)-GW/2)<.3&&gz<GH&&!b.owner){b.x=side===0?.05:L-.05;b.vx*=-.5;b.vy+=(Math.sign(b.y-CY)||1)*R(.5,2);this.wood(b);return;}
   let last=b.last?b.last.team.idx:0;{const gt=b.gkTouch;if(gt&&gt.l===b.last&&this.time-gt.t<5&&!b.owner)last=gt.p.team.idx;b.gkTouch=null;}if(b.passFrom){b.passFrom.stats.pf++;b.passFrom=null;}
   {const r=this.shotLive();if(r)this.shotEnd(r.gkTouched?'saved':r.deflected&&r.onT?'blocked':'off_target');}
   if(b.shot){SFX.ooh();this.ev('miss',{p:b.shot.by,close:b.shot.d<12,pen:!!b.shot.pen});}this.pen=null;
   if(last===def)this.restart('corner',1-def,side===0?.5:L-.5,b.y<CY?.5:W-.5);else this.restart('gk',def,side===0?5.5:L-5.5,CY);return;}
  if(b.y<-BR||b.y>W+BR){{const r=this.shotLive();if(r)this.shotEnd(r.gkTouched?'saved':'off_target');}const last=b.last?b.last.team.idx:0;if(b.passFrom){b.passFrom.stats.pf++;b.passFrom=null;}this.restart('throw',1-last,clamp(b.x,1,L-1),b.y<0?.3:W-.3);}}
 // القايمين والعارضة: اسطوانات حقيقية، الكورة بترتد حسب زاوية الخبطة
 woodHit(b){if(b.z>GH+.4||(b.x>2&&b.x<L-2))return;const gx=b.x<CX?0:L,rr=.06+BR;for(const sy of [-1,1]){const py=CY+sy*GW/2,dx=b.x-gx,dy=b.y-py,d=hyp(dx,dy);if(d<rr&&b.z<GH+.06){const nx=dx/(d||1),ny=dy/(d||1),vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.62*vn*nx;b.vy-=1.62*vn*ny;b.vx*=.92;b.vy*=.92;b.sw=(b.sw||0)*.3;b.x=gx+nx*rr;b.y=py+ny*rr;this.wood(b);}return;}}
  if(Math.abs(b.y-CY)<GW/2){const dx=b.x-gx,dz=b.z-GH,d=hyp(dx,dz);if(d<rr){const nx=dx/(d||1),nz=dz/(d||1),vn=b.vx*nx+b.vz*nz;if(vn<0){b.vx-=1.6*vn*nx;b.vz-=1.6*vn*nz;b.vx*=.92;b.tw=-(b.tw||0)*.3;b.x=gx+nx*rr;b.z=GH+nz*rr;this.wood(b);}}}}
 wood(b){SFX.kick(.8);vib(30);{const r=this.shotLive();if(r)r.wood=true;}if(b.shot){SFX.ooh();this.later({t:'في الخشبة!',life:1.3,small:true},.5);this.ev('woodwork',{p:b.shot.by,pen:!!b.shot.pen});b.shot=null;}this.shake=Math.max(this.shake,.25);}
 // قانون ٩٫١٥ م: طول ما الكورة ماتلعبتش في الضربة الحرة، لاعيبة الخصم (غير الحائط) مايقربوش منها
 fkKeep(){const b=this.ball,o=b.owner;if(this.restartKind!=='fk'||!o||b.inHands)return;for(const q of this.other(o.team).pl){if(q.off||q.wallP||q.role==='GK')continue;const dx=q.x-b.x,dy=q.y-b.y,d=hyp(dx,dy);if(d<9.15){const u=d||1;q.x=b.x+dx/u*9.15;q.y=b.y+dy/u*9.15;const vr=(q.vx*dx+q.vy*dy)/u;if(vr<0){q.vx-=vr*dx/u;q.vy-=vr*dy/u;}}}for(const q of o.team.pl){if(q===o||q.off||q.role==='GK')continue;const dx=q.x-b.x,dy=q.y-b.y,d=hyp(dx,dy);if(d<4){const u=d||1;q.x=b.x+dx/u*4;q.y=b.y+dy/u*4;const vr=(q.vx*dx+q.vy*dy)/u;if(vr<0){q.vx-=vr*dx/u;q.vy-=vr*dy/u;}}}}
 restart(kind,ti,x,y,indirect=false){if(this.pso&&this.pso.on&&kind!=='pen'){if(this.pso.kicked&&!this.pso.res)this.psoKickEnd(false);return;}this.penExtension=null;this.restartClock=null;/* (v356، فيديو عمر 17:55) ضغطة تسديد/تمرير كانت لسه في الطابور أو الصباع لسه على الزرار وقت صفارة الفاول: الضربة الحرة كانت بتتنفذ لوحدها. دلوقتي بنمسح ضغطات الأزرار المتراكمة وشحن التسديد وقت إعادة اللعب، ولازم ضغطة جديدة */if(this.human&&this.human.team===ti&&typeof Input!=='undefined'){for(const k of ['Sd','Su','Xd','Xu','Fd','Fu','Td','Tu','Od','Ou','Md','Mu','Xc','Sfin','Rtap'])Input.q[k]=false;const hh=this.human;hh.charge=-1;hh.crossCharge=-1;hh.fin=false;hh.chip=false;}for(const q of this.all)q.ftQ=0;this.lastKick=null;this.handReleased=null;this.offS=null;this.indirect=indirect;this.ruleRelease=null;this.advantage=null;this.showPendingCards();{const r=this.shotLive();if(r&&r.by&&!r.by.off&&(kind==='gk'||kind==='corner')){/* (anim) اللي ضيّع التسديدة بيزعل لحد ما اللعب يرجع */r.by.missT=3.5;r.by.missC=pick(['disap','headNo','annoyed']);}}this.shotEnd('other');if(this.walk)this.endWalk();const prev=this.snap();this.bq=null;const b=this.ball,t=this.t[ti],o=this.other(t),g=this.attG(t);let tk;for(const p of this.all){p.spT=null;p.skT=0;p.skSolo=false;p.wallP=0;p.windT=0;p.windFn=null;p.pend=null;}
  if(kind==='pen'){x=g[0]-t.dir*11;y=CY;}
  const st=t.star&&!t.star.off&&t.pl.includes(t.star)?t.star:null;
  if(kind==='pen'&&this.pso&&this.pso.on&&this.pso.tk)tk=this.pso.tk;
  else if(kind==='gk')tk=this.gkOf(t);
  else if(st&&(kind==='pen'||(kind==='fk'&&hyp(g[0]-x,g[1]-y)<FK_STAR_D)))tk=st;/* (v291) وضع النجم: كل ضربة حرة لفريقه بينفذها النجم بنفسه ويستنى ضغطتك، مش زميل بيلعبها أوتوماتيك */
  else if(kind==='pen'){tk=t.pl.filter(p=>p.role!=='GK').reduce((a,p)=>p.st.shot>a.st.shot?p:a);}
  else{let bd=1e9;for(const p of t.pl){if(p.role==='GK')continue;const d=hyp(p.x-x,p.y-y)+(p.fallK==='knock'?50:0);if(d<bd){bd=d;tk=p;}}}
  if(tk.fallK==='knock'){tk.fallK=null;}
  let fx=t.dir,fy=0;if(kind==='pen'||kind==='fk'){const dx=g[0]-x,dy=g[1]-y,d=hyp(dx,dy)||1;fx=dx/d;fy=dy/d;}
  tk.x=x-fx*.5;tk.y=y-fy*.5;tk.vx=tk.vy=0;tk.fx=fx;tk.fy=fy;tk.stun=0;tk.slide=0;
  Object.assign(b,{x,y,z:0,vx:0,vy:0,vz:0,owner:tk,last:tk,target:null,shot:null,passFrom:null,inHands:false,handContact:null,handSince:null});
  tk.hold=kind==='throw'?.5:kind==='pen'?1.7:kind==='gk'?.6:kind==='corner'?.6:kind==='fk'?1.8:.9;/* (v286) الضربة الحرة بتستنى ١٫٨ ث بعد ما المنفّذ يوصل، عشان تبان */this.restartKind=kind;this.pen=kind==='pen'?{live:false,dive:null}:null;for(const q of this.all)q.pdone=0;
  if(kind==='gk'){const og=this.ownG(t);for(const q of o.pl){if(Math.abs(q.x-og[0])<17.5&&Math.abs(q.y-CY)<21){q.x=og[0]+t.dir*R(19,24);q.vx=q.vy=0;}}}
  if(kind==='throw'){tk.fx=0;tk.fy=y<1?1:-1;tk.x=x;tk.y=y<1?-.25:W+.25;}
  if(kind==='pen'){for(const p of this.all){if(p===tk)continue;if(p.role==='GK'&&p.team===o){p.x=g[0]-t.dir*.4;p.y=CY;p.vx=p.vy=0;p.fx=-t.dir;p.fy=0;continue;}if(Math.abs(p.x-g[0])<19&&Math.abs(p.y-CY)<22){p.x=g[0]-t.dir*R(19.5,24);p.y=CY+R(-16,16);p.vx=p.vy=0;}}}
  if(kind==='fk'){const dG=hyp(g[0]-x,g[1]-y);if(dG<40){const n=dG<20?5:dG<28?4:3;const wx=clamp(x+fx*9.15,0,L),wy=y+fy*9.15;const defs=o.pl.filter(p=>p.role!=='GK').sort((a,c)=>hyp(a.x-wx,a.y-wy)-hyp(c.x-wx,c.y-wy)).slice(0,n);defs.forEach((p,j)=>{const off=(j-(n-1)/2)*.75;p.x=clamp(wx-fy*off,0,L);p.y=wy+fx*off;if(p.x===0||p.x===L)p.y=clamp(p.y,CY-GW/2+.2,CY+GW/2-.2);p.vx=p.vy=0;p.fx=-fx;p.fy=-fy;p.wall=1;p.wallP=1;p.spT=[p.x,p.y];});}
   if(dG<38)this.boxSetup(t,o,tk,x,y,false);const dgk=this.gkOf(o);if(dgk){dgk.x=g[0]-t.dir*.6;dgk.y=CY;dgk.vx=dgk.vy=0;dgk.fx=t.dir;dgk.fy=0;dgk.diveT=0;dgk.cool=0;}}/* v308: في الضربة الحرة الحارس كان واقف 2-5 م قدام مرماه والكورة الملفوفة كانت بتعديه وتنزل جوه — دلوقتي بيقف على خط مرماه زي الحائط ما بيغطي الناحية التانية */
  if(kind==='corner')this.boxSetup(t,o,tk,x,y,true);
  if(kind==='throw'){const into=y<1?1:-1;const mates=t.pl.filter(p=>p!==tk&&p.role!=='GK').sort((a,c)=>hyp(a.x-x,a.y-y)-hyp(c.x-x,c.y-y)).slice(0,2);
   if(mates[0])mates[0].spT=[clamp(x+t.dir*R(8,12),3,L-3),clamp(y+into*R(3,5),1,W-1)];if(mates[1])mates[1].spT=[clamp(x-t.dir*R(2,5),3,L-3),clamp(y+into*R(9,12),1,W-1)];
   for(const m of mates){const q=o.pl.filter(q=>q.role!=='GK').sort((a,c)=>hyp(a.x-m.spT[0],a.y-m.spT[1])-hyp(c.x-m.spT[0],c.y-m.spT[1]))[0];if(q&&!q.spT){const og=this.ownG(o);const dx=og[0]-m.spT[0],dy=og[1]-m.spT[1],d=hyp(dx,dy)||1;q.spT=[m.spT[0]+dx/d*1.6,m.spT[1]+dy/d*1.6];}}}
  // ضربة حرة: الزملاء (غير المنفذ) يبعدوا ٤ م عن الكورة، والخصم ٩٫١٥ م (الحائط بس مستثنى) — ويثبتوا مكانهم لحد ما الكورة تتلعب
  if(kind==='fk'||kind==='corner'||kind==='throw'){const mn=kind==='throw'?2:4;for(const q of t.pl){if(q===tk||q.role==='GK'||q.off)continue;if(q.spT&&hyp(q.spT[0]-x,q.spT[1]-y)>=mn)continue;const d=hyp(q.x-x,q.y-y);if(d<mn){let ux=(q.x-x)/(d||1),uy=(q.y-y)/(d||1);if(d<.05){ux=-fy||0;uy=fx||1;}q.x=clamp(x+ux*mn,-1,L+1);q.y=clamp(y+uy*mn,-1,W+1);q.vx=q.vy=0;q.spT=[q.x,q.y];}}}
  for(const q of o.pl){if(q.wall){q.wall=0;continue;}if(kind==='pen')continue;const md=kind==='fk'?9.5:kind==='throw'?2:7;if(q.spT&&hyp(q.spT[0]-x,q.spT[1]-y)<md-.05){const ds=hyp(q.spT[0]-x,q.spT[1]-y)||1;q.spT=[x+(q.spT[0]-x)/ds*md,y+(q.spT[1]-y)/ds*md];if(hyp(q.x-x,q.y-y)<md){q.x=q.spT[0];q.y=q.spT[1];q.vx=q.vy=0;}}if(q.spT)continue;const d=hyp(q.x-x,q.y-y);if(d<md){const f=(md-d)/(d||1);q.x+=(q.x-x)*f;q.y+=(q.y-y)*f;q.x=clamp(q.x,-2,L+2);q.y=clamp(q.y,-2,W+2);q.vx=q.vy=0;if(kind==='fk')q.spT=[q.x,q.y];}}
  this.phase='restart';this.pt=kind==='pen'?1.4:kind==='fk'?1:.45;/* (v278) رمية/ركنية/ضربة مرمى أسرع */if(kind!=='pen'&&this.flushSubs())this.pt=Math.max(this.pt,2.4);
  this.banner={t:{corner:'ركنية',gk:'ضربة مرمى',throw:'رمية تماس',fk:'ضربة حرة',pen:'ضربة جزاء!'}[kind],life:kind==='pen'?2:1.1,small:kind!=='pen'};
  const h=this.human;if(h&&!h.lock&&!h.auto&&ti===h.team){h.ctrl=tk;tk.gkHoldT=0;tk.gkHint=0;}if(h&&h.ctrl===tk)tk.hold=0;
  if(kind==='corner')this.ev('corner');if(kind==='fk'&&hyp(g[0]-x,g[1]-y)<30)this.ev('fk');
  if(!this.demo||1)this.beginWalk(prev,kind==='gk'?1.5:(kind==='throw'||kind==='corner')?1.7:2.6);
  SFX.whistle(1);}
 boxSetup(t,o,tk,x,y,corner){const ga=this.attG(t),d=t.dir,side=Math.sign(y-CY)||1;
  const spots=corner?[[5,side*3],[6.5,-side*3.5],[11,side*.5],[8.5,-side*.5],[16,side*6]]:[[11,side*4],[12,-side*2],[13,-side*7],[10,side*9]];
  const att=t.pl.filter(p=>p!==tk&&p.role!=='GK'&&(p.role!=='DF'||p.i===2||p.i===3)).sort((a,c)=>(c.st.phys+c.st.shot)-(a.st.phys+a.st.shot)).slice(0,spots.length);
  const defs=o.pl.filter(p=>p.role!=='GK'&&!p.wallP).sort((a,c)=>(c.st.def+c.st.phys)-(a.st.def+a.st.phys));
  att.forEach((p,j)=>{const sx=ga[0]-d*(spots[j][0]+R(-.8,.8)),sy=CY+spots[j][1]+R(-.8,.8);p.spT=[sx,sy];p.x=ga[0]-d*(spots[j][0]+R(2,5));p.y=sy+R(-3,3);p.vx=p.vy=0;
   const q=defs.shift();if(q){const dx=ga[0]-sx,dy=CY-sy,dd=hyp(dx,dy)||1;q.spT=[sx+dx/dd*.9,sy+dy/dd*.9];q.x=q.spT[0];q.y=q.spT[1];q.vx=q.vy=0;}});
  if(corner){const q=defs.shift();if(q){q.spT=[ga[0]-d*1,CY+side*2.6];q.x=q.spT[0];q.y=q.spT[1];}}}
 goal(si){if(this.pso&&this.pso.on){if(this.pso.kicked&&!this.pso.res)this.psoKickEnd(true);return;}this.score[si]++;const b=this.ball,sc=b.last,SH=b.shot;let scorer=null,assist=null;
  // التسديدة الحية (لو موجودة) هي اللي جابت الجون: الجون للمسدد حتى لو الحارس لمسها أو خبطت القايم، أو لمست مدافع وهي كانت رايحة على المرمى.
  // لو لمست مدافع وهي كانت برا المرمى يبقى هدف عكسي. ومفيش تسديدة زيادة بتتحسب للجون ده.
  const SR=this.shotLive(),RE=!SR&&b.sr&&b.sr.out==='saved'&&b.sr.team===si&&b.last&&b.last===b.sr.endBy&&this.time-b.sr.tEnd<2.5?b.sr:null;
  const LS=SR&&SR.team===si?SR:RE;let credit=sc&&sc.team.idx===si?sc:null;
  if(LS&&!credit&&(LS.gkTouched||LS.wood||RE||(LS.deflected&&LS.onT)))credit=LS.by;
  if(LS){LS.out=credit?'goal':'own_goal';LS.endBy=credit||sc;LS.tEnd=this.time;if(RE)LS.fumble=true;}
  if(credit&&LS&&credit===LS.by){scorer=credit;credit.stats.g++;if(!LS.sot){credit.stats.sot++;LS.sot=true;}if(b.passer&&b.passer!==credit&&b.passer.team.idx===si&&!b.passer.off&&this.time-b.passT<6){b.passer.stats.a++;assist=b.passer;}else if(b.asst&&b.asst!==credit&&b.asst.team.idx===si&&!b.asst.off&&this.time-b.asstT<6){b.asst.stats.a++;assist=b.asst;}}/* (v320) لو مفيش تمريرة محسوبة، الأسيست لآخر زميل لمس الكورة قبل المسدد (من غير ما الخصم يلمسها بينهم) */
  else if(sc&&sc.team.idx===si){scorer=sc;sc.stats.g++;if(b.shot&&b.shot.by===sc)sc.stats.sot++;else if(!b.shot){sc.stats.sh++;sc.stats.sot++;this.shotsT[si]++;(this.shotLog=this.shotLog||[]).push({n:this.shotLog.length+1,by:sc,team:si,t:this.time,min:this.minute(),implicit:true,out:'goal',sot:true});}if(b.passer&&b.passer!==sc&&b.passer.team.idx===si&&!b.passer.off&&this.time-b.passT<6){b.passer.stats.a++;assist=b.passer;}else if(b.asst&&b.asst!==sc&&b.asst.team.idx===si&&!b.asst.off&&this.time-b.asstT<6){b.asst.stats.a++;assist=b.asst;}}
  this.events.push({type:'goal',team:si,min:this.minute(),name:scorer?scorer.name:'هدف عكسي',star:!!(scorer&&scorer.star),assist:assist?assist.name:null,astar:!!(assist&&assist.star),pen:!!(b.shot&&b.shot.pen)});
  if(b.owner){b.vx=b.owner.vx;b.vy=b.owner.vy;b.owner=null;}b.passFrom=null;b.shot=null;this.pen=null;
  this.netHit={x:b.x,y:b.y,z:b.z,t0:null};this.phase='goal';this.pt=this.demo?3.2:6.4;this.goalT=0;this.kickTeam=1-si;this.celebrator=scorer;this.celPick=Math.random();this.rpDir=this.t[si].dir;this.shake=1;
  this.bq=null;this.banner={t:'جووووول!',s:scorer?scorer.name+(assist?' · صناعة '+assist.name:''):'هدف عكسي',life:2.6,goal:true,team:si};SFX.roar();vib([60,40,120]);
  this.ev('goal',{scorer,assist,team:si,star:!!(scorer&&scorer.star),astar:!!(assist&&assist.star),pen:!!(SH&&SH.pen),hdr:!!(SH&&SH.hdr),far:!!(SH&&SH.d>22)});}
 /* ===== v214: ضربات الترجيح (بتستعمل ميكانيكا الجزاء الموجودة، والسكور بتاع الماتش ما بيتغيّرش) ===== */
 psoStart(){const first=Math.random()<.5?0:1;const L2=this.t.map((t,i)=>{const l=t.pl.filter(q=>q.role!=='GK'&&!q.off).sort((a,c)=>c.st.shot-a.st.shot);const st=t.star&&!t.star.off&&l.includes(t.star)?t.star:null;if(st&&i===0){l.splice(l.indexOf(st),1);l.unshift(st);}return l.length?l:t.pl.slice();});
  this.pso={on:true,k:[0,0],n:[0,0],log:[[],[]],ti:first,first,list:L2,t:2.6,tk:null,kicked:false,res:0,wait:0,first5:true};
  this.phase='pso';this.ff=false;this.banner={t:'ضربات الترجيح',s:'٥ ضربات لكل فريق',life:2.5};SFX.whistle(2);SFX.crowd(.2,.3);this.pen=null;this.restartKind=null;const b=this.ball;b.owner=null;b.shot=null;b.vx=b.vy=b.vz=0;}
 psoDone(){const P=this.pso,k=P.k,n=P.n;const r0=Math.max(0,5-n[0]),r1=Math.max(0,5-n[1]);if(n[0]<=5&&n[1]<=5&&!(n[0]===5&&n[1]===5)){if(k[0]>k[1]+r1)return true;if(k[1]>k[0]+r0)return true;return false;}return n[0]===n[1]&&k[0]!==k[1];}
 psoNext(){const P=this.pso;if(this.psoDone()){P.on=false;this.phase='end';this.ff=false;SFX.whistle(3);SFX.crowd(.2,.3);const w=P.k[0]>P.k[1]?0:1;this.banner={t:'نهاية الماتش',s:'\u2066ترجيح '+P.k[0]+' - '+P.k[1]+'\u2069',life:3.4,goal:w===0,team:w};const r=this.result();setTimeout(()=>{if(App.match===this&&this.onEnd)this.onEnd(r);},3000);return;}
  const ti=P.first===0?(P.n[0]+P.n[1])%2:1-(P.n[0]+P.n[1])%2;const t=this.t[ti],l=P.list[ti];P.ti=ti;P.tk=l[P.n[ti]%l.length];P.kicked=false;P.res=0;P.wait=0;/* v229: الترجيح كله على مرمى واحد: الضارب بيهاجم المرمى اللي عند x=L والحارس التاني فيه */for(const q of this.t){const nd=q.idx===ti?1:-1;if(q.dir!==nd){q.dir=nd;q.gkKit=q.dir===1?'#26A69A':'#F06292';q._c=null;}}P.kk=P.tk;this.restart('pen',ti);P.tk=null;this.psoLine();
  const sd=P.n[0]>=5&&P.n[1]>=5;this.banner={t:sd?'ضربة حاسمة':'ضربة جزاء',s:'\u2066'+P.k[0]+' - '+P.k[1]+'\u2069',life:1.6,small:true};}
 /* v229: في الترجيح كل اللاعيبة ما عدا الضارب وحارس الفريق التاني بيقفوا في دايرة النص (صفين، كل فريق في جنب) بدل ما كانوا بيتفرقوا في الملعب */
 psoLine(){const P=this.pso;if(!P||!P.kk)return;const kt=P.kk.team,gk=this.gkOf(this.other(kt));P.slots=new Map();for(const t of this.t){let j=0;for(const p of t.pl){if(p===P.kk||p===gk||p.off)continue;P.slots.set(p,[CX+(t.idx===0?-3.2:3.2),CY-9+j*1.75]);j++;}}this.psoHoldBy();}
 psoHoldBy(){const P=this.pso;if(!P||!P.slots)return;for(const [p,s] of P.slots){const fx=s[0]<CX?1:-1;if(this.walk){if(p.wT||hyp(p.x-s[0],p.y-s[1])>.3){p.wT=[s[0],s[1],fx,0];p.wV=p.wV||8;}p.des=null;p.tgt=null;continue;}p.x=s[0];p.y=s[1];p.vx=p.vy=0;p.des=null;p.tgt=null;p.fx=fx;p.fy=0;}}
 psoTick(dt){const P=this.pso;if(P.res)return;const b=this.ball;this.psoHoldBy();
  if(!P.kicked){if(this.phase==='play'&&this.restartKind==='pen'){P.wait+=dt;if(P.wait>14){const tk=b.owner;if(tk&&!tk.pend)this.shoot(tk,R(.5,.85),pick([-1,-.5,0,.5,1]));}}return;}
  if((!b.shot&&this.time-P.kt>.25)||this.time-P.kt>6)this.psoKickEnd(false);}
 psoKickEnd(scored){const P=this.pso;if(!P||P.res)return;P.res=1;const ti=P.ti,b=this.ball;P.n[ti]++;if(scored)P.k[ti]++;P.log[ti].push(scored?1:0);
  /* الضربة مش بتتحسب في إحصائيات الماتش */
  const sh=P.sh,sr=P.sr;if(sh&&sh.stats){sh.stats.sh=Math.max(0,sh.stats.sh-1);if(sr&&sr.sot)sh.stats.sot=Math.max(0,sh.stats.sot-1);}this.shotsT[ti]=Math.max(0,this.shotsT[ti]-1);if(sr&&this.shotLog){const i=this.shotLog.indexOf(sr);if(i>=0)this.shotLog.splice(i,1);}
  b.shot=null;this.pen=null;if(b.owner){b.owner=null;}if(scored){b.vx*=.2;b.vy*=.2;SFX.roar();vib([60,40,120]);}else{SFX.ooh();}
  this.banner={t:scored?'جووووول!':(sh&&this.t[1-ti].pl.some(q=>q.role==='GK'&&hyp(q.x-b.x,q.y-b.y)<3.2)?'تصدّى الحارس!':'ضاعت!'),s:'\u2066'+P.k[0]+' - '+P.k[1]+'\u2069',life:1.8,goal:scored,team:ti};
  this.phase='pso';P.t=scored?2.2:1.8;this.pso.tk=null;}
 /* v229: هل لازم صافرة النهاية تستنى؟ السقف: بعد الوقت المحتسب بـ halfLen*0.1 (حوالي 4.5 دقيقة لعب، 12 ثانية فعلية في الماتش العادي) الصافرة بتتصفّر مهما حصل */
 endHold(hl){if(this.pso||this.demo||this.ht<hl)return false;if(this.ht>hl+this.halfLen*.22)return false;/* (v302) سقف أطول وهجمة أوسع (52 م من المرمى بدل 40) */const P=this.phase,b=this.ball;
  if(P==='restart'){const k=this.restartKind;return k==='fk'||k==='pen'||k==='corner';}
  if(P!=='play')return false;if(this.pen)return true;if(b.shot)return true;const o=b.owner;if(!o){/* v246: كرة طايرة/سايبة (تمريرة طويلة) من فريق قريب من مرمى الخصم = الهجمة تكمل */const q=b.last;if(!q||!q.team||q.team.idx<0)return false;const g2=this.attG(q.team);return hyp(b.x-g2[0],(b.y-g2[1])*.8)<52;}if(!o.team||o.team.idx<0)return false;const g=this.attG(o.team);return hyp(b.x-g[0],(b.y-g[1])*.8)<52;}
 celebrate(){const c=this.celebrator;for(const p of this.all){p.des=null;p.tgt=null;}
  if(c&&!c.off){
   // جري قصير وبعدين المحتفل بيقف يحتفل قدام الكاميرا بدل ما يفضل يجري للركنية طول وقت الاحتفال
   if(!c._celOrigin||c._celGoal!==this.events.length){c._celOrigin=[c.x,c.y];c._celGoal=this.events.length;}
   const moving=this.goalT<1.45,origin=c._celOrigin;
   if(moving)this.go(c,[clamp(origin[0]+c.team.dir*3.2,3,L-3),clamp(origin[1]-2,3,W-3)],.8);
   for(const p of c.team.pl){if(p===c||p.role==='GK'||p.off||hyp(p.x-c.x,p.y-c.y)>30)continue;
    const d=hyp(p.x-c.x,p.y-c.y);if(this.goalT<2.3&&d>2.2)this.go(p,[c.x-c.team.dir*(1.6+(p.i%3)*.65),c.y+(p.i%2?1:-1)*(1.1+(p.i%3)*.45)],.75);
   }
  }}
 result(){const s=this.t[0].star;if(s&&s.stats){s.stats.ownPct=s.tT>20?(s.ownT||0)/s.tT:null;}const tp=this.possF[0]+this.possF[1]||1;return{score:this.score.slice(),et:!!this.et,pso:this.pso?[this.pso.k[0],this.pso.k[1]]:null,events:this.events.slice(),star:s?Object.assign({},s.stats,{stam:Math.round(s.stam),off:s.off}):null,inj:this.starInj,poss:Math.round(this.possF[0]/tp*100),shots:this.shotsT.slice(),shotMap:(this.shotLog||[]).filter(q=>q.sx!==undefined&&q.team===0).map(q=>({x:+q.sx.toFixed(1),y:+q.sy.toFixed(1),o:q.out==='goal'?2:(q.sot||q.out==='saved')?1:0,m:q.min})),pl:this.t.flatMap((t,ti)=>t.pl.concat(t.off||[]).filter(p=>p.stats&&(p.stats.p||p.stats.tk||p.stats.g||p.stats.sh||p.role==='GK')).map(p=>({n:p.name,num:p.num,ti,me:!!(p.star&&ti===0),st:Object.assign({},p.stats)})))};}
}
if(typeof window!=='undefined')window.__V93_CORE_TOUCH_CONTROL=true;
function dG2(p,g){return hyp(g[0]-p.x,g[1]-p.y);}
function lum(c){const n=parseInt(c.slice(1),16);return(.299*((n>>16)&255)+.587*((n>>8)&255)+.114*(n&255))/255;}
