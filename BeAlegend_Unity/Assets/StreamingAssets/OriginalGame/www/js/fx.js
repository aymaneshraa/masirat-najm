// كن أسطورة — المؤثرات: جزيئات (كونفيتي وألعاب نارية)، فلاش، مطر، تعليق نصي وصوتي، طبقة الأسماء والرادار
'use strict';
const FX={parts:[],flash:0,flashCol:'255,255,255',drops:null,
 confetti(n,cols){const w=innerWidth;cols=cols||['#F4BD32','#F5C542','#FFFFFF','#4FC3F7','#FF5A5F'];for(let i=0;i<n;i++)this.parts.push({k:'c',x:Math.random()*w,y:-20-Math.random()*innerHeight*.5,vx:R(-40,40),vy:R(80,220),r:Math.random()*6,vr:R(-8,8),w:R(5,10),h:R(8,14),c:pick(cols),life:R(3,5)});},
 firework(x,y,col){const n=46;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=R(120,260);this.parts.push({k:'s',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,c:col,life:R(.9,1.5),max:1.5});}},
 fireworks(cnt){const w=innerWidth,h=innerHeight;for(let i=0;i<cnt;i++)setTimeout(()=>{this.firework(R(w*.15,w*.85),R(h*.08,h*.4),pick(['#F5C542','#F4BD32','#FF5A5F','#4FC3F7','#FFFFFF']));SFX.kick(.15);},i*280);},
 flashOn(a,col){this.flash=Math.max(this.flash,a);this.flashCol=col||'255,255,255';},
 goal(ours,big){this.flashOn(ours?.75:.35);if(ours){this.confetti(big?220:150);this.fireworks(big?7:4);}},
 update(dt){this.flash=Math.max(0,this.flash-dt*2.2);const p=this.parts;for(let i=p.length-1;i>=0;i--){const q=p[i];q.life-=dt;if(q.life<=0){p.splice(i,1);continue;}if(q.k==='c'){q.vy+=30*dt;q.vx+=Math.sin(q.life*3)*20*dt;q.r+=q.vr*dt;}else if(q.k==='s'){q.vy+=140*dt;q.vx*=.985;q.vy*=.985;}q.x+=q.vx*dt;q.y+=q.vy*dt;}},
 draw(ctx,w,h,m){
  if(m&&m.rain&&!m.demo){if(!this.drops){this.drops=[];for(let i=0;i<160;i++)this.drops.push({x:Math.random()*w,y:Math.random()*h,l:R(10,22),s:R(700,1100)});}ctx.strokeStyle='rgba(190,210,255,.32)';ctx.lineWidth=1.2;ctx.beginPath();for(const d of this.drops){d.y+=d.s/60;d.x-=d.s/60*.18;if(d.y>h){d.y=-d.l;d.x=Math.random()*w*1.2;}ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-d.l*.18,d.y+d.l);}ctx.stroke();ctx.fillStyle='rgba(40,60,90,.12)';ctx.fillRect(0,0,w,h);}
  for(const q of this.parts){if(q.k==='c'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.r);ctx.fillStyle=q.c;ctx.globalAlpha=Math.min(1,q.life);ctx.fillRect(-q.w/2,-q.h/2,q.w,q.h*Math.abs(Math.cos(q.r*1.7)));ctx.restore();}}
  ctx.save();ctx.globalCompositeOperation='lighter';for(const q of this.parts){if(q.k==='s'||q.k==='t'){ctx.globalAlpha=Math.max(0,q.life/q.max);ctx.fillStyle=q.c;ctx.beginPath();ctx.arc(q.x,q.y,q.r||2.2,0,7);ctx.fill();}}ctx.restore();ctx.globalAlpha=1;
  if(this.flash>0){ctx.fillStyle=`rgba(${this.flashCol},${this.flash})`;ctx.fillRect(0,0,w,h);}}
};
/* ---------- طبقة الأسماء والرادار فوق الماتش ---------- */
function drawOverlay(ctx,m,w,h,proj){ctx.clearRect(0,0,w,h);if(typeof App!=='undefined'&&(App.match!==m||!((_o)=>_o==null?void 0:_o.classList.contains('on'))(document.getElementById('hud'))))return;
 if(m.demo||m.phase==='intro'||m.phase==='replay'){FX.draw(ctx,w,h,m);return;}
 const h0=m.human;ctx.textAlign='center';ctx.textBaseline='bottom';
 if(h0&&h0.ctrl&&!h0.ctrl.off){const c=h0.ctrl,g=proj(c.x,c.y,2.25);if(g){ctx.fillStyle='#F4BD32';ctx.beginPath();ctx.moveTo(g.x,g.y+2);ctx.lineTo(g.x-6,g.y-7);ctx.lineTo(g.x+6,g.y-7);ctx.closePath();ctx.fill();
  ctx.font='700 9px Changa, sans-serif';const nm=typeof lastName==='function'?lastName(c.name):c.name.split(' ').slice(-1)[0];const tw=Math.max(ctx.measureText(nm).width+12,40);ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.strokeStyle='rgba(7,11,22,.9)';ctx.strokeText(nm,g.x,g.y-13);ctx.fillStyle='#EEF2FF';ctx.fillText(nm,g.x,g.y-13);
  const st=c.stam/100;ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(g.x-tw/2+4,g.y-12,tw-8,3);ctx.fillStyle=st>.5?'#F4BD32':st>.25?'#F5C542':'#FF5A5F';ctx.fillRect(g.x-tw/2+4,g.y-12,(tw-8)*st,3);
  if(c.inj){ctx.fillStyle='#FF5A5F';ctx.font='800 12px Changa, sans-serif';ctx.fillText('مصاب',g.x,g.y-32);}
  if(h0.charge>=0||h0.crossCharge>=0){const cross=h0.crossCharge>=0,pw=Math.min(1,cross?h0.crossCharge:h0.charge);ctx.fillStyle='rgba(7,11,22,.85)';ctx.fillRect(g.x-28,g.y-44,56,9);ctx.fillStyle=pw>.85?'#FF5A5F':pw>.6?'#F5C542':'#F4BD32';ctx.fillRect(g.x-27,g.y-43,54*pw,7);if(cross){ctx.font='700 10px Changa';ctx.fillStyle='#fff';ctx.fillText('قوة العرضية',g.x,g.y-48);}}
  const penW=m.restartKind==='pen'&&m.pen&&!m.pen.live&&m.ball.owner===c;if((h0.charge>=0||penW)&&m.ball.owner===c){const g2=m.attG(c.team),pw=Math.min(1,Math.max(0,h0.charge)),a=h0.aimNow||0,pn=m.restartKind==='pen';const ty=(!pn&&h0.stickTy!=null&&!penW)?h0.stickTy:CY+a*(pn?2.9:h0.fin?3.05:2.7),q=proj(g2[0],ty,pn?.35+pw*1.4:.25+pw*1.3);
   if(q){const col=pn?(pw>.85?'#FF5A5F':pw>=.45?'#F4BD32':'#F5C542'):pw>.88?'#FF5A5F':pw>.6?'#F5C542':'#F4BD32';ctx.save();ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=4;ctx.beginPath();ctx.arc(q.x,q.y,10,0,6.2832);ctx.stroke();ctx.beginPath();ctx.moveTo(q.x-15,q.y);ctx.lineTo(q.x-5,q.y);ctx.moveTo(q.x+5,q.y);ctx.lineTo(q.x+15,q.y);ctx.moveTo(q.x,q.y-15);ctx.lineTo(q.x,q.y-5);ctx.moveTo(q.x,q.y+5);ctx.lineTo(q.x,q.y+15);ctx.stroke();
    if(!pn){const bq=proj(m.ball.x,m.ball.y,.15);if(bq){let dx=q.x-bq.x,dy=q.y-bq.y;const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;const len=20+pw*10,sx=bq.x+dx*10,sy=bq.y+dy*14,ex=sx+dx*len,ey=sy+dy*len;ctx.save();ctx.lineCap='round';ctx.globalAlpha=.55;ctx.shadowBlur=0;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex-dx*8,ey-dy*8);ctx.stroke();ctx.beginPath();ctx.moveTo(ex+dx*4,ey+dy*4);ctx.lineTo(ex-dx*6-dy*4,ey-dy*6+dx*4);ctx.lineTo(ex-dx*6+dy*4,ey-dy*6-dx*4);ctx.closePath();ctx.fill();ctx.restore();}}
    if(pn){const bw=84,bx=q.x-bw/2,by=q.y+22;ctx.fillStyle='rgba(7,11,22,.8)';ctx.fillRect(bx-2,by-2,bw+4,10);ctx.fillStyle='#F5C542';ctx.fillRect(bx,by,bw*.45,6);ctx.fillStyle='#4C9A2A';ctx.fillRect(bx+bw*.45,by,bw*.4,6);ctx.fillStyle='#FF5A5F';ctx.fillRect(bx+bw*.85,by,bw*.15,6);ctx.fillStyle='#fff';ctx.fillRect(bx+bw*pw-1,by-3,3,12);}
    if(h0.fin){ctx.font='800 11px Changa, sans-serif';ctx.fillStyle='#F5C542';ctx.fillText('لفّة',q.x,q.y-17);}ctx.restore();}}
  if(h0.call>0){ctx.fillStyle='#F5C542';ctx.font='800 14px Changa, sans-serif';ctx.fillText('اطلب!',g.x,g.y-46);}}}
 const carrier=m.ball.owner;if(carrier&&!carrier.off&&carrier!==(h0==null?void 0:h0.ctrl)){const g=proj(carrier.x,carrier.y,2.25);if(g){const label=typeof lastName==='function'?lastName(carrier.name):String(carrier.name||'');ctx.font='700 9px Changa, sans-serif';const tw=Math.max(ctx.measureText(label).width+12,40);ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.strokeStyle='rgba(7,11,22,.9)';ctx.strokeText(label,g.x,g.y-13);ctx.fillStyle=carrier.team.idx===(((_o)=>_o!=null?_o:0)(h0==null?void 0:h0.team))?'#F4BD32':'#FFFFFF';ctx.fillText(label,g.x,g.y-13);}}
 for(const p of m.all){if(!p.star||p.off||(h0&&p===h0.ctrl)||p===carrier)continue;const g=proj(p.x,p.y,2.2);if(!g)continue;ctx.fillStyle='#F5C542';ctx.font='800 9px Changa, sans-serif';ctx.fillText('★ '+p.name.split(' ').slice(-1)[0],g.x,g.y);}
 if(m.pen&&!m.pen.live&&m.ball.owner&&h0&&m.ball.owner===h0.ctrl){const tx='ثبّت القوة في الأخضر وسيب',tw=Math.min(w-24,230);ctx.font='700 13px Changa, sans-serif';ctx.fillStyle='rgba(7,11,22,.75)';ctx.fillRect(w/2-tw/2,h*.2,tw,24);ctx.fillStyle='#F5C542';ctx.fillText(tx,w/2,h*.2+17);}
 {/* v200: الميني ماب يبهت لو الكورة أو منفذ الكرة الثابتة وراه */const bg=proj(m.ball.x,m.ball.y,m.ball.z),rw=Math.min(104,w*.12),rh=rw*W/L;const hid=bg&&bg.x>(w-rw)/2-46&&bg.x<(w+rw)/2+46&&bg.y>h-rh-60;if(hid)ctx.globalAlpha=.15;m.radar(ctx,w,h);ctx.globalAlpha=1;}
 const bb0=m.ball;{/* v346: أثر الكورة: ذيل للكور الملفوفة والتسديدات القوية + غبارة عند الارتداد القوي */if(bb0.skidN!==FX._skidN){FX._skidN=bb0.skidN;const g0=proj(bb0.x,bb0.y,.05);if(g0)for(let i=0;i<6;i++)FX.parts.push({k:'t',x:g0.x,y:g0.y,vx:R(-26,26),vy:R(-34,-8),life:.35,max:.35,c:'#D8D2B8',r:1.8});}}
 if(!bb0.owner&&!bb0.inHands&&m.phase==='play'){const sp0=Math.hypot(bb0.vx,bb0.vy),curl=Math.abs(bb0.sw||0)>.03,dip=(bb0.tw||0)>3&&bb0.dipS!=null,hot=!!bb0.shot&&sp0>19;if(sp0>14&&(curl||dip||hot||sp0>24)){const g0=proj(bb0.x,bb0.y,(bb0.z||0)+.1);if(g0&&FX.parts.length<400)FX.parts.push({k:'t',x:g0.x,y:g0.y,vx:0,vy:0,life:curl||dip?.45:.28,max:curl||dip?.45:.28,c:dip?'#B8FFB0':curl?'#7FD4FF':'#FFE9A8',r:curl||dip?2.6:2});}}FX.draw(ctx,w,h,m);}
/* ---------- التعليق الصوتي (ملفات متولدة بالذكاء الاصطناعي وقت البناء) ---------- */
/* التعليق الصوتي: ملفات «Arabic Commentary Pack» (audio/comm). المستخدم بيشغّله أو يقفله من الإعدادات (voice). التعليق المولّد قبل كده (TTS وصوت GitHub) اتلغى */
/* ---------- مخزن باقة التعليق على الموبايل (بره ملف الحفظ تماماً) ----------
   على الأندرويد: Capacitor Filesystem في فولدر 'commentary' جوه Directory.Data. في المتصفح: Cache API (للتجربة بس).
   مفيش أي حاجة بتتكتب في localStorage أو ملف الحفظ. ملف manifest.json بيتكتب آخر حاجة = علامة إن الباقة كاملة */
const VStore={dir:'commentary',D:'DATA',
 fs(){const P=window.Capacitor&&window.Capacitor.Plugins;return P&&P.Filesystem&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()?P.Filesystem:null;},
 b64(ab){const u=new Uint8Array(ab);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);},
 unb64(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;},
 async cache(){return caches.open('masiret-voice-v1');},
 async put(name,ab){const F=this.fs();if(F){await F.writeFile({path:this.dir+'/'+name,data:this.b64(ab),directory:this.D,recursive:true});return;}const c=await this.cache();await c.put('/__voice/'+name,new Response(ab));},
 async get(name){const F=this.fs();if(F){try{const r=await F.readFile({path:this.dir+'/'+name,directory:this.D});return typeof r.data==='string'?this.unb64(r.data):await r.data.arrayBuffer();}catch(e){return null;}}try{const c=await this.cache(),r=await c.match('/__voice/'+name);return r?await r.arrayBuffer():null;}catch(e){return null;}},
 async names(){const out=new Set();const F=this.fs();try{if(F){const r=await F.readdir({path:this.dir,directory:this.D});for(const f of(r.files||[]))out.add(typeof f==='string'?f:f.name);}else{const c=await this.cache();for(const q of await c.keys())out.add(q.url.split('/__voice/')[1]);}}catch(e){}return out;},
 async clear(){const F=this.fs();try{if(F)await F.rmdir({path:this.dir,directory:this.D,recursive:true});else await caches.delete('masiret-voice-v1');}catch(e){}}
};
const Voice={on:false,ready:false,man:null,buf:{},cur:null,last:0,lastI:{},base:'audio/comm/',
 async init(){this.ready=false;this.buf={};this.src=null;
  try{const ab=await VStore.get('manifest.json');if(ab){const m=JSON.parse(new TextDecoder().decode(ab));if(m&&m.lines){this.man=m;this.ready=true;this.src='local';}}}catch(e){}
  this.nset=new Set(this.ready&&this.man.names?this.man.names:[]);
  if(!this.ready){for(const b of ['audio/comm_test/']){this.base=b;try{const r=await fetch(b+'manifest.json',{cache:'no-store'});if(r.ok){const m=await r.json();if(m&&m.lines){this.man=m;this.ready=true;this.src='bundled';break;}}}catch(e){}}}
  if(typeof applyAudioSettings==='function')applyAudioSettings();},
 /* روابط الاستضافة المجانية (GitHub). الأول raw وبعده jsDelivr كاحتياطي. الباقة نسخة ثابتة في فولدر: voice-pack/gulf-v1 */
 BASES:['https://omaribrahem211-svg.github.io/masiret-voice/gulf-v1/','https://cdn.jsdelivr.net/gh/omaribrahem211-svg/omaribrahem211-svg.github.io@main/masiret-voice/gulf-v1/','https://raw.githubusercontent.com/omaribrahem211-svg/masiret-nagm/main/voice-pack/gulf-v1/'],
 packTotal:0,
 async fetchBin(file,bases){let last=null;for(const b of bases){try{const r=await fetch(b+file,{cache:'no-store'});if(r.ok)return{ab:await r.arrayBuffer(),base:b};last=new Error('http '+r.status);}catch(e){last=e;}}throw last||new Error('fetch');},
 /* تحميل الباقة: 4 طلبات في نفس الوقت، كل مقطع بيجرب مرتين كمان، اللي نزل قبل كده بيتخطّى (استكمال). prog(done,total,failed) */
 async download(prog){if(this.dl)return{ok:false,why:'busy'};this.dl=true;try{
  let bases=this.BASES.slice(),mb;try{mb=await this.fetchBin('manifest.json',bases);}catch(e){return{ok:false,why:'manifest'};}
  bases=[mb.base].concat(bases.filter(x=>x!==mb.base));const man=JSON.parse(new TextDecoder().decode(mb.ab));if(!man||!man.lines)return{ok:false,why:'manifest'};
  const ext=man.ext||'mp3',files=[];for(const k of Object.keys(man.lines))for(let i=0;i<man.lines[k];i++)files.push(k+'_'+i+'.'+ext);const nfiles=(man.names||[]).map(n=>n+'.'+ext);/* v213: مقاطع الأسماء اختيارية، لو واحد فشل مبيبوّظش التحميل ولا بيتحسب فشل */
  const have=await VStore.names();const todo=files.filter(f=>!have.has(f)).concat(nfiles.filter(f=>!have.has(f)));const nset0=new Set(nfiles);let done=files.length+nfiles.length-todo.length,fail=[],bytes=0;const tot=files.length+nfiles.length;if(prog)prog(done,tot,0,bytes);
  let idx=0;const worker=async()=>{while(idx<todo.length){const f=todo[idx++];let ok=false;for(let a=0;a<3&&!ok;a++){try{const r=await this.fetchBin(f,bases);if(!r.ab.byteLength)throw new Error('empty');await VStore.put(f,r.ab);bytes+=r.ab.byteLength;ok=true;}catch(e){await new Promise(r=>setTimeout(r,400*(a+1)));}}
   if(ok)done++;else if(!nset0.has(f))fail.push(f);if(prog)prog(done,tot,fail.length,bytes);}};
  await Promise.all([worker(),worker(),worker(),worker()]);
  if(fail.length)return{ok:false,why:'files',failed:fail,done,total:files.length};
  if(man.names){const h2=await VStore.names();man.names=man.names.filter(n=>h2.has(n+'.'+ext));}await VStore.put('manifest.json',new TextEncoder().encode(JSON.stringify(man)).buffer);await this.init();return{ok:true,total:files.length,bytes};
 }finally{this.dl=false;}},
 async remove(){this.stop();await VStore.clear();this.buf={};this.man=null;this.ready=false;this.src=null;await this.init();},
 /* اسم بديل لو النوع مالوش ملف (باقة تجريبية فيها 8 أنواع بس) */
 ALIAS:{intro:'kickoff',goal_star:'goal',goal_late:'goal',goal_equal:'goal',goal_lead:'goal',goal_comeback:'goal',goal_header:'goal',goal_long:'goal',goal_pen:'goal',save:'save_great',save_catch:'save_great',save_parry:'save_great',gk_rush:'save_great',shot_long:'shot',miss:'miss_big'},
 key(k){return this.man&&this.man.lines[k]>0?k:(this.ALIAS[k]||k);},
 has(k){return this.ready&&this.man.lines[this.key(k)]>0;},
 load(k,i){return this.loadF(k+'_'+i);},
 async loadF(f){const url=(this.src==='local'?'local/':this.base)+f+'.'+(this.man.ext||'m4a');if(this.buf[url])return this.buf[url];if(!SFX.ctx)return null;const ab=this.src==='local'?await VStore.get(f+'.'+(this.man.ext||'m4a')):await(await fetch(url)).arrayBuffer();if(!ab)return null;const b=await new Promise((ok,no)=>SFX.ctx.decodeAudioData(ab,ok,no));this.buf[url]=b;
  // سقف الذاكرة: 40 مقطع مفكوك كحد أقصى — الأقدم بيتشال (موبايلات ضعيفة). المقطع بتاع اللحظة بينضاف للآخر
  const ks=Object.keys(this.buf);if(ks.length>40){for(const u of ks.slice(0,ks.length-40))delete this.buf[u];}
  return b;},
 // تحميل كسول: مفيش فك لكل المقاطع أول الماتش (كان بيكلّف مئات الميجا ذاكرة وتقطيع على الموبايلات الضعيفة). بنسخّن أشهر الجمل بس، والباقي بيتفك عند أول استخدام
 preload(){if(!this.on||!this.ready||!SFX.ctx)return;const warm=['intro','kickoff','star_ball','goal_star','goal_conc','half'];for(const k of warm){const n=this.man.lines[k]||0;for(let i=0;i<Math.min(n,2);i++)this.load(k,i).catch(()=>{});}},
 // k = نوع الجملة، idx = أرقام الجمل المناسبة للموقف (مثلاً اللي بتتكلم عن «النجم» بس)، prio = يقطع اللي بيتقال
 play(k,idx,prio){if(!this.on||!this.has(k)||!SFX.ctx)return null;k=this.key(k);const now=performance.now();if(!prio&&(this.cur||now-this.last<2500))return null;
  let L=(idx&&idx.length?idx:[...Array(this.man.lines[k]).keys()]).filter(i=>i<this.man.lines[k]);if(!L.length)L=[...Array(this.man.lines[k]).keys()];if(!L.length)return null;if(L.length>1)L=L.filter(i=>i!==this.lastI[k]);const i=L[Math.floor(Math.random()*L.length)];this.lastI[k]=i;this.last=now;
  this.load(k,i).then(b=>{if(b)this.playBufs([b]);}).catch(()=>{});
  return this.man.text&&this.man.text[k]?this.man.text[k][i]:'';},
 /* تشغيل مقاطع ورا بعض (مقطع واحد = السلوك القديم). أي تشغيل جديد أو stop() بيقطع السلسلة */
 playBufs(bufs){const c=SFX.ctx;if(!c||!bufs.length)return;const id=this.sid=(this.sid||0)+1;if(this.cur){const o=this.cur;this.cur=null;try{o.stop();}catch(e){}}
  if(!this.bus){const og=c.createGain();og.gain.value=1.1;SFX.plug(og);this.bus=og;}
  const dk=SFX.duckG,t0=c.currentTime;if(dk){dk.gain.cancelScheduledValues(t0);dk.gain.setTargetAtTime(.5,t0,.08);}
  const step=j=>{if(id!==this.sid)return;const s=c.createBufferSource();s.buffer=bufs[j];s.connect(this.bus);
   s.onended=()=>{if(id!==this.sid||this.cur!==s)return;if(j+1<bufs.length){this.cur=null;step(j+1);}else{this.cur=null;if(dk)dk.gain.setTargetAtTime(1,c.currentTime,.35);}};s.start();this.cur=s;};step(0);},
 /* مفتاح اسم ثابت من النص العربي: تطبيع (شيل التشكيل والتطويل، أ/إ/آ=ا، ى=ي، ة=ه، مسافات) ثم FNV-1a 32 بت. kind = club أو name */
 nk(kind,txt){let t=String(txt||'').normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim().toLowerCase();let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return kind+'_'+h.toString(16).padStart(8,'0');},
 hasN(key){return !!(this.ready&&this.nset&&this.nset.has(key));},
 /* جملة مركّبة: parts = [{k:'نوع'} أو {n:'مفتاح اسم'}]. لو أي جزء ناقص بترجّع null (من غير صوت) والمُنادي بيكمل بالمقطع الواحد القديم */
 seq(parts,prio){if(!this.on||!this.ready||!SFX.ctx)return null;const now=performance.now();if(!prio&&(this.cur||now-this.last<2500))return null;
  const ids=[];let txt=[];for(const p of parts){if(p.n){if(!this.hasN(p.n))return null;ids.push(p.n);if(p.t)txt.push(p.t);}else{if(!this.has(p.k))return null;const k=this.key(p.k),n=this.man.lines[k],i=Math.floor(Math.random()*n);ids.push(k+'_'+i);const tx=this.man.text&&this.man.text[k]?this.man.text[k][i]:'';if(tx)txt.push(tx);}}
  this.last=now;const id0=this.sid||0;Promise.all(ids.map(f=>this.loadF(f))).then(bs=>{if(bs.some(b=>!b)||(this.sid||0)!==id0&&!prio)return;this.playBufs(bs);}).catch(()=>{});return (parts.txt||txt.join(' '));},
 /* تعليق الأجواء (build/chance/counter/pressure): مقطع كل 11 ث على الأقل، ومش قبل 5 ث من آخر مقطع حدث */
 ambient(k){if(!this.on||!this.ready||this.cur||!this.has(k))return null;const now=performance.now();if(now-(this.lastAmb||0)<11000||now-this.last<5000)return null;const r=this.play(k);if(r!=null)this.lastAmb=now;return r;},
 stop(){this.sid=(this.sid||0)+1;if(this.cur){try{this.cur.stop();}catch(e){}this.cur=null;}}
};
/* ---------- التعليق ---------- */
// التعليق المكتوب على الشاشة بس (الصوت بقى من ملفات التعليق في Voice)
const Comm={last:0,el:null,text:false,
 init(){this.el=document.getElementById('comm');},
 say(type,vars,prio){/* لو التعليق الصوتي قال جملة للحدث ده، الكلام المكتوب بيبقى نفس الجملة */if(this.over!=null){const o=this.over;this.over=null;this.show(o);this.last=performance.now();return;}const dl=(App.settings&&App.settings.dial)?'gulf':'eg';const FB={goal_late:'goal',goal_equal:'goal',goal_lead:'goal',goal_comeback:'goal',goal_header:'goal',goal_long:'goal',goal_pen:'goal',save_great:'save',gk_rush:'save',miss_big:'miss',shot_long:'shot',end_win:'end',end_draw:'end',end_loss:'end'};const D=typeof COMM_D!=='undefined'?COMM_D[dl]:null;let L0=(D&&D[type])||COMM[type];if(!L0&&FB[type]){type=FB[type];L0=(D&&D[type])||COMM[type];}if(!L0)return;const now=performance.now();if(!prio&&now-this.last<2200)return;this.last=now;let txt=pick(L0);for(const k in (vars||{}))txt=txt.split('{'+k+'}').join(vars[k]);
  this.show(txt);},
 show(txt){if(this.text&&this.el&&txt){this.el.textContent=txt;this.el.classList.remove('on');void this.el.offsetWidth;this.el.classList.add('on');}},
 stop(){Voice.stop();if(this.el)this.el.classList.remove('on');}
};
/* ---------- أجواء الجمهور: تصفيق وطبول وأغاني بإيقاع، بتعلى مع الهجمة الخطيرة والجون ---------- */
const Stadium={on:false,next:0,busy:0,lvl:.07,out:null,
 bus(){const c=SFX.ctx;if(!this.out){const g=c.createGain();g.gain.value=.9;const cp=c.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=3;g.connect(cp);SFX.plug(cp);this.out=g;}return this.out;},
 start(){if(!SFX.ctx)return;this.on=true;this.next=SFX.ctx.currentTime+3;this.busy=0;},
 stop(){this.on=false;},
 clap(t,v){const c=SFX.ctx,o=this.bus();for(let k=0;k<7;k++){const s=c.createBufferSource();s.buffer=SFX.noise;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=1100+Math.random()*900;f.Q.value=1.2;const g=c.createGain();const t0=t+Math.random()*.035;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v*.11,t0+.004);g.gain.exponentialRampToValueAtTime(.0008,t0+.09);s.connect(f);f.connect(g);g.connect(o);s.start(t0,Math.random()*1.5);s.stop(t0+.11);}},
 drum(t,v){const c=SFX.ctx,o=this.bus();const os=c.createOscillator(),g=c.createGain();os.frequency.setValueAtTime(95,t);os.frequency.exponentialRampToValueAtTime(42,t+.22);g.gain.setValueAtTime(v*.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);os.connect(g);g.connect(o);os.start(t);os.stop(t+.34);
  const s=c.createBufferSource();s.buffer=SFX.noise;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const g2=c.createGain();g2.gain.setValueAtTime(v*.18,t);g2.gain.exponentialRampToValueAtTime(.001,t+.12);s.connect(f);f.connect(g2);g2.connect(o);s.start(t,Math.random());s.stop(t+.14);},
 shout(t,v,dur){const c=SFX.ctx,o=this.bus();const s=c.createBufferSource();s.buffer=SFX.noise;const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.16,t+.05);g.gain.setValueAtTime(v*.16,t+dur*.6);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  for(const [fq,q] of [[620,4],[1050,5],[2400,6]]){const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=fq;f.Q.value=q;s.connect(f);f.connect(g);}g.connect(o);s.start(t,Math.random());s.stop(t+dur+.05);},
 // آلاف الأصوات بتغني لحن بسيط: أصوات كتير متباعدة شوية في الطبقة والتوقيت وبفلتر حرف "أوو"
 sing(t,notes,step,v){const c=SFX.ctx,o=this.bus();const f1=c.createBiquadFilter();f1.type='bandpass';f1.frequency.value=560;f1.Q.value=2.2;const f2=c.createBiquadFilter();f2.type='bandpass';f2.frequency.value=950;f2.Q.value=3;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;const g=c.createGain();g.gain.value=0;
  f1.connect(lp);f2.connect(lp);lp.connect(g);g.connect(o);const end=t+notes.length*step;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.06,t+.25);g.gain.setValueAtTime(v*.06,end-.3);g.gain.linearRampToValueAtTime(0,end+.2);
  for(let k=0;k<14;k++){const os=c.createOscillator();os.type='sawtooth';const det=(Math.random()-.5)*22,oct=k%3===0?.5:1,lag=Math.random()*.05;notes.forEach((n,i)=>{const fq=220*oct*Math.pow(2,n/12)*Math.pow(2,det/1200);os.frequency.setTargetAtTime(fq,t+i*step+lag,.03);});
   const vib=c.createOscillator(),vg=c.createGain();vib.frequency.value=4+Math.random()*2;vg.gain.value=3;vib.connect(vg);vg.connect(os.frequency);os.connect(f1);os.connect(f2);os.start(t);vib.start(t);os.stop(end+.3);vib.stop(end+.3);}},
 pattern(v){if(!SFX.ctx||!SFX.on)return 0;const t=SFX.ctx.currentTime+.05,P=Math.floor(Math.random()*4);
  if(P===0){const b=.48;for(let bar=0;bar<4;bar++){const t0=t+bar*b*4;[0,1,2,2.5,3].forEach(x=>this.clap(t0+x*b,v));}return b*16;}  // تصفيق: تك تك تكتك تك
  if(P===1){const b=.42;for(let bar=0;bar<4;bar++){const t0=t+bar*b*4;[0,1,2,2.5].forEach(x=>this.drum(t0+x*b,v));this.shout(t0+3*b,v,.32);}return b*16;}  // طبلة الألتراس وهتاف "هيه"
  if(P===2){const notes=[0,0,4,7,5,4,2,0, 0,0,4,7,9,7,5,4],st=.32;this.sing(t,notes,st,v);for(let i=0;i<notes.length;i+=2)this.clap(t+i*st,v*.5);return notes.length*st;}  // أغنية الجمهور
  const b=.5;for(let i=0;i<8;i++){this.drum(t+i*b,v*.8);if(i%2===1)this.clap(t+i*b,v);}this.shout(t+8*b,v*1.2,.6);return 8*b+.6;},
 tick(m,dt){if(!this.on||!SFX.ctx||!SFX.on||!SFX.crowdOn||!m)return;const c=SFX.ctx,now=c.currentTime,b=m.ball;
  // علو الجمهور: هادي في نص الملعب وبيعلى لما الكورة تقرب من المرمى
  let lv=.06;if(m.phase==='play'){const dG=Math.min(b.x,L-b.x);lv=.055+clamp((30-dG)/30,0,1)*.11;}
  if(Math.abs(lv-this.lvl)>.01){this.lvl=lv;SFX.crowd(lv,.6);}
  if(m.phase==='goal'||m.phase==='replay'){if(now>this.busy&&!m._chG){m._chG=1;this.busy=now+this.pattern(1.25);this.next=this.busy+R(4,8);}return;}m._chG=0;
  if(m.phase!=='play'&&m.phase!=='kickoff'&&m.phase!=='restart')return;
  if(now>this.next&&now>this.busy){const hot=m.score[0]>m.score[1]||Math.min(b.x,L-b.x)<35;this.busy=now+this.pattern(hot?1:.75);this.next=this.busy+R(5,12);}}
};
