/* كن أسطورة — اختيار فريقين مستقلين، كل طرف له الدوري والقائمة والتمرير الخاص به. */
(function(){
  'use strict';
  if(typeof QT==='undefined'||typeof qtClubs!=='function'||typeof qtLeagues!=='function')return;
  var $=function(id){return document.getElementById(id);};
  var esc2=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  try{if(window.I18N&&I18N.add)I18N.add({
    'اختيار المواجهة':'Choose Matchup','اختار الفريقين وابدأ المباراة':'Choose both teams and start the match','اختيار الفريق':'Choose Team',
    'اختار الدوري لعرض أنديته':'Choose a league to view its clubs','ابحث عن نادي...':'Search for a club...','مفيش نتائج مطابقة':'No matching results',
    'جرّب اسم نادي تاني':'Try another club name','تقييم القوة':'Team rating','اختار فريقك':'Choose your team','اختار الخصم':'Choose opponent',
    'اضغط لتغيير الاختيار لاحقًا':'Tap to change your selection later','اضغط لتغيير الفريق':'Tap to change team','تغيير':'Change',
    'صاحب الأرض':'HOME','الضيف':'AWAY','لم يتم الاختيار':'Not selected','تم الاختيار':'Selected','خطة اللعب':'Formation',
    'ابدأ المباراة':'Start Match','التشكيلة':'Lineup','الأندية':'Clubs','المنتخبات':'National Teams','كل القارات':'All Regions',
    'منتخب وطني':'National team','النادي':'Club','البطولة المختارة':'Selected competition','المنطقة المختارة':'Selected region',
    'الدوري الإنجليزي الممتاز':'English Premier League','الدوري الإسباني':'Spanish League','الدوري الإيطالي':'Italian League',
    'الدوري الألماني':'German League','الدوري الفرنسي':'French League','الدوري البرتغالي':'Portuguese League',
    'الدوري الهولندي':'Dutch League','الدوري التركي':'Turkish League','الدوري المصري':'Egyptian League',
    'الدوري السعودي':'Saudi League','الدوري المغربي':'Moroccan League','الدوري الجزائري':'Algerian League',
    'الدوري التونسي':'Tunisian League','دوري المحترفين الإماراتي':'UAE Pro League','دوري نجوم قطر':'Qatar Stars League',
    'اختيار المضيف':'Choose home team','اختيار الضيف':'Choose away team','اختار الدوري':'Choose league'
  });}catch(e){}
  var REG=[['all','كل القارات'],['eu','أوروبا'],['af','أفريقيا'],['as','آسيا'],['am','الأمريكتان']];
  var LEAGUE_NAMES={EN:'الدوري الإنجليزي الممتاز',ES:'الدوري الإسباني',IT:'الدوري الإيطالي',DE:'الدوري الألماني',FR:'الدوري الفرنسي',PT:'الدوري البرتغالي',NL:'الدوري الهولندي',TR:'الدوري التركي',EG:'الدوري المصري',SA:'الدوري السعودي',MA:'الدوري المغربي',DZ:'الدوري الجزائري',TN:'الدوري التونسي',AE:'دوري المحترفين الإماراتي',QA:'دوري نجوم قطر',JO:'الدوري الأردني',IQ:'الدوري العراقي',SD:'الدوري السوداني',SY:'الدوري السوري',LB:'الدوري اللبناني',KW:'الدوري الكويتي',BH:'الدوري البحريني',OM:'الدوري العماني',PS:'الدوري الفلسطيني',YE:'الدوري اليمني',LY:'الدوري الليبي',MR:'الدوري الموريتاني',BR:'الدوري البرازيلي',AR:'الدوري الأرجنتيني',US:'الدوري الأمريكي'};
  function leagueName(cc){return LEAGUE_NAMES[cc]||(CBY[cc]?'دوري '+CBY[cc].n:'الدوري');}
  function regOf(cc){var c=CBY[cc],k=c&&c.cont;return(k==='sa'||k==='na')?'am':(k||'as');}
  function natList(rg){
    return Object.keys(CBY).filter(function(cc){return rg==='all'||regOf(cc)===rg;}).map(function(cc){
      return{name:'منتخب '+CBY[cc].n,short:CBY[cc].n,kitArr:natKit(cc),R:natR(cc),cc:cc,nat:true};
    }).sort(function(a,b){return b.R-a.R;});
  }
  function key(t){return t?(t.nat?'n:'+t.cc:'c:'+t.name):'';}
  function badge(t){
    if(t.nat)return '<span class="qflag">'+flagHTML(t.cc)+'</span>';
    var svg='';try{if(typeof crestSVG==='function'&&t&&t.name)svg=crestSVG(t.name)||'';}catch(e){}
    if(svg)return '<span class="qcr qcr-safe" aria-label="شعار '+esc2(t.name)+'">'+svg+'</span>';
    try{return crestHTML(t,'qcr qcr-safe')||'<span class="qcr qcr-safe qcr-fallback">'+esc2((t.short||t.name||'').slice(0,3))+'</span>';}catch(e){return '<span class="qcr qcr-safe qcr-fallback">'+esc2((t.short||t.name||'').slice(0,3))+'</span>'; }
  }
  function leagueFor(t){return t.nat?'منتخب وطني':'الفريق';}
  var FIRST=(qtLeagues()[0]||'EN');
  QT.tab='club';QT.reg='all';QT.A=QT.A||null;QT.B=QT.B||null;QT._list=[];QT._visibleList=[];QT.dropOpen=false;QT.search='';
  QT.stage='teams';
  QT.sides={home:{tab:'club',cc:FIRST,reg:'all',search:'',list:[],visible:[],index:0},away:{tab:'club',cc:FIRST,reg:'all',search:'',list:[],visible:[],index:0}};

  var PREF_KEY='mn-quickmatch-prefs-v1',PREF_VERSION=20;
  var PREF_DEFAULT={
    ball:'classic',stadium:'grand',weather:'clear',grass:'broadcast',timeOfDay:'day',homeFormation:'433',awayFormation:'433',formation:'433',homeTactic:'star',homeTacticMode:'fixed',
    kitSide:'home',kits:{home:'home',away:'away'},kitColors:{home:{},away:{}},
    match:{halfLen:120,diff:0,intro:1,replay:1,cmode:1,sound:1,crowd:1,offside:'on'},
    camera:{cam:0,camH:0,camZ:15,camTrack:0},
    done:{ball:false,stadium:false,formation:false,settings:false,kits:false,camera:false}
  };
  function safeObj(v,fallback){return v&&typeof v==='object'?v:fallback;}
  function readPrefs(){
    try{
      var saved=JSON.parse(localStorage.getItem(PREF_KEY)||'null')||{};
      var appS=(typeof App!=='undefined'&&App.settings)?App.settings:{};
      var savedVersion=+saved.version;var knownVersion=[10,11,12,13,14,15,16,17,18,19,20].indexOf(savedVersion)>=0;var done=knownVersion?Object.assign({},PREF_DEFAULT.done,safeObj(saved.done,{})):Object.assign({},PREF_DEFAULT.done);if(savedVersion<15){done.kits=false;done.formation=false;}if(savedVersion<18)done.camera=false;if(savedVersion<19)done.settings=false;delete done.system;
      var kits=Object.assign({},PREF_DEFAULT.kits,safeObj(saved.kits,{}));
      var kitColors=Object.assign({home:{},away:{}},safeObj(saved.kitColors,{}));kitColors.home=safeObj(kitColors.home,{});kitColors.away=safeObj(kitColors.away,{});
      if(['home','away','third'].indexOf(kits.home)<0)kits.home='home';
      if(['home','away','third'].indexOf(kits.away)<0)kits.away='away';
      var match=Object.assign({},PREF_DEFAULT.match,{
        halfLen:+appS.halfLen||120,diff:appS.diff==null?0:+appS.diff,intro:appS.intro==null?1:+appS.intro,
        replay:appS.replay==null?1:+appS.replay,cmode:+appS.cmode||1,sound:appS.sound==null?1:+appS.sound,
        crowd:appS.crowd==null?1:+appS.crowd,offside:(function(){try{return localStorage.getItem('masiret-offside')==='off'?'off':'on';}catch(_){return'on';}})()
      },safeObj(saved.match,{}));
      var camera=Object.assign({},PREF_DEFAULT.camera,{cam:+appS.cam||0,camH:+appS.camH||0,camZ:appS.camZ==null?15:+appS.camZ,camTrack:appS.camTrack==null?0:+appS.camTrack},safeObj(saved.camera,{}));camera.cam=Math.max(0,Math.min(4,+camera.cam||0));camera.camH=Math.max(-6,Math.min(10,+camera.camH||0));camera.camZ=Math.max(-20,Math.min(30,camera.camZ==null?15:+camera.camZ));camera.camTrack=Math.max(0,Math.min(2,+camera.camTrack||0));
      var hf=saved.homeFormation||saved.formation||'433',af=saved.awayFormation||'433';
      return{
        ball:['classic','ocean','gold','blaze','night'].indexOf(saved.ball)>=0?saved.ball:'classic',
        stadium:['grand','classic','bowl','small','modern'].indexOf(saved.stadium)>=0?saved.stadium:'grand',
        weather:['clear','rain'].indexOf(saved.weather)>=0?saved.weather:'clear',
        grass:['broadcast','wide','checker','natural'].indexOf(saved.grass)>=0?saved.grass:'broadcast',
        timeOfDay:['day','dusk','night'].indexOf(saved.timeOfDay)>=0?saved.timeOfDay:'day',
        homeFormation:['433','442','352','4231'].indexOf(hf)>=0?hf:'433',
        awayFormation:['433','442','352','4231'].indexOf(af)>=0?af:'433',
        formation:['433','442','352','4231'].indexOf(hf)>=0?hf:'433',
        homeTactic:(typeof TACTICS!=='undefined'&&TACTICS[saved.homeTactic])?saved.homeTactic:'star',
        homeTacticMode:saved.homeTacticMode==='adaptive'?'adaptive':'fixed',
        version:PREF_VERSION,kitSide:saved.kitSide==='away'?'away':'home',kits:kits,kitColors:kitColors,match:match,camera:camera,done:done
      };
    }catch(e){return JSON.parse(JSON.stringify(PREF_DEFAULT));}
  }
  QT.preMatch=readPrefs();QT.form=QT.preMatch.homeFormation||QT.preMatch.formation||'433';QT.activePref='stadium';
  /* v16 team-authority contract: local quick match owns HOME; AI owns AWAY. Online can later assign each side to a peer without sharing edit rights. */
  QT.teamAuthority={schemaVersion:1,mode:'local-ai',localSide:'home',sides:{home:{controller:'local',editable:true},away:{controller:'ai',editable:false}}};
  window.qtCanEditTeam=function(side,session){side=side==='away'?'away':'home';if(session&&session.mode==='online'){var owner=session.owners&&session.owners[side];return !!(session.localPeerId&&owner&&owner===session.localPeerId);}return side==='home';};
  window.MN_BALL_STYLE=QT.preMatch.ball;
  try{if(typeof App!=='undefined'&&App.settings){App.settings.stad=({grand:1,classic:2,bowl:3,small:4,modern:5})[QT.preMatch.stadium]||1;window.STAD_KIND=QT.preMatch.stadium;window.MN_GRASS_STYLE=QT.preMatch.grass||'broadcast';window.MN_WET_PITCH=QT.preMatch.weather==='rain';}}catch(e){}
  function savePrefs(){try{QT.preMatch.version=PREF_VERSION;localStorage.setItem(PREF_KEY,JSON.stringify(QT.preMatch));}catch(e){} }
  function closeSquadPanel(){var panel=$('qtSquadPanel');if(panel){panel.innerHTML='';panel.style.display='none';}}
  function escAttr(v){return esc2(v).replace(/`/g,'&#96;');}
  function ballStyle(id){
    if(['classic','ocean','gold','blaze','night'].indexOf(id)<0)id='classic';
    QT.preMatch.ball=id;window.MN_BALL_STYLE=id;
    try{if(typeof R3!=='undefined'&&R3&&typeof R3.setBallStyle==='function')R3.setBallStyle(id);}catch(e){console.warn('quick ball preview',e);}
    savePrefs();
  }
  var STADIUM_APP_VALUE={grand:1,classic:2,bowl:3,small:4,modern:5};
  function applyPitchSurface(){
    window.MN_GRASS_STYLE=QT.preMatch.grass||'broadcast';
    window.MN_WET_PITCH=QT.preMatch.weather==='rain';
    try{if(typeof R3!=='undefined'&&R3&&typeof R3.setPitchSurface==='function')R3.setPitchSurface(window.MN_GRASS_STYLE,window.MN_WET_PITCH);}catch(e){console.warn('pitch surface preview',e);}
  }
  function setStadiumChoice(id){
    if(['grand','classic','bowl','small','modern'].indexOf(id)<0)id='grand';
    QT.preMatch.stadium=id;window.STAD_KIND=id;
    try{if(typeof App!=='undefined'&&App.settings){App.settings.stad=STADIUM_APP_VALUE[id];if(typeof store==='function')store();}}catch(e){console.warn('stadium setting',e);}
    applyPitchSurface();
    try{if(typeof R3!=='undefined'&&R3&&typeof R3.setStadium==='function')R3.setStadium(id);if(typeof R3!=='undefined'&&R3&&typeof R3.setPitchSurface==='function')R3.setPitchSurface(window.MN_GRASS_STYLE,window.MN_WET_PITCH);}catch(e){console.warn('stadium preview',e);}
    savePrefs();
  }
  var PREF_SECTIONS=[
    {id:'kits',title:'الأطقم',desc:'اختيار أطقم الفريقين'},
    {id:'formation',title:'خطة اللعب',desc:'التشكيل الأساسي والبدلاء'},
    {id:'stadium',title:'الملعب',desc:'الاستاد والعشب والطقس ووقت المباراة'},
    {id:'ball',title:'الكرة',desc:'اختيار شكل الكرة'},
    {id:'settings',title:'الإعدادات',desc:'مدة المباراة والصعوبة والتحكم والقواعد والصوت'},
    {id:'camera',title:'الكاميرا',desc:'زاوية التصوير وتتبع اللعب'}
  ];
  function allPrefsDone(){return PREF_SECTIONS.every(function(x){return !!QT.preMatch.done[x.id];});}
  function renderPreMenu(){
    var categoryHost=$('qtPreCategories');
    if(categoryHost){PREF_SECTIONS.forEach(function(x){var item=categoryHost.querySelector('[data-qt-section="'+x.id+'"]');if(item)categoryHost.appendChild(item);});}
    var lineupFooter=$('qtLineupBack')&&$('qtLineupBack').parentNode;var lineupActions=lineupFooter&&lineupFooter.querySelector('.qt-actions');var kickoff=$('qtGo');if(kickoff&&lineupActions&&kickoff.parentNode!==lineupActions)lineupActions.appendChild(kickoff);
    var teamsFooter=$('qtTeamsFooter'),topBack=$('qtBack');if(teamsFooter&&topBack&&topBack.parentNode!==teamsFooter)teamsFooter.insertBefore(topBack,teamsFooter.firstChild);
    var count=PREF_SECTIONS.filter(function(x){return !!QT.preMatch.done[x.id];}).length;
    var progress=$('qtPreProgress');if(progress)progress.textContent=count+' / 6 مكتمل';
    PREF_SECTIONS.forEach(function(x){
      var status=$('qtStatus'+x.id.charAt(0).toUpperCase()+x.id.slice(1));
      if(status)status.textContent=QT.preMatch.done[x.id]?'تم ✓':'ابدأ';
      var card=document.querySelector('[data-qt-section="'+x.id+'"]');
      if(card){card.classList.toggle('done',!!QT.preMatch.done[x.id]);card.classList.toggle('active',x.id===(QT.activePref||'stadium'));}
    });
    var go=$('qtGo'),note=$('qtPreLockNote');
    if(go){go.disabled=!(QT.A&&QT.B);go.setAttribute('aria-disabled',QT.A&&QT.B?'false':'true');go.classList.toggle('off',!(QT.A&&QT.B));}
    if(note)note.textContent='الإعدادات الافتراضية جاهزة. تقدر تبدأ المباراة فورًا أو تغيّر أي إعداد اختياريًا.';
    var ko=$('qtKickoffStatus');if(ko)ko.textContent=(QT.A&&QT.B)?'جاهز للعب ✓':'اختار الفريقين';
  }
  function ballOptionsHTML(){
    var arr=[['classic','الكلاسيكية','أبيض وأسود'],['ocean','المحيط','أزرق وأبيض'],['gold','الذهبية','ذهبي وكحلي'],['blaze','الحرارية','برتقالي وفحمي'],['night','الليلية','أسود وسماوي']];
    return arr.map(function(b){var selected=QT.preMatch.ball===b[0];return '<button type="button" class="qt-ball-option '+(selected?'selected':'')+'" data-ball="'+b[0]+'" aria-pressed="'+(selected?'true':'false')+'"><span class="qt-ball-sphere qt-ball-'+b[0]+'"></span><b>'+b[1]+'</b><small>'+b[2]+'</small><span class="qt-ball-check">'+(selected?'✓ مختارة':'اختيار')+'</span></button>';}).join('');
  }
  function stadiumArtSVG(id){
    var base='<defs><linearGradient id="sgbg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1d3446"/><stop offset="1" stop-color="#09131d"/></linearGradient><linearGradient id="sgfield" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4b9b50"/><stop offset="1" stop-color="#14572f"/></linearGradient><linearGradient id="sgroof" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#aebfc7" stop-opacity=".9"/><stop offset="1" stop-color="#4d6877" stop-opacity=".72"/></linearGradient></defs><rect width="220" height="118" rx="10" fill="url(#sgbg)"/>';
    var field='<path d="M57 69 L163 69 L195 111 L25 111Z" fill="url(#sgfield)" stroke="#d8eee0" stroke-width="1.2"/><path d="M110 69 L110 111 M57 69 L163 69 M25 111 L195 111" stroke="#e9f4e9" stroke-opacity=".8" stroke-width="1" fill="none"/><path d="M84 69 L136 69 L149 86 L71 86Z" fill="none" stroke="#e9f4e9" stroke-opacity=".8"/><circle cx="110" cy="89" r="7" fill="none" stroke="#e9f4e9" stroke-opacity=".8"/><path d="M101 111 L101 103 L119 103 L119 111" fill="none" stroke="#fff" stroke-opacity=".8"/>';
    var art={
      grand:'<path d="M12 62 Q26 17 110 14 Q194 17 208 62 L195 79 Q110 46 25 79Z" fill="#4e6676" stroke="#d1dce0" stroke-opacity=".65" stroke-width="2"/><path d="M24 57 Q110 26 196 57 M29 65 Q110 38 191 65 M35 73 Q110 49 185 73" fill="none" stroke="#c3d1d5" stroke-opacity=".62" stroke-width="3"/><path d="M30 51 Q110 4 190 51" fill="none" stroke="url(#sgroof)" stroke-width="7"/><path d="M20 45 L20 12 M200 45 L200 12" stroke="#a9bec7" stroke-width="3"/><path d="M15 12 L25 12 M195 12 L205 12" stroke="#f2d98b" stroke-width="5"/>',
      modern:'<path d="M8 58 Q20 8 110 8 Q200 8 212 58 L201 78 Q110 48 19 78Z" fill="#315362" stroke="#82c7cc" stroke-width="2.2"/><path d="M13 48 Q110 -2 207 48" fill="none" stroke="#e4f2f2" stroke-width="7"/><path d="M20 61 Q110 28 200 61 M25 70 Q110 42 195 70" fill="none" stroke="#6fc3bd" stroke-width="3"/><path d="M25 49 L25 77 M55 35 L55 73 M85 27 L85 70 M135 27 L135 70 M165 35 L165 73 M195 49 L195 77" stroke="#9dc7c9" stroke-opacity=".55" stroke-width="2"/><path d="M18 80 Q110 54 202 80" fill="none" stroke="#53e3d2" stroke-width="3"/>',
      classic:'<path d="M21 64 L21 42 Q50 21 109 23 Q168 21 199 42 L199 64 L188 78 Q110 54 32 78Z" fill="#6c6558" stroke="#d6c29b" stroke-width="2"/><path d="M19 42 L201 42 M28 52 L192 52 M34 63 L186 63" stroke="#d6c29b" stroke-opacity=".7" stroke-width="3"/><path d="M24 37 L196 37" stroke="#b3a07a" stroke-width="6"/><path d="M37 37 L37 70 M75 34 L75 63 M145 34 L145 63 M183 37 L183 70" stroke="#c7b58e" stroke-width="3"/><path d="M32 79 L188 79" stroke="#b66e36" stroke-width="3"/>',
      bowl:'<ellipse cx="110" cy="56" rx="101" ry="47" fill="#536774" stroke="#bacbd0" stroke-width="2"/><ellipse cx="110" cy="57" rx="87" ry="37" fill="#253d4b" stroke="#93a7ae" stroke-width="3"/><ellipse cx="110" cy="58" rx="74" ry="28" fill="#334b57" stroke="#7d939d" stroke-width="2"/><path d="M20 50 Q110 15 200 50 M25 60 Q110 32 195 60 M37 70 Q110 48 183 70" fill="none" stroke="#becbd0" stroke-opacity=".45" stroke-width="3"/><path d="M10 54 L26 76 M210 54 L194 76" stroke="#aebfc6" stroke-width="4"/>',
      small:'<path d="M20 69 Q35 43 110 40 Q185 43 200 69 L190 82 Q110 63 30 82Z" fill="#465b4b" stroke="#9caf9b" stroke-width="2"/><path d="M27 67 Q110 34 193 67" fill="none" stroke="#bec9b6" stroke-width="4"/><path d="M42 69 L42 82 M72 59 L72 77 M148 59 L148 77 M178 69 L178 82" stroke="#9eae99" stroke-width="2.5"/><path d="M33 52 L33 28 M187 52 L187 28" stroke="#84999a" stroke-width="3"/><path d="M27 28 L39 28 M181 28 L193 28" stroke="#f3e0a3" stroke-width="5"/>'
    };
    return '<svg viewBox="0 0 220 118" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+base+(art[id]||art.grand)+field+'</svg>';
  }
  function stadiumOptionsHTML(){
    var rows=[['grand','الاستاد الرئيسي','مدرجات رئيسية كاملة وسعة كبيرة','🏟️'],['modern','الاستاد الحديث','سقف محيطي زجاجي ومدرجات بطابقين','✨'],['classic','الاستاد الكلاسيكي','مدرجات تقليدية وسقف جانبي','🏛️'],['bowl','استاد الوعاء','مدرجات دائرية مفتوحة حول الملعب','⭕'],['small','الملعب الصغير','استاد محلي ومدرج منخفض ومظلة جانبية','⚽']];
    return rows.map(function(x){var on=QT.preMatch.stadium===x[0];return '<button type="button" class="qt-stadium-option '+(on?'selected':'')+'" data-stadium="'+x[0]+'" aria-pressed="'+(on?'true':'false')+'"><span class="qt-stadium-art qt-stadium-'+x[0]+'">'+stadiumArtSVG(x[0])+'</span><span class="qt-stadium-copy"><b>'+x[3]+' '+x[1]+'</b><small>'+x[2]+'</small></span><span class="qt-stadium-check">'+(on?'✓ مختار':'اختيار')+'</span></button>';}).join('');
  }
  function grassOptionsHTML(){
    var rows=[['broadcast','احترافي مخطط','خطوط قصّ واضحة مثل ملاعب البث'],['wide','خطوط عريضة','شرائط عشب واسعة وهادئة'],['checker','مربعات','نمط مربعات متناوب'],['natural','عشب طبيعي','تموجات طبيعية أقل وضوحًا']];
    return rows.map(function(x){var on=QT.preMatch.grass===x[0];return '<button type="button" class="qt-grass-option '+(on?'selected':'')+'" data-grass-style="'+x[0]+'" aria-pressed="'+(on?'true':'false')+'"><span class="qt-grass-swatch qt-grass-'+x[0]+'"></span><b>'+x[1]+'</b><small>'+x[2]+'</small><i>'+(on?'✓':'')+'</i></button>';}).join('');
  }
  function timeOfDayOptionsHTML(){
    var rows=[['day','النهار','إضاءة طبيعية','☀️'],['dusk','الغروب','ضوء ذهبي وظلال أطول','🌇'],['night','الليل','أجواء ليلية وكشافات الاستاد','🌙']];
    return rows.map(function(x){var on=QT.preMatch.timeOfDay===x[0];return '<button type="button" class="qt-time-option '+(on?'selected':'')+'" data-match-time="'+x[0]+'" aria-pressed="'+(on?'true':'false')+'"><span>'+x[3]+'</span><b>'+x[1]+'</b><small>'+x[2]+'</small><i>'+(on?'✓ مختار':'')+'</i></button>';}).join('');
  }
  function validHex(c){return /^#[0-9a-fA-F]{6}$/.test(String(c||''));}
  function kitBase(team){
    var raw=team&&team.kitArr?team.kitArr:['#343A40','#FFFFFF','#222222'];
    var b=raw.slice();
    try{if(typeof patKit==='function')b=patKit(b,team&&team.name)||b;}catch(e){}
    if(!validHex(b[0]))b[0]='#343A40';if(!validHex(b[1]))b[1]='#FFFFFF';if(!validHex(b[2]))b[2]='#222222';
    return b;
  }
  function kitFor(team,variant){
    var b=kitBase(team),out=b.slice(),main=b[0],accent=b[1];
    if(variant==='away'){
      var dark=(function(c){var n=parseInt(c.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,bl=n&255;return .299*r+.587*g+.114*bl>150?'#172333':c;})(main);
      out[0]='#F1F2EC';out[1]=dark;out[4]=dark;
    }else if(variant==='third'){
      out[0]='#172333';out[1]=validHex(accent)&&accent.toLowerCase()!=='#ffffff'?accent:'#E0B84F';out[4]=out[1];
    }
    return out;
  }
  function rgbDist(a,b){if(!validHex(a)||!validHex(b))return 999;var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return Math.sqrt(Math.pow(((x>>16)&255)-((y>>16)&255),2)+Math.pow(((x>>8)&255)-((y>>8)&255),2)+Math.pow((x&255)-(y&255),2));}
  function kitClashLocal(a,b){return rgbDist(a[0],b[0])<145||(rgbDist(a[0],b[1])<140&&rgbDist(a[1],b[0])<140);}
  function kitColorRecord(side,team,variant,create){
    side=side==='away'?'away':'home';variant=variant||'home';
    var all=QT.preMatch.kitColors||(QT.preMatch.kitColors={home:{},away:{}});
    if(!all[side])all[side]={};var id=key(team)||'unknown';
    if(!all[side][id]&&create)all[side][id]={};
    var record=all[side][id];if(!record)return null;
    if(!Array.isArray(record[variant])&&create)record[variant]=null;
    return record;
  }
  function kitForSide(side,team,variant){
    var base=kitBase(team),out=kitFor(team,variant||'home').slice(),rec=kitColorRecord(side,team,variant||'home',false),colors=rec&&rec[variant||'home'];
    /* Imported v15 sock customizations are intentionally ignored; sock color remains the team's base sock color. */
    if(Array.isArray(colors))for(var i=0;i<2;i++)if(validHex(colors[i]))out[i]=colors[i].toUpperCase();
    out[2]=validHex(base[2])?base[2]:'#222222';
    if(!validHex(out[0]))out[0]='#343A40';if(!validHex(out[1]))out[1]='#FFFFFF';
    return out;
  }
  function setKitColor(side,team,variant,index,color){
    if(!team||index<0||index>1||!validHex(color))return false;
    var rec=kitColorRecord(side,team,variant,true),arr=rec[variant];
    if(!Array.isArray(arr)){arr=kitFor(team,variant).slice(0,3);rec[variant]=arr;}
    arr[index]=color.toUpperCase();return true;
  }
  function clearKitColors(side,team,variant){var rec=kitColorRecord(side,team,variant,false);if(rec&&rec[variant])delete rec[variant];}
  function shirtHTML(kit){return '<span class="qt-shirt" style="--shirt-main:'+kit[0]+';--shirt-accent:'+(kit[4]||kit[1]||'#fff')+'"><i></i><b></b></span>';}
  function kitPlayerPreviewHTML(kit){
    return '<div class="qt-kit-player-preview" style="--kit-shirt:'+kit[0]+';--kit-shorts:'+kit[1]+';--kit-socks:'+kit[2]+';--kit-trim:'+(kit[4]||'#FFFFFF')+'"><svg viewBox="0 0 140 210" role="img" aria-label="معاينة لاعب بالطقم المختار"><ellipse cx="70" cy="198" rx="34" ry="6" fill="#000" opacity=".28"/><circle cx="70" cy="22" r="13" fill="#B9825F"/><path d="M61 35L79 35 83 44 57 44Z" fill="#B9825F"/><path d="M56 42L39 49 24 82 35 88 48 68 47 111 93 111 92 68 105 88 116 82 101 49 84 42 78 48 62 48Z" fill="var(--kit-shirt)" stroke="rgba(255,255,255,.24)" stroke-width="1.5"/><path d="M63 44L70 52 77 44" fill="none" stroke="var(--kit-trim)" stroke-width="3"/><path d="M48 73H92" stroke="var(--kit-trim)" stroke-width="3" opacity=".7"/><path d="M47 108L93 108 97 139 76 144 70 127 64 144 43 139Z" fill="var(--kit-shorts)" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><path d="M47 139L63 142 60 180 45 180 42 158Z M77 142L93 139 98 158 95 180 80 180Z" fill="var(--kit-socks)"/><path d="M42 178H61L63 188Q54 194 37 189L35 185Z M79 178H97L105 185 102 190Q85 194 77 188Z" fill="#171A20"/><path d="M70 54V107" stroke="var(--kit-trim)" stroke-width="2" opacity=".55"/></svg></div>';
  }
  function kitColorControlsHTML(kit){
    var fields=[['0','القميص','لون الجزء العلوي'],['1','الشورت','لون الشورت']];
    return '<div class="qt-kit-color-editor"><header><b>تعديل ألوان الطقم</b><small>القميص والشورت فقط؛ الجوارب ثابتة بلون الفريق الأصلي</small></header><div class="qt-kit-color-fields">'+fields.map(function(f){var idx=+f[0];return '<label class="qt-kit-color-field"><span><b>'+f[1]+'</b><small>'+f[2]+'</small></span><input type="color" data-kit-color="'+f[0]+'" value="'+kit[idx]+'" aria-label="لون '+f[1]+'"><code data-kit-hex="'+f[0]+'">'+kit[idx]+'</code></label>';}).join('')+'</div><div class="qt-kit-socks-fixed"><i style="background:'+kit[2]+'"></i><span>الجوارب ثابتة · لا تتغير مع تعديل ألوان الطقم</span></div><button type="button" class="qt-kit-reset" id="qtKitReset">إرجاع ألوان هذا الطقم للأصل</button></div>';
  }
  function kitOptionsHTML(side,team){
    var selected=QT.preMatch.kits[side]|| (side==='home'?'home':'away'),arr=[['home','الأساسي','ألوان الفريق الأصلية'],['away','الاحتياطي','اختيار بديل أفتح'],['third','الثالث','اختيار بديل داكن']];
    return arr.map(function(v){var k=kitForSide(side,team,v[0]),on=selected===v[0];return '<button type="button" class="qt-kit-option '+(on?'selected':'')+'" data-kit-variant="'+v[0]+'" aria-pressed="'+(on?'true':'false')+'">'+shirtHTML(k)+'<b>'+v[1]+'</b><small>'+v[2]+'</small><span>'+(on?'✓ مختار':'اختيار')+'</span></button>';}).join('');
  }
  function kitTeamName(team){return team?esc2(team.name):'—';}
  function renderKitsSection(){
    var side=QT.preMatch.kitSide==='away'?'away':'home',team=side==='home'?QT.A:QT.B,other=side==='home'?QT.B:QT.A;
    if(!team)return '<div class="qt-pref-placeholder"><b>اختار الفريقين أولًا</b></div>';
    var variant=QT.preMatch.kits[side]|| (side==='home'?'home':'away'),k=kitForSide(side,team,variant);
    var otherSide=side==='home'?'away':'home',otherVariant=QT.preMatch.kits[otherSide]||(otherSide==='home'?'home':'away');
    var clash=other?kitClashLocal(k,kitForSide(otherSide,other,otherVariant)):false;
    var variantName=({home:'الأساسي',away:'الاحتياطي',third:'الثالث'})[variant]||'الأساسي';
    return '<div class="qt-kit-head"><div>'+badge(team)+'<span><b>'+kitTeamName(team)+'</b><small>'+(side==='home'?'صاحب الأرض':'الضيف')+' · الطقم '+variantName+'</small></span></div><div class="qt-kit-team-tabs"><button type="button" data-kit-side="home" class="'+(side==='home'?'on':'')+'">المضيف</button><button type="button" data-kit-side="away" class="'+(side==='away'?'on':'')+'">الضيف</button></div></div>'+
      '<div class="qt-kit-preview qt-kit-preview-v2"><div class="qt-kit-player-column">'+kitPlayerPreviewHTML(k)+'<div class="qt-kit-preview-copy"><b>معاينة الطقم على اللاعب</b><small>المعاينة تتغير فورًا مع كل طقم</small><div class="qt-kit-color-dots"><i style="background:'+k[0]+'" data-kit-dot="0"></i><i style="background:'+k[1]+'" data-kit-dot="1"></i><i style="background:'+k[2]+'" data-kit-dot="2"></i></div></div></div><div class="qt-kit-cycle-column"><small>الطقم الحالي</small><b class="qt-kit-current-name">'+variantName+'</b><button type="button" class="qt-kit-cycle-button" data-kit-cycle="1">تغيير الطقم <span>↻</span></button><small class="qt-kit-cycle-help">تبديل مباشر بين الأساسي والاحتياطي والثالث</small></div></div>'+kitColorControlsHTML(k)+
      '<div class="qt-kit-status '+(clash?'warning':'')+'" id="qtKitStatus">'+(clash?'⚠ ألوان القميصين متقاربة. غيّر لون القميص أو اختار طقمًا آخر.':'✓ ألوان الفريقين واضحة ومختلفة.')+'</div>'+
      '<div class="qt-pref-actions"><small>التعديل محفوظ لكل فريق ولكل نوع طقم بشكل مستقل</small><button class="btn" type="button" id="qtKitsSave">حفظ الأطقم <span>✓</span></button></div>';
  }
  /* قوائم ثابتة للمباراة السريعة: نستخدم الأسماء الحقيقية عند توافرها، وإلا نولد قائمة محلية من مولد الأسماء نفسه. */
  QT._squadCache=QT._squadCache||{};
  function qtHash(text){var h=2166136261,s=String(text||'');for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function qtGeneratedSquad(team,existing){
    var roster=(existing||[]).slice(),used={};roster.forEach(function(p){used[String(p.n||'')]=true;});
    var country=(typeof CBY!=='undefined'&&CBY&&CBY[team.cc])||null;
    var style=(team.nm||(country&&country.nm)||'ar');
    var names=(typeof NM!=='undefined'&&NM&&NM[style])||NM.ar;
    var roles=['GK','GK','DF','DF','DF','DF','DF','MF','MF','MF','MF','FW','FW','FW','FW','MF'];
    var seed=qtHash((team.name||'Team')+'|'+(team.cc||''));
    for(var i=0;roster.length<16&&i<roles.length+24;i++){
      var role=roles[i%roles.length],fi=(seed+i*7+Math.floor(i/3)*3)%names.f.length,li=(seed*3+i*11+Math.floor(i/2)*5)%names.l.length;
      var nm=names.f[fi]+' '+names.l[li],tries=0;
      while(used[nm]&&tries<names.l.length){li=(li+1)%names.l.length;nm=names.f[fi]+' '+names.l[li];tries++;}
      if(used[nm])continue;used[nm]=true;
      var offset=((seed+i*13)%9)-4,ov=Math.max(48,Math.min(94,Math.round((+team.R||68)+offset+(role==='GK'?1:0))));
      var st=(typeof genStats==='function')?genStats(ov,role):{};
      roster.push({n:nm,r:role,ov:ov,age:24+(i%9),st:st,generated:true});
    }
    return roster;
  }
  function qtTeamSquad(team){
    if(!team)return null;
    var id=key(team),cache=QT._squadCache||(QT._squadCache={});
    if(cache[id])return cache[id];
    var real=null;try{if(typeof qtSquadFor==='function')real=qtSquadFor(team.name);}catch(e){}
    var roster=qtGeneratedSquad(team,real||[]);
    cache[id]=roster;return roster;
  }
  function qtTeamXI(team,form,swaps){
    var sq=qtTeamSquad(team);if(!sq||typeof pickXI!=='function')return null;
    var p=pickXI(sq,form||'433');
    (swaps||[]).forEach(function(sw){var i=p.xi.findIndex(function(x){return x&&x.n===sw.out;}),j=p.bench.findIndex(function(x){return x&&x.n===sw.in;});if(i>=0&&j>=0){var temp=p.xi[i];p.xi[i]=p.bench[j];p.bench[j]=temp;}});
    return p;
  }
  function qtKeepValidSwaps(team,form,swaps){
    var p=qtTeamXI(team,form,[]),kept=[];if(!p)return kept;
    (swaps||[]).forEach(function(sw){var i=p.xi.findIndex(function(x){return x&&x.n===sw.out;}),j=p.bench.findIndex(function(x){return x&&x.n===sw.in;});if(i>=0&&j>=0){kept.push(sw);var temp=p.xi[i];p.xi[i]=p.bench[j];p.bench[j]=temp;}});
    return kept;
  }
  var FORM_POS={
    '433':[[50,88],[18,69],[39,72],[61,72],[82,69],[31,49],[50,53],[69,49],[20,25],[50,20],[80,25]],
    '442':[[50,88],[18,69],[39,72],[61,72],[82,69],[18,48],[39,51],[61,51],[82,48],[35,23],[65,23]],
    '352':[[50,88],[28,68],[50,72],[72,68],[10,48],[30,50],[50,53],[70,50],[90,48],[35,23],[65,23]],
    '4231':[[50,88],[18,69],[39,72],[61,72],[82,69],[38,52],[62,52],[20,33],[50,34],[80,33],[50,16]]
  };
  function formationLabel(form){return '<bdi dir="ltr">'+(({'433':'4-3-3','442':'4-4-2','352':'3-5-2','4231':'4-2-3-1'})[form]||'4-3-3')+'</bdi>';}
  function formationRoleAt(form,index){
    var f=({'433':{DF:4,MF:3,FW:3},'442':{DF:4,MF:4,FW:2},'352':{DF:3,MF:5,FW:2},'4231':{DF:4,MF:5,FW:1}})[form]||{DF:4,MF:3,FW:3};
    if(index===0)return 'GK';if(index<=f.DF)return 'DF';if(index<=f.DF+f.MF)return 'MF';return 'FW';
  }
  function formationPitchHTML(form,players,opts){
    opts=opts||{};var pts=FORM_POS[form]||FORM_POS['433'];
    var arr=Array.isArray(players)?players:(players&&players.xi)||[];
    var flip=!!opts.flip;
    var nodes=pts.map(function(pos,i){
      var p=arr[i]||null,role=p&&p.r||formationRoleAt(form,i),name=p&&p.n?String(p.n):({GK:'حارس',DF:'مدافع',MF:'وسط',FW:'مهاجم'}[role]||'لاعب');
      var rating=p&&p.ov!=null?Math.round(+p.ov||0):'';
      var roleText=({GK:'حارس',DF:'دفاع',MF:'وسط',FW:'هجوم'})[role]||'لاعب';
      var y=flip?100-pos[1]:pos[1];
      return '<span class="qt-pitch-player-card '+(i===0?'gk':'')+(opts.readonly?' readonly':'')+'" style="left:'+pos[0]+'%;top:'+y+'%" title="'+escAttr(name)+' · '+roleText+(rating?' · '+rating:'')+'"><i>'+(i===0?'GK':roleText)+'</i><b>'+esc2(name)+'</b><small>'+(rating?'التقييم '+rating:roleText)+'</small></span>';
    }).join('');
    return '<div class="qt-formation-pitch '+(opts.readonly?'readonly':'')+'"><i class="qt-pitch-mid"></i><i class="qt-pitch-box"></i>'+nodes+'</div>';
  }
  /* v13: التعديل من الملعب مباشرة، والبدلاء في شريط أسفل ملعب فريق اللاعب. */
  function editableFormationPitchHTML(form,players,selectedName){
    var pts=FORM_POS[form]||FORM_POS['433'];
    var arr=Array.isArray(players)?players:(players&&players.xi)||[];
    var nodes=pts.map(function(pos,i){
      var p=arr[i]||null,role=p&&p.r||formationRoleAt(form,i);
      var name=p&&p.n?String(p.n):({GK:'حارس',DF:'مدافع',MF:'وسط',FW:'مهاجم'}[role]||'لاعب');
      var rating=p&&p.ov!=null?Math.round(+p.ov||0):'';
      var roleText=({GK:'حارس',DF:'دفاع',MF:'وسط',FW:'هجوم'})[role]||'لاعب';
      var chosen=selectedName&&String(selectedName)===name;
      return '<button type="button" draggable="true" class="qt-pitch-player-card qt-inline-starter '+(i===0?'gk ':'')+(chosen?'selected-out':'')+'" data-inline-starter="1" data-squad-name="'+escAttr(name)+'" style="left:'+pos[0]+'%;top:'+pos[1]+'%" aria-label="اختيار '+escAttr(name)+' للاستبدال" aria-pressed="'+(chosen?'true':'false')+'" title="اسحب اللاعب إلى أحد البدلاء أو اضغط عليه لتحديده"><i>'+(i===0?'GK':roleText)+'</i><b>'+esc2(name)+'</b><small>'+(rating?'التقييم '+rating:roleText)+'</small></button>';
    }).join('');
    return '<div class="qt-formation-pitch qt-editable-formation-pitch"><i class="qt-pitch-mid"></i><i class="qt-pitch-box"></i>'+nodes+'</div>';
  }
  function inlineBenchHTML(bench,selectedName){
    bench=Array.isArray(bench)?bench:[];
    var cards=bench.map(function(p){
      var name=String(p&&p.n||'لاعب'),ov=Math.round(+p.ov||0),role=({GK:'حارس',DF:'دفاع',MF:'وسط',FW:'هجوم'})[p&&p.r]||'لاعب';
      return '<button type="button" class="qt-inline-bench-player '+(selectedName?'ready':'')+'" data-inline-bench="1" data-squad-name="'+escAttr(name)+'" title="'+(selectedName?'استبدال '+escAttr(selectedName)+' باللاعب '+escAttr(name):'حدد لاعبًا من الملعب أولًا')+'"><span class="qt-inline-bench-rating">'+ov+'</span><b>'+esc2(name)+'</b><small>'+role+'</small><i>بديل</i></button>';
    }).join('');
    return '<section class="qt-inline-bench"><header><b>البدلاء</b><small>'+(selectedName?'اختر بديلًا لـ '+esc2(selectedName):'اضغط لاعبًا من الملعب ثم اختر بديله')+'</small><span>'+bench.length+'</span></header><div class="qt-inline-bench-grid">'+(cards||'<div class="qt-inline-bench-empty">لا يوجد بدلاء متاحون</div>')+'</div></section>';
  }
  function applyInlineSubstitution(outName,inName){
    if(!window.qtCanEditTeam('home')||!outName||!inName)return false;
    var current=typeof window.qtSubXi==='function'?window.qtSubXi():null;
    if(!current)return false;
    var isStarter=current.xi.some(function(p){return p&&String(p.n)===String(outName);});
    var isBench=current.bench.some(function(p){return p&&String(p.n)===String(inName);});
    if(!isStarter||!isBench)return false;
    QT.presub=QT.presub||[];
    QT.presub.push({out:String(outName),in:String(inName)});
    QT._inlineSelectedOut=null;
    QT.preMatch.done.formation=false;
    savePrefs();
    renderPrefSection();
    return true;
  }

  function formationOptionsHTML(form){
    var rows=[['433','4-3-3','متوازن هجوميًا'],['442','4-4-2','توازن بين الدفاع والهجوم'],['352','3-5-2','سيطرة أكبر في الوسط'],['4231','4-2-3-1','وسط مزدحم وصانع لعب']];
    return rows.map(function(x){return '<button type="button" class="qt-formation-option '+(form===x[0]?'selected':'')+'" data-form="'+x[0]+'"><b>'+x[1]+'</b><small>'+x[2]+'</small>'+(form===x[0]?'<span>✓</span>':'')+'</button>';}).join('');
  }
  function tacticalOptionsHTML(selected){
    return Object.keys(TACTICS).map(function(key){var t=TACTICS[key];return '<option value="'+key+'" '+(selected===key?'selected':'')+'>'+esc2(t.n)+'</option>';}).join('');
  }
  function tacticalModesHTML(mode){
    return '<div class="qt-tactic-modes" role="group" aria-label="طريقة تطبيق التكتيك">'+
      '<button type="button" data-home-tactic-mode="fixed" class="'+(mode==='fixed'?'selected':'')+'" aria-pressed="'+(mode==='fixed'?'true':'false')+'">التزم بالخطة</button>'+
      '<button type="button" data-home-tactic-mode="adaptive" class="'+(mode==='adaptive'?'selected':'')+'" aria-pressed="'+(mode==='adaptive'?'true':'false')+'">تكيّف حسب النتيجة</button></div>';
  }
  function settingOptionsHTML(title,key,value,options,hint){
    return '<div class="qt-pref-setting"><b>'+title+'</b>'+(hint?'<small class="qt-pref-setting-hint">'+hint+'</small>':'')+'<div class="qt-pref-choice-row" data-setting="'+key+'">'+options.map(function(o){var selected=String(value)===String(o[0]);return '<button type="button" data-value="'+o[0]+'" class="'+(selected?'selected':'')+'" aria-pressed="'+(selected?'true':'false')+'">'+o[1]+'</button>';}).join('')+'</div></div>';
  }
  function settingsGroupHTML(title,icon,desc,content){
    return '<section class="qt-settings-group"><header><span aria-hidden="true">'+icon+'</span><div><b>'+title+'</b><small>'+desc+'</small></div></header><div class="qt-settings-group-content">'+content+'</div></section>';
  }
  function offsideValue(){return QT.preMatch.match.offside==='off'?'off':'on';}
  function renderSettingsSection(){
    var m=QT.preMatch.match;
    var duration=Math.max(2,Math.round((+m.halfLen||120)*2/60));
    var difficulty=({ '-6':'سهل','0':'عادي','5':'صعب','10':'أسطوري'})[String(m.diff)]||'عادي';
    var control=+m.cmode===2?'الفريق كله':'اللاعب المحدد';
    return '<div class="qt-settings-intro"><b>إعدادات المباراة السريعة</b><small>كل الخيارات هنا تخص المباراة الودية الحالية، وتُطبّق بعد الحفظ. التصميم مناسب للهاتف بالعرض.</small><div class="qt-settings-summary"><span>⏱ '+duration+' دقائق للمباراة</span><span>⚡ '+difficulty+'</span><span>🎮 '+control+'</span></div></div><div class="qt-settings-grid">'+
      settingsGroupHTML('وقت ومستوى المباراة','⏱','مدة اللقاء وقوة المنافس',
        settingOptionsHTML('مدة المباراة كاملة','halfLen',m.halfLen,[[60,'2 دقيقة'],[120,'4 دقائق'],[180,'6 دقائق'],[300,'10 دقائق']],'المدة الإجمالية للشوطين')+
        settingOptionsHTML('مستوى الصعوبة','diff',m.diff,[[-6,'سهل'],[0,'عادي'],[5,'صعب'],[10,'أسطوري']],'يغيّر قرارات المنافس ودقة أدائه'))+
      settingsGroupHTML('التحكم وقواعد اللعب','🎮','طريقة التحكم وقانون التسلل',
        settingOptionsHTML('التحكم أثناء المباراة','cmode',m.cmode,[[1,'اللاعب المحدد'],[2,'الفريق كله']],'تقدر تغيّره لاحقًا من شاشة المباراة')+
        settingOptionsHTML('قانون التسلل','offside',offsideValue(),[['on','مفعّل'],['off','مقفول']]))+
      settingsGroupHTML('مشاهدة المباراة','🎬','المقدمة وإعادات الأهداف',
        settingOptionsHTML('مقدمة المباراة','intro',m.intro,[[1,'تشغيل'],[0,'إيقاف']])+
        settingOptionsHTML('إعادة الأهداف','replay',m.replay,[[1,'تشغيل'],[0,'إيقاف']]))+
      settingsGroupHTML('الصوت','🔊','تحكم مستقل في المؤثرات والجمهور',
        settingOptionsHTML('أصوات المباراة','sound',m.sound,[[1,'تشغيل'],[0,'إيقاف']])+
        settingOptionsHTML('صوت الجمهور','crowd',m.crowd,[[1,'تشغيل'],[0,'إيقاف']]))+
      '</div><div class="qt-settings-footer-note">تقدر تغيير الإعدادات العامة المتقدمة لاحقًا من قائمة الإعدادات الرئيسية. حفظ هذه الصفحة يجهّز إعدادات المباراة السريعة فقط.</div><div class="qt-pref-actions qt-settings-actions"><small>راجع الملخص أعلى الصفحة قبل بدء المباراة</small><button class="btn" type="button" id="qtSettingsSave">حفظ الإعدادات <span>✓</span></button></div>';
  }
  function cameraSketch(id){
    var eye={0:[44,3],1:[67,8],2:[44,0],3:[44,39],4:[8,6]}[id]||[44,3];
    var tx=id===3?44:(id===4?55:44),ty=id===3?18:25;
    return '<svg class="qt-camera-sketch" viewBox="0 0 88 44" aria-hidden="true"><rect x="3" y="12" width="82" height="29" rx="3"/><path d="M44 12v29M3 26.5h82M3 20h10v13H3M75 20h10v13H75"/><circle cx="44" cy="26.5" r="5"/><circle cx="44" cy="26.5" r=".8"/><path d="M'+eye[0]+' '+eye[1]+'L'+tx+' '+ty+'" class="qt-camera-ray"/><circle cx="'+eye[0]+'" cy="'+eye[1]+'" r="2.8" class="qt-camera-eye"/><circle cx="'+tx+'" cy="'+ty+'" r="1.8" class="qt-camera-target"/></svg>';
  }
  function renderCameraSection(){
    var c=QT.preMatch.camera;
    var cameras=[
      ['0','بث تلفزيوني','زاوية جانبية متوازنة'],
      ['1','قريبة','تفاصيل أكبر للاعبين'],
      ['2','واسعة','مساحة أكبر من الملعب'],
      ['3','خلف اللاعب','منظور اللاعب أثناء التحكم'],
      ['4','تكتيكية','زاوية عالية مائلة للمباراة']
    ];
    return '<div class="qt-camera-intro"><b>إخراج المباراة والكاميرا</b><small>اختار زاوية التصوير، وحدد ما الذي تتابعه الكاميرا، ثم اضبط الارتفاع والتقريب. كل الاختيارات تعمل بالعرض على الهاتف.</small></div>'+
      '<div class="qt-camera-modes" aria-label="زوايا الكاميرا">'+cameras.map(function(x){var id=+x[0];return '<button type="button" class="qt-camera-mode '+(Number(c.cam)===id?'selected':'')+'" data-cam="'+x[0]+'">'+cameraSketch(id)+'<b>'+x[1]+'</b><small>'+x[2]+'</small>'+(Number(c.cam)===id?'<i>✓</i>':'')+'</button>';}).join('')+'</div>'+
      '<section class="qt-camera-tracking"><header><b>سلوك التتبع أثناء اللعب</b><small>حدد نقطة تركيز الكاميرا أثناء اللعب المفتوح</small></header><div class="qt-camera-track-options">'+
        '<button type="button" data-camera-track="0" class="'+((+c.camTrack||0)===0?'selected':'')+'"><b>⚽ متابعة الكرة</b><small>الأولوية للكرة ومسار الهجمة</small></button>'+
        '<button type="button" data-camera-track="1" class="'+((+c.camTrack||0)===1?'selected':'')+'"><b>◎ متابعة اللعب</b><small>توازن بين الكرة ولاعبك</small></button>'+
        '<button type="button" data-camera-track="2" class="'+((+c.camTrack||0)===2?'selected':'')+'"><b>👤 متابعة لاعبك</b><small>يحافظ على اللاعب داخل الكادر</small></button>'+
      '</div></section>'+
      '<div class="qt-camera-sliders"><label>ارتفاع الكاميرا <b><span id="qtCamHVal">'+(+c.camH||0)+'</span> م</b><input type="range" id="qtCamH" min="-6" max="10" step="1" value="'+(+c.camH||0)+'"></label><label>التقريب / الزوم <b><span id="qtCamZVal">'+(c.camZ==null?15:+c.camZ)+'</span>%</b><input type="range" id="qtCamZ" min="-20" max="30" step="5" value="'+(c.camZ==null?15:+c.camZ)+'"></label></div>'+
      '<div class="qt-camera-note">الارتفاع والزوم يؤثران على زوايا البث الجانبي والواسع والتكتيكي. زاوية خلف اللاعب لها مسافة تصوير خاصة. الأجهزة التي تستخدم العرض الثنائي الأبعاد تحصل على نسخة مبسطة من الزوايا.</div>'+
      '<div class="qt-camera-reset-row"><button type="button" class="btn ghost sm" data-cam-reset>إرجاع الكاميرا للوضع الافتراضي</button></div>'+
      '<div class="qt-pref-actions"><small>التغييرات تُحفظ وتُطبّق على المباراة عند الضغط على حفظ</small><button class="btn" type="button" id="qtCameraSave">حفظ الكاميرا <span>✓</span></button></div>';
  }
  function applyMatchPrefs(){
    try{
      if(typeof App!=='undefined'&&App.settings){
        ['halfLen','diff','intro','replay','cmode','sound','crowd'].forEach(function(k){App.settings[k]=+QT.preMatch.match[k];});
        App.settings.cam=+QT.preMatch.camera.cam||0;App.settings.camH=+QT.preMatch.camera.camH||0;App.settings.camZ=QT.preMatch.camera.camZ==null?15:+QT.preMatch.camera.camZ;App.settings.camTrack=QT.preMatch.camera.camTrack==null?0:+QT.preMatch.camera.camTrack;
        App.settings.stad=STADIUM_APP_VALUE[QT.preMatch.stadium]||1;
      }
      try{localStorage.setItem('masiret-offside',offsideValue()==='off'?'off':'on');}catch(e){}
      window.__noOffside=offsideValue()==='off';
      if(typeof applyAudioSettings==='function')applyAudioSettings();
      if(typeof store==='function')store();
    }catch(e){console.warn('apply quick match settings',e);}
  }
  function markDone(id){
    QT.preMatch.done[id]=true;savePrefs();
    var index=PREF_SECTIONS.findIndex(function(x){return x.id===id;}),next=PREF_SECTIONS[index+1];
    if(next){openPrefSection(next.id);}else{closePrefSection();render();}
  }
  function renderPrefSection(){
    var body=$('qtPrefDynamic'),form=$('qtForm'),squad=$('qtFormationSquad');if(!body)return;
    var noScrollFormation=QT.section==='formation';
    var detailBody=$('qtPrefDetailBody'),lineupStage=$('qtLineupStage');
    body.classList.toggle('qt-formation-dynamic',noScrollFormation);
    if(detailBody)detailBody.classList.toggle('qt-formation-no-scroll',noScrollFormation);
    if(lineupStage)lineupStage.classList.toggle('qt-formation-no-scroll-stage',noScrollFormation);
    closeSquadPanel();if(form)form.hidden=true;if(squad)squad.hidden=true;
    var sec=PREF_SECTIONS.find(function(x){return x.id===QT.section;});if(!sec)return;
    var title=$('qtPrefDetailTitle'),desc=$('qtPrefDetailDesc'),step=$('qtPrefDetailStep');
    if(title)title.textContent=sec.title;if(desc)desc.textContent=sec.desc;if(step)step.textContent=('0'+(PREF_SECTIONS.indexOf(sec)+1)).slice(-2)+' / 06';
    if(QT.section==='stadium'){
      var sn=({grand:'الاستاد الرئيسي',modern:'الاستاد الحديث',classic:'الاستاد الكلاسيكي',bowl:'استاد الوعاء',small:'الملعب الصغير'})[QT.preMatch.stadium]||'الاستاد الرئيسي';
      body.innerHTML='<div class="qt-stadium-intro"><div><b>اختار تصميم الاستاد</b><small>خمسة تصاميم فعلية من محرك الملاعب، بينها استاد حديث جديد</small></div><span>'+esc2(sn)+'</span></div><div class="qt-stadium-grid" aria-label="اختيار الاستاد">'+stadiumOptionsHTML()+'</div>'+       '<section class="qt-pitch-design"><header><b>أرضية العشب</b><small>اختار شكل خطوط القصّ على أرضية الملعب</small></header><div class="qt-grass-grid">'+grassOptionsHTML()+'</div></section>'+       '<section class="qt-weather-panel"><header><b>أجواء المباراة والإضاءة</b><small>الأمطار تغيّر حركة الكرة وتظهر كمؤثر بصري، والوقت يغيّر إضاءة الاستاد</small></header><div class="qt-time-grid">'+timeOfDayOptionsHTML()+'</div><div class="qt-weather-select"><b>حالة الطقس</b><div><button type="button" data-weather="clear" class="'+(QT.preMatch.weather==='clear'?'selected':'')+'">☀️ صحو</button><button type="button" data-weather="rain" class="'+(QT.preMatch.weather==='rain'?'selected':'')+'">🌧️ أمطار</button></div><small>تأثير المطر على سطح اللعب وارتداد الكرة وحركة اللاعبين</small></div></section>'+       '<div class="qt-stadium-note">إضاءة الغروب والليل تظهر بأفضل صورة مع جودة رسوم متوسطة أو عالية. الاختيارات تُطبّق على المباراة السريعة.</div><div class="qt-pref-actions"><small>الاستاد والعشب والطقس ووقت المباراة محفوظة معًا</small><button class="btn" type="button" id="qtStadiumSave">حفظ إعدادات الملعب <span>✓</span></button></div>';
    }else if(QT.section==='ball'){
      var label=({classic:'الكرة الكلاسيكية',ocean:'كرة المحيط',gold:'الكرة الذهبية',blaze:'الكرة الحرارية',night:'كرة الليل'})[QT.preMatch.ball]||'الكرة الكلاسيكية';
      body.innerHTML='<div class="qt-ball-intro"><div><b>اختار تصميم الكرة</b><small>التغيير بيتطبق على خامة الكرة ثلاثية الأبعاد في المباراة</small></div><span class="qt-ball-selected-name">'+esc2(label)+'</span></div><div class="qt-ball-grid" aria-label="أنواع الكرة">'+ballOptionsHTML()+'</div><div class="qt-pref-actions"><small>اختيارك بيتحفظ على الجهاز بعد التأكيد</small><button class="btn" type="button" id="qtBallSave">حفظ الكرة والرجوع <span>✓</span></button></div>';
    }else if(QT.section==='kits'){
      body.innerHTML=renderKitsSection();
    }else if(QT.section==='formation'){
      var formNow=QT.preMatch.homeFormation||QT.preMatch.formation||'433';
      QT.form=formNow;QT.preMatch.formationSide='home';QT.squadSide='home';
      var squadTeam=QT.A,opponent=QT.B,opponentPlan=qtAiPlan(opponent,squadTeam),userXI=qtTeamXI(squadTeam,formNow,QT.presub||[]),opponentXI=qtTeamXI(opponent,opponentPlan.form,[]);
      var selectedOut=QT._inlineSelectedOut||null;
      var benchCount=userXI&&userXI.bench?userXI.bench.length:0;
      body.innerHTML='<div class="qt-formation-top"><div><b>خطة فريقك</b><small>'+esc2(squadTeam?squadTeam.name:'')+' · اختار اللاعب من مكانه في الملعب</small></div><span class="qt-ai-plan-badge">🤖 المنافس يديره AI</span></div>'+
       '<div class="qt-formation-match-preview qt-formation-match-preview-v13">'+
         '<section class="qt-plan-preview-card user"><header><div><b>فريقك · '+esc2(squadTeam?squadTeam.name:'')+'</b><small>'+formationLabel(formNow)+' · '+esc2((TACTICS[QT.preMatch.homeTactic]||TACTICS.star).n)+' · '+(userXI?userXI.xi.length:11)+' لاعبًا</small></div><span>قابل للتعديل</span></header>'+
           '<div class="qt-formation-visual qt-user-pitch-visual">'+(userXI?editableFormationPitchHTML(formNow,userXI,selectedOut):'<div class="qt-inline-bench-empty">تعذر تحميل التشكيلة</div>')+'</div>'+
           inlineBenchHTML(userXI?userXI.bench:[],selectedOut)+
         '</section>'+
         '<section class="qt-plan-preview-card ai"><header><div><b>المنافس · '+esc2(opponent?opponent.name:'')+'</b><small>'+formationLabel(opponentPlan.form)+' · '+esc2((TACTICS[opponentPlan.tac]||TACTICS.bal).n)+' · 11 لاعبًا</small></div><span>🤖 معاينة فقط</span></header>'+
           '<div class="qt-formation-visual qt-ai-pitch-visual">'+formationPitchHTML(opponentPlan.form,opponentXI,{readonly:true,flip:true})+'</div>'+
         '</section>'+
       '</div>'+
       '<div class="qt-formation-controls qt-formation-controls-v13"><div class="qt-formation-controls-head"><b>اختيار التشكيل والتكتيك</b><small>المحرك يوزّع اللاعبين حسب التشكيل وينفّذ أسلوب اللعب المختار</small></div><div class="qt-formation-options">'+formationOptionsHTML(formNow)+'</div>'+       '<div class="qt-tactic-panel"><label for="qtHomeTactic">نظام التكتيك</label><select id="qtHomeTactic">'+tacticalOptionsHTML(QT.preMatch.homeTactic)+'</select><small id="qtHomeTacticDesc">'+esc2((TACTICS[QT.preMatch.homeTactic]||TACTICS.star).d)+'</small>'+tacticalModesHTML(QT.preMatch.homeTacticMode||'fixed')+'</div></div>'+
       '<div class="qt-pref-actions qt-formation-save-v13"><button class="btn" type="button" id="qtFormationSave">حفظ الخطة <span>✓</span></button></div>';
      if(squad){squad.hidden=true;}
    }else if(QT.section==='settings'){
      body.innerHTML=renderSettingsSection();
    }else if(QT.section==='camera'){
      body.innerHTML=renderCameraSection();
    }
    /* Compact footer: previous + next(save). Keep the existing save control IDs
       so all validation and apply logic remains unchanged. */
    var action=body.querySelector('.qt-pref-actions');
    var saveButton=action&&action.querySelector('button');
    if(action&&saveButton){
      var oldHint=action.querySelector('small');if(oldHint)oldHint.remove();
      saveButton.innerHTML='التالي <span>←</span>';
      saveButton.classList.add('qt-pref-next-button');
      action.remove();
    }
    var nav=document.createElement('div');nav.className='qt-pref-bottom-nav';nav.innerHTML='<button type="button" class="btn ghost" id="qtPrefPrev">رجوع</button>';
    if(saveButton)nav.appendChild(saveButton);
    body.appendChild(nav);
    var sectionIndex=PREF_SECTIONS.findIndex(function(x){return x.id===QT.section;});
    if(saveButton&&sectionIndex===PREF_SECTIONS.length-1)saveButton.innerHTML='إنهاء <span>✓</span>';
  }
  function openPrefSection(id){
    if(!PREF_SECTIONS.some(function(x){return x.id===id;}))return;
    QT.section=id;QT.activePref=id;
    var menu=$('qtPreMenuView'),detail=$('qtPreDetailView');if(menu)menu.hidden=true;if(detail)detail.hidden=false;
    renderPrefSection();
  }
  function closePrefSection(){closeSquadPanel();QT._inlineSelectedOut=null;QT._inlineDragOut=null;QT.section=null;var menu=$('qtPreMenuView'),detail=$('qtPreDetailView');if(menu)menu.hidden=false;if(detail)detail.hidden=true;renderPreMenu();}

  function sideNodes(side){var p=side==='home'?'qtHome':'qtAway';return{prefix:p,panel:$(p+'Panel'),tabs:$(p+'Tabs'),leagues:$(p+'Leagues'),selected:$(side==='home'?'qtMy':'qtOp'),grid:$(p+'Grid')};}
  function pickCard(t,side){
    var home=side==='home',sideLabel=home?'صاحب الأرض':'الضيف';
    if(!t)return '<button type="button" class="qt-pick-card qt-pick-empty '+(home?'home':'away')+'" aria-label="اختيار '+(home?'فريقك':'الفريق المنافس')+'"><span class="qt-pick-top"><b>'+sideLabel+'</b><i>لم يتم الاختيار</i></span><span class="qt-pick-empty-core"><span class="qt-pick-plus">＋</span><span><strong>'+(home?'اختار فريقك':'اختار الخصم')+'</strong><small>اختار من القائمة بالأسفل</small></span></span></button>';
    return '<button type="button" class="qt-pick-card qt-pick-filled '+(home?'home':'away')+'" aria-label="تغيير '+esc2(t.name)+'"><span class="qt-pick-top"><b>'+sideLabel+'</b><i>تم الاختيار <span>✓</span></i></span><span class="qt-pick-filled-core"><span class="qt-pick-crest">'+badge(t)+'</span><span class="qt-pick-info"><strong>'+esc2(t.name)+'</strong><span class="qt-pick-rating"><b>'+esc2(t.R)+'</b><i>تقييم الفريق</i></span></span></span><span class="qt-pick-bottom"><span class="qt-pick-change">تغيير ↗</span></span></button>';
  }
  function renderPickers(){
    var a=$('qtMy'),b=$('qtOp');
    if(a){a.innerHTML=pickCard(QT.A,'home');a.classList.toggle('act',!QT.A);a.classList.toggle('has-team',!!QT.A);}
    if(b){b.innerHTML=pickCard(QT.B,'away');b.classList.toggle('act',!!QT.A&&!QT.B);b.classList.toggle('has-team',!!QT.B);}
    QT.my=QT.A?1:-1;QT.op=QT.B?1:-1;
    var lh=$('qtLineupHome'),la=$('qtLineupAway');
    if(lh)lh.innerHTML=pickCard(QT.A,'home');
    if(la)la.innerHTML=pickCard(QT.B,'away');
    if(lh)lh.classList.toggle('has-team',!!QT.A);
    if(la)la.classList.toggle('has-team',!!QT.B);
  }
  function teamCard(t,i,side){
    var own=side==='home'?QT.A:QT.B,other=side==='home'?QT.B:QT.A,k=key(t),state=key(own)===k?'sel':(key(other)===k?'opp':'');
    return '<button type="button" class="qc2 '+state+'" data-i="'+i+'" aria-pressed="'+(state==='sel'?'true':'false')+'"><span class="qt-club-mark">'+badge(t)+'</span><span class="qt-club-copy"><b>'+esc2(t.name)+'</b></span><span class="qt-club-rating"><b>'+esc2(t.R)+'</b><small>قوة</small></span><span class="qt-club-check">'+(state==='sel'?'✓':state==='opp'?'•':'＋')+'</span></button>';
  }
  function leagueData(side){
    var st=QT.sides[side],options,index,label,flag,meta;
    if(st.tab==='club'){
      options=qtLeagues();
      index=options.indexOf(st.cc);if(index<0)index=0;
      st.cc=options[index]||FIRST;
      label=leagueName(st.cc);flag=flagHTML(st.cc);meta=(REAL[st.cc]||[]).length+' فريق';
      st.list=qtClubs(st.cc);
    }else{
      options=REG;
      index=options.findIndex(function(r){return r[0]===st.reg;});if(index<0)index=0;
      st.reg=options[index][0];
      label=options[index][1];flag='<span class="qt-region-mark">◎</span>';meta=natList(st.reg).length+' منتخب';
      st.list=natList(st.reg);
    }
    return{options:options,index:index,total:options.length,label:label,flag:flag,meta:meta};
  }
  function renderLeagueControl(side,data){
    var n=sideNodes(side);if(!n.leagues)return;
    var previous=data.index>0,next=data.index<data.total-1;
    var smallLabel=QT.sides[side].tab==='club'?'الدوري المختار':'المنطقة المختارة';
    n.leagues.innerHTML=
      '<div class="qt-league-card">'+
        '<button type="button" class="qt-league-arrow prev" data-league-step="-1" aria-label="الدوري السابق" '+(previous?'':'disabled')+'>‹</button>'+
        '<div class="qt-league-card-center">'+
          '<div class="qt-league-card-top"><small>'+smallLabel+'</small><b>'+(data.index+1)+' / '+data.total+'</b></div>'+
          '<div class="qt-league-card-main"><span class="qt-lt-icon">'+data.flag+'</span><span class="qt-lt-copy"><b>'+esc2(data.label)+'</b><small>'+esc2(data.meta)+'</small></span></div>'+
          '<div class="qt-league-track"><i style="width:'+Math.max(4,((data.index+1)/Math.max(1,data.total))*100)+'%"></i></div>'+
          '<div class="qt-league-card-hint">استخدم السهمين لتغيير '+(QT.sides[side].tab==='club'?'الدوري':'المنطقة')+'</div>'+
        '</div>'+
        '<button type="button" class="qt-league-arrow next" data-league-step="1" aria-label="الدوري التالي" '+(next?'':'disabled')+'>›</button>'+
      '</div>';
  }
  function carouselCard(t,i,side){
    var own=side==='home'?QT.A:QT.B,other=side==='home'?QT.B:QT.A,k=key(t);
    var state=key(own)===k?'sel':(key(other)===k?'opp':'');
    var selected=state==='sel';
    return '<button type="button" class="qc2 qt-carousel-team '+state+'" data-i="'+i+'" aria-pressed="'+(selected?'true':'false')+'" aria-label="'+(selected?'إلغاء اختيار ':'اختيار ')+esc2(t.name)+'">'+
      '<span class="qt-carousel-badge">'+badge(t)+'</span>'+
      '<span class="qt-carousel-copy"><b>'+esc2(t.name)+'</b></span>'+
      '<span class="qt-carousel-rating"><b>'+esc2(t.R)+'</b><small>تقييم الفريق</small></span>'+
      '</button>';
  }
  function moveSideIndex(side,step){
    var st=QT.sides[side],list=st.visible||[];
    if(!list.length)return;
    st.index=Math.max(0,Math.min(list.length-1,(+st.index||0)+step));
    renderSideGrid(side);
  }
  function renderSideGrid(side){
    var n=sideNodes(side),st=QT.sides[side];if(!n.grid)return;
    if(typeof st.index!=='number'||!isFinite(st.index))st.index=0;
    var q=String(st.search||'').trim().toLowerCase();
    var list=(st.list||[]).filter(function(t){return !q||String(t.name).toLowerCase().indexOf(q)>=0;});
    st.visible=list;
    if(!list.length){
      st.index=0;
      n.grid.innerHTML='<div class="qt-team-browser"><div class="qt-team-browser-head"><span><small>فرق البطولة</small><b>تصفح فريقًا واحدًا في كل مرة</b></span><span class="qt-browser-rating-label">تقييم الفريق</span></div><div class="qt-no-results"><span>⌕</span><b>مفيش نتائج مطابقة</b><small>جرّب اسم تاني</small></div></div>';
      return;
    }
    st.index=Math.max(0,Math.min(list.length-1,+st.index||0));
    var i=st.index,t=list[i];
    n.grid.innerHTML=
      '<div class="qt-team-browser">'+
        '<div class="qt-team-browser-head"><span><small>'+(st.tab==='club'?'فرق الدوري':'منتخبات المنطقة')+'</small><b>اختيار الفريق</b></span><span class="qt-browser-rating-label">تقييم الفريق</span></div>'+
        '<div class="qt-team-carousel" aria-label="تصفح الفرق">'+
          '<button type="button" class="qt-carousel-arrow prev" data-step="-1" aria-label="الفريق السابق" '+(i===0?'disabled':'')+'>‹</button>'+
          '<div class="qt-carousel-window">'+carouselCard(t,i,side)+'</div>'+
          '<button type="button" class="qt-carousel-arrow next" data-step="1" aria-label="الفريق التالي" '+(i===list.length-1?'disabled':'')+'>›</button>'+
        '</div>'+
        '<div class="qt-carousel-status"><b>'+(i+1)+' / '+list.length+'</b></div>'+
      '</div>';
  }
  function renderSide(side){
    var n=sideNodes(side),st=QT.sides[side];if(!n.grid)return;
    [].forEach.call(n.tabs.querySelectorAll('button'),function(b){b.classList.toggle('on',b.dataset.tab===st.tab);});
    var data=leagueData(side);renderLeagueControl(side,data);renderSideGrid(side);
  }
  function render(){
    if(!$('qtHomeGrid')||!$('qtAwayGrid'))return;
    renderPickers();renderSide('home');renderSide('away');
    QT.tab=QT.sides.home.tab;QT.cc=QT.sides.home.cc;QT.reg=QT.sides.home.reg;QT.form=QT.preMatch.homeFormation||'433';
    var teamsStage=$('qtTeamsStage'),teamsFooter=$('qtTeamsFooter'),lineupStage=$('qtLineupStage');
    var inLineup=QT.stage==='lineup',inDetail=inLineup&&!!QT.section;
    if(teamsStage)teamsStage.hidden=inLineup;
    if(teamsFooter)teamsFooter.hidden=inLineup;
    if(lineupStage)lineupStage.hidden=!inLineup;
    var menu=$('qtPreMenuView'),detail=$('qtPreDetailView');if(menu)menu.hidden=inDetail;if(detail)detail.hidden=!inDetail;
    var title=$('qtStageTitle'),desc=$('qtStageDesc'),num=$('qtStepNum'),label=$('qtStepLabel');
    if(title)title.textContent=inLineup?(inDetail?'إعداد '+((PREF_SECTIONS.find(function(x){return x.id===QT.section;})||{}).title||'المباراة'):'إعدادات ما قبل المباراة'):'اختيار الفريقين';
    if(desc)desc.textContent=inLineup?(inDetail?'اضبط القسم الحالي ثم ارجع إلى قائمة الإعدادات':'راجع أقسام الإعدادات واحدًا تلو الآخر قبل البداية'):'اختار فريق لكل جانب: نوع الاختيار ثم الفريق المختار ثم الدوري ثم أندية الدوري';
    if(num)num.textContent=inLineup?'02':'01';
    if(label)label.textContent=inLineup?'ما قبل المباراة':'اختيار الفرق';
    var ready=!!(QT.A&&QT.B),next=$('qtNext'),go=$('qtGo');
    if(next){next.disabled=!ready;next.setAttribute('aria-disabled',ready?'false':'true');}
    var form=$('qtForm');
    if(form){form.hidden=true;form.innerHTML='';}
    renderPreMenu();if(inDetail)renderPrefSection();
  }
  function setTeam(side,t){
    var other=side==='home'?QT.B:QT.A;
    if(other&&key(other)===key(t)){if(typeof toast==='function')toast('الفريق ده مختار بالفعل للطرف الآخر');return;}
    if(side==='home'){QT.A=(QT.A&&key(QT.A)===key(t))?null:t;QT.presub=[];QT._inlineSelectedOut=null;}
    else{QT.B=(QT.B&&key(QT.B)===key(t))?null:t;QT.presubAway=[];QT._inlineSelectedOut=null;}
    QT._squadCache={};QT.preMatch.done.kits=false;QT.preMatch.done.formation=false;savePrefs();
    render();
  }
  window.qtRender=render;
  window.openQuick=function(){
    QT.stage='teams';QT.section=null;QT.step=2;QT.tab='club';QT.cc=FIRST;QT.reg='all';QT.A=null;QT.B=null;QT.my=-1;QT.op=-1;QT.form=QT.preMatch.homeFormation||QT.preMatch.formation||'433';QT.presub=[];QT.presubAway=[];QT._inlineSelectedOut=null;QT._inlineDragOut=null;QT._squadCache={};QT.squadSide='home';closeSquadPanel();QT.search='';
    ['home','away'].forEach(function(side){var st=QT.sides[side];st.tab='club';st.cc=FIRST;st.reg='all';st.search='';st.list=[];st.visible=[];st.index=0;});
    render();show('qteam');
  };
  function qtAiPlan(team,playerTeam){
    var sq=qtTeamSquad(team);
    var form='433';
    if(sq&&sq.length){
      function avg(role){var a=sq.filter(function(p){return p.r===role;});return a.length?a.reduce(function(n,p){return n+(+p.ov||60);},0)/a.length:60;}
      var df=avg('DF'),mf=avg('MF'),fw=avg('FW');
      if(fw>=mf+4)form='433';
      else if(mf>=df+4)form='4231';
      else if(df>=fw+5)form='352';
      else form='442';
    }else{
      var seed=0,n=String(team&&team.name||'AI');for(var i=0;i<n.length;i++)seed=(seed*31+n.charCodeAt(i))>>>0;
      form=['433','442','352','4231'][seed%4];
    }
    var delta=(+team.R||70)-(+playerTeam.R||70);
    var tac=delta>=7?'cpress':(delta<=-7?'counter':'bal');
    return{form:form,tac:tac};
  }
  window.qtAiPlan=qtAiPlan;

  window.qtStart=function(){
    closeSquadPanel();var a=QT.A,b=QT.B;if(!a||!b)return;if(window.__MN_QUICK_STARTING)return;window.__MN_QUICK_STARTING=true;SFX.init();
    var A=Object.assign({},a),B=Object.assign({},b);
    /* Side-level controller tags are data-only now; online sessions can replace AI ownership with a remote peer later. */
    A.teamControl={side:'home',controller:'local',editable:true,schemaVersion:1};B.teamControl={side:'away',controller:'ai',editable:false,schemaVersion:1};
    window.MN_BALL_STYLE=QT.preMatch.ball||'classic';
    window.MN_MATCH_TOD=QT.preMatch.timeOfDay||'day';
    applyPitchSurface();
    setStadiumChoice(QT.preMatch.stadium||'grand');
    try{if(typeof R3!=='undefined'&&R3&&typeof R3.setBallStyle==='function')R3.setBallStyle(window.MN_BALL_STYLE);}catch(e){}
    var sA=qtTeamSquad(a),sB=qtTeamSquad(b);
    if(sA)A.sq=sA;if(sB)B.sq=sB;
    var runMode=String(window.__MN_MODE||'quick').toLowerCase(),isQuickMode=runMode==='quick';
    var validForm=function(v){return ['433','442','352','4231'].indexOf(v)>=0;};
    if(isQuickMode||!validForm(A.form))A.form=QT.preMatch.homeFormation||QT.preMatch.formation||QT.form||'433';
    if(isQuickMode){A.tac=TACTICS[QT.preMatch.homeTactic]?QT.preMatch.homeTactic:'star';A.tacMode=QT.preMatch.homeTacticMode==='adaptive'?'adaptive':'fixed';A.tacCh=null;A.tacPr=null;}
    else{var hasExplicitHomeTactic=!!TACTICS[A.tac];if(!hasExplicitHomeTactic){A.tac=TACTICS[QT.preMatch.homeTactic]?QT.preMatch.homeTactic:'star';if(A.tacMode!=='adaptive'&&A.tacMode!=='fixed')A.tacMode='fixed';}else if(A.tacMode!=='fixed'&&A.tacMode!=='adaptive')A.tacMode='adaptive';}
    var aiPlan=qtAiPlan(B,A);
    if(isQuickMode||!validForm(B.form))B.form=aiPlan.form;
    if(isQuickMode||!TACTICS[B.tac])B.tac=aiPlan.tac;
    if(B.tacMode!=='fixed'&&B.tacMode!=='adaptive')B.tacMode='adaptive';
    B.aiManaged=true;
    A.kitOverride=kitForSide('home',a,QT.preMatch.kits.home||'home');B.kitOverride=kitForSide('away',b,QT.preMatch.kits.away||'away');
    A.sqSwap=(QT.presub||[]).slice();B.sqSwap=[];
    applyMatchPrefs();
    try{quickBegin(A,B);if(!App.match)throw new Error('match instance was not created');}catch(err){window.__MN_QUICK_STARTING=false;console.error('quick match start failed',err);if(typeof toast==='function')toast('تعذر بدء المباراة. حاول مرة أخرى');return;}
    window.__MN_QUICK_STARTING=false;
  };
  window.qtSubXi=function(){try{return qtTeamXI(QT.A,QT.preMatch.homeFormation||QT.preMatch.formation||'433',QT.presub||[]);}catch(e){return null;}};

  function bindSide(side){
    var n=sideNodes(side),st=QT.sides[side];
    n.tabs.onclick=function(e){var b=e.target.closest&&e.target.closest('button[data-tab]');if(!b)return;st.tab=b.dataset.tab;st.search='';st.index=0;render();};
    n.leagues.addEventListener('touchstart',function(e){
      if(!e.touches||!e.touches.length)return;
      st.leagueSwipeX=e.touches[0].clientX;st.leagueSwipeY=e.touches[0].clientY;
    },{passive:true});
    n.leagues.addEventListener('touchend',function(e){
      if(!e.changedTouches||!e.changedTouches.length)return;
      var dx=e.changedTouches[0].clientX-(st.leagueSwipeX||0),dy=e.changedTouches[0].clientY-(st.leagueSwipeY||0);
      if(Math.abs(dx)<38||Math.abs(dx)<=Math.abs(dy)*1.15)return;
      st.suppressLeagueClick=true;
      var step=dx<0?1:-1;
      if(st.tab==='club'){
        var leagues=qtLeagues(),at=leagues.indexOf(st.cc),to=Math.max(0,Math.min(leagues.length-1,(at<0?0:at)+step));
        if(to!==at)st.cc=leagues[to]||FIRST;
      }else{
        var atReg=REG.findIndex(function(r){return r[0]===st.reg;}),toReg=Math.max(0,Math.min(REG.length-1,(atReg<0?0:atReg)+step));
        if(toReg!==atReg)st.reg=REG[toReg][0];
      }
      st.search='';st.index=0;renderSide(side);
      window.setTimeout(function(){st.suppressLeagueClick=false;},350);
    },{passive:true});
    n.leagues.onclick=function(e){
      if(st.suppressLeagueClick)return;
      var arrow=e.target.closest&&e.target.closest('[data-league-step]');if(!arrow||arrow.disabled)return;
      e.preventDefault();e.stopPropagation();
      var step=+arrow.dataset.leagueStep;
      if(st.tab==='club'){
        var leagues=qtLeagues(),at=leagues.indexOf(st.cc),to=Math.max(0,Math.min(leagues.length-1,(at<0?0:at)+step));
        st.cc=leagues[to]||FIRST;
      }else{
        var atReg=REG.findIndex(function(r){return r[0]===st.reg;}),toReg=Math.max(0,Math.min(REG.length-1,(atReg<0?0:atReg)+step));
        st.reg=REG[toReg][0];
      }
      st.search='';st.index=0;renderSide(side);
    };
    n.grid.onclick=function(e){
      var step=e.target.closest&&e.target.closest('[data-step]');
      if(step){e.preventDefault();e.stopPropagation();moveSideIndex(side,+step.dataset.step);return;}
      if(st.suppressClick){st.suppressClick=false;e.preventDefault();return;}
      var el=e.target.closest&&e.target.closest('.qt-carousel-team');if(!el)return;
      var t=st.visible[+el.dataset.i];if(!t)return;setTeam(side,t);
    };
    n.grid.addEventListener('input',function(e){
      var input=e.target&&e.target.closest?e.target.closest('.qt-side-search'):null;if(!input)return;
      var value=input.value||'',cursor=input.selectionStart;st.search=value;st.index=0;renderSideGrid(side);
      var replacement=n.grid.querySelector('.qt-side-search');if(replacement){replacement.focus();try{replacement.setSelectionRange(cursor,cursor);}catch(_){}}
    });
    n.grid.addEventListener('touchstart',function(e){
      if(!e.touches||!e.touches.length)return;
      st.swipeX=e.touches[0].clientX;st.swipeY=e.touches[0].clientY;
    },{passive:true});
    n.grid.addEventListener('touchend',function(e){
      if(!e.changedTouches||!e.changedTouches.length)return;
      var dx=e.changedTouches[0].clientX-(st.swipeX||0),dy=e.changedTouches[0].clientY-(st.swipeY||0);
      if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.15){
        st.suppressClick=true;moveSideIndex(side,dx<0?1:-1);
        window.setTimeout(function(){st.suppressClick=false;},350);
      }
    },{passive:true});
    n.grid.addEventListener('keydown',function(e){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        var dir=e.key==='ArrowLeft'?1:-1;moveSideIndex(side,dir);e.preventDefault();
      }
    });
  }
  bindSide('home');bindSide('away');
  $('qtMy').onclick=function(){if(!QT.A)return;QT.A=null;QT.presub=[];QT._squadCache={};QT.preMatch.done.kits=false;QT.preMatch.done.formation=false;savePrefs();QT.stage='teams';QT.section=null;render();};
  $('qtOp').onclick=function(){if(!QT.B)return;QT.B=null;QT.presubAway=[];QT._squadCache={};QT.preMatch.done.kits=false;QT.preMatch.done.formation=false;savePrefs();QT.stage='teams';QT.section=null;render();};
  $('qtForm').onclick=function(e){var b=e.target.closest&&e.target.closest('.qf');if(!b)return;QT.form=b.dataset.f;QT.preMatch.formation=QT.form;QT.preMatch.done.formation=false;savePrefs();QT.presub=[];render();};
  $('qtNext').onclick=function(){if(QT.A&&QT.B){QT.stage='lineup';QT.section=null;render();}};
  $('qtLineupBack').onclick=function(){QT.stage='teams';QT.section=null;render();};
  $('qtGo').onclick=function(){if(QT.A&&QT.B&&!window.__MN_QUICK_STARTING)window.qtStart();};
  $('qtBack').onclick=function(){if(QT.stage==='lineup'){if(QT.section)closePrefSection();else{QT.stage='teams';render();}}else show('title');};
  $('qtPreCategories').onclick=function(e){var b=e.target.closest&&e.target.closest('[data-qt-section]');if(!b)return;openPrefSection(b.dataset.qtSection);};
  $('qtPrefDetailBack').onclick=closePrefSection;
  $('qtPrefDetailBody').onclick=function(e){
    var target=e.target&&e.target.closest?e.target:null;if(!target)return;
    if(target.closest('#qtPrefPrev')){var pi=PREF_SECTIONS.findIndex(function(x){return x.id===QT.section;});if(pi>0)openPrefSection(PREF_SECTIONS[pi-1].id);else closePrefSection();return;}
    var side=target.closest('[data-kit-side]');
    if(side){QT.preMatch.kitSide=side.dataset.kitSide==='away'?'away':'home';renderPrefSection();return;}
    var kv=target.closest('[data-kit-variant]');
    if(kv){var ks=QT.preMatch.kitSide==='away'?'away':'home';QT.preMatch.kits[ks]=kv.dataset.kitVariant;QT.preMatch.done.kits=false;savePrefs();renderPrefSection();return;}
    if(target.closest('[data-kit-cycle]')){
      var cycleSide=QT.preMatch.kitSide==='away'?'away':'home';
      var cycleNow=QT.preMatch.kits[cycleSide]||(cycleSide==='home'?'home':'away');
      var cycleOrder=['home','away','third'];
      var cycleIndex=cycleOrder.indexOf(cycleNow);
      QT.preMatch.kits[cycleSide]=cycleOrder[(cycleIndex+1+cycleOrder.length)%cycleOrder.length];
      QT.preMatch.done.kits=false;savePrefs();renderPrefSection();return;
    }
    if(target.closest('#qtKitReset')){
      var rs=QT.preMatch.kitSide==='away'?'away':'home',rt=rs==='home'?QT.A:QT.B,rv=QT.preMatch.kits[rs]||(rs==='home'?'home':'away');
      clearKitColors(rs,rt,rv);QT.preMatch.done.kits=false;savePrefs();renderPrefSection();return;
    }
    if(target.closest('#qtKitsSave')){
      var kh=QT.A&&kitForSide('home',QT.A,QT.preMatch.kits.home||'home'),ka=QT.B&&kitForSide('away',QT.B,QT.preMatch.kits.away||'away');
      if(!kh||!ka){if(typeof toast==='function')toast('اختار الفريقين أولًا');return;}
      if(kitClashLocal(kh,ka)){if(typeof toast==='function')toast('ألوان القميصين متقاربة. غيّر لون أحدهما أو اختار طقمًا آخر.');return;}
      markDone('kits');return;
    }
    var stadium=target.closest('[data-stadium]');
    if(stadium){QT.preMatch.done.stadium=false;setStadiumChoice(stadium.dataset.stadium);savePrefs();renderPrefSection();return;}
    var grass=target.closest('[data-grass-style]');
    if(grass){var gs=grass.dataset.grassStyle;if(['broadcast','wide','checker','natural'].indexOf(gs)<0)return;QT.preMatch.grass=gs;QT.preMatch.done.stadium=false;applyPitchSurface();savePrefs();renderPrefSection();return;}
    var matchTime=target.closest('[data-match-time]');
    if(matchTime){var mt=matchTime.dataset.matchTime;if(['day','dusk','night'].indexOf(mt)<0)return;QT.preMatch.timeOfDay=mt;QT.preMatch.done.stadium=false;savePrefs();renderPrefSection();return;}
    var weather=target.closest('[data-weather]');
    if(weather){QT.preMatch.weather=weather.dataset.weather==='rain'?'rain':'clear';QT.preMatch.done.stadium=false;applyPitchSurface();savePrefs();renderPrefSection();return;}
    if(target.closest('#qtStadiumSave')){applyPitchSurface();markDone('stadium');return;}
    var ball=target.closest('[data-ball]');
    if(ball){QT.preMatch.done.ball=false;ballStyle(ball.dataset.ball);renderPrefSection();return;}
    if(target.closest('#qtBallSave')){markDone('ball');return;}
    var inlineStarter=target.closest('[data-inline-starter]');
    if(inlineStarter){
      var starterName=inlineStarter.getAttribute('data-squad-name')||'';
      QT._inlineSelectedOut=(QT._inlineSelectedOut===starterName)?null:starterName;
      renderPrefSection();return;
    }
    var inlineBench=target.closest('[data-inline-bench]');
    if(inlineBench){
      var benchName=inlineBench.getAttribute('data-squad-name')||'';
      if(!QT._inlineSelectedOut){if(typeof toast==='function')toast('اختار لاعبًا من الملعب الأول');return;}
      if(!applyInlineSubstitution(QT._inlineSelectedOut,benchName)&&typeof toast==='function')toast('تعذر إتمام الاستبدال. جرّب لاعبًا آخر.');
      return;
    }
    var fm=target.closest('[data-form]');
    if(fm){var nf=fm.dataset.form;if(['433','442','352','4231'].indexOf(nf)<0)return;QT.preMatch.homeFormation=nf;QT.preMatch.formation=nf;QT.form=nf;QT.preMatch.formationSide='home';QT.squadSide='home';QT._inlineSelectedOut=null;QT.presub=qtKeepValidSwaps(QT.A,nf,QT.presub||[]);QT.preMatch.done.formation=false;savePrefs();renderPrefSection();return;}
    var tacticMode=target.closest('[data-home-tactic-mode]');
    if(tacticMode){var nextMode=tacticMode.getAttribute('data-home-tactic-mode');if(nextMode!=='fixed'&&nextMode!=='adaptive')return;QT.preMatch.homeTacticMode=nextMode;QT.preMatch.done.formation=false;savePrefs();renderPrefSection();return;}
    var setting=target.closest('[data-setting]');
    if(setting){var opt=target.closest('[data-value]');if(!opt)return;var sk=setting.dataset.setting,sv=opt.dataset.value; if(sk==='offside')QT.preMatch.match.offside=sv==='off'?'off':'on';else QT.preMatch.match[sk]=+sv;QT.preMatch.done.settings=false;savePrefs();renderPrefSection();return;}
    var cam=target.closest('[data-cam]');
    if(cam){var camMode=+cam.dataset.cam;if(camMode<0||camMode>4)return;QT.preMatch.camera.cam=camMode;QT.preMatch.done.camera=false;savePrefs();renderPrefSection();return;}
    var camTrack=target.closest('[data-camera-track]');
    if(camTrack){var trackMode=+camTrack.dataset.cameraTrack;if(trackMode<0||trackMode>2)return;QT.preMatch.camera.camTrack=trackMode;QT.preMatch.done.camera=false;savePrefs();renderPrefSection();return;}
    if(target.closest('[data-cam-reset]')){QT.preMatch.camera={cam:0,camH:0,camZ:15,camTrack:0};QT.preMatch.done.camera=false;savePrefs();renderPrefSection();return;}
    if(target.closest('#qtFormationSave')){QT.preMatch.formation=QT.preMatch.homeFormation;QT.preMatch.formationSide='home';markDone('formation');return;}
    if(target.closest('#qtSettingsSave')){applyMatchPrefs();markDone('settings');return;}
    if(target.closest('#qtCameraSave')){applyMatchPrefs();markDone('camera');return;}
    if(target.closest('#qtPrefComingBack')){closePrefSection();return;}
  };
  /* سحب اللاعب مباشرة من الملعب إلى بطاقة البديل، مع دعم الضغط للموبايل. */
  $('qtPrefDetailBody').addEventListener('dragstart',function(e){
    var player=e.target&&e.target.closest?e.target.closest('[data-inline-starter]'):null;if(!player)return;
    var name=player.getAttribute('data-squad-name')||'';QT._inlineDragOut=name;
    if(e.dataTransfer){e.dataTransfer.setData('text/plain',name);e.dataTransfer.effectAllowed='move';}
    player.classList.add('dragging');
  });
  $('qtPrefDetailBody').addEventListener('dragend',function(e){var player=e.target&&e.target.closest?e.target.closest('[data-inline-starter]'):null;if(player)player.classList.remove('dragging');QT._inlineDragOut=null;});
  $('qtPrefDetailBody').addEventListener('dragover',function(e){var bench=e.target&&e.target.closest?e.target.closest('[data-inline-bench]'):null;if(bench){e.preventDefault();bench.classList.add('drag-over');if(e.dataTransfer)e.dataTransfer.dropEffect='move';}});
  $('qtPrefDetailBody').addEventListener('dragleave',function(e){var bench=e.target&&e.target.closest?e.target.closest('[data-inline-bench]'):null;if(bench)bench.classList.remove('drag-over');});
  $('qtPrefDetailBody').addEventListener('drop',function(e){var bench=e.target&&e.target.closest?e.target.closest('[data-inline-bench]'):null;if(!bench)return;e.preventDefault();bench.classList.remove('drag-over');var out=(e.dataTransfer&&e.dataTransfer.getData('text/plain'))||QT._inlineDragOut;var incoming=bench.getAttribute('data-squad-name')||'';if(out){applyInlineSubstitution(out,incoming);}QT._inlineDragOut=null;});

  $('qtPrefDetailBody').addEventListener('input',function(e){
    var el=e.target;if(!el)return;
    if(el.hasAttribute&&el.hasAttribute('data-kit-color')){
      var idx=+el.getAttribute('data-kit-color'),side=QT.preMatch.kitSide==='away'?'away':'home',team=side==='home'?QT.A:QT.B,variant=QT.preMatch.kits[side]||(side==='home'?'home':'away');
      if(setKitColor(side,team,variant,idx,el.value)){
        QT.preMatch.done.kits=false;var kit=kitForSide(side,team,variant),preview=$('qtPrefDetailBody').querySelector('.qt-kit-player-preview');
        var vars=['--kit-shirt','--kit-shorts'];if(preview)preview.style.setProperty(vars[idx],kit[idx]);
        var hex=$('qtPrefDetailBody').querySelector('[data-kit-hex="'+idx+'"]');if(hex)hex.textContent=kit[idx];
        var dot=$('qtPrefDetailBody').querySelector('[data-kit-dot="'+idx+'"]');if(dot)dot.style.background=kit[idx];
        var mini=$('qtPrefDetailBody').querySelector('.qt-kit-option.selected .qt-shirt');if(mini){mini.style.setProperty('--shirt-main',kit[0]);mini.style.setProperty('--shirt-accent',kit[4]||kit[1]);}
        var otherSide=side==='home'?'away':'home',other=otherSide==='home'?QT.A:QT.B,otherVariant=QT.preMatch.kits[otherSide]||(otherSide==='home'?'home':'away'),otherKit=other&&kitForSide(otherSide,other,otherVariant),clash=otherKit&&kitClashLocal(kit,otherKit),status=$('qtKitStatus');
        if(status){status.classList.toggle('warning',!!clash);status.textContent=clash?'⚠ ألوان القميصين متقاربة. غيّر لون القميص أو اختار طقمًا آخر.':'✓ ألوان الفريقين واضحة ومختلفة.';}
      }
    }
    if(el.id==='qtCamH'){QT.preMatch.camera.camH=+el.value;var v=$('qtCamHVal');if(v)v.textContent=el.value;QT.preMatch.done.camera=false;}
    if(el.id==='qtCamZ'){QT.preMatch.camera.camZ=+el.value;var z=$('qtCamZVal');if(z)z.textContent=el.value;QT.preMatch.done.camera=false;}
  });
  $('qtPrefDetailBody').addEventListener('change',function(e){
    var el=e.target;if(!el)return;
    if(el.hasAttribute&&el.hasAttribute('data-kit-color')){savePrefs();return;}
    if(el.id==='qtHomeTactic'){
      var selected=el.value;if(!TACTICS[selected])selected='star';QT.preMatch.homeTactic=selected;QT.preMatch.done.formation=false;savePrefs();
      var desc=$('qtHomeTacticDesc');if(desc)desc.textContent=TACTICS[selected].d;
      var badge=$('qtPrefDetailBody').querySelector('.qt-plan-preview-card.user header small');if(badge)badge.textContent=formationLabel(QT.preMatch.homeFormation)+' · '+TACTICS[selected].n+' · '+(qtTeamXI(QT.A,QT.preMatch.homeFormation,QT.presub||[]).xi.length)+' لاعبًا';
      return;
    }
    if(el.id==='qtCamH'||el.id==='qtCamZ')savePrefs();
  });

})();
