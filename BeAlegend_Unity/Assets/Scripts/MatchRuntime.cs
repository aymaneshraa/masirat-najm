using UnityEngine;
using UnityEngine.UI;
using System.Collections.Generic;

public class MatchRuntime : MonoBehaviour
{
    public Rigidbody ball; public Transform[] home,away; public Text scoreText;
    public int homeScore,awayScore; float elapsed; bool kickoff=true;
    public void Initialize(GameObject ballObject,List<Transform> h,List<Transform> a)
    {
        ball=ballObject.GetComponent<Rigidbody>();home=h.ToArray();away=a.ToArray();
        foreach(var p in home)p.GetComponent<FootballerAgent>().match=this;
        foreach(var p in away)p.GetComponent<FootballerAgent>().match=this;
    }
    void Update()
    {
        elapsed+=Time.deltaTime;
        if(scoreText)scoreText.text=$"HOME  {homeScore}  -  {awayScore}  AWAY     {Mathf.FloorToInt(elapsed/60):00}:{Mathf.FloorToInt(elapsed%60):00}";
        if(Input.GetKeyDown(KeyCode.Space))TryKick(home[9]);
    }
    public void TryKick(Transform player)
    {
        if(!ball||Vector3.Distance(player.position,ball.position)>3.2f)return;
        Vector3 dir=(new Vector3(52.5f,0,0)-player.position).normalized;
        ball.AddForce((dir*13f+Vector3.up*3.5f),ForceMode.VelocityChange);
    }
    public void Goal(bool homeScored)
    {
        if(homeScored)homeScore++;else awayScore++;
        ball.velocity=Vector3.zero;ball.angularVelocity=Vector3.zero;ball.position=Vector3.zero;
    }
}
public class GoalTrigger : MonoBehaviour
{
    public bool homeGoal;
    void OnTriggerEnter(Collider other)
    {
        if(other.GetComponent<BallMarker>()!=null)
        {
            var match=FindObjectOfType<MatchRuntime>();
            if(match)match.Goal(!homeGoal);
        }
    }
}
public class BallMarker : MonoBehaviour {}
