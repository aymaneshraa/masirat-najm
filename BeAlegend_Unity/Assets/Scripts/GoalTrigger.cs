using UnityEngine;

public class GoalTrigger : MonoBehaviour
{
    public bool homeGoal;
    void OnTriggerEnter(Collider other)
    {
        if (other.GetComponent<BallMarker>() == null) return;
        MatchRuntime match = FindObjectOfType<MatchRuntime>();
        if (match != null) match.Goal(!homeGoal);
    }
}