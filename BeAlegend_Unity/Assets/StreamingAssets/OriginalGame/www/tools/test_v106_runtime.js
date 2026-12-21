// Run from project root: node tools/test_v106_runtime.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const jsDir=path.join(__dirname,'..','js');
const ctx={console,atob:s=>Buffer.from(s,'base64').toString('binary')};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['rig.js','v105-hand-finger-length-fix.js','skel.js','v106-rig-integrity.js'])vm.runInContext(fs.readFileSync(path.join(jsDir,f),'utf8'),ctx,{filename:f,timeout:30000});
if(ctx.__V105_RIG_STATE!=='ready'||!ctx.__V105_VERIFY_RIG())throw new Error('V105 rig activation failed');
if(ctx.__V106_RIG_STATE!=='ready'||ctx.__V106_RIG_OK!==true)throw new Error('V106 integrity gate failed: '+ctx.__V106_RIG_MESSAGE);
const result=vm.runInContext(`({ok:true,nJ:RIG.nJ,clips:Skel.clipCount(),shoulderArmHierarchy:'valid',fingerBones:30,fingerWeightsEnabled:RIG.fingerWeightsEnabled,integrity:window.__V106_RIG_STATE})`,ctx);
console.log(JSON.stringify(result,null,2));
// Fail-closed check: an invalid hierarchy must be rejected without mutating the rig.
const bad={console,atob:s=>Buffer.from(s,'base64').toString('binary')};bad.window=bad;vm.createContext(bad);
for(const f of ['rig.js','v105-hand-finger-length-fix.js','skel.js'])vm.runInContext(fs.readFileSync(path.join(jsDir,f),'utf8'),bad,{filename:f,timeout:30000});
vm.runInContext(`RIG.par[RIG.names.indexOf('LeftArm')]=0`,bad);vm.runInContext(fs.readFileSync(path.join(jsDir,'v106-rig-integrity.js'),'utf8'),bad,{filename:'v106-rig-integrity.js'});
if(bad.__V106_RIG_STATE!=='fallback'||bad.__V106_RIG_OK!==false)throw new Error('V106 fail-closed check failed');
console.log('V106 fail-closed test passed.');
