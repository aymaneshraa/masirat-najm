/* (v356) الموبايل بملء الشاشة + استثمار تفاعلي (ذهب وأسهم ومشاريع).
   الواجهة بس اللي اتغيرت: قواعد الفلوس (السقف = مرتب سنة، كل أصل لحد 50%، العمولة، الأسعار كل ساعة حقيقية) من phone.js زي ما هي (window.PHX).
   الشريط العلوي وزرار «كمّل» بيختفوا جوه تطبيقات الموبايل، وكل تطبيق ليه شريط عنوان بزرار رجوع. */
(function(){'use strict';
if(!window.PHX)return;
const P=window.PHX,{MK,MK_FEE,ASSETS,CHUNK,invCap,invTotal,mkVal,mkInit,hesc}=P;
const PH_IDS=['phone','chat','invest','agent','coach','fifa','inbox','news','social'];
const CSS=`
body.phx #cm{display:none!important}
body.phx .screen.tab{padding:max(6px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))!important;background:radial-gradient(120% 140% at 85% 0%,#302B20 0%,#16130E 55%,#0D0B08 100%)}
body.phx .screen.tab>.topbar{margin:0 0 6px;padding:2px 2px 6px;border-bottom:1px solid rgba(255,255,255,.08);min-height:40px;align-items:center}
body.phx .screen.tab>.topbar .ttl{font-size:19px;margin:0;line-height:1.2}
body.phx .screen.tab>.topbar .sub{font-size:11px;opacity:.75}
body.phx .screen.tab>.topbar [data-go="phone"]{order:-1;border-radius:999px;padding:0 14px;min-height:34px;background:rgba(255,255,255,.08);box-shadow:none}
body.phx .screen.tab>.topbar [data-go="phone"]::before{content:'›';font-size:20px;margin-inline-end:6px;line-height:1}
body.phx #scr-phone>.topbar{display:none}
body.phx .screen.tab>.split,body.phx .screen.tab>.panel,body.phx #phBody,body.phx #ivBody,body.phx #agBody{flex:1 1 auto;min-height:0}
body.phx .screen.tab .split{min-height:0!important;max-height:none!important}
body.phx .screen.tab .panel.scroll{overflow:auto;-webkit-overflow-scrolling:touch}
/* الصفحة الرئيسية */
.pxh{display:flex;flex-direction:column;height:100%;gap:8px}
.pxst{display:flex;align-items:center;gap:10px;font-size:12px;color:#c9d4ff;padding:0 2px}
.pxst .tm{font-weight:800;font-size:15px;color:#fff;font-variant-numeric:tabular-nums}.pxst .br{flex:1;text-align:center;opacity:.8}
.pxst .ex{background:rgba(255,255,255,.1);border:none;color:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-weight:700;cursor:pointer}
.pxm{flex:1;min-height:0;display:grid;grid-template-columns:minmax(230px,32%) 1fr;gap:10px}
.pxl{display:flex;flex-direction:column;gap:8px;min-height:0}
.pxw{border-radius:18px;padding:12px 14px;background:linear-gradient(135deg,#1e3a8a,#312e81 60%,#4c1d95);box-shadow:0 6px 20px rgba(0,0,0,.35);color:#fff}
.pxw .l{font-size:11px;opacity:.8}.pxw .v{font-size:28px;font-weight:900;letter-spacing:.5px;color:#ffe08a;line-height:1.15}
.pxw .chips{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.pxw .chips span{background:rgba(255,255,255,.12);border-radius:10px;padding:4px 8px;font-size:11px}
.pxk{flex:1;min-height:0;border-radius:18px;padding:10px 12px;background:#201C14;box-shadow:inset 0 0 0 1px rgba(94,234,212,.18);cursor:pointer;display:flex;flex-direction:column;gap:4px;border:none;color:inherit;font:inherit;text-align:start}
.pxk .h{display:flex;justify-content:space-between;font-size:12px;color:#9fb3d9}.pxk .p{font-size:20px;font-weight:900}.pxk svg{flex:1;width:100%;min-height:30px}
.pxg{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(2,1fr);gap:10px;min-height:0}
.pxa{border:none;border-radius:20px;background:rgba(255,255,255,.05);color:#eef2ff;font:inherit;font-weight:700;font-size:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;cursor:pointer;position:relative;transition:transform .12s,background .12s;min-height:0}
.pxa:active{transform:scale(.95)}.pxa:hover{background:rgba(255,255,255,.09)}
.pxa .i{width:clamp(46px,12vh,74px);height:clamp(46px,12vh,74px);border-radius:28%;display:flex;align-items:center;justify-content:center;font-size:clamp(22px,6vh,34px);color:#fff;box-shadow:0 6px 16px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.25)}
.pxa .b{position:absolute;top:8px;inset-inline-end:calc(50% - clamp(30px,7vh,44px));background:#ff3b5c;color:#fff;border-radius:11px;min-width:22px;height:22px;font-size:12px;display:flex;align-items:center;justify-content:center;padding:0 5px;box-shadow:0 0 0 2px #16130E}
.pxr{font-size:11px;color:#ffd27a;background:rgba(245,197,66,.08);border-radius:12px;padding:6px 10px}
/* الاستثمار */
.ivx{display:flex;flex-direction:column;height:100%;gap:8px;min-height:0}
.ivx .seg{display:flex;gap:6px;flex-wrap:wrap}.ivx .seg button{border:none;border-radius:999px;padding:7px 14px;font:inherit;font-weight:800;font-size:13px;background:rgba(255,255,255,.07);color:#cfd8f5;cursor:pointer}.ivx .seg button.on{background:#5eead4;color:#062420}
.ivm{flex:1;min-height:0;display:grid;grid-template-columns:1fr minmax(250px,34%);gap:10px}
.ivcard{background:#1E1A13;border-radius:18px;padding:10px 12px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);min-height:0;display:flex;flex-direction:column}
.ivch2{display:flex;flex-direction:column;min-height:0;flex:1}
.ivhd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.ivhd .n{font-weight:900;font-size:16px}.ivhd .p{font-weight:900;font-size:24px;font-variant-numeric:tabular-nums}
.chg{font-weight:800;font-size:12px;border-radius:8px;padding:2px 7px}.chg.up{color:#5eead4;background:rgba(94,234,212,.12)}.chg.dn{color:#ff6b7a;background:rgba(255,107,122,.12)}
.ivsv{position:relative;flex:1;min-height:90px;margin-top:6px;touch-action:none}.ivsv svg{position:absolute;inset:0;width:100%;height:100%}
.ivtip{position:absolute;top:2px;transform:translateX(-50%);background:#17150F;border:1px solid rgba(255,255,255,.18);border-radius:8px;padding:3px 8px;font-size:11px;white-space:nowrap;pointer-events:none;display:none}
.ivas{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}
.ivas button{border:none;border-radius:12px;padding:6px 6px;background:rgba(255,255,255,.05);color:#e8eeff;font:inherit;cursor:pointer;text-align:start;display:flex;gap:6px;align-items:center;box-shadow:inset 0 0 0 1px transparent}
.ivas button.on{box-shadow:inset 0 0 0 2px #5eead4;background:rgba(94,234,212,.08)}
.ivas .ic{width:28px;height:28px;border-radius:9px;display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0}.ivas .t{font-size:11px;line-height:1.25;min-width:0}.ivas .t b{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ivside{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:auto}
.ivrow{display:flex;justify-content:space-between;font-size:12px;padding:2px 0;color:#b9c6e8}.ivrow b{color:#fff;font-variant-numeric:tabular-nums}
.ivamt{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:6px 0}.ivamt button{border:none;border-radius:10px;padding:6px 0;font:inherit;font-weight:800;font-size:12px;background:rgba(255,255,255,.07);color:#dfe6ff;cursor:pointer}.ivamt button.on{background:#ffe08a;color:#2a1d00}
.ivbuy{display:grid;grid-template-columns:1fr;gap:6px}.ivbuy .bb{border:none;border-radius:12px;min-height:40px;font:inherit;font-weight:900;font-size:14px;cursor:pointer;background:linear-gradient(90deg,#10b981,#5eead4);color:#03201a}.ivbuy .bb:disabled{opacity:.35;cursor:default}
.ivsell{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.ivsell button{border:none;border-radius:10px;min-height:34px;font:inherit;font-weight:800;font-size:12px;background:rgba(255,107,122,.14);color:#ff9aa5;cursor:pointer}.ivsell button:disabled{opacity:.35;cursor:default}
.ivdon{display:flex;align-items:center;gap:10px}.ivdon svg{width:74px;height:74px;flex-shrink:0}.ivleg{font-size:11px;line-height:1.6}.ivleg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-inline-end:5px}
.ivnote{font-size:10px;color:#7f8db3;line-height:1.5}
.ivpj{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;overflow:auto;min-height:0;align-content:start}
.ivpj .pc{background:#1E1A13;border-radius:16px;padding:10px 12px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);display:flex;flex-direction:column;gap:6px}
.ivpj .pc .hd{display:flex;gap:8px;align-items:center}.ivpj .pc .hd .ic{width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:18px}
.ivpj .rk{font-size:10px;border-radius:6px;padding:1px 6px;background:rgba(255,255,255,.08)}
.ivpj .acts{display:flex;gap:6px}.ivpj .acts button{flex:1;border:none;border-radius:10px;min-height:34px;font:inherit;font-weight:800;font-size:12px;cursor:pointer}
.ivpj .acts .in{background:#5eead4;color:#062420}.ivpj .acts .out{background:rgba(255,255,255,.08);color:#dfe6ff}.ivpj .acts button:disabled{opacity:.35;cursor:default}
.ivbar{height:8px;background:#322D23;border-radius:4px;overflow:hidden}.ivbar i{display:block;height:100%;background:linear-gradient(90deg,#5eead4,#ffe08a)}
.ivwk{display:flex;align-items:flex-end;gap:4px;height:46px}.ivwk i{flex:1;background:#5eead4;border-radius:3px 3px 0 0;min-height:3px}.ivwk i.n{background:#ff6b7a}

.ivhd{flex-wrap:nowrap}.ivhd .n{white-space:nowrap}.seg.rng button{padding:4px 9px;font-size:11px}
.ivcard{padding:8px 10px}
.ivst{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.ivst div{background:rgba(255,255,255,.04);border-radius:10px;padding:4px 6px;display:flex;flex-direction:column;font-size:10px;color:#9fb3d9}.ivst b{font-size:13px;color:#fff;font-variant-numeric:tabular-nums}
.ivamt{margin:2px 0}.ivbuy .bb{min-height:36px;font-size:13px}.ivsell button{min-height:30px}
.ivdon svg{width:52px;height:52px}.ivleg{font-size:10px;line-height:1.45}
.ivpj{grid-template-columns:repeat(2,1fr)}.ivpj .pc{padding:8px 10px;gap:4px}.ivpj .pc .hd .ic{width:30px;height:30px;font-size:15px}.ivpj .acts button{min-height:30px}
@media (max-height:400px){.ivnote{display:none}.ivas{margin-top:4px}.ivas .ic{width:24px;height:24px}}

.ivx .seg.rng{flex-wrap:nowrap;flex-direction:row;gap:4px}.ivx .seg.rng button{padding:4px 9px;font-size:11px;white-space:nowrap}
.ivx>.seg button{padding:5px 12px}
@media (max-height:420px){body.phx .screen.tab>.topbar .sub{display:none}body.phx .screen.tab>.topbar{min-height:34px;padding-bottom:4px;margin-bottom:4px}body.phx .screen.tab>.topbar .ttl{font-size:17px}}
@media (max-height:380px){.pxw .v{font-size:23px}.ivhd .p{font-size:20px}.pxg{gap:7px}}
@media (orientation:portrait){.pxm,.ivm{grid-template-columns:1fr}.pxg{grid-template-columns:repeat(4,1fr)}}
`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);

/* إظهار الموبايل بملء الشاشة لما أي تطبيق موبايل يتفتح */
const _show=window.show;
if(typeof _show==='function'){window.show=function(id){const r=_show.apply(this,arguments);try{document.body.classList.toggle('phx',PH_IDS.includes(id));if(id!=='invest')stopTick();}catch(e){}return r;};}

const up=v=>v>=0;
const pct=v=>(v>=0?'+':'')+v.toFixed(1)+'%';
const clock=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
function spark(H,col,w=200,h=40){const a=H.length>1?H:[H[0],H[0]];const mn=Math.min(...a),mx=Math.max(...a),r=(mx-mn)||1;const pts=a.map((v,i)=>[(i/(a.length-1))*w,h-3-((v-mn)/r)*(h-6)]);const d='M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L');const id='g'+Math.random().toString(36).slice(2,7);
 return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${d} L${w},${h} L0,${h} Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;}
function chg24(M,k){const H=M.hist[k]||[M.p[k]];const p=M.p[k],p24=H[Math.max(0,H.length-25)]||p;return (p/p24-1)*100;}

/* ===== الصفحة الرئيسية ===== */
window.renderPhone=function(){const c=App.c;if(!c)return;phInit(c);try{wInit(c);}catch(e){}
 const M=window.mkCatch(c);
 const nn=P.newCount(c.news,c.ph.nt,x=>x.txt),fn=P.newCount(c.feed,c.ph.ft,x=>x.text);
 const un=c.inbox.filter(m=>!m.read).length,cu=P.unread(c);
 const g=chg24(M,'gold'),idx=['bnk','tel','kor'].reduce((a,k)=>a+M.p[k]/MK[k].p0,0)/3*100;
 const app=(id,ic,n,col,b)=>`<button class="pxa" data-ph="${id}"><span class="i" style="background:linear-gradient(145deg,${col},${col}cc)">${ic}</span>${n}${b?`<span class="b">${b>9?'9+':b}</span>`:''}</button>`;
 const rum=c.chat.rum?`<div class="pxr">إشاعة: ${hesc(c.chat.rum.club)} بيتابعك (غير مؤكد)</div>`:'';
 $('phBody').innerHTML=`<div class="pxh"><div class="pxst"><span class="tm" id="pxTm">${clock()}</span><span class="br">موبايل ${hesc(c.name.split(' ')[0])}</span><button class="ex" id="pxEx">خروج ✕</button></div>
 <div class="pxm"><div class="pxl">
  <div class="pxw"><div class="l">رصيدك</div><div class="v">${money(c.money)}</div><div class="chips"><span>مشاريع ${money(invTotal(c))}</span><span>ذهب وأسهم ${money(mkVal(c))}</span><span>${num(c.followers)} متابع</span></div></div>
  <button class="pxk" data-ph="invest" data-tab="mk"><div class="h"><span>الذهب · 24 ساعة</span><span class="chg ${up(g)?'up':'dn'}">${pct(g)}</span></div><div class="p">${M.p.gold.toFixed(2)}</div>${spark((M.hist.gold||[M.p.gold]).slice(-24),up(g)?'#5eead4':'#ff6b7a')}<div class="h"><span>مؤشر الأسهم</span><b style="color:#fff">${idx.toFixed(1)}</b></div></button>
  ${rum}
 </div><div class="pxg">
  ${app('inbox','✉','الميل','#2b6cb0',un)}${app('chat','💬','الشات','#1f9d55',cu)}${app('news','📰','الأخبار','#c05621',nn)}${app('social','♥','السوشيال','#805ad5',fn)}
  ${app('invest','📈','الاستثمار','#0f766e',0)}${app('agent','☎','الوكيل','#8a5a14',0)}${app('coach','✦','المدرب','#2f855a',0)}${app('fifa','⚖','الفيفا','#4a5568',0)}
 </div></div></div>`;
 const B=$('phBody');
 B.querySelectorAll('[data-ph]').forEach(b=>b.onclick=()=>{const id=b.dataset.ph;if(id==='news'&&c.news[0])c.ph.nt=c.news[0].txt;if(id==='social'&&c.feed[0])c.ph.ft=c.feed[0].text;if(b.dataset.tab)S.tab=b.dataset.tab;show(id);});
 $('pxEx').onclick=()=>show('hub');
};

/* ===== الاستثمار ===== */
const S={tab:'mk',sel:'gold',rng:24,amt:.1};
let tick=null;function stopTick(){if(tick){clearInterval(tick);tick=null;}}
function nextUpd(){const HRS=3600000;const ms=HRS-(Date.now()%HRS);const m=Math.floor(ms/60000),s=Math.floor(ms%60000/1000);return m+':'+String(s).padStart(2,'0');}
function maxBuy(c,M,k){const cap=invCap(c),held=mkVal(c);const ps=M.pos[k]||{u:0};const val=(ps.u||0)*M.p[k]*(1-MK_FEE);return Math.max(0,Math.floor(Math.min(c.money,cap-held,cap*.5+1-val)));}
function donut(parts){const tot=parts.reduce((a,p)=>a+p.v,0)||1;let a0=-Math.PI/2;const R=30,cx=37,cy=37;let s='';for(const p of parts){if(p.v<=0)continue;const a1=a0+p.v/tot*Math.PI*2;const big=a1-a0>Math.PI?1:0;const x0=cx+R*Math.cos(a0),y0=cy+R*Math.sin(a0),x1=cx+R*Math.cos(a1-1e-4),y1=cy+R*Math.sin(a1-1e-4);s+=`<path d="M${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${big} 1 ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${p.col}" stroke-width="10"/>`;a0=a1;}return `<svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="30" fill="none" stroke="#322D23" stroke-width="10"/>${s}</svg>`;}
function renderMk(){const c=App.c,M=window.mkCatch(c);const cap=invCap(c),held=mkVal(c);const k=S.sel in MK?S.sel:'gold';const A=MK[k];
 const H=(M.hist[k]||[M.p[k]]).slice(-S.rng);const p=M.p[k],g=chg24(M,k);const ps=M.pos[k]||{u:0,cost:0};const val=(ps.u||0)*p*(1-MK_FEE),pl=ps.u?val-ps.cost:0;
 const mb=maxBuy(c,M,k);let amt=S.amt==='max'?mb:Math.round(cap*S.amt);const canB=amt>0&&amt<=mb;
 const parts=[{n:'كاش',v:Math.max(0,c.money),col:'#3D3A32'},...Object.keys(MK).map(q=>({n:MK[q].n,v:((M.pos[q]||{}).u||0)*M.p[q],col:MK[q].col}))];
 const tot=parts.reduce((a,x)=>a+x.v,0)||1;
 return `<div class="ivm"><div class="ivcard"><div class="ivch2">
  <div class="ivhd"><span class="n">${A.ic} ${A.n}</span><span class="p">${p.toFixed(2)}</span><span class="chg ${up(g)?'up':'dn'}">${pct(g)} 24س</span><span style="flex:1"></span><div class="seg rng">${[12,24,48].map(r=>`<button data-rng="${r}" class="${S.rng===r?'on':''}">${r} س</button>`).join('')}</div></div>
  <div class="ivsv" id="ivSv">${spark(H,up(H[H.length-1]-H[0])?'#5eead4':'#ff6b7a',600,200)}<div class="ivtip" id="ivTip"></div></div>
  <div class="ivas">${Object.keys(MK).map(q=>{const gq=chg24(M,q);return `<button data-sel="${q}" class="${q===k?'on':''}"><span class="ic" style="background:${MK[q].col}">${MK[q].ic}</span><span class="t"><b>${MK[q].n}</b>${M.p[q].toFixed(2)} <span style="color:${up(gq)?'#5eead4':'#ff6b7a'}">${pct(gq)}</span></span></button>`;}).join('')}</div>
 </div></div>
 <div class="ivside"><div class="ivcard" style="gap:4px">
  <div class="ivst"><div><span>مركزك</span><b>${ps.u?money(val):'—'}</b></div><div><span>وحدات</span><b>${ps.u?ps.u.toFixed(1):'0'}</b></div><div><span>${pl>=0?'ربح':'خسارة'}</span><b style="color:${pl>=0?'#5eead4':'#ff6b7a'}">${ps.u?(pl>=0?'+':'-')+money(Math.abs(pl)):'—'}</b></div></div>
  <div class="ivamt">${[[.05,'5%'],[.1,'10%'],[.2,'20%'],['max','الأقصى']].map(([v,t])=>`<button data-amt="${v}" class="${S.amt===v?'on':''}">${t}</button>`).join('')}</div>
  <div class="ivbuy"><button class="bb" id="ivBuy" ${canB?'':'disabled'}>اشتري ${A.n} بـ ${money(amt)}</button></div>
  <div class="ivsell">${[[.25,'بيع ربع'],[.5,'بيع النص'],[1,'بيع الكل']].map(([f,t])=>`<button data-sell="${f}" ${ps.u?'':'disabled'}>${t}</button>`).join('')}</div>
  <div class="ivdon">${donut(parts)}<div style="flex:1;min-width:0"><div class="ivleg">${parts.filter(x=>x.v>0).map(x=>`<span style="margin-inline-end:8px;white-space:nowrap"><i style="background:${x.col}"></i>${x.n} ${Math.round(x.v/tot*100)}%</span>`).join('')}</div><div class="ivrow"><span>المحفظة</span><b>${money(held)} / ${money(cap)}</b></div><div class="ivbar"><i style="width:${Math.min(100,held/cap*100)}%"></i></div><div class="ivrow"><span>⏱ الأسعار الجاية</span><b id="ivNx">${nextUpd()}</b></div></div></div>
  <div class="ivnote">كل أصل لحد 50% من السقف · عمولة 0.5% · فلوس لعبة بس.</div>
 </div> </div></div>`;}
function bindMk(){const c=App.c,M=window.mkCatch(c);const k=S.sel;const B=$('ivBody');
 B.querySelectorAll('[data-rng]').forEach(b=>b.onclick=()=>{S.rng=+b.dataset.rng;window.renderInvest();});
 B.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>{S.sel=b.dataset.sel;window.renderInvest();});
 B.querySelectorAll('[data-amt]').forEach(b=>b.onclick=()=>{const v=b.dataset.amt;S.amt=v==='max'?'max':+v;window.renderInvest();});
 const bb=$('ivBuy');if(bb)bb.onclick=()=>{const cap=invCap(c),mb=maxBuy(c,M,k);const amt=S.amt==='max'?mb:Math.round(cap*S.amt);if(amt<=0||amt>mb)return;const p=M.p[k];const u=amt/(p*(1+MK_FEE));const ps=M.pos[k]=M.pos[k]||{u:0,cost:0};ps.u+=u;ps.cost+=amt;c.money-=amt;toast('اشتريت '+u.toFixed(2)+' وحدة من '+MK[k].n+' بـ '+money(amt));store();window.renderInvest();};
 B.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{const ps=M.pos[k];if(!ps||!ps.u)return;const f=+b.dataset.sell;const u=ps.u*f;const out=Math.round(u*M.p[k]*(1-MK_FEE));c.money+=out;ps.cost*=1-f;ps.u-=u;if(ps.u<1e-6)delete M.pos[k];toast('بعت بـ '+money(out));store();window.renderInvest();});
 /* لمس الرسم: السعر في أي ساعة */
 const sv=$('ivSv'),tip=$('ivTip');if(sv&&tip){const H=(M.hist[k]||[M.p[k]]).slice(-S.rng);const mv=e=>{const r=sv.getBoundingClientRect();const x=Math.max(0,Math.min(r.width,(e.touches?e.touches[0].clientX:e.clientX)-r.left));const i=Math.round(x/r.width*(H.length-1));const ago=H.length-1-i;tip.style.display='block';tip.style.left=Math.max(40,Math.min(r.width-40,x))+'px';tip.textContent=H[i].toFixed(2)+' · '+(ago===0?'دلوقتي':'قبل '+ago+' ساعة');let ln=sv.querySelector('.cx');if(!ln){ln=document.createElement('div');ln.className='cx';ln.style.cssText='position:absolute;top:0;bottom:0;width:1px;background:rgba(255,255,255,.35);pointer-events:none';sv.appendChild(ln);}ln.style.left=x+'px';};
  sv.onpointermove=mv;sv.onpointerdown=mv;sv.ontouchmove=mv;sv.onpointerleave=()=>{tip.style.display='none';const l=sv.querySelector('.cx');if(l)l.remove();};}
 stopTick();tick=setInterval(()=>{const e=$('ivNx');if(!e||!document.body.classList.contains('phx')){stopTick();return;}e.textContent=nextUpd();const H=3600000;if(Date.now()%H<1000)window.renderInvest();},1000);}
function renderPj(){const c=App.c;const cap=invCap(c),tot=invTotal(c),ch=Math.round(cap*CHUNK);const L=(c.inv.log||[]).slice(0,10).reverse();const mx=Math.max(1,...L.map(Math.abs));
 return `<div class="ivm"><div class="ivpj">${Object.keys(ASSETS).map(k=>{const A=ASSETS[k],v=Math.round(c.inv.a[k]||0);const canIn=c.money>=ch&&tot+ch<=cap&&v+ch<=cap*.5+1;return `<div class="pc"><div class="hd"><span class="ic" style="background:${A.col}">${A.ic}</span><div style="flex:1;min-width:0"><b>${A.n}</b><div style="font-size:11px;color:#9fb3d9">${A.d}</div></div><span class="rk">${A.risk}</span></div><div class="ivrow"><span>عائد شهري ${A.lo===A.hi?A.lo:A.lo+'–'+A.hi}%</span><b>${money(v)}</b></div><div class="ivbar"><i style="width:${Math.min(100,v/(cap*.5)*100)}%"></i></div><div class="acts"><button class="in" data-iv="in|${k}" ${canIn?'':'disabled'}>استثمر ${money(ch)}</button><button class="out" data-iv="out|${k}" ${v>0?'':'disabled'}>اسحب${A.fee?' (2%)':''}</button></div></div>`;}).join('')}</div>
 <div class="ivside"><div class="ivcard"><div class="ivrow"><span>قيمة المشاريع</span><b style="font-size:18px;color:#5eead4">${money(tot)}</b></div><div class="ivrow"><span>السقف (مرتب سنة)</span><b>${money(cap)}</b></div><div class="ivbar"><i style="width:${Math.min(100,tot/cap*100)}%"></i></div><div class="ivrow"><span>رصيدك</span><b>${money(c.money)}</b></div></div>
 <div class="ivcard"><div class="ivrow"><span>أرباح آخر الماتشات</span><b>${L.length?(L[L.length-1]>=0?'+':'')+money(L[L.length-1]):'—'}</b></div><div class="ivwk">${L.map(x=>`<i class="${x<0?'n':''}" style="height:${Math.max(6,Math.abs(x)/mx*100)}%"></i>`).join('')||'<span class="ivnote">العائد بيتحسب بعد كل ماتش دوري.</span>'}</div><div class="ivnote" style="margin-top:6px">فلوس داخل اللعبة بس. العائد بيتحسب كل ماتش دوري.</div></div></div></div>`;}
function bindPj(){const c=App.c;$('ivBody').querySelectorAll('[data-iv]').forEach(b=>b.onclick=()=>{const[a,k]=b.dataset.iv.split('|');const A=ASSETS[k],cap=invCap(c),ch=Math.round(cap*CHUNK);
 if(a==='in'){const v=c.inv.a[k]||0;if(c.money<ch||invTotal(c)+ch>cap||v+ch>cap*.5+1)return;c.money-=ch;c.inv.a[k]=v+ch;toast('اتستثمر '+money(ch)+' في '+A.n);}
 else{const v=c.inv.a[k]||0;if(v<=0)return;const out=Math.round(v*(1-A.fee));c.money+=out;c.inv.a[k]=0;toast('سحبت '+money(out));}
 store();window.renderInvest();});}
window.renderInvest=function(){const c=App.c;if(!c)return;phInit(c);
 $('ivBody').innerHTML=`<div class="ivx"><div class="seg"><button data-tab="mk" class="${S.tab==='mk'?'on':''}">📈 ذهب وأسهم</button><button data-tab="pj" class="${S.tab==='pj'?'on':''}">🏗 مشاريع</button><span style="flex:1"></span><span style="font-size:12px;color:#9fb3d9;align-self:center">رصيدك <b style="color:#ffe08a">${money(c.money)}</b></span></div>${S.tab==='mk'?renderMk():renderPj()}</div>`;
 $('ivBody').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;window.renderInvest();});
 if(S.tab==='mk')bindMk();else{stopTick();bindPj();}};
setInterval(()=>{const e=document.getElementById('pxTm');if(e)e.textContent=clock();},15000);
})();
