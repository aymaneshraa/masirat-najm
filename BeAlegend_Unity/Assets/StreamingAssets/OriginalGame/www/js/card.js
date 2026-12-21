// كن أسطورة — كارت اللاعب: صورة المستخدم + اسمه + ناديه + أرقامه وجوايزه، بيتحفظ صورة على الجهاز أو يتشارك (فيسبوك وغيره) وعليه اسم اللعبة
'use strict';
window.egEagle=function(g,x,y,w,h){g.save();g.translate(x,y);g.scale(w/30,h/20);g.fillStyle='#C09300';g.fill(new Path2D('M13.3 8.5h3.4v3.4q0 1.6-1.7 2.3-1.7-.7-1.7-2.3zM13.3 8.7q-2-1.6-3.7.2 1.2-.2 1.8.5-1.2 0-1.6 1 1.2-.5 1.9.1-.9.4-1 1.3 1.3-.9 3.2-.6zM16.7 8.7q2-1.6 3.7.2-1.2-.2-1.8.5 1.2 0 1.6 1-1.2-.5-1.9.1.9.4 1 1.3-1.3-.9-3.2-.6zM15 6.7a1 1 0 1 1 0 2 1 1 0 0 1 0-2z'));g.restore();};
const CARD_PHOTO='masiret-nagm-photo';
const PLAY_URL='https://play.google.com/store/apps/details?id=com.zgames.vision';
let cardImg=null,cardBack='career';
function cardPhoto(){if(cardImg!==null)return Promise.resolve(cardImg);let u=null;try{u=localStorage.getItem(CARD_PHOTO);}catch(e){}if(!u){cardImg=false;return Promise.resolve(false);}
 return new Promise(r=>{const im=new Image();im.onload=()=>{cardImg=im;r(im);};im.onerror=()=>{cardImg=false;r(false);};im.src=u;});}
function openCard(from){cardBack=from||'career';show('card');renderCard();}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function fitText(g,t,max,size,weight){let s=size;g.font=`${weight||800} ${s}px Changa, sans-serif`;while(g.measureText(t).width>max&&s>18){s-=2;g.font=`${weight||800} ${s}px Changa, sans-serif`;}return s;}
async function drawCard(cv,sc){const c=App.c;if(!c)return;try{if(document.fonts)await Promise.race([document.fonts.load('800 40px Changa'),new Promise(r=>setTimeout(r,900))]);}catch(e){}
 const EN_=!!(window.I18N&&I18N.en);const SC=sc||1,W=1080,H=1350;cv.width=W*SC;cv.height=H*SC;const g=cv.getContext('2d');g.scale(SC,SC);g.direction='rtl';
 const k=kitOf(c.club||{}),k0=k[0]||'#1E88E5',k1=k[1]||'#fff',k2=k[2]||k0,gold='#F5C542',acc='#F4BD32';
 // الخلفية بألوان النادي
 const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#0B1230');bg.addColorStop(.55,'#070B16');bg.addColorStop(1,'#101a3d');g.fillStyle=bg;g.fillRect(0,0,W,H);
 g.save();g.globalAlpha=.24;g.fillStyle=k0;g.beginPath();g.moveTo(W*.55,0);g.lineTo(W,0);g.lineTo(W,H*.42);g.closePath();g.fill();g.fillStyle=k1;g.globalAlpha=.10;g.beginPath();g.moveTo(.72*W,0);g.lineTo(W,0);g.lineTo(W,H*.22);g.closePath();g.fill();
 g.globalAlpha=.05;g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(W/2,H*.6,230,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(0,H*.6);g.lineTo(W,H*.6);g.stroke();g.restore();
 const fr=g.createLinearGradient(0,0,W,H);fr.addColorStop(0,'#FFE08A');fr.addColorStop(.5,gold);fr.addColorStop(1,'#B8860B');g.strokeStyle=fr;g.lineWidth=14;rr(g,18,18,W-36,H-36,46);g.stroke();
 // اسم اللعبة
 g.textAlign='center';g.textBaseline='middle';g.font='800 72px Changa, sans-serif';const w1=g.measureText('كن ').width,w2=g.measureText('أسطورة').width,x0=W/2+(w1+w2)/2;
 if(EN_){g.direction='ltr';g.textAlign='left';const e1=g.measureText('Be a ').width,e2=g.measureText('Legend').width,ex=W/2-(e1+e2)/2;g.fillStyle='#fff';g.fillText('Be a ',ex,100);g.fillStyle=acc;g.fillText('Legend',ex+e1,100);g.direction='rtl';}else{g.textAlign='right';g.fillStyle='#fff';g.fillText('كن ',x0,100);g.fillStyle=acc;g.fillText('أسطورة',x0-w1,100);}
 g.textAlign='center';g.font='700 32px Changa, sans-serif';g.fillStyle='rgba(238,242,255,.92)';g.fillText(EN_?'The Be a Legend game':'لعبة كن أسطورة',W/2,154);
 // التقييم والمركز
 const o=ovr(c);g.fillStyle='rgba(7,11,22,.88)';rr(g,W-236,196,176,206,30);g.fill();g.strokeStyle=gold;g.lineWidth=5;rr(g,W-236,196,176,206,30);g.stroke();
 g.fillStyle=gold;g.font='800 108px Changa, sans-serif';g.fillText(String(o),W-148,282);g.fillStyle='#fff';fitText(g,POS[c.pos].n,150,40,800);g.fillText(POS[c.pos].n,W-148,368);
 // العلم والرقم
 const C=CBY[c.nat]||{flag:['#888','#aaa','#666'],n:''};g.save();rr(g,60,200,160,106,18);g.clip();if(!(window.FLAGS&&FLAGS.draw(g,c.nat,60,200,160,106))){if(c.nat==='DZ'){/* v247: علم الجزائر */g.fillStyle='#006633';g.fillRect(60,200,80,106);g.fillStyle='#FFFFFF';g.fillRect(140,200,80,106);g.fillStyle='#D21034';g.beginPath();g.arc(140,253,29,0,7);g.fill();g.save();g.beginPath();g.arc(149,253,23,0,7);g.clip();g.fillStyle='#006633';g.fillRect(60,200,80,106);g.fillStyle='#FFFFFF';g.fillRect(140,200,80,106);g.restore();g.fillStyle='#D21034';g.beginPath();for(let k=0;k<10;k++){const r=k%2?5:12,t=-Math.PI/2+k*Math.PI/5;g.lineTo(161+Math.cos(t)*r,253+Math.sin(t)*r);}g.closePath();g.fill();}else for(let i=0;i<3;i++){g.fillStyle=C.flag[i];if(C.dir==='v')g.fillRect(60+i*160/3,200,160/3+1,106);else g.fillRect(60,200+i*106/3,160,106/3+1);}if(c.nat==='EG')egEagle(g,60,200,160,106);if(c.nat==='SD'){g.fillStyle='#007229';g.beginPath();g.moveTo(60,200);g.lineTo(60+160*.4,253);g.lineTo(60,306);g.closePath();g.fill();}}g.restore();g.strokeStyle='#fff';g.lineWidth=4;rr(g,60,200,160,106,18);g.stroke();
 g.fillStyle='#fff';fitText(g,C.n,180,34,700);g.fillText(C.n,140,344);
 g.fillStyle='rgba(7,11,22,.88)';rr(g,68,366,144,106,26);g.fill();g.fillStyle=acc;g.font='800 68px Changa, sans-serif';g.fillText(String(c.num),140,422);
 // اللاعب واقف في النص بطقم ناديه
 let fcIm=null;if(c.faceMode==='real'){fcIm=(await cardPhoto())||null;}
 if(fcIm){ // صورته هي اللي في النص (زي كارت أنت المدرب) — object-cover في فريم دهبي
  const px=W/2-272,py=316,pw=544,ph=726;
  g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=30;g.shadowOffsetY=12;g.fillStyle='#0B0F1A';rr(g,px,py,pw,ph,36);g.fill();g.restore();
  g.save();rr(g,px,py,pw,ph,36);g.clip();
  const sc=Math.max(pw/fcIm.width,ph/fcIm.height),dw=fcIm.width*sc,dh=fcIm.height*sc;
  g.drawImage(fcIm,px+(pw-dw)/2,py+(ph-dh)/2,dw,dh);g.restore();
  g.strokeStyle='rgba(245,197,66,.9)';g.lineWidth=5;rr(g,px,py,pw,ph,36);g.stroke();}
 else drawFigure(g,W/2,196,846,c,k,null);
 // الأرقام حوالين اللاعب
 const tro=(c.trophies||[]).filter(t=>t.k!=='award').length,aw=(c.trophies||[]).filter(t=>t.k==='award').length;
 let mv='—';try{mv=money(marketValue(c));}catch(e){}
 const tot=c.tot||{};const SL=[[tot.apps||0,'ماتش'],[tot.g||0,'هدف'],[tot.a||0,'أسيست'],[tot.motm||0,'رجل الماتش']],SR=[[tro,'بطولة'],[aw,'جايزة فردية'],[c.won||0,'كرة ذهبية'],[mv,'القيمة']];
 const cw3=228,chh=118,gx0=44,gy0=506;
 SL.forEach((s,i)=>statCell(g,gx0,gy0+i*(chh+12),cw3,chh,s[0],s[1],false));
 SR.forEach((s,i)=>statCell(g,W-gx0-cw3,gy0+i*(chh+12),cw3,chh,s[0],s[1],i===2&&s[0]>0));
 // الاسم والنادي تحت اللاعب
 g.fillStyle='#fff';fitText(g,c.name,W-140,80,800);g.fillText(c.name,W/2,EN_?1116:1102);
 const club=c.retired?'معتزل':(c.club?c.club.name:'');g.font='800 46px Changa, sans-serif';const cnw=g.measureText(club).width;
 g.fillStyle=k0;rr(g,W/2-cnw/2-80,1132,64,64,16);g.fill();g.fillStyle=k1;g.fillRect(W/2-cnw/2-80,1184,64,14);g.fillStyle='rgba(238,242,255,.95)';g.fillText(club,W/2+28,1166);
 g.font='700 34px Changa, sans-serif';g.fillStyle='rgba(238,242,255,.92)';if(EN_){g.direction='ltr';g.fillText(`${c.age} yrs · Season ${c.season}${c.tierShort?' · '+I18N.t(c.tierShort):''}`,W/2,1230);g.direction='rtl';}else g.fillText(`${c.age} سنة · الموسم ${c.season}${c.tierShort?' · '+c.tierShort:''}`,W/2,1230);
 const best=(c.trophies||[]).slice().reverse().find(t=>t.n);if(best){g.fillStyle=gold;fitText(g,'★ '+best.n+' — الموسم '+best.s,W-160,34,700);if(EN_)g.direction='ltr';g.fillText('★ '+best.n+' — الموسم '+best.s,W/2,1272);g.direction='rtl';}
 }
function statCell(g,x,y,w,h,val,lbl,gld){g.fillStyle='rgba(7,11,22,.82)';rr(g,x,y,w,h,22);g.fill();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=2.5;rr(g,x,y,w,h,22);g.stroke();
 g.fillStyle=gld?'#F5C542':'#fff';g.textAlign='center';fitText(g,String(val),w-20,58,800);g.fillText(String(val),x+w/2,y+50);g.fillStyle='rgba(238,242,255,.95)';fitText(g,lbl,w-20,30,700);g.fillText(lbl,x+w/2,y+94);}
// لاعب كارتون واقف: راس ببشرته وشعره (أو وشه من صورته)، فانلة النادي ورقمه، شورت وجوارب وجزمة، وكورة جنبه
function drawFigure(g,cx,top,H,c,k,faceIm){
 const k0=k[0],k1=k[1],k2=k[2]||k[0],skin=c.skin||'#C68E64',hair=c.hair||'#1A1A1A',fg=lum(k0)>.6?'#111':'#fff';
 const u=H/846,hx=cx,hy=top+92*u,hrx=74*u,hry=90*u;
 g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=26*u;g.shadowOffsetY=10*u;
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx,top+838*u,150*u,20*u,0,0,Math.PI*2);g.fill();g.restore();
 const seg=(x1,y1,x2,y2,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};
 // رجليه وجواربه وجزمته
 seg(cx-44*u,top+560*u,cx-48*u,top+772*u,46*u,skin);seg(cx+44*u,top+560*u,cx+48*u,top+772*u,46*u,skin);
 seg(cx-48*u,top+690*u,cx-50*u,top+782*u,50*u,k0);seg(cx+48*u,top+690*u,cx+50*u,top+782*u,50*u,k0);
 seg(cx-49*u,top+700*u,cx-50*u,top+726*u,52*u,k1);seg(cx+49*u,top+700*u,cx+50*u,top+726*u,52*u,k1);
 g.fillStyle='#141414';g.beginPath();g.ellipse(cx-54*u,top+792*u,44*u,20*u,-.1,0,Math.PI*2);g.fill();g.beginPath();g.ellipse(cx+54*u,top+792*u,44*u,20*u,.1,0,Math.PI*2);g.fill();
 // الشورت
 g.fillStyle=k2;g.beginPath();g.moveTo(cx-96*u,top+428*u);g.lineTo(cx+96*u,top+428*u);g.lineTo(cx+104*u,top+576*u);g.lineTo(cx+14*u,top+576*u);g.lineTo(cx,top+520*u);g.lineTo(cx-14*u,top+576*u);g.lineTo(cx-104*u,top+576*u);g.closePath();g.fill();
 g.fillStyle=k1;g.fillRect(cx-96*u,top+428*u,192*u,16*u);
 // الفانلة
 g.beginPath();g.moveTo(cx-118*u,top+212*u);g.quadraticCurveTo(cx,top+178*u,cx+118*u,top+212*u);g.lineTo(cx+98*u,top+432*u);g.lineTo(cx-98*u,top+432*u);g.closePath();g.fillStyle=k0;g.fill();
 g.fillStyle=k1;g.fillRect(cx-98*u,top+408*u,196*u,24*u);
 // الأكمام والدراعات
 seg(cx-112*u,top+224*u,cx-176*u,top+318*u,58*u,k0);seg(cx+112*u,top+224*u,cx+176*u,top+318*u,58*u,k0);
 seg(cx-158*u,top+296*u,cx-172*u,top+320*u,60*u,k1);seg(cx+158*u,top+296*u,cx+172*u,top+320*u,60*u,k1);
 seg(cx-178*u,top+322*u,cx-186*u,top+470*u,34*u,skin);seg(cx+178*u,top+322*u,cx+186*u,top+470*u,34*u,skin);
 g.fillStyle=skin;g.beginPath();g.arc(cx-187*u,top+486*u,22*u,0,Math.PI*2);g.fill();g.beginPath();g.arc(cx+187*u,top+486*u,22*u,0,Math.PI*2);g.fill();
 // ياقة الفانلة
 g.fillStyle=k1;g.beginPath();g.moveTo(cx-34*u,top+196*u);g.lineTo(cx+34*u,top+196*u);g.lineTo(cx,top+238*u);g.closePath();g.fill();
 // رقبته
 g.fillStyle=skin;g.fillRect(cx-22*u,top+150*u,44*u,52*u);
 // اسم اللاعب ورقمه على الفانلة
 g.fillStyle=fg;g.textAlign='center';fitText(g,lastName(c.name).replace(/^[^ ]+\. /,''),180*u,34*u,800);g.fillText(lastName(c.name).replace(/^[^ ]+\. /,''),cx,top+268*u);
 g.font=`800 ${118*u}px Changa, sans-serif`;g.fillText(String(c.num),cx,top+368*u);
 // الكورة جنب رجله
 g.save();g.beginPath();g.arc(cx+238*u,top+800*u,46*u,0,Math.PI*2);g.clip();g.fillStyle='#F5F5F5';g.fillRect(cx+188*u,top+750*u,100*u,100*u);
 g.fillStyle='#1B1B1B';g.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;g.lineTo(cx+238*u+Math.cos(a)*17*u,top+800*u+Math.sin(a)*17*u);}g.closePath();g.fill();
 g.beginPath();g.arc(cx+238*u+38*u,top+772*u,9*u,0,Math.PI*2);g.fill();g.beginPath();g.arc(cx+238*u-36*u,top+786*u,9*u,0,Math.PI*2);g.fill();g.beginPath();g.arc(cx+238*u+18*u,top+830*u,9*u,0,Math.PI*2);g.fill();g.beginPath();g.arc(cx+238*u-24*u,top+828*u,9*u,0,Math.PI*2);g.fill();g.restore();
 g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=3;g.beginPath();g.arc(cx+238*u,top+800*u,46*u,0,Math.PI*2);g.stroke();
 // راسه: وشه من صورته لو متفعّل، ولا بشرته وشعره
 if(faceIm){g.save();g.beginPath();g.ellipse(hx,hy,hrx,hry,0,0,Math.PI*2);g.clip();g.drawImage(faceIm,hx-hrx,hy-hry,hrx*2,hry*2);g.restore();
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=3;g.beginPath();g.ellipse(hx,hy,hrx,hry,0,0,Math.PI*2);g.stroke();}
 else drawHead(g,hx,hy,hrx,hry,c.faceP||defFaceP(c),u);}
// وش كارتون بارامتري: نفس ستايل الجسم، ملامحه متظبطة من صورة المستخدم (من غير ما يظهر بكسل واحد منها)
function defFaceP(c){return{skin:c.skin||'#C68E64',hair:c.hair||'#1A1A1A',hairline:.2,hairLen:'short',beard:0,brow:1,faceW:1};}
function drawHead(g,cx,cy,rx,ry,P,u){
 const skin=P.skin,hair=P.hair;rx*=P.faceW||1;
 g.fillStyle=skin;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.fill();
 // لحية خفيفة/دقن: تظليل بني في منطقة الفك، مش صورة
 if(P.beard){g.save();g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.clip();
  g.globalAlpha=P.beard===2?.8:.16;g.fillStyle=hair;
  g.beginPath();g.ellipse(cx,cy+ry*.48,rx*.97,ry*.58,0,0,Math.PI*2);g.fill();
  g.restore();}
 // شعر: كثافة الخط الأمامي وطول الجوانب من الصورة
 g.fillStyle=hair;
 const hl=Math.max(0,Math.min(.45,P.hairline||.2));
 g.beginPath();g.ellipse(cx,cy-ry*(.44+hl*.3),rx*1.05,ry*(.64-hl*.3),0,Math.PI,Math.PI*2);g.fill();
 g.beginPath();g.ellipse(cx-rx*.97,cy-ry*(.44+hl*.3)+ry*.1,rx*.14,ry*(.3-hl*.15),0,0,Math.PI*2);g.fill();
 g.beginPath();g.ellipse(cx+rx*.97,cy-ry*(.44+hl*.3)+ry*.1,rx*.14,ry*(.3-hl*.15),0,0,Math.PI*2);g.fill();
 if(P.hairLen!=='short'){const sl=P.hairLen==='long'?ry*.6:ry*.3;
  g.beginPath();g.ellipse(cx-rx*.97,cy-ry*.1+sl/2,rx*.15,sl/2,0,0,Math.PI*2);g.fill();
  g.beginPath();g.ellipse(cx+rx*.97,cy-ry*.1+sl/2,rx*.15,sl/2,0,0,Math.PI*2);g.fill();}
 // حواجب
 g.fillStyle=hair;const bw=P.brow?rx*.34:rx*.3,bh=P.brow?ry*.075:ry*.035;
 rr(g,cx-rx*.34-bw/2,cy-ry*.22,bw,bh,bh/2);g.fill();rr(g,cx+rx*.34-bw/2,cy-ry*.22,bw,bh,bh/2);g.fill();
 // عيون
 g.fillStyle='#fff';g.beginPath();g.ellipse(cx-rx*.34,cy,rx*.17,ry*.11,0,0,Math.PI*2);g.fill();g.beginPath();g.ellipse(cx+rx*.34,cy,rx*.17,ry*.11,0,0,Math.PI*2);g.fill();
 g.fillStyle='#111';g.beginPath();g.arc(cx-rx*.34,cy,rx*.055,0,Math.PI*2);g.fill();g.beginPath();g.arc(cx+rx*.34,cy,rx*.055,0,Math.PI*2);g.fill();
 // ضحكة
 g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=6*u;g.beginPath();g.arc(cx,cy+ry*.28,rx*.4,.35,Math.PI-.35);g.stroke();}
// استخراج ملامح الوش من الصورة (المقصوصة على الوش من شاشة القص) — كله على الجهاز
function faceParams(img){const S=128,cv=document.createElement('canvas');cv.width=S;cv.height=S;const g=cv.getContext('2d');g.drawImage(img,0,0,S,S);
 const d=g.getImageData(0,0,S,S).data;
 const px=(x,y)=>{const i=(y*S+x)*4;return[d[i],d[i+1],d[i+2]];};
 const isSkin=p=>p[0]>p[1]&&p[0]>p[2]&&p[0]-p[2]>10&&p[0]>80;
 const isDark=p=>p[0]+p[1]+p[2]<280;
 const hex=(r,gg,b)=>'#'+[r,gg,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 // نلاقي بقعه البشرة (الوش والرقبة) في أي حتة في الكادر
 const mask=new Uint8Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++)mask[y*S+x]=isSkin(px(x,y))?1:0;
 let x0=S,x1=0,y0=S,y1=0,tot=0;
 for(let y=0;y<S;y++){let row=0;for(let x=0;x<S;x++)row+=mask[y*S+x];if(row>S*.08){if(y<y0)y0=y;if(y>y1)y1=y;}}
 for(let x=0;x<S;x++){let col=0;for(let y=0;y<S;y++)col+=mask[y*S+x];if(col>S*.08){if(x<x0)x0=x;if(x>x1)x1=x;}}
 if(x1<=x0||y1<=y0){x0=S*.28;x1=S*.72;y0=S*.12;y1=S*.77;}
 const bw=x1-x0,bh=y1-y0;tot=bw*bh;
 // لون البشرة: متوسط بيكسلات البشرة في تلتين الوش الفوقانيين
 let r0=0,g0=0,b0=0,nn=0;for(let y=y0;y<y0+bh*.62;y++)for(let x=x0+bw*.2;x<x1-bw*.2;x++){if(mask[y*S+x]){const p=px(x,y);r0+=p[0];g0+=p[1];b0+=p[2];nn++;}}
 const skin=nn?hex(r0/nn,g0/nn,b0/nn):'#C68E64';
 // الشعر: البيكسلات الغامقة فوق الوش وعلى جوانبه العلوية
 let hr=0,hg=0,hb=0,hn=0;
 const hy0=Math.max(0,Math.round(y0-bh*.3)),hy1=Math.round(y0+bh*.15),hx0=Math.max(0,Math.round(x0-bw*.12)),hx1=Math.min(S-1,Math.round(x1+bw*.12));
 for(let y=hy0;y<hy1;y++)for(let x=hx0;x<hx1;x++){const p=px(x,y);if(isDark(p)){hr+=p[0];hg+=p[1];hb+=p[2];hn++;}}
 const hair=hn?hex(hr/hn,hg/hn,hb/hn):'#1A1A1A';
 // خط الشعر: امتى يوقف الغامق فوق النص
 let hairline=0;for(let y=Math.round(y0)-1;y>=hy0;y--){let n=0,t=0;for(let x=Math.round(x0+bw*.3);x<x1-bw*.3;x++){t++;if(isDark(px(x,y)))n++;}if(t&&n/t>.22)hairline=(y0-y)/bh;else break;}
 // طول الشعر: غامق تحت نص الوش على الجوانب (بره بقعة البشرة)
 const sideY=xa=>{let last=0;for(let y=y0+bh*.3;y<Math.min(S-1,y1+bh*.5);y++){let n=0,t=0;for(let x=xa[0];x<xa[1];x++){t++;if(isDark(px(x|0,y|0)))n++;}if(n/t>.45)last=(y-y0)/bh;}return last;};
 const sideRun=left=>{let run=0;for(let y=Math.round(y0+bh*.12);y<Math.min(S-2,y1+bh*.6);y++){let n=0,t=0;
   const xa=left?Math.max(0,Math.round(x0-bw*.16)):Math.round(x1+bw*.02),xb=left?Math.max(1,Math.round(x0+bw*.02)):Math.min(S-1,Math.round(x1+bw*.16));
   for(let x=xa;x<xb;x++){t++;if(isDark(px(x,y)))n++;}if(t&&n/t>.3)run=(y-y0)/bh;else if(run>0)break;}return run;};
 const sl=Math.max(sideRun(true),sideRun(false));
 const hairLen=sl>.9||sl<.35?'short':sl<.7?'med':'long';
 // لحية: نقط غامقة جوه بقعة البشرة في تلت الوش التحتاني
 let dn=0,dt=0;for(let y=Math.round(y0+bh*.55);y<y1;y++)for(let x=Math.round(x0+bw*.15);x<x1-bw*.15;x++){if(mask[y*S+x]&&mask[y*S+x+1]){const a=px(x,y),b=px(x+1,y);dn+=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);dt++;}}
 const chinDen=dt?dn/dt:0,beard=chinDen>80?2:chinDen>14?1:0;
 // حواجب: كثافة الغامق في شريط فوق العيون المتوقعة
 let bn=0,bt=0;for(let y=Math.round(y0+bh*.44);y<y0+bh*.58;y++)for(let x=x0+bw*.15;x<x1-bw*.15;x++){bt++;if(isDark(px(x,y|0)))bn++;}
 const brow=bt&&bn/bt>.1?1:0;
 // عرض الوش من نسبة بقعة البشرة
 const faceW=Math.max(.9,Math.min(1.12,.55+(bw/bh)*.55));
 const browDen2=bt?bn/bt:0;return{skin,hair,hairline:+hairline.toFixed(2),hairLen,beard,brow,faceW:+faceW.toFixed(2),_dbg:{browDen:+browDen2.toFixed(2),chinDen:+chinDen.toFixed(2),sl:+sl.toFixed(2),bbox:[x0,y0,x1,y1].map(v=>+(v/S).toFixed(2))}};}
function renderCard(){const cv=$('cdCv');if(!cv||!App.c)return;drawCard(cv).catch(e=>console.error(e));
 let hasPh=false;try{hasPh=!!localStorage.getItem(CARD_PHOTO);}catch(e){}
 $('cdNoPh').classList.toggle('hidden',!hasPh);$('cdMode').classList.toggle('hidden',!hasPh);$('cdNote').classList.toggle('hidden',!hasPh);
 if(hasPh){const m=App.c.faceMode==='real'?'real':'toon';$('cdMode').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));}}
function cardB64(cv){return (cv||$('cdCv')).toDataURL('image/png').split(',')[1];}
function cardName(){return 'masiret-nagm-'+(App.c?App.c.name.replace(/\s+/g,'-'):'card')+'.png';}
function cardBlob(cv){return new Promise(r=>(cv||$('cdCv')).toBlob(b=>r(b),'image/png'));}
function cardDownload(cv){const a=document.createElement('a');a.href=(cv||$('cdCv')).toDataURL('image/png');a.download=cardName();document.body.appendChild(a);a.click();a.remove();}
/* (v196) حفظ / مشاركة / رفع صورة من أي شاشة فيها الكارت (الرئيسية، البداية، شاشة الكارت). الكارت بس هو اللي بيتحفظ ويتشارك */
async function cardFull(sc){const cv=document.createElement('canvas');await drawCard(cv,sc);return cv;}
async function cardSaveAny(){try{const cv=await cardFull();try{if(Nat&&Nat.saveImage){const r=await Nat.saveImage({b64:cardB64(cv),name:cardName()});if(r&&r.saved){toast('الكارت اتحفظ في الصور (Pictures/MasiretNagm)');return;}await Nat.shareImage({b64:cardB64(cv),text:''});return;}}catch(e){}cardDownload(cv);toast('الكارت اتحفظ');}catch(e){console.error(e);toast('معرفتش أحفظ الكارت');}}
async function cardShareAny(){const c=App.c;if(!c)return;const text=(window.I18N&&I18N.en)?`${c.name} · Rating ${ovr(c)} · ${c.club?c.club.name:''}\nStart your career from the 4th division and chase the Ballon d'Or in "Be a Legend" 👇\n${PLAY_URL}`:`${c.name} · تقييم ${ovr(c)} · ${c.club?c.club.name:''}\nابدأ مسيرتك من الدرجة الرابعة للكرة الذهبية في «كن أسطورة» 👇\n${PLAY_URL}`;
 try{const cv=await cardFull();
  try{if(Nat&&Nat.shareImage){await Nat.shareImage({b64:cardB64(cv),text});return;}}catch(e){}
  try{const b=await cardBlob(cv);const file=new File([b],cardName(),{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text});return;}}catch(e){if(e&&e.name==='AbortError')return;}
  cardDownload(cv);toast('الكارت اتحمّل — ارفعه على فيسبوك من الصور');}catch(e){console.error(e);toast('معرفتش أشارك الكارت');}}
function cardPickPhoto(){const f=document.createElement('input');f.type='file';f.accept='image/*';f.style.display='none';f.onchange=e=>{const fl=e.target.files&&e.target.files[0];f.remove();if(!fl)return;const rd=new FileReader();rd.onload=()=>processPhoto(rd.result);rd.readAsDataURL(fl);};document.body.appendChild(f);f.click();}
let _hcTok=0,_hcSig=null,_hcUrl=null;
/* (v197) الكارت الصغير بيترسم مرة واحدة وبيتحفظ: أي رندر تاني للرئيسية/الهاب بيستخدم النسخة المحفوظة فوراً (الكارت كان بيفضل فاضي لحد ما الرسم التقيل يخلص، وعلى الموبايلات الضعيفة كان بيفضل فاضي خالص). بيترسم على 540x675 على طول بدل 1080x1350 وتصغير */
function hcSig(c){try{return[c.name,c.nat,c.pos,c.num,c.age,c.season,c.tierShort,ovr(c),c.club?c.club.name:'',c.faceMode||'',c.tot?c.tot.apps+'/'+c.tot.g+'/'+c.tot.a+'/'+c.tot.motm:'',(c.trophies||[]).length,c.won||0,marketValue(c),localStorage.getItem(CARD_PHOTO)?'ph':''].join('|');}catch(e){return'';}}
async function homeCardPaint(){const els=[...document.querySelectorAll('.hcImg')];if(!els.length||!App.c)return;const sig=hcSig(App.c);if(sig&&sig===_hcSig&&_hcUrl){els.forEach(e=>{e.src=_hcUrl;});return;}const t=++_hcTok;const cv=await cardFull(.5);if(t!==_hcTok)return;const u=cv.toDataURL('image/jpeg',.88);_hcSig=sig;_hcUrl=u;els.forEach(e=>{e.src=u;});}
function homeCardRefresh(){_hcSig=null;try{if(document.querySelector('.hcImg'))homeCardPaint().catch(()=>{});}catch(e){}}
$('cdSave').onclick=()=>cardSaveAny();
$('cdShare').onclick=()=>cardShareAny();
$('cdBack').onclick=()=>show(cardBack||'career');
$('cdPhoto').onclick=()=>{const f=$('cdFile');f.value='';f.click();};
$('cdFile').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>processPhoto(rd.result);rd.readAsDataURL(f);};
$('cdNoPh').onclick=()=>{try{localStorage.removeItem(CARD_PHOTO);localStorage.removeItem(FACE_KEY);}catch(e){}cardImg=false;if(App.c){App.c.faceP=null;App.c.faceMode=null;App.c.useFace=false;store();}loadFace();toast('الصورة اتشالت من جهازك');renderCard();homeCardRefresh();};
$('cdMode').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(!App.c)return;App.c.faceMode=b.dataset.m;store();renderCard();});

// ---- رفع الصورة → وش كرتوني أوتوماتيك (من غير قص ولا تظبيط) — كل المعالجة على الجهاز، الصورة مبتسيبش الموبايل ----
// نموذج face-landmark مضمّن محلياً (face-api.js — رخصة MIT — حجمه مع النماذج ~940KB في vendor/face-api) وبيتحمّل بس أول مرة تختار صورة
let FALIB=null;
function loadFaceLib(){if(FALIB)return FALIB;FALIB=(async()=>{
 if(!window.faceapi){await new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/face-api/face-api.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
 await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri('vendor/face-api/models'),faceapi.nets.faceLandmark68TinyNet.loadFromUri('vendor/face-api/models')]);
 return faceapi;})().catch(e=>{FALIB=null;console.warn('faceapi',e);return null;});return FALIB;}
function avgPx(g,pts,S,pick){let r=0,gg=0,b=0,n=0;for(const [x,y,rad] of pts){const d=g.getImageData(Math.max(0,Math.round(x-rad)),Math.max(0,Math.round(y-rad)),Math.min(S,Math.round(rad*2)),Math.min(S,Math.round(rad*2))).data;
 for(let i=0;i<d.length;i+=4){const R0=d[i],G0=d[i+1],B0=d[i+2];if(pick&&!pick(R0,G0,B0))continue;r+=R0;gg+=G0;b+=B0;n++;}}
 if(!n)return null;const hx=v=>Math.round(v/n).toString(16).padStart(2,'0');return'#'+hx(r)+hx(gg)+hx(b);}
const lum3=p=>p[0]*.3+p[1]*.59+p[2]*.11;
function dist3(a,b){return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);}
// استخراج الملامح من نقاط الوش الـ 68: بشرة من الخدود، شعر من فوق الحواجب، لحية من شريط الفك، حواجب، عرض وش
function paramsFromLandmarks(img,lm){const S=160,cv=document.createElement('canvas');cv.width=S;cv.height=S;const g=cv.getContext('2d');g.drawImage(img,0,0,S,S);
 const sx=S/img.width,sy=S/img.height;const pts=lm.positions.map(p=>({x:p.x*sx,y:p.y*sy}));
 const pt=i=>pts[i];
 const browL=pt(19),browR=pt(24),chin=pt(8),jawL=pt(0),jawR=pt(16),nose=pt(30);
 const faceH=Math.max(20,( (browL.y+browR.y)/2 - chin.y )*-1)||60;const browY=(browL.y+browR.y)/2;
 const jawW=Math.hypot(jawR.x-jawL.x,jawR.y-jawL.y);
 const px=(x,y)=>{x=Math.max(0,Math.min(S-1,Math.round(x)));y=Math.max(0,Math.min(S-1,Math.round(y)));const d=g.getImageData(x,y,1,1).data;return[d[0],d[1],d[2]];};
 const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 // بشرة: خدين (بين الفك والمناخير) + الجنبين
 const ch1=lerp(pt(4),nose,.45),ch2=lerp(pt(12),nose,.45),rad=Math.max(2,faceH*.05);
 const skin=avgPx(g,[[ch1.x,ch1.y,rad],[ch2.x,ch2.y,rad],[lerp(pt(1),nose,.5).x,lerp(pt(1),nose,.5).y,rad],[lerp(pt(15),nose,.5).x,lerp(pt(15),nose,.5).y,rad]],S,(r,gg,b)=>r>gg&&r>b&&r-b>8&&r>70)||'#C68E64';
 const sk=[parseInt(skin.slice(1,3),16),parseInt(skin.slice(3,5),16),parseInt(skin.slice(5,7),16)];
 const darkQ=(r,gg,b)=>dist3([r,gg,b],sk)>70&&lum3([r,gg,b])<lum3(sk)-15;
 // شعر: شريط فوق الحواجب بعرض الوش
 const hy=browY-faceH*.34,hx0=pt(17).x,hx1=pt(26).x;
 let hair=avgPx(g,[[ (hx0+hx1)/2,hy,Math.max(2,(hx1-hx0)/2)]],S,(r,gg,b)=>darkQ(r,gg,b));
 if(!hair)hair=avgPx(g,[[(hx0+hx1)/2,browY-faceH*.5,(hx1-hx0)/2]],S,(r,gg,b)=>r+gg+b<300)||'#1A1A1A';
 // خط الشعر: نطلع من فوق الحواجب لحد ما الغامق يقل
 let hairline=.5;for(let y=Math.round(browY-faceH*.06);y>Math.max(0,browY-faceH*.8);y--){let n=0,t=0;for(let x=hx0;x<hx1;x+=2){t++;if(darkQ(...px(x,y)))n++;}if(t&&n/t>.25){hairline=(browY-y)/faceH;break;}}
 hairline=Math.max(0,Math.min(.5,hairline));
 // طول الشعر: امتداد غامق تحت مستوى ودان الوش برّه عرض الفك
 // طول الشعر: بيكسلات بلون الشعر نفسه، متصلة من مستوى الودن لتحت، برّه عرض الفك — اللحية جوّه الفك والهدوم بتبدأ تحت عند الرقبة
 const hrgb=[parseInt(hair.slice(1,3),16),parseInt(hair.slice(3,5),16),parseInt(hair.slice(5,7),16)];
 const hairQ=(r,gg,b)=>dist3([r,gg,b],hrgb)<55;
 const earY2=(pt(1).y+pt(15).y)/2;
 const outRun=left=>{const xa=left?jawL.x-faceH*.38:jawR.x+faceH*.05,xb=left?jawL.x-faceH*.05:jawR.x+faceH*.38;let run=0,brk=0;
  for(let y=earY2;y<Math.min(S-2,chin.y+faceH*.9);y++){let n=0,t=0;
   for(let x=Math.max(0,xa);x<Math.min(S-1,xb);x++){t++;if(hairQ(...px(x,y)))n++;}
   if(t&&n/t>.3){run=(y-earY2)/faceH;brk=0;}else if(++brk>faceH*.1)break;}
  return run;};
 const orL=outRun(true),orR=outRun(false),or2=Math.max(orL,orR);
 const hairLen=or2<.7?'short':or2<1.1?'med':'long';
 // لحية: بيكسلات أغمق من البشرة في شريط الفك تحت البق
 const moBot=pt(57).y;let dn=0,dt=0;
 for(let y=moBot+faceH*.03;y<chin.y;y+=2)for(let x=pt(4).x+faceH*.04;x<pt(12).x-faceH*.04;x+=2){dt++;if(darkQ(...px(x,y)))dn++;}
 const beardFrac=dt?dn/dt:0,beard=beardFrac>.42?2:beardFrac>.16?1:0;
 // حواجب: كثافة الغامق في شريط الحواجب نفسه
 let bn=0,bt=0;for(let y=browY-faceH*.05;y<browY+faceH*.04;y++)for(let x=hx0;x<hx1;x++){bt++;if(darkQ(...px(x,y)))bn++;}
 const brow=bt&&bn/bt>.12?1:0;
 // عرض الوش من نسبة الفك للطول
 const faceW=Math.max(.88,Math.min(1.14,(jawW/faceH)/1.15));
 return{skin,hair,hairline:+hairline.toFixed(2),hairLen,beard,brow,faceW:+faceW.toFixed(2),_src:'landmarks',_dbg:{orL:+orL.toFixed(2),orR:+orR.toFixed(2),beardFrac:+beardFrac.toFixed(2),jawW:+ (jawW/faceH).toFixed(2)}};}
// صورة الوش الصغيرة للاعب جوه الماتش (3D): قص إليبس حوالين نقاط الوش لو موجودة
function faceClip(img,lm){const fc=document.createElement('canvas');fc.width=128;fc.height=160;const f=fc.getContext('2d');
 let x0,y0,w,h;
 if(lm){const b=lm.forRect?lm.forRect():lm.rect||null;const xs=lm.positions.map(p=>p.x),ys=lm.positions.map(p=>p.y);
  const mx=Math.min(...xs),Mx=Math.max(...xs),my=Math.min(...ys),My=Math.max(...ys),cw=Mx-mx,hh=My-my;
  x0=mx-cw*.22;y0=my-hh*.42;w=cw*1.44;h=hh*1.62;}
 else{const side=Math.min(img.width,img.height*.8);x0=(img.width-side)/2;y0=Math.max(0,img.height*.05);w=side;h=side;}
 f.save();f.beginPath();f.ellipse(64,80,60,78,0,0,Math.PI*2);f.clip();f.drawImage(img,x0,y0,w,h,0,0,128,160);f.restore();
 return fc.toDataURL('image/png');}
async function processPhoto(src){const c=App.c;if(!c)return;toast('ثانية… بنعمل وشك الكرتوني');
 const im=await new Promise(r=>{const i2=new Image();i2.onload=()=>r(i2);i2.onerror=()=>r(null);i2.src=src;});
 if(!im){toast('الصورة دي مش مدعومة، جرّب صورة تانية');return;}
 // صغّرها للمعالجة + نسخة 384px للتخزين المحلي
 const M=512,sc=Math.min(1,M/Math.max(im.width,im.height));const pc=document.createElement('canvas');pc.width=Math.round(im.width*sc);pc.height=Math.round(im.height*sc);pc.getContext('2d').drawImage(im,0,0,pc.width,pc.height);
 const s2=Math.min(1,384/Math.max(im.width,im.height));const st=document.createElement('canvas');st.width=Math.round(im.width*s2);st.height=Math.round(im.height*s2);st.getContext('2d').drawImage(im,0,0,st.width,st.height);
 let params=null,lm=null;
 const lib=await loadFaceLib();
 if(lib){try{const det=await lib.detectSingleFace(pc,new lib.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.3})).withFaceLandmarks(true);
   if(det&&det.landmarks){lm=det.landmarks;params=paramsFromLandmarks(pc,lm);}}catch(e){console.warn('landmarks',e);}}
 if(!params){try{params=faceParams(pc);params._src='heuristic';}catch(e){}}
 if(!params){toast('مش قادر ألاقي وش في الصورة — جرّب صورة أوضح وقدّامية');return;}
 try{localStorage.setItem(CARD_PHOTO,st.toDataURL('image/jpeg',.82));}catch(e){toast('مساحة التخزين على جهازك مليانة');return;}
 try{localStorage.setItem(FACE_KEY,faceClip(im,lm));}catch(e){}
 cardImg=null;c.faceP=params;c.faceMode='real';c.useFace=true;store();loadFace();
 toast(params._src==='landmarks'?'اتعمل وشك الكرتوني شبهك':'اتعمل وشك الكرتوني (تقدير — جرب صورة أوضح لو مش مظبوط)');renderCard();homeCardRefresh();}
$('reCard').onclick=()=>openCard('retire');

// ---- وش اللاعب من صورتك جوه الماتش (زي ما هو): صورة الوش على راس النجم في الملعب
const FACE_KEY='masiret-nagm-face';window.FACE_IMG=null;
// (v206) صورة وش غامقة جداً كانت بتظهر على راس اللاعب كبقعة سودا: لو متوسط السطوع واطي جداً نرجع للراس العادي، ولو غامقة شوية نفتّحها
function loadFace(){try{const u=App.c&&App.c.useFace?localStorage.getItem(FACE_KEY):null;if(!u){window.FACE_IMG=null;return;}
 window.FACE_IMG=null;const im=new Image();
 im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;const g=cv.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,cv.width,cv.height),px=d.data;let sum=0,n=0;
   for(let i=0;i<px.length;i+=4){if(px[i+3]<128)continue;sum+=.299*px[i]+.587*px[i+1]+.114*px[i+2];n++;}
   const mean=n?sum/n:0;
   if(n<400||mean<28){window.FACE_IMG=null;return;} // مفيش وش واضح: الراس العادي
   if(mean<90){const k=Math.min(3,100/mean);for(let i=0;i<px.length;i+=4){px[i]=Math.min(255,px[i]*k);px[i+1]=Math.min(255,px[i+1]*k);px[i+2]=Math.min(255,px[i+2]*k);}g.putImageData(d,0,0);
    const im2=new Image();im2.onload=()=>{window.FACE_IMG=im2;};im2.src=cv.toDataURL('image/png');return;}
   window.FACE_IMG=im;}catch(e){window.FACE_IMG=im;}};
 im.src=u;}catch(e){window.FACE_IMG=null;}}
function avgCol(g,x,y,w,h,pick){const d=g.getImageData(x,y,w,h).data;let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=4){const R0=d[i],G0=d[i+1],B0=d[i+2];if(pick&&!pick(R0,G0,B0))continue;r+=R0;gg+=G0;b+=B0;n++;}if(!n)return null;const hx=v=>Math.round(v/n).toString(16).padStart(2,'0');return'#'+hx(r)+hx(gg)+hx(b);}
setTimeout(loadFace,300);
