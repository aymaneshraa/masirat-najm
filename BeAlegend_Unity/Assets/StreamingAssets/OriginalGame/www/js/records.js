/* كن أسطورة — شاشة «السجلات»: أرقام حقيقية من الماتشات اللي بتلعبها
   ملف مستقل بالكامل: بيبني شاشة scr-records لوحده، وكل الستايل جوه نفس الملف.
   بيسجّل نتيجة كل ماتش من محرك الماتش نفسه (Match.prototype.result) وقت ما
   الماتش يخلص فعلاً — مش من الشاشات ولا من زرار. الحفظ في localStorage بمفتاح
   mn-rec-v1، مفتاح لوحده بعيد عن حفظ المسيرة (masiret-*) وعن مفاتيح الإعدادات. */
(function(){
  'use strict';
  if(typeof Match==='undefined'||!Match.prototype)return;
  var $=function(id){return document.getElementById(id);};
  var KEY='mn-rec-v1',VER=1;
  var escH=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var D=null;

  /* ---------- ترجمة النصوص ---------- */
  try{if(window.I18N&&I18N.add)I18N.add({
    'إحصائيات وأرقام':'Stats & numbers','ماتشات':'Matches','فوز':'Won','تعادل':'Drawn','خسارة':'Lost',
    'أهداف ليك':'Goals for','أهداف عليك':'Goals against','الفارق':'Goal difference','نسبة الفوز':'Win rate',
    'أكبر فوز':'Biggest win','السلسلة الحالية':'Current streak','أطول سلسلة فوز':'Best win streak','كؤوس':'Cups won',
    'آخر الماتشات':'Recent matches','لسه مفيش ماتشات':'No matches yet',
    'العب أول ماتش من مباراة سريعة أو الكأس، وأرقامك هتظهر هنا.':'Play your first match in Quick Match or the Cup and your numbers show up here.',
    'مباراة سريعة':'Quick Match','تصفير':'Reset','تصفير السجلات':'Reset records',
    'دوس تاني عشان تصفّر السجلات':'Tap again to reset your records','السجلات اتصفّرت':'Records reset',
    'مفيش':'None','فوز ورا بعض':'wins in a row','تعادل ورا بعض':'draws in a row','خسارة ورا بعض':'losses in a row',
    'لسه':'—','ماتش':'match','السجلات':'Records','ماتشات ملعوبة':'matches played',
    'النتايج بتتسجّل لوحدها من الماتشات اللي بتلعبها':'Results record themselves from the matches you play'
  });}catch(e){}

  /* ---------- الحفظ ---------- */
  function blank(){
    return {v:VER,played:0,w:0,d:0,l:0,gf:0,ga:0,cups:0,best:null,streak:{k:'',n:0},bestW:0,lastCup:0,recent:[]};
  }
  function loadD(){
    var d=null;
    try{d=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){d=null;}
    if(!d||typeof d!=='object'||d.v!==VER)D=blank();
    else{
      D=blank();
      for(var k in D)if(d[k]!==undefined)D[k]=d[k];
      if(!D.streak||typeof D.streak!=='object')D.streak={k:'',n:0};
      if(!Array.isArray(D.recent))D.recent=[];
    }
  }
  function saveD(){try{localStorage.setItem(KEY,JSON.stringify(D));}catch(e){}}
  function toastMsg(m){try{if(typeof toast==='function')toast(m);}catch(e){}}

  /* ---------- تسجيل نتيجة ماتش ---------- */
  function rec(m,r){
    if(!m||!r||!m.human||m.demo)return;
    if(m.__rcDone)return;
    m.__rcDone=1;
    var hi=(typeof m.human.team==='number')?m.human.team:0;
    if(hi!==0&&hi!==1)hi=0;
    var sc=Array.isArray(r.score)?r.score:[0,0];
    var my=+sc[hi]||0,op=+sc[1-hi]||0;
    var pens=(r.pso&&r.pso.length===2)?[+r.pso[hi]||0,+r.pso[1-hi]||0]:null;
    var res=pens?(pens[0]>pens[1]?'w':(pens[0]<pens[1]?'l':'d')):(my>op?'w':(my<op?'l':'d'));
    var tn=(m.t&&m.t[hi]&&m.t[hi].name)||'',on=(m.t&&m.t[1-hi]&&m.t[1-hi].name)||'';
    D.played++;if(res==='w')D.w++;else if(res==='d')D.d++;else D.l++;
    D.gf+=my;D.ga+=op;
    if(res==='w'){
      var diff=my-op,bd=D.best?D.best.diff:-1;
      if(diff>bd||(diff===bd&&D.best&&my>D.best.my)){
        D.best={my:my,op:op,diff:diff,opp:on,comp:m.comp||'',ts:Date.now()};
      }
    }
    if(D.streak.k===res)D.streak.n=(D.streak.n||0)+1;else D.streak={k:res,n:1};
    if(res==='w'&&D.streak.n>(D.bestW||0))D.bestW=D.streak.n;
    D.recent.unshift({ts:Date.now(),comp:m.comp||'',my:my,op:op,team:tn,opp:on,res:res,pens:pens});
    if(D.recent.length>20)D.recent.length=20;
    saveD();
    try{render();}catch(e){}
    try{setTimeout(cupCheck,3200);}catch(e){}
  }
  /* كأس اتكسبت؟ بنعدّها مرة واحدة لكل بطولة (بمعرّف إنشاء البطولة) */
  function cupCheck(){
    try{
      var c=window.CUP&&window.CUP.state;
      if(c&&c.status==='won'&&c.created&&c.created!==D.lastCup){
        D.cups=(D.cups||0)+1;D.lastCup=c.created;saveD();
        try{render();}catch(e){}
      }
    }catch(e){}
  }
  /* الهوك: بنسجّل من نتيجة المحرك نفسها، وبس لما الماتش يبقى خلص فعلاً (phase=end) */
  (function(){
    var old=Match.prototype.result;
    if(typeof old!=='function')return;
    Match.prototype.result=function(){
      var r=old.apply(this,arguments);
      try{if(this.phase==='end')rec(this,r);}catch(e){}
      return r;
    };
  })();

  /* ---------- ستايل الشاشة ---------- */
  var CSS=[
   '#scr-records .rcbody{flex:1;display:flex;gap:12px;min-height:0}',
   '#scr-records .rc-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:10px;min-height:0}',
   '#scr-records .rc-side{width:min(340px,33vw);flex:none;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden}',
   '#scr-records .rc-hero{flex:none;display:flex;align-items:center;gap:14px}',
   '#scr-records .rc-big{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:none;min-width:clamp(96px,15vh,128px);padding:4px 10px}',
   '#scr-records .rc-big b{font-size:clamp(30px,8.5vh,54px);line-height:1;font-variant-numeric:tabular-nums;background:linear-gradient(180deg,#fff,#FFE08A 55%,#C9A227);-webkit-background-clip:text;background-clip:text;color:transparent}',
   '#scr-records .rc-big span{font-size:clamp(10px,2.1vh,12px);color:var(--mut);font-weight:800;letter-spacing:.3px;margin-top:3px}',
   '#scr-records .rc-wdl{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px;padding:4px 2px}',
   '#scr-records .rc-bar{height:clamp(12px,2.6vh,17px);display:flex;overflow:hidden;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.10)}',
   '#scr-records .rc-bar i{display:block;height:100%}',
   '#scr-records .rc-bar .rc-w{background:linear-gradient(180deg,#8FE79B,#3FAE55)}',
   '#scr-records .rc-bar .rc-d{background:linear-gradient(180deg,#B9B4A6,#7E786A)}',
   '#scr-records .rc-bar .rc-l{background:linear-gradient(180deg,#FF9AA2,#C8404E)}',
   '#scr-records .rc-wdlrow{display:flex;gap:14px;flex-wrap:wrap}',
   '#scr-records .rc-wdlrow span{font-size:clamp(11px,2.3vh,13px);font-weight:800;color:var(--mut);display:flex;align-items:center;gap:5px}',
   '#scr-records .rc-wdlrow b{color:var(--txt);font-variant-numeric:tabular-nums}',
   '#scr-records .rc-dot{width:8px;height:8px;border-radius:50%;display:inline-block}',
   '#scr-records .rc-grid{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:1fr;gap:8px;min-height:0}',
   '#scr-records .rc-card{display:flex;flex-direction:column;justify-content:center;gap:5px;padding:10px 13px;min-height:0;overflow:hidden}',
   '#scr-records .rc-cl{font-size:clamp(10px,2.1vh,12px);font-weight:800;color:var(--mut);letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
   '#scr-records .rc-cv{font-size:clamp(24px,6.2vh,38px);font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
   '#scr-records .rc-cs{font-size:clamp(9px,1.9vh,11px);color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
   '#scr-records .rc-cv[dir=ltr],#scr-records .rc-rs{unicode-bidi:isolate}',
   '#scr-records .rc-cv[dir=ltr]{text-align:right}',
   '#scr-records .rc-cv.gold{background:linear-gradient(180deg,#fff,#FFE08A 55%,#C9A227);-webkit-background-clip:text;background-clip:text;color:transparent}',
   '#scr-records .rc-list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:5px;min-height:0;touch-action:pan-y}',
   '#scr-records .rc-row{display:flex;align-items:center;gap:7px;padding:5px 8px;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02));box-shadow:inset 0 0 0 1px rgba(255,255,255,.09);flex:none;min-height:38px}',
   '#scr-records .rc-rb{width:22px;height:22px;flex:none;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;color:#08110a}',
   '#scr-records .rc-rb.w{background:#57C46B}#scr-records .rc-rb.d{background:#B9B4A6}#scr-records .rc-rb.l{background:#E4606C;color:#fff}',
   '#scr-records .rc-rn{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}',
   '#scr-records .rc-rn b{font-size:clamp(11px,2.3vh,13px);font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
   '#scr-records .rc-rn small{font-size:clamp(9px,1.9vh,11px);color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
   '#scr-records .rc-rs{flex:none;font-weight:800;font-size:clamp(13px,2.8vh,16px);font-variant-numeric:tabular-nums;letter-spacing:.5px}',
   '#scr-records .rc-rs i{font-size:9px;color:var(--mut);font-style:normal;margin-inline-start:2px}',
   '#scr-records .rc-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center;padding:16px}',
   '#scr-records .rc-empty .rc-ei{font-size:clamp(34px,8vh,52px);line-height:1;opacity:.95;filter:drop-shadow(0 3px 10px rgba(244,189,50,.35))}',
   '#scr-records .rc-empty .rc-eh{font-weight:800;font-size:clamp(15px,3.2vh,20px)}',
   '#scr-records .rc-empty .rc-es{color:var(--mut);font-size:clamp(11px,2.3vh,13px);max-width:44ch;line-height:1.6}',
   '#scr-records .rc-sideh{flex:none;font-weight:800;font-size:clamp(12px,2.5vh,15px);display:flex;align-items:center;justify-content:space-between;gap:6px}',
   '#scr-records .rc-sideh small{font-weight:700;color:var(--mut);font-size:clamp(9px,1.9vh,11px)}',
   '#scr-records .rc-sidenote{flex:none;font-size:clamp(9px,1.9vh,11px);color:var(--mut);line-height:1.5;border-top:1px solid rgba(255,255,255,.10);padding-top:6px}'
  ].join('\n');
  (function(){var s=document.createElement('style');s.id='rccss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);})();

  /* ---------- الشاشة ---------- */
  (function(){
    var sec=document.createElement('section');
    sec.className='screen';sec.id='scr-records';
    sec.innerHTML=
      '<div class="topbar"><div><h2 class="ttl">السجلات</h2><div class="sub">إحصائيات وأرقام</div></div>'+
        '<div class="row"><button class="btn ghost sm" id="rcReset" type="button">تصفير</button><button class="btn ghost sm" id="rcBack" type="button">رجوع</button></div></div>'+
      '<div class="rcbody"><div class="rc-main" id="rcMain"></div><div class="rc-side panel" id="rcSide"></div></div>';
    document.body.appendChild(sec);
  })();

  /* ---------- أدوات العرض ---------- */
  function streakTxt(){
    if(!D.streak||!D.streak.n)return 'مفيش';
    var m={w:'فوز',d:'تعادل',l:'خسارة'}[D.streak.k]||'';
    return D.streak.n+' '+m;
  }
  function rateTxt(){return D.played?Math.round(D.w/D.played*100)+'%':'—';}
  function gdTxt(){var g=D.gf-D.ga;return (g>0?'+':'')+g;}
  function bestTxt(){
    if(!D.best)return '—';
    return D.best.my+' - '+D.best.op;
  }
  function bestSub(){
    if(!D.best)return 'لسه مفيش فوز';
    return (D.best.opp||'')+(D.best.comp?' · '+D.best.comp:'');
  }
  function mainHTML(){
    if(!D.played){
      var ic='<svg viewBox="0 0 48 48" width="1em" height="1em" fill="none" stroke="#FFC42E" stroke-width="3.2" stroke-linecap="round"><path d="M9 42V25M19 42V12M29 42V31M39 42V19"/></svg>';
      return '<div class="rc-empty panel"><div class="rc-ei">'+ic+'</div><div class="rc-eh">لسه مفيش ماتشات</div>'+
        '<div class="rc-es">العب أول ماتش من مباراة سريعة أو الكأس، وأرقامك هتظهر هنا.</div>'+
        '<button class="btn" id="rcPlay" type="button">مباراة سريعة</button></div>';
    }
    var tot=D.played||1,pw=Math.round(D.w/tot*100),pd=Math.round(D.d/tot*100),pl=100-pw-pd;
    var h='';
    h+='<div class="rc-hero panel"><div class="rc-big"><b>'+D.played+'</b><span>'+escH('ماتشات')+'</span></div>'+
       '<div class="rc-wdl"><div class="rc-bar">'+
       '<i class="rc-w" style="width:'+pw+'%"></i><i class="rc-d" style="width:'+pd+'%"></i><i class="rc-l" style="width:'+pl+'%"></i></div>'+
       '<div class="rc-wdlrow"><span><i class="rc-dot" style="background:#57C46B"></i>'+escH('فوز')+' <b>'+D.w+'</b></span>'+
       '<span><i class="rc-dot" style="background:#B9B4A6"></i>'+escH('تعادل')+' <b>'+D.d+'</b></span>'+
       '<span><i class="rc-dot" style="background:#E4606C"></i>'+escH('خسارة')+' <b>'+D.l+'</b></span>'+
       '<span style="margin-inline-start:auto"><i class="rc-dot" style="background:var(--acc)"></i>'+escH('نسبة الفوز')+' <b>'+rateTxt()+'</b></span></div></div></div>';
    h+='<div class="rc-grid">';
    h+=card('أهداف ليك',String(D.gf),'في '+D.played+' ماتش');
    h+=card('أهداف عليك',String(D.ga),'');
    h+=card('الفارق',gdTxt(),'','',1);
    h+=card('كؤوس',String(D.cups||0),D.cups?'بطل الكأس':'لسه');
    h+=card('أكبر فوز',bestTxt(),bestSub(),'gold',1);
    h+=card('السلسلة الحالية',streakTxt(),'');
    h+=card('أطول سلسلة فوز',D.bestW?D.bestW+' فوز':'—','');
    h+=card('آخر ماتش',D.recent[0]?(D.recent[0].my+' - '+D.recent[0].op):'—',D.recent[0]?(D.recent[0].opp||''):'','',1);
    h+='</div>';
    return h;
  }
  function card(l,v,s,gold,ltr){
    return '<div class="rc-card panel"><div class="rc-cl">'+escH(l)+'</div><div class="rc-cv'+(gold?' gold':'')+'"'+(ltr?' dir="ltr"':'')+'>'+escH(v)+'</div>'+(s?'<div class="rc-cs">'+escH(s)+'</div>':'')+'</div>';
  }
  function sideHTML(){
    var h='<div class="rc-sideh"><span>'+escH('آخر الماتشات')+'</span><small>'+(D.recent.length?D.recent.length:'0')+'</small></div>';
    if(!D.recent.length){
      h+='<div class="rc-list"><div class="rc-cs" style="padding:8px 2px">'+escH('لسه مفيش ماتشات')+'</div></div>';
    }else{
      h+='<div class="rc-list">';
      for(var i=0;i<D.recent.length;i++){
        var r=D.recent[i],lb=r.res==='w'?'ف':r.res==='d'?'ت':'خ';
        h+='<div class="rc-row"><span class="rc-rb '+r.res+'">'+lb+'</span><div class="rc-rn"><b>'+escH((r.team||'')+' × '+(r.opp||''))+'</b>'+
           '<small>'+escH(r.comp||'ماتش')+'</small></div><span class="rc-rs" dir="ltr">'+r.my+' - '+r.op+(r.pens?'<i>('+r.pens[0]+'-'+r.pens[1]+')</i>':'')+'</span></div>';
      }
      h+='</div>';
    }
    h+='<div class="rc-sidenote">'+escH('النتايج بتتسجّل لوحدها من الماتشات اللي بتلعبها')+'</div>';
    return h;
  }
  function render(){
    var m=$('rcMain'),s=$('rcSide');
    if(!m||!s)return;
    cupCheck();
    m.innerHTML=mainHTML();
    s.innerHTML=sideHTML();
    var pb=$('rcPlay');
    if(pb)pb.onclick=function(){try{show('classic');}catch(e){}};
  }

  /* ---------- الأزرار ---------- */
  function openRec(){
    if(window.App&&App.match)return;
    try{SFX.init();}catch(e){}
    loadD();render();
    try{show('records');}catch(e){}
    document.body.classList.add('pes-menu');
  }
  (function(){
    var b=$('mRec');
    if(b){var nb=b.cloneNode(true);b.parentNode.replaceChild(nb,b);nb.addEventListener('click',function(e){if(e&&e.preventDefault)e.preventDefault();openRec();});}
    var back=$('rcBack');
    if(back)back.onclick=function(){try{show('title');}catch(e){}};
    var rs=$('rcReset');
    if(rs)rs.onclick=function(){
      if(!D.played&&!D.cups&&!D.recent.length){toastMsg('مفيش');return;}
      if(rs._arm&&Date.now()-rs._arm<3200){
        rs._arm=0;D=blank();saveD();render();toastMsg('السجلات اتصفّرت');
        return;
      }
      rs._arm=Date.now();
      toastMsg('دوس تاني عشان تصفّر السجلات');
      setTimeout(function(){rs._arm=0;},3400);
    };
  })();

  /* ---------- التشغيل ---------- */
  loadD();cupCheck();
  try{window.REC={open:openRec,get db(){return D;},reset:function(){D=blank();saveD();render();}};}catch(e){}
})();
