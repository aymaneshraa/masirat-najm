/* مسيرة نجم V35 — طبقة تحسينات إضافية متوافقة مع أنظمة V34 */
(function(){
 'use strict';
 const BOOTS=['#111318','#F4F5F2','#F05A35','#2D7BFF','#D8FF36','#FFC83D','#8D63E8'];
 function playerBody(p){
  if(!p)return{height:1,width:1,depth:1,boot:BOOTS[0]};
  if(p._v35Body)return p._v35Body;
  const src=String(p.name||'')+':'+String(p.num==null?(p.i||0):p.num)+':'+String(p.team&&p.team.idx||0);
  let h=2166136261;
  for(let i=0;i<src.length;i++)h=Math.imul(h^src.charCodeAt(i),16777619)>>>0;
  const a=(h&65535)/65535,b=((h>>>8)&65535)/65535,c=((h>>>16)&65535)/65535;
  const phys=Math.max(.4,Math.min(.95,((p.st&&p.st.phys)||65)/100));
  p._v35Body={
   height:.986+a*.028+(phys-.65)*.012,
   width:.965+b*.05+(phys-.65)*.075,
   depth:.977+c*.04+(phys-.65)*.035,
   boot:BOOTS[h%BOOTS.length]
  };
  return p._v35Body;
 }
 window.V35PlayerBody=playerBody;
 window.V35_BUILD='V35';

 // تنعيم بسيط لتغيّر نقاط تحرك لاعبي AI؛ يُترك تحكم الإنسان والحارس والكرات القريبة وgoS كما هي.
 try{
  if(typeof Match!=='undefined'&&Match.prototype&&typeof Match.prototype.go==='function'&&!Match.prototype._v35GoPatch){
   const originalGo=Match.prototype.go;
   Match.prototype.go=function(p,tg,f){
    if(!p||!tg||this.phase!=='play'||this.restartKind||p.role==='GK'||p.off||p===this.ball.owner||p.sT||
       (this.human&&(p===this.human.ctrl||p===this.human.p2))){
     if(p)p._v35Path=null;
     return originalGo.call(this,p,tg,f);
    }
    let tx=+tg[0],ty=+tg[1];
    if(!Number.isFinite(tx)||!Number.isFinite(ty)){p._v35Path=null;return originalGo.call(this,p,tg,f);}
    const prev=p._v35Path,db=Math.hypot(this.ball.x-p.x,this.ball.y-p.y);
    if(prev&&db>3.8){
     const dx=tx-prev[0],dy=ty-prev[1],d=Math.hypot(dx,dy);
     // تغيّر صغير = تنعيم؛ تغيير تكتيكي كبير يظل فوريًا.
     if(d>.18&&d<7.5){
      const step=Math.max(.008,Math.min(.05,this._dt||.016));
      const a=1-Math.exp(-step*9);
      tx=prev[0]+dx*a;ty=prev[1]+dy*a;
     }
    }
    const result=originalGo.call(this,p,[tx,ty],f);
    p._v35Path=p.tgt&&Number.isFinite(p.tgt[0])&&Number.isFinite(p.tgt[1])?[p.tgt[0],p.tgt[1]]:[tx,ty];
    return result;
   };
   Match.prototype._v35GoPatch=true;
  }
 }catch(e){console.warn('V35 AI polish skipped',e);}
})();
