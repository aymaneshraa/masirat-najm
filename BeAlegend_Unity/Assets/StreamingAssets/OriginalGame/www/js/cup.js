/* كن أسطورة — مباراة الكأس: بطولة خروج مغلوب (8 أو 16 فريق)
   ملف مستقل بالكامل: بيبني شاشة scr-cup لوحده، وبيمشي كل ماتش على نفس محرك الماتش
   ونفس إعداد المباراة السريعة (qtStart). الحفظ في localStorage بمفتاح mn-cup-v1،
   بعيد عن ملف حفظ المسيرة وعن مفاتيح الإعدادات. مفيش أي تعديل على ملفات تانية. */
(function(){
  'use strict';
  if(typeof QT==='undefined'||typeof qtClubs!=='function'||typeof qtLeagues!=='function')return;
  var $=function(id){return document.getElementById(id);};
  var KEY='mn-cup-v1',SIZE_KEY='mn-cup-size',VER=1;
  var escH=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var cl=function(v,a,b){return v<a?a:v>b?b:v;};
  var state=null,view='setup',selCC=null,selTeam=null,size=8,pending=null,armT=0;

  /* ---------- ترجمة النصوص ---------- */
  try{if(window.I18N&&I18N.add)I18N.add({
    'بطولة خروج مغلوب':'Knockout tournament','بطولة جديدة':'New cup','اختيار فريقك':'Pick your team',
    'اختار دوري وفريق، وبعدين العب ماتش كل دور. تكسب تكمل، تخسر تخرج.':'Pick a league and a team, then play one match per round. Win to go through, lose and you are out.',
    'ابدأ البطولة':'Start the cup','8 فرق':'8 teams','16 فريق':'16 teams','تقييم':'Rating',
    'دور الـ16':'Round of 16','ربع النهائي':'Quarter-final','نصف النهائي':'Semi-final','النهائي':'Final',
    'العب الماتش':'Play match','ماتش الدور الجاي':'Next match','بطل الكأس':'Cup champion',
    'خرجت من البطولة':'Knocked out','كمّل بطولتك':'Continue your cup','كأس':'Cup',
    'اختار فريق الأول':'Pick a team first','التقدم في البطولة':'Cup progress','نتايجك':'Your results',
    'البطولة محفوظة':'Cup saved','دوس تاني عشان تبدأ بطولة جديدة':'Tap again to start a new cup',
    'مباراة الكأس':'Cup Match','فزت':'Won','خسرت':'Lost','ترجيح':'Pens','ضد':'vs',
    'البطل':'Champion','دور':'Round','مفيش فرق كفاية للبطولة':'Not enough teams for a cup',
    'تعذر بدء المباراة. حاول مرة أخرى':'Could not start the match. Try again',
    'خلصت كل ماتشات الدور.':'All matches in this round are done.'
  });}catch(e){}

  /* ---------- ستايل الشاشة ---------- */
  var CSS=[
   '#scr-cup .cupbody{flex:1;display:flex;gap:12px;min-height:0}',
   '#scr-cup .cup-main{flex:1;min-width:0;display:flex;flex-direction:column;min-height:0}',
   '#scr-cup .cup-side{width:min(320px,31vw);flex:none;display:flex;flex-direction:column;gap:8px;overflow:auto;touch-action:pan-y}',
   '#scr-cup .cup-side .ttl{font-size:clamp(15px,3.2vh,20px)}',
   '#scr-cup .cup-h{font-weight:800;font-size:clamp(13px,2.8vh,17px);letter-spacing:.2px}',
   '#scr-cup .cup-t{color:var(--mut);font-size:clamp(11px,2.3vh,14px);line-height:1.5}',
   /* اختيار الفريق */
   '#scr-cup .cup-league{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:0 0 7px;flex:none;touch-action:pan-x}',
   '#scr-cup .cup-league button{flex:none;min-height:32px;padding:0 13px;border:0;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04));color:var(--txt);font-weight:700;font-size:clamp(11px,2.3vh,13px);font-family:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}',
   '#scr-cup .cup-league button.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
   '#scr-cup .cup-teams{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:7px;padding:1px 2px 2px;min-height:0;align-content:start;touch-action:pan-y}',
   '#scr-cup .cup-tm{display:flex;align-items:center;gap:7px;padding:5px 8px;border:0;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.03));box-shadow:inset 0 0 0 1px rgba(255,255,255,.13);color:var(--txt);font-weight:700;font-size:clamp(11px,2.2vh,13px);font-family:inherit;text-align:start;min-height:40px}',
   '#scr-cup .cup-tm span.cup-tmn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
   '#scr-cup .cup-tm b{font-size:clamp(10px,2vh,12px);opacity:.75;flex:none}',
   '#scr-cup .cup-tm.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
   '#scr-cup .cup-tm.on b{opacity:.9}',
   '#scr-cup .cup-tm .crest{width:24px;height:24px;font-size:9px;flex:none}',
   '#scr-cup .cup-foot{flex:none;display:flex;align-items:center;gap:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.10);margin-top:2px}',
   '#scr-cup .cup-size{display:flex;gap:5px;flex:none}',
   '#scr-cup .cup-size button{min-height:36px;padding:0 14px;border:0;cursor:pointer;font-family:inherit;font-weight:800;font-size:clamp(11px,2.3vh,13px);background:rgba(255,255,255,.08);color:var(--txt);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}',
   '#scr-cup .cup-size button.on{background:var(--acc);color:#0B1410;box-shadow:none}',
   '#scr-cup .cup-go{margin-inline-start:auto}',
   /* جدول البطولة */
   '#scr-cup .cup-brk{flex:1;display:flex;gap:9px;overflow:auto;min-height:0;padding-bottom:4px;touch-action:pan-x pan-y}',
   '#scr-cup .cup-col{flex:1 1 116px;min-width:104px;display:flex;flex-direction:column;gap:6px;min-width:0}',
   '#scr-cup .cup-fxs{flex:1;display:flex;flex-direction:column;justify-content:space-around;gap:5px;min-height:0}',
   '#scr-cup .cup-colh{flex:none;font-size:clamp(10px,2.1vh,12px);font-weight:800;color:var(--mut);text-align:center;letter-spacing:.3px;padding:2px 0;border-bottom:1px solid rgba(255,255,255,.12)}',
   '#scr-cup .cup-col.now .cup-colh{color:var(--acc)}',
   '#scr-cup .cup-fx{flex:none;background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02));box-shadow:inset 0 0 0 1px rgba(255,255,255,.10);padding:2px 5px;display:flex;flex-direction:column;gap:0}',
   '#scr-cup .cup-fx.live{box-shadow:inset 0 0 0 1.5px var(--acc),0 0 14px rgba(244,189,50,.22)}',
   '#scr-cup .cup-fx.mine{box-shadow:inset 0 0 0 1px rgba(244,189,50,.55)}',
   '#scr-cup .cup-t2{display:flex;align-items:center;gap:5px;font-size:clamp(10px,2.05vh,12px);line-height:1.4;font-weight:700;color:var(--mut);min-width:0}',
   '#scr-cup .cup-t2 .cup-tn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
   '#scr-cup .cup-t2 .cup-sc{flex:none;font-variant-numeric:tabular-nums;color:var(--txt);min-width:11px;text-align:center}',
   '#scr-cup .cup-t2.tbd .cup-tn{opacity:.45}',
   '#scr-cup .cup-t2.tbd .crest{opacity:.35}',
   '#scr-cup .cup-t2.win{color:var(--txt)}',
   '#scr-cup .cup-t2.win .cup-sc{color:var(--acc)}',
   '#scr-cup .cup-t2.me .cup-tn{color:var(--acc)}',
   '#scr-cup .cup-t2 .crest{width:16px;height:16px;font-size:7px;flex:none}',
   '#scr-cup .cup-cr-ph{width:16px;height:16px;flex:none;display:block}',
  '#scr-cup .cup-pk{font-size:9px;color:var(--mut);opacity:.9;margin-inline-start:3px;font-style:normal}',
   /* لوحة الجانب */
   '#scr-cup .cup-nm2{font-weight:800;font-size:clamp(12px,2.5vh,15px)}',
   '#scr-cup .cup-vs{display:flex;align-items:center;justify-content:center;gap:10px;padding:4px 0}',
   '#scr-cup .cup-vs .crest{width:clamp(30px,7vh,42px);height:clamp(30px,7vh,42px);font-size:10px}',
   '#scr-cup .cup-vs .cup-x{color:var(--mut);font-weight:800;font-size:12px}',
   '#scr-cup .cup-vs .cup-vt{display:flex;flex-direction:column;align-items:center;gap:3px;width:45%;min-width:0}',
   '#scr-cup .cup-vs .cup-vt span{font-size:clamp(10px,2.1vh,12px);font-weight:700;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}',
   '#scr-cup .cup-log{display:flex;flex-direction:column;gap:4px}',
   '#scr-cup .cup-lg{display:flex;align-items:center;gap:6px;font-size:clamp(10px,2.1vh,12px);font-weight:700;color:var(--mut)}',
   '#scr-cup .cup-lg b{color:var(--txt);font-variant-numeric:tabular-nums}',
   '#scr-cup .cup-lg .cup-w{color:#7CE38B}#scr-cup .cup-lg .cup-l{color:#FF7A85}',
   '#scr-cup .cup-champ{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}',
   '#scr-cup .cup-champ .cup-tr{font-size:clamp(26px,7vh,40px);line-height:1;filter:drop-shadow(0 4px 12px rgba(244,189,50,.5))}',
   '#scr-cup .cup-champ .cup-ct{font-weight:800;font-size:clamp(14px,3vh,18px);background:linear-gradient(180deg,#fff,#FFE08A 55%,#C9A227);-webkit-background-clip:text;background-clip:text;color:transparent}',
   '#scr-cup .cup-champ .crest{width:clamp(34px,8vh,48px);height:clamp(34px,8vh,48px);font-size:11px}',
   '#scr-cup .cup-out{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}',
   '#scr-cup .cup-out .cup-ct{font-weight:800;font-size:clamp(14px,3vh,18px);color:#FF9AA2}',
   '#scr-cup .cup-sep{height:1px;background:rgba(255,255,255,.12);margin:2px 0}'
  ].join('\n');
  (function(){var s=document.createElement('style');s.id='cupcss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);})();

  /* ---------- الشاشة ---------- */
  (function(){
    var sec=document.createElement('section');
    sec.className='screen';sec.id='scr-cup';
    sec.innerHTML=
      '<div class="topbar"><div><h2 class="ttl" id="cupTitle">مباراة الكأس</h2><div class="sub" id="cupSub">بطولة خروج مغلوب</div></div>'+
        '<div class="row"><button class="btn ghost sm" id="cupNew" type="button">بطولة جديدة</button><button class="btn ghost sm" id="cupBack" type="button">رجوع</button></div></div>'+
      '<div class="cupbody"><div class="cup-main" id="cupMain"></div><div class="cup-side panel" id="cupSide"></div></div>';
    document.body.appendChild(sec);
  })();

  /* ---------- الحفظ ---------- */
  function load(){
    try{
      var s=JSON.parse(localStorage.getItem(KEY)||'null');
      if(!s||s.v!==VER||!s.team||!s.rounds||!s.rounds.length)return null;
      return s;
    }catch(e){return null;}
  }
  function save(){try{if(state){state.v=VER;state.updated=Date.now();localStorage.setItem(KEY,JSON.stringify(state));}}catch(e){}}
  function drop(){try{localStorage.removeItem(KEY);}catch(e){}state=null;}

  /* ---------- أدوات ---------- */
  function tName(t){return t?String(t.short||t.name||''):'';}
  function tFull(t){return t?String(t.name||t.short||''):'';}
  function isMe(t){return !!(state&&t&&state.team&&t.name===state.team.name&&t.cc===state.team.cc);}
  function teamOf(x){return {name:x.name,short:x.short,kitArr:(x.kitArr||['#888','#888','#888']).slice(),R:+x.R||70,cc:x.cc};}
  function leagueNameOf(cc){try{return (typeof LG_TITLE!=='undefined'&&LG_TITLE[cc])||'';}catch(e){return '';}}
  var TR_SVG='<svg viewBox="0 0 48 48" width="1em" height="1em" fill="none" stroke="#FFC42E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6h20v12a10 10 0 0 1-20 0zM14 11H6v4a8 8 0 0 0 8 8M34 11h8v4a8 8 0 0 1-8 8M24 28v8M15 42h18"/></svg>';
  var X_SVG='<svg viewBox="0 0 48 48" width="1em" height="1em" fill="none" stroke="#FF7A85" stroke-width="3" stroke-linecap="round"><circle cx="24" cy="24" r="18" stroke-width="2.4"/><path d="M17 17l14 14M31 17L17 31"/></svg>';
  function roundName(n){return n>=8?'دور الـ16':n===4?'ربع النهائي':n===2?'نصف النهائي':'النهائي';}
  function crest(t){try{return crestHTML(t,'s')||'';}catch(e){return '';}}
  function cupKind(){return state&&state.size===16?'16 فريق':'8 فرق';}
  function qtNmOf(t){try{return typeof qtNm==='function'?qtNm(t):'';}catch(e){return '';}}
  function toastMsg(m){try{if(typeof toast==='function')toast(m);}catch(e){}}
  function pois(l){var L=Math.exp(-l),k=0,p=1;do{k++;p*=Math.random();}while(p>L);return k-1;}
  function simFx(h,a){
    var d=(+h.R-+a.R)/7;
    var hs=pois(cl(1.3+d*.42,.25,3.4)),as=pois(cl(1.3-d*.42,.25,3.4)),pens=null;
    if(hs===as){
      var pr=1/(1+Math.pow(10,(+a.R-+h.R)/40)),pa=0,pb=0,i;
      for(i=0;i<5;i++){if(Math.random()<pr)pa++;if(Math.random()<1-pr)pb++;}
      var g=0;while(pa===pb&&g<20){g++;if(Math.random()<pr)pa++;if(Math.random()<1-pr)pb++;}
      if(pa===pb)pa++;pens=[pa,pb];
    }
    return {hs:hs,as:as,pens:pens,winner:(pens?(pens[0]>pens[1]?'h':'a'):(hs>as?'h':hs<as?'a':null))};
  }
  function fxWinner(fx){return fx&&fx.winner?(fx.winner==='h'?fx.h:fx.a):null;}
  function curRound(){return state?state.rounds[state.ri]:null;}
  function myFx(){
    var rd=curRound();if(!rd)return null;
    for(var i=0;i<rd.length;i++){if((rd[i].h&&isMe(rd[i].h))||(rd[i].a&&isMe(rd[i].a)))return rd[i];}
    return null;
  }
  function mySide(fx){return fx&&isMe(fx.h)?'h':'a';}

  /* ---------- بناء البطولة ---------- */
  function build(){
    var all=qtClubs(selCC),pool=all.filter(function(t){return !(t.name===selTeam.name&&t.cc===selTeam.cc);});
    var need=size-1,i,j;
    function mix(a){for(var q=a.length-1;q>0;q--){var w=Math.floor(Math.random()*(q+1)),z=a[q];a[q]=a[w];a[w]=z;}return a;}
    mix(pool);
    if(pool.length<need){/* الدوري مفيهوش فرق كفاية: نكمّل من باقي الدوريات */
      var rest=[];qtLeagues().forEach(function(cc){if(cc!==selCC)rest=rest.concat(qtClubs(cc));});
      rest=rest.filter(function(t){return !(t.name===selTeam.name&&t.cc===selTeam.cc)&&!pool.some(function(p){return p.name===t.name&&p.cc===t.cc;});});
      mix(rest);
      for(i=0;i<rest.length&&pool.length<need;i++)pool.push(rest[i]);
    }
    var parts=[teamOf(selTeam)];
    for(i=0;i<need&&i<pool.length;i++)parts.push(teamOf(pool[i]));
    if(parts.length<size){toastMsg('مفيش فرق كفاية للبطولة');return;}
    mix(parts);
    var rd=[];
    for(i=0;i<parts.length;i+=2)rd.push({h:parts[i],a:parts[i+1],hs:null,as:null,pens:null,winner:null});
    /* كل الأدوار بتتبني من الأول بمراكز فاضية، عشان الجدول يبان كامل من أول البطولة */
    var rounds=[rd],n=rd.length/2;
    while(n>=1){
      var rr=[];
      for(i=0;i<n;i++)rr.push({h:null,a:null,hs:null,as:null,pens:null,winner:null});
      rounds.push(rr);n=Math.floor(n/2);
    }
    state={v:VER,size:size,cc:selCC,team:teamOf(selTeam),rounds:rounds,ri:0,status:'active',log:[],created:Date.now(),updated:Date.now()};
    save();
  }

  /* ---------- الرسم ---------- */
  function fxHTML(fx){
    var meH=isMe(fx.h),meA=isMe(fx.a);
    var winH=fx.winner==='h',winA=fx.winner==='a';
    var ph=fx.pens?'<i class="cup-pk">('+fx.pens[0]+')</i>':'',pa=fx.pens?'<i class="cup-pk">('+fx.pens[1]+')</i>':'';
    var live=(state&&state.status==='active'&&(meH||meA)&&fx.hs==null&&fx===myFx())?' live':'';
    return '<div class="cup-fx'+(meH||meA?' mine':'')+live+'">'+
      '<div class="cup-t2'+(winH?' win':'')+(meH?' me':'')+(fx.h?'':' tbd')+'">'+(fx.h?crest(fx.h):'<span class="cup-cr-ph"></span>')+'<span class="cup-tn">'+escH(fx.h?tName(fx.h):'—')+'</span><span class="cup-sc">'+(fx.hs==null?'':fx.hs)+ph+'</span></div>'+
      '<div class="cup-t2'+(winA?' win':'')+(meA?' me':'')+(fx.a?'':' tbd')+'">'+(fx.a?crest(fx.a):'<span class="cup-cr-ph"></span>')+'<span class="cup-tn">'+escH(fx.a?tName(fx.a):'—')+'</span><span class="cup-sc">'+(fx.as==null?'':fx.as)+pa+'</span></div></div>';
  }
  function brkHTML(){
    var out='',r,i,rd;
    for(r=0;r<state.rounds.length;r++){
      rd=state.rounds[r];
      out+='<div class="cup-col'+(r===state.ri&&state.status==='active'?' now':'')+'"><div class="cup-colh">'+escH(roundName(rd.length))+'</div><div class="cup-fxs">';
      for(i=0;i<rd.length;i++)out+=fxHTML(rd[i]);
      out+='</div></div>';
    }
    return '<div class="cup-brk" id="cupBrk">'+out+'</div>';
  }
  function sideHTML(){
    var h='';
    if(state.status==='active'){
      var fx=myFx();
      if(!fx){h+='<div class="cup-t">خلصت كل ماتشات الدور.</div>';}
      else{
        var me=mySide(fx)==='h'?fx.h:fx.a,op=mySide(fx)==='h'?fx.a:fx.h;
        h+='<div class="cup-h">'+escH(roundName(curRound().length))+'</div>';
        h+='<div class="cup-t">'+escH('دور')+' '+(state.ri+1)+' / '+state.rounds.length+'</div>';
        h+='<div class="cup-vs"><div class="cup-vt">'+crest(me)+'<span>'+escH(tName(me))+'</span></div><div class="cup-x">'+'</div><div class="cup-vt">'+crest(op)+'<span>'+escH(tName(op))+'</span></div></div>';
        h+='<div class="cup-t" style="text-align:center">'+escH('ضد')+' '+escH(tName(op))+'</div>';
        h+='<button class="btn" id="cupPlay" type="button" style="width:100%">'+escH('العب الماتش')+'</button>';
      }
    }else if(state.status==='won'){
      h+='<div class="cup-champ"><div class="cup-tr">'+TR_SVG+'</div><div class="cup-ct">'+escH('بطل الكأس')+'</div>'+crest(state.team)+'<div class="cup-nm2">'+escH(tName(state.team))+'</div><div class="cup-t">'+escH(cupKind())+' · '+escH(leagueNameOf(state.cc))+'</div></div>';
      h+='<button class="btn" id="cupAgain" type="button" style="width:100%">'+escH('بطولة جديدة')+'</button>';
    }else{
      var last=state.rounds[state.ri]||state.rounds[state.rounds.length-1];
      h+='<div class="cup-out"><div class="cup-tr" style="font-size:clamp(20px,5vh,30px);line-height:1">'+X_SVG+'</div><div class="cup-ct">'+escH('خرجت من البطولة')+'</div><div class="cup-t">'+escH(roundName(last.length))+'</div>'+crest(state.team)+'<div class="cup-nm2">'+escH(tName(state.team))+'</div></div>';
      h+='<button class="btn" id="cupAgain" type="button" style="width:100%">'+escH('بطولة جديدة')+'</button>';
    }
    if(state.log&&state.log.length){
      h+='<div class="cup-sep"></div><div class="cup-h" style="font-size:clamp(11px,2.3vh,13px)">'+escH('نتايجك')+'</div><div class="cup-log">';
      for(var i=state.log.length-1;i>=0;i--){var L=state.log[i];
        h+='<div class="cup-lg"><span class="'+(L.win?'cup-w':'cup-l')+'">'+(L.win?escH('فزت'):escH('خسرت'))+'</span><span>'+escH(L.round)+'</span><b>'+L.me+' - '+L.op+'</b>'+(L.pens?'<span class="cup-pk">('+L.pens[0]+'-'+L.pens[1]+')</span>':'')+'<span style="margin-inline-start:auto;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:45%">'+escH(L.opp)+'</span></div>';
      }
      h+='</div>';
    }
    return h;
  }
  function setupHTML(){
    var lg=qtLeagues(),i,h='';
    if(!selCC||lg.indexOf(selCC)<0)selCC=lg[0];
    h+='<div class="cup-league" id="cupLeagues">';
    for(i=0;i<lg.length;i++){
      var nm=(typeof LG_TITLE!=='undefined'&&LG_TITLE[lg[i]])||lg[i];
      h+='<button type="button" data-cc="'+lg[i]+'"'+(lg[i]===selCC?' class="on"':'')+'>'+escH(nm)+'</button>';
    }
    h+='</div>';
    var teams=qtClubs(selCC);
    h+='<div class="cup-teams" id="cupTeams">';
    for(i=0;i<teams.length;i++){
      var t=teams[i],on=!!(selTeam&&selTeam.name===t.name&&selTeam.cc===t.cc);
      h+='<button type="button" class="cup-tm'+(on?' on':'')+'" data-i="'+i+'">'+crest(t)+'<span class="cup-tmn">'+escH(tName(t))+'</span><b>'+(+t.R||0)+'</b></button>';
    }
    h+='</div>';
    h+='<div class="cup-foot"><div class="cup-size" id="cupSize"><button type="button" data-n="8"'+(size===8?' class="on"':'')+'>'+escH('8 فرق')+'</button><button type="button" data-n="16"'+(size===16?' class="on"':'')+'>'+escH('16 فريق')+'</button></div>'+
       '<button class="btn cup-go" id="cupGo" type="button"'+(selTeam?'':' disabled')+'>'+escH('ابدأ البطولة')+'</button></div>';
    return '<div class="cup-setup" style="flex:1;display:flex;flex-direction:column;min-height:0">'+h+'</div>';
  }
  function setupSideHTML(){
    var h='<div class="cup-h">'+escH('اختيار فريقك')+'</div><div class="cup-t">'+escH('اختار دوري وفريق، وبعدين العب ماتش كل دور. تكسب تكمل، تخسر تخرج.')+'</div>';
    if(selTeam)h+='<div class="cup-vs" style="justify-content:flex-start">'+crest(selTeam)+'<div style="min-width:0"><div class="cup-nm2">'+escH(tName(selTeam))+'</div><div class="cup-t">'+escH('تقييم')+' '+(+selTeam.R||0)+'</div></div></div>';
    return h;
  }
  function render(){
    if(!state){view='setup';}
    $('cupTitle').textContent='مباراة الكأس';
    $('cupSub').textContent=view==='setup'?'بطولة خروج مغلوب':(state?tName(state.team)+' · '+(state.size===16?'16 فريق':'8 فرق'):'');
    $('cupNew').style.display=(view==='bracket'||state)?'':'none';
    if(view==='setup'){
      $('cupMain').innerHTML=setupHTML();
      $('cupSide').innerHTML=setupSideHTML();
      wireSetup();
    }else{
      $('cupMain').innerHTML=brkHTML();
      $('cupSide').innerHTML=sideHTML();
      wireBracket();
    }
  }
  function wireSetup(){
    var lg=$('cupLeagues'),tm=$('cupTeams'),sz=$('cupSize'),go=$('cupGo');
    if(lg)lg.onclick=function(e){
      var b=e.target&&e.target.closest?e.target.closest('button[data-cc]'):null;if(!b)return;
      selCC=b.dataset.cc;selTeam=null;render();
    };
    if(tm)tm.onclick=function(e){
      var b=e.target&&e.target.closest?e.target.closest('button[data-i]'):null;if(!b)return;
      var t=qtClubs(selCC)[+b.dataset.i];if(!t)return;
      selTeam=teamOf(t);
      try{SFX.init();}catch(_){}
      render();
    };
    if(sz)sz.onclick=function(e){
      var b=e.target&&e.target.closest?e.target.closest('button[data-n]'):null;if(!b)return;
      size=+b.dataset.n===16?16:8;
      try{localStorage.setItem(SIZE_KEY,String(size));}catch(_){}
      render();
    };
    if(go)go.onclick=function(){
      if(!selTeam){toastMsg('اختار فريق الأول');return;}
      build();
      if(!state)return;
      view='bracket';render();
      try{SFX.init();}catch(_){}
    };
  }
  function wireBracket(){
    var p=$('cupPlay'),a=$('cupAgain');
    if(p)p.onclick=startMatch;
    if(a)a.onclick=function(){
      if(state&&state.status==='active'){armNew();return;}
      drop();selTeam=null;view='setup';render();
    };
  }

  /* ---------- بدء الماتش ---------- */
  function startMatch(){
    if(!state||state.status!=='active'||App.match)return;
    var fx=myFx();if(!fx||!fx.h||!fx.a)return;
    var me=mySide(fx)==='h'?fx.h:fx.a,op=mySide(fx)==='h'?fx.a:fx.h;
    var A=teamOf(me),B=teamOf(op);
    A.nm=qtNmOf(A);B.nm=qtNmOf(B);
    pending={fx:fx,me:mySide(fx),round:roundName(curRound().length)};
    /* نفس مسار المباراة السريعة: نفس الإعداد والتشكيلات والملعب والكاميرا */
    if(typeof window.qtStart!=='function'){toastMsg('تعذر بدء المباراة. حاول مرة أخرى');pending=null;return;}
    try{
      QT.A=A;QT.B=B;QT.presub=[];QT.presubAway=[];QT._squadCache={};
      window.__MN_MODE='cup';window.qtStart();
    }catch(err){
      pending=null;window.__MN_QUICK_STARTING=false;
      try{console.error('cup match start failed',err);}catch(e){}
      toastMsg('تعذر بدء المباراة. حاول مرة أخرى');
      return;
    }
    var m=App.match;
    if(!m){pending=null;toastMsg('تعذر بدء المباراة. حاول مرة أخرى');return;}
    m.onEnd=cupEnd;m.needWin=true;m.comp='مباراة الكأس · '+pending.round;
    try{
      var ct=$('compTag'),ic=$('inComp');
      if(ct)ct.textContent=m.comp;if(ic)ic.textContent=m.comp;
    }catch(e){}
    try{SFX.init();}catch(e){}
  }
  function cupEnd(r){
    try{App.match=null;}catch(e){}
    try{Comm.stop();SFX.rain(false);}catch(e){}
    var p=pending;pending=null;
    if(!state||!p||!r)return;
    var fx=p.fx;
    var my=r.score?+r.score[0]:0,op=r.score?+r.score[1]:0;
    var pens=r.pso&&r.pso.length?[+r.pso[0],+r.pso[1]]:null;
    var win=pens?(pens[0]>pens[1]):(my>op);
    if(p.me==='h'){fx.hs=my;fx.as=op;fx.pens=pens;}
    else{fx.hs=op;fx.as=my;fx.pens=pens?[pens[1],pens[0]]:null;}
    fx.winner=win?p.me:(p.me==='h'?'a':'h');
    state.log=state.log||[];
    state.log.push({round:p.round,win:win,me:my,op:op,pens:pens,opp:tName(p.me==='h'?fx.a:fx.h)});
    /* باقي ماتشات الدور */
    var rd=curRound(),i;
    for(i=0;i<rd.length;i++){
      if(rd[i]===fx||rd[i].winner)continue;
      var s2=simFx(rd[i].h,rd[i].a);
      rd[i].hs=s2.hs;rd[i].as=s2.as;rd[i].pens=s2.pens;rd[i].winner=s2.winner;
    }
    var isFinal=rd.length===1;
    if(!win){state.status='out';}
    else if(isFinal){state.status='won';}
    else{
      var nx=state.rounds[state.ri+1],ok=true;
      if(!nx)ok=false;
      else{
        for(i=0;i<nx.length;i++){
          var a=fxWinner(rd[2*i]),b=fxWinner(rd[2*i+1]);
          if(!a||!b){ok=false;break;}
          nx[i].h=a;nx[i].a=b;
        }
      }
      if(ok)state.ri++;else state.status='won';
    }
    save();
    view='bracket';
    try{render();show('cup');document.body.classList.add('pes-menu');}catch(e){}
  }

  /* ---------- فتح الشاشة ---------- */
  function openCup(){
    if(App&&App.match)return;
    try{SFX.init();}catch(e){}
    if(!state)state=load();
    if(!state){
      try{var s0=+localStorage.getItem(SIZE_KEY);if(s0===8||s0===16)size=s0;}catch(e){}
      view='setup';
    }else{
      view='bracket';
    }
    render();
    show('cup');
    document.body.classList.add('pes-menu');
  }
  function armNew(){
    if(armT&&Date.now()-armT<3000){
      armT=0;drop();selTeam=null;view='setup';render();
      toastMsg('بطولة جديدة');
      return;
    }
    armT=Date.now();
    toastMsg('دوس تاني عشان تبدأ بطولة جديدة');
    setTimeout(function(){armT=0;},3200);
  }

  /* ---------- الأزرار ---------- */
  (function(){
    var b=$('mCup');
    if(b){var nb=b.cloneNode(true);b.parentNode.replaceChild(nb,b);nb.addEventListener('click',function(e){if(e&&e.preventDefault)e.preventDefault();openCup();});}
    var back=$('cupBack');
    if(back)back.addEventListener('click',function(){try{show('classic');}catch(e){}});
    var nw=$('cupNew');
    if(nw)nw.addEventListener('click',function(){
      if(state&&state.status==='active'){armNew();return;}
      drop();selTeam=null;view='setup';render();
    });
  })();

  state=load();
  try{window.openCup=openCup;window.CUP={get state(){return state;},reset:function(){drop();selTeam=null;view='setup';}};}catch(e){}
})();
