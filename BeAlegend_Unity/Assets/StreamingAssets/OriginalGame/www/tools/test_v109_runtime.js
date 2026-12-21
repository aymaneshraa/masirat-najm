#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const jsDir=path.join(__dirname,'..','js');
const ctx={console,atob:s=>Buffer.from(s,'base64').toString('binary')};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['rig.js','v105-hand-finger-length-fix.js','v109-hand-weight-safety.js','moves2.js','skel.js','v106-rig-integrity.js','v109-rig-integrity.js'])
 vm.runInContext(fs.readFileSync(path.join(jsDir,f),'utf8'),ctx,{filename:f,timeout:30000});
if(ctx.__V105_RIG_STATE!=='ready')throw new Error('V105 base rig activation failed');
if(ctx.__V109_HAND_STATE!=='ready')throw new Error('V109 hand safety failed: '+ctx.__V109_HAND_MESSAGE);
if(ctx.__V106_RIG_STATE!=='ready'||ctx.__V106_RIG_OK!==true)throw new Error('V106 rig integrity failed');
if(ctx.__V109_RIG_STATE!=='ready'||ctx.__V109_RIG_OK!==true)throw new Error('V109 rig integrity failed: '+ctx.__V109_RIG_MESSAGE);
const r=vm.runInContext(`(()=>{const j=Uint8Array.from(atob(RIG.j),c=>c.charCodeAt(0)),w=Uint8Array.from(atob(RIG.w),c=>c.charCodeAt(0));let used=0,weightedFinger=0;for(let i=0;i<j.length;i++)if(w[i]){used++;if(j[i]>=23)weightedFinger++;}return {joints:RIG.nJ,clips:Skel.clipCount(),bodyChannels:RIG.animJ.length,fingerJoints:RIG.names.slice(23).length,weightedFingerInfluences:weightedFinger,activeInfluences:used,weightsEnabled:RIG.fingerWeightsEnabled};})()`,ctx);
if(r.joints!==53||r.clips!==139||r.bodyChannels!==22||r.fingerJoints!==30||r.weightedFingerInfluences!==0||r.weightsEnabled!==false)throw new Error('V109 regression data mismatch: '+JSON.stringify(r));
console.log(JSON.stringify({ok:true,...r,visualAndroidTested:false},null,2));
