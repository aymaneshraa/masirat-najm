using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using System.Collections.Generic;

public class BeALegendBootstrap : MonoBehaviour
{
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    static void Boot()
    {
        if (FindAnyObjectByType<BeALegendBootstrap>() == null)
            new GameObject("BE A LEGEND - Runtime").AddComponent<BeALegendBootstrap>();
    }

    void Awake()
    {
        Application.targetFrameRate = 60;
        Screen.sleepTimeout = SleepTimeout.NeverSleep;
        BuildGame();
    }

    void BuildGame()
    {
        RenderSettings.ambientLight = new Color(.62f,.66f,.72f);
        var light = new GameObject("Sun").AddComponent<Light>();
        light.type = LightType.Directional; light.intensity = 1.15f;
        light.transform.rotation = Quaternion.Euler(48,-32,0);

        MakeCube("Pitch", new Vector3(0,-.15f,0), new Vector3(105,.3f,68), new Color(.08f,.34f,.15f));
        BuildMarkings();
        BuildGoal(-1); BuildGoal(1);

        var stadium = gameObject.AddComponent<BeALegendStadiumPresentation>();
        stadium.Build();

        var ball = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        ball.name="Match Ball"; ball.transform.position=new Vector3(0,.35f,0); ball.transform.localScale=Vector3.one*.35f;
        ball.GetComponent<Renderer>().material=Mat(Color.white);
        var rb=ball.AddComponent<Rigidbody>(); rb.mass=.43f; rb.drag=.08f; rb.angularDrag=.05f;
        rb.collisionDetectionMode=CollisionDetectionMode.ContinuousDynamic;
        ball.AddComponent<BallMarker>();

        var game = gameObject.AddComponent<MatchRuntime>();
        game.Initialize(ball, MakeTeam(true), MakeTeam(false));

        var cameraObject = new GameObject("Broadcast Camera");
        cameraObject.tag = "MainCamera";
        var cam = cameraObject.AddComponent<Camera>();
        BroadcastCamera broadcastCamera = cameraObject.AddComponent<BroadcastCamera>();
        broadcastCamera.target = ball.transform;
        game.SetBroadcastCamera(broadcastCamera);

        BuildUI(game);
    }

    List<Transform> MakeTeam(bool home)
    {
        var list=new List<Transform>();
        Color c=home?new Color(.08f,.25f,.85f):new Color(.86f,.12f,.12f);
        for(int i=0;i<11;i++)
        {
            int row=i==0?0:(i<=4?1:(i<=7?2:3));
            int col=i==0?0:(i<=4?i-2:(i<=7?i-5:i-8));
            float z=(col-1.5f)*10f;
            float x=home?-28+row*17:28-row*17;
            if(i==0) { x=home?-46:46; z=0; }
            GameObject playerPrefab = Resources.Load<GameObject>("Players/BeALegendPlayer");
            GameObject p;
            if (playerPrefab != null)
            {
                p = Instantiate(playerPrefab);
                p.name = (home ? "Home " : "Away ") + (i + 1);
                p.transform.position = new Vector3(x, .9f, z);
                p.transform.rotation = Quaternion.identity;
                p.transform.localScale = Vector3.one;
                foreach (Renderer visual in p.GetComponentsInChildren<Renderer>(true))
                {
                    if (visual is SkinnedMeshRenderer) continue;
                    if (visual.sharedMaterial == null) visual.sharedMaterial = Mat(c);
                }
            }
            else
            {
                p = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                p.name = (home ? "Home " : "Away ") + (i + 1);
                p.transform.position = new Vector3(x, .9f, z);
                p.transform.localScale = new Vector3(.72f, .9f, .72f);
                p.GetComponent<Renderer>().material = Mat(c);
            }
            Rigidbody body = p.GetComponent<Rigidbody>();
            if (body == null) body = p.AddComponent<Rigidbody>();
            body.isKinematic = true;
            FootballerAgent ctl = p.GetComponent<FootballerAgent>();
            if (ctl == null) ctl = p.AddComponent<FootballerAgent>();
            ctl.home = home;
            ctl.number = i + 1;
            ctl.CaptureFormationPosition();
            list.Add(p.transform);
        }
        return list;
    }

    void BuildMarkings()
    {
        Line("Touchline North",new Vector3(-52.5f,.02f,-34),new Vector3(52.5f,.02f,-34));
        Line("Touchline South",new Vector3(-52.5f,.02f,34),new Vector3(52.5f,.02f,34));
        Line("Goal line A",new Vector3(-52.5f,.02f,-34),new Vector3(-52.5f,.02f,34));
        Line("Goal line B",new Vector3(52.5f,.02f,-34),new Vector3(52.5f,.02f,34));
        Line("Halfway",new Vector3(0,.025f,-34),new Vector3(0,.025f,34));
        Circle(new Vector3(0,.03f,0),9.15f);
        BoxLine(-52.5f,-20.16f,16.5f,40); BoxLine(52.5f,-20.16f,16.5f,40);
        BoxLine(-52.5f,-9.16f,5.5f,18.32f); BoxLine(52.5f,-9.16f,5.5f,18.32f);
        BuildCornerArcs();
    }
    void BuildCornerArcs()
    {
        const int segments = 16;
        const float radius = 0.95f;
        for (int xSign = -1; xSign <= 1; xSign += 2)
        {
            for (int zSign = -1; zSign <= 1; zSign += 2)
            {
                var arc = new GameObject("Corner Arc " + xSign + " " + zSign);
                var line = arc.AddComponent<LineRenderer>();
                line.useWorldSpace = true;
                line.loop = false;
                line.positionCount = segments + 1;
                line.startWidth = 0.10f;
                line.endWidth = 0.10f;
                line.material = Mat(Color.white);
                for (int i = 0; i <= segments; i++)
                {
                    float angle = (Mathf.PI * 0.5f) * i / segments;
                    Vector3 point = new Vector3(
                        xSign * 52.5f - xSign * Mathf.Cos(angle) * radius,
                        0.035f,
                        zSign * 34f - zSign * Mathf.Sin(angle) * radius);
                    line.SetPosition(i, point);
                }
            }
        }
    }
    void BoxLine(float x,float z,float dx,float dz)
    {
        float sign=x<0?1:-1;
        Line("Penalty box side",new Vector3(x+sign*dx,.03f,z),new Vector3(x+sign*dx,.03f,z+dz));
        Line("Penalty box end",new Vector3(x,.03f,z+dz),new Vector3(x+sign*dx,.03f,z+dz));
    }
    void Circle(Vector3 center,float r)
    {
        var go=new GameObject("Center Circle"); var lr=go.AddComponent<LineRenderer>();
        lr.useWorldSpace=true; lr.loop=true; lr.positionCount=64; lr.startWidth=.12f; lr.endWidth=.12f;
        lr.material=Mat(Color.white);
        for(int i=0;i<64;i++){float a=i*Mathf.PI*2/64;lr.SetPosition(i,center+new Vector3(Mathf.Cos(a)*r,0,Mathf.Sin(a)*r));}
    }
    void Line(string n,Vector3 a,Vector3 b)
    {
        var go=new GameObject(n); var lr=go.AddComponent<LineRenderer>();
        lr.positionCount=2;lr.SetPosition(0,a);lr.SetPosition(1,b);lr.startWidth=.12f;lr.endWidth=.12f;lr.material=Mat(Color.white);
    }
    void BuildGoal(int side)
    {
        float x=side*52.5f;
        MakeCube("Goal Crossbar",new Vector3(x,2.44f,0),new Vector3(.18f,.18f,7.32f),Color.white);
        MakeCube("Goal Post L",new Vector3(x,1.22f,-3.66f),new Vector3(.18f,2.44f,.18f),Color.white);
        MakeCube("Goal Post R",new Vector3(x,1.22f,3.66f),new Vector3(.18f,2.44f,.18f),Color.white);
        var trigger=MakeCube("Goal Trigger "+side,new Vector3(x-side*.9f,1.2f,0),new Vector3(1.8f,2.4f,7.2f),new Color(1,1,1,.05f));
        trigger.GetComponent<BoxCollider>().isTrigger=true;
        trigger.AddComponent<GoalTrigger>().homeGoal=side<0;
    }
    GameObject MakeCube(string n,Vector3 pos,Vector3 scale,Color color)
    {
        var g=GameObject.CreatePrimitive(PrimitiveType.Cube);g.name=n;g.transform.position=pos;g.transform.localScale=scale;g.GetComponent<Renderer>().material=Mat(color);return g;
    }
    Material Mat(Color c){var m=new Material(Shader.Find("Universal Render Pipeline/Lit")??Shader.Find("Standard"));m.color=c;return m;}
    void BuildUI(MatchRuntime game)
    {
        var canvasGO=new GameObject("Match HUD",typeof(Canvas),typeof(CanvasScaler),typeof(GraphicRaycaster));
        var canvas=canvasGO.GetComponent<Canvas>();canvas.renderMode=RenderMode.ScreenSpaceOverlay;
        var scaler=canvasGO.GetComponent<CanvasScaler>();scaler.uiScaleMode=CanvasScaler.ScaleMode.ScaleWithScreenSize;scaler.referenceResolution=new Vector2(1920,1080);
        if(FindAnyObjectByType<EventSystem>()==null)new GameObject("EventSystem",typeof(EventSystem),typeof(StandaloneInputModule));
        var panel=new GameObject("Score Panel",typeof(Image));panel.transform.SetParent(canvas.transform,false);
        var rect=panel.GetComponent<RectTransform>();rect.anchorMin=new Vector2(.35f,.9f);rect.anchorMax=new Vector2(.65f,.99f);rect.offsetMin=rect.offsetMax=Vector2.zero;
        panel.GetComponent<Image>().color=new Color(.02f,.05f,.08f,.82f);
        var txt=new GameObject("Score",typeof(Text));txt.transform.SetParent(panel.transform,false);
        var tr=txt.GetComponent<RectTransform>();tr.anchorMin=Vector2.zero;tr.anchorMax=Vector2.one;tr.offsetMin=tr.offsetMax=Vector2.zero;
        var text=txt.GetComponent<Text>();text.font=Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");text.alignment=TextAnchor.MiddleCenter;text.fontSize=34;text.color=Color.white;
        game.scoreText=text;
        var careerGO=new GameObject("Career Stats",typeof(Text));careerGO.transform.SetParent(canvas.transform,false);
        var careerRect=careerGO.GetComponent<RectTransform>();careerRect.anchorMin=new Vector2(.015f,.91f);careerRect.anchorMax=new Vector2(.34f,.985f);careerRect.offsetMin=careerRect.offsetMax=Vector2.zero;
        var careerLabel=careerGO.GetComponent<Text>();careerLabel.font=Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");careerLabel.alignment=TextAnchor.MiddleLeft;careerLabel.fontSize=20;careerLabel.color=Color.white;careerLabel.horizontalOverflow=HorizontalWrapMode.Wrap;game.careerText=careerLabel;
        var controls=new GameObject("Touch Controls").AddComponent<TouchMatchControls>();controls.game=game;controls.transform.SetParent(canvas.transform,false);
    }
}