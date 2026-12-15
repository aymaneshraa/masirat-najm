using UnityEngine;
public class TouchMatchControls : MonoBehaviour
{
    public MatchRuntime game;
    void OnGUI()
    {
        if(!game)return;
        float s=Mathf.Min(Screen.width,Screen.height);
        var area=new Rect(22,Screen.height-s*.34f,s*.34f,s*.34f);
        GUI.color=new Color(1,1,1,.22f);GUI.Box(area,"");
        GUI.color=Color.white;
        Vector2 v=Vector2.zero;
        if(Input.touchCount>0)
        {
            var t=Input.GetTouch(0);Vector2 p=new Vector2(t.position.x,Screen.height-t.position.y);
            if(area.Contains(p)){Vector2 c=area.center;v=Vector2.ClampMagnitude((p-c)/(s*.13f),1);}
        }
        if(v.sqrMagnitude>.01f)
        {
            var player=game.home[9];Vector3 d=new Vector3(v.x,0,-v.y);
            player.position+=d*5.2f*Time.deltaTime;player.position=new Vector3(Mathf.Clamp(player.position.x,-51,51),1,Mathf.Clamp(player.position.z,-33,33));
            if(d.sqrMagnitude>.01f)player.rotation=Quaternion.LookRotation(d);
        }
        var kick=new Rect(Screen.width-s*.22f,Screen.height-s*.23f,s*.18f,s*.18f);
        if(GUI.Button(kick,"SHOOT"))game.TryKick(game.home[9]);
    }
}
