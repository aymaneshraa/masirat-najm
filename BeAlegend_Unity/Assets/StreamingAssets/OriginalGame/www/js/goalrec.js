/* كن أسطورة — تحميل الهدف: زرار في إعادة الهدف بيطلّع الإعادة فيديو MP4 (صورة + صوت الجمهور والتعليق)
   وبيحفظه على الموبايل. اسم اللعبة بيترسم جوه بكسلات الفيديو نفسها (الـ DOM مش بيتصوّر).
   (v235) التصدير فريم فريم (أوفلاين): الإعادة بتتثبّت على فريم رقم i ويتصوّر ويتبعت للمرمّز بطابع زمن ثابت i/30،
   فالفيديو 30 فريم/ثانية ثابتة ومدته ثابتة (~9.9 ث) مهما كان الموبايل بطيء. الصوت بيتسجّل في تمريرة أولى
   حقيقية-الوقت (من غير أي تصوير فيديو، فمفيش تقطيع) بحنفية AudioWorklet، وبعدها بيتحوّل AAC ويتدمج مع الفيديو.
   الاحتياطي (لو المرمّز مش مدعوم): MediaRecorder حقيقي-الوقت زي الإصدارات القديمة (ممكن يطلع بطيء). */
'use strict';
const GoalRec={
 on:false,m:null,cv:null,cx:null,btn:null,engine:null,
 mr:null,chunks:[],_mime:'video/mp4',off:null,lastLog:null,
 NF:298,/* بيتحسب من طول الإعادة: (عدد الفريمات المسجّلة − 1) × 2 (نص سرعة)؛ الإعادة العادية 150 فريم = 298 @30fps ≈ 9.93 ث */
 MR_MIMES:['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2'],
 okMR(){try{if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return '';}catch(e){return '';}
  for(const t of this.MR_MIMES){try{if(MediaRecorder.isTypeSupported(t))return t;}catch(e){}}return '';},
 /* مرمّز الفيديو H.264 + مرمّز الصوت (AAC أول، وبعده Opus لو AAC مش موجود) */
 async okWC(W,H){try{
  if(!(window.VideoEncoder&&window.VideoFrame&&window.AudioEncoder&&window.AudioData&&window.Mp4Muxer&&SFX.ctx&&SFX.ctx.audioWorklet))return null;
  let v={codec:'avc1.42E028',width:W,height:H,bitrate:5e6,framerate:30,latencyMode:'realtime'};
  let vs=await VideoEncoder.isConfigSupported(v).catch(()=>null);
  if(!vs||!vs.supported){v.codec='avc1.42E01F';vs=await VideoEncoder.isConfigSupported(v).catch(()=>null);}
  if(!vs||!vs.supported)return null;
  const sr=SFX.ctx.sampleRate;
  let a={codec:'mp4a.40.2',sampleRate:sr,numberOfChannels:1,bitrate:96e3},ac='aac';
  let as=await AudioEncoder.isConfigSupported(a).catch(()=>null);
  if(!as||!as.supported){a={codec:'opus',sampleRate:sr,numberOfChannels:1,bitrate:64e3};ac='opus';as=await AudioEncoder.isConfigSupported(a).catch(()=>null);}
  if(!as||!as.supported)return null;
  return {v,a,ac};}catch(e){return null;}},
 init(){const b=$('goalDl');if(!b)return;this.btn=b;
  if(!(window.MediaRecorder||window.VideoEncoder)||!HTMLCanvasElement.prototype.captureStream){b.hidden=true;return;}
  b.onclick=()=>{this.start();};},
 label(t){const s=this.btn&&this.btn.querySelector('span');if(s)s.textContent=t;},
 ui(on){if(!this.btn)return;this.btn.classList.toggle('rec',on);this.btn.disabled=on;this.label(on?'بيتحمّل…':'تحميل الهدف');},
 async start(){if(this.on)return;const m=App.match;if(!m||m.phase!=='replay'||m.demo)return;
  const game=$('game');if(!game||!game.width)return;
  try{SFX.init();}catch(e){}
  this.on=true;this.ui(true);
  try{await this._start(m);}catch(e){console.warn('goalrec',e);this._cleanup();this.on=false;this.m=null;this.ui(false);toast('تسجيل الفيديو مش مدعوم على الجهاز ده');}
 },
 async _start(m){
  const game=$('game');
  /* مقاس التسجيل: زي شاشة الماتش بس بحد أقصى 1280 عرض */
  const sc=Math.min(1,1280/game.width),W=Math.round(game.width*sc/2)*2,H=Math.round(game.height*sc/2)*2;
  if(!this.cv){this.cv=document.createElement('canvas');this.cx=this.cv.getContext('2d');}
  this.cv.width=W;this.cv.height=H;
  const cfg=await this.okWC(W,H);
  if(!App.match||App.match!==m||m.phase!=='replay')throw new Error('replay ended');
  if(cfg&&cfg.ac==='aac')return this._startOff(m,cfg,W,H);
  const mime=this.okMR();
  if(mime)return this._startMR(m,mime);
  if(cfg)return this._startOff(m,cfg,W,H);
  throw new Error('no mp4 path');
 },
 /* الاحتياطي القديم: MediaRecorder حقيقي-الوقت */
 _startMR(m,mime){
  let stream;try{stream=this.cv.captureStream(30);}catch(e){throw new Error('captureStream');}
  const tracks=stream.getVideoTracks();
  try{const a=SFX.recTap&&SFX.recTap();if(a)for(const t of a.getAudioTracks())tracks.push(t);}catch(e){}
  this._mime=mime;this.chunks=[];
  this.mr=new MediaRecorder(new MediaStream(tracks),{mimeType:mime,videoBitsPerSecond:5e6,audioBitsPerSecond:96e3});
  this.mr.ondataavailable=e=>{if(e.data&&e.data.size)this.chunks.push(e.data);};
  this.mr.onstop=()=>{const ch=this.chunks;this.chunks=[];this.persist(ch.length?new Blob(ch,{type:'video/mp4'}):null);};
  this.mr.start(250);
  this.engine='mr';this.m=m;
  m.rpT=0;
  try{if(m._goalEv)matchEvent('goal',m._goalEv,m);}catch(e){}
 },
 /* التصدير الأوفلاين: تمريرة صوت (حقيقية-الوقت) ثم تمريرة فيديو فريم فريم */
 async _startOff(m,cfg,W,H){
  const NF=this.NF=Math.max(2,2*((m.rpFrames&&m.rpFrames.length||150)-1)),sr=SFX.ctx.sampleRate;/* الإعادة العادية 150 فريم = 298 فريم فيديو */
  const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),
   video:{codec:'avc',width:W,height:H,frameRate:30},
   audio:{codec:cfg.ac,sampleRate:sr,numberOfChannels:1},
   fastStart:'in-memory',firstTimestampBehavior:'offset'});
  const o={cfg,muxer,W,H,sr,state:'audio',pcm:[],ns:0,target:Math.round(NF/30*sr),idx:0,ve:null,ae:null,node:null,
   aDone:null,veErr:null,t0:performance.now(),tv0:0,caps:[],ticks:[],lastT:0,skips:0,qWaits:0,done:false,
   aWall:0,aTicks:[],aLast:0};
  o.ve=new VideoEncoder({output:(c,mt)=>{try{muxer.addVideoChunk(c,mt);o.vb=(o.vb||0)+c.byteLength;}catch(e){o.veErr=e;}},error:e=>{o.veErr=e;console.warn('ve',e);}});
  o.ve.configure(cfg.v);
  o.ae=new AudioEncoder({output:(c,mt)=>{try{muxer.addAudioChunk(c,mt);o.ab=(o.ab||0)+c.byteLength;}catch(e){}},error:e=>console.warn('ae',e)});
  o.ae.configure(cfg.a);
  await SFX.ctx.audioWorklet.addModule('js/rectap-worklet.js');
  o.node=new AudioWorkletNode(SFX.ctx,'rectap',{numberOfInputs:1,numberOfOutputs:0});
  o.node.port.onmessage=e=>{if(o.state!=='audio'||o.ns>=o.target)return;const f=new Float32Array(e.data);o.pcm.push(f);o.ns+=f.length;};
  SFX.addTap(o.node);
  try{if(SFX.ctx.state!=='running')await SFX.ctx.resume();}catch(e){}
  this.off=o;this.engine='off';this._mime='video/mp4';
  this.m=m;
  m._rpHold=0;m.rpT=0;/* الإعادة من أولها وبتتحرك مع ساعة الصوت */
  o.ta=performance.now();
  try{if(m._goalEv)matchEvent('goal',m._goalEv,m);}catch(e){}
 },
 _untap(o){try{o.node.port.onmessage=null;o.node.disconnect();}catch(e){}try{const t=SFX.taps;if(t){const i=t.indexOf(o.node);if(i>=0)t.splice(i,1);}}catch(e){}},
 _cleanup(){const o=this.off;this.off=null;
  if(o){o.done=true;this._untap(o);try{if(o.ve&&o.ve.state!=='closed')o.ve.close();}catch(e){}try{if(o.ae&&o.ae.state!=='closed')o.ae.close();}catch(e){}}
  try{if(this.m)this.m._rpHold=null;}catch(e){}
 },
 /* بيتنده من لوب الرسم بعد ما الكانفسين بيترسموا (نفس الفريم، عشان WebGL مايتمسحش) */
 frame(){if(!this.on)return;const m=this.m;
  if(!m||App.match!==m||m.phase!=='replay'||m.paused||document.hidden){if(this.off){this._cleanup();this.on=false;this.m=null;this.ui(false);toast('التحميل اتلغى');return;}this.stop();return;}
  const o=this.off;if(o)return this._frameOff(m,o);
  const x=this.cx,W=this.cv.width,H=this.cv.height,game=$('game'),ov=$('ov');
  try{x.drawImage(game,0,0,W,H);if(ov&&ov.width)x.drawImage(ov,0,0,W,H);this.mark(x,W,H);}catch(e){return;}
 },
 _frameOff(m,o){const now=performance.now();
  if(o.veErr){this._cleanup();this.on=false;this.m=null;this.ui(false);toast('تسجيل الفيديو مش مدعوم على الجهاز ده');return;}
  if(o.state==='audio'){
   if(o.aLast)o.aTicks.push(now-o.aLast);o.aLast=now;
   const sec=Math.min(o.ns,o.target)/o.sr;
   this.label('بيتحمّل ١/٢ '+Math.round(sec/(o.target/o.sr)*100)+'%');
   if(o.ns<o.target&&now-o.ta>13000){o.timedOut=true;o.ns=o.target;}/* الصوت واقف (مثلاً الـ AudioContext موقوف): نكمّل بصمت بدل ما نعلّق */
   if(o.ns>=o.target){/* خلصت تمريرة الصوت: نبدأ تمريرة الفيديو */
    o.aWall=now-o.ta;this._untap(o);o.state='video';o.idx=0;o.tv0=now;o.lastT=0;m._rpHold=0;m.rpT=0;o.aDone=this._encAudio(o);return;}
   m._rpHold=Math.min(sec*.5,(this.NF-1)/60);/* الإعادة بتمشي مع الصوت (حقيقية-الوقت) */
   return;}
  if(o.state!=='video')return;
  const i=o.idx,hold=i/60;
  if(m._rpAp!==hold||m._rpHold!==hold){m._rpHold=hold;return;}/* لسه الفريم ده ما اترسمش بالوضع المطلوب */
  if(o.ve.encodeQueueSize>6){o.qWaits++;return;}/* المرمّز مزحوم: نستنى */
  const t0=performance.now();
  try{const x=this.cx,W=o.W,H=o.H,game=$('game'),ov=$('ov');
   x.drawImage(game,0,0,W,H);if(ov&&ov.width)x.drawImage(ov,0,0,W,H);this.mark(x,W,H);
   const f=new VideoFrame(this.cv,{timestamp:Math.round(i*1e6/30),duration:33333});
   o.ve.encode(f,{keyFrame:i%30===0});f.close();}
  catch(e){o.veErr=e;console.warn('goalrec frame',e);return;}
  const t1=performance.now();o.caps.push(t1-t0);if(o.lastT)o.ticks.push(t0-o.lastT);o.lastT=t0;
  o.idx++;
  if(o.idx%10===0)this.label('بيتحمّل ٢/٢ '+Math.round(o.idx/this.NF*100)+'%');
  if(o.idx>=this.NF){o.state='flush';m._rpHold=null;/* الإعادة تكمل وتخلص عادي */this.on=false;this.m=null;this.engine=null;this.off=null;
   this._finishOff(o);return;}
  m._rpHold=o.idx/60;
 },
 async _encAudio(o){/* PCM -> المرمّز (بطابع زمن من رقم العينة، مش من الساعة) */
  try{let all=new Float32Array(o.target),p=0;for(const c of o.pcm){const n=Math.min(c.length,o.target-p);if(n<=0)break;all.set(c.subarray(0,n),p);p+=n;}
   o.pcm=[];o.aGot=p;/* الباقي لو في نقص = صمت */
   const B=4096;for(let s=0;s<o.target;s+=B){if(o.done||o.ae.state!=='configured')break;const n=Math.min(B,o.target-s);
    const d=all.slice(s,s+n);o.ae.encode(new AudioData({format:'f32',sampleRate:o.sr,numberOfFrames:n,numberOfChannels:1,timestamp:Math.round(s/o.sr*1e6),data:d}));
    if(o.ae.encodeQueueSize>16)await new Promise(r=>setTimeout(r,5));}
   await o.ae.flush();}catch(e){console.warn('goalrec audio',e);}
 },
 async _finishOff(o){let blob=null,err='';
  try{await o.ve.flush();await o.aDone;if(o.veErr)throw o.veErr;o.ve.close();try{o.ae.close();}catch(e){}
   o.muxer.finalize();blob=new Blob([o.muxer.target.buffer],{type:'video/mp4'});}catch(e){err=String(e&&e.message||e);console.warn('goalrec finish',e);}
  this.ui(false);
  /* قياس الأداء (للاختبار): بيتكتب في الكونسول وفي ملف نصي جنب الفيديو */
  const q=a=>{if(!a.length)return {n:0};const s=a.slice().sort((x,y)=>x-y),sum=a.reduce((x,y)=>x+y,0);return {n:a.length,avg:+(sum/a.length).toFixed(1),p95:+s[Math.floor(s.length*.95)].toFixed(1),max:+s[s.length-1].toFixed(1)};};
  const now=performance.now();
  const L={engine:'offline',audioCodec:o.cfg.ac,videoCodec:o.cfg.v.codec,size:o.W+'x'+o.H,frames:o.idx,sampleRate:o.sr,
   audioSamplesGot:o.aGot,audioSamplesWanted:o.target,audioPassMs:Math.round(o.aWall),videoPassMs:Math.round(now-o.tv0),
   audioTickMs:q(o.aTicks),captureMs:q(o.caps),videoTickMs:q(o.ticks),queueWaits:o.qWaits,videoBytes:o.vb||0,audioBytes:o.ab||0,
   outBytes:blob?blob.size:0,audioTimedOut:!!o.timedOut,error:err||undefined,ua:navigator.userAgent};
  this.lastLog=L;try{console.info('goalrec-log',JSON.stringify(L));}catch(e){}
  await this.persist(blob,L);
 },
 stop(){if(!this.on)return;this.on=false;this.m=null;const mr=this.mr;this.mr=null;this.ui(false);
  if(mr){try{if(mr.state!=='inactive')mr.stop();else this.persist(null);}catch(e){this.persist(null);}return;}
  this.persist(null);
 },
 mark(x,W,H){/* اسم اللعبة جوه الفيديو */
  const s=Math.max(14,Math.round(H*.05)),pad=Math.round(s*.8),bx=Math.round(W*.02),by=Math.round(H*.125);
  x.save();x.font='800 '+s+'px Changa, sans-serif';x.textBaseline='middle';
  const star='★ ',t=star+'كن أسطورة',tw=x.measureText(t).width;
  const r=Math.round(s*.5);
  x.fillStyle='rgba(7,11,22,.62)';x.beginPath();
  if(x.roundRect)x.roundRect(bx,by,tw+pad*2,s+pad,r);else x.rect(bx,by,tw+pad*2,s+pad);
  x.fill();
  x.textAlign='left';x.fillStyle='#F4BD32';x.fillText(star,bx+pad,by+(s+pad)/2);
  x.fillStyle='#EEF2FF';x.fillText('كن أسطورة',bx+pad+x.measureText(star).width,by+(s+pad)/2);
  x.restore();
 },
 async persist(blob,L){
  if(!blob||!blob.size){toast('الحفظ ما كملش، تقدر تحاول تاني');return;}
  const name='goal-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.mp4';
  const P=window.Capacitor&&window.Capacitor.Plugins;
  try{
   if(P&&P.Filesystem&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()){
    const b64=VStore.b64(await blob.arrayBuffer());
    await P.Filesystem.writeFile({path:'masiret-nagm/'+name,data:b64,directory:'DOCUMENTS',recursive:true});
    try{if(L)await P.Filesystem.writeFile({path:'masiret-nagm/'+name.replace('.mp4','-log.txt'),data:btoa(unescape(encodeURIComponent(JSON.stringify(L,null,1)))),directory:'DOCUMENTS',recursive:true});}catch(e){}
    toast('الهدف اتحفظ فيديو ✓');
    return;
   }
  }catch(e){toast('الحفظ ما كملش، تقدر تحاول تاني');return;}
  /* متصفح (للتجربة): تنزيل مباشر */
  try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('الهدف اتحفظ فيديو ✓');}
  catch(e){toast('الحفظ ما كملش، تقدر تحاول تاني');}
 }
};
/* لحظة الهدف بياناتها بتتحفظ على الماتش عشان التعليق يتقال تاني جوه التسجيل */
try{const _grEv=Match.prototype.ev;Match.prototype.ev=function(t,d,th){if(t==='goal')this._goalEv=d;return _grEv.call(this,t,d,th);};}catch(e){}
GoalRec.init();
