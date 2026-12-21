// كن أسطورة — مولّد ملاعب خفيفة بالكود (بدون موديلات تقيلة). كل ملعب = بارامترات صغيرة.
'use strict';
const STADS={
 classic:{n:'كلاسيك',grass:'wide',ar:{sx:20,ex:13,cr:5,tiers:1,roof:1,ends:1,poles:'corner',wall:[0.10,0.13,0.19],roofc:[0.035,0.045,0.075]}},
 bowl:{n:'وعاء',grass:'checker',ar:{sx:24,ex:20,cr:24,tiers:2,roof:0,ends:1,poles:'rim',wall:[0.26,0.25,0.24],roofc:[0.08,0.09,0.11]}},
 small:{n:'ملعب صغير',grass:'rough',ar:{sx:12,ex:0,cr:5,tiers:1,roof:0,ends:0,poles:'low',wall:[0.18,0.18,0.17],roofc:[0.08,0.08,0.08]}},
 modern:{n:'استاد حديث',grass:'v20',ar:{sx:20,ex:16,cr:16,tiers:2,roof:1,ends:1,poles:'rim',wall:[0.07,0.10,0.15],roofc:[0.025,0.04,0.07]}}
};
function genStadium(kind,Lx,Wz,NX,NY){
 const D=STADS[kind];if(!D)return null;const A=D.ar;
 const CXx=Lx/2,CZ=-Wz/2,parts=[],crowd={P:[],N:[],T:[],I:[]},lamps=[];
 const part=(c,e)=>{const p={c,e:!!e,P:[],N:[],I:[]};parts.push(p);return p;};
 const quadTo=(g,a,b,c,d,uv)=>{const o=g.P.length/3;for(const v of [a,b,c,d])g.P.push(v[0],v[1],v[2]);
  const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(n[0],n[1],n[2])||1;n=n.map(x=>x/l);if(n[1]<0&&Math.abs(n[1])>.3)n=n.map(x=>-x);
  if(g.T){g.T.push(0,uv[1],uv[0],uv[1],uv[0],0,0,0);for(let k=0;k<4;k++)g.N.push(n[0]*.5,Math.max(.7,Math.abs(n[1])),n[2]*.5);}else for(let k=0;k<4;k++)g.N.push(n[0],n[1],n[2]);
  g.I.push(o,o+1,o+2,o,o+2,o+3);};
 // حلقة مستطيلة بزوايا مدورة: نقاط بنفس الترتيب لأي مقاس
 const ring=(hx,hz,r,M)=>{const pts=[],cs=[[1,1],[-1,1],[-1,-1],[1,-1]];for(let q=0;q<4;q++){const sx=cs[q][0],sz=cs[q][1],cx=sx*(hx-r),cz=sz*(hz-r);for(let k=0;k<=M;k++){const a=q*Math.PI/2+k/M*Math.PI/2;pts.push([CXx+cx+r*Math.cos(a),CZ+cz+r*Math.sin(a)]);}}pts.push(pts[0]);return pts;};
 // الزوايا الأربعة بالترتيب: (+,+) ثم (-,+) ثم (-,-) ثم (+,-) بزوايا 0..90 و90..180... تتطابق مع cs
 const M=A.cr>8?8:3,r0=A.cr*.5+2,in0=ring(Lx/2+8,Wz/2+6.5,r0,M);
 const ex=A.ends?A.ex:0,rowsE=ex,rowsS=A.sx,r1=A.cr+2;
 // لو مفيش مدرجات نهايات، ندي عمق صغير للنهايات (ربوة)
 const out0=ring(Lx/2+8+(A.ends?rowsE*1.05:5),Wz/2+6.5+rowsS*1.05,r1,M);
 const n=in0.length,lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const tiers=A.tiers,tierH=[];
 // ارتفاع كل صف
 const hAt=t=>0.6+t*(A.ends?0.62*rowsS:0.55*rowsS)*(tiers===2?1.15:1);
 const wall=part(A.wall),roof=part(A.roofc);
 const tg=[[0,tiers===2?.46:1]];if(tiers===2)tg.push([.54,1]);
 const rowsOf=(t0,t1,d)=>Math.max(2,Math.round((t1-t0)*d));
 // لو مفيش مدرجات نهايات: نتخطى القطع اللي على النهايات (نخليها ربوة سودا خضرا بدل جمهور)
 const grass=part([0.1,0.2,0.1]);
 let wallTopMax=0;
 for(let i=0;i<n-1;i++){
  // قطعة بين نقطتين متتاليتين: لازم نتخطى الفاصل بين زوايا (الترتيب فيه قفزة بين q و q+1 مستقيمة، عادي نوصلها)
  const a0=in0[i],a1=in0[i+1],b0=out0[i],b1=out0[i+1];
  const mid=lerp(a0,a1,.5),str=(i%(M+1))===M,isEnd=str?(Math.floor(i/(M+1))%2===1):Math.abs(mid[0]-CXx)>Lx/2;
  const segLen=Math.hypot(a1[0]-a0[0],a1[1]-a0[1]),depth=Math.hypot(b0[0]-a0[0],b0[1]-a0[1]);
  for(const [t0,t1] of (tiers===2?[[0,.46],[.54,1]]:[[0,1]])){
   const p0a=lerp(a0,b0,t0),p0b=lerp(a1,b1,t0),p1b=lerp(a1,b1,t1),p1a=lerp(a0,b0,t1);
   const h0=hAt(t0),h1=hAt(t1)+(t1===1?0.9:0),rows=rowsOf(t0,t1,depth/1.05);
   const Q=[[p0a[0],h0,p0a[1]],[p0b[0],h0,p0b[1]],[p1b[0],h1,p1b[1]],[p1a[0],h1,p1a[1]]];
   if(A.ends===0&&isEnd){quadTo(grass,Q[0],Q[1],Q[2],Q[3]);}
   else quadTo(crowd,Q[0],Q[1],Q[2],Q[3],[Math.max(.4,segLen/.72/NX),rows/NY]);
  }
  // سلم/ممشى بين الطبقتين
  if(tiers===2&&!(A.ends===0&&isEnd)){const q0=lerp(a0,b0,.46),q1=lerp(a1,b1,.46),q2=lerp(a1,b1,.54),q3=lerp(a0,b0,.54),h=hAt(.46)+.9,h2=hAt(.54);quadTo(wall,[q0[0],h,q0[1]],[q1[0],h,q1[1]],[q2[0],h2,q2[1]],[q3[0],h2,q3[1]]);}
  // جدار خلفي
  const ht=hAt(1)+0.9;wallTopMax=Math.max(wallTopMax,ht);
  if(!(A.ends===0&&isEnd))quadTo(wall,[b0[0],0,b0[1]],[b1[0],0,b1[1]],[b1[0],ht+1.2,b1[1]],[b0[0],ht+1.2,b0[1]]);
  // جدار أمامي قصير تحت أول صف
  quadTo(wall,[a0[0],0,a0[1]],[a1[0],0,a1[1]],[a1[0],hAt(0),a1[1]],[a0[0],hAt(0),a0[1]]);
  // السقف
  if(A.roof&&!isEnd){const ra0=lerp(a0,b0,.35),ra1=lerp(a1,b1,.35),rb0=lerp(a0,b0,1.08),rb1=lerp(a1,b1,1.08),y0=hAt(1)+14.5,y1=hAt(1)+12;
   quadTo(roof,[ra0[0],y0,ra0[1]],[ra1[0],y0,ra1[1]],[rb1[0],y1,rb1[1]],[rb0[0],y1,rb0[1]]);
   // ضلفة تحت السقف (سمك)
   quadTo(roof,[ra0[0],y0,ra0[1]],[ra1[0],y0,ra1[1]],[ra1[0],y0-.6,ra1[1]],[ra0[0],y0-.6,ra0[1]]);}
 }
 // أعمدة إضاءة (منشور 6 أضلاع) + رأس لمبة
 const mast=part([0.2,0.22,0.27]),head=part([4,3.9,3.5],true),prism=(g,x,z,r,h,y0)=>{const o=g.P.length/3;for(let k=0;k<6;k++){const a=k/6*Math.PI*2,c=Math.cos(a),s=Math.sin(a);g.P.push(x+c*r,y0,z+s*r,x+c*r*.6,y0+h,z+s*r*.6);g.N.push(c,.2,s,c,.2,s);}
  for(let k=0;k<6;k++){const k2=(k+1)%6;g.I.push(o+k*2,o+k2*2,o+k2*2+1,o+k*2,o+k2*2+1,o+k*2+1);}};
 const hd=(x,y,z,w,h)=>{const g=head;const o=g.P.length/3;const toC=[CXx-x,CZ-z],l=Math.hypot(toC[0],toC[1])||1,dx=toC[0]/l,dz=toC[1]/l,rx=-dz,rz=dx;
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){g.P.push(x+rx*u*w,y+v*h,z+rz*u*w);g.N.push(dx,0,dz);}g.I.push(o,o+1,o+2,o,o+2,o+3);};
 let poles=[];
 const gx=Lx/2,gz=Wz/2;
 if(A.poles==='corner')poles=[[-18,CZ+gz+20,38],[Lx+18,CZ+gz+20,38],[-18,CZ-gz-14,38],[Lx+18,CZ-gz-14,38]].map(p=>[p[0],p[1]-0,p[2]]);
 else if(A.poles==='rim'){const hh=hAt(1)+0.9+3;for(const p of [[.12,1],[.5,1],[.88,1],[.12,-1],[.5,-1],[.88,-1]]){const e=out0[0];poles.push([Lx*p[0],CZ+p[1]*(gz+rowsS*1.05+3),hh+16]);}}
 else poles=[[-6,CZ+gz+7,16],[Lx+6,CZ+gz+7,16],[-6,CZ-gz-7,16],[Lx+6,CZ-gz-7,16]];
 for(const [x,z,h] of poles){prism(mast,x,z,.7,h,0);hd(x,h+.5,z,2.6,1.6);lamps.push([x,h+.5,z]);}
 // v20: تفاصيل معمارية فعلية لكل استاد — لا تقتصر على شكل البطاقة.
 // نضيف واجهات خارجية، أعمدة، جسور سقف، شرائط مدرجات، شاشات ولوحات إضاءة.
 const steel=part(kind==='modern'?[0.055,0.085,0.12]:kind==='classic'?[0.12,0.15,0.17]:[0.16,0.18,0.2]);
 const concrete2=part(kind==='classic'?[0.29,0.27,0.22]:kind==='small'?[0.22,0.24,0.21]:[0.22,0.26,0.29]);
 const glass=part(kind==='modern'?[0.12,0.27,0.31]:[0.07,0.12,0.16]);
 const trim=part(kind==='classic'?[0.55,0.36,0.16]:kind==='bowl'?[0.28,0.48,0.42]:[0.12,0.48,0.48]);
 const led=part(kind==='classic'?[0.85,0.42,0.12]:[0.10,0.78,0.68],true);
 const board=part([0.025,0.055,0.085]);
 const boardGlow=part([0.18,0.82,0.72],true);
 const seatEdge=part(kind==='classic'?[0.38,0.29,0.18]:[0.15,0.25,0.26]);
 const aisle=part([0.10,0.13,0.16]);
 const boxAt=(g,x,y,z,sx,sy,sz)=>{
  const x0=x-sx/2,x1=x+sx/2,y0=y-sy/2,y1=y+sy/2,z0=z-sz/2,z1=z+sz/2;
  quadTo(g,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);
  quadTo(g,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);
  quadTo(g,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);
  quadTo(g,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
  quadTo(g,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);
  quadTo(g,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);
 };
 const beam=(g,a,b,w,h)=>{
  let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],dl=Math.hypot(dx,dy,dz)||1;dx/=dl;dy/=dl;dz/=dl;
  const ref=Math.abs(dy)>.9?[1,0,0]:[0,1,0];
  let rx=dy*ref[2]-dz*ref[1],ry=dz*ref[0]-dx*ref[2],rz=dx*ref[1]-dy*ref[0],rl=Math.hypot(rx,ry,rz)||1;rx/=rl;ry/=rl;rz/=rl;
  let ux=ry*dz-rz*dy,uy=rz*dx-rx*dz,uz=rx*dy-ry*dx,ul=Math.hypot(ux,uy,uz)||1;ux/=ul;uy/=ul;uz/=ul;
  const pt=(p,sr,sv)=>[p[0]+rx*sr*w*.5+ux*sv*h*.5,p[1]+ry*sr*w*.5+uy*sv*h*.5,p[2]+rz*sr*w*.5+uz*sv*h*.5];
  const a1=pt(a,-1,-1),a2=pt(a,1,-1),a3=pt(a,1,1),a4=pt(a,-1,1),b1=pt(b,-1,-1),b2=pt(b,1,-1),b3=pt(b,1,1),b4=pt(b,-1,1);
  quadTo(g,a1,a2,b2,b1);quadTo(g,a2,a3,b3,b2);quadTo(g,a3,a4,b4,b3);quadTo(g,a4,a1,b1,b4);quadTo(g,a4,a3,a2,a1);quadTo(g,b1,b2,b3,b4);
 };
 const sideOuter=Wz/2+rowsS*1.05+5.5,endOuter=Lx/2+(A.ends?rowsE*1.05:5)+5.5;
 const standTop=hAt(1)+0.9,roofY=standTop+(kind==='modern'?16:kind==='classic'?12:kind==='small'?8:10);
 // خطوط الصفوف وحواف الممرات: تعطي المدرجات طبقات واضحة بدل سطح مائل واحد.
 if(kind!=='small'){
  for(let t=.12;t<.94;t+=.105){
   for(let i=0;i<n-1;i++){
    const a0=in0[i],a1=in0[i+1],b0=out0[i],b1=out0[i+1];
    const q0=lerp(a0,b0,t),q1=lerp(a1,b1,t),y=hAt(t)+.055;
    quadTo(seatEdge,[q0[0],y,q0[1]],[q1[0],y,q1[1]],[q1[0],y+.075,q1[1]],[q0[0],y+.075,q0[1]]);
   }
  }
  // ممرات رأسية متكررة تقطع صفوف الجمهور بشكل طبيعي.
  for(let i=0;i<n-1;i++){
   const a0=in0[i],a1=in0[i+1],mid=lerp(a0,a1,.5),isEnd=Math.abs(mid[0]-CXx)>Lx/2-1;
   if(isEnd||i%5!==1)continue;
   const q0=lerp(a0,out0[i],.10),q1=lerp(a0,out0[i],.90),q2=lerp(a1,out0[i+1],.90),q3=lerp(a1,out0[i+1],.10);
   quadTo(aisle,[q0[0],hAt(.10)+.09,q0[1]],[q1[0],hAt(.90)+.09,q1[1]],[q2[0],hAt(.90)+.09,q2[1]],[q3[0],hAt(.10)+.09,q3[1]]);
  }
 }
 // شريط واجهة سفلي حول الاستاد مع خط LED واضح فوق الممر الرئيسي.
 for(const sign of [-1,1]){
  const z=CZ+sign*sideOuter;
  boxAt(concrete2,CXx,standTop*.49,z,Lx+18,Math.max(2.2,standTop*.19),1.6);
  boxAt(glass,CXx,standTop*.68,z+sign*.88,Lx*.78,Math.max(2.6,standTop*.24),.22);
  boxAt(trim,CXx,standTop*.89,z+sign*1.08,Lx+16,.62,1.05);
  boxAt(led,CXx,standTop*.89+.37,z+sign*1.12,Lx+14,.16,1.08);
  // وحدات زجاجية متكررة في الواجهة الخارجية.
  for(let j=0;j<7;j++){
   const x=5+j*(Lx-10)/6;
   boxAt(steel,x,standTop*.62,z+sign*1.25,1.0,standTop*.48,1.0);
   boxAt(glass,x+1.2,standTop*.63,z+sign*1.22,5.0,Math.max(1.3,standTop*.26),.22);
  }
 }
 // الأعمدة الرئيسية والدعامات تختلف حسب طابع كل استاد.
 const supportCount=kind==='modern'?7:kind==='classic'?5:kind==='bowl'?9:4;
 for(const sign of [-1,1]){
  for(let j=0;j<supportCount;j++){
   const x=4+j*(Lx-8)/Math.max(1,supportCount-1),z=CZ+sign*(sideOuter+1.6);
   const topY=kind==='bowl'?standTop+3:roofY;
   boxAt(steel,x,topY*.48,z,kind==='modern'?1.65:1.35,topY*.96,1.55);
   if(A.roof){
    beam(steel,[x,topY-1.8,CZ+sign*(Wz/2+7)],[x,topY+1.2,CZ+sign*(sideOuter+7)],kind==='modern'?1.05:.78,kind==='modern'?.9:.7);
    beam(trim,[x-1,topY-2.2,CZ+sign*(sideOuter+2)],[x+1,topY-2.2,CZ+sign*(sideOuter+2)],.28,.28);
   }else{
    beam(steel,[x,standTop*.78,z],[x,topY,z],.9,.9);
   }
  }
  if(A.roof){
   const zIn=CZ+sign*(Wz/2+7),zOut=CZ+sign*(sideOuter+7);
   beam(steel,[0,roofY,zOut],[Lx,roofY,zOut],1.15,1.1);
   beam(steel,[0,roofY+1.1,zIn],[Lx,roofY+1.1,zIn],.95,.9);
   if(kind==='modern'){
    for(let j=0;j<9;j++){
     const x=2+j*(Lx-4)/8;
     beam(steel,[x,roofY+1,zIn],[x,roofY+2.1,zOut],.82,.72);
     beam(trim,[x,roofY+2.45,zOut-1.0],[x,roofY+2.45,zOut+1.0],.38,.38);
    }
    boxAt(led,CXx,roofY+1.8,zOut,Lx+4,.28,1.25);
   }else{
    for(let j=0;j<5;j++){
     const x=5+j*(Lx-10)/4;
     beam(steel,[x,roofY,zIn],[x,roofY-1.5,zOut],.72,.62);
    }
    boxAt(trim,CXx,roofY-1,zOut,Lx+3,.42,.85);
   }
  }
 }
 // استاد الوعاء له حاجز محيطي مفتوح وأضلاع خرسانية رأسية حول المدرجات.
 if(kind==='bowl'){
  const railY=standTop+3.4;
  for(const sign of [-1,1]){
   const z=CZ+sign*(sideOuter+2.4);
   boxAt(steel,CXx,railY,z,Lx+20,.75,1.25);
   boxAt(trim,CXx,railY+.52,z,Lx+18,.18,1.22);
   for(let j=0;j<11;j++){
    const x=-4+j*(Lx+8)/10;
    boxAt(concrete2,x,standTop*.55,z+sign*.7,1.55,standTop*1.1,1.2);
   }
  }
  for(const x of [-rowsE*.65,Lx+rowsE*.65]){
   boxAt(board,x,standTop+7,CZ,1.5,7.5,18);
   boxAt(boardGlow,x+(x<CXx?1:-1)*.82,standTop+7,CZ,.18,5.8,13.5);
  }
 }
 // الاستاد الحديث: حلقة سقف كاملة، واجهة زجاجية، جسور متقاطعة وشاشتان كبيرتان.
 if(kind==='modern'){
  const roofRingY=roofY+3.2;
  for(let i=0;i<n-1;i++){
   const a0=out0[i],a1=out0[i+1];
   beam(steel,[a0[0],roofRingY,a0[1]],[a1[0],roofRingY,a1[1]],1.05,1.05);
   if(i%3===0){const b0=in0[i],b1=in0[i+1];beam(trim,[b0[0],roofRingY-1.4,b0[1]],[a0[0],roofRingY,a0[1]],.58,.58);}
  }
  for(const sign of [-1,1]){
   const z=CZ+sign*(sideOuter+8.4);
   boxAt(glass,CXx,standTop*.45,z,Lx+6,standTop*.72,.48);
   boxAt(led,CXx,standTop*.82,z+sign*.28,Lx+8,.24,.36);
  }
  for(const x of [-rowsE*.7,Lx+rowsE*.7]){
   boxAt(board,x,standTop+8,CZ,1.8,9.5,22);
   boxAt(boardGlow,x+(x<CXx?1:-1)*.96,standTop+8,CZ,.2,7.4,17);
  }
  // حلقة ضوء رفيعة أسفل السقف من الداخل.
  for(const sign of [-1,1])boxAt(led,CXx,roofY+2.3,CZ+sign*(Wz/2+8),Lx+12,.22,.32);
 }
 // الاستاد الكلاسيكي: سقف جانبي أقدم، أعمدة أوضح، ولافتات بألوان دافئة.
 if(kind==='classic'){
  for(const sign of [-1,1]){
   const z=CZ+sign*(sideOuter+8);
   boxAt(concrete2,CXx,standTop+2,z,Lx+12,2.2,3.2);
   boxAt(trim,CXx,standTop+3.25,z+sign*1.6,Lx+6,.35,.35);
  }
  for(const x of [-rowsE*.55,Lx+rowsE*.55]){
   boxAt(board,x,standTop+5,CZ,1.4,6.5,15);
   boxAt(led,x+(x<CXx?1:-1)*.76,standTop+5,CZ,.16,4.7,11);
  }
 }
 // الملعب الصغير: مدرج محلي منخفض مع مظلة للمدرج الرئيسي ومدخل واضح.
 if(kind==='small'){
  const z=CZ+(Wz/2+rowsS*1.05+5)*-1,canopyY=standTop+8;
  for(const x of [CXx-22,CXx-8,CXx+8,CXx+22]){
   boxAt(steel,x,canopyY*.5,z,1.1,canopyY,1.1);
   beam(steel,[x-2,canopyY,z],[x+2,canopyY,z],.6,.5);
  }
  beam(steel,[CXx-26,canopyY,z],[CXx+26,canopyY,z],1.0,.9);
  boxAt(trim,CXx,canopyY-1,z,56,.4,1.2);
  boxAt(board,CXx,standTop+5,CZ+(Wz/2+rowsS*1.05+10)*-1,1.0,5.5,10);
  boxAt(boardGlow,CXx+.56,standTop+5,CZ+(Wz/2+rowsS*1.05+10)*-1,.16,4.2,7.5);
  for(const x of [CXx-31,CXx+31])boxAt(concrete2,x,2,z,5,4,4);
 }
 // أشرطة LED وبنية الزوايا؛ تخدم كل الاستادات من دون تكلفة هندسية كبيرة.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=CXx+sx*(Lx/2+rowsE*.45+3),z=CZ+sz*(Wz/2+rowsS*.45+3);
  boxAt(concrete2,x,standTop*.52,z,3.4,standTop,3.4);
  boxAt(glass,x,standTop*.73,z+sz*1.85,2.2,standTop*.30,.18);
  if(kind!=='small')boxAt(trim,x,standTop*.91,z+sz*2.0,3.8,.35,.35);
 }
 // لوحة الإضاءة الصغيرة أعلى الواجهة، مع أضواء محيطية قابلة للرؤية ليلاً.
 if(kind!=='small'){
  for(const sign of [-1,1]){
   const z=CZ+sign*(sideOuter+2.2);
   for(let j=0;j<9;j++){
    const x=2+j*(Lx-4)/8;
    boxAt(led,x,standTop+1.35,z,2.1,.18,.28);
   }
  }
 }
 // سور قدام الملعب الصغير
 return {parts,crowd,lamps,verts:parts.reduce((s,p)=>s+p.P.length/3,0)+crowd.P.length/3};
}
if(typeof module!=='undefined')module.exports={STADS,genStadium};
