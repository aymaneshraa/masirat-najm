// كن أسطورة — أعلام كل الدول: رسم SVG حقيقي لكل علم (الألوان والاتجاه والشعارات المميزة)
// v292: كان العلم تلات خطوط بس، ودول كتير كانت باينة غلط (العراق زي مصر، إيطاليا مقلوبة في الواجهة،
// المغرب من غير نجمة، إنجلترا من غير صليب...). دلوقتي كل علم بيترسم زي الحقيقي.
'use strict';
const FLAGS=(()=>{
 const W=30,H=20;
 const P=(pts)=>pts.map(p=>p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ');
 // نجمة (5 أو 7 رؤوس) كبوليجون
 function star(cx,cy,r,color,n=5,rot=-90){const pts=[];for(let k=0;k<n*2;k++){const rr=k%2?r*.42:r,t=(rot+k*180/n)*Math.PI/180;pts.push([cx+Math.cos(t)*rr,cy+Math.sin(t)*rr]);}return `<polygon fill="${color}" points="${P(pts)}"/>`;}
 // هلال: دايرة ملونة متقاطعة مع دايرة بلون الخلفية (أو ماسك لو الخلفية مش لون واحد)
 function crescent(cx,cy,r,color,under,rot=0){const dx=r*.42;return `<g transform="rotate(${rot} ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/><circle cx="${cx+dx}" cy="${cy}" r="${r*.82}" fill="${under}"/></g>`;}
 const R3h=(cols,ratios=[1,1,1],x=0,w=W)=>{const t=ratios.reduce((a,b)=>a+b,0);let y=0,s='';cols.forEach((c,i)=>{const h=H*ratios[i]/t;s+=`<rect x="${x}" y="${y.toFixed(2)}" width="${w}" height="${(h+.05).toFixed(2)}" fill="${c}"/>`;y+=h;});return s;};
 const R3v=(cols,ratios=[1,1,1])=>{const t=ratios.reduce((a,b)=>a+b,0);let x=0,s='';cols.forEach((c,i)=>{const w=W*ratios[i]/t;s+=`<rect x="${x.toFixed(2)}" width="${(w+.05).toFixed(2)}" height="${H}" fill="${c}"/>`;x+=w;});return s;};
 const bg=c=>`<rect width="${W}" height="${H}" fill="${c}"/>`;
 const triH=(c,w=12)=>`<polygon fill="${c}" points="0,0 ${w},10 0,20"/>`;
 // شريط مسنن (قطر/البحرين): عدد الأسنان n، العرض w
 const serrated=(c,n,w)=>{let pts=[[0,0],[w,0]];for(let k=0;k<n;k++){const y0=H*k/n,y1=H*(k+1)/n;pts.push([w*.55,(y0+y1)/2],[w,y1]);}pts.push([0,H]);return `<polygon fill="${c}" points="${P(pts)}"/>`;};
 const DEF={
  EG:()=>R3h(['#CE1126','#FFFFFF','#111111'])+`<path fill="#C09300" d="M13.3 8.5h3.4v3.4q0 1.6-1.7 2.3-1.7-.7-1.7-2.3zM13.3 8.7q-2-1.6-3.7.2 1.2-.2 1.8.5-1.2 0-1.6 1 1.2-.5 1.9.1-.9.4-1 1.3 1.3-.9 3.2-.6zM16.7 8.7q2-1.6 3.7.2-1.2-.2-1.8.5 1.2 0 1.6 1-1.2-.5-1.9.1.9.4 1 1.3-1.3-.9-3.2-.6zM15 6.7a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>`,
  SA:()=>bg('#006C35')+`<g stroke="#fff" stroke-width=".55">${[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>`<line x1="${4.4+i*1.85}" y1="6.6" x2="${4.9+i*1.85}" y2="${6.1+(i%3)*.5}"/>`).join('')}</g><rect x="6" y="13.1" width="18" height=".8" fill="#fff"/><polygon fill="#fff" points="24,12.7 26.4,13.1 24,13.9 24.6,13.3z"/>`,
  MA:()=>bg('#C1272D')+`<polygon fill="none" stroke="#006233" stroke-width=".9" points="${P((()=>{const p=[];for(let k=0;k<10;k++){const r=k%2?2.1:5.2,t=(-90+k*36)*Math.PI/180;p.push([15+Math.cos(t)*r,10+Math.sin(t)*r]);}return p;})())}"/>`,
  DZ:()=>`<rect width="15" height="20" fill="#006633"/><rect x="15" width="15" height="20" fill="#FFFFFF"/><mask id="dzm"><rect width="30" height="20" fill="#fff"/><circle cx="16.6" cy="10" r="4.3" fill="#000"/></mask><circle cx="15" cy="10" r="5.4" fill="#D21034" mask="url(#dzm)"/>`+star(18.3,10,2.1,'#D21034',5,-90),
  TN:()=>bg('#E70013')+`<circle cx="15" cy="10" r="5.2" fill="#fff"/>`+crescent(15,10,3.5,'#E70013','#fff')+star(16.1,10,1.5,'#E70013'),
  AE:()=>R3h(['#00732F','#FFFFFF','#000000'],[1,1,1],7.5,W-7.5)+`<rect width="7.5" height="${H}" fill="#FF0000"/>`,
  QA:()=>bg('#8A1538')+serrated('#FFFFFF',9,8.5),
  JO:()=>R3h(['#000000','#FFFFFF','#007A3D'])+triH('#CE1126',11)+star(3.9,10,1.8,'#FFFFFF',7),
  IQ:()=>R3h(['#CE1126','#FFFFFF','#000000'])+`<text x="15" y="11.6" font-family="sans-serif" font-size="4.2" font-weight="bold" fill="#007A3D" text-anchor="middle">الله أكبر</text>`,
  SD:()=>R3h(['#D21034','#FFFFFF','#000000'])+triH('#007229',12),
  SY:()=>R3h(['#007A3D','#FFFFFF','#000000'])+star(9.4,10,1.7,'#CE1126')+star(15,10,1.7,'#CE1126')+star(20.6,10,1.7,'#CE1126'),
  LB:()=>R3h(['#ED1C24','#FFFFFF','#ED1C24'],[1,2,1])+`<polygon fill="#00A651" points="15,5.4 10.6,10.4 13.2,10.4 9.8,13.8 20.2,13.8 16.8,10.4 19.4,10.4"/><rect x="14.5" y="13.4" width="1" height="1.4" fill="#7A5230"/>`,
  KW:()=>R3h(['#007A3D','#FFFFFF','#CE1126'])+`<polygon fill="#000000" points="0,0 8.5,6.4 8.5,13.6 0,20"/>`,
  BH:()=>bg('#CE1126')+serrated('#FFFFFF',5,8),
  OM:()=>R3h(['#FFFFFF','#DB161B','#008000'])+`<rect width="7" height="${H}" fill="#DB161B"/>`,
  PS:()=>R3h(['#000000','#FFFFFF','#007A3D'])+triH('#CE1126',11),
  YE:()=>R3h(['#CE1126','#FFFFFF','#000000']),
  LY:()=>R3h(['#E70013','#000000','#239E46'],[1,2,1])+crescent(14.2,10,3.1,'#FFFFFF','#000000')+star(16.6,10,1.4,'#FFFFFF'),
  MR:()=>bg('#00A95C')+`<rect width="30" height="2.6" fill="#CE1126"/><rect y="17.4" width="30" height="2.6" fill="#CE1126"/>`+crescent(15,11.2,4.4,'#FFD700','#00A95C',-90)+star(15,8.4,1.9,'#FFD700'),
  EN:()=>bg('#FFFFFF')+`<rect x="12.9" width="4.2" height="20" fill="#CF142B"/><rect y="8.2" width="30" height="3.6" fill="#CF142B"/>`,
  ES:()=>R3h(['#AA151B','#F1BF00','#AA151B'],[1,2,1]),
  IT:()=>R3v(['#009246','#FFFFFF','#CE2B37']),
  DE:()=>R3h(['#000000','#DD0000','#FFCE00']),
  FR:()=>R3v(['#0055A4','#FFFFFF','#EF4135']),
  PT:()=>R3v(['#046A38','#DA291C'],[2,3]),
  NL:()=>R3h(['#AE1C28','#FFFFFF','#21468B']),
  TR:()=>bg('#E30A17')+crescent(13.4,10,5,'#FFFFFF','#E30A17')+star(17.8,10,2,'#FFFFFF',5,-72),
  BR:()=>bg('#009C3B')+`<polygon fill="#FFDF00" points="15,2.6 26.4,10 15,17.4 3.6,10"/><circle cx="15" cy="10" r="3.4" fill="#002776"/>`,
  AR:()=>R3h(['#74ACDF','#FFFFFF','#74ACDF'])+`<circle cx="15" cy="10" r="1.8" fill="#F6B40E"/>`,
  US:()=>{let s=bg('#FFFFFF');for(let i=0;i<7;i++)s+=`<rect x="0" y="${(i*2*20/13).toFixed(2)}" width="30" height="${(20/13).toFixed(2)}" fill="#B22234"/>`;s+=`<rect width="12.5" height="${(20*7/13).toFixed(2)}" fill="#3C3B6E"/>`;for(let r=0;r<5;r++)for(let c=0;c<5;c++)s+=`<circle cx="${1.5+c*2.4}" cy="${1.3+r*1.75}" r=".42" fill="#fff"/>`;return s;},
 };
 const cache={};
 function has(cc){return !!DEF[cc];}
 const uc={};function uri(cc){if(uc[cc])return uc[cc];return uc[cc]=uri0(cc);}
 function uri0(cc){const inner=DEF[cc]?DEF[cc]():'';return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="30" height="20" viewBox="0 0 30 20">${inner}</svg>`);}
 function css(cc){return `url("${uri(cc)}") center/100% 100% no-repeat`;}
 function img(cc){let im=cache[cc];if(!im){im=new Image();im.onload=()=>{im._ok=1;};im.onerror=()=>{im._ok=0;};im.src=uri(cc);cache[cc]=im;}return im;}
 // رسم على كانفس: بيرجع true لو اترسم، false = المنادي يكمل بالخطوط القديمة
 function draw(g,cc,x,y,w,h){if(!has(cc))return false;const im=img(cc);if(im._ok!==1)return false;try{g.drawImage(im,x,y,w,h);return true;}catch(e){return false;}}
 function warm(){for(const k in DEF)try{img(k);}catch(e){}}
 return{has,css,draw,uri,warm};
})();
// تسخين الكاش: كل الأعلام بتتفك مرة بعد التحميل عشان أول كارت يظهر بالعلم الصح
if(typeof window!=='undefined')setTimeout(()=>{try{FLAGS.warm();}catch(e){}},3000);
