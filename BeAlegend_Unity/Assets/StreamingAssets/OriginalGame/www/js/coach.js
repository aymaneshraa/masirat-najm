/* كن أسطورة — كن مدرب: وضع المدير (نادي + موسم دوري + تشكيلة وخطة + العب أو محاكاة)
   ملف مستقل بالكامل: بيبني شاشته لوحده (scr-mncoach) وبيضيف كارت "كن مدرب" في القايمة الرئيسية
   من غير أي تعديل على index.html غير سطر السكريبت. الحفظ في localStorage بمفاتيح mn-coach-*
   بعيد تمامًا عن حفظ مسيرة اللاعب (masiret-*): الملف ده مابيقراش ولا بيكتب فيهم.
   مفيش أي تعديل على أي ملف موجود (لا ads.js ولا guard.js ولا أي ملف js تاني). */
(function(){
  'use strict';
  if(typeof QT==='undefined'||typeof qtClubs!=='function'||typeof qtLeagues!=='function'||typeof pickXI!=='function')return;
  var $=function(id){return document.getElementById(id);};
  var K1='mn-coach-s1',K2='mn-coach-s2',KLAST='mn-coach-last',VER=1;
  var SLOTS=[K1,K2];
  var FORMS=[['433','4-3-3'],['442','4-4-2'],['352','3-5-2'],['4231','4-2-3-1']];
  var TACS=(typeof TACTICS!=='undefined'&&TACTICS)?Object.keys(TACTICS):['bal','poss','press','cpress','counter','def','atk','wings','tiki'];
  var state=null,slot=0,view='home',tab='match',selCC=null,selClub=null,pickOut=null,pending=null,armT=0;

  /* ---------- أدوات ---------- */
  function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function cl(v,a,b){v=+v;return v<a?a:v>b?b:v;}
  function tName(t){return t?String(t.short||t.name||''):'';}
  function tFull(t){return t?String(t.name||t.short||''):'';}
  function crest(t){try{return crestHTML(t,'s')||'';}catch(e){return '';}}
  function toastMsg(m){try{if(typeof toast==='function')toast(m);}catch(e){}}
  function lgName(cc){try{return (typeof LG_TITLE!=='undefined'&&LG_TITLE[cc])||(typeof CBY!=='undefined'&&CBY&&CBY[cc]&&CBY[cc].n)||cc||'';}catch(e){return cc||'';}}
  function tacObj(k){try{return (typeof TACTICS!=='undefined'&&TACTICS[k])||{n:String(k),d:''};}catch(e){return {n:String(k),d:''};}}
  function tacName(k){return tacObj(k).n;}
  function pois(l){var L=Math.exp(-l),k=0,p=1;do{k++;p*=Math.random();}while(p>L);return k-1;}
  function teamOf(x){return {name:x.name,short:x.short,kitArr:(x.kitArr||['#888','#888','#888']).slice(),R:+x.R||70,cc:x.cc};}
  function sameTeam(a,b){return !!(a&&b&&a.name===b.name&&a.cc===b.cc);}

  /* ---------- الحياة الواقعية: عقد وراتب وسمعة وثقة الإدارة ---------- */
  function moneyK(k){
    k=Math.round(+k||0);if(k<0)k=0;
    if(k<1)return '0';
    var en=false;try{en=!!(window.I18N&&I18N.en);}catch(e){}
    if(k>=1000){var m=k/1000,s2=(m>=10?String(Math.round(m)):String(Math.round(m*10)/10));return s2+(en?'M':' مليون');}
    return k+(en?'k':' ألف');
  }
  /* راتب الموسم بالآلاف: بيتدرّج مع تقييم النادي (نادي ضعيف ~120 ألف، نادي كبير ~4 مليون) */
  function salaryFor(R){
    var d=Math.max(6,(+R||62)-50),k=Math.pow(d,2.3);
    return Math.max(120,Math.round(k/10)*10);
  }
  function budgetFor(R,salary){return Math.max(500,Math.round(((+salary||salaryFor(R))*7)/100)*100);}
  /* السمعة بتتحوّل لمستوى أندية: 28 سمعة ≈ أندية 62، 60 سمعة ≈ أندية 75، 90 ≈ 88 */
  function repRating(rep){return cl(Math.round(50+(+rep||20)*0.42),52,92);}
  function repTier(rep){
    rep=+rep||0;
    if(rep<30)return 'مغمور';
    if(rep<45)return 'مدرب صاعد';
    if(rep<60)return 'مدرب معروف';
    if(rep<75)return 'مدرب كبير';
    if(rep<88)return 'من الطراز الأول';
    return 'أسطورة';
  }
  function seasonsTxt(n,left){
    n=+n||0;
    if(n===1)return left?'موسم فاضل':'موسم واحد';
    if(n===2)return left?'موسمين فاضلين':'موسمين';
    return n+' '+(left?'مواسم فاضلة':'مواسم');
  }
  function confCol(c){return c>=70?'#7CE38B':(c>=45?'#FFD15C':'#FF7A85');}
  function confText(c){
    if(c>=80)return 'الإدارة راضية جدًا عنك';
    if(c>=60)return 'الإدارة راضية';
    if(c>=40)return 'الإدارة قلقانة شوية';
    if(c>=25)return 'الإدارة مش مبسوطة';
    return 'الإدارة على وشك القرار';
  }
  /* هدف الإدارة: مركز بيطابق قوة النادي بين فرق الدوري (الأضعف هدفه يفضل فوق منطقة الهبوط) */
  function boardTarget(s){
    if(!s||!s.teams||!s.teams.length)return 8;
    var list=s.teams.slice().sort(function(a,b){return (+b.R||0)-(+a.R||0);});
    var me=-1,i;
    for(i=0;i<list.length;i++)if(sameTeam(list[i],s.club)){me=i;break;}
    var n=list.length,lim=(n>=8?n-3:Math.max(1,n-1));
    if(me<0)return Math.max(1,Math.round(n/2));
    return cl(me+1,1,lim);
  }
  function defLife(s){
    var R=+((s&&s.club&&s.club.R)||62),sal=salaryFor(R);
    return {contract:{seasons:3,salary:sal,start:1},balance:0,budget:budgetFor(R,sal),
      rep:28,rep0:28,conf:62,conf0:62,target:boardTarget(s),earned:0,bonus:0,
      hist:[],offers:[],review:null};
  }
  /* أي حفظ قديم بيفتح عادي وبيكسب الحقول الجديدة بقيم افتراضية */
  function ensureLife(s){
    if(!s)return s;
    if(!s.life||typeof s.life!=='object'){s.life=defLife(s);return s;}
    var L=s.life,d=defLife(s),k;
    for(k in d){if(L[k]===undefined)L[k]=d[k];}
    if(!L.contract||typeof L.contract!=='object')L.contract=d.contract;
    if(!L.contract.seasons&&L.contract.seasons!==0)L.contract.seasons=3;
    if(!L.contract.salary)L.contract.salary=d.contract.salary;
    L.rep=cl(+L.rep||28,15,99);L.conf=cl(+L.conf||62,0,100);
    L.balance=Math.max(0,+L.balance||0);L.budget=Math.max(0,+L.budget||d.budget);
    if(!L.target)L.target=d.target;
    if(!Array.isArray(L.hist))L.hist=[];
    if(!Array.isArray(L.offers))L.offers=[];
    return s;
  }
  /* كل ماتش بيحرّك الثقة والسمعة: الفوز على أقوى بيتحسب أكتر، والخسارة من أضعف بتوجع أكتر */
  function lifeMatch(res,myR,oppR){
    var L=state&&state.life;if(!L)return;
    var d=cl(((+myR||70)-(+oppR||70))/8,-3,3),dc,dr;
    if(res==='w'){dc=4.6-0.5*d;dr=0.55+0.06*d;}
    else if(res==='d'){dc=0.4-0.35*d;dr=0.10;}
    else{dc=-4.2-0.5*d;dr=-0.30-0.04*d;}
    L.conf=cl((+L.conf||62)+cl(dc,-9,8),0,100);
    L.rep=cl((+L.rep||28)+dr,15,99);
  }
  /* الراتب بيتجمّع جولة بجولة على الرصيد */
  function accrue(){
    var L=state&&state.life;if(!L||!L.contract)return;
    var n=(state.rounds&&state.rounds.length)||19,per=(+L.contract.salary||0)/n;
    L.balance=Math.round(((+L.balance||0)+per)*10)/10;
    L.earned=Math.round(((+L.earned||0)+per)*10)/10;
  }
  /* عروض من أندية مستواها قريب من سمعة المدرب */
  function makeOffers(){
    var L=state.life,rr=repRating(L.rep),pool=[],seen={},lgs=qtLeagues(),i,j;
    for(i=0;i<lgs.length;i++){
      var cc=lgs[i],list=qtClubs(cc);
      for(j=0;j<list.length;j++){
        var t=list[j];
        if(sameTeam(t,state.club))continue;
        var R=+t.R||60,dd=R-rr;
        if(dd<-2||dd>6)continue;
        var key=cc+'|'+t.name;if(seen[key])continue;seen[key]=1;
        pool.push({cc:cc,t:t,sc:-Math.abs(dd-1.5)+(cc===state.cc?0.9:0)+Math.random()*0.5});
      }
    }
    pool.sort(function(a,b){return b.sc-a.sc;});
    var out=[];
    for(var k=0;k<pool.length&&out.length<3;k++){
      var p=pool[k],R2=+p.t.R||60;
      out.push({cc:p.cc,club:teamOf(p.t),R:R2,
        seasons:(R2>=(+state.club.R||60)+2)?3:2,
        salary:salaryFor(R2),budget:budgetFor(R2,salaryFor(R2))});
    }
    return out;
  }
  /* مراجعة الإدارة في آخر الموسم: سند، تحذير، أو استغناء */
  function boardReview(pos,n){
    var L=state.life,tgt=cl(+L.target||n,1,n),conf=+L.conf||58;
    var margin=pos-tgt;
    var bonus=margin<=0?18:(margin<=2?-6:(margin<=4?-16:-26));
    var score=conf+bonus,releg=pos>n-3,verdict;
    if(releg)verdict=(score>=78?'warn':'sack');
    else if(score>=68)verdict='back';
    else if(score>=38)verdict='warn';
    else verdict='sack';
    return {verdict:verdict,score:Math.round(score),margin:margin,target:tgt,pos:pos,n:n,releg:releg};
  }
  function beginSeason(){
    state.season=(state.season||1)+1;
    state.ri=0;
    state.rounds=makeRounds(state.teams.length);
    state.lineup.swaps=[];
    state.phase='season';state.outcome=null;state.last=null;
    var L=state.life||(state.life=defLife(state));
    L.offers=[];L.review=null;L.earned=0;L.bonus=0;
    L.conf0=L.conf;L.rep0=L.rep;
    L.target=boardTarget(state);
    L.budget=budgetFor(+state.club.R||62,+L.contract.salary||salaryFor(+state.club.R||62));
    save();
    view='season';tab='match';
    render();
  }
  /* قبول عرض: نادي جديد + عقد جديد، والموسم بيبدأ فورًا */
  function acceptOffer(idx){
    var L=state&&state.life,of=L&&L.offers?L.offers[idx]:null;
    if(!of||!of.club)return;
    state.cc=of.cc;
    state.club=teamOf(of.club);
    state.teams=qtClubs(of.cc).map(teamOf);
    L.contract={seasons:+of.seasons||2,salary:+of.salary||salaryFor(+of.club.R||62),start:(state.season||1)+1};
    L.budget=budgetFor(+of.club.R||62,L.contract.salary);
    L.conf=cl(Math.round(58+(repRating(L.rep)-(+of.club.R||62))*1.2),40,80);
    L.conf0=L.conf;
    L.offers=[];L.review=null;
    state.needClub=false;
    if(state.outcome)state.outcome.moved=true;
    toastMsg('انتقلت لـ '+tFull(state.club));
    beginSeason();
  }

  /* ---------- ترجمة النصوص ---------- */
  try{if(window.I18N&&I18N.add)I18N.add({
    'كن مدرب':'Be a Coach','قسم المدرب':'Coach section','مسيرتك كمدرب':'Your coaching career',
    'قسم منفصل تمامًا عن مسيرة اللاعب':'A section of its own, apart from the player career',
    'اختار نادي وابدأ موسم في الدوري. قبل كل ماتش تختار التشكيلة والخطة، وبعدين تلعبها بنفسك أو تحاكيها.':
      'Pick a club and start a league season. Before every match you pick the lineup and the tactic, then play it yourself or simulate it.',
    'مسيرة المدرب محفوظة في خانتها، ومالهاش علاقة بمسيرة اللاعب.':'Each coaching career is saved in its own slot and has nothing to do with the player career.',
    'الخانة 1':'Slot 1','الخانة 2':'Slot 2','مسيرة جديدة':'New career','كمّل':'Continue','مسح':'Delete',
    'نادي من الدرجة الأدنى':'a lower-division club',
    'مسيرتك كمدرب — الأرقام':'Coach record','لسه مفيش ماتشات. ابدأ مسيرة واختار نادي.':'No matches yet. Start a career and pick a club.',
    'مواسم':'seasons','بطولات':'titles','نسبة الفوز':'win rate','ماتشات':'matches','أحسن مركز':'best finish',
    'الفرق الضعيفة الأول — ابدأ من الدرجة الأدنى.':'Weakest clubs first - start in the lower division.',
    'ابدأ الموسم':'Start the season','نادي جديد':'New club',
    'اختار الدوري والنادي اللي هتدربه. هتلاقي كل فرق الدوري في الجدول، وكل جولة بتلعب ماتش واحد — تكسب نقاط وتطلع في الترتيب.':
      'Pick the league and the club you will manage. Every club in the league is in the table, and you play one match per round - win points and climb.',
    'اختار نادي وابدأ موسم':'Pick a club and start a season',
    'الجولة':'Round','من':'of','الموسم':'Season','الدوري':'League','على أرضك':'at home','خارج أرضك':'away',
    'الماتش الجاي':'Next match','الجدول':'Table','نتايجي':'My results',
    'التشكيلة':'Lineup','الخطة':'Tactic','عدّل التشكيلة':'Edit lineup','تمام':'Done',
    'في الملعب':'On the pitch','البدلاء':'Bench','العب الماتش':'Play match','محاكاة':'Simulate',
    'قوة التشكيلة':'Squad strength','فزت':'Won','تعادلت':'Drew','خسرت':'Lost',
    'مفيش نتايج لسه — العب أول ماتش':'No results yet - play your first match','جولة':'Round','ضد':'vs','في':'at',
    'دوس على لاعب في الملعب وبعدين على بديل عشان تبدّل':'Tap a starter then a sub to swap them',
    'التشكيلة والخطة':'Lineup & tactic',
    'التشكيلة بتتطبق على الماتش الجاي وعلى المحاكاة كمان، والخطة الفريق بيلعب بيها فعلًا في المحرك.':
      'The lineup applies to your next match and to the simulation too, and the team really plays the tactic in the match engine.',
    'خلص الموسم':'Season over','المركز':'Position','المركز من':'Position of','بطل الدوري':'League champion',
    'طلعت لدوري أعلى':'Promoted','كملت مع نفس النادي':'Stayed at your club','هبطت':'Relegated','اتقالدت':'Sacked',
    'الموسم الجاي':'Next season','الموسم الجديد':'Next season',
    'اختار نادي جديد وكمّل مسيرتك من غير ما تسيب سجلك':'Pick a new club and carry on without losing your record',
    'يلا بينا — الموسم بدأ':'Here we go - the season has started','اتحاكيت — الجولة خلصت':'Simulated - the round is done',
    'اتمسحت':'Deleted','دوس تاني عشان تمسح المسيرة':'Tap again to delete the career',
    'اختار لاعب من الملعب الأول':'Pick a starter first','اختار نادي الأول':'Pick a club first',
    'تعذر بدء المباراة. حاول مرة أخرى':'Could not start the match. Try again','خلصت جولات الموسم.':'The season fixtures are done.',
    'دير فريق: تشكيلة وخطة وموسم':'Run a club: lineup, tactic, season',
    'الخانات':'Slots','النقاط':'Points','له/عليه':'GF/GA','جولة':'Round',
    'متوازن':'Balanced','استحواذ':'Possession','ضغط عالي':'High press','ضغط مضاد':'Counter-press',
    'دفاع ومرتدات':'Defend & counter','دفاع منخفض':'Low block','هجوم شامل':'All-out attack',
    'لعب على الأطراف':'Play on the wings','تيكي تاكا':'Tiki-taka',
    'الحياة':'Life','العقد':'Contract','الراتب / موسم':'Salary / season','الرصيد':'Balance',
    'ميزانية النادي':'Club budget','كسبت الموسم ده':'Earned this season','ثقة الإدارة':'Board confidence',
    'هدف الموسم':'Season target','انت دلوقتي':'You now','السمعة':'Reputation','سجل المواسم':'Season history',
    'عروض من أندية':'Offers from clubs','اقبل':'Accept','مفيش عروض دلوقتي — كمّل مع ناديك.':'No offers right now - stay at your club.',
    'الفرق من أول الموسم':'Change since season start','موسم فاضل':'season left','مواسم فاضلة':'seasons left',
    'مغمور':'Unknown','مدرب صاعد':'Rising coach','مدرب معروف':'Well-known coach','مدرب كبير':'Top coach',
    'من الطراز الأول':'Elite coach','أسطورة':'Legend',
    'الإدارة راضية جدًا عنك':'The board is delighted','الإدارة راضية':'The board is satisfied',
    'الإدارة قلقانة شوية':'The board is a bit worried','الإدارة مش مبسوطة':'The board is unhappy',
    'الإدارة على وشك القرار':'The board is close to a decision',
    'الإدارة ساندة فيك':'The board backs you','الإدارة محذرة':'The board has warned you',
    'الإدارة قررت الاستغناء عنك':'The board has decided to let you go',
    'خلص الموسم':'Season over','الموسم الجديد':'New season','اختار نادي بنفسي':'Pick a club myself',
    'انتقلت لـ':'Moved to','دي أندية مستواها قريب من سمعتك — اقبل واحد أو اختار نادي بنفسك.':
      'These clubs are near your reputation - accept one or pick a club yourself.',
    'تقدر تقبل عرض وتغيّر نادي بعقد جديد، أو تكمّل مع ناديك.':'You can accept an offer and move club on a new contract, or stay at yours.',
    'مفيش عروض دلوقتي':'No offers right now',
    'موسم فاضل':'season left','موسمين فاضلين':'2 seasons left','مواسم فاضلة':'seasons left',
    'موسم واحد':'1 season','موسمين':'2 seasons'
  },[
    ['المركز {1} من {2}','Position {1} of {2}'],
    ['المركز {1}','Position {1}'],
    ['هدف الإدارة: المركز {1}','Board target: position {1}'],
    ['أندية بتفكر فيك بتقييم حوالي {1}','Clubs around rating {1} are watching you'],
    ['كسبت الموسم ده {1}','Earned this season {1}'],
    ['منهم مكافأة {1}','including a bonus of {1}'],
    ['الرصيد بقى {1}','Balance now {1}'],
    ['السمعة {1} ({2})','Reputation {1} ({2})'],
    ['الإدارة جددت عقدك: {1} مواسم بـ {2} / موسم','The board renewed your deal: {1} seasons at {2} a season'],
    ['موسم {1}','Season {1}'],
    ['سمعة {1}','Reputation {1}']
  ]);}catch(e){}

  /* ---------- ستايل الشاشة + مكان الكارت في القايمة ---------- */
  var CSS=[
   'body .hm-grid{grid-template-columns:1.2fr 1.2fr 1.2fr 1fr 1fr}',
   'body .t-coach{grid-column:3;grid-row:1/3;background:linear-gradient(160deg,rgba(96,196,255,.26),rgba(9,12,16,.95) 62%)}',
   'body .t-coach .ico svg{stroke:#7FD2FF;filter:drop-shadow(0 0 10px rgba(96,196,255,.45))}',
   'body .t-edit{grid-column:4;grid-row:1}',
   'body .t-rec{grid-column:5;grid-row:1}',
   'body .t-ext{grid-column:4;grid-row:2}',
   'body .t-set{grid-column:5;grid-row:2}',
   '#scr-mncoach .cobody{flex:1;display:flex;gap:12px;min-height:0}',
   '#scr-mncoach .co-main{flex:1;min-width:0;display:flex;flex-direction:column;min-height:0}',
   '#scr-mncoach .co-side{width:min(300px,30vw);flex:none;display:flex;flex-direction:column;gap:8px;overflow:auto;touch-action:pan-y}',
   '#scr-mncoach .co-side>*{flex:none}',
   '#scr-mncoach .co-h{font-weight:800;font-size:clamp(14px,3vh,19px)}',
   '#scr-mncoach .co-h2{font-weight:800;font-size:clamp(12px,2.5vh,15px);color:var(--acc)}',
   '#scr-mncoach .co-t{color:var(--mut);font-size:clamp(11px,2.4vh,14px);line-height:1.55}',
   '#scr-mncoach .co-pane{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px;touch-action:pan-y;padding-bottom:6px}',
   '#scr-mncoach .co-slots{display:flex;gap:10px;flex:none}',
   '#scr-mncoach .co-slot{flex:1;text-align:start;border:0;cursor:pointer;font-family:inherit;color:var(--txt);padding:12px 14px;display:flex;flex-direction:column;justify-content:flex-end;gap:3px;min-height:104px;background:linear-gradient(160deg,rgba(255,194,26,.16),rgba(12,9,4,.95) 62%);box-shadow:inset 0 3px 0 var(--acc),inset 0 0 0 1px var(--pes-edge);clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,16px 100%,0 calc(100% - 16px))}',
   '#scr-mncoach .co-slot.act{box-shadow:inset 0 3px 0 var(--acc),inset 0 0 0 2px rgba(255,255,255,.7),0 0 22px rgba(255,194,26,.25)}',
   '#scr-mncoach .co-st{font-size:clamp(10px,2.1vh,12px);color:var(--mut);font-weight:700}',
   '#scr-mncoach .co-sn{font-weight:800;font-size:clamp(15px,3.4vh,21px);line-height:1.2}',
   '#scr-mncoach .co-ss{font-size:clamp(10px,2.2vh,13px);color:var(--acc);font-weight:700}',
   '#scr-mncoach .co-league{display:flex;gap:6px;overflow-x:auto;overflow-y:hidden;padding:0 0 7px;flex:none;touch-action:pan-x}',
   '#scr-mncoach .co-league button{flex:none;min-height:32px;padding:0 13px;border:0;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04));color:var(--txt);font-weight:700;font-size:clamp(11px,2.3vh,13px);font-family:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}',
   '#scr-mncoach .co-league button.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
   '#scr-mncoach .co-clubs{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:7px;padding:1px 2px 2px;min-height:0;align-content:start;touch-action:pan-y}',
   '#scr-mncoach .co-cl{display:flex;align-items:center;gap:7px;padding:5px 8px;border:0;cursor:pointer;background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.03));box-shadow:inset 0 0 0 1px rgba(255,255,255,.13);color:var(--txt);font-weight:700;font-size:clamp(11px,2.2vh,13px);font-family:inherit;text-align:start;min-height:42px}',
   '#scr-mncoach .co-cl .co-cln{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
   '#scr-mncoach .co-cl b{font-size:clamp(10px,2vh,12px);opacity:.75;flex:none}',
   '#scr-mncoach .co-cl.low b{color:#7FD2FF;opacity:1}',
   '#scr-mncoach .co-cl.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
   '#scr-mncoach .co-cl.on b{opacity:.9;color:#08110a}',
   '#scr-mncoach .co-cl .crest{width:24px;height:24px;font-size:9px;flex:none}',
   '#scr-mncoach .co-foot{flex:none;display:flex;align-items:center;gap:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,.10)}',
   '#scr-mncoach .co-foot .btn{margin-inline-start:auto}',
   '#scr-mncoach .co-tabs{display:flex;gap:6px;flex:none}',
   '#scr-mncoach .co-tabs button{min-height:30px;padding:0 12px;border:0;cursor:pointer;font-family:inherit;font-weight:800;font-size:clamp(11px,2.4vh,14px);background:rgba(255,255,255,.08);color:var(--mut);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%)}',
   '#scr-mncoach .co-tabs button.on{background:linear-gradient(180deg,#FFDA7E,#E5AF26);color:#08110a;box-shadow:none}',
   '#scr-mncoach .co-tac-mode button{min-height:27px;padding:0 10px;font-size:clamp(10px,2.1vh,12px)}',
   '#scr-mncoach .co-round{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:clamp(11px,2.4vh,14px);font-weight:800;color:var(--acc)}',
   '#scr-mncoach .co-round i{font-style:normal;color:var(--mut);font-weight:700}',
   '#scr-mncoach .co-vs{display:flex;align-items:center;justify-content:center;gap:12px;padding:6px 0}',
   '#scr-mncoach .co-vs .crest{width:clamp(34px,8vh,48px);height:clamp(34px,8vh,48px);font-size:11px}',
   '#scr-mncoach .co-vs .co-vt{display:flex;flex-direction:column;align-items:center;gap:4px;width:42%;min-width:0}',
   '#scr-mncoach .co-vs .co-vt span{font-size:clamp(11px,2.4vh,14px);font-weight:800;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}',
   '#scr-mncoach .co-vs .co-vt small{font-size:clamp(10px,2.1vh,12px);color:var(--mut);font-weight:700}',
   '#scr-mncoach .co-vs .co-x{color:var(--mut);font-weight:800}',
   '#scr-mncoach .co-lu{border-top:1px solid rgba(255,255,255,.10);padding-top:7px;display:flex;flex-direction:column;gap:6px}',
   '#scr-mncoach .co-luh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:clamp(11px,2.3vh,13px);color:var(--mut);font-weight:700}',
   '#scr-mncoach .co-luh b{color:var(--txt)}',
   '#scr-mncoach .co-luh .btn{min-height:32px;padding:0 14px;font-size:clamp(11px,2.2vh,13px);margin-inline-start:auto}',
   '#scr-mncoach .co-xi{display:flex;flex-wrap:wrap;gap:5px}',
   '#scr-mncoach .co-xi span{font-size:clamp(10px,2.1vh,12px);font-weight:700;padding:3px 8px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);color:var(--txt);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}',
   '#scr-mncoach .co-xi span i{font-style:normal;color:var(--mut);margin-inline-start:4px;font-size:10px}',
   '#scr-mncoach .co-act{display:flex;gap:10px;padding:8px 0 2px;position:sticky;bottom:0;background:linear-gradient(180deg,rgba(10,9,6,0),rgba(10,9,6,.92) 30%)}',
   '#scr-mncoach .co-act .btn{flex:1}',
   '#scr-mncoach .co-last{display:flex;align-items:center;gap:8px;font-size:clamp(11px,2.3vh,13px);font-weight:800;padding:5px 9px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.10)}',
   '#scr-mncoach .co-last .co-w{color:#7CE38B}#scr-mncoach .co-last .co-d{color:#FFD15C}#scr-mncoach .co-last .co-l{color:#FF7A85}',
   '#scr-mncoach .co-tbl{width:100%;border-collapse:collapse;font-size:clamp(10px,2.1vh,13px);font-variant-numeric:tabular-nums}',
   '#scr-mncoach .co-tbl th{position:sticky;top:0;background:rgba(14,12,8,.98);color:var(--mut);font-weight:800;text-align:center;padding:4px 3px;font-size:clamp(9px,1.9vh,11px);box-shadow:inset 0 -1px 0 rgba(255,255,255,.14)}',
   '#scr-mncoach .co-tbl td{padding:4px 3px;text-align:center;font-weight:700;box-shadow:inset 0 -1px 0 rgba(255,255,255,.06)}',
   '#scr-mncoach .co-tbl td.co-nm{text-align:start;display:flex;align-items:center;gap:6px;min-width:0}',
   '#scr-mncoach .co-tbl td.co-nm .crest{width:18px;height:18px;font-size:7px;flex:none}',
   '#scr-mncoach .co-tbl td.co-nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
   '#scr-mncoach .co-tbl tr.me td{background:rgba(244,189,50,.14);color:#fff}',
   '#scr-mncoach .co-tbl tr.me td.co-pos{color:var(--acc)}',
   '#scr-mncoach .co-tbl td.co-pts{color:var(--acc);font-weight:800}',
   '#scr-mncoach .co-reslist{display:flex;flex-direction:column;gap:4px}',
   '#scr-mncoach .co-rl{display:flex;align-items:center;gap:8px;font-size:clamp(10px,2.1vh,13px);font-weight:700;padding:4px 8px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}',
   '#scr-mncoach .co-rl b{font-variant-numeric:tabular-nums;color:var(--txt)}',
   '#scr-mncoach .co-rl .co-rn{color:var(--mut);min-width:52px}',
   '#scr-mncoach .co-dot{width:9px;height:9px;flex:none;display:block;transform:rotate(45deg)}',
   '#scr-mncoach .co-dot.co-w{background:#7CE38B}','#scr-mncoach .co-dot.co-d{background:#FFD15C}','#scr-mncoach .co-dot.co-l{background:#FF7A85}',
   '#scr-mncoach .co-rl span.co-op{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-inline-start:auto;opacity:.8;max-width:45%}',
   '#scr-mncoach .co-card{display:flex;align-items:center;gap:9px}',
   '#scr-mncoach .co-card .crest{width:clamp(30px,7vh,42px);height:clamp(30px,7vh,42px);font-size:10px;flex:none}',
   '#scr-mncoach .co-stats{display:grid;grid-template-columns:1fr 1fr;gap:5px}',
   '#scr-mncoach .co-stats div{background:rgba(255,255,255,.05);padding:5px 8px;font-size:clamp(10px,2.1vh,12px);font-weight:700;color:var(--mut);display:flex;justify-content:space-between;gap:6px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}',
   '#scr-mncoach .co-stats div b{color:var(--txt);font-variant-numeric:tabular-nums}',
   '#scr-mncoach .co-lucols{flex:1;display:flex;gap:8px;min-height:0}',
   '#scr-mncoach .co-lucol{gap:2px}',
   '#scr-mncoach .co-lucol{flex:1;display:flex;flex-direction:column;gap:4px;min-width:0;overflow:auto;touch-action:pan-y}',
   '#scr-mncoach .co-lucol .co-lch{font-size:clamp(10px,2.1vh,12px);font-weight:800;color:var(--mut);position:sticky;top:0;background:rgba(14,12,8,.98);padding:2px 0}',
   '#scr-mncoach .co-pr{display:flex;align-items:center;gap:6px;border:0;cursor:pointer;font-family:inherit;text-align:start;padding:2px 7px;min-height:26px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.09);color:var(--txt);font-weight:700;font-size:clamp(9px,1.95vh,12px)}',
   '#scr-mncoach .co-pr .co-pn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}',
   '#scr-mncoach .co-pr .co-po{font-variant-numeric:tabular-nums;color:var(--acc);flex:none}',
   '#scr-mncoach .co-pr .co-pk{font-size:9px;color:var(--mut);flex:none}',
   '#scr-mncoach .co-pr.sel{box-shadow:inset 0 0 0 2px #FFD15C}',
   '#scr-mncoach .co-pr.just{box-shadow:inset 0 0 0 1px rgba(244,189,50,.6)}',
   '#scr-mncoach .co-end{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;flex:1;min-height:0}',
   '#scr-mncoach .co-end .co-pos{font-size:clamp(28px,8vh,46px);font-weight:800;color:var(--acc);line-height:1}',
   '#scr-mncoach .co-end .co-ot{font-size:clamp(15px,3.6vh,22px);font-weight:800}',
   '#scr-mncoach .co-end .co-os{color:var(--mut);font-size:clamp(11px,2.4vh,14px)}',
   '#scr-mncoach .co-slot{position:relative}',
   '#scr-mncoach .co-wipe{position:absolute;top:8px;inset-inline-end:8px;border:0;cursor:pointer;background:rgba(255,255,255,.10);color:#FF9AA2;font-family:inherit;font-weight:800;font-size:11px;padding:3px 9px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}',
   '#scr-mncoach .co-wipe:hover{background:rgba(255,122,133,.22)}',
   '#scr-mncoach .co-lf{background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.09);padding:8px 10px;display:flex;flex-direction:column;gap:4px;flex:none}',
   '#scr-mncoach .co-lfh{display:flex;align-items:center;gap:8px;font-size:clamp(11px,2.3vh,13px);font-weight:800;color:var(--acc)}',
   '#scr-mncoach .co-lfh b{margin-inline-start:auto;color:var(--txt);font-variant-numeric:tabular-nums}',
   '#scr-mncoach .co-cell{display:flex;justify-content:space-between;gap:8px;font-size:clamp(10px,2.1vh,12px);font-weight:700;color:var(--mut);padding:2px 0}',
   '#scr-mncoach .co-cell b{color:var(--txt);font-variant-numeric:tabular-nums}',
   '#scr-mncoach .co-bar{height:8px;background:rgba(255,255,255,.10);position:relative;overflow:hidden;flex:none}',
   '#scr-mncoach .co-bar i{position:absolute;top:0;bottom:0;inset-inline-start:0;display:block}',
   '#scr-mncoach .co-2col{display:grid;grid-template-columns:1fr 1fr;gap:4px 14px}',
   '#scr-mncoach .co-2col .co-cell{flex-direction:column;align-items:flex-start;gap:1px;padding:0}',
   '#scr-mncoach .co-2col .co-cell b{font-size:clamp(12px,2.5vh,15px)}',
   '#scr-mncoach .co-life{display:flex;flex-direction:column;gap:7px;flex:none}',
   '#scr-mncoach .co-badge{font-weight:800;font-size:clamp(11px,2.4vh,14px);padding:5px 12px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}',
   '#scr-mncoach .co-badge.co-ok{background:rgba(124,227,139,.16);color:#7CE38B}',
   '#scr-mncoach .co-badge.co-mid{background:rgba(255,209,92,.16);color:#FFD15C}',
   '#scr-mncoach .co-badge.co-bad{background:rgba(255,122,133,.18);color:#FF7A85}',
   '#scr-mncoach .co-hrow{display:flex;align-items:center;gap:8px;font-size:clamp(11px,2.3vh,13px);font-weight:800;color:var(--acc);padding-top:2px}',
   '#scr-mncoach .co-off{display:flex;align-items:center;gap:8px;padding:6px 9px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.10);font-size:clamp(10px,2.1vh,13px);font-weight:700}',
   '#scr-mncoach .co-off .crest{width:26px;height:26px;font-size:9px;flex:none}',
   '#scr-mncoach .co-off .co-ofn{display:flex;flex-direction:column;min-width:0;flex:1}',
   '#scr-mncoach .co-off .co-ofn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
   '#scr-mncoach .co-off .co-ofn small{color:var(--mut);font-size:clamp(9px,1.9vh,11px);font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
   '#scr-mncoach .co-off .btn{min-height:30px;padding:0 12px;font-size:clamp(10px,2.1vh,12px);flex:none}',
   '#scr-mncoach .co-pane>.co-foot{position:sticky;bottom:0;background:linear-gradient(180deg,rgba(10,9,6,.55),rgba(10,9,6,.99) 40%);padding:8px 0 5px}',
   '#scr-mncoach .co-lf .co-cell b{font-size:clamp(12px,2.5vh,15px)}',
   '#scr-mncoach .co-lf .co-cell b.co-bal{color:var(--acc);font-size:clamp(15px,3.2vh,20px)}',
   '#scr-mncoach .co-hist{display:flex;align-items:center;gap:7px;font-size:clamp(10px,2.1vh,12px);font-weight:700;padding:3px 7px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}',
  ].join('\n');
  (function(){var s=document.createElement('style');s.id='mncoachcss';s.textContent=CSS;(document.head||document.documentElement).appendChild(s);})();

  /* ---------- الشاشة ---------- */
  (function(){
    var sec=document.createElement('section');
    sec.className='screen';sec.id='scr-mncoach';
    sec.innerHTML=
      '<div class="topbar"><div><h2 class="ttl">كن مدرب</h2><div class="sub" id="coSub">قسم منفصل تمامًا عن مسيرة اللاعب</div></div>'+
        '<div class="row"><button class="btn ghost sm" id="coNew" type="button">مسيرة جديدة</button><button class="btn ghost sm" id="coBack" type="button">رجوع</button></div></div>'+
      '<div class="cobody"><div class="co-main" id="coMain"></div><div class="co-side panel" id="coSide"></div></div>';
    document.body.appendChild(sec);
  })();

  /* ---------- الحفظ (مفاتيح mn-coach-* بس) ---------- */
  function load(i){
    try{
      var s=JSON.parse(localStorage.getItem(SLOTS[i])||'null');
      if(!s||s.v!==VER||!s.teams||!s.teams.length||!s.rounds||!s.rounds.length)return null;
      if(!s.club&&!s.needClub)return null;
      s.record=s.record||{seasons:0,titles:0,promotions:0,relegations:0,played:0,won:0,drawn:0,lost:0,best:null};
      s.lineup=s.lineup||{form:'433',tac:'bal',swaps:[]};
      if(!s.lineup.form)s.lineup.form='433';if(!s.lineup.tac)s.lineup.tac='bal';if(s.lineup.tacMode!=='adaptive'&&s.lineup.tacMode!=='fixed')s.lineup.tacMode='fixed';if(!s.lineup.swaps)s.lineup.swaps=[];
      ensureLife(s);
      return s;
    }catch(e){return null;}
  }
  function save(){try{if(!state)return;state.v=VER;state.updated=Date.now();localStorage.setItem(SLOTS[slot],JSON.stringify(state));localStorage.setItem(KLAST,String(slot));}catch(e){}}
  function drop(){try{localStorage.removeItem(SLOTS[slot]);}catch(e){}state=null;}
  function lastSlot(){try{var v=+localStorage.getItem(KLAST);return (v===0||v===1)?v:0;}catch(e){return 0;}}

  /* ---------- الفرق والتشكيلة ---------- */
  function myIdx(){if(!state||!state.club)return -1;for(var i=0;i<state.teams.length;i++)if(sameTeam(state.teams[i],state.club))return i;return -1;}
  /* بنستخدم مسار الماتش السريع نفسه (qtSubXi) عشان التشكيلة اللي بتشوفها هي اللي هتلعب فعلًا */
  function xiOf(team,form,swaps){
    if(!team)return null;
    var oldA=QT.A,oldS=QT.presub,pm=QT.preMatch,oldHF=pm?pm.homeFormation:undefined;
    try{
      QT.A=team;QT.presub=(swaps||[]).slice();
      if(pm)pm.homeFormation=form||'433';
      return (typeof window.qtSubXi==='function')?window.qtSubXi():null;
    }catch(e){return null;}
    finally{QT.A=oldA;QT.presub=oldS;if(pm)pm.homeFormation=oldHF;}
  }
  function avgOv(p){
    if(!p||!p.xi||!p.xi.length)return null;
    var s=0,n=0;
    p.xi.forEach(function(x){if(x&&x.ov!=null){s+=(+x.ov||0);n++;}});
    return n?Math.round(s/n):null;
  }
  function myXI(){return state&&state.club?xiOf(state.club,state.lineup.form,state.lineup.swaps):null;}
  function oppPlan(opp){
    try{if(typeof window.qtAiPlan==='function')return window.qtAiPlan(opp,state.club);}catch(e){}
    return {form:'433',tac:'bal'};
  }

  /* ---------- المحاكاة (تقييم الفريقين + التشكيلة + الخطة) ---------- */
  function tacAgg(k){var t=tacObj(k);var p=(+t.press||0),ln=(+t.line||0),r=(+t.runs||0);return p*0.5+(ln/12)*0.25+(r||0.5)*0.25;}
  function simGoals(attOv,attTac,defOv,defTac,home){
    var A=tacAgg(attTac),D=tacAgg(defTac);
    var att=(+attOv||68)*(1+0.34*(A-0.55));
    var dfn=(+defOv||68)*(1-0.30*(D-0.55));
    var base=1.30*Math.pow(cl(att/dfn,0.42,2.4),3.0);
    base*=home?1.12:0.92;
    return pois(cl(base,0.12,4.8));
  }
  function simFx(f){
    var H=state.teams[f.h],A=state.teams[f.a];
    return [simGoals(+H.R||68,'bal',+A.R||68,'bal',true),simGoals(+A.R||68,'bal',+H.R||68,'bal',false)];
  }
  function simMine(fx){
    var meH=fx.h===myIdx();
    var opp=state.teams[meH?fx.a:fx.h];
    var xi=avgOv(myXI())||(+state.club.R||68);
    var pl=oppPlan(opp);
    var oxi=avgOv(xiOf(opp,pl.form,[]))||(+opp.R||68);
    var my=simGoals(xi,state.lineup.tac,oxi,pl.tac,meH);
    var op=simGoals(oxi,pl.tac,xi,state.lineup.tac,!meH);
    return meH?[my,op]:[op,my];
  }

  /* ---------- الجدول والجولات ---------- */
  function makeRounds(n){
    var idx=[],i;
    for(i=0;i<n;i++)idx.push(i);
    if(idx.length%2)idx.push(-1);
    var m=idx.length,rounds=[],r;
    for(r=0;r<m-1;r++){
      var rd=[];
      for(i=0;i<m/2;i++){
        var a=idx[i],b=idx[m-1-i];
        if(a<0||b<0)continue;
        rd.push(r%2?{h:b,a:a,hs:null,as:null}:{h:a,a:b,hs:null,as:null});
      }
      rounds.push(rd);
      idx.splice(1,0,idx.pop());
    }
    return rounds;
  }
  function table(){
    var rows=state.teams.map(function(t,i){return {i:i,t:t,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};});
    (state.rounds||[]).forEach(function(rd){rd.forEach(function(f){
      if(f.hs==null||f.as==null)return;
      var H=rows[f.h],A=rows[f.a];if(!H||!A)return;
      H.p++;A.p++;H.gf+=f.hs;H.ga+=f.as;A.gf+=f.as;A.ga+=f.hs;
      if(f.hs>f.as){H.w++;A.l++;H.pts+=3;}
      else if(f.hs<f.as){A.w++;H.l++;A.pts+=3;}
      else{H.d++;A.d++;H.pts++;A.pts++;}
    });});
    rows.sort(function(a,b){
      return (b.pts-a.pts)||((b.gf-b.ga)-(a.gf-a.ga))||(b.gf-a.gf)||String(a.t.name).localeCompare(String(b.t.name));
    });
    rows.forEach(function(r,k){r.pos=k+1;});
    return rows;
  }
  function myFixture(){
    if(!state||state.phase!=='season')return null;
    var rd=state.rounds[state.ri];if(!rd)return null;
    var me=myIdx();
    for(var i=0;i<rd.length;i++){if(rd[i].h===me||rd[i].a===me)return rd[i];}
    return null;
  }

  /* ---------- الرسم: الشاشات ---------- */
  function formLabel(f){for(var i=0;i<FORMS.length;i++)if(FORMS[i][0]===f)return FORMS[i][1];return '4-3-3';}
  function tabBtn(id,label){return '<button type="button" data-tab="'+id+'"'+(tab===id?' class="on"':'')+'>'+escH(label)+'</button>';}
  function render(){
    if(view==='setup')renderSetup();
    else if(!state||!state.club||view==='home')renderHome();
    else if(view==='lineup')renderLineup();
    else if(view==='ended')renderEnded();
    else renderSeason();
  }

  function renderHome(){
    view='home';
    var h='<div class="co-pane"><div class="co-h">مسيرتك كمدرب</div>'+
      '<div class="co-t">اختار نادي وابدأ موسم في الدوري. قبل كل ماتش تختار التشكيلة والخطة، وبعدين تلعبها بنفسك أو تحاكيها.</div>'+
      '<div class="co-slots">',i,s,rec;
    for(i=0;i<2;i++){
      s=load(i);rec=s?s.record:null;
      h+='<div class="co-slot'+(i===slot&&s&&s.club?' act':'')+'" data-slot="'+i+'" role="button" tabindex="0">'+
        '<span class="co-st">الخانة '+(i+1)+'</span>';
      if(s&&s.club){
        h+='<span class="co-sn">'+escH(tName(s.club))+'</span>'+
           '<span class="co-ss">'+escH('الموسم '+(s.season||1))+' · '+escH(lgName(s.cc))+((rec&&rec.titles)?' · '+rec.titles+'★':'')+'</span>'+
           '<button class="co-wipe" type="button" data-wipe="'+i+'">مسح</button>';
      }else{
        h+='<span class="co-sn">مسيرة جديدة</span><span class="co-ss">نادي من الدرجة الأدنى</span>';
      }
      h+='</div>';
    }
    h+='</div>';
    h+='<div class="co-foot"><span class="co-t">مسيرة المدرب محفوظة في خانتها، ومالهاش علاقة بمسيرة اللاعب.</span>'+
       (state&&state.club?'<button class="btn" data-open="1" type="button">كمّل</button>':'')+'</div>';
    h+='</div>';
    $('coMain').innerHTML=h;
    $('coSide').innerHTML=sideHomeHTML();
    $('coSub').textContent='قسم منفصل تمامًا عن مسيرة اللاعب';
    $('coNew').style.display='none';
  }
  function sideHomeHTML(){
    var h='<div class="co-h2">مسيرتك كمدرب — الأرقام</div>',rec=(state&&state.record)?state.record:null;
    if(!rec||!rec.played)return h+'<div class="co-t">لسه مفيش ماتشات. ابدأ مسيرة واختار نادي.</div>';
    var wr=rec.played?Math.round(rec.won/rec.played*100):0;
    h+='<div class="co-stats">'+
      '<div><span>'+escH('مواسم')+'</span><b>'+(rec.seasons||0)+'</b></div>'+
      '<div><span>'+escH('بطولات')+'</span><b>'+(rec.titles||0)+'</b></div>'+
      '<div><span>'+escH('نسبة الفوز')+'</span><b>'+wr+'%</b></div>'+
      '<div><span>'+escH('ماتشات')+'</span><b>'+(rec.played||0)+'</b></div>'+
      '</div>';
    return h;
  }

  var setupClubs=null;
  function renderSetup(){
    view='setup';
    var lg=qtLeagues(),i,h='';
    if(!selCC||lg.indexOf(selCC)<0)selCC=lg[0];
    h+='<div class="co-league" id="coLeagues">';
    for(i=0;i<lg.length;i++)h+='<button type="button" data-cc="'+lg[i]+'"'+(lg[i]===selCC?' class="on"':'')+'>'+escH(lgName(lg[i]))+'</button>';
    h+='</div>';
    setupClubs=qtClubs(selCC).slice().sort(function(a,b){return (+a.R||0)-(+b.R||0);});
    var half=Math.floor(setupClubs.length/2);
    h+='<div class="co-clubs" id="coClubs">';
    for(i=0;i<setupClubs.length;i++){
      var t=setupClubs[i],on=!!(selClub&&sameTeam(selClub,t));
      h+='<button type="button" class="co-cl'+(i<half?' low':'')+(on?' on':'')+'" data-i="'+i+'">'+crest(t)+'<span class="co-cln">'+escH(tName(t))+'</span><b>'+(+t.R||0)+'</b></button>';
    }
    h+='</div>';
    h+='<div class="co-foot"><span class="co-t">الفرق الضعيفة الأول — ابدأ من الدرجة الأدنى.</span>'+
       '<button class="btn" id="coStart" data-start="1" type="button"'+(selClub?'':' disabled')+'>ابدأ الموسم</button></div>';
    $('coMain').innerHTML='<div class="co-pane">'+h+'</div>';
    var R2=selClub?(+selClub.R||62):0,sal2=selClub?salaryFor(R2):0;
    $('coSide').innerHTML='<div class="co-h2">نادي جديد</div><div class="co-t">اختار الدوري والنادي اللي هتدربه. هتلاقي كل فرق الدوري في الجدول، وكل جولة بتلعب ماتش واحد — تكسب نقاط وتطلع في الترتيب.</div>'+
      (selClub?'<div class="co-card" style="margin-top:8px">'+crest(selClub)+'<div><div class="co-h">'+escH(tFull(selClub))+'</div><div class="co-t">'+escH(lgName(selCC))+' · '+(+selClub.R||0)+'</div></div></div>'+
        '<div class="co-lf" style="margin-top:8px"><div class="co-lfh">'+escH('العقد المتوقع')+'<b>'+escH(seasonsTxt(3,true))+'</b></div>'+
        '<div class="co-cell"><span>'+escH('الراتب / موسم')+'</span><b>'+escH(moneyK(sal2))+'</b></div>'+
        '<div class="co-cell"><span>'+escH('ميزانية النادي')+'</span><b>'+escH(moneyK(budgetFor(R2,sal2)))+'</b></div>'+
        '<div class="co-cell"><span>'+escH('هدف الإدارة')+'</span><b>'+escH('المركز '+boardTarget({club:selClub,teams:setupClubs}))+'</b></div></div>':'') ;
    $('coSub').textContent='اختار نادي وابدأ موسم';
    $('coNew').style.display='none';
  }

  function lastHTML(){
    var L=state.last;if(!L)return '';
    var cls=L.res==='w'?'co-w':(L.res==='d'?'co-d':'co-l');
    var txt=L.res==='w'?'فزت':(L.res==='d'?'تعادلت':'خسرت');
    return '<div class="co-last"><span class="'+cls+'">'+escH(txt)+'</span><b>'+L.my+' - '+L.op+'</b><span style="opacity:.75">'+escH('الجولة '+L.round)+'</span><span style="margin-inline-start:auto;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:40%">'+escH(L.opp)+'</span></div>';
  }
  function matchHTML(fx){
    var h=lastHTML();
    if(!fx)return h+'<div class="co-t">خلصت جولات الموسم.</div>';
    var meH=fx.h===myIdx(),opp=state.teams[meH?fx.a:fx.h];
    var p=myXI(),xi=avgOv(p),op=oppPlan(opp),oxi=avgOv(xiOf(opp,op.form,[]));
    h+='<div class="co-round">'+escH('الجولة '+Math.min(state.ri+1,state.rounds.length))+' <i>من '+state.rounds.length+'</i> <i>·</i> '+escH(meH?'على أرضك':'خارج أرضك')+'</div>';
    h+='<div class="co-vs">'+
      '<div class="co-vt">'+crest(state.club)+'<span>'+escH(tName(state.club))+'</span><small>'+escH('قوة التشكيلة')+' '+(xi||(+state.club.R||0))+'</small></div>'+
      '<div class="co-x">×</div>'+
      '<div class="co-vt">'+crest(opp)+'<span>'+escH(tName(opp))+'</span><small>'+escH('قوة التشكيلة')+' '+(oxi||(+opp.R||0))+'</small></div></div>';
    h+='<div class="co-lu"><div class="co-luh">'+escH('التشكيلة')+' <b>'+escH(formLabel(state.lineup.form))+'</b> · '+escH('الخطة')+' <b>'+escH(tacName(state.lineup.tac))+'</b> · '+escH(state.lineup.tacMode==='adaptive'?'تكيف حسب النتيجة':'التزام بالخطة')+
      '<button class="btn ghost sm" data-lu="1" type="button">'+escH('عدّل التشكيلة')+'</button></div>';
    h+='<div class="co-xi">'+(p&&p.xi?p.xi.map(function(x){return '<span>'+escH(String(x.n||''))+'<i>'+escH(String(x.r||''))+'</i></span>';}).join(''):'')+'</div></div>';
    h+='<div class="co-act"><button class="btn" data-play="1" type="button">'+escH('العب الماتش')+'</button>'+
       '<button class="btn ghost" data-sim="1" type="button">'+escH('محاكاة')+'</button></div>';
    return h;
  }
  function tableHTML(tbl){
    var me=myIdx(),h='<table class="co-tbl"><thead><tr><th>#</th><th style="text-align:start">'+escH('الفريق')+'</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>Pts</th></tr></thead><tbody>';
    for(var i=0;i<tbl.length;i++){
      var r=tbl[i];
      h+='<tr'+(r.i===me?' class="me"':'')+'><td class="co-pos">'+r.pos+'</td>'+
        '<td class="co-nm">'+crest(r.t)+'<span>'+escH(tName(r.t))+'</span></td>'+
        '<td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+r.gf+'</td><td>'+r.ga+'</td><td class="co-pts">'+r.pts+'</td></tr>';
    }
    return h+'</tbody></table>';
  }
  function resultsHTML(){
    var me=myIdx(),out=[],i,j;
    for(i=0;i<state.rounds.length;i++){
      var rd=state.rounds[i];
      for(j=0;j<rd.length;j++){
        var f=rd[j];
        if(f.hs==null||(f.h!==me&&f.a!==me))continue;
        var my=f.h===me?f.hs:f.as,op=f.h===me?f.as:f.hs,opp=state.teams[f.h===me?f.a:f.h];
        out.push({round:i+1,my:my,op:op,res:my>op?'w':(my<op?'l':'d'),opp:opp,home:f.h===me});
      }
    }
    if(!out.length)return '<div class="co-t">مفيش نتايج لسه — العب أول ماتش</div>';
    var h='<div class="co-reslist">';
    for(i=out.length-1;i>=0;i--){
      var L=out[i],cls=L.res==='w'?'co-w':(L.res==='d'?'co-d':'co-l');
      h+='<div class="co-rl"><span class="co-rn">'+escH('جولة '+L.round)+'</span><i class="co-dot '+cls+'"></i><b>'+L.my+' - '+L.op+'</b><span class="co-op">'+escH((L.home?'ضد ':'في ')+tName(L.opp))+'</span></div>';
    }
    return h+'</div>';
  }
  /* ---------- شاشة الحياة: العقد والفلوس والإدارة والسمعة ---------- */
  function offersHTML(sacked){
    var L=state.life||{},ofs=L.offers||[],i,h='';
    h+='<div class="co-hrow">'+escH('عروض من أندية')+'</div>';
    if(!ofs.length)return h+'<div class="co-t">'+escH(sacked?'مفيش عروض دلوقتي — اختار نادي بنفسك.':'مفيش عروض دلوقتي — كمّل مع ناديك.')+'</div>';
    for(i=0;i<ofs.length;i++){
      var o=ofs[i],c=o.club||{};
      h+='<div class="co-off">'+crest(c)+
        '<div class="co-ofn"><span>'+escH(tName(c))+'</span><small>'+escH(lgName(o.cc)+' · تقييم '+(+o.R||+c.R||0)+' · '+seasonsTxt(o.seasons)+' · '+moneyK(o.salary)+' / موسم')+'</small></div>'+
        '<button class="btn" type="button" data-offer="'+i+'">'+escH('اقبل')+'</button></div>';
    }
    return h;
  }
  function renderLife(){
    var L=state.life||(state.life=defLife(state)),tbl=table(),me=myIdx(),myRow=null,i;
    for(i=0;i<tbl.length;i++)if(tbl[i].i===me)myRow=tbl[i];
    var conf=Math.round(+L.conf||0),rep=Math.round(+L.rep||0),rr=repRating(rep);
    var cs=+L.contract.seasons||0;
    var h='<div class="co-life">';
    h+='<div class="co-lf"><div class="co-lfh">'+escH('العقد')+'<b>'+escH(seasonsTxt(cs,true))+'</b></div>'+
      '<div class="co-cell"><span>'+escH('الرصيد')+'</span><b class="co-bal">'+escH(moneyK(L.balance))+'</b></div>'+
      '<div class="co-cell"><span>'+escH('الراتب / موسم')+'</span><b>'+escH(moneyK(L.contract.salary))+'</b></div>'+
      '<div class="co-cell"><span>'+escH('ميزانية النادي')+'</span><b>'+escH(moneyK(L.budget))+'</b></div>'+
      '<div class="co-cell"><span>'+escH('كسبت الموسم ده')+'</span><b>'+escH(moneyK(L.earned))+'</b></div>'+
      '</div>';
    h+='<div class="co-lf"><div class="co-lfh">'+escH('ثقة الإدارة')+'<b>'+conf+'%</b></div>'+
      '<div class="co-bar"><i style="width:'+conf+'%;background:'+confCol(conf)+'"></i></div>'+
      '<div class="co-t">'+escH(confText(conf))+'</div>'+
      '<div class="co-cell"><span>'+escH('هدف الموسم')+'</span><b>'+escH('المركز '+(+L.target||'-')+' من '+tbl.length)+'</b></div>'+
      (myRow?'<div class="co-cell"><span>'+escH('انت دلوقتي')+'</span><b>'+escH('المركز '+myRow.pos)+'</b></div>':'')+
      '</div>';
    h+='<div class="co-lf"><div class="co-lfh">'+escH('السمعة')+'<b>'+rep+'</b></div>'+
      '<div class="co-bar"><i style="width:'+rep+'%;background:linear-gradient(90deg,#7FD2FF,#FFDA7E)"></i></div>'+
      '<div class="co-t">'+escH(repTier(rep))+'</div>'+
      '<div class="co-t">'+escH('أندية بتفكر فيك بتقييم حوالي '+rr)+'</div>'+
      (Math.round(L.rep-L.rep0)>=1?'<div class="co-cell"><span>'+escH('الفرق من أول الموسم')+'</span><b style="color:#7CE38B">+'+Math.round(L.rep-L.rep0)+'</b></div>':'')+
      '</div>';
    var hist=L.hist||[];
    if(hist.length){
      h+='<div class="co-hrow">'+escH('سجل المواسم')+'</div>';
      for(i=0;i<Math.min(hist.length,6);i++){
        var s2=hist[i],vc=s2.verdict==='back'?'co-w':(s2.verdict==='warn'?'co-d':'co-l');
        h+='<div class="co-hist"><i class="co-dot '+vc+'"></i><b>'+escH('موسم '+s2.season)+'</b>'+
          '<span style="opacity:.8">'+escH(tName({name:s2.club,short:s2.club}))+'</span>'+
          '<span style="margin-inline-start:auto">'+escH('المركز '+s2.pos)+'</span>'+
          '<span style="color:var(--acc)">'+escH('سمعة '+s2.rep)+'</span></div>';
      }
    }
    return h+'</div>';
  }

  function sideSeasonHTML(myRow,tbl){
    var rec=state.record||{},wr=rec.played?Math.round(rec.won/rec.played*100):0;
    var LF=state.life||(state.life=defLife(state)),lconf=Math.round(+LF.conf||0);
    var h='<div class="co-card">'+crest(state.club)+'<div style="min-width:0"><div class="co-h">'+escH(tFull(state.club))+'</div><div class="co-t">'+escH(lgName(state.cc))+' · '+escH('الموسم '+state.season)+'</div></div></div>';
    h+='<div class="co-lf"><div class="co-lfh">'+escH('الحياة')+'<b>'+escH(moneyK(LF.balance))+'</b></div>'+
      '<div class="co-cell"><span>'+escH('ثقة الإدارة')+'</span><b>'+lconf+'%</b></div>'+
      '<div class="co-bar"><i style="width:'+lconf+'%;background:'+confCol(lconf)+'"></i></div>'+
      '<div class="co-cell"><span>'+escH('السمعة')+'</span><b>'+Math.round(+LF.rep||0)+'</b></div>'+
      '<div class="co-cell"><span>'+escH('هدف الموسم')+'</span><b>'+escH('المركز '+(+LF.target||'-'))+'</b></div>'+
      '<div class="co-cell"><span>'+escH('الراتب / موسم')+'</span><b>'+escH(moneyK(LF.contract.salary))+'</b></div></div>';
    if(myRow)h+='<div class="co-stats">'+
      '<div><span>'+escH('المركز')+'</span><b>'+myRow.pos+' / '+tbl.length+'</b></div>'+
      '<div><span>'+escH('النقاط')+'</span><b>'+myRow.pts+'</b></div>'+
      '<div><span>'+escH('فزت')+'</span><b>'+myRow.w+'</b></div>'+
      '<div><span>'+escH('تعادلت')+'</span><b>'+myRow.d+'</b></div>'+
      '<div><span>'+escH('خسرت')+'</span><b>'+myRow.l+'</b></div>'+
      '<div><span>'+escH('له/عليه')+'</span><b>'+myRow.gf+' / '+myRow.ga+'</b></div>'+
      '</div>';
    h+='<div class="co-h2" style="margin-top:4px">'+escH('مسيرتك كمدرب — الأرقام')+'</div><div class="co-stats">'+
      '<div><span>'+escH('مواسم')+'</span><b>'+(rec.seasons||0)+'</b></div>'+
      '<div><span>'+escH('بطولات')+'</span><b>'+(rec.titles||0)+'</b></div>'+
      '<div><span>'+escH('نسبة الفوز')+'</span><b>'+wr+'%</b></div>'+
      '<div><span>'+escH('أحسن مركز')+'</span><b>'+(rec.best||'-')+'</b></div>'+
      '</div>';
    return h;
  }
  function renderSeason(){
    view='season';
    var tbl=table(),myRow=null,me=myIdx(),i;
    for(i=0;i<tbl.length;i++)if(tbl[i].i===me)myRow=tbl[i];
    $('coSub').textContent=tFull(state.club)+' · '+lgName(state.cc)+' · '+('الموسم '+state.season);
    $('coNew').style.display='';
    var h='<div class="co-tabs">'+tabBtn('match','الماتش الجاي')+tabBtn('table','الجدول')+tabBtn('res','نتايجي')+tabBtn('life','الحياة')+'</div><div class="co-pane">';
    if(tab==='table')h+=tableHTML(tbl);
    else if(tab==='res')h+=resultsHTML();
    else if(tab==='life')h+=renderLife();
    else h+=matchHTML(myFixture());
    h+='</div>';
    $('coMain').innerHTML=h;
    $('coSide').innerHTML=sideSeasonHTML(myRow,tbl);
  }

  function renderLineup(){
    view='lineup';
    var p=myXI(),i,h='';
    h+='<div class="co-tabs" style="flex-wrap:wrap">';
    for(i=0;i<FORMS.length;i++)h+='<button type="button" data-form="'+FORMS[i][0]+'"'+(state.lineup.form===FORMS[i][0]?' class="on"':'')+'>'+FORMS[i][1]+'</button>';
    h+='</div>';
    h+='<div class="co-tabs" style="flex-wrap:wrap">';
    for(i=0;i<TACS.length;i++){
      var k=TACS[i];
      h+='<button type="button" data-tac="'+k+'"'+(state.lineup.tac===k?' class="on"':'')+' title="'+escH(tacObj(k).d||'')+'">'+escH(tacName(k))+'</button>';
    }
    h+='</div>';
    h+='<div class="co-t">طريقة تطبيق الخطة</div><div class="co-tabs co-tac-mode" style="flex-wrap:wrap">'+
      '<button type="button" data-tac-mode="fixed"'+(state.lineup.tacMode!=='adaptive'?' class="on"':'')+'>التزم بالخطة المختارة</button>'+
      '<button type="button" data-tac-mode="adaptive"'+(state.lineup.tacMode==='adaptive'?' class="on"':'')+'>تكيّف حسب النتيجة</button></div>';
    h+='<div class="co-t">دوس على لاعب في الملعب وبعدين على بديل عشان تبدّل</div>';
    h+='<div class="co-lucols">';
    h+='<div class="co-lucol"><div class="co-lch">'+escH('في الملعب')+'</div>';
    if(p&&p.xi)p.xi.forEach(function(x){
      h+='<button type="button" class="co-pr'+(pickOut&&pickOut===x.n?' sel':'')+'" data-xi="'+escH(String(x.n))+'" data-ov="'+(x.ov||0)+'"><span class="co-pk">'+escH(String(x.r||''))+'</span><span class="co-pn">'+escH(String(x.n||''))+'</span><span class="co-po">'+Math.round(x.ov||0)+'</span></button>';
    });
    h+='</div>';
    h+='<div class="co-lucol"><div class="co-lch">'+escH('البدلاء')+'</div>';
    if(p&&p.bench)p.bench.forEach(function(x){
      h+='<button type="button" class="co-pr" data-bn="'+escH(String(x.n))+'" data-ov="'+(x.ov||0)+'"><span class="co-pk">'+escH(String(x.r||''))+'</span><span class="co-pn">'+escH(String(x.n||''))+'</span><span class="co-po">'+Math.round(x.ov||0)+'</span></button>';
    });
    h+='</div></div>';
    h+='<div class="co-foot"><span class="co-t">'+escH('قوة التشكيلة')+' '+(avgOv(p)||0)+'</span><button class="btn" data-lu-done="1" type="button">'+escH('تمام')+'</button></div>';
    $('coMain').innerHTML='<div class="co-pane" style="gap:7px">'+h+'</div>';
    $('coSide').innerHTML='<div class="co-h2">'+escH('التشكيلة والخطة')+'</div><div class="co-t">'+escH('التشكيلة بتتطبق على الماتش الجاي وعلى المحاكاة كمان، والخطة الفريق بيلعب بيها فعلًا في المحرك.')+'</div>';
    $('coSub').textContent=tFull(state.club)+' · '+('التشكيلة والخطة');
    $('coNew').style.display='';
  }

  function renderEnded(){
    view='ended';
    var o=state.outcome||{pos:0,type:'stay'},tbl=table(),me=myIdx(),myRow=null,i;
    for(i=0;i<tbl.length;i++)if(tbl[i].i===me)myRow=tbl[i];
    var L=state.life||(state.life=defLife(state));
    var labels={champion:'بطل الدوري',promotion:'طلعت لدوري أعلى',stay:'كملت مع نفس النادي',relegation:'هبطت',sacked:'اتقالدت'};
    var rv=(o.review&&o.review.verdict)?o.review:{verdict:'back',target:+L.target||0,met:true,margin:0};
    var vt={back:'الإدارة ساندة فيك',warn:'الإدارة محذرة',sack:'الإدارة قررت الاستغناء عنك'};
    var vc={back:'co-ok',warn:'co-mid',sack:'co-bad'};
    var sacked=(o.type==='sacked'||rv.verdict==='sack');
    var earn=(+o.earned||Math.round(+L.earned||0)),bon=+o.bonus||0;
    var h='<div class="co-pane"><div class="co-end" style="flex:none;padding-bottom:2px">';
    h+='<div class="co-h2">'+escH('خلص الموسم')+'</div>';
    h+='<div class="co-pos">'+(myRow?myRow.pos:'-')+'</div>';
    h+='<div class="co-t">'+escH('المركز '+(myRow?myRow.pos:'-')+' من '+tbl.length)+'</div>';
    h+='<div class="co-t">'+escH('هدف الإدارة: المركز '+(+rv.target||+L.target||'-'))+'</div>';
    if(!sacked&&o.type!=='stay')h+='<div class="co-ot">'+escH(labels[o.type]||'')+'</div>';
    h+='<div class="co-badge '+vc[rv.verdict]+'">'+escH(vt[rv.verdict]||'')+'</div>';
    h+='<div class="co-t">'+escH('كسبت الموسم ده '+moneyK(earn))+(bon?'<span class="co-t"> · '+escH('منهم مكافأة '+moneyK(bon))+'</span>':'')+'</div>';
    if(o.renewed)h+='<div class="co-t">'+escH('الإدارة جددت عقدك: '+seasonsTxt(+L.contract.seasons)+' بـ '+moneyK(L.contract.salary)+' / موسم')+'</div>';
    h+='<div class="co-t">'+escH('الرصيد بقى '+moneyK(L.balance))+' · '+escH('السمعة '+Math.round(L.rep)+' ('+repTier(L.rep)+')')+'</div>';
    h+='</div>';
    h+='<div style="padding-bottom:56px;display:flex;flex-direction:column;gap:7px">'+offersHTML(sacked)+'</div>';
    h+='<div class="co-foot"><span class="co-t">'+escH(sacked?'دي أندية مستواها قريب من سمعتك — اقبل واحد أو اختار نادي بنفسك.':'تقدر تقبل عرض وتغيّر نادي بعقد جديد، أو تكمّل مع ناديك.')+'</span>'+
      '<button class="btn'+(sacked?' ghost':'')+'" data-newseason="1" type="button">'+escH(sacked?'اختار نادي بنفسي':'الموسم الجديد')+'</button></div>';
    h+='</div>';
    $('coMain').innerHTML=h;
    $('coSide').innerHTML=sideSeasonHTML(myRow,tbl);
    $('coSub').textContent=tFull(state.club)+' · نهاية الموسم '+state.season;
    $('coNew').style.display='';
  }


  /* ---------- بدء مسيرة ---------- */
  function startCareer(cc,club){
    var teams=qtClubs(cc).map(teamOf);
    var carry=(state&&state.needClub)?state:null;
    var keep=carry&&carry.record?carry.record:null;
    var oldLife=carry&&carry.life?carry.life:null;
    var nextSeason=1;
    if(oldLife&&Array.isArray(oldLife.hist)&&oldLife.hist.length)nextSeason=(+oldLife.hist[0].season||1)+1;
    state={v:VER,cc:cc,club:teamOf(club),teams:teams,season:nextSeason,ri:0,rounds:makeRounds(teams.length),
      lineup:{form:'433',tac:'bal',tacMode:'fixed',swaps:[]},phase:'season',outcome:null,last:null,
      record:keep||{seasons:0,titles:0,promotions:0,relegations:0,played:0,won:0,drawn:0,lost:0,best:null},
      created:Date.now(),updated:Date.now()};
    state.life=defLife(state);
    if(oldLife){
      state.life.rep=cl(+oldLife.rep||28,15,99);
      state.life.rep0=state.life.rep;
      state.life.balance=Math.max(0,+oldLife.balance||0);
      state.life.hist=Array.isArray(oldLife.hist)?oldLife.hist:[];
    }
    save();
    view='season';tab='match';pickOut=null;
    try{SFX.init();}catch(e){}
    render();
  }


  /* ---------- الماتش: اللعب في المحرك ---------- */
  function startMatch(){
    if(!state||state.phase!=='season'||App.match)return;
    var fx=myFixture();if(!fx)return;
    var meH=fx.h===myIdx(),opp=state.teams[meH?fx.a:fx.h];
    if(typeof window.qtStart!=='function'){toastMsg('تعذر بدء المباراة. حاول مرة أخرى');return;}
    var A=teamOf(state.club),B=teamOf(opp),oldHF=QT.preMatch?QT.preMatch.homeFormation:undefined;
    try{A.nm=qtNm(A);B.nm=qtNm(B);}catch(e){}
    A.tac=state.lineup.tac;A.tacMode=state.lineup.tacMode==='adaptive'?'adaptive':'fixed';
    pending={fx:fx,meH:meH,opp:tName(opp),round:state.ri+1};
    /* نفس مسار المباراة السريعة بالظبط: QT.A/QT.B + qtStart */
    try{
      QT.A=A;QT.B=B;QT.presub=(state.lineup.swaps||[]).slice();QT.presubAway=[];QT._squadCache={};
      QT.form=state.lineup.form;
      if(QT.preMatch)QT.preMatch.homeFormation=state.lineup.form;
      window.__MN_MODE='coach';window.qtStart();
    }catch(err){
      pending=null;window.__MN_QUICK_STARTING=false;
      if(QT.preMatch)QT.preMatch.homeFormation=oldHF;
      try{console.error('coach match start failed',err);}catch(e){}
      toastMsg('تعذر بدء المباراة. حاول مرة أخرى');
      return;
    }
    if(QT.preMatch)QT.preMatch.homeFormation=oldHF;
    var m=App.match;
    if(!m){pending=null;toastMsg('تعذر بدء المباراة. حاول مرة أخرى');return;}
    m.onEnd=coachEnd;
    m.comp='كن مدرب · الجولة '+(state.ri+1);
    try{
      var ct=$('compTag'),ic=$('inComp');
      if(ct)ct.textContent=m.comp;if(ic)ic.textContent=m.comp;
    }catch(e){}
    try{SFX.init();}catch(e){}
  }
  function coachEnd(r){
    try{App.match=null;}catch(e){}
    try{Comm.stop();SFX.rain(false);}catch(e){}
    var p=pending;pending=null;
    if(!state||!p||!r)return;
    /* أنا دايمًا صاحب الأرض في المحرك (زي الماتش السريع)، فالنناتيج بتتقلب لو أنا الضيف في الجدول */
    var hg=r.score?+r.score[0]:0,ag=r.score?+r.score[1]:0;
    var fh=p.meH?hg:ag,fa=p.meH?ag:hg;
    finishRound(p.fx,fh,fa);
    tab='match';
    try{render();show('mncoach');document.body.classList.add('pes-menu');}catch(e){}
  }

  /* ---------- الماتش: المحاكاة ---------- */
  function simulateMine(){
    if(!state||state.phase!=='season'||App.match)return;
    var fx=myFixture();if(!fx)return;
    var s=simMine(fx);
    finishRound(fx,s[0],s[1]);
    tab='match';
    render();
  }

  /* ---------- الجولة والموسم ---------- */
  function finishRound(fx,hg,ag){
    fx.hs=hg;fx.as=ag;
    var rd=state.rounds[state.ri],i;
    for(i=0;i<rd.length;i++){
      if(rd[i]===fx||rd[i].hs!=null)continue;
      var s=simFx(rd[i]);
      rd[i].hs=s[0];rd[i].as=s[1];
    }
    var me=myIdx(),meH=fx.h===me,my=meH?hg:ag,op=meH?ag:hg;
    var res=my>op?'w':(my<op?'l':'d');
    var rec=state.record;
    rec.played=(rec.played||0)+1;
    if(res==='w')rec.won=(rec.won||0)+1;else if(res==='d')rec.drawn=(rec.drawn||0)+1;else rec.lost=(rec.lost||0)+1;
    state.last={round:state.ri+1,my:my,op:op,res:res,opp:tName(state.teams[meH?fx.a:fx.h])};
    lifeMatch(res,+state.club.R||68,+state.teams[meH?fx.a:fx.h].R||68);
    accrue();
    state.ri++;
    if(state.ri>=state.rounds.length)endSeason();else save();
  }
  function endSeason(){
    var tbl=table(),me=myIdx(),n=tbl.length,pos=0,i;
    for(i=0;i<tbl.length;i++)if(tbl[i].i===me)pos=tbl[i].pos;
    var rec=state.record;
    rec.seasons=(rec.seasons||0)+1;
    if(pos===1)rec.titles=(rec.titles||0)+1;
    if(!rec.best||pos<rec.best)rec.best=pos;
    var out={pos:pos,n:n,type:'stay',newClub:null};
    if(pos===1)out.type='champion';
    else if(pos<=3)out.type='promotion';
    else if(pos>n-3)out.type='relegation';
    if(out.type==='promotion')rec.promotions=(rec.promotions||0)+1;
    if(out.type==='relegation')rec.relegations=(rec.relegations||0)+1;

    var L=state.life||(state.life=defLife(state));
    var rv=boardReview(pos,n),met=pos<=(+L.target||n),sal=+L.contract.salary||0;
    /* الإدارة والسمعة */
    L.conf=cl((+L.conf||58)+(met?6:-6),0,100);
    L.rep=cl((+L.rep||28)+(pos===1?7:(out.type==='promotion'?5:(out.type==='relegation'?-5:0)))+(met?2:-1),15,99);
    if(rv.verdict==='sack')L.rep=cl(L.rep-3,15,99);
    /* مكافآت آخر الموسم على الرصيد */
    var bonus=0;
    if(pos===1)bonus+=sal*0.5;else if(out.type==='promotion')bonus+=sal*0.25;
    if(met)bonus+=sal*0.1;
    bonus=Math.round(bonus);
    L.balance=Math.round(((+L.balance||0)+bonus)*10)/10;
    L.earned=Math.round(((+L.earned||0)+bonus)*10)/10;
    /* العقد: بينقص موسم، ولو خلص والإدارة ساندة بيتجدد */
    L.contract.seasons=Math.max(0,(+L.contract.seasons||1)-1);
    var renewed=false;
    if(rv.verdict!=='sack'&&L.contract.seasons<=0){
      L.contract.seasons=2;
      L.contract.salary=Math.round((sal*1.08)/10)*10;
      renewed=true;
    }
    if(rv.verdict==='sack')L.contract.seasons=0;
    /* عروض من أندية مستواها قريب من سمعته */
    L.offers=makeOffers();
    L.review={verdict:rv.verdict,score:rv.score,target:+L.target||n,met:met,margin:rv.margin};
    out.review=L.review;
    out.renewed=renewed;
    out.earned=Math.round(+L.earned||0);
    out.bonus=bonus;
    out.offers=L.offers;
    out.sacked=(rv.verdict==='sack');
    if(out.sacked)out.type='sacked';
    L.hist.unshift({season:state.season,pos:pos,n:n,club:tName(state.club),cc:state.cc,
      conf:Math.round(L.conf),rep:Math.round(L.rep),target:+L.target||n,verdict:rv.verdict,earned:Math.round(+L.earned||0)});
    if(L.hist.length>12)L.hist.length=12;
    L.earned=0;L.bonus=0;
    state.outcome=out;state.phase='ended';
    save();
    view='ended';
    render();
  }
  function newSeason(){
    var o=state.outcome||{};
    if(o.type==='sacked'||(o.review&&o.review.verdict==='sack')){
      state.club=null;state.needClub=true;state.phase='season';state.outcome=null;state.last=null;
      save();
      view='setup';selClub=null;selCC=state.cc||qtLeagues()[0];
      render();
      return;
    }
    beginSeason();
  }

  /* ---------- الأزرار ---------- */
  function openSlot(i){
    slot=i;
    var s=load(i);
    state=s;
    try{SFX.init();}catch(e){}
    if(s&&s.club){view=(s.phase==='ended')?'ended':'season';tab='match';}
    else{view='setup';selClub=null;if(s&&s.cc)selCC=s.cc;}
    render();
  }
  function onClick(e){
    var t=e.target;
    if(!t||!t.closest)return;
    var b;
    if((b=t.closest('[data-wipe]'))){
      var wi=+b.getAttribute('data-wipe');
      if(armT&&Date.now()-armT<3000){
        armT=0;
        try{localStorage.removeItem(SLOTS[wi]);}catch(_){}
        if(slot===wi)state=null;
        render();toastMsg('اتمسحت');
      }else{
        armT=Date.now();
        toastMsg('دوس تاني عشان تمسح المسيرة');
        setTimeout(function(){armT=0;},3200);
      }
      return;
    }
    if((b=t.closest('[data-slot]'))){openSlot(+b.getAttribute('data-slot'));return;}
    if((b=t.closest('[data-open]'))){view='season';tab='match';render();return;}
    if((b=t.closest('[data-cc]'))){selCC=b.getAttribute('data-cc');selClub=null;render();return;}
    if(setupClubs&&(b=t.closest('[data-i]'))){selClub=setupClubs[+b.getAttribute('data-i')]||null;try{SFX.init();}catch(_){}render();return;}
    if((b=t.closest('[data-start]'))){if(!selClub){toastMsg('اختار نادي الأول');return;}startCareer(selCC,selClub);return;}
    if((b=t.closest('[data-tab]'))){tab=b.getAttribute('data-tab');render();return;}
    if((b=t.closest('[data-lu]'))){pickOut=null;view='lineup';render();return;}
    if((b=t.closest('[data-lu-done]'))){pickOut=null;view='season';render();return;}
    if((b=t.closest('[data-form]'))){state.lineup.form=b.getAttribute('data-form');state.lineup.swaps=[];pickOut=null;save();render();return;}
    if((b=t.closest('[data-tac]'))){state.lineup.tac=b.getAttribute('data-tac');save();render();return;}
    if((b=t.closest('[data-tac-mode]'))){var tm=b.getAttribute('data-tac-mode');if(tm!=='fixed'&&tm!=='adaptive')return;state.lineup.tacMode=tm;save();render();return;}
    if((b=t.closest('[data-xi]'))){var nm=b.getAttribute('data-xi');pickOut=(pickOut===nm?null:nm);render();return;}
    if((b=t.closest('[data-bn]'))){
      var bn=b.getAttribute('data-bn');
      if(!pickOut){toastMsg('اختار لاعب من الملعب الأول');return;}
      var sw=(state.lineup.swaps||[]).filter(function(s){return s.out!==pickOut&&s.in!==bn;});
      sw.push({out:pickOut,in:bn});
      state.lineup.swaps=sw;pickOut=null;save();render();return;
    }
    if((b=t.closest('[data-play]'))){startMatch();return;}
    if((b=t.closest('[data-sim]'))){simulateMine();return;}
    if((b=t.closest('[data-offer]'))){acceptOffer(+b.getAttribute('data-offer'));return;}
    if((b=t.closest('[data-newseason]'))){newSeason();return;}
  }
  function openCoach(){
    if(App&&App.match)return;
    try{SFX.init();}catch(e){}
    slot=lastSlot();
    state=load(slot);
    if(state&&state.club){view=(state.phase==='ended')?'ended':'season';tab='match';}
    else{view='home';}
    render();
    show('mncoach');
    document.body.classList.add('pes-menu');
  }

  /* ---------- كارت "كن مدرب" في القايمة الرئيسية (بيتعمل من هنا، مفيش تعديل في index.html غير سطر السكريبت) ---------- */
  (function(){
    var grid=document.querySelector('#scr-title .hm-grid');
    if(!grid||document.getElementById('mCoach'))return;
    var b=document.createElement('button');
    b.type='button';b.id='mCoach';b.className='hm-tile big t-coach';
    b.innerHTML='<span class="ico"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="6" width="30" height="36" rx="3"/><path d="M17 14h14"/><circle cx="18" cy="23" r="2.4"/><circle cx="30" cy="23" r="2.4"/><circle cx="24" cy="33" r="2.4"/><path d="M18 23h12M18 23l6 10M30 23l-6 10"/></svg></span><b>كن مدرب</b><small>دير فريق: تشكيلة وخطة وموسم</small>';
    b.addEventListener('click',function(e){if(e&&e.preventDefault)e.preventDefault();openCoach();});
    var anchor=document.getElementById('mLegend');
    if(anchor&&anchor.parentNode===grid&&anchor.nextSibling)grid.insertBefore(b,anchor.nextSibling);
    else grid.appendChild(b);
  })();

  (function(){
    var back=$('coBack'),nw=$('coNew'),main=$('coMain'),side=$('coSide');
    if(back)back.addEventListener('click',function(){try{show('title');}catch(e){}});
    if(nw){nw.textContent='الخانات';nw.addEventListener('click',function(){view='home';render();});}
    if(main)main.addEventListener('click',onClick);
    if(side)side.addEventListener('click',onClick);
  })();

  try{window.openCoach=openCoach;window.MNCOACH={get state(){return state;},open:openCoach,slots:function(){return [load(0),load(1)];},_sim:simulateMine,_start:startMatch,_life:function(){return state&&state.life;},_lm:lifeMatch,_accrue:accrue,_offer:acceptOffer,_begin:beginSeason,_end:endSeason,_review:boardReview,_ensure:ensureLife,_fast:function(n){for(var i=0;i<(n||1);i++){if(!state||state.phase!=='season')break;if(state.ri>=state.rounds.length)break;simulateMine();}}}}catch(e){}
})();
