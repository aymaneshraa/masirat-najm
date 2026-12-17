using UnityEngine;

public class GoalTrigger : MonoBehaviour
{
    public bool homeGoal;

    void OnTriggerEnter(Collider other)
    {
        TryAwardGoal(other);
    }

    void OnTriggerStay(Collider other)
    {
        // The ball may enter the goal volume before its whole body crosses
        // the line; keep checking while it remains inside the trigger.
        TryAwardGoal(other);
    }

    void TryAwardGoal(Collider other)
    {
        if (other == null || other.GetComponent<BallMarker>() == null) return;

        Bounds ballBounds = other.bounds;
        Vector3 center = ballBounds.center;
        Vector3 extents = ballBounds.extents;
        const float goalLineX = 52.5f;
        const float innerPostZ = 3.57f;
        const float crossbarBottomY = 2.35f;
        const float groundY = 0f;

        // A goal counts only after the complete ball has crossed the line
        // and fits inside the posts and beneath the crossbar.
        Rigidbody ballBody = other.attachedRigidbody;
        if (ballBody == null) return;

        // Reject a ball that is returning from behind the goal into the
        // sensor; a valid crossing must be moving out of the field.
        bool movingThroughGoal = homeGoal
            ? ballBody.velocity.x < -0.05f
            : ballBody.velocity.x > 0.05f;
        bool completelyAcross = homeGoal
            ? center.x + extents.x < -goalLineX
            : center.x - extents.x > goalLineX;
        bool insidePosts = Mathf.Abs(center.z) + extents.z <= innerPostZ;
        bool belowCrossbar = center.y + extents.y <= crossbarBottomY;
        bool aboveGround = center.y - extents.y >= groundY - 0.02f;

        if (!movingThroughGoal || !completelyAcross || !insidePosts || !belowCrossbar || !aboveGround)
            return;

        MatchRuntime match = FindAnyObjectByType<MatchRuntime>();
        if (match != null) match.Goal(!homeGoal);
    }
}
