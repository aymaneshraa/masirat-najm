/* كن أسطورة — بطاقة الجوائز v2: تصميم جديد (الأرقام حوالين صورة اللاعب) — رسم مباشر على canvas */
(function(){
'use strict';
const W=1080,H=1350;
/* باكدج اللعبة على Google Play — published=false يرجّع نص "قريباً" لو احتجناه قبل النشر */
const STORE={id:'com.zgames.vision',published:false};
STORE.url='https://play.google.com/store/apps/details?id='+STORE.id;
STORE.line=STORE.published?['احصل عليها على','Google Play']:['قريباً على','Google Play'];
const TIERS={
 motm:{bg:['#101a2e','#1b3a2a','#0c2417'],acc:'#F4BD32',acc2:'#7de3a0',conf:['#F4BD32','#7de3a0','#ffffff']},
 league:{bg:['#0a2f18','#0E7A3D','#06230f'],acc:'#F4BD32',acc2:'#7de3a0',conf:['#7de3a0','#F4BD32','#e8fff0']},
 cont:{bg:['#0d1c4d','#1E3FA0','#081233'],acc:'#F4BD32',acc2:'#9db8ff',conf:['#9db8ff','#e8efff','#F4BD32']},
 world:{bg:['#4d3a08','#C9A227','#332705'],acc:'#fff3c4',acc2:'#ffe9a3',conf:['#ffe9a3','#fff8e0','#C9A227']}};
function rr(x,y,w,h,r){const c=this;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function drawLeaf(x,px,py,rot,col){x.save();x.translate(px,py);x.rotate(rot);x.fillStyle=col;x.globalAlpha=.92;x.beginPath();x.ellipse(0,0,10,22,0,0,7);x.fill();x.restore();x.globalAlpha=1;}
/* o: {tier, tierLabel, title, comp, name, club, stats:[[v,l]x4], photo|null} → canvas */
function drawPoster(o){
 const T=TIERS[o.tier]||TIERS.league;
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 // الخلفية
 const g=x.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,T.bg[0]);g.addColorStop(.58,T.bg[1]);g.addColorStop(1,T.bg[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
 let rg=x.createRadialGradient(W*.15,0,0,W*.15,0,W*.4);rg.addColorStop(0,'rgba(255,255,255,.16)');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.fillRect(0,0,W,H);
 rg=x.createRadialGradient(W*.85,0,0,W*.85,0,W*.4);rg.addColorStop(0,'rgba(255,255,255,.16)');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.fillRect(0,0,W,H);
 // توهج خلف صورة اللاعب
 rg=x.createRadialGradient(W/2,700,80,W/2,700,420);rg.addColorStop(0,'rgba(255,255,255,.14)');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.fillRect(0,0,W,H);
 // كونفيتي بذرة ثابتة
 let seed=o.name.length*7+o.tier.length*13;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
 for(let i=0;i<24;i++){x.save();x.translate(rnd()*W,rnd()*H*.94);x.rotate(rnd()*6.28);x.fillStyle=T.conf[i%3];x.globalAlpha=.8;x.fillRect(-7,-11,14,22);x.restore();}
 x.globalAlpha=1;
 x.textAlign='center';x.direction='rtl';
 // اسم اللعبة — بارز فوق
 x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=14;
 x.fillStyle=T.acc;x.font='800 54px Changa';x.fillText('★',W/2+168,92);
 x.fillStyle='#fff';x.fillText('كن أسطورة',W/2,92);
 x.shadowBlur=0;x.font='500 19px Changa';x.fillStyle='rgba(255,255,255,.72)';x.save();x.direction='ltr';x.fillText('M A S I R E T  N A G M',W/2,124);x.restore();
 // شريط نوع الجائزة
 x.font='600 24px Changa';const tlw=x.measureText(o.tierLabel).width;
 rr.call(x,W/2-tlw/2-30,150,tlw+60,48,24);x.fillStyle='rgba(0,0,0,.35)';x.fill();x.strokeStyle=T.acc;x.lineWidth=2.5;x.stroke();
 x.fillStyle=T.acc;x.fillText(o.tierLabel,W/2,183);
 // العنوان الكبير
 x.font='800 86px Changa';x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=16;x.fillText(o.title,W/2,286);x.shadowBlur=0;
 x.fillStyle=T.acc;x.fillRect(W/2-90,326,180,7);
 x.font='600 26px Changa';x.fillStyle='rgba(255,255,255,.92)';x.fillText(o.comp,W/2,368);
 // إكليل الغار + الصورة (المركز)
 const cx=W/2,cy=712,R=196;
 for(let i=0;i<15;i++){const a=(200+i*10)*Math.PI/180;drawLeaf(x,cx+R*Math.cos(a),cy+R*Math.sin(a),a+Math.PI/2,T.acc2);const a2=(340-i*10)*Math.PI/180;drawLeaf(x,cx+R*Math.cos(a2),cy+R*Math.sin(a2),a2+Math.PI/2,T.acc2);}
 // فريم الصورة: مربّع بحواف مدوّرة زي كارت أنت المدرب — الصورة زي ما اترفعت (cover)
 x.save();rr.call(x,cx-150,cy-150,300,300,48);
 const pg=x.createRadialGradient(cx-44,cy-52,10,cx,cy,210);pg.addColorStop(0,'#3b4a63');pg.addColorStop(1,'#141b29');x.fillStyle=pg;x.fill();
 x.clip();
 if(o.photo){const iw=o.photo.width||o.photo.videoWidth||300,ih=o.photo.height||300,s=Math.max(300/iw,300/ih);x.drawImage(o.photo,cx-iw*s/2,cy-ih*s/2,iw*s,ih*s);}
 else{x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.arc(cx,cy-36,40,0,7);x.fill();x.beginPath();x.arc(cx,cy+96,80,Math.PI,0);x.fill();}
 x.restore();
 x.strokeStyle='rgba(255,255,255,.45)';x.lineWidth=9;rr.call(x,cx-150,cy-150,300,300,48);x.stroke();
 x.strokeStyle=T.acc;x.lineWidth=3;rr.call(x,cx-158,cy-158,316,316,54);x.stroke();
 // الأرقام حوالين الصورة (مدار)
 const stats=o.stats.slice(0,4),bw=184,bh=106,orb=308;
 stats.forEach((s,i)=>{
  const a=(45+i*90)*Math.PI/180;
  const ox=cx+orb*Math.cos(a),oy=cy+orb*Math.sin(a);
  // وصلة من الدائرة للرقم
  x.strokeStyle='rgba(255,255,255,.2)';x.lineWidth=3;
  x.beginPath();x.moveTo(cx+166*Math.cos(a),cy+166*Math.sin(a));x.lineTo(ox-(bw/2+6)*Math.cos(a)*0.8,oy-(bh/2+6)*Math.sin(a)*0.8);x.stroke();
  x.fillStyle=T.acc;x.beginPath();x.arc(cx+166*Math.cos(a),cy+166*Math.sin(a),6,0,7);x.fill();
  rr.call(x,ox-bw/2,oy-bh/2,bw,bh,26);x.fillStyle='rgba(4,7,12,.55)';x.fill();x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=2.5;x.stroke();
  x.font='800 50px Changa';x.fillStyle=T.acc;x.fillText(String(s[0]),ox,oy+12);
  x.font='500 23px Changa';x.fillStyle='rgba(255,255,255,.88)';x.fillText(s[1],ox,oy+40);
 });
 // الاسم والنادي
 x.font='800 58px Changa';x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=12;x.fillText(o.name,cx,1044);x.shadowBlur=0;
 x.font='600 26px Changa';x.fillStyle='rgba(255,255,255,.9)';x.fillText(o.club,cx,1086);
 // الفوتر
 x.font='500 22px Changa';x.fillStyle='rgba(255,255,255,.72)';x.fillText('من الدرجة الرابعة للكرة الذهبية',W/2,H-64);
 return cv;
}
async function _pngFile(cv,name){const P=window.Capacitor&&window.Capacitor.Plugins;if(!P||!P.Filesystem)return null;
 const b64=cv.toDataURL('image/png').split(',')[1];
 return P.Filesystem.writeFile({path:name,data:b64,directory:'CACHE',recursive:true});}
async function sharePoster(cv,title){const P=window.Capacitor&&window.Capacitor.Plugins;
 if(!P||!P.Share||!P.Filesystem)return{ok:false,why:'plugin'};
 const f=await _pngFile(cv,'masiret-card.png');if(!f)return{ok:false,why:'plugin'};
 await P.Share.share({title:title,text:title+' — كن أسطورة',url:f.uri,dialogTitle:'شارك البطاقة'});return{ok:true};}
async function savePoster(cv){const P=window.Capacitor&&window.Capacitor.Plugins;
 if(!P||!P.Filesystem)return{ok:false,why:'plugin'};
 const b64=cv.toDataURL('image/png').split(',')[1];
 await P.Filesystem.writeFile({path:'masiret-nagm/card-'+Date.now()+'.png',data:b64,directory:'DOCUMENTS',recursive:true});return{ok:true};}
window.Poster={draw:drawPoster,share:sharePoster,save:savePoster,W,H};
})();
