/* V109: fail-closed read-only verification of the V106-proven hand mesh weights. */
(()=>{'use strict';
 const fail=m=>{window.__V109_RIG_STATE='fallback';window.__V109_RIG_MESSAGE=m;window.__V109_RIG_OK=false;};
 try{
  if(typeof RIG==='undefined'||!RIG||typeof Skel==='undefined'||!Skel){fail('Rig or skeleton runtime unavailable.');return;}
  if(RIG.nJ!==53||Skel.nJ!==53||RIG.names.length!==53){fail('Expected the validated 53-joint skeleton.');return;}
  if(RIG.fingerWeightsEnabled!==false||!window.__V109_VERIFY_HAND||!window.__V109_VERIFY_HAND()){fail('Safe V106 hand weight policy is not active.');return;}
  if(RIG.animJ.length!==22||Object.keys(RIG.clips||{}).length!==139||Skel.clipCount()!==139){fail('Animation channels or clips changed.');return;}
  const names=RIG.names,idx=Object.fromEntries(names.map((n,i)=>[n,i]));
  const required=['LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand'];
  if(required.some(n=>idx[n]==null)){fail('A shoulder/arm joint is missing.');return;}
  const expected=[['LeftArm','LeftShoulder'],['LeftForeArm','LeftArm'],['LeftHand','LeftForeArm'],['RightArm','RightShoulder'],['RightForeArm','RightArm'],['RightHand','RightForeArm']];
  for(const [child,parent] of expected)if(RIG.par[idx[child]]!==idx[parent]){fail('Shoulder/arm hierarchy mismatch: '+child);return;}
  const j=Uint8Array.from(atob(RIG.j),c=>c.charCodeAt(0)),w=Uint8Array.from(atob(RIG.w),c=>c.charCodeAt(0));
  if(j.length!==RIG.nV*4||w.length!==RIG.nV*4){fail('Skin buffers have invalid lengths.');return;}
  for(let i=0;i<j.length;i++)if(w[i]>0&&j[i]>=23){fail('Unexpected finger-bone weight found.');return;}
  for(let i=0;i<w.length;i+=4)if(w[i]+w[i+1]+w[i+2]+w[i+3]!==255){fail('Skin weights are not normalized.');return;}
  window.__V109_RIG_STATE='ready';
  window.__V109_RIG_MESSAGE='53 joints; 30 finger joints retained; safe V106 hand weights verified; 139 clips and shoulder/arm chain preserved.';
  window.__V109_RIG_OK=true;
 }catch(e){fail('V109 integrity check failed: '+(e&&e.message||e));}
})();
