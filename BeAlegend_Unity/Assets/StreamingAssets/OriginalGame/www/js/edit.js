/* كن أسطورة — شاشة «تعديل»: تغيير أسماء الفرق واللاعبين وتقييم الفريق
   ملف مستقل بالكامل: بيبني شاشة scr-edit لوحده، وكل الستايل جوه نفس الملف.
   التعديلات بتتحفظ في localStorage بمفتاح mn-edit-v1 — مفتاح لوحده، مش جوه حفظ
   المسيرة (masiret-*) ومش مكتوبة على بيانات اللعبة الأصلية (الملفات زي ما هي).
   التطبيق: بنعمل نسخة من أصل بيانات REAL وقت الفتح، وبعدين بنكتب التعديل فوقها
   في الذاكرة بس، فبيبان في الماتش السريع والكأس وقوايم الفرق كلها. */
(function(){
  'use strict';
  if(typeof REAL==='undefined'||typeof REALIDX==='undefined'||typeof qtLeagues!=='function')return;
  var $=function(id){return document.getElementById(id);};
  var KEY='mn-edit-v1',VER=1;
  var escH=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var cl=function(v,a,b){return v<a?a:v>b?b:v;};
  var DB={v:VER,teams:{}},ORIG={},ALIAS={},NUM={};
  var cc=null,selKey=null,find='',dirty=false,saveT=0;

  /* ---------- ترجمة النصوص ---------- */
  try{if(window.I18N&&I18N.add)I18N.add({
    'الفرق واللاعبين':'Teams & players','اختار دوري وفريق عشان تعدّل اسمه وتقييمه ولاعيبه.':'Pick a league and a team to edit its name, rating and players.',
    'اسم الفريق':'Team name','التقييم':'Rating','اللاعبين':'Players','الاسم':'Name','الرقم':'Number',
    'رجوع لأصل الفريق':'Reset this team','رجوع للأصل':'Reset all','كل التعديلات رجعت لأصلها':'All edits reset',
    'رجعت لأصل الفريق':'Team reset','التعديلات بتتحفظ لوحدها':'Edits save by themselves',
    'مفيش تعديلات':'No edits','معدّل':'Edited','دوّر على فريق':'Search a team',
    'الاسم ده مستخدم في فريق تاني':'That name is used by another team',
    'اكتب اسم على الأقل حرفين':'Type at least two letters','الرقم من 1 لـ 99':'Number 1 to 99',
    'التعديل بيظهر في الماتش السريع والكأس وقوايم الفرق':'Your edits show in Quick Match, the Cup and the team lists',
    'الرقم الفاضي = رقم اللعبة الأصلي':'Empty number = the game default','تعديل':'Edit',
    'رجوع':'Back','دوري':'League','فريق':'team','فرق':'teams','مفيش فرق بالاسم ده':'No team with that name',
    'التقييم من 40 لـ 99':'Rating 40 to 99'
  });}catch(e){}

  /* ---------- نسخة من أصل البيانات (في الذاكرة بس) ---------- */
  function snap(){
    var ccs=qtLeagues(),i,j,cc2,list,row,idx;
    for(i=0;i<ccs.length;i++){
      cc2=ccs[i];list=REAL[cc2]||[];
      for(j=0;j<list.length;j++){
        row=list[j];if(!row||!row[0])continue;
        var k=cc2+'|'+row[0];
        if(ORIG[k])continue;
        idx=REALIDX[row[0]]||null;
        ORIG[k]={cc:cc2,row:row,name:row[0],R:+row[1]||70,short:row[6]||'',
          kit:[row[2]||'#888',row[3]||'#888',row[4]||'#888'],
          stars:idx&&idx.stars?idx.stars.map(function(s){return {n:s.n,r:s.r,ov:s.ov};}):null};
      }
    }
  }
  function restoreTeam(k){
    var o=ORIG[k];if(!o)return;
    var r=o.row;
    r[0]=o.name;r[1]=o.R;r[2]=o.kit[0];r[3]=o.kit[1];r[4]=o.kit[2];r[6]=o.short;
    var idx=REALIDX[o.name];
    if(idx){
      idx.R=o.R;idx.short=o.short;
      if(o.stars)idx.stars=o.stars.map(function(s){return {n:s.n,r:s.r,ov:s.ov};});
    }
    for(var a in ALIAS){if(ALIAS[a]===k){try{if(idx&&REALIDX[a]===idx)delete REALIDX[a];}catch(e){}delete ALIAS[a];}}
  }
  function applyTeam(k){
    var o=ORIG[k],e=DB.teams[k];
    if(!o)return;
    restoreTeam(k);
    if(!e)return;
    var r=o.row,nm=String(e.name==null?'':e.name).trim()||o.name;
    r[0]=nm;
    r[1]=e.R==null?o.R:cl(+e.R,40,99);
    r[6]=String(e.short==null?'':e.short).trim()||(nm===o.name?o.short:(typeof realShort==='function'?realShort(nm):nm.slice(0,9)));
    var idx=REALIDX[o.name];
    if(idx){
      idx.R=r[1];idx.short=r[6];
      if(nm!==o.name){REALIDX[nm]=idx;ALIAS[nm]=k;}
      if(idx.stars&&e.pl)idx.stars.forEach(function(s){var p=e.pl[s.n];if(p&&p.n&&String(p.n).trim())s.n=String(p.n).trim();});
    }
  }
  function rebuildNums(){
    NUM={};
    for(var k in DB.teams){
      var e=DB.teams[k],o=ORIG[k];
      if(!e||!o||!e.pl)continue;
      var tn=o.row[0];
      for(var pn in e.pl){
        var p=e.pl[pn];
        if(!p)continue;
        var nm=(p.n&&String(p.n).trim())||pn,v=+p.num;
        if(v>=1&&v<=99)NUM[tn+'|'+nm]=Math.round(v);
      }
    }
  }
  function applyAll(){
    for(var k in DB.teams)applyTeam(k);
    rebuildNums();
  }
  /* ---------- الحفظ ---------- */
  function loadDB(){
    try{
      var d=JSON.parse(localStorage.getItem(KEY)||'null');
      if(!d||typeof d!=='object'||!d.teams||d.v!==VER)return;
      DB.teams=d.teams;
    }catch(e){}
  }
  function saveDB(){
    try{
      if(!DB||!DB.teams)return;
      DB.v=VER;
      if(!Object.keys(DB.teams).length)localStorage.removeItem(KEY);
      else localStorage.setItem(KEY,JSON.stringify(DB));
    }catch(e){}
  }

  /* ---------- ستايل الشاشة ---------- */
  var CSS=[
   '#scr-edit .edbody{flex:1;display:flex;gap:12px;min-height:0}',
   '#scr-edit .ed-pick{width:min(330px,32vw);flex:none;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden}',
   '#scr-edit .ed-main{flex:1;min-width:0;display:flex;flex-direction:column;min-height:0}',
   '#scr-edit .ed-league{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:0 0 7px;flex:none;touch-action:pan-x}',
   '#scr-edit .ed-league button{flex:none;min-height:30px;padding:0 12px;border:0;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04));color:var(--txt);font-weight:700;font-size:clamp(11px,2.2vh,13px);font-family:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}',
   '#scr-edit .ed-league button.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
   '#scr-edit .ed-find{flex:none}',
   '#scr-edit .ed-find input{width:100%;box-sizing:border-box;min-height:36px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);color:var(--txt);font-family:inherit;font-size:13px;padding:0 11px;outline:none;user-select:text;-webkit-user-select:text}',
   '#scr-edit .ed-find input:focus{border-color:var(--acc)}',
   '#scr-edit .ed-teams{flex:1;overflow:auto;display:flex;flex-direction:column;gap:6px;min-height:0;touch-action:pan-y}',
   '#scr-edit .ed-tm{display:flex;align-items:center;gap:8px;padding:5px 9px;border:0;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.03));box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);color:var(--txt);font-weight:700;font-size:clamp(11px,2.2vh,13px);font-family:inherit;text-align:start;min-height:40px;flex:none}',
   '#scr-edit .ed-tm.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
   '#scr-edit .ed-tm .ed-tmn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
   '#scr-edit .ed-tm b{font-size:clamp(10px,2vh,12px);opacity:.75;flex:none;font-variant-numeric:tabular-nums}',
   '#scr-edit .ed-tm.on b{opacity:.9}',
   '#scr-edit .ed-tm .crest{width:22px;height:22px;font-size:9px;flex:none}',
   '#scr-edit .ed-tm .ed-dot{width:6px;height:6px;flex:none;border-radius:50%;background:var(--acc);box-shadow:0 0 7px rgba(244,189,50,.9)}',
   '#scr-edit .ed-tm.on .ed-dot{background:#08110a;box-shadow:none}',
   '#scr-edit .ed-card{flex:1;display:flex;flex-direction:column;gap:9px;min-height:0}',
   '#scr-edit .ed-head{display:flex;align-items:center;gap:11px;flex:none}',
   '#scr-edit .ed-head .crest{width:clamp(34px,8vh,46px);height:clamp(34px,8vh,46px);font-size:11px;flex:none}',
   '#scr-edit .ed-hinfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}',
   '#scr-edit .ed-lbl{font-size:clamp(10px,2.1vh,12px);font-weight:800;color:var(--mut);letter-spacing:.3px}',
   '#scr-edit .ed-in{min-height:40px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);color:var(--txt);font-family:inherit;font-weight:800;font-size:clamp(14px,3vh,18px);padding:0 11px;outline:none;user-select:text;-webkit-user-select:text;width:100%;box-sizing:border-box}',
   '#scr-edit .ed-in:focus{border-color:var(--acc);background:rgba(255,255,255,.10)}',
   '#scr-edit .ed-rate{flex:none;display:flex;flex-direction:column;gap:3px;align-items:center}',
   '#scr-edit .ed-ratebox{display:flex;align-items:center;gap:2px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);padding:2px}',
   '#scr-edit .ed-ratebox button{width:32px;min-height:32px;border:0;cursor:pointer;background:rgba(255,255,255,.10);color:var(--txt);font-family:inherit;font-size:19px;font-weight:800;line-height:1}',
   '#scr-edit .ed-ratebox button:active{background:var(--acc);color:#08110a}',
   '#scr-edit .ed-ratebox b{min-width:38px;text-align:center;font-size:clamp(16px,3.4vh,20px);font-variant-numeric:tabular-nums}',
   '#scr-edit .ed-plhead{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;border-top:1px solid rgba(255,255,255,.10);padding-top:7px}',
   '#scr-edit .ed-ph{font-weight:800;font-size:clamp(12px,2.5vh,15px)}',
   '#scr-edit .ed-note{font-size:clamp(9px,1.9vh,11px);color:var(--mut)}',
   '#scr-edit .ed-pls{flex:1;overflow:auto;display:flex;flex-direction:column;gap:4px;min-height:0;touch-action:pan-y;padding-inline-end:2px}',
   '#scr-edit .ed-pl{display:flex;align-items:center;gap:6px;flex:none}',
   '#scr-edit .ed-pos{width:30px;flex:none;text-align:center;font-size:10px;font-weight:800;color:var(--mut);background:rgba(255,255,255,.07);min-height:32px;display:flex;align-items:center;justify-content:center}',
   '#scr-edit .ed-pl input{min-height:32px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.13);color:var(--txt);font-family:inherit;font-size:clamp(11px,2.3vh,13px);font-weight:700;padding:0 8px;outline:none;user-select:text;-webkit-user-select:text;box-sizing:border-box;min-width:0}',
   '#scr-edit .ed-pl input:focus{border-color:var(--acc);background:rgba(255,255,255,.10)}',
   '#scr-edit .ed-pl .ed-pn{flex:1}',
   '#scr-edit .ed-pl .ed-pnum{width:52px;flex:none;text-align:center;font-variant-numeric:tabular-nums}',
   '#scr-edit .ed-pl input::placeholder{color:rgba(255,255,255,.28);font-weight:400}',
   '#scr-edit .ed-foot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid rgba(255,255,255,.10);padding-top:8px}',
   '#scr-edit .ed-empty{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--mut);font-size:clamp(12px,2.6vh,15px);padding:18px}'
  ].join('\n');
  (function(){var s=document.createElement('style');s.id='edcss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);})();

  /* ---------- الشاشة ---------- */
  (function(){
    var sec=document.createElement('section');
    sec.className='screen';sec.id='scr-edit';
    sec.innerHTML=
      '<div class="topbar"><div><h2 class="ttl">تعديل</h2><div class="sub">الفرق واللاعبين</div></div>'+
        '<div class="row"><button class="btn ghost sm" id="edAllReset" type="button">رجوع للأصل</button><button class="btn ghost sm" id="edBack" type="button">رجوع</button></div></div>'+
      '<div class="edbody"><div class="ed-pick panel">'+
        '<div class="ed-league" id="edLeagues"></div>'+
        '<div class="ed-find"><input id="edFind" type="text" placeholder="دوّر على فريق" autocomplete="off"></div>'+
        '<div class="ed-teams" id="edTeams"></div></div>'+
      '<div class="ed-main" id="edMain"></div></div>';
    document.body.appendChild(sec);
  })();

  /* ---------- أدوات ---------- */
  function toastMsg(m){try{if(typeof toast==='function')toast(m);}catch(e){}}
  function rowOf(k){var o=ORIG[k];return o?o.row:null;}
  function curName(k){var r=rowOf(k);return r?String(r[0]):'';}
  function teamObj(k){
    var r=rowOf(k);
    return r?{name:r[0],short:r[6]||'',kitArr:[r[2],r[3],r[4]],R:+r[1]||70}:null;
  }
  function crest(k){try{return crestHTML(teamObj(k),'s')||'';}catch(e){return '';} }
  function keysOf(cc2){
    var out=[];
    for(var k in ORIG)if(ORIG[k].cc===cc2)out.push(k);
    out.sort(function(a,b){var ra=rowOf(a),rb=rowOf(b);return (+rb[1]||0)-(+ra[1]||0);});
    return out;
  }
  function isEdited(k){return !!DB.teams[k];}
  function editedCount(){return Object.keys(DB.teams).length;}
  function defNums(k){
    var out={};
    try{
      var nm=curName(k);
      var sq=typeof qtSquadFor==='function'?qtSquadFor(nm):null;
      if(!sq)return out;
      var xi=pickXI(sq,'433').xi;
      for(var i=0;i<xi.length&&i<NUMS.length;i++)if(xi[i]&&xi[i].n!=null)out[xi[i].n]=NUMS[i];
    }catch(e){}
    return out;
  }
  function plRows(k){
    var o=ORIG[k],e=DB.teams[k]||{},idx=REALIDX[curName(k)],stars=(idx&&idx.stars)||o.stars||[],dn=defNums(k),out=[];
    for(var i=0;i<stars.length;i++){
      var on=o.stars&&o.stars[i]?o.stars[i].n:String(stars[i].n);
      var ed=e.pl&&e.pl[on]?e.pl[on]:null;
      out.push({o:on,n:(ed&&ed.n)||String(stars[i].n),role:stars[i].r||'',ov:stars[i].ov,
        num:ed&&ed.num?ed.num:(dn[String(stars[i].n)]||''),defNum:dn[String(stars[i].n)]||''});
    }
    return out;
  }

  /* ---------- الرسم ---------- */
  function leagueHTML(){
    var lg=qtLeagues(),i,h='';
    if(!cc||lg.indexOf(cc)<0)cc=lg[0];
    for(i=0;i<lg.length;i++){
      var nm=(typeof LG_TITLE!=='undefined'&&LG_TITLE[lg[i]])||lg[i];
      h+='<button type="button" data-cc="'+lg[i]+'"'+(lg[i]===cc?' class="on"':'')+'>'+escH(nm)+'</button>';
    }
    return h;
  }
  function listHTML(){
    var ks=keysOf(cc),q=String(find||'').trim(),i,h='';
    if(q)ks=ks.filter(function(k){return curName(k).indexOf(q)>=0;});
    if(!ks.length)return '<div class="ed-note" style="padding:10px 4px">'+escH('مفيش فرق بالاسم ده')+'</div>';
    for(i=0;i<ks.length;i++){
      var k=ks[i],on=k===selKey;
      h+='<button type="button" class="ed-tm'+(on?' on':'')+'" data-k="'+escH(k)+'">'+crest(k)+
         '<span class="ed-tmn">'+escH(curName(k))+'</span>'+(isEdited(k)?'<i class="ed-dot"></i>':'')+
         '<b>'+(+rowOf(k)[1]||0)+'</b></button>';
    }
    return h;
  }
  function editorHTML(){
    if(!selKey||!ORIG[selKey])return '<div class="ed-empty panel">'+escH('اختار دوري وفريق عشان تعدّل اسمه وتقييمه ولاعيبه.')+'</div>';
    var r=rowOf(selKey),rows=plRows(selKey),i,h='';
    h+='<div class="ed-card panel">';
    h+='<div class="ed-head">'+crest(selKey)+
       '<div class="ed-hinfo"><label class="ed-lbl" for="edName">'+escH('اسم الفريق')+'</label>'+
       '<input class="ed-in" id="edName" type="text" maxlength="28" autocomplete="off" value="'+escH(String(r[0]))+'"></div>'+
       '<div class="ed-rate"><div class="ed-lbl">'+escH('التقييم')+'</div><div class="ed-ratebox">'+
       '<button type="button" data-d="-1" aria-label="-">−</button><b id="edR">'+(+r[1]||0)+'</b><button type="button" data-d="1" aria-label="+">+</button></div></div></div>';
    h+='<div class="ed-plhead"><span class="ed-ph">'+escH('اللاعبين')+' <span class="ed-note">('+rows.length+')</span></span>'+
       '<span class="ed-note">'+escH('الرقم الفاضي = رقم اللعبة الأصلي')+'</span></div>';
    h+='<div class="ed-pls" id="edPls">';
    for(i=0;i<rows.length;i++){
      var p=rows[i];
      h+='<div class="ed-pl" data-o="'+escH(p.o)+'"><span class="ed-pos">'+escH(p.role||'')+'</span>'+
         '<input class="ed-pn" type="text" data-f="n" maxlength="22" autocomplete="off" placeholder="'+escH('الاسم')+'" value="'+escH(p.n)+'">'+
         '<input class="ed-pnum" type="text" data-f="num" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="'+escH(String(p.defNum||''))+'" value="'+escH(p.num?String(p.num):'')+'"></div>';
    }
    h+='</div>';
    h+='<div class="ed-foot"><button class="btn ghost sm" id="edTeamReset" type="button">'+escH('رجوع لأصل الفريق')+'</button>'+
       '<span class="ed-note" id="edStat">'+escH(isEdited(selKey)?'معدّل':'مفيش تعديلات')+'</span></div>';
    h+='</div>';
    return h;
  }
  function renderList(){
    var el=$('edLeagues'),tl=$('edTeams');
    if(el)el.innerHTML=leagueHTML();
    if(tl)tl.innerHTML=listHTML();
  }
  function renderEditor(){
    var m=$('edMain');if(!m)return;
    m.innerHTML=editorHTML();
    var st=$('edStat');
    if(st)st.textContent=isEdited(selKey)?('معدّل'+(editedCount()>1?' · '+editedCount()+' فرق':'')):'مفيش تعديلات';
  }
  function renderAll(){renderList();renderEditor();}

  /* ---------- تعديل الموديل ---------- */
  function cleanTeam(k){
    var e=DB.teams[k];if(!e)return;
    var has=false,o=ORIG[k];
    if(e.name!=null&&String(e.name).trim()&&String(e.name).trim()!==o.name)has=true;
    if(e.R!=null&&+e.R!==o.R)has=true;
    if(e.pl&&Object.keys(e.pl).length)has=true;
    if(!has)delete DB.teams[k];
  }
  function setPlayer(k,origName,f,v){
    var e=DB.teams[k]||(DB.teams[k]={}),pl=e.pl||(e.pl={}),cur=pl[origName]||{};
    if(f==='num'){
      var n=String(v==null?'':v).replace(/[^0-9]/g,'').slice(0,2);
      if(n==='')delete cur.num;else cur.num=cl(+n,1,99);
    }else{
      var nm=String(v==null?'':v).trim();
      if(!nm||nm===origName)delete cur.n;else cur.n=nm;
    }
    if(!cur.n&&(cur.num==null||cur.num===''))delete pl[origName];else pl[origName]=cur;
    if(!Object.keys(pl).length)delete e.pl;
    cleanTeam(k);
  }
  function setName(k,v){
    var nm=String(v==null?'':v).replace(/\s+/g,' ').trim(),o=ORIG[k];
    if(nm.length<2){toastMsg('اكتب اسم على الأقل حرفين');return false;}
    for(var kk in ORIG){
      if(kk===k)continue;
      if(curName(kk)===nm){toastMsg('الاسم ده مستخدم في فريق تاني');return false;}
    }
    var own=REALIDX[o.name];
    if(REALIDX[nm]&&REALIDX[nm]!==own){toastMsg('الاسم ده مستخدم في فريق تاني');return false;}
    var e=DB.teams[k]||(DB.teams[k]={});
    if(nm===o.name)delete e.name;else e.name=nm;
    cleanTeam(k);
    return true;
  }
  function setRating(k,v){
    var o=ORIG[k],r=cl(Math.round(+v||o.R),40,99),e=DB.teams[k]||(DB.teams[k]={});
    if(r===o.R)delete e.R;else e.R=r;
    cleanTeam(k);
    return r;
  }
  /* ---------- الحفظ الفوري ---------- */
  function commit(){
    if(!selKey)return;
    applyTeam(selKey);rebuildNums();saveDB();
    try{if(typeof QT!=='undefined'&&QT._squadCache)QT._squadCache={};}catch(e){}
    renderList();
    var r=rowOf(selKey),rr=$('edR');
    if(rr&&r)rr.textContent=+r[1]||0;
    var st=$('edStat');
    if(st)st.textContent=isEdited(selKey)?('معدّل'+(editedCount()>1?' · '+editedCount()+' فرق':'')):'مفيش تعديلات';
    var cr=document.querySelector('#edMain .ed-head .crest');
    if(cr)cr.outerHTML=crest(selKey);
  }
  function scheduleSave(){clearTimeout(saveT);saveT=setTimeout(commit,700);}

  /* ---------- الأحداث ---------- */
  function wire(){
    var lg=$('edLeagues'),tl=$('edTeams'),fd=$('edFind'),mn=$('edMain');
    if(lg)lg.onclick=function(e){
      var b=e.target&&e.target.closest?e.target.closest('button[data-cc]'):null;if(!b)return;
      commit();cc=b.dataset.cc;find='';if(fd)fd.value='';
      var ks=keysOf(cc);selKey=ks.length?ks[0]:null;
      renderAll();
    };
    if(tl)tl.onclick=function(e){
      var b=e.target&&e.target.closest?e.target.closest('button[data-k]'):null;if(!b)return;
      var k=b.dataset.k;if(k===selKey)return;
      commit();selKey=k;renderList();renderEditor();
      try{SFX.init();}catch(_){}
    };
    if(fd)fd.oninput=function(){find=fd.value||'';renderList();};
    if(mn){
      mn.addEventListener('input',function(e){
        var t=e.target;if(!t||!t.dataset||!t.dataset.f)return;
        var rowEl=t.closest?t.closest('.ed-pl'):null;if(!rowEl)return;
        if(t.dataset.f==='num')t.value=String(t.value||'').replace(/[^0-9]/g,'').slice(0,2);
        setPlayer(selKey,rowEl.dataset.o,t.dataset.f,t.value);
        scheduleSave();
      });
      mn.addEventListener('change',function(e){
        var t=e.target;if(!t)return;
        if(t.id==='edName'){
          if(!setName(selKey,t.value)){t.value=curName(selKey);return;}
          commit();return;
        }
        if(t.dataset&&t.dataset.f){commit();}
      });
      mn.addEventListener('click',function(e){
        var t=e.target;if(!t)return;
        var d=t.closest?t.closest('button[data-d]'):null;
        if(d){
          var r=setRating(selKey,(+($('edR')&&$('edR').textContent)||0)+(+d.dataset.d));
          if($('edR'))$('edR').textContent=r;
          commit();
          try{SFX.init();}catch(_){}
          return;
        }
        if(t.id==='edTeamReset'){
          if(!selKey)return;
          delete DB.teams[selKey];
          applyTeam(selKey);rebuildNums();saveDB();renderAll();
          toastMsg('رجعت لأصل الفريق');
        }
      });
    }
    var back=$('edBack');
    if(back)back.onclick=function(){commit();try{show('title');}catch(e){}};
    var all=$('edAllReset');
    if(all)all.onclick=function(){
      var ks=Object.keys(DB.teams);
      if(!ks.length){toastMsg('مفيش تعديلات');return;}
      if(all._arm&&Date.now()-all._arm<3200){
        all._arm=0;DB.teams={};
        ks.forEach(function(k){restoreTeam(k);});
        rebuildNums();saveDB();renderAll();
        toastMsg('كل التعديلات رجعت لأصلها');
        return;
      }
      all._arm=Date.now();
      toastMsg('دوس تاني عشان ترجّع كل التعديلات');
      setTimeout(function(){all._arm=0;},3400);
    };
  }

  /* ---------- فتح الشاشة ---------- */
  function openEdit(){
    if(window.App&&App.match)return;
    try{SFX.init();}catch(e){}
    var lgs=qtLeagues();
    if(!cc||lgs.indexOf(cc)<0)cc=lgs[0];
    if(!selKey||!ORIG[selKey]){var ks=keysOf(cc);selKey=ks.length?ks[0]:null;}
    renderAll();
    try{show('edit');}catch(e){}
    document.body.classList.add('pes-menu');
  }

  /* ---------- أرقام اللاعبين في الماتش ---------- */
  function applyNums(m){
    if(!m||!m.t)return;
    for(var i=0;i<m.t.length;i++){
      var t=m.t[i];if(!t||!t.pl)continue;
      var tn=String(t.name||'');
      for(var j=0;j<t.pl.length;j++){
        var p=t.pl[j],v=NUM[tn+'|'+p.name];
        if(v)p.num=v;
      }
    }
  }
  (function(){
    var bm=window.beginMatch;
    if(typeof bm!=='function')return;
    window.beginMatch=function(m){
      try{applyNums(m);}catch(e){}
      return bm.apply(this,arguments);
    };
  })();

  /* ---------- الأزرار ---------- */
  (function(){
    var b=$('mEdit');
    if(b){var nb=b.cloneNode(true);b.parentNode.replaceChild(nb,b);nb.addEventListener('click',function(e){if(e&&e.preventDefault)e.preventDefault();openEdit();});}
  })();

  /* ---------- التشغيل ---------- */
  loadDB();snap();applyAll();wire();
  try{window.EDIT={open:openEdit,get db(){return DB;},get orig(){return ORIG;},apply:applyAll,reload:function(){loadDB();applyAll();renderAll();}};}catch(e){}
})();
