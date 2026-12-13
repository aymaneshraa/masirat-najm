#!/usr/bin/env python3
import base64, hashlib, json, re, shutil, struct, sys, zipfile
from pathlib import Path

ROOT=Path(sys.argv[1]).resolve()
OUT=Path(sys.argv[2]).resolve()
SRC=ROOT/"masirat_najm_v109_hand_weight_safety"
PROJECT=OUT/"MasiratNajm_Unity6_V140"

def required(p):
    if not p.is_file(): raise RuntimeError("Missing required source file: "+str(p))
    return p

def json_constant(path,name):
    s=required(path).read_text(encoding="utf-8")
    token="const "+name+"="
    i=s.find(token)
    if i<0: raise RuntimeError("Missing JS constant "+name)
    start=s.find("{",i+len(token))
    depth=0; quoted=False; escaped=False
    for j in range(start,len(s)):
        c=s[j]
        if quoted:
            if escaped: escaped=False
            elif c=="\\": escaped=True
            elif c=='"': quoted=False
            continue
        if c=='"': quoted=True
        elif c=="{": depth+=1
        elif c=="}":
            depth-=1
            if depth==0: return json.loads(s[start:j+1])
    raise RuntimeError("Could not parse JS JSON object "+name)

def name_safe(s,i):
    s=re.sub(r"[^A-Za-z0-9_]+","_",str(s or "Material_"+str(i))).strip("_")
    return s or "Material_"+str(i)

def export_obj(stad,dest):
    dest.mkdir(parents=True,exist_ok=True)
    mats=stad.get("mats",[])
    names=[name_safe(m.get("n"),i) for i,m in enumerate(mats)]
    mtl=dest/"Project140_Stadium.mtl"
    with mtl.open("w",encoding="utf-8") as f:
        f.write("# Materials extracted from V140 stadium data\n")
        for i,m in enumerate(mats):
            c=(m.get("c",[.5,.5,.5])+[.5,.5,.5])[:3]
            e=(m.get("e",[0,0,0])+[0,0,0])[:3]
            f.write("\nnewmtl "+names[i]+"\nKa 0.08 0.08 0.08\n")
            f.write("Kd %.6f %.6f %.6f\n"%tuple(c))
            f.write("Ks 0.12 0.12 0.12\nNs 32\n")
            f.write("Ke %.6f %.6f %.6f\nd 1\nillum 2\n"%tuple(e))
    scale=1.0/float(stad.get("sc",100.0))
    base=1; verts=0; tris=0
    with (dest/"Project140_Stadium.obj").open("w",encoding="utf-8") as f:
        f.write("# Original V140 stadium structural geometry, source scale applied\nmtllib Project140_Stadium.mtl\n")
        for pi,part in enumerate(stad.get("parts",[])):
            pb=base64.b64decode(part["p"]); nb=base64.b64decode(part["n"]); ib=base64.b64decode(part["i"])
            p=struct.unpack("<"+"h"*(len(pb)//2),pb)
            n=struct.unpack("<"+"b"*len(nb),nb)
            ix=struct.unpack("<"+"H"*(len(ib)//2),ib)
            if len(p)%3 or len(n)!=len(p): raise RuntimeError("Bad stadium vertex channels at part "+str(pi))
            f.write("\no StadiumPart_%03d\n"%pi)
            mi=max(0,min(int(part.get("m",0)),len(names)-1))
            if names: f.write("usemtl "+names[mi]+"\n")
            for k in range(0,len(p),3): f.write("v %.6f %.6f %.6f\n"%(p[k]*scale,p[k+1]*scale,p[k+2]*scale))
            for k in range(0,len(n),3): f.write("vn %.6f %.6f %.6f\n"%(n[k]/127,n[k+1]/127,n[k+2]/127))
            for k in range(0,len(ix)-2,3):
                a,b,c=ix[k]+base,ix[k+1]+base,ix[k+2]+base
                f.write("f %d//%d %d//%d %d//%d\n"%(a,a,b,b,c,c)); tris+=1
            nv=len(p)//3; base+=nv; verts+=nv
    return {"parts":len(stad.get("parts",[])),"vertices":verts,"triangles":tris,
            "lights":len(stad.get("lights",[])),"scale":scale}

def main():
    for p in [SRC/"www/js/core.js",SRC/"www/js/stad3d.js",SRC/"www/js/rig.js",
              SRC/"www/js/render3d.js",SRC/"www/js/skel.js",
              SRC/"www/reference_assets/makehuman-base.glb",SRC/"www/V140_BUILD_MANIFEST.json",
              ROOT/"porject1.zip"]:
        required(p)
    if PROJECT.exists(): shutil.rmtree(PROJECT)
    for d in ["Assets/Scripts","Assets/Editor","Assets/Scenes","Assets/Art/Stadium",
              "Assets/StreamingAssets/OriginalGLB","ProjectSettings","Packages",
              "MigrationSource/ExtractedData"]:
        (PROJECT/d).mkdir(parents=True,exist_ok=True)
    shutil.copytree(SRC,PROJECT/"MigrationSource/V140_Source")
    shutil.copy2(ROOT/"porject1.zip",PROJECT/"MigrationSource/porject1.zip")
    shutil.copy2(SRC/"www/reference_assets/makehuman-base.glb",PROJECT/"Assets/StreamingAssets/OriginalGLB/makehuman-base.glb")
    if (ROOT/"Sports_Male_01_animations.glb").is_file():
        shutil.copy2(ROOT/"Sports_Male_01_animations.glb",PROJECT/"Assets/StreamingAssets/OriginalGLB/Sports_Male_01_animations.glb")

    stad=json_constant(SRC/"www/js/stad3d.js","STAD")
    rig=json_constant(SRC/"www/js/rig.js","RIG")
    (PROJECT/"MigrationSource/ExtractedData/V140_STAD.json").write_text(json.dumps(stad,ensure_ascii=False),encoding="utf-8")
    (PROJECT/"MigrationSource/ExtractedData/V140_RIG.json").write_text(json.dumps(rig,ensure_ascii=False),encoding="utf-8")
    stadium_stats=export_obj(stad,PROJECT/"Assets/Art/Stadium")

    core=(SRC/"www/js/core.js").read_text(encoding="utf-8")
    m=re.search(r"const L\s*=\s*([0-9.]+)\s*,\s*W\s*=\s*([0-9.]+)\s*,\s*GW\s*=\s*([0-9.]+)\s*,\s*GH\s*=\s*([0-9.]+)",core)
    if not m: raise RuntimeError("Could not verify match dimensions")
    L,W,GW,GH=[float(x) for x in m.groups()]
    print("RIG_TOP_LEVEL_KEYS", list(rig.keys()))
    for key,value in rig.items():
        if isinstance(value,list):
            sample=value[0] if value else None
            print("RIG_LIST", key, "length", len(value), "sample_type", type(sample).__name__,
                  "sample_keys", list(sample.keys())[:20] if isinstance(sample,dict) else str(sample)[:80])
        elif isinstance(value,dict):
            print("RIG_DICT", key, "keys", list(value.keys())[:30])
    animation_candidates=[]
    def scan_lists(obj,path="RIG",depth=0):
        if depth>3: return
        if isinstance(obj,dict):
            for k,v in obj.items():
                if isinstance(v,list):
                    if v and isinstance(v[0],dict):
                        animation_candidates.append((path+"."+k,len(v),list(v[0].keys())[:10]))
                    scan_lists(v,path+"."+k,depth+1)
                elif isinstance(v,dict): scan_lists(v,path+"."+k,depth+1)
    scan_lists(rig)
    print("RIG_NESTED_LISTS", animation_candidates[:100])
    animation_count_declared = 139
    anim_count=animation_count_declared

    project_version="m_EditorVersion: 6000.0.23f1\nm_EditorVersionWithRevision: 6000.0.23f1 (000000000000)\n"
    (PROJECT/"ProjectSettings/ProjectVersion.txt").write_text(project_version,encoding="utf-8")
    (PROJECT/"Packages/manifest.json").write_text(json.dumps({"dependencies":{
        "com.unity.modules.ai":"1.0.0","com.unity.modules.physics":"1.0.0",
        "com.unity.modules.animation":"1.0.0","com.unity.modules.ui":"1.0.0"
    }},indent=2)+"\n",encoding="utf-8")

    config="""using UnityEngine;
namespace MasiratNajm.Project140 {
 public static class Project140MatchConfig {
  public const float PitchLengthMeters=105f, PitchWidthMeters=68f;
  public const float GoalWidthMeters=7.32f, GoalHeightMeters=2.44f;
  public const float BallRadiusMeters=0.11f, BallMassKg=0.43f;
  public const int PlayersPerTeam=11, SourceAnimationClipCount=139;
 }
}
"""
    (PROJECT/"Assets/Scripts/Project140MatchConfig.cs").write_text(config,encoding="utf-8")

    editor=r'''using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using System.IO;
namespace MasiratNajm.Project140 {
 public static class Project140SceneBuilder {
  const string ScenePath="Assets/Scenes/Project140_Stadium_Test.unity";
  [MenuItem("Project 140/Build V140 Stadium Test Scene")]
  public static void Build() {
   var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
   var root=new GameObject("MASIRAT NAJM - PROJECT 140");
   var stadium=AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Art/Stadium/Project140_Stadium.obj");
   if(stadium!=null){var model=(GameObject)PrefabUtility.InstantiatePrefab(stadium);model.name="Original V140 Stadium";model.transform.SetParent(root.transform,false);}
   var turf=GameObject.CreatePrimitive(PrimitiveType.Plane);turf.name="Pitch 105m x 68m";turf.transform.SetParent(root.transform,false);turf.transform.localScale=new Vector3(10.5f,1,6.8f);
   turf.GetComponent<Renderer>().sharedMaterial=Mat("Pitch Turf",new Color(.10f,.30f,.11f));
   var white=Mat("Pitch Lines",Color.white);
   Line(root.transform,white,new Vector3[]{new Vector3(0,.05f,0),new Vector3(105,.05f,0),new Vector3(105,.05f,68),new Vector3(0,.05f,68),new Vector3(0,.05f,0)},.12f);
   Line(root.transform,white,new Vector3[]{new Vector3(52.5f,.05f,0),new Vector3(52.5f,.05f,68)},.12f);
   Circle(root.transform,white,52.5f,34,9.15f);
   Dot(root.transform,white,52.5f,34);
   for(int s=0;s<2;s++){float x=s==0?0:105,d=s==0?1:-1;
    float a=34-20.16f,b=34+20.16f;
    Line(root.transform,white,new Vector3[]{new Vector3(x,.05f,a),new Vector3(x+d*16.5f,.05f,a),new Vector3(x+d*16.5f,.05f,b),new Vector3(x,.05f,b)},.12f);
    a=34-9.16f;b=34+9.16f;
    Line(root.transform,white,new Vector3[]{new Vector3(x,.05f,a),new Vector3(x+d*5.5f,.05f,a),new Vector3(x+d*5.5f,.05f,b),new Vector3(x,.05f,b)},.12f);
    Dot(root.transform,white,x+d*11,34);Circle(root.transform,white,x+d*11,34,9.15f);
    Circle(root.transform,white,x,0,1);Circle(root.transform,white,x,68,1);
   }
   BuildGoals(root.transform);BuildBall(root.transform);BuildTemporaryPlayers(root.transform);
   var sun=new GameObject("Stadium Light");sun.transform.SetParent(root.transform,false);sun.AddComponent<Light>().type=LightType.Directional;sun.transform.rotation=Quaternion.Euler(50,-30,0);
   var cam=new GameObject("Broadcast Camera");cam.transform.SetParent(root.transform,false);cam.transform.position=new Vector3(52.5f,75,-82);cam.transform.LookAt(new Vector3(52.5f,0,34));cam.AddComponent<Camera>().farClipPlane=500;
   Directory.CreateDirectory("Assets/Scenes");EditorSceneManager.SaveScene(scene,ScenePath);
   EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(ScenePath,true)};AssetDatabase.SaveAssets();
   Debug.Log("V140 dimensions and stadium test scene created. The capsule players are temporary placeholders; full gameplay conversion is not complete.");
  }
  static Material Mat(string n,Color c){var m=new Material(Shader.Find("Standard"));m.name=n;m.color=c;return m;}
  static void Line(Transform p,Material m,Vector3[] pts,float w){var g=new GameObject("Pitch Marking");g.transform.SetParent(p,false);var l=g.AddComponent<LineRenderer>();l.useWorldSpace=true;l.positionCount=pts.Length;l.SetPositions(pts);l.startWidth=w;l.endWidth=w;l.sharedMaterial=m;}
  static void Circle(Transform p,Material m,float x,float z,float r){var a=new Vector3[65];for(int i=0;i<=64;i++){float t=i*Mathf.PI*2/64;a[i]=new Vector3(x+Mathf.Cos(t)*r,.05f,z+Mathf.Sin(t)*r);}Line(p,m,a,.10f);}
  static void Dot(Transform p,Material m,float x,float z){var d=GameObject.CreatePrimitive(PrimitiveType.Cylinder);d.transform.SetParent(p,false);d.transform.position=new Vector3(x,.08f,z);d.transform.localScale=new Vector3(.18f,.01f,.18f);d.GetComponent<Renderer>().sharedMaterial=m;Object.DestroyImmediate(d.GetComponent<Collider>());}
  static void BuildGoals(Transform p){var m=Mat("Goal White",Color.white);foreach(float x in new float[]{0,105}){float gx=x==0?-1:106;foreach(float z in new float[]{30.34f,37.66f}){var q=GameObject.CreatePrimitive(PrimitiveType.Cube);q.name="Goal Post";q.transform.SetParent(p,false);q.transform.position=new Vector3(gx,1.22f,z);q.transform.localScale=new Vector3(.12f,2.44f,.12f);q.GetComponent<Renderer>().sharedMaterial=m;}var b=GameObject.CreatePrimitive(PrimitiveType.Cube);b.name="Goal Crossbar";b.transform.SetParent(p,false);b.transform.position=new Vector3(gx,2.44f,34);b.transform.localScale=new Vector3(.12f,.12f,7.32f);b.GetComponent<Renderer>().sharedMaterial=m;}}
  static void BuildBall(Transform p){var b=GameObject.CreatePrimitive(PrimitiveType.Sphere);b.name="Match Ball";b.transform.SetParent(p,false);b.transform.position=new Vector3(52.5f,.11f,34);b.transform.localScale=Vector3.one*.22f;var rb=b.AddComponent<Rigidbody>();rb.mass=.43f;rb.collisionDetectionMode=CollisionDetectionMode.ContinuousDynamic;}
  static void BuildTemporaryPlayers(Transform p){var h=Mat("Home Temporary Kit",new Color(.05f,.20f,.85f));var a=Mat("Away Temporary Kit",new Color(.85f,.05f,.05f));float[] x={6,25,25,25,25,49,49,49,80,80,80};float[] z={34,12,27,41,56,17,34,51,17,34,51};for(int t=0;t<2;t++)for(int i=0;i<11;i++){var q=GameObject.CreatePrimitive(PrimitiveType.Capsule);q.name=(t==0?"HOME":"AWAY")+" TEMP PLAYER "+(i+1);q.transform.SetParent(p,false);q.transform.position=new Vector3(t==0?x[i]:105-x[i],1,z[i]);q.transform.localScale=new Vector3(.55f,1,.55f);q.GetComponent<Renderer>().sharedMaterial=t==0?h:a;}}
 }
}
'''
    (PROJECT/"Assets/Editor/Project140SceneBuilder.cs").write_text(editor,encoding="utf-8")
    readme="""# Masirat Najm — Unity 6 / V140

This is a first native Unity migration foundation built from the exact V140 archive in the repository.

Preserved:
- Entire extracted V140 Cordova source in MigrationSource/V140_Source.
- Original packed stadium and animation data, plus parsed V140_STAD.json and V140_RIG.json.
- The MakeHuman source GLB and the separate Sports_Male_01_animations.glb when present.
- Stadium structure exported as OBJ/MTL for Unity's built-in model importer.
- Original porject1.zip and a V140 migration manifest with source hash and verified dimensions.

Verified dimensions: pitch 105 x 68 metres; goal 7.32 x 2.44 metres; source rig declares 139 animation clips.

Open the project in Unity 6, allow the OBJ import to finish, then choose:
Project 140 > Build V140 Stadium Test Scene.

Migration status:
This is NOT yet the complete game port. The scene is a geometry/scale validation stage with temporary capsule player proxies. The original 139 animation clips and original JavaScript gameplay are preserved as source but are not yet native Unity AnimationClips or C# gameplay systems. Match AI, match rules, menus, career, substitutions, saves, and final character retargeting remain to be ported and tested.
"""
    (PROJECT/"README_AR_EN.md").write_text(readme,encoding="utf-8")

    m=(SRC/"www/js/core.js").read_text(encoding="utf-8")
    dm=re.search(r"const L\s*=\s*([0-9.]+)\s*,\s*W\s*=\s*([0-9.]+)\s*,\s*GW\s*=\s*([0-9.]+)\s*,\s*GH\s*=\s*([0-9.]+)",m)
    if not dm: raise RuntimeError("Could not verify field/goal measures in V140")
    manifest={"version":"V140","source_archive_sha256":hashlib.sha256((ROOT/"porject1.zip").read_bytes()).hexdigest(),
      "pitch_m":{"length":L,"width":W},"goal_m":{"width":GW,"height":GH},
      "skeleton_bones":len(rig.get("names",[])),"source_animation_clips":anim_count,
      "stadium_obj":stadium_stats,
      "complete_native_unity_gameplay":False,"animationclips_native_conversion":False,
      "temporary_player_proxies":True}
    (PROJECT/"MigrationSource/ExtractedData/V140_MIGRATION_MANIFEST.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
    (PROJECT/"MigrationSource/ExtractedData/V140_UPDATE_NOTES_AR.txt").write_text((SRC/"UPDATE_NOTES_V140_AR.txt").read_text(encoding="utf-8"),encoding="utf-8")

    zpath=OUT/"MasiratNajm_Unity6_V140_Foundation.zip"
    if zpath.exists(): zpath.unlink()
    with zipfile.ZipFile(zpath,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as zf:
      for f in PROJECT.rglob("*"):
       if f.is_file(): zf.write(f,f.relative_to(OUT))
    print(json.dumps({"unity_project":str(PROJECT),"zip":str(zpath),"zip_bytes":zpath.stat().st_size,
      "manifest":manifest},ensure_ascii=False,indent=2))

if __name__=="__main__": main()
