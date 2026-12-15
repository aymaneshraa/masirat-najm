using UnityEngine;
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