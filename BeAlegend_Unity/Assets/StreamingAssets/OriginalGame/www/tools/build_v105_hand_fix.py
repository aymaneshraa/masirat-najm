#!/usr/bin/env python3
from pathlib import Path
import re,json,base64,struct,hashlib,shutil,zipfile,math
import numpy as np
from scipy.spatial.transform import Rotation

ZIP_IN=Path('/mnt/data/masirat_najm_v94_pass_support_intelligence.zip')
GLB=Path('/mnt/data/makehuman-base.glb')
WORK=Path('/mnt/data/v105_work')
OUT=Path('/mnt/data/masirat_najm_v105_hand_finger_length_fix')
ZIP_OUT=Path('/mnt/data/masirat_najm_v105_53bone_hand_length_fix.zip')
if WORK.exists(): shutil.rmtree(WORK)
WORK.mkdir(parents=True)
with zipfile.ZipFile(ZIP_IN) as z: z.extractall(WORK)
ROOT=WORK/'masirat_najm_v72'

# Load and validate the exact V94 source rig on which the downloaded V104 candidate was built.
rig_js=(ROOT/'js/rig.js').read_text(encoding='utf-8')
m=re.search(r'const RIG=(\{.*\});',rig_js,re.S)
if not m: raise RuntimeError('Could not parse base RIG object')
R=json.loads(m.group(1))
if R['nJ']!=22 or R['nV']!=6459 or len(R['names'])!=22 or len(R['clips'])!=139 or len(R['animJ'])!=22:
    raise RuntimeError('Unexpected base rig: expected V94 22-bone/139-clip data')
base_v=base64.b64decode(R['v']);base_j=base64.b64decode(R['j']);base_w=base64.b64decode(R['w']);base_ib=base64.b64decode(R['ib'])

# FNV-1a 32-bit signature; runtime uses the same Math.imul algorithm.
def hash32(s):
    h=2166136261
    for c in s.encode('ascii'):
        h ^= c; h=(h*16777619)&0xffffffff
    return f'{h:08x}'
base_sig=':'.join(hash32(R[k]) for k in ('v','j','w','ib'))

# Parse original MakeHuman GLB 2.0 and use its 30 finger joints, with original parent order.
glb=GLB.read_bytes();magic,version,total=struct.unpack_from('<4sII',glb,0)
if magic!=b'glTF' or version!=2 or total!=len(glb): raise RuntimeError('Invalid MakeHuman GLB')
off=12;chunks=[]
while off<total:
    n,typ=struct.unpack_from('<I4s',glb,off);off+=8;chunks.append((typ,glb[off:off+n]));off+=n
G=json.loads(next(c for t,c in chunks if t==b'JSON').decode('utf-8').rstrip('\x00 '))
skin=G['skins'][0];joint_nodes=skin['joints'];source_names=[G['nodes'][i]['name'] for i in joint_nodes]
source_set=set(source_names)
finger_names=[n for n in source_names if re.fullmatch(r'(index|middle|ring|pinky|thumb)_0[123]_[lr]',n)]
if len(finger_names)!=30: raise RuntimeError(f'Expected 30 finger bones, found {len(finger_names)}')
parents={}
for i,node in enumerate(G['nodes']):
    for child in node.get('children',[]): parents[child]=i
name_to_node={G['nodes'][i]['name']:i for i in joint_nodes}

def local_matrix(ni):
    node=G['nodes'][ni]
    if 'matrix' in node: return np.array(node['matrix'],dtype=np.float64).reshape(4,4).T
    tr=np.array(node.get('translation',[0,0,0]),dtype=np.float64)
    q=np.array(node.get('rotation',[0,0,0,1]),dtype=np.float64)
    sc=np.array(node.get('scale',[1,1,1]),dtype=np.float64)
    mat=np.eye(4,dtype=np.float64);mat[:3,:3]=Rotation.from_quat(q).as_matrix()@np.diag(sc);mat[:3,3]=tr
    return mat

# Existing game skeleton global rest matrices.
base_globals=[]
for i,tr in enumerate(R['rest']):
    mat=np.eye(4,dtype=np.float64);mat[:3,:3]=Rotation.from_quat(tr[3:7]).as_matrix()@np.diag(tr[7:10]);mat[:3,3]=tr[:3]
    p=R['par'][i]
    base_globals.append(mat if p<0 else base_globals[p]@mat)
# Verify inverse bind values match current rest pose.
old_ib_cm=np.frombuffer(base_ib,dtype='<f4').reshape(22,4,4)
old_ib=[old_ib_cm[i].T.astype(np.float64) for i in range(22)]
base_rest_error=max(np.max(np.abs(base_globals[i]@old_ib[i]-np.eye(4))) for i in range(22))
if base_rest_error>1e-4: raise RuntimeError(f'Base inverse bind mismatch {base_rest_error}')

# New hierarchy: neutral Root + all original 22 game bones + all 30 MakeHuman finger bones.
new_names=['Root']+list(R['names'])+finger_names
if len(new_names)!=53 or len(set(new_names))!=53: raise RuntimeError('Invalid expanded names')
name_idx={n:i for i,n in enumerate(new_names)}
new_par=[-1]
new_rest=[[0.,0.,0.,0.,0.,0.,1.,1.,1.,1.]]
new_globals=[np.eye(4,dtype=np.float64)]
for i,tr in enumerate(R['rest']):
    new_par.append(0 if R['par'][i]<0 else R['par'][i]+1)
    new_rest.append([float(x) for x in tr])
    new_globals.append(base_globals[i].copy())
source_hand_to_game={'hand_l':'LeftHand','hand_r':'RightHand'}
# Slightly compact future finger bone lengths so subsequent finger animation does not overextend this low-detail hand.
FINGER_BONE_LENGTH_SCALE=0.72
for name in finger_names:
    ni=name_to_node[name]
    pni=parents.get(ni)
    if pni is None: raise RuntimeError(f'Missing parent node for {name}')
    parent_name=G['nodes'][pni].get('name')
    target_parent=source_hand_to_game.get(parent_name,parent_name)
    if target_parent not in name_idx: raise RuntimeError(f'Unmapped finger parent {name}->{parent_name}')
    pidx=name_idx[target_parent]
    local=local_matrix(ni).copy()
    # Keep rotation/scale but compact translation along each finger segment.
    local[:3,3]*=FINGER_BONE_LENGTH_SCALE
    sc=np.linalg.norm(local[:3,:3],axis=0)
    if np.any(sc<1e-8): raise RuntimeError(f'Invalid finger bone scale: {name}')
    rot=local[:3,:3]@np.diag(1/sc)
    if np.linalg.det(rot)<0: sc[0]*=-1;rot[:,0]*=-1
    quat=Rotation.from_matrix(rot).as_quat()
    tr=[*local[:3,3].tolist(),*quat.tolist(),*sc.tolist()]
    new_rest.append([float(x) for x in tr]);new_par.append(pidx);new_globals.append(new_globals[pidx]@local)

if len(new_rest)!=53 or len(new_par)!=53 or len(new_globals)!=53: raise RuntimeError('Expected 53 rest transforms')
# Confirm each parent precedes its child.
for i,p in enumerate(new_par):
    if i and (p<0 or p>=i): raise RuntimeError(f'Hierarchy order error at {new_names[i]} parent {p}')

# Critical hand fix: remap the existing 22-bone skin indices by +1, but do NOT
# assign any vertex to the new finger bones until a hand mesh with distinct
# finger topology exists. Preserve original vertex weights exactly.
old_j=np.frombuffer(base_j,dtype=np.uint8).reshape(R['nV'],4)
old_w=np.frombuffer(base_w,dtype=np.uint8).reshape(R['nV'],4)
new_j=(old_j.astype(np.uint16)+1).astype(np.uint8)
new_w=old_w.copy()
if not np.all(new_w.sum(axis=1)==255): raise RuntimeError('Original skin weights are not normalized')
if new_j.max()>=23: raise RuntimeError('New remapped body skin index invalid')
# No player-mesh vertices may be assigned to the new finger bones.
if np.any((new_j>=23)&(new_w>0)): raise RuntimeError('Finger bone still has a non-zero game-mesh weight')

# Inverse bind matrices: Root identity, old 22 matrices copied bit-for-bit, and
# 30 newly calculated from compacted child-rest transforms.
ib_bytes=bytearray(np.asarray(np.eye(4),dtype='<f4').T.reshape(16).tobytes())
ib_bytes.extend(base_ib)
for i in range(23,53):
    inv=np.linalg.inv(new_globals[i])
    ib_bytes.extend(np.asarray(inv,dtype='<f4').T.reshape(16).tobytes())
if len(ib_bytes)!=53*64: raise RuntimeError('Wrong 53-bone inverse-bind buffer size')
rest_error=0.
for i in range(53):
    mat=np.frombuffer(ib_bytes[i*64:(i+1)*64],dtype='<f4').reshape(4,4).T.astype(np.float64)
    rest_error=max(rest_error,float(np.max(np.abs(new_globals[i]@mat-np.eye(4)))))
if rest_error>2e-5: raise RuntimeError(f'Rest pose inverse bind failure: {rest_error}')

# All 139 clips remain byte-for-byte unchanged; only remap their 22 channel indices.
new_anim_j=[i+1 for i in R['animJ']]
if new_anim_j!=list(range(1,23)): raise RuntimeError('Unexpected body animation joint map')
for clip_name,clip in R['clips'].items():
    if len(base64.b64decode(clip['d']))!=clip['n']*22*7*2:
        raise RuntimeError(f'Bad clip data length: {clip_name}')

def b64(x): return base64.b64encode(x).decode('ascii')
data={
 'baseSignature':base_sig,'nJ':53,'names':new_names,'par':new_par,'rest':new_rest,
 'ib':b64(bytes(ib_bytes)),'j':b64(new_j.tobytes()),'w':b64(new_w.tobytes()),
 'animJ':new_anim_j,'fingerNames':finger_names,'fingerBoneLengthScale':FINGER_BONE_LENGTH_SCALE,
 'fingerWeightsEnabled':False,'reason':'The current in-game hand mesh does not have reliable separated finger topology; use the existing Hand bone only until a proper finger mesh is introduced.'
}

# Runtime extension fails closed if the base rig differs.
extension=r'''/* V105: keep the 53-bone skeleton but stop stretching fingers on the current low-detail hand mesh. */
(()=>{'use strict';
const DATA=__DATA__;
const setState=(v,msg)=>{window.__V105_RIG_STATE=v;window.__V105_RIG_MESSAGE=msg||'';};
try{
 if(typeof RIG==='undefined'||!RIG){setState('unavailable','RIG missing');return;}
 const sig=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h.toString(16).padStart(8,'0');};
 const actual=[RIG.v,RIG.j,RIG.w,RIG.ib].map(sig).join(':');
 const ok=RIG.nJ===22&&RIG.nV===6459&&RIG.names.length===22&&Object.keys(RIG.clips||{}).length===139&&actual===DATA.baseSignature;
 if(!ok){setState('fallback','Base signature mismatch; original rig remains untouched.');return;}
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const ji=bytes(DATA.j),we=bytes(DATA.w),ib=bytes(DATA.ib);
 if(DATA.names.length!==53||DATA.rest.length!==53||DATA.par.length!==53||ji.length!==RIG.nV*4||we.length!==RIG.nV*4||ib.length!==53*64){setState('fallback','Invalid V105 rig buffer lengths.');return;}
 for(let i=0;i<ji.length;i++)if(ji[i]>=23){setState('fallback','V105 hand safety check failed: a game vertex references a finger bone.');return;}
 for(let i=0;i<we.length;i+=4)if(we[i]+we[i+1]+we[i+2]+we[i+3]!==255){setState('fallback','Invalid skin weight sum.');return;}
 // Commit only after every check passes.
 RIG.names=DATA.names;RIG.par=DATA.par;RIG.rest=DATA.rest;RIG.ib=DATA.ib;RIG.j=DATA.j;RIG.w=DATA.w;RIG.animJ=DATA.animJ;RIG.nJ=53;RIG.__v105RigExtended=true;
 RIG.fingerWeightsEnabled=false;RIG.fingerBoneLengthScale=DATA.fingerBoneLengthScale;
 setState('ready','53 joints; 139 clips preserved; hand mesh remains weighted to Hand bones only.');
 window.__V105_VERIFY_RIG=function(){
  try{
   const sk=typeof Skel!=='undefined'&&Skel&&Skel.nJ===53&&Skel.rig===RIG;
   const clipOk=!!(sk&&Skel.clipCount&&Skel.clipCount()===139);
   const allFingerNames=DATA.fingerNames.every(n=>RIG.names.includes(n));
   const ok=!!(sk&&clipOk&&allFingerNames&&RIG.animJ.length===22&&RIG.fingerWeightsEnabled===false);
   window.__V105_RIG_OK=ok;return ok;
  }catch(e){window.__V105_RIG_OK=false;return false;}
 };
}catch(e){setState('fallback','V105 extension rejected: '+(e&&e.message||e));console.warn('V105 hand-safety extension failed closed',e);}
})();
'''.replace('__DATA__',json.dumps(data,separators=(',',':')))

# Work on the extracted project only.
if OUT.exists(): shutil.rmtree(OUT)
shutil.copytree(ROOT,OUT)
(OUT/'reference_assets').mkdir(exist_ok=True)
shutil.copy2(GLB,OUT/'reference_assets/makehuman-base.glb')
(OUT/'js/v105-hand-finger-length-fix.js').write_text(extension,encoding='utf-8')

app_path=OUT/'js/app.js';app=app_path.read_text(encoding='utf-8')
old="const L=['rig','moves2','kittex','stad3d','stadgen','skel','render3d']"
new="const L=['rig','v105-hand-finger-length-fix','moves2','kittex','stad3d','stadgen','skel','render3d']"
if old not in app: raise RuntimeError('Expected app load3D array not found')
app=app.replace(old,new,1)
old_cache="s.src='js/'+f+'.js?v='+(f==='skel'?90:42)"
new_cache="s.src='js/'+f+'.js?v='+(f==='skel'?90:f==='v105-hand-finger-length-fix'?105:42)"
if old_cache not in app: raise RuntimeError('Expected loader cache pattern not found')
app=app.replace(old_cache,new_cache,1)
needle="if(f==='skel'){if(window.__V79_VERIFY_RIG)"
replace="if(f==='skel'){if(window.__V105_VERIFY_RIG){try{window.__V105_VERIFY_RIG();}catch(e){console.warn('V105 rig verification skipped',e);}}if(window.__V79_VERIFY_RIG)"
if needle not in app: raise RuntimeError('Post skeleton verify hook not found')
app=app.replace(needle,replace,1)
app_path.write_text(app,encoding='utf-8')
idx=OUT/'index.html';it=idx.read_text(encoding='utf-8')
it=it.replace('js/app.js?v=93','js/app.js?v=105',1);idx.write_text(it,encoding='utf-8')

# Include complete files and clear distinction from the unavailable V103 shoulder layer.
(OUT/'VERSION.txt').write_text('''مسيرة نجم — V105: 53-BONE RIG / HAND FINGER LENGTH SAFETY FIX
Base: V94 available archive (same lineage used by the tested V104 candidate).
Active skeleton: 53 joints = Root + original 22 body joints + 30 MakeHuman finger joints.
Animations: all 139 clips preserved; their 22 body channels remapped without altering clip data.
Hand fix: original in-game hand weights restored and remapped; no game vertex is weighted to the new finger bones until a proper finger-separated mesh is ready.
The 30 finger joints remain imported in the hierarchy with compact future segment lengths (0.72x).
No gameplay, movement, ball physics, controls, camera, formations, or set-piece logic changed.
This is a candidate build. V103 shoulder shaping was not available in the V94 source archive and is not represented here.
Rollback: V94 archive and V104 candidate.
''',encoding='utf-8')
(OUT/'UPDATE_NOTES_V105_AR.txt').write_text('''مسيرة نجم — V105: إصلاح استطالة الأصابع

سبب المشكلة:
- في المرشحة V104 تم تحويل جزء من أوزان عظمة اليد إلى مفاصل الأصابع الثلاثين على شبكة اليد الموجودة في اللعبة.
- شبكة اليد الحالية لا تحتوي على تقسيم هندسي موثوق لكل إصبع، لذا قد تنتقل الأوزان إلى رؤوس غير مناسبة وتسبب استطالة الأصابع أثناء الحركة.

الإصلاح:
- الاحتفاظ بهيكل التشغيل الكامل ذي 53 عظمة (Root + 22 عظمة جسم + 30 عظمة أصابع).
- إلغاء نقل أوزان اليد إلى مفاصل الأصابع في شبكة اللاعب الحالية.
- إعادة أوزان كل رأس إلى أوزان اللعبة الأصلية، مع إعادة ترقيم فهارس العظام فقط بسبب إدراج Root.
- التأكد أن لا رأس من مجسم اللاعب مرتبط بأحد مفاصل الأصابع الجديدة حاليًا.
- تقليل أطوال انتقالات مفاصل الأصابع المستقبلية إلى 72% من المصدر كقيمة تحفظية، دون أن يؤثر ذلك على شكل اليد الحالي لأن الأصابع غير مربوطة بالـmesh الآن.
- الحفاظ على الـInverse Bind matrices الجديدة والهيكل الهرمي الكامل.
- الحفاظ على 139 حركة كما هي، مع 22 قناة أنيميشن للجسم؛ لا توجد حركات أصابع مضافة بعد.

المهم:
- هذا يمنع عظام الأصابع الجديدة من سحب رؤوس اليد وإطالتها.
- الأصابع ستتحرك حاليًا مع عظمة اليد كوحدة واحدة، ولن يكون هناك ثني مستقل لكل إصبع حتى نجهز شبكة يد ذات أصابع مفصولة وننقل الأوزان بدقة.
- لم يتم تغيير منطق اللعب أو سرعة اللاعب أو الكرة أو الفيزياء أو التحكم.
- النسخة مبنية على V94 لأن حزمة V103 ذات تحسين الكتف لم تكن موجودة ضمن مصدر البناء المتاح؛ لا تعتبرها بديلًا موحدًا لنسخة V103 قبل دمج تحسين الكتف.
''',encoding='utf-8')

# Test report and manifest.
report=f'''تقرير اختبار V105 — إصلاح استطالة الأصابع

المصدر: V94 الكامل المتاح + ملف MakeHuman GLB المرجعي.
- الهيكل: 53 عظمة (Root + 22 جسم + 30 إصبع).
- الحركات: {len(R['clips'])} مقطع محفوظة دون تغيير بيانات الحركة؛ قنوات الجسم 22 فقط بعد إعادة ترقيمها.
- رؤوس المجسم: {R['nV']}; المثلثات: {R['nI']//3}.
- أوزان اليد: استعادة الأوزان الأصلية بالكامل؛ لا يوجد أي وزن غير صفري على عظام الأصابع الجديدة.
- مجموع الأوزان لكل رأس = 255.
- أكبر فهرس عظمة في شبكة اللاعب = {int(new_j.max())}; فهارس جميع الرؤوس تقع ضمن عظام الجسم الـ22 بعد الإزاحة.
- خطأ تطابق وضعية الراحة الأقصى لمصفوفات الربط بعد الإضافة: {rest_error:.8g}.
- جميع أسماء العظام الإضافية الثلاثين موجودة في الهيكل؛ عظام الأصابع موجودة لكن غير مستخدمة في skin weights الحالية.

التحقق المطلوب على الجهاز:
- إعادة تجربة وضعية الاحتفال التي ظهرت فيها استطالة الأصابع.
- فحص اليد أثناء الجري، التمرير، التسديد والاحتكاك.
- التأكد من اختفاء الاستطالة وعدم ظهور فجوات أو انكماش في كف اليد.

القيود:
- لم تتم إضافة حركة مستقلة للأصابع؛ ستتحرك اليد حاليًا كوحدة واحدة.
- لم يتم تشغيل مباراة Android مرئية داخل بيئة البناء.
- هذه المرشحة مبنية على V94، وليست دمجًا لطبقة كتف V103.
'''
(OUT/'TEST_REPORT_V105_AR.txt').write_text(report,encoding='utf-8')
manifest={'version':'V105-candidate','base':'V94','source_glb_sha256':hashlib.sha256(glb).hexdigest(),'skeleton_joint_count':53,'root_joint':1,'body_joints':22,'finger_joints':30,'animation_clips_preserved':len(R['clips']),'animation_channels':22,'vertex_count':R['nV'],'triangle_count':R['nI']//3,'hand_weights_restored':True,'vertices_weighted_to_finger_joints':0,'finger_bone_translation_scale':FINGER_BONE_LENGTH_SCALE,'rest_pose_inverse_bind_max_error':rest_error,'visual_android_tested':False,'v103_shoulder_layer_included':False}
(OUT/'V105_BUILD_MANIFEST.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

# Runtime test script (Node, no additional npm dependencies).
test_js=r'''// Run from project root: node tools/test_v105_runtime.js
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
'''
(OUT/'tools').mkdir(exist_ok=True)
(OUT/'tools/test_v105_runtime.js').write_text(test_js,encoding='utf-8')
# Copy reproducible script to package.
shutil.copy2(Path('/mnt/data/build_v105_hand_fix.py'),OUT/'tools/build_v105_hand_fix.py')

# Make complete ZIP.
if ZIP_OUT.exists(): ZIP_OUT.unlink()
with zipfile.ZipFile(ZIP_OUT,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as zf:
    for f in sorted(OUT.rglob('*')):
        if f.is_file(): zf.write(f,f.relative_to(OUT.parent))
print(json.dumps({'zip':str(ZIP_OUT),'zip_bytes':ZIP_OUT.stat().st_size,'joints':53,'finger_bone_weights':0,'rest_bind_error':rest_error,'base_rig_signature':base_sig},ensure_ascii=False,indent=2))
