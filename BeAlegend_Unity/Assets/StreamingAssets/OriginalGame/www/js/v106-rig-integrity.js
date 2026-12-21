/* V106: read-only runtime integrity gate for the 53-joint rig and shoulder/arm chain. */
(()=>{'use strict';
 const fail=m=>{window.__V106_RIG_STATE='fallback';window.__V106_RIG_MESSAGE=m;window.__V106_RIG_OK=false;};
 try{
  if(typeof RIG==='undefined'||!RIG||typeof Skel==='undefined'||!Skel){fail('Rig or skeleton runtime unavailable.');return;}
  const required=['LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand'];
  const names=RIG.names||[],idx=Object.fromEntries(names.map((n,i)=>[n,i]));
  if(RIG.nJ!==53||Skel.nJ!==53||names.length!==53){fail('Expected the validated 53-joint skeleton.');return;}
  if(required.some(n=>idx[n]==null)){fail('A shoulder/arm joint is missing.');return;}
  const expected=[['LeftArm','LeftShoulder'],['LeftForeArm','LeftArm'],['LeftHand','LeftForeArm'],['RightArm','RightShoulder'],['RightForeArm','RightArm'],['RightHand','RightForeArm']];
  for(const [child,parent] of expected){if(RIG.par[idx[child]]!==idx[parent]){fail('Shoulder/arm hierarchy mismatch: '+child);return;}}
  if(RIG.animJ.length!==22||Object.keys(RIG.clips||{}).length!==139||Skel.clipCount()!==139){fail('Animation channel/clip count changed.');return;}
  const j=Uint8Array.from(atob(RIG.j),c=>c.charCodeAt(0)),w=Uint8Array.from(atob(RIG.w),c=>c.charCodeAt(0));
  if(j.length!==RIG.nV*4||w.length!==RIG.nV*4){fail('Skin buffers have invalid lengths.');return;}
  for(let i=0;i<j.length;i++)if(j[i]>=23&&w[i]>0){fail('Current player mesh unexpectedly uses finger-bone weights.');return;}
  for(let i=0;i<w.length;i+=4)if(w[i]+w[i+1]+w[i+2]+w[i+3]!==255){fail('Skin weights are not normalized.');return;}
  window.__V106_RIG_STATE='ready';window.__V106_RIG_MESSAGE='53 joints; 139 clips; shoulder-to-hand hierarchy and safe hand weights verified.';window.__V106_RIG_OK=true;
 }catch(e){fail('V106 integrity check failed: '+(e&&e.message||e));}
})();
