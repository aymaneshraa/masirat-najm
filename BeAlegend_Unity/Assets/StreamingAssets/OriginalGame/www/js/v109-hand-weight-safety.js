/* V109: keep the known-good V106 hand skin weights; finger bones remain in the 53-joint rig but unweighted until a compatible hand topology is available. */
(()=>{'use strict';
 const fail=m=>{window.__V109_HAND_STATE='fallback';window.__V109_HAND_MESSAGE=m;window.__V109_HAND_OK=false;};
 try{
  if(typeof RIG==='undefined'||!RIG){fail('Rig unavailable.');return;}
  if(RIG.nJ!==53||RIG.names.length!==53||RIG.fingerWeightsEnabled!==false){fail('Expected the safe V106 53-joint baseline.');return;}
  const fingers=RIG.names.slice(23);
  if(fingers.length!==30){fail('Expected 30 finger joints in the skeleton.');return;}
  const j=Uint8Array.from(atob(RIG.j),c=>c.charCodeAt(0));
  const w=Uint8Array.from(atob(RIG.w),c=>c.charCodeAt(0));
  if(j.length!==RIG.nV*4||w.length!==RIG.nV*4){fail('Skin buffers have invalid lengths.');return;}
  for(let i=0;i<j.length;i++){
   if(w[i]>0&&j[i]>=23){fail('A game-mesh vertex is assigned to a finger bone.');return;}
  }
  for(let i=0;i<w.length;i+=4){
   if(w[i]+w[i+1]+w[i+2]+w[i+3]!==255){fail('Skin weights are not normalized.');return;}
  }
  window.__V109_HAND_STATE='ready';
  window.__V109_HAND_MESSAGE='V106-tested hand weights retained; 30 finger joints kept in the rig but not bound to this mesh.';
  window.__V109_VERIFY_HAND=function(){
   try{
    const ok=typeof RIG!=='undefined'&&RIG.nJ===53&&RIG.names.slice(23).length===30&&RIG.fingerWeightsEnabled===false&&
      typeof Skel!=='undefined'&&Skel&&Skel.nJ===53&&Skel.rig===RIG&&Skel.clipCount()===139;
    window.__V109_HAND_OK=!!ok;return !!ok;
   }catch(e){window.__V109_HAND_OK=false;return false;}
  };
 }catch(e){fail('V109 hand safety check failed: '+(e&&e.message||e));}
})();
