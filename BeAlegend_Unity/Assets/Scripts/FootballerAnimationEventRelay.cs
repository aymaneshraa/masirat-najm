using UnityEngine;

// Receives AnimationEvents on the exact GameObject that owns the Animator.
// The gameplay agent may live on the prefab root, so resolve it through parents.
[DisallowMultipleComponent]
public sealed class FootballerAnimationEventRelay : MonoBehaviour
{
    const string ContactFootBoneName = "Bip01_R_Foot";
    static readonly string[] ContactFootNames = { "RightFoot", "mixamorig:RightFoot", "mixamorig_RightFoot", "Bip01 R Foot", "Bip01_R_Toe0" };
    static readonly string[] LeftContactFootNames = { "LeftFoot", "mixamorig:LeftFoot", "mixamorig_LeftFoot", "Bip01 L Foot", "Bip01_L_Foot" };
    Transform contactFoot;
    Transform contactToe;
    Transform leftContactFoot;
    Transform leftContactToe;
    Animator cachedAnimator;
    Transform cachedHierarchyRoot;
    Avatar cachedAvatar;
    bool contactBoneSearchCompleted;

    public bool HasContactFoot
    {
        get
        {
            CacheContactFoot();
            return contactFoot != null || contactToe != null;
        }
    }

    static bool IsFiniteVector(Vector3 value)
    {
        return !float.IsNaN(value.x) && !float.IsInfinity(value.x) &&
            !float.IsNaN(value.y) && !float.IsInfinity(value.y) &&
            !float.IsNaN(value.z) && !float.IsInfinity(value.z);
    }

    public Vector3 ContactPoint
    {
        get
        {
            CacheContactFoot();
            if (contactToe != null)
            {
                Vector3 toePoint = contactToe.position + contactToe.forward * 0.06f;
                if (IsFiniteVector(toePoint)) return toePoint;
            }
            if (contactFoot != null)
            {
                Vector3 footPoint = contactFoot.position + contactFoot.forward * 0.18f;
                if (IsFiniteVector(footPoint)) return footPoint;
            }

            Vector3 fallback = transform.position +
                transform.forward * 0.32f + Vector3.down * 0.55f;
            return IsFiniteVector(fallback) ? fallback : Vector3.zero;
        }
    }

    void Awake()
    {
        CacheContactFoot();
    }

    void OnEnable()
    {
        contactBoneSearchCompleted = false;
    }

    void OnTransformChildrenChanged()
    {
        contactFoot = null;
        contactToe = null;
        leftContactFoot = null;
        leftContactToe = null;
        cachedAnimator = null;
        cachedAvatar = null;
        cachedHierarchyRoot = null;
        contactBoneSearchCompleted = false;
    }

    void CacheContactFoot()
    {
        // Resolve bones only inside the FootballerAgent that owns this relay.
        // transform.root may be a shared match container holding all 22 players;
        // scanning it can bind this relay to another player's identically named
        // foot bone, producing contact points tens of metres away.
        FootballerAgent ownerAgent = GetComponentInParent<FootballerAgent>();
        Transform hierarchyRoot = ownerAgent != null ? ownerAgent.transform : transform;
        if (hierarchyRoot == null)
            return;

        if (cachedHierarchyRoot != hierarchyRoot)
        {
            contactFoot = null;
            contactToe = null;
            leftContactFoot = null;
            leftContactToe = null;
            cachedAnimator = null;
            cachedAvatar = null;
            cachedHierarchyRoot = hierarchyRoot;
            contactBoneSearchCompleted = false;
        }

        if (contactBoneSearchCompleted)
        {
            if (cachedAnimator != null && cachedAnimator.avatar == cachedAvatar)
                return;

            // A missing/destroyed Animator is not a permanent cache hit:
            // prefabs may receive a replacement Animator after this relay's Awake.
            if (cachedAnimator == null)
            {
                cachedAnimator = hierarchyRoot.GetComponentInChildren<Animator>(true);
                if (cachedAnimator == null)
                    return;
            }
        }

        contactFoot = null;
        contactToe = null;
        leftContactFoot = null;
        leftContactToe = null;

        if (cachedAnimator == null)
            cachedAnimator = hierarchyRoot.GetComponentInChildren<Animator>(true);
        if (cachedAnimator != null && cachedAnimator.isHuman)
        {
            contactFoot = cachedAnimator.GetBoneTransform(HumanBodyBones.RightFoot);
            contactToe = cachedAnimator.GetBoneTransform(HumanBodyBones.RightToes);
            leftContactFoot = cachedAnimator.GetBoneTransform(HumanBodyBones.LeftFoot);
            leftContactToe = cachedAnimator.GetBoneTransform(HumanBodyBones.LeftToes);
            if ((contactFoot != null || contactToe != null) &&
                (leftContactFoot != null || leftContactToe != null))
            {
                cachedAvatar = cachedAnimator.avatar;
                contactBoneSearchCompleted = true;
                return;
            }
        }

        Transform[] hierarchy = hierarchyRoot.GetComponentsInChildren<Transform>(true);
        foreach (Transform candidate in hierarchy)
        {
            if (candidate == null) continue;
            if (candidate.name == ContactFootBoneName)
            {
                contactFoot = candidate;
                continue;
            }
            for (int i = 0; i < LeftContactFootNames.Length; i++)
            {
                if (string.Equals(candidate.name, LeftContactFootNames[i], System.StringComparison.OrdinalIgnoreCase))
                {
                    leftContactFoot = candidate;
                    break;
                }
            }
            if (candidate.name.IndexOf("Toe", System.StringComparison.OrdinalIgnoreCase) >= 0 &&
                (candidate.name.IndexOf("Left", System.StringComparison.OrdinalIgnoreCase) >= 0 ||
                 candidate.name.IndexOf("L_", System.StringComparison.OrdinalIgnoreCase) >= 0 ||
                 candidate.name.IndexOf("L ", System.StringComparison.OrdinalIgnoreCase) >= 0))
                leftContactToe = candidate;
            if (candidate.name.IndexOf("Toe", System.StringComparison.OrdinalIgnoreCase) >= 0 &&
                (candidate.name.IndexOf("Right", System.StringComparison.OrdinalIgnoreCase) >= 0 ||
                 candidate.name.IndexOf("R_", System.StringComparison.OrdinalIgnoreCase) >= 0 ||
                 candidate.name.IndexOf("R ", System.StringComparison.OrdinalIgnoreCase) >= 0))
                contactToe = candidate;
            for (int i = 0; i < ContactFootNames.Length; i++)
            {
                if (string.Equals(candidate.name, ContactFootNames[i], System.StringComparison.OrdinalIgnoreCase))
                {
                    contactFoot = candidate;
                    break;
                }
            }
        }

        cachedAvatar = cachedAnimator != null ? cachedAnimator.avatar : null;
        contactBoneSearchCompleted = true;
    }

    FootballerAgent GetEligibleAgent()
    {
        FootballerAgent agent = GetComponentInParent<FootballerAgent>();
        // A dismissed or disabled player must not process late animation events.
        // Keep the agent-side sentOff checks as a second line of protection.
        return agent != null && agent.isActiveAndEnabled && !agent.IsSentOff
            ? agent : null;
    }

    public void OnFootballBallContact()
    {
        FootballerAgent agent = GetEligibleAgent();
        if (agent != null)
            agent.ReceiveAnimationBallContact(ContactPoint, HasContactFoot);
    }

    public void OnFootballHeaderContact()
    {
        FootballerAgent agent = GetEligibleAgent();
        if (agent != null)
            agent.ReceiveAnimationHeaderContact();
    }

    Vector3 LeftContactPoint
    {
        get
        {
            if (leftContactToe != null)
            {
                Vector3 toePoint = leftContactToe.position + leftContactToe.forward * 0.06f;
                if (IsFiniteVector(toePoint)) return toePoint;
            }
            if (leftContactFoot != null)
            {
                Vector3 footPoint = leftContactFoot.position + leftContactFoot.forward * 0.18f;
                if (IsFiniteVector(footPoint)) return footPoint;
            }
            return ContactPoint;
        }
    }

    bool HasDribbleContactFoot => HasContactFoot ||
        leftContactFoot != null || leftContactToe != null;

    public void OnFootballDribbleContact()
    {
        FootballerAgent agent = GetEligibleAgent();
        if (agent == null) return;

        // Resolve the player first: a dismissed player's late event must not
        // trigger hierarchy scans or update cached foot references.
        CacheContactFoot();
        Vector3 dribblePoint = leftContactFoot != null || leftContactToe != null
            ? agent.SelectDribbleContactPoint(ContactPoint, LeftContactPoint)
            : ContactPoint;
        agent.ReceiveAnimationDribbleContact(dribblePoint, HasDribbleContactFoot);
    }

    public void OnFootballKeeperContact()
    {
        FootballerAgent agent = GetEligibleAgent();
        if (agent != null)
            agent.ReceiveAnimationGoalkeeperContact();
    }

    public void OnFootballTackleContact()
    {
        FootballerAgent agent = GetEligibleAgent();
        if (agent != null)
            agent.ReceiveAnimationTackleContact(ContactPoint, HasContactFoot);
    }

    public void OnFootballThrowInContact()
    {
        FootballerAgent agent = GetEligibleAgent();
        if (agent != null)
            agent.ReceiveAnimationThrowInContact();
    }
}
