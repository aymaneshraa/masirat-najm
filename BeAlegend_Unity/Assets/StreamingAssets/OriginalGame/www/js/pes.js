/* كن أسطورة — قوائم ستايل PES: خلفية + تنقّل القايمة الرئيسية (شكل وتنقّل بس، مفيش لوجيك ماتش) */
(function(){
  'use strict';
  var $=function(i){return document.getElementById(i);};
  /* ---- خلفية PES ---- */
  var bg=document.createElement('div');bg.id='pesbg';bg.setAttribute('aria-hidden','true');
  document.body.insertBefore(bg,document.body.firstChild.nextSibling||null);
  var OWN={'scr-pre':1,'scr-cer':1,'scr-poster':1,'scr-award':1};
  var els=[].slice.call(document.querySelectorAll('.screen,#cm'));
  function upd(){
    var on=document.querySelectorAll('.screen.on'),menu=false,i;
    for(i=0;i<on.length;i++){if(!OWN[on[i].id])menu=true;}
    document.body.classList.toggle('pes-menu',menu);
  }
  var mo=new MutationObserver(upd);
  els.forEach(function(e){mo.observe(e,{attributes:true,attributeFilter:['class']});});
  upd();

  /* ---- ترجمة النصوص الجديدة ---- */
  try{if(window.I18N&&I18N.add)I18N.add({
    "مباريات كلاسيكية":"Classic Matches","مباراة سريعة · مباراة كأس":"Quick match · Cup match","كن أسطورة":"Be a Legend",
    "ابدأ مسيرتك الاحترافية":"Start your pro career","تعديل":"Edit","الفرق واللاعبين":"Teams & players","السجلات":"Records",
    "إحصائيات وأرقام":"Stats & numbers","إضافات":"Extras","محتوى إضافي":"Extra content","الإعدادات":"Settings",
    "اللغة · الجرافيكس · الصوت":"Language · Graphics · Sound","مباراة سريعة":"Quick Match","اختار فريقك والمنافس والعب فورًا":"Pick your team and opponent and play now",
    "مباراة كأس":"Cup Match","بطولة خروج مغلوب":"Knockout tournament","مسيرتك الاحترافية":"Your pro career",
    "ابدأ من الدرجة الرابعة، وابني اسمك ماتش ورا ماتش لحد الكرة الذهبية.":"Start in the fourth division and build your name match by match, all the way to the Ballon d'Or.",
    "اختار خانة حفظ: كمّل مسيرة شغالة أو ابدأ مسيرة جديدة.":"Pick a save slot: continue a career or start a new one.",
    "قريبًا":"Coming soon","المحتوى ده بيتضاف في التحديث الجاي":"This content is being added in the next update","وضع الرسم السريع":"Quick graphics mode"
  });}catch(e){}

  /* ---- التنقّل ---- */
  var _show=window.show,redir=false;
  if(typeof _show==='function'){
    window.show=function(id){
      if(redir&&id==='title')id='classic';           /* رجوع من اختيار الفرق → مباريات كلاسيكية */
      _show(id);
      if(id==='legend'&&typeof window.renderTitle==='function'){try{window.renderTitle();}catch(e){}}
    };
  }
  function go(id){(window.show||_show)(id);}
  var from='title';
  function soon(title,back){
    from=back||'title';
    var t=$('soonT');if(t)t.textContent=title;
    go('soon');
  }
  function on(id,fn){var e=$(id);if(e)e.addEventListener('click',fn);}
  on('mClassic',function(){go('classic');});
  on('mLegend',function(){try{if(window.SFX&&SFX.init)SFX.init();}catch(e){}go('legend');});
  on('mEdit',function(){soon('تعديل','title');});
  on('mRec',function(){soon('السجلات','title');});
  on('mExt',function(){soon('إضافات','title');});
  on('mCup',function(){soon('مباراة كأس','classic');});
  on('soonBack',function(){go(from);});
  var qb=$('qtBack');
  if(qb&&typeof qb.onclick==='function'){
    var old=qb.onclick;
    qb.onclick=function(e){redir=true;try{return old.call(qb,e);}finally{redir=false;}};
  }
  /* الصفحة بتفتح على القايمة الرئيسية */
  try{go('title');}catch(e){}
})();
