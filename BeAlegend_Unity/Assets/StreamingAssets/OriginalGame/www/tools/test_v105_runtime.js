// Run from project root: node tools/test_v105_runtime.js
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const jsDir=path.resolve(__dirname,'..','js');
const ctx={console,atob:s=>Buffer.from(s,'base64').toString('binary')};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['rig.js','v105-hand-finger-length-fix.js','skel.js']) vm.runInContext(fs.readFileSync(path.join(jsDir,f),'utf8'),ctx,{filename:f,timeout:30000});
if(ctx.__V105_RIG_STATE!=='ready') throw new Error('V105 activation failed: '+ctx.__V105_RIG_MESSAGE);
if(!ctx.__V105_VERIFY_RIG()) throw new Error('V105 runtime verification failed');
const out=vm.runInContext(`(()=>{const j=Uint8Array.from(atob(RIG.j),c=>c.charCodeAt(0)),w=Uint8Array.from(atob(RIG.w),c=>c.charCodeAt(0));let badSums=0,badJoint=0,fingerWeights=0;for(let i=0;i<w.length;i+=4){let sum=0;for(let k=0;k<4;k++){sum+=w[i+k];if(j[i+k]>=53)badJoint++;if(w[i+k]>0&&j[i+k]>=23)fingerWeights++;}if(sum!==255)badSums++;}let badClips=[];for(const [n,c] of Object.entries(RIG.clips)){const d=Skel.clipOf(n).d;if(d.length!==c.n*22*7)badClips.push(n);}return {nJ:RIG.nJ,skelNJ:Skel.nJ,clips:Skel.clipCount(),names:RIG.names.length,fingerBones:RIG.names.filter(n=>/^(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(n)).length,badSums,badJoint,fingerWeights,badClips};})()`,ctx);
if(out.nJ!==53||out.skelNJ!==53||out.clips!==139||out.fingerBones!==30||out.badSums||out.badJoint||out.fingerWeights||out.badClips.length)throw new Error('V105 validation failed: '+JSON.stringify(out));
const fallback={console,atob:s=>Buffer.from(s,'base64').toString('binary')};fallback.window=fallback;vm.createContext(fallback);vm.runInContext(fs.readFileSync(path.join(jsDir,'rig.js'),'utf8'),fallback);vm.runInContext('RIG.nV=123',fallback);vm.runInContext(fs.readFileSync(path.join(jsDir,'v105-hand-finger-length-fix.js'),'utf8'),fallback);const safe=fallback.__V105_RIG_STATE==='fallback'&&vm.runInContext('RIG.nJ===22&&!RIG.__v105RigExtended',fallback);if(!safe)throw new Error('Fail-closed fallback test failed');
console.log(JSON.stringify({ok:true,...out,failClosedFallback:safe},null,2));
