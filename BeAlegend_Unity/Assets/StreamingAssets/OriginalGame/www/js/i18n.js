/* (v183) لغة اللعبة: العربي هو الأساس. الإنجليزي بيتحمّل من js/en.js بس لو اللغة إنجليزي، فالعربي مفيهوش أي تكلفة إضافية.
   اللغة محفوظة في مفتاح لوحدها (masiret-lang) ومش جوه ملف الحفظ. الترجمة بتتعمل عند الشاشة (DOM + نصوص الكانفاس)، ومفيش حاجة في اللوجيك بتتغير. */
(function(){
 var KEY='masiret-lang',lang='ar';
 try{lang=localStorage.getItem(KEY)||'';if(lang!=='ar'&&lang!=='en'){
  /* أول مرة: لو فيه ملف حفظ قديم يبقى المستخدم قديم ويفضل عربي. المستخدم الجديد على موبايل لغته مش عربي ياخد إنجليزي */
  var old=!!localStorage.getItem('masiret-nagm-v2');var nav=String(navigator.language||'ar').toLowerCase();
  lang=(!old&&nav.indexOf('ar')!==0)?'en':'ar';localStorage.setItem(KEY,lang);}}catch(e){lang='ar';}
 var I={lang:lang,en:lang==='en',ex:Object.create(null),pat:[],keys:null,re:null,cache:Object.create(null),ar:/[\u0600-\u06FF]/};
 window.I18N=I;
var LM={'ا':'A','أ':'A','إ':'E','آ':'A','ب':'B','ت':'T','ث':'T','ج':'J','ح':'H','خ':'K','د':'D','ذ':'Z','ر':'R','ز':'Z','س':'S','ش':'S','ص':'S','ض':'D','ط':'T','ظ':'Z','ع':'A','غ':'G','ف':'F','ق':'K','ك':'K','ل':'L','م':'M','ن':'N','ه':'H','و':'W','ي':'Y','ة':'H','ء':'A'};
 I.add=function(m,p){for(var k in m)I.ex[k]=m[k];if(p)for(var i=0;i<p.length;i++)I.pat.push(p[i]);I.re=null;I.pr=null;I.cache=Object.create(null);};/* (v362) الأنماط كمان بتتبني تاني لو اتضاف قاموس بعد أول ترجمة */
 function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
 function build(){var ks=Object.keys(I.ex).filter(function(k){return k.length>1;}).sort(function(a,b){return b.length-a.length;});
  var LT='\u0621-\u064A\u0670-\u06D3',isL=new RegExp('['+LT+']');I.re=ks.length?new RegExp('(?:'+ks.map(function(k){return (isL.test(k.charAt(0))?'(?<!['+LT+'])':'')+esc(k)+(isL.test(k.charAt(k.length-1))?'(?!['+LT+'])':'');}).join('|')+')','g'):null;
  I.pr=I.pat.map(function(p){var src=esc(p[0]).replace(/\\\{(\w+)\\\}/g,'(.+?)');return [new RegExp('^'+src+'$'),p[1]];});}
 /* بترجم نص. لو مفيش عربي فيه بترجعه زي ما هو */
 I.t=function(s){if(!I.en||typeof s!=='string'||!I.ar.test(s))return s;var c=I.cache[s];if(c!==undefined)return c;
  if(!I.re&&!I.pr)build();var r=I.ex[s];
  if(r===undefined){var tr=s.trim();if(I.ex[tr]!==undefined)r=s.replace(tr,I.ex[tr]);}
  if(r===undefined){for(var i=0;i<I.pr.length;i++){var m=I.pr[i][0].exec(s.trim());if(m){r=I.pr[i][1].replace(/\{(\d+)\}/g,function(_,n){return I.t(m[+n]);});break;}}}
  if(r===undefined)r=I.re?s.replace(I.re,function(m){return I.ex[m];}):s;
  /* أرقام عربية-هندية → غربية */
  r=r.replace(/[\u0660-\u0669]/g,function(d){return d.charCodeAt(0)-1632;}).replace(/،/g,',').replace(/؟/g,'?').replace(/؛/g,';');
  /* حرف أول عربي قدام اسم لاتيني (ج. Rinaldi) → حرف لاتيني */
  if(/[\u0621-\u064A]\.\s/.test(r))r=r.replace(/(^|[^\u0600-\u06FF])([\u0621-\u064A])\.(?=\s)/g,function(_,a,l){return a+(LM[l]||l)+'.';});
  if(I.cacheN++>4000){I.cache=Object.create(null);I.cacheN=0;}I.cache[s]=r;return r;};
 I.cacheN=0;
 I.set=function(l){try{localStorage.setItem(KEY,l);}catch(e){}location.reload();};
 function seg(){['langSeg','langTop'].forEach(function(id){var g=document.getElementById(id);if(!g)return;[].forEach.call(g.querySelectorAll('button'),function(b){b.classList.toggle('on',b.dataset.lv===lang);b.onclick=function(){if(b.dataset.lv!==lang)I.set(b.dataset.lv);};});});var pv=document.getElementById('setPriv');if(pv&&lang==='en')pv.setAttribute('href','privacy.html#en');}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',seg);else seg();
 var de=document.documentElement;if(window===window.top){de.lang=lang;de.dir=lang==='en'?'ltr':'rtl';}
 if(!I.en)return;
 var cs=document.currentScript;var base=cs&&cs.src?cs.src.replace(/i18n\.js(\?.*)?$/,''):'js/';document.write('<script src="'+base+'en.js"><\/script>');
 /* DOM */
 var attrs=['placeholder','title','aria-label','alt'];
 function node(n){if(n.nodeType===3){if(I.ar.test(n.nodeValue)){var v=I.t(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;}}
  else if(n.nodeType===1){var tg=n.tagName;if(tg==='SCRIPT'||tg==='STYLE')return;for(var i=0;i<attrs.length;i++){var a=n.getAttribute(attrs[i]);if(a&&I.ar.test(a)){var b=I.t(a);if(b!==a)n.setAttribute(attrs[i],b);}}
   for(var c=n.firstChild;c;c=c.nextSibling)node(c);}}
 function brand(){var b=document.querySelector('#scr-title .brand');if(b&&/أسطورة/.test(b.textContent))b.innerHTML='Be a <span>Legend</span>';}
 I.scan=function(r){node(r||document.documentElement);if(I.ar.test(document.title))document.title=I.t(document.title);};
 function start(){brand();I.scan();new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==='characterData')node(m.target);else if(m.type==='attributes')node(m.target);else for(var j=0;j<m.addedNodes.length;j++)node(m.addedNodes[j]);}})
  .observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
 /* كانفاس: كل نص بيتكتب */
 var C=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype;
 if(C){['fillText','strokeText'].forEach(function(f){var o=C[f];C[f]=function(t){if(typeof t==='string'&&I.ar.test(t))arguments[0]=I.t(t);return o.apply(this,arguments);};});
  var mt=C.measureText;C.measureText=function(t){if(typeof t==='string'&&I.ar.test(t))t=I.t(t);return mt.call(this,t);};}
 ['alert','confirm','prompt'].forEach(function(f){var o=window[f];if(o)window[f]=function(m){return o.apply(window,[I.t(String(m))].concat([].slice.call(arguments,1)));};});
})();
