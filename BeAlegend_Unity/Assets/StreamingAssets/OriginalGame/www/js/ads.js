// كن أسطورة — إعلانات AdMob (@capacitor-community/admob)
// بيني: بعد كل 3 ماتشات وإنت خارج من شاشة نهاية الماتش. بمكافأة: رجّع طاقتك بعد الماتش، أو تخطّى ماتش.
// v154: التهيئة بتتأجل لأول احتياج فعلي (مش عند فتح اللعبة) + علامة حماية: لو اللعبة ماتت في نص
// أي استدعاء إعلاني، التشغيل الجاي يقفل الإعلانات على الجهاز ده نهائياً بدل ما تفضل تقفل،
// وبيظهر تقرير القفلة جوه اللعبة عشان اللاعب يبعته للمطور.
// v155: تقرير القفلة من جهاز عمر حدد السبب: SecurityException لإذن ACCESS_NETWORK_STATE (كان متشال من
// المانيفست المدموج بـ tools:node=remove من أول المشروع) بيموت خيط Cronet جوه خدمات جوجل بلاي عند أول تحميل إعلان.
// الإذن رجع في المانيفست والإعلانات شغالة (off:false). شاشة التقرير وعلامة الحماية فاضلين كشبكة أمان.
'use strict';
const ADS={
 off:false, // (v155) اتأكدنا من تقرير القفلة: الإذن الناقص ACCESS_NETWORK_STATE هو السبب — اتصلح في المانيفست
 testing:true, // بيتحدد لوحده: نسخة التجربة (APK debug) = إعلانات تجريبية، نسخة جوجل بلاي (AAB release) = إعلانات حقيقية
 interId:'ca-app-pub-5272866425919152/9607323788', // الإعلان البيني (Interstitial)
 rewardId:'ca-app-pub-5272866425919152/2430532181', // الإعلان بمكافأة (Rewarded)
 interEvery:3, // إعلان بيني كل كام ماتش
 interGapMs:120000, // أقل وقت بين إعلانين بينيين
 energyGain:40 // الطاقة اللي بترجع من إعلان المكافأة
};
const Ads=(()=>{
 const A=()=>{try{return Nat&&window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.AdMob||null;}catch(e){return null;}};
 let ready=false,rw=false,it=false,busy=false,lastInter=Date.now();
 let why='',ip=null,dis=false,deadCall='',markChecked=false,offNow=false,lr=null,li=null;
 const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
 const em=e=>{try{return String((e&&(e.code!=null?e.code+' ':'')||'')+((e&&e.message)||e||'')).slice(0,90);}catch(_){return'?';}};
 const MARK='ads_mark';
 function once(name,ms){const a=A();return new Promise(res=>{let h=null,done=false;const fin=v=>{if(done)return;done=true;try{h&&h.remove&&h.remove();}catch(e){}res(v);};
  Promise.resolve(a.addListener(name,()=>fin(true))).then(x=>{h=x;if(done)try{x.remove();}catch(e){}}).catch(()=>{});if(ms)setTimeout(()=>fin(false),ms);});}
 // علامة قبل أي استدعاء أصلي للإعلانات: لو العملية ماتت جواه، العلامة بتفضل واقفة على الاستدعاء ده.
 // خطأ JS عادي بيمسحها (finally)، فبتتسجل بس لو التطبيق مات فعلاً في نص الاستدعاء.
 async function ncall(name,fn){
  try{Nat&&Nat.saveSet&&await Nat.saveSet({k:MARK,v:'call:'+name});}catch(e){}
  try{const r=await fn();strikeClear(name);return r;}
  finally{try{Nat&&Nat.saveSet&&await Nat.saveSet({k:MARK,v:'ok'});}catch(e){}}}
 // (v206) علامة متبقية = ممكن التطبيق اتقفل من اللاعب/النظام وإعلان شغال، مش بالضرورة إعلان بيوقّع التطبيق.
 // فبنعدّ «مرات» لكل نوع استدعاء، والإعلانات بتتقفل بس بعد 3 مرات ورا بعض من نفس الاستدعاء من غير ولا نجاح بينهم، ولمدة 3 أيام بس (مش للأبد).
 let strikes={};
 const sget=async k=>{try{const r=await Nat.saveGet({k});return(r&&r.v)||'';}catch(e){return'';}};
 const sset=(k,v)=>{try{Nat&&Nat.saveSet&&Nat.saveSet({k,v:String(v)});}catch(e){}};
 function strikeClear(name){if(strikes[name]){delete strikes[name];sset('ads_strikes',JSON.stringify(strikes));}}
 async function bootMarkCheck(){
  if(markChecked)return;markChecked=true;
  try{const r=Nat&&Nat.saveGet?await Nat.saveGet({k:MARK}):null;const m=(r&&r.v)||'';
   try{strikes=JSON.parse(await sget('ads_strikes')||'{}')||{};}catch(e){strikes={};}
   if(m.indexOf('call:')===0){deadCall=m.slice(5);strikes[deadCall]=(strikes[deadCall]||0)+1;sset(MARK,'ok');
    if(strikes[deadCall]>=3){strikes={};/* (v299) طلب عمر: الإعلانات ماتتقفلش أبداً بسبب إغلاق اللعبة وسط إعلان (اللاعب بيخسر المكافأة بس، مش الإعلانات). كان بيقفلها 3 أيام */}
    sset('ads_strikes',JSON.stringify(strikes));}
   else if(m==='dead'||m==='dead:shown'){sset(MARK,'ok');} // (v206) علامة القفل الدائم القديمة بتتمسح: الإعلانات ترجع تشتغل
   {const until=+(await sget('ads_until'))||0;if(until)sset('ads_until','0');}/* (v299) أي قفل قديم (ads_until) بيتمسح هنا. مفتاح الإعلانات بس، مش الحفظ */
  }catch(e){}}
 function init(){
  if(ADS.off)return Promise.resolve(); // (v155) القفل المؤقت: ممنوع أي تهيئة أو استدعاء لحزمة الإعلانات
  if(!ip)ip=(async()=>{
   const a=A();if(!a){ip=null;return;}
   await bootMarkCheck();if(dis)return;
   try{const inf=Nat&&Nat.info?await Nat.info():null;ADS.testing=!!(inf&&inf.debuggable);}catch(e){ADS.testing=false;}
   try{
    await ncall('initialize',()=>a.initialize({initializeForTesting:ADS.testing}));
    try{const ci=await ncall('consent',()=>a.requestConsentInfo());if(ci&&ci.isConsentFormAvailable&&String(ci.status).toUpperCase()==='REQUIRED')await ncall('consentForm',()=>a.showConsentForm());}catch(e){}
    if(dis)return;
    ready=true;loadR();loadI();
   }catch(e){why='init: '+em(e);ip=null;setTimeout(init,60000);}
  })();
  return ip;}
 async function loadR(){await init();const a=A();if(!a||!ready||dis||rw)return;if(lr)return lr;lr=(async()=>{try{await ncall('loadR',()=>a.prepareRewardVideoAd({adId:ADS.rewardId,isTesting:ADS.testing}));rw=true;why='';}catch(e){why='load: '+em(e);rw=false;setTimeout(loadR,30000);}finally{lr=null;}})();return lr;}
 async function loadI(){await init();const a=A();if(!a||!ready||dis||it)return;if(li)return li;li=(async()=>{try{await ncall('loadI',()=>a.prepareInterstitial({adId:ADS.interId,isTesting:ADS.testing}));it=true;}catch(e){it=false;setTimeout(loadI,45000);}finally{li=null;}})();return li;}
 function hasReward(){return ready&&rw&&!busy;}
 // بيرجّع 'ok' لو اتفرج للآخر، 'cancel' لو قفله بدري، 'na' لو مفيش إعلان متاح
 async function reward(){await init();
  /* (v209) محاولة تانية للتهيئة، وبعدها لحد 3 محاولات تحميل قبل ما نقول «مش متاح» */
  if(!ready&&!dis&&A()){await wait(1200);await init();}
  for(let k=0;k<3&&ready&&!rw&&!dis;k++){await loadR();if(rw)break;await wait(1500);}
  const a=A();if(!hasReward())return'na';busy=true;rw=false;SFX.crowd&&SFX.crowd(0,.2);
  const got=once('onRewardedVideoAdReward',0),closed=once('onRewardedVideoAdDismissed',180000),fail=once('onRewardedVideoAdFailedToShow',0);let ok=false,failed=false;
  got.then(v=>{if(v)ok=true;});fail.then(v=>{if(v)failed=true;});
  // (v206) لو الإعلان اتقفل قبل المكافأة والاستدعاء الأصلي مرجعش (مشكلة معروفة في إضافة AdMob)، منستناهوش للأبد: busy متتعلقش والعلامة تتمسح
  let settled=false;const shown=ncall('showR',()=>a.showRewardVideoAd()).then(r=>{if(r&&+r.amount>0)ok=true;},e=>{failed=true;why='show: '+em(e);}).then(()=>{settled=true;});
  const cv=await Promise.race([shown.then(()=>'shown'),closed.then(v=>v?'closed':'wait')]);
  if(cv==='shown'&&!failed&&!ok)await Promise.race([closed,wait(180000)]);
  else if(cv==='closed')await wait(500);
  if(!settled)try{Nat&&Nat.saveSet&&Nat.saveSet({k:MARK,v:'ok'});}catch(e){}
  await wait(250);busy=false;loadR();return ok?'ok':failed?'na':'cancel';}
 async function inter(){const a=A();if(!a||!ready||dis||!it||busy||Date.now()-lastInter<ADS.interGapMs)return false;busy=true;it=false;
  const closed=once('interstitialAdDismissed',90000);let shown=true;try{await ncall('showI',()=>a.showInterstitial());}catch(e){shown=false;}
  if(shown)await Promise.race([closed,wait(90000)]);lastInter=Date.now();busy=false;loadI();return shown;}
 // بعد كل ماتش: c.adN بيزيد، وكل ADS.interEvery ماتشات يظهر إعلان بيني وإنت خارج
 function due(c){return!!(c&&ready&&it&&c.adN>0&&c.adN%ADS.interEvery===0&&c.adShown!==c.adN);}
 async function afterMatch(c){init();if(!due(c))return;c.adShown=c.adN;await inter();}
 // تقرير القفلة: لو التطبيق مات المرة اللي فاتت (تقرير جافا محفوظ أو علامة إعلانات واقفة) يظهر مرة واحدة
 async function bootCrashReport(){
  const CRASH_DIALOG=false;
  await bootMarkCheck();
  let log='';try{const r=Nat&&Nat.crashGet?await Nat.crashGet():null;log=(r&&r.log)||'';}catch(e){}
  let trail=(window.__bootTrail&&window.__bootTrail())||'';if(!log&&!offNow&&!trail)return;if(!trail&&log)trail=(window.__bootTrail&&window.__bootTrail(true))||'';/* (v223) لو أندرويد قال إنها ماتت (ANR/native/ذاكرة) نضيف مراحل الفتحة اللي فاتت كمان */ // (v206) علامة متبقية لوحدها مش بتظهر تقرير مخيف؛ بس لو في سجل كراش جافا أو الإعلانات اتقفلت فعلاً
  let infoTxt='';try{const inf=Nat&&Nat.info?await Nat.info():null;if(inf)infoTxt=['model='+(inf.model||''),'sdk='+(inf.sdk||''),'wv='+(inf.webview||''),'app='+(inf.version||'')].filter(s=>!/=$/.test(s)).join(' ');}catch(e){}
  const msg=(deadCall?('ads_call='+deadCall+'\n'):'')+(infoTxt?infoTxt+'\n':'')+(trail?trail+'\n':'')+(log||'(مفيش تفاصيل محفوظة — غالباً النظام قفل العملية)');
  /* (v233) الشاشة بتاعة "اللعبة وقفت المرة اللي فاتت" اتشالت: التقرير بيتجمع وبيتمسح زي ما كان، من غير ما يظهر للاعب */
  if(CRASH_DIALOG)try{
   const ov=document.createElement('div');
   ov.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(4,8,18,.82);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:inherit';
   const card=document.createElement('div');
   card.style.cssText='max-width:min(560px,92vw);max-height:86vh;overflow:auto;background:#0e1526;border:1px solid #2a3a5c;border-radius:14px;padding:16px;color:#e8eefc;text-align:center';
   const h=document.createElement('div');h.style.cssText='font-size:18px;font-weight:700;margin-bottom:8px';h.textContent='اللعبة وقفت المرة اللي فاتت 😕';
   const p=document.createElement('div');p.style.cssText='font-size:13px;line-height:1.7;color:#b9c6e4;margin-bottom:10px';
   p.textContent='سجّلنا تفاصيل القفلة. انسخ التقرير وابعته للمطور عشان تتصلح خالص.'+(offNow?' الإعلانات اتقفلت 3 أيام على جهازك لأنها اتكررت معاها القفلة — هتلعب عادي من غيرها وترجع لوحدها.':'');
   const ta=document.createElement('textarea');ta.readOnly=true;ta.value=msg;
   ta.style.cssText='width:100%;height:150px;direction:ltr;text-align:left;font:10px/1.35 monospace;background:#070b16;color:#9fe8a9;border:1px solid #24344f;border-radius:8px;padding:8px;margin-bottom:10px';
   const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;justify-content:center';
   const cp=document.createElement('button');cp.textContent='انسخ التقرير';cp.style.cssText='padding:9px 18px;border-radius:9px;border:0;background:#1f6feb;color:#fff;font-weight:700;cursor:pointer';
   cp.onclick=()=>{const done=()=>{cp.textContent='اتنسخ ✓';};try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(msg).then(done).catch(()=>{ta.select();document.execCommand('copy');done();});}else{ta.select();document.execCommand('copy');done();}}catch(e){try{ta.select();document.execCommand('copy');done();}catch(_){}}};
   const ok=document.createElement('button');ok.textContent='تمام';ok.style.cssText='padding:9px 18px;border-radius:9px;border:1px solid #2a3a5c;background:#141d33;color:#e8eefc;font-weight:700;cursor:pointer';
   ok.onclick=()=>ov.remove();
   row.appendChild(cp);row.appendChild(ok);
   card.appendChild(h);card.appendChild(p);card.appendChild(ta);card.appendChild(row);ov.appendChild(card);
   (document.body||document.documentElement).appendChild(ov);
  }catch(e){}
  try{Nat&&Nat.crashClear&&Nat.crashClear();}catch(e){}
  if(deadCall)try{Nat&&Nat.saveSet&&Nat.saveSet({k:MARK,v:'dead:shown'});}catch(e){}}
 setTimeout(bootCrashReport,1200);
 function warm(){init();} // تسخين مبكر من شاشة ما قبل الماتش — مش من فتح اللعبة
 return{reward,inter,afterMatch,due,hasReward,warm,get ready(){return ready;},get why(){return why;}};})();
