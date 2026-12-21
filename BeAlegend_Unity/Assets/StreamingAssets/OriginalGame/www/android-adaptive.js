/* Keeps CSS layout measurements in sync with Android WebView's actual visible area. */
(function(){
 'use strict';
 var root=document.documentElement, raf=0;
 function update(){
  raf=0;
  var vv=window.visualViewport;
  var w=Math.max(1,Math.round(vv&&vv.width||window.innerWidth||document.documentElement.clientWidth));
  var h=Math.max(1,Math.round(vv&&vv.height||window.innerHeight||document.documentElement.clientHeight));
  root.style.setProperty('--app-vw',w+'px');
  root.style.setProperty('--app-vh',h+'px');
  root.style.setProperty('--app-scale',String(Math.max(.72,Math.min(1.18,Math.min(w/844,h/390)))));
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(update);}
 update();
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('orientationchange',function(){setTimeout(schedule,80);setTimeout(schedule,350);},{passive:true});
 if(window.visualViewport){window.visualViewport.addEventListener('resize',schedule,{passive:true});window.visualViewport.addEventListener('scroll',schedule,{passive:true});}
 document.addEventListener('visibilitychange',function(){if(!document.hidden)schedule();});
})();
