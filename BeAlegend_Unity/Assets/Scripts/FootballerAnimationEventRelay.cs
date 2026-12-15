using UnityEngine;

// Receives AnimationEvents on the exact GameObject that owns the Animator.
// The gameplay agent may live on the prefab root, so resolve it through parents.
[DisallowMultipleComponent]
public sealed class FootballerAnimationEventRelay : MonoBehaviour
{
    public void OnFootballBallContact()
    {
        FootballerAgent agent = GetComponentInParent<FootballerAgent>();
        if (agent != null)
            agent.OnFootballBallContact();
    }
}
