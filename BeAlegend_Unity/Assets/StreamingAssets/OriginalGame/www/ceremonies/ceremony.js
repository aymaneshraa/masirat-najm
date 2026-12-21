/* Live, career-bound 3D ceremony. Runs in an isolated same-origin frame. */
(async()=>{
const C=window.ceremonyConfig;
const kind=C.kind;
const SETS=['stadium','gala','press','hall'];
const setting=C.setting||SETS[Math.abs([...(kind+(C.name||'')+(C.subtitle||''))].reduce((a,ch)=>a+ch.charCodeAt(0),0))%4];
await document.fonts.load('700 30px Changa');await document.fonts.load('400 30px Naskh');await document.fonts.ready;
const cv=document.getElementById('scene'),overlay=document.getElementById('type'),ctx=overlay.getContext('2d');
const r=new R3D(cv);r.quality=C.quality;r.Ld=[-.35,.8,.48];
const perspective=M4.persp;M4.persp=(o,f,a,n,far)=>perspective(o,f,a,.08,far);
let seed=127;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const m=new Match({home:{name:'كن أسطورة',R:70,kitArr:['#13263c','#13263c','#13263c']},away:{name:'Away',R:70},halfLen:60});
const p=m.t[0].pl[9];Object.assign(p,{x:52,y:34,fx:0,fy:-1,vx:0,vy:0,star:false,skin:C.skin,hair:C.hair,num:C.num,name:C.name,hairSt:0,_hs:1.03,ampS:0});p.team.kit=C.kit.slice();p.team._c=null;p.team._kp=undefined;
const fans=[];for(let i=0;i<6;i++){const q={...m.t[i%2].pl[i+1]};Object.assign(q,{x:52+(i<3?-1:1)*(1.18+(i%3)*.40),y:34.40+(i%3)*.28,fx:0,fy:-1,vx:0,vy:0,star:false,_hs:.97+(i%3)*.035,skin:['#ba815c','#e6b28a','#91603e'][i%3],hairSt:i%3,_sk:null,_hr:null,team:{...p.team,kit:[['#d4c19b','#34516d','#26374d'][i%3],'#20252a','#20252a'],_c:null}});fans.push(q);}m.all=[p,...fans];m.t[0].star=null;m.human=null;m.phase='play';m.restartKind=null;m.ball={x:52,y:34,z:-100,vx:0,vy:0,vz:0,owner:null};m._c3={x:52,y:34};
const allowed=new Set(Object.values(r.dyn));const draw=r.draw.bind(r);let garment=null;
r.draw=b=>{if(allowed.has(b)&&b!==r.dyn.ball&&b!==r.dyn.ring&&b!==r.dyn.glow)draw(b);if(b===r.dyn.box&&cupBatch&&r.gl.getParameter(r.gl.CURRENT_PROGRAM)===r.prog)draw(cupBatch);};
const X=52,Z=-34,lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=cl(x);return x*x*(3-2*x);};
const vec=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));

let now=0,penTip=[0,0,0],shirtTop=1.22;
// Cup bowl uses actual 3D surface geometry and follows the same lift as the hands.
let cupBatch=r.batch(r.geo(gLathe([[.05,0],[.055,.07],[.13,.09],[.09,.13],[.08,.23],[.18,.31],[.23,.48],[.25,.56],[.225,.57],[.205,.49],[.15,.35]],32)),1);
let prizeY=1,prizeZ=.26;
const originalSkin=r.skinPlayer.bind(r);
r.skinPlayer=(q,match,t)=>{originalSkin(q,match,t);if(q===p)room(now);};
function box(x,y,z,sx,sy,sz,col,rot=0){r.add(r.dyn.box,r.trs(X+x,y,Z+z,rot,sx,sy,sz),lin(col));}
function sphere(x,y,z,rad,col){r.add(r.dyn.sph,r.trs(X+x,y,Z+z,0,rad,rad,rad),lin(col));}
function bar(a,b,width,col){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz),y=[dx/len,dy/len,dz/len],v=Math.abs(y[1])>.95?[1,0,0]:[0,1,0],xx=[v[1]*y[2]-v[2]*y[1],v[2]*y[0]-v[0]*y[2],v[0]*y[1]-v[1]*y[0]],n=Math.hypot(...xx),x=xx.map(v=>v/n),z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],mat=new Float32Array([x[0]*width,x[1]*width,x[2]*width,0,y[0]*len,y[1]*len,y[2]*len,0,z[0]*width,z[1]*width,z[2]*width,0,X+(a[0]+b[0])/2,(a[1]+b[1])/2,Z+(a[2]+b[2])/2,1]);r.add(r.dyn.cyl,mat,lin(col));}
function room(t){
 // الأرضية حسب المكان
 if(setting==='stadium'){box(0,-.09,2,30,.16,20,'#173d22');for(let i=0;i<4;i++)box(0,-.005,-.5+i*1.6,26,.008,.05,'#245230');}
 else box(0,-.09,0,16,.16,14,setting==='gala'?'#170b10':setting==='press'?'#141922':'#221912');
 if(setting==='gala'){box(0,-.004,1.6,3.0,.02,10,'#6d101d');box(0,.008,1.6,2.5,.014,10,'#8e1626');}
 // المنصة
 box(0,.09,0,2.25,.18,1.65,setting==='stadium'?'#0f2b18':'#12263b');box(0,.184,.78,2.25,.012,.018,'#b89e67');
 // الخلفية
 if(setting==='stadium'){
  box(0,2.6,-2.5,30,5.2,.3,'#0a1420');
  for(let r2=0;r2<9;r2++)for(let i=0;i<48;i++){box(-12.4+i*.52+(r2%2)*.26,.75+r2*.5,-2.28,.34,.4,.14,['#3a4a66','#54423a','#2c3e57','#5d5346','#413c52','#4a5a74','#6b5a49'][(i*3+r2*5+i*r2)%7]);}
  for(const fx of[-4.3,4.3]){bar([fx,0,-2.1],[fx,4.9,-2.1],.06,'#1b2432');for(let l=0;l<3;l++)for(let l2=0;l2<2;l2++)sphere(fx-.26+l*.26,4.75+l2*.26,-2.02,.09,'#f4f8ff');}
 }else if(setting==='gala'){
  box(0,2.15,-2.0,14,4.3,.2,'#230d13');
  for(let i=-13;i<=13;i++)box(i*.5,2.15,-1.9,.42,4.3,.07,i%2?'#2c1017':'#38141d');
  for(const gx of[-3.6,3.6]){bar([gx,0,-1.1],[gx,1.5,-1.1],.04,'#8a6f3d');sphere(gx,1.56,-1.1,.08,'#c9a55a');}
  bar([-3.6,1.32,-1.1],[0,1.12,-1.1],.025,'#7c1220');bar([0,1.12,-1.1],[3.6,1.32,-1.1],.025,'#7c1220');
 }else if(setting==='press'){
  box(0,2.15,-2.0,14,4.3,.2,'#10151e');
  for(let r2=0;r2<5;r2++)for(let i=0;i<10;i++)box(-4.75+i*1.06+(r2%2)*.53,.6+r2*.8,-1.88,.92,.64,.06,(i+r2)%2?'#1b2331':'#151c29');
  box(0,3.98,-1.84,10.4,.5,.07,'#202b3d');
 }else{
  box(0,2.15,-2.0,14,4.3,.2,'#1f1410');
  for(let r2=0;r2<3;r2++){box(0,1.05+r2*1.1,-1.8,10,.07,.34,'#3a2a1a');for(let i=0;i<6;i++){box(-3.7+i*1.5,1.13+r2*1.1,-1.78,.11,.13,.11,'#8a6f3d');sphere(-3.7+i*1.5,1.31+r2*1.1,-1.78,.09,'#c9a55a');}}
 }
cupBatch.n=0;
if(kind==='trophy'){
 prizeY=lerp(.98,2.02,ease((t-3.2)/3.0));prizeZ=.25;
 r.add(cupBatch,r.trs(X,prizeY,Z+prizeZ,0,1,1,1),lin('#c9a04a'));r.up(cupBatch);
 box(0,prizeY-.04,prizeZ,.24,.08,.24,'#14202c');box(0,prizeY+.005,prizeZ,.22,.018,.22,'#e0bd72');
 for(const side of [-1,1]){bar([side*.22,prizeY+.48,prizeZ],[side*.34,prizeY+.4,prizeZ],.028,'#c9a04a');bar([side*.34,prizeY+.4,prizeZ],[side*.32,prizeY+.03,prizeZ],.028,'#c9a04a');bar([side*.32,prizeY+.03,prizeZ],[side*.12,prizeY+.07,prizeZ],.028,'#c9a04a');box(side*.26,prizeY+.20,prizeZ,.028,.34,.015,side>0?'#e2d4a9':'#2a5c90');}
}else if(kind==='motm'){
 prizeY=1.24;prizeZ=.28;
 box(-.20,prizeY,prizeZ,.32,.42,.035,'#99bdc9');box(-.20,prizeY-.23,prizeZ,.36,.055,.16,'#152435');box(-.20,prizeY,prizeZ+.023,.22,.30,.01,'#203f59');sphere(-.20,prizeY+.04,prizeZ+.04,.075,'#d7b366');
}else{
 prizeY=1.25;prizeZ=.27;
 box(-.13,prizeY-.19,prizeZ,.35,.13,.25,'#171e29');box(-.13,prizeY-.115,prizeZ,.28,.022,.22,'#d0ad59');sphere(-.13,prizeY+.03,prizeZ,.30,'#d7b45d');bar([-.13,prizeY-.13,prizeZ],[-.13,prizeY+.03,prizeZ],.055,'#b89342');
 const pent=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5+Math.PI/2;pent.push([-.13+.06*Math.cos(a),prizeY+.03+.06*Math.sin(a),prizeZ+.138]);}for(let i=0;i<5;i++){bar(pent[i],pent[(i+1)%5],.006,'#87682d');const a=i*Math.PI*2/5+Math.PI/2;bar(pent[i],[-.13+.13*Math.cos(a),prizeY+.03+.13*Math.sin(a),prizeZ+.077],.006,'#87682d');}
}
if(t>6&&kind==='trophy')for(let i=0;i<26;i++){const q=t-6,xx=Math.sin(i*13.7)*2.6,zz=Math.cos(i*9.3)*.7-.1,yy=3.5-((q*(.28+(i%4)*.12)+i*.18)%3.6);box(xx,yy,zz,.025,.07,.008,i%2?'#cfb56f':'#7195b3',q+i);}
 // مصورين في المقدمة وقت اللقطة الثابتة
 if(t>10.5)for(const [px,pz,k2] of [[-2.6,2.6,1],[-1.3,2.9,.72],[2.6,2.7,1]]){
  box(px,.5*k2,pz,.34,1.0*k2,.26,'#2c3648');
  box(px+.16,.12,pz-.14,.12,.24,.3,'#2c3648');
  sphere(px,1.06*k2+.08,pz,.12,'#8a6748');
  box(px,1.12*k2+.1,pz-.2,.24,.15,.18,'#0a0d13');
  box(px,1.12*k2+.1,pz-.32,.08,.08,.1,'#33405a');
  box(px-.2,.68*k2,pz-.1,.09,.44*k2,.09,'#2c3648');
  box(px+.2,.68*k2,pz-.1,.09,.44*k2,.09,'#2c3648');
 }
}
function point(x,y,z){return r.project(X+x,-(Z+z),y,overlay.width,overlay.height);}
function text3(text,x,y,z,size,color='#cdb982',align='center'){const a=point(x,y,z),b=point(x,y+size,z);if(!a||!b)return;ctx.save();ctx.font=`700 ${Math.max(5,Math.hypot(b.x-a.x,b.y-a.y))}px Changa, sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(text,a.x,a.y);ctx.restore();}
window.proofFrame=async t=>{
now=t;m.time=m.animTime=t;p.anim=t*.18;
for(let i=0;i<fans.length;i++){const q=fans[i];q.ceremonyPose=null;q.proofClip=['idle','offIdle','fold','offIdle','idle','idle'][i];q.proofOffset=i*1.37;q.anim=t*.18;if((i===1||i===4)&&t>2.0+i*.26){const spread=.035+.080*(.5+.5*Math.sin(t*7.5+i*2.1)),h=1.12+.020*Math.sin(t*2+i);q.ceremonyPose={fan:true,L:[q.x+spread,h,-q.y+.39],R:[q.x-spread,h,-q.y+.39]};}if(i===5&&t>8.6&&t<12.2){const a=ease((t-8.6)/.7)*ease((12.2-t)/.7);q.ceremonyPose={wave:true,L:vec([q.x+.30,.88,-q.y+.07],[q.x+.38,1.63,-q.y+.19],a)};}}
const lift=lerp(.98,2.02,ease((t-3.2)/3.0));
if(kind==='trophy')p.ceremonyPose={lift:.18,present:true,L:[X+.42,lift+.27,Z+.25],R:[X-.42,lift+.27,Z+.25]};
else if(kind==='motm')p.ceremonyPose={lift:.18,present:true,leftWave:true,L:vec([X+.30,.86,Z+.07],[X+.35,1.62+.025*Math.sin(t*2),Z+.14],ease((t-2)/.8)*ease((8-t)/.8)),R:[X-.26,1.45,Z+.28]};
else p.ceremonyPose={lift:.18,present:true,L:[X+.07,1.04,Z+.28],R:[X-.27,1.27,Z+.34]};
let eye,tgt,fov;
if(t<3.2){const a=ease(t/3.2);eye=vec([3.3,2.4,5.8],[2.1,2.0,4.9],a);tgt=[0,1.0,-.1];fov=39;}
else if(t<7.2){const a=ease((t-3.2)/4);eye=vec([.75,1.8,3.5],[.28,2.2,3.25],a);tgt=[0,kind==='trophy'?1.72:1.12,.12];fov=kind==='trophy'?49:39;}
else if(t<10.5){const a=ease((t-7.2)/3.3);eye=vec([-.85,2.0,4.2],[-.45,2.15,4.6],a);tgt=[0,kind==='trophy'?1.58:1.12,.06];fov=kind==='trophy'?43:39;}
else{eye=[-.45,2.15,5.8];tgt=[0,kind==='trophy'?1.58:1.18,.06];fov=kind==='trophy'?43:40;}
if(C.rise){eye[1]-=C.rise;tgt[1]-=C.rise;}if(C.shift){eye[0]+=C.shift;tgt[0]+=C.shift;}/* شاشة البطاقة: النجم يبقى باين شمال الكارت (تصميم عمر المعتمد) */
r.debugCam={eye:[X+eye[0],eye[1],Z+eye[2]],tgt:[X+tgt[0],tgt[1],Z+tgt[2]],fov};
const w=innerWidth,h=innerHeight;overlay.width=w;overlay.height=h;r.render(m,w,h,typeof C.still==='number'?Math.min(2,(devicePixelRatio||1)*1.6):1,t*1000);/* دقة أعلى للقطة الثابتة */ctx.clearRect(0,0,w,h);
if(kind==='motm')text3('MVP',-.20,1.07,.331,.045,'#eadbb5');
// restrained letterbox, designed titles, and a single photographer flash.
ctx.fillStyle='#080c13';ctx.fillRect(0,0,w,h*.067);ctx.fillRect(0,h*.933,w,h*.067);
ctx.textAlign='left';ctx.font=`600 ${h*.016}px Changa,sans-serif`;ctx.fillStyle='#9b9eaa';ctx.fillText(((window.I18N&&I18N.en?'PLAYER CAREER':'MASIRET NAGM')+'  /  CEREMONY'),w*.035,h*.042);
ctx.textAlign='right';ctx.fillStyle='#89909a';ctx.fillText(C.club,w*.965,h*.042);
if(t<3.3){const a=ease(t/.5)*ease((3.4-t)/.5);ctx.globalAlpha=a;ctx.fillStyle='#d0b47e';ctx.fillRect(w*.76,h*.73,w*.19,2);ctx.fillStyle='#fff';ctx.font=`700 ${h*.045}px Changa,sans-serif`;ctx.fillText(kind==='trophy'?'لحظة التتويج':kind==='motm'?'نجم المباراة':'وسط الكبار',w*.95,h*.80);ctx.font=`500 ${h*.022}px Changa,sans-serif`;ctx.fillStyle='#bfc6cc';ctx.fillText(C.subtitle||C.club,w*.95,h*.85);ctx.globalAlpha=1;}
if(t>10.7){const a=ease((t-10.7)/.65)*ease((14-t)/.7);ctx.globalAlpha=a;const grad=ctx.createLinearGradient(0,h*.64,0,h*.94);grad.addColorStop(0,'rgba(5,10,17,0)');grad.addColorStop(1,'rgba(5,10,17,.92)');ctx.fillStyle=grad;ctx.fillRect(0,h*.64,w,h*.294);ctx.fillStyle='#d5b97d';ctx.font=`600 ${h*.021}px Changa,sans-serif`;ctx.fillText(kind==='trophy'?'فرحة موسم كامل':kind==='motm'?'رجل المباراة':'الجائزة الكبرى',w*.94,h*.76);ctx.font=`700 ${h*.062}px Changa,sans-serif`;ctx.fillStyle='#f1f0e9';ctx.fillText(C.name,w*.94,h*.835);ctx.font=`500 ${h*.021}px Changa,sans-serif`;ctx.fillStyle='#bec8d3';ctx.fillText(kind==='trophy'?'الكأس يكتمل بجمهوره':kind==='motm'?'ليلة مميزة وتصفيق مستحق':'اسم يُكتب وسط الكبار',w*.94,h*.885);ctx.globalAlpha=1;}
if(setting==='stadium')for(const gx of[-4.3,4.3]){const a=point(gx,4.85,-2.02);if(a){const R=h*.24;const fg=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,R);fg.addColorStop(0,'rgba(230,240,255,.5)');fg.addColorStop(1,'rgba(230,240,255,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(a.x,a.y,R,0,7);ctx.fill();}}
if(setting==='gala'){const a=point(0,3.6,-1.8);if(a){const R=h*.5;const fg=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,R);fg.addColorStop(0,'rgba(255,214,150,.28)');fg.addColorStop(1,'rgba(255,214,150,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(a.x,a.y,R,0,7);ctx.fill();}}
if(setting==='hall'){const a=point(0,3.2,-1.8);if(a){const R=h*.45;const fg=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,R);fg.addColorStop(0,'rgba(255,196,120,.24)');fg.addColorStop(1,'rgba(255,196,120,0)');ctx.fillStyle=fg;ctx.beginPath();ctx.arc(a.x,a.y,R,0,7);ctx.fill();}}
const flash=Math.max(0,1-Math.abs(t-10.62)/.075);if(flash){ctx.fillStyle=`rgba(255,244,220,${flash*.40})`;ctx.fillRect(0,0,w,h);}
if(t>10.7&&kind!=='signing')for(const [fx,fy,fz] of [[-2.6,1.32,2.28],[-1.3,1.0,2.58]]){
 const a=point(fx,fy,fz);if(!a)continue;const R=h*.055;
 const fg=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,R);
 fg.addColorStop(0,'rgba(255,252,240,.95)');fg.addColorStop(.35,'rgba(255,246,218,.45)');fg.addColorStop(1,'rgba(255,246,218,0)');
 ctx.fillStyle=fg;ctx.beginPath();ctx.arc(a.x,a.y,R,0,7);ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=Math.max(1.5,h*.002);
 ctx.beginPath();ctx.moveTo(a.x-R*1.6,a.y);ctx.lineTo(a.x+R*1.6,a.y);ctx.moveTo(a.x,a.y-R*1.6);ctx.lineTo(a.x,a.y+R*1.6);ctx.stroke();
}
const fade=1-Math.min(ease(t/.5),ease((14-t)/.55));if(fade>0){ctx.fillStyle=`rgba(5,9,15,${fade})`;ctx.fillRect(0,0,w,h);}
return {t,rig:!!r.skin,armL:p.ceremonyPose.L,armR:p.ceremonyPose.R};
};
window.proofReady=true;await window.proofFrame(0);startCareerCeremony();
})();
