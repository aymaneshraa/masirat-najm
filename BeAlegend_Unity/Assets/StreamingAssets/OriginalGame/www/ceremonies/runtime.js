'use strict';
const App={settings:{plm:0}};
window.ceremonyConfig=JSON.parse(JSON.stringify(window.frameElement.ceremonyConfig));
// Trace the active player's own glyphs, never a demonstration signature.
async function makeCareerSignature(name){
 await document.fonts.load('400 62px Naskh');
 const cv=document.createElement('canvas');cv.width=480;cv.height=112;
 const c=cv.getContext('2d',{willReadFrequently:true});c.font='400 62px Naskh';c.textAlign='right';c.direction='rtl';c.fillStyle='#fff';c.fillText(name,468,79,456);
 const px=c.getImageData(0,0,480,112).data,W=480,H=112,a=new Uint8Array(W*H);
 for(let i=0;i<a.length;i++)a[i]=px[i*4+3]>100?1:0;
 for(let pass=0;pass<65;pass++){let changed=false;for(let ph=0;ph<2;ph++){const remove=[];
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!a[i])continue;
   const n=[a[i-W],a[i-W+1],a[i+1],a[i+W+1],a[i+W],a[i+W-1],a[i-1],a[i-W-1]],sum=n.reduce((s,v)=>s+v,0);let tr=0;for(let j=0;j<8;j++)if(!n[j]&&n[(j+1)%8])tr++;
   if(sum>=2&&sum<=6&&tr===1&&!(ph===0?n[0]*n[2]*n[4]:n[0]*n[2]*n[6])&&!(ph===0?n[2]*n[4]*n[6]:n[0]*n[4]*n[6]))remove.push(i);
  }if(remove.length)changed=true;for(const i of remove)a[i]=0;
 }if(!changed)break;}
 let minX=W,maxX=0,minY=H,maxY=0;const points=new Set();
 for(let i=0;i<a.length;i++)if(a[i]){points.add(i);minX=Math.min(minX,i%W);maxX=Math.max(maxX,i%W);minY=Math.min(minY,(i/W)|0);maxY=Math.max(maxY,(i/W)|0);}
 const result=[];
 while(points.size){let first=-1;for(const i of points)if(first<0||i%W>first%W)first=i;const stack=[first];let stroke=[];
  while(stack.length){const i=stack.pop();if(!points.has(i))continue;points.delete(i);const p=[(i%W-minX)/Math.max(1,maxX-minX),(((i/W)|0)-minY)/Math.max(1,maxY-minY)];
   if(stroke.length&&Math.hypot(p[0]-stroke.at(-1)[0],p[1]-stroke.at(-1)[1])>.08){if(stroke.length>1)result.push(stroke);stroke=[];}stroke.push(p);
   const next=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&points.has(i+dy*W+dx))next.push(i+dy*W+dx);
   next.sort((a,b)=>a%W-b%W);stack.push(...next);
  }if(stroke.length>1)result.push(stroke);
 }
 return result.length?result:[[[1,.5],[0,.5]]];
}
function startCareerCeremony(){
 const C=ceremonyConfig,audio=[];let done=false,elapsed=0,last=performance.now(),busy=false;
 function play(file,volume,loop=false){const a=new Audio(file);a.volume=volume;a.loop=loop;audio.push(a);if(!document.hidden)a.play().catch(()=>{});return a;}
 if(C.sound&&C.still==null)play('audio/ambience.mp3',.6,true);
 if(C.sound&&C.still==null)setTimeout(()=>{if(!done)play('audio/chant.mp3',.45);},9000);
 /* (23 نوفمبر — طلب عمر: مفيش فيديوهات، صورة ثابتة عالية الجودة) وضع اللقطة: ريندر فريم واحد عند اللحظة المختارة ووقف */ if(typeof C.still==='number'){(async()=>{try{await proofFrame(C.still);parent.postMessage({type:'masiret-ceremony-still'},location.origin);}catch(e){parent.postMessage({type:'masiret-ceremony-error'},location.origin);}})();return;}
 // صوت المناسبة: لو حزمة الأسماء الجديدة موجودة نشغّل مقدمة Charon + اسم اللاعب (أو الجملة العامة)، وإلا المقطع القديم
 (async()=>{if(!C.voice)return;
  const norm=s=>{s=(s||'').replace(/[\u064B-\u0652\u0670]/g,'').replace(/[\u0623\u0625\u0622]/g,'\u0627').replace(/\u0629/g,'\u0647').replace(/\u0649/g,'\u064A');return (s.split(/\s+/)[0]||'').replace(/[^\u0621-\u064A]/g,'');};
  let man=null;try{const r=await fetch('audio/names/manifest.json',{cache:'no-store'});if(r.ok)man=await r.json();}catch(e){}
  if(!man||!man.names){setTimeout(()=>{if(!done)play('audio/'+C.kind+'.mp3',.9);},250);return;}
  setTimeout(()=>{if(done)return;const nm=norm(C.name);
   const gen=()=>{if(!done)play('audio/lines/'+C.kind+'_generic.m4a',.9);};
   if(nm&&man.names[nm]){const a=play('audio/lines/'+C.kind+'_lead.m4a',.9);a.onended=()=>{if(!done)play('audio/names/'+nm+'.m4a',.95);};a.onerror=gen;}
   else gen();},250);
 })();
 function finish(){if(done)return;done=true;for(const a of audio){a.pause();a.src='';}parent.postMessage({type:'masiret-ceremony-done'},location.origin);}
 document.addEventListener('visibilitychange',()=>{last=performance.now();for(const a of audio){if(document.hidden)a.pause();else a.play().catch(()=>{});}});
 window.addEventListener('pagehide',()=>{done=true;for(const a of audio)a.pause();});
 window.ceremonyFinish=finish;
 async function frame(now){if(done)return;if(!document.hidden&&!window.ceremonyManual){elapsed+=Math.min(.5,(now-last)/1000);if(elapsed>=14)return finish();if(!busy){busy=true;try{await proofFrame(elapsed);}catch(e){parent.postMessage({type:'masiret-ceremony-error'},location.origin);done=true;}finally{busy=false;}}}last=now;requestAnimationFrame(frame);}
 parent.postMessage({type:'masiret-ceremony-ready'},location.origin);requestAnimationFrame(frame);
}
/* اللقطة الثابتة بتترسم بدقة أعلى (انظر proofFrame) */
window.addEventListener('error',()=>parent.postMessage({type:'masiret-ceremony-error'},location.origin));
window.addEventListener('unhandledrejection',()=>parent.postMessage({type:'masiret-ceremony-error'},location.origin));
