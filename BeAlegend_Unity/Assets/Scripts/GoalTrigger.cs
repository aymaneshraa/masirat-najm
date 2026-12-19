using UnityEngine;

public class GoalTrigger : MonoBehaviour
{
    public bool homeGoal;
    MatchRuntime cachedMatch;

    static bool IsFiniteVector(Vector3 value)
    {
        return !float.IsNaN(value.x) && !float.IsInfinity(value.x) &&
            !float.IsNaN(value.y) && !float.IsInfinity(value.y) &&
            !float.IsNaN(value.z) && !float.IsInfinity(value.z);
    }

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

        Rigidbody ballBody = other.attachedRigidbody;
        if (ballBody == null || !IsFiniteVector(ballBody.velocity))
            return;

        // A BallMarker can exist on another practice object or a previous
        // match. Goal sensors only score the exact Rigidbody owned by the
        // MatchRuntime in this active scene.
        if (cachedMatch == null)
            cachedMatch = FindAnyObjectByType<MatchRuntime>();
        if (cachedMatch == null || !cachedMatch.isActiveAndEnabled ||
            cachedMatch.ball != ballBody)
            cachedMatch = FindAnyObjectByType<MatchRuntime>();
        if (cachedMatch == null || !cachedMatch.isActiveAndEnabled ||
            cachedMatch.IsMatchEnded || cachedMatch.ball != ballBody)
            return;

        Bounds ballBounds = other.bounds;
        Vector3 center = ballBounds.center;
        Vector3 extents = ballBounds.extents;
        if (!IsFiniteVector(center) || !IsFiniteVector(extents))
            return;
        const float goalLineX = 52.5f;
        const float innerPostZ = 3.57f;
        const float crossbarBottomY = 2.35f;
        const float groundY = 0f;

        // A goal counts only after the complete ball has crossed the line
        // and fits inside the posts and beneath the crossbar.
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

        // homeGoal is authored by physical end (left=true). The scoring
        // team changes after halftime when both sides switch attacking ends.
        cachedMatch.GoalAtGoalLine(homeGoal);
    }
}
