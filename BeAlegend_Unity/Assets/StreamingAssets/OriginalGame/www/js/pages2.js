/* (v358) طلب عمر: صفحة «حياتي» اتلغت (الحاجات اللي اتشرت قبل كده بتفضل في الحفظ وتأثيرها شغال)،
   وصفحة «مسيرتي» اتعمل لها تصميم جديد: شريط إحصائيات، مسار الدرجات مختصر، المواسم والبطولات جنب بعض، و«حكايتك» نافذة فوق الصفحة.
   البيانات والأزرار هي هي (renderCareer الأصلي + polish.js) — التصميم بس اللي اتغير. */
(function(){'use strict';
const CSS=`
#cmTabs button[data-t="life"]{display:none!important}
/* (v358) طابع موحّد لصفحات المسيرة: كروت مدورة بتدرج خفيف، عناوين أوضح، جداول أنضف */
.screen.tab .panel{border-radius:16px;background:linear-gradient(160deg,rgba(45,40,31,.94),rgba(26,23,17,.94));box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),0 6px 18px rgba(0,0,0,.25)}
.screen.tab .tbl th{font-size:11px;letter-spacing:.2px}
.screen.tab .tbl tr:nth-child(even) td{background:rgba(255,255,255,.02)}
.screen.tab>.topbar .ttl{letter-spacing:.3px}
#scr-hub .tile.cut{clip-path:none;border-radius:16px;background:linear-gradient(160deg,rgba(45,40,31,.95),rgba(26,23,17,.95));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08),0 6px 18px rgba(0,0,0,.25)}
#scr-hub .tile.cut:hover,#scr-hub .tile.cut:focus-visible{box-shadow:inset 0 0 0 2px var(--acc),0 6px 18px rgba(0,0,0,.25)}
#scr-hub .calendar>*{border-radius:12px}
#scr-hub .mini{font-size:13px}#scr-hub .mini td{padding:2px 4px}#scr-hub .mini tr.me td{background:rgba(244,189,50,.12);border-radius:4px}
#scr-hub .hubg{gap:8px}


#scr-career{gap:8px}
#scr-career>.topbar{margin-bottom:0;align-items:center}
#scr-career>.topbar .row{gap:6px;flex-wrap:wrap;justify-content:flex-end}
#scr-career>.topbar .btn{min-height:34px;padding:0 12px;font-size:13px;border-radius:999px}
#caMain{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(210px,27%) 1fr;gap:8px}
#caMain>.split{min-height:0;min-width:0;height:100%;margin:0!important;overflow:hidden}
#caMain>.split>.panel{min-width:0}
#caTro .trophy span:not(.sub){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#caHero{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:6px;min-height:0;align-content:stretch}
#caHero .k{background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.02));border-radius:14px;padding:7px 8px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);min-width:0}
#caHero .k span{display:block;font-size:10.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#caHero .k b{display:block;font-size:clamp(15px,3.4vh,20px);font-weight:900;line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#caHero .k.ov{background:linear-gradient(150deg,#F4BD32,#D49800);box-shadow:none}#caHero .k.ov span,#caHero .k.ov b{color:#0b1410}
#caHero .k.gd b{color:var(--gold)}
#scr-career .ladder{flex:0 0 auto;display:flex;flex-direction:row-reverse;gap:4px;position:relative;padding:14px 4px 4px;min-height:0}
#scr-career .ladder::before{content:'';position:absolute;inset-inline:18px;top:24px;height:3px;background:rgba(255,255,255,.1);border-radius:2px}
#scr-career .ladder::after{content:'';position:absolute;left:18px;top:24px;height:3px;width:var(--prog,0%);background:linear-gradient(90deg,var(--acc),var(--acc2,#5eead4));border-radius:2px}
#scr-career .step{background:none!important;box-shadow:none!important;padding:0;align-items:center;justify-content:flex-start;gap:2px;text-align:center;position:relative;z-index:1}
#scr-career .step .n{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;background:#28241C;box-shadow:inset 0 0 0 2px rgba(255,255,255,.15);color:var(--mut)}
#scr-career .step.done .n{background:var(--acc2,#5eead4);color:#062420;box-shadow:none}
#scr-career .step.now .n{width:28px;height:28px;margin-top:-3px;background:var(--acc);color:#0b1410;box-shadow:0 0 0 4px rgba(244,189,50,.25)}
#scr-career .step.final .n{box-shadow:inset 0 0 0 2px var(--gold);color:var(--gold)}
#scr-career .step .t{font-size:10.5px;font-weight:700;line-height:1.2;color:#c9d4f5;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#scr-career .step.now .t{color:var(--acc);font-size:11.5px;font-weight:900}
#scr-career .step .r{display:none}#scr-career .step.now .r{display:block;font-size:10px;color:var(--acc)}
#caMain>.split{flex:1 1 auto!important;min-height:0;margin-top:0!important;gap:8px;flex-direction:row-reverse}
#caMain>.split>.panel{border-radius:16px;padding:10px 12px}
#caHist{flex:1.7!important}#caTro{flex:1!important}
#caHist .ttl,#caTro .ttl{font-size:15px!important;margin-bottom:4px!important;display:flex;align-items:center;gap:6px}
#caHist .tbl{width:100%;border-collapse:collapse;font-size:12px}#caHist .tbl th{position:sticky;top:-10px;background:#1F1C15;color:var(--mut);font-weight:700;font-size:11px;padding:6px 4px;text-align:start}
#caHist .tbl td{padding:6px 4px;border-top:1px solid rgba(255,255,255,.06);font-variant-numeric:tabular-nums;white-space:nowrap}
#caHist .tbl tr.me td{background:rgba(244,189,50,.08);color:#fff;font-weight:800}
#caTro .trophy{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.04);margin-bottom:6px;font-size:13px}
#caTro .trophy .sub{margin-inline-start:auto;font-size:11px}
#careerStory{position:absolute;inset:max(10px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));z-index:30;overflow:auto;margin:0!important;box-shadow:0 20px 60px rgba(0,0,0,.6);border-radius:18px}
#storyOpen{border-radius:999px!important}
@media (max-height:420px){#scr-career>.topbar>div:first-child{display:none}#scr-career>.topbar{min-height:0;padding:0}#caHero{gap:4px}#caHero .k{padding:3px 7px;display:flex;align-items:center;justify-content:space-between;gap:6px}#caHero .k b{font-size:14px;overflow:visible}#caHero .k span{overflow:visible}#scr-career .ladder{padding-top:10px}#scr-career .ladder::before,#scr-career .ladder::after{top:20px}#scr-career .step .t{font-size:9.5px}}
@media (orientation:portrait){#caMain{grid-template-columns:1fr;grid-template-rows:auto 1fr}#caHero{grid-template-columns:repeat(4,1fr)}#caMain>.split{flex-direction:column}}
`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);

/* «حياتي» اتلغت: أي طريق ليها بيروح للرئيسية */
const _show=window.show;
if(typeof _show==='function')window.show=function(id){if(id==='life')id='hub';return _show.call(this,id);};
try{const b=document.querySelector('#cmTabs button[data-t="life"]');if(b)b.remove();}catch(e){}

const _rc=window.renderCareer;
window.renderCareer=function(){_rc&&_rc();try{const c=App.c;if(!c)return;
 const H=c.history||[],ss=c.ss||{};const sum=k=>H.reduce((a,h)=>a+(+h[k]||0),0)+(+ss[k]||0);
 const apps=sum('apps'),g=sum('g'),a=sum('a'),motm=sum('motm');const tro=(c.trophies||[]).filter(t=>t.k!=='award').length,aw=(c.trophies||[]).filter(t=>t.k==='award').length;
 const avgs=H.filter(h=>h.apps).map(h=>h.avg*h.apps);const ra=apps?((avgs.reduce((x,y)=>x+y,0)+(ss.rs||0))/apps):0;
 let hero=document.getElementById('caHero');if(!hero){const scr=document.getElementById('scr-career'),sp=scr.querySelector(':scope>.split');const main=document.createElement('div');main.id='caMain';hero=document.createElement('div');hero.id='caHero';sp.parentNode.insertBefore(main,sp);main.appendChild(hero);main.appendChild(sp);}
 const k=(l,v,cl)=>`<div class="k ${cl||''}"><span>${l}</span><b>${v}</b></div>`;
 hero.innerHTML=k('التقييم',ovr(c),'ov')+k('القيمة',money(marketValue(c)),'gd')+k('مواسم',H.length+1)+k('ماتشات',apps)+k('أهداف',g)+k('أسيست',a)+k('المتوسط',ra?ra.toFixed(1):'—')+k('بطولات',tro+(aw?' +'+aw+'🏅':''));
 const lad=document.getElementById('lad');if(lad)lad.style.setProperty('--prog',Math.round(Math.min(7,c.path.tier)/7*100*.92)+'%');
 const tt=document.querySelector('#caHist .ttl');if(tt&&!tt.dataset.i){tt.dataset.i=1;tt.insertAdjacentHTML('afterbegin','📅');}
 const t2=document.querySelector('#caTro .ttl');if(t2&&!t2.dataset.i){t2.dataset.i=1;t2.insertAdjacentHTML('afterbegin','🏆');}
 const so=document.getElementById('storyOpen'),bar=document.querySelector('#scr-career>.topbar .row');if(so&&bar&&so.parentNode!==bar){so.className='btn ghost sm';bar.insertBefore(so,bar.firstChild);}
}catch(e){try{console.warn('career2',e);}catch(_){}}};
})();
