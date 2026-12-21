using UnityEngine;

public enum FootballerTacticalRole
{
    Goalkeeper,
    Defender,
    HoldingMidfielder,
    CentralMidfielder,
    WideMidfielder,
    AttackingMidfielder,
    Forward,
    WideForward
}

public class FootballerAgent : MonoBehaviour
{
    // Shared lane templates avoid allocating a fresh direction array during every AI dribble scan.
    static readonly Vector2[] AIDribbleLaneOffsets =
    {
        new Vector2(1f, 0f),
        new Vector2(1f, 0.72f),
        new Vector2(1f, -0.72f),
        new Vector2(0.55f, 1f),
        new Vector2(0.55f, -1f)
    };
    public bool home;
    public int number;
    [SerializeField] string stablePlayerId;
    public string StablePlayerId => stablePlayerId;

    /// <summary>
    /// Assigns the roster identity supplied by the team catalog. The value is
    /// intentionally not generated in Awake/OnValidate because prefab clones
    /// would inherit the same serialized identifier.
    /// </summary>
    public bool SetStablePlayerId(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;
        stablePlayerId = value.Trim();
        return true;
    }
    public string displayName = "Player";
    public bool isCaptain;
    public MatchRuntime match;
    [SerializeField] float speed = 5.2f;
    Vector3 formationPosition;
    Quaternion formationRotation;
    bool formationCaptured;
    FootballerTacticalRole tacticalRole = FootballerTacticalRole.CentralMidfielder;
    public Vector3 FormationPosition => formationPosition;
    public Quaternion FormationRotation => formationRotation;
    public FootballerTacticalRole TacticalRole => tacticalRole;
    public bool IsGoalkeeper => tacticalRole == FootballerTacticalRole.Goalkeeper;
    public bool IsHoldingMidfielder => tacticalRole == FootballerTacticalRole.HoldingMidfielder;
    public bool IsAttackingMidfielder => tacticalRole == FootballerTacticalRole.AttackingMidfielder;
    public bool IsMidfielder => tacticalRole == FootballerTacticalRole.HoldingMidfielder ||
        tacticalRole == FootballerTacticalRole.CentralMidfielder ||
        tacticalRole == FootballerTacticalRole.WideMidfielder ||
        tacticalRole == FootballerTacticalRole.AttackingMidfielder;
    public bool IsForward => tacticalRole == FootballerTacticalRole.Forward ||
        tacticalRole == FootballerTacticalRole.WideForward;
    Vector3 planarMoveVelocity;
    bool hasLastDribbleContactFoot;
    bool lastDribbleContactWasLeft;
    float nextAITouchTime;
    float nextGroundReceptionTime;
    float lastGroundReceptionTime = -10f;
    float lastUserBallControlInputAt = -10f;
    float ballActionControlSuppressedUntil = -10f;
    bool userMoveInputWasActive;
    Vector3 sampledUserMoveInput;
    float moveInputResumeStartedAt = -10f;
    Vector3 lastUserDribbleInputDirection;
    bool hasLastUserDribbleInputDirection;
    float lastUserDribbleDirectionChangeAt = -10f;
    float balanceRecoveryUntil;
    float getUpUntil;
    bool recoveryAnimationPending;
    bool pendingBallContact;
    bool pendingBallWasShot;
    bool pendingBallIsHeader;
    bool pendingBallIsDribble;
    bool pendingBallIsThrowIn;
    float pendingDribbleBlend;
    bool pendingBallShouldRegisterCareerStat;
    Vector3 pendingBallImpulse;
    float pendingBallContactExpiresAt;
    bool slideTackleActive;
    Vector3 slideTackleStartPosition;
    Vector3 slideTackleDirection;
    float slideTackleStartTime;
    float slideTackleDuration;
    float slideTackleDistance;
    float slideTackleRecoveryDuration;
    float slideTackleRecoveryUntil;
    bool goalkeeperDiveActive;
    bool sentOff;
    Renderer[] cachedSendOffRenderers;
    bool[] cachedRendererEnabledStates;
    Collider[] cachedSendOffColliders;
    bool[] cachedColliderEnabledStates;
    Vector3 goalkeeperDiveStartPosition;
    Vector3 goalkeeperDiveTargetPosition;
    float goalkeeperDiveStartTime;
    float goalkeeperDiveDuration;
    FootballerAnimationDriver animationDriver;

    bool CanQueuePendingBallContact => match != null && !match.IsRestarting &&
        !match.IsKickoffPending && isActiveAndEnabled && !sentOff &&
        gameObject.activeInHierarchy && !pendingBallContact;

    public bool IsWaitingForBallContact => pendingBallContact;
    public bool IsSentOff => sentOff;
    float AttackDirection => match != null
        ? match.GetAttackDirection(home)
        : (home ? 1f : -1f);

    void CacheSendOffDefaults()
    {
        // Awake is not guaranteed to have run for inactive bench objects.
        // Capture the authored state once, before SendOff disables anything.
        if (cachedSendOffRenderers == null)
        {
            cachedSendOffRenderers = GetComponentsInChildren<Renderer>(true);
            cachedRendererEnabledStates = new bool[cachedSendOffRenderers.Length];
            for (int i = 0; i < cachedSendOffRenderers.Length; i++)
                cachedRendererEnabledStates[i] = cachedSendOffRenderers[i] != null &&
                    cachedSendOffRenderers[i].enabled;
        }
        if (cachedSendOffColliders == null)
        {
            cachedSendOffColliders = GetComponentsInChildren<Collider>(true);
            cachedColliderEnabledStates = new bool[cachedSendOffColliders.Length];
            for (int i = 0; i < cachedSendOffColliders.Length; i++)
                cachedColliderEnabledStates[i] = cachedSendOffColliders[i] != null &&
                    cachedSendOffColliders[i].enabled;
        }
    }

    public void SendOff()
    {
        if (sentOff) return;
        CacheSendOffDefaults();
        sentOff = true;

        // A dismissal can happen while an animation-driven contact is queued.
        // Release every match-owned reference before hiding this player so the
        // match cannot remain locked waiting for an event that will never arrive.
        ClearPendingBallContact();
        if (match != null)
        {
            match.CancelPendingGoalkeeperContact(this);
            match.CancelPendingSlideTackleContact(this);
            match.CancelGoalkeeperBallHold(this);
        }

        slideTackleActive = false;
        goalkeeperDiveActive = false;
        // A dismissed player must not retain stick history or momentum from
        // the manual-control session that was active at the moment of the card.
        NotifyManualControlChanged(true);
        foreach (Renderer visual in GetComponentsInChildren<Renderer>(true))
            visual.enabled = false;
        foreach (Collider hitbox in GetComponentsInChildren<Collider>(true))
            hitbox.enabled = false;
        if (animationDriver != null)
            animationDriver.SetLocomotion(0f, false);
    }

    public void PrepareForBallAction(Vector3 kickDirection)
    {
        kickDirection.y = 0f;
        if (kickDirection.sqrMagnitude > 0.001f)
            transform.rotation = Quaternion.LookRotation(kickDirection.normalized, Vector3.up);

        // Plant the player during the short kick wind-up so residual locomotion
        // cannot carry the foot away from the ball before the contact event.
        planarMoveVelocity = Vector3.zero;
    }
    void Awake()
    {
        animationDriver = GetComponent<FootballerAnimationDriver>();
        if (animationDriver == null) animationDriver = gameObject.AddComponent<FootballerAnimationDriver>();

        // AnimationEvents are dispatched on the Animator's own GameObject.
        // Ensure the relay exists there even when the Animator is nested in the rig.
        Animator playerAnimator = GetComponentInChildren<Animator>(true);
        if (playerAnimator != null &&
            playerAnimator.GetComponent<FootballerAnimationEventRelay>() == null)
            playerAnimator.gameObject.AddComponent<FootballerAnimationEventRelay>();

        CacheSendOffDefaults();
    }

    public void ResetForNewMatch()
    {
        // Initialize may run before this component's Start callback. Capture the
        // authored spawn/bench transform before ResetToFormation can use defaults.
        if (!formationCaptured)
            CaptureFormationPosition();

        sentOff = false;
        if (cachedSendOffRenderers != null && cachedRendererEnabledStates != null)
        {
            int count = Mathf.Min(cachedSendOffRenderers.Length, cachedRendererEnabledStates.Length);
            for (int i = 0; i < count; i++)
                if (cachedSendOffRenderers[i] != null)
                    cachedSendOffRenderers[i].enabled = cachedRendererEnabledStates[i];
        }
        if (cachedSendOffColliders != null && cachedColliderEnabledStates != null)
        {
            int count = Mathf.Min(cachedSendOffColliders.Length, cachedColliderEnabledStates.Length);
            for (int i = 0; i < count; i++)
                if (cachedSendOffColliders[i] != null)
                    cachedSendOffColliders[i].enabled = cachedColliderEnabledStates[i];
        }

        ClearPendingBallContact(false);
        slideTackleActive = false;
        slideTackleStartPosition = Vector3.zero;
        slideTackleDirection = Vector3.zero;
        slideTackleStartTime = 0f;
        slideTackleDuration = 0f;
        slideTackleDistance = 0f;
        slideTackleRecoveryDuration = 0f;
        slideTackleRecoveryUntil = 0f;
        balanceRecoveryUntil = 0f;
        getUpUntil = 0f;
        recoveryAnimationPending = false;
        goalkeeperDiveActive = false;
        goalkeeperDiveStartPosition = Vector3.zero;
        goalkeeperDiveTargetPosition = Vector3.zero;
        goalkeeperDiveStartTime = 0f;
        goalkeeperDiveDuration = 0f;
        nextAITouchTime = 0f;
        nextGroundReceptionTime = 0f;
        lastGroundReceptionTime = -10f;
        ballActionControlSuppressedUntil = -10f;
        hasLastDribbleContactFoot = false;
        lastDribbleContactWasLeft = false;
        NotifyManualControlChanged(true);
        if (animationDriver != null)
            animationDriver.ResetForNewMatch();
        ResetToFormation();
    }

    public void SetSubstitutionEntry(Vector3 entryPosition, Vector3 entryFacing,
        Vector3 savedFormationPosition, Quaternion savedFormationRotation)
    {
        entryPosition.y = 0.9f;
        transform.position = entryPosition;
        if (entryFacing.sqrMagnitude > 0.001f)
            transform.rotation = Quaternion.LookRotation(entryFacing.normalized, Vector3.up);
        formationPosition = savedFormationPosition;
        formationRotation = savedFormationRotation;
        formationCaptured = true;

        // A returning substitute can carry transient action/recovery state from
        // an earlier appearance. Retire those states before the player re-enters.
        ClearPendingBallContact(false);
        slideTackleActive = false;
        slideTackleStartPosition = Vector3.zero;
        slideTackleDirection = Vector3.zero;
        slideTackleStartTime = 0f;
        slideTackleDuration = 0f;
        slideTackleDistance = 0f;
        slideTackleRecoveryDuration = 0f;
        slideTackleRecoveryUntil = 0f;
        balanceRecoveryUntil = 0f;
        getUpUntil = 0f;
        recoveryAnimationPending = false;
        goalkeeperDiveActive = false;
        goalkeeperDiveStartPosition = Vector3.zero;
        goalkeeperDiveTargetPosition = Vector3.zero;
        goalkeeperDiveStartTime = 0f;
        goalkeeperDiveDuration = 0f;
        nextAITouchTime = Time.time + 0.12f;
        nextGroundReceptionTime = 0f;
        lastGroundReceptionTime = -10f;
        ballActionControlSuppressedUntil = -10f;
        hasLastDribbleContactFoot = false;
        lastDribbleContactWasLeft = false;

        // Reuse the full incoming-player reset, including planar momentum and
        // visible locomotion pose, while MatchRuntime keeps the live joystick.
        NotifyManualControlChanged(true);
    }

    public void ResetSubstitutionAnimationState()
    {
        if (animationDriver == null)
            animationDriver = GetComponent<FootballerAnimationDriver>();
        if (animationDriver != null)
            animationDriver.ResetForNewMatch();
    }

    public bool TryGetGroundReceptionMoveDirection(out Vector3 direction)
    {
        direction = Vector3.zero;
        Vector3 movement = Vector3.ProjectOnPlane(planarMoveVelocity, Vector3.up);
        // Only use meaningful current locomotion; a stationary receiver keeps
        // the incoming pass direction instead of steering the ball by facing alone.
        if (movement.sqrMagnitude < 0.75f * 0.75f)
            return false;

        direction = movement.normalized;
        return true;
    }

    public float GroundReceptionMovementSpeed =>
        Vector3.ProjectOnPlane(planarMoveVelocity, Vector3.up).magnitude;

    public Vector3 CurrentPlanarMovementVelocity =>
        Vector3.ProjectOnPlane(planarMoveVelocity, Vector3.up);

    public bool CanApplyGroundReceptionTouch()
    {
        if (Time.time < nextGroundReceptionTime) return false;
        nextGroundReceptionTime = Time.time + 0.18f;
        return true;
    }

    public void NotifyGroundReceptionTouch()
    {
        lastGroundReceptionTime = Time.time;
    }

    public void NotifyBallActionReleased()
    {
        // A released pass or shot must leave the dribble controller briefly,
        // so its previous steering blend cannot pull the ball back toward the carrier.
        ballActionControlSuppressedUntil = Time.time + 0.18f;
        userMoveInputWasActive = false;
        sampledUserMoveInput = Vector3.zero;
        hasLastUserDribbleInputDirection = false;
    }

    public void NotifyOpponentBallTouch()
    {
        // A touch by the opposing side ends this player's previous close-control
        // input session. Keep physical movement momentum intact, but prevent a
        // stale input timestamp or dribble turn from steering a later loose ball.
        lastUserBallControlInputAt = -10f;
        lastGroundReceptionTime = -10f;
        userMoveInputWasActive = false;
        moveInputResumeStartedAt = -10f;
        lastUserDribbleInputDirection = Vector3.zero;
        hasLastUserDribbleInputDirection = false;
        lastUserDribbleDirectionChangeAt = -10f;
    }

    public void NotifyManualControlChanged(bool resetMovementMomentum = false)
    {
        // Input history belongs to a specific controlled-player session. Clear
        // it on both sides of a switch so neither player reuses stale stick data.
        lastUserBallControlInputAt = -10f;
        lastGroundReceptionTime = -10f;
        userMoveInputWasActive = false;
        sampledUserMoveInput = Vector3.zero;
        moveInputResumeStartedAt = -10f;
        lastUserDribbleInputDirection = Vector3.zero;
        hasLastUserDribbleInputDirection = false;
        lastUserDribbleDirectionChangeAt = -10f;

        // The incoming player may have retained AI locomotion from before the
        // switch. Reset only that player's planar velocity when explicitly
        // requested; the outgoing player keeps its physical momentum.
        if (resetMovementMomentum)
        {
            planarMoveVelocity = Vector3.zero;
            // Clear the outgoing AI locomotion pose immediately as well, so a
            // neutral stick does not leave the incoming player visibly running
            // for an extra animation update after the handoff.
            if (animationDriver != null)
                animationDriver.SetLocomotion(0f, false);
        }
    }

    public void CaptureFormationPosition()
    {
        formationPosition = transform.position;
        formationRotation = transform.rotation;
        formationCaptured = true;
    }

    public void SetTacticalRole(FootballerTacticalRole role)
    {
        tacticalRole = role;
    }

    // Update the AI's destination without teleporting the player. Used when
    // the team reshapes after a dismissal so movement remains continuous.
    public void SetTacticalAssignment(FootballerTacticalRole role, Vector3 position)
    {
        if (float.IsNaN(position.x) || float.IsInfinity(position.x) ||
            float.IsNaN(position.y) || float.IsInfinity(position.y) ||
            float.IsNaN(position.z) || float.IsInfinity(position.z))
            return;

        position.y = 0.9f;
        tacticalRole = role;
        formationPosition = position;
        formationCaptured = true;
    }

    public void SetFormationPosition(Vector3 position, Vector3 facing)
    {
        position.y = 0.9f;
        formationPosition = position;
        if (facing.sqrMagnitude > 0.001f)
            formationRotation = Quaternion.LookRotation(facing.normalized, Vector3.up);
        formationCaptured = true;
        if (!sentOff)
        {
            transform.position = formationPosition;
            transform.rotation = formationRotation;
            planarMoveVelocity = Vector3.zero;
        }
    }

    void Start()
    {
        if (!formationCaptured)
            CaptureFormationPosition();
    }

    public void SwitchFormationEnds()
    {
        if (!formationCaptured)
            CaptureFormationPosition();

        formationPosition.x = -formationPosition.x;
        formationRotation = Quaternion.AngleAxis(180f, Vector3.up) * formationRotation;
        if (!sentOff)
        {
            transform.position = formationPosition;
            transform.rotation = formationRotation;
            planarMoveVelocity = Vector3.zero;
            slideTackleActive = false;
            goalkeeperDiveActive = false;
            NotifyManualControlChanged(true);
            if (animationDriver != null)
                animationDriver.ResetForNewMatch();
        }
    }

    public void ResetToFormation()
    {
        if (sentOff) return;
        slideTackleActive = false;
        slideTackleRecoveryUntil = 0f;
        balanceRecoveryUntil = 0f;
        getUpUntil = 0f;
        recoveryAnimationPending = false;
        goalkeeperDiveActive = false;
        nextAITouchTime = 0f;
        // A formation reset starts a fresh control phase. Clear the previous
        // dribble/input session as well as momentum so pre-restart stick history
        // cannot steer the ball or bias the first touch after kickoff.
        NotifyManualControlChanged(true);
        transform.position = formationPosition;
        transform.rotation = formationRotation;
        // A restart must retire queued kick/tackle/dive/celebration triggers;
        // stopping locomotion alone does not cancel an Animator action already queued.
        if (animationDriver != null)
            animationDriver.ResetForNewMatch();
        ClampPitch();
    }

    void Update()
    {
        if (sentOff) return;

        // A detached player can remain enabled after leaving a previous match.
        // Do not let the early return preserve old locomotion or queued actions.
        if (match == null)
        {
            ClearPendingBallContact(false);
            slideTackleActive = false;
            slideTackleRecoveryUntil = 0f;
            goalkeeperDiveActive = false;
            planarMoveVelocity = Vector3.zero;
            sampledUserMoveInput = Vector3.zero;
            TrackUserMoveInput(Vector3.zero);
            if (animationDriver != null)
                animationDriver.SetLocomotion(0f, false);
            return;
        }

        // If the ball reference temporarily disappears, retire every action
        // tied to the old ball and stop residual locomotion immediately.
        // A plain early return would leave movement/keeper/tackle state latched.
        if (match.ball == null)
        {
            ClearPendingBallContact();
            match.CancelPendingGoalkeeperContact(this);
            match.CancelPendingSlideTackleContact(this);
            slideTackleActive = false;
            slideTackleRecoveryUntil = 0f;
            goalkeeperDiveActive = false;
            planarMoveVelocity = Vector3.zero;
            sampledUserMoveInput = Vector3.zero;
            TrackUserMoveInput(Vector3.zero);
            if (animationDriver != null)
                animationDriver.SetLocomotion(0f, false);
            return;
        }

        if (match.IsMatchEnded)
        {
            planarMoveVelocity = Vector3.zero;
            if (animationDriver != null)
                animationDriver.SetLocomotion(0f, false);
            return;
        }

        // Sample the controlled player's stick every frame, before action,
        // restart, keeper, or recovery locks can return from this Update.
        // This keeps press/release edges current across every temporary lock.
        if (match.IsControlled(this))
        {
            Vector2 sampledAxis = match.ReadMoveInput();
            float sampledMagnitude = Mathf.Clamp01(sampledAxis.magnitude);
            float sampledStrength = sampledMagnitude > 0.10f
                ? Mathf.InverseLerp(0.10f, 1f, sampledMagnitude)
                : 0f;
            sampledUserMoveInput = sampledMagnitude > 0.0001f
                ? new Vector3(sampledAxis.x, 0f, sampledAxis.y) /
                    sampledMagnitude * sampledStrength
                : Vector3.zero;
            TrackUserMoveInput(sampledUserMoveInput);
        }

        if (pendingBallContact && (match.IsRestarting || match.IsKickoffPending ||
            (match.IsSetPiecePending && !pendingBallIsThrowIn)))
            ClearPendingBallContact();
        else if (pendingBallContact && Time.time >= pendingBallContactExpiresAt)
            DeliverPendingBallContact(true);

        if (match.IsSetPiecePending)
        {
            slideTackleActive = false;
            slideTackleRecoveryUntil = 0f;
            goalkeeperDiveActive = false;
            planarMoveVelocity = Vector3.zero;
            if (animationDriver != null) animationDriver.SetLocomotion(0f, false);
            return;
        }

        UpdateBalanceRecovery();
        if (slideTackleActive)
        {
            if (match.IsRestarting || match.IsKickoffPending || match.IsSetPiecePending)
            {
                slideTackleActive = false;
                slideTackleRecoveryUntil = 0f;
                planarMoveVelocity = Vector3.zero;
                if (animationDriver != null) animationDriver.SetLocomotion(0f, false);
                ClampPitch();
            }
            else
            {
                UpdateSlideTackle();
                return;
            }
        }

        if (pendingBallContact && !pendingBallIsDribble)
        {
            // Kicks and headers stay planted until their authored contact frame.
            if (animationDriver != null) animationDriver.SetLocomotion(0f, false);
            return;
        }

        if (match.IsGoalkeeperBallHeldBy(this))
        {
            planarMoveVelocity = Vector3.zero;
            if (animationDriver != null) animationDriver.SetLocomotion(0f, false);
            return;
        }

        if (goalkeeperDiveActive &&
            (match.IsRestarting || match.IsKickoffPending))
        {
            // A keeper's dive must not keep moving the player after a goal or
            // into the next kickoff setup; stop the transient root motion now.
            goalkeeperDiveActive = false;
            planarMoveVelocity = Vector3.zero;
            if (animationDriver != null) animationDriver.SetLocomotion(0f, false);
            ClampPitch();
        }

        if (goalkeeperDiveActive)
        {
            UpdateGoalkeeperDive();
            return;
        }

        if (match.IsGoalkeeperContactPending(this))
        {
            planarMoveVelocity = Vector3.zero;
            if (animationDriver != null) animationDriver.SetLocomotion(0f, false);
            return;
        }

        if (match.IsKickoffPending)
        {
            planarMoveVelocity = Vector3.zero;
            if (animationDriver != null) animationDriver.SetLocomotion(0f, false);

            // The away AI takes its own kickoff with a deliberate pass to an active teammate.
            // Every other player waits until the first pass contact is resolved.
            if (!home && match.IsKickoffPlayer(this))
                match.TryKickoffPass(this);
            return;
        }

        if (match.TryWhistleOffsideInvolvement(this))
            return;
        if (match.IsControlled(this)) { MoveUser(); return; }
        MoveAI();
    }

    public bool QueuePendingBallContact(Vector3 impulse, bool shot, bool registerCareerStat, float timeout)
    {
        if (!CanQueuePendingBallContact ||
            timeout <= 0f || impulse.sqrMagnitude < 0.0001f)
            return false;

        pendingBallImpulse = impulse;
        pendingBallWasShot = shot;
        pendingBallIsHeader = false;
        pendingBallIsDribble = false;
        pendingBallIsThrowIn = false;
        pendingDribbleBlend = 0f;
        pendingBallShouldRegisterCareerStat = registerCareerStat;
        pendingBallContactExpiresAt = Time.time + Mathf.Clamp(timeout, 0.1f, 2f);
        pendingBallContact = true;
        return true;
    }

    public bool QueuePendingThrowInContact(Vector3 impulse, float timeout)
    {
        if (!CanQueuePendingBallContact || match == null || !match.IsSetPieceTaker(this) ||
            timeout <= 0f || impulse.sqrMagnitude < 0.0001f)
            return false;

        pendingBallImpulse = impulse;
        pendingBallWasShot = false;
        pendingBallIsHeader = false;
        pendingBallIsDribble = false;
        pendingBallIsThrowIn = true;
        pendingDribbleBlend = 0f;
        pendingBallShouldRegisterCareerStat = false;
        pendingBallContactExpiresAt = Time.time + Mathf.Clamp(timeout, 0.1f, 2f);
        pendingBallContact = true;
        return true;
    }

    public bool QueuePendingHeaderContact(Vector3 impulse, float timeout)
    {
        if (!CanQueuePendingBallContact ||
            timeout <= 0f || impulse.sqrMagnitude < 0.0001f)
            return false;

        pendingBallImpulse = impulse;
        pendingBallWasShot = false;
        pendingBallIsHeader = true;
        pendingBallIsDribble = false;
        pendingBallIsThrowIn = false;
        pendingDribbleBlend = 0f;
        pendingBallShouldRegisterCareerStat = false;
        pendingBallContactExpiresAt = Time.time + Mathf.Clamp(timeout, 0.1f, 2f);
        pendingBallContact = true;
        return true;
    }

    public bool QueuePendingDribbleContact(
        Vector3 targetVelocity,
        float blend,
        bool registerCareerStat,
        float timeout)
    {
        if (!CanQueuePendingBallContact ||
            timeout <= 0f || targetVelocity.sqrMagnitude < 0.0001f)
            return false;

        pendingBallImpulse = targetVelocity;
        pendingBallWasShot = false;
        pendingBallIsHeader = false;
        pendingBallIsDribble = true;
        pendingBallIsThrowIn = false;
        pendingDribbleBlend = Mathf.Clamp01(blend);
        pendingBallShouldRegisterCareerStat = registerCareerStat;
        pendingBallContactExpiresAt = Time.time + Mathf.Clamp(timeout, 0.1f, 2f);
        pendingBallContact = true;
        return true;
    }

    // Called by FootballerAnimationEventRelay on the Animator's GameObject.
    public void ReceiveAnimationBallContact(Vector3 contactPoint, bool hasContactFoot)
    {
        if (sentOff) return;
        DeliverPendingBallContact(false, contactPoint, hasContactFoot);
    }

    public void ReceiveAnimationHeaderContact()
    {
        if (sentOff) return;
        DeliverPendingHeaderContact(false);
    }

    public void ReceiveAnimationGoalkeeperContact()
    {
        if (sentOff || match == null) return;
        match.ResolveAnimationGoalkeeperContact(this, false);
    }

    public void ReceiveAnimationDribbleContact(Vector3 contactPoint, bool hasContactFoot)
    {
        if (sentOff) return;
        DeliverPendingDribbleContact(false, contactPoint, hasContactFoot);
    }

    // Choose the nearest animated foot, but keep the previous side when
    // both feet are almost equally close to avoid frame-to-frame side flicker.
    public Vector3 SelectDribbleContactPoint(Vector3 rightFootPoint, Vector3 leftFootPoint)
    {
        if (match == null || match.ball == null)
            return rightFootPoint;

        float rightDistance = Vector3.Distance(match.ball.position, rightFootPoint);
        float leftDistance = Vector3.Distance(match.ball.position, leftFootPoint);
        const float SideSwitchHysteresis = 0.08f;
        bool nearlyEqual = Mathf.Abs(leftDistance - rightDistance) <= SideSwitchHysteresis;

        if (nearlyEqual && hasLastDribbleContactFoot)
            return lastDribbleContactWasLeft ? leftFootPoint : rightFootPoint;

        lastDribbleContactWasLeft = leftDistance < rightDistance;
        hasLastDribbleContactFoot = true;
        return lastDribbleContactWasLeft ? leftFootPoint : rightFootPoint;
    }

    public void ReceiveAnimationThrowInContact()
    {
        if (sentOff) return;
        DeliverPendingThrowInContact(false);
    }

    void DeliverPendingBallContact(bool timeoutFallback)
    {
        if (!pendingBallContact) return;
        if (pendingBallIsThrowIn)
        {
            DeliverPendingThrowInContact(timeoutFallback);
            return;
        }
        if (pendingBallIsHeader)
        {
            DeliverPendingHeaderContact(timeoutFallback);
            return;
        }
        if (pendingBallIsDribble)
        {
            DeliverPendingDribbleContact(timeoutFallback);
            return;
        }

        FootballerAnimationEventRelay relay = GetComponentInChildren<FootballerAnimationEventRelay>(true);
        Vector3 contactPoint = relay != null ? relay.ContactPoint : transform.position;
        bool hasContactFoot = relay != null && relay.HasContactFoot;
        DeliverPendingBallContact(timeoutFallback, contactPoint, hasContactFoot);
    }

    void DeliverPendingThrowInContact(bool timeoutFallback)
    {
        if (!pendingBallContact || !pendingBallIsThrowIn)
            return;

        if (match == null || match.IsRestarting || match.IsKickoffPending ||
            !match.IsSetPieceTaker(this) ||
            (!timeoutFallback && Time.time >= pendingBallContactExpiresAt))
        {
            ClearPendingBallContact();
            return;
        }

        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Throw-in AnimationEvent did not arrive in time for player " +
                number + "; the queued throw was released by its safety timeout.", this);

        Vector3 impulse = pendingBallImpulse;
        match.ResolveAnimationThrowInContact(this, impulse, timeoutFallback);
        ClearPendingBallContact(false);
    }

    void DeliverPendingHeaderContact(bool timeoutFallback)
    {
        if (!pendingBallContact || !pendingBallIsHeader) return;

        if (match == null || match.IsRestarting || match.IsKickoffPending || match.IsSetPiecePending ||
            (!timeoutFallback && Time.time >= pendingBallContactExpiresAt))
        {
            ClearPendingBallContact();
            return;
        }

        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Header contact AnimationEvent did not arrive in time for player " +
                number + "; the queued header was released by its safety timeout.", this);

        Vector3 impulse = pendingBallImpulse;
        match.ResolveAnimationHeaderContact(this, impulse, timeoutFallback);
        ClearPendingBallContact(false);
    }

    void DeliverPendingDribbleContact(bool timeoutFallback, Vector3 contactPoint = default, bool hasContactFoot = false)
    {
        if (!pendingBallContact || !pendingBallIsDribble) return;

        if (match == null || match.IsRestarting || match.IsKickoffPending || match.IsSetPiecePending ||
            (!timeoutFallback && Time.time >= pendingBallContactExpiresAt))
        {
            ClearPendingBallContact();
            return;
        }

        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Dribble contact AnimationEvent did not arrive in time for player " +
                number + "; the queued touch was released by its safety timeout.", this);

        Vector3 targetVelocity = pendingBallImpulse;
        float blend = pendingDribbleBlend;
        bool registerCareerStat = pendingBallShouldRegisterCareerStat;
        match.ResolveAnimationDribbleContact(
            this, targetVelocity, blend, registerCareerStat, timeoutFallback, contactPoint, hasContactFoot);
        ClearPendingBallContact(false);
    }

    void DeliverPendingBallContact(bool timeoutFallback, Vector3 contactPoint, bool hasContactFoot)
    {
        if (!pendingBallContact || pendingBallIsHeader || pendingBallIsDribble ||
            pendingBallIsThrowIn) return;

        if (match == null || match.IsRestarting || match.IsKickoffPending || match.IsSetPiecePending ||
            (!timeoutFallback && Time.time >= pendingBallContactExpiresAt))
        {
            ClearPendingBallContact();
            return;
        }

        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Animation contact event did not arrive in time for player " +
                number + "; the queued ball action was released by its safety timeout.", this);

        Vector3 impulse = pendingBallImpulse;
        bool wasShot = pendingBallWasShot;
        bool registerCareerStat = pendingBallShouldRegisterCareerStat;
        match.ResolveAnimationBallContact(
            this, contactPoint, hasContactFoot, impulse, wasShot, registerCareerStat, timeoutFallback);
        ClearPendingBallContact(false);
    }

    public void CancelPendingBallContactFromMatch()
    {
        ClearPendingBallContact(false);
    }

    void ClearPendingBallContact(bool notifyMatch = true)
    {
        bool hadPendingContact = pendingBallContact;
        pendingBallContact = false;
        pendingBallWasShot = false;
        pendingBallIsHeader = false;
        pendingBallIsDribble = false;
        pendingBallIsThrowIn = false;
        pendingDribbleBlend = 0f;
        pendingBallShouldRegisterCareerStat = false;
        pendingBallImpulse = Vector3.zero;
        pendingBallContactExpiresAt = 0f;

        if (notifyMatch && hadPendingContact && match != null)
            match.CancelPendingBallContact(this);
    }

    void OnCollisionEnter(Collision collision)
    {
        if (match == null || match.ball == null || match.IsRestarting ||
            match.IsKickoffPending || match.IsSetPiecePending)
            return;
        if (collision.rigidbody == match.ball)
        {
            // A genuine low, incoming ball contact may be cushioned once;
            // otherwise preserve the ordinary deflection/touch bookkeeping.
            if (!match.TryCushionGroundReception(this))
                match.RecordBallTouch(this, false);
        }
    }

    void OnDisable()
    {
        // Retire every match-owned asynchronous contact before this agent leaves
        // the active hierarchy; do not wait for MatchRuntime's next Update tick.
        ClearPendingBallContact();
        if (match != null)
        {
            match.CancelPendingGoalkeeperContact(this);
            match.CancelPendingSlideTackleContact(this);
            // A keeper may be holding the ball with its Rigidbody made
            // kinematic. Restore normal ball physics before this agent exits.
            match.CancelGoalkeeperBallHold(this);
        }
        // A player leaving the active hierarchy must not keep physical or
        // animation state that can resume when the object is enabled again.
        slideTackleActive = false;
        slideTackleStartPosition = Vector3.zero;
        slideTackleDirection = Vector3.zero;
        slideTackleStartTime = 0f;
        slideTackleDuration = 0f;
        slideTackleDistance = 0f;
        slideTackleRecoveryDuration = 0f;
        slideTackleRecoveryUntil = 0f;
        balanceRecoveryUntil = 0f;
        getUpUntil = 0f;
        recoveryAnimationPending = false;
        goalkeeperDiveActive = false;
        goalkeeperDiveStartPosition = Vector3.zero;
        goalkeeperDiveTargetPosition = Vector3.zero;
        goalkeeperDiveStartTime = 0f;
        goalkeeperDiveDuration = 0f;
        nextAITouchTime = 0f;
        nextGroundReceptionTime = 0f;
        lastGroundReceptionTime = -10f;
        ballActionControlSuppressedUntil = -10f;
        hasLastDribbleContactFoot = false;
        lastDribbleContactWasLeft = false;
        NotifyManualControlChanged(true);
        if (animationDriver != null)
            animationDriver.ResetForNewMatch();
    }

    public void ReceiveAnimationTackleContact(Vector3 contactPoint, bool hasContactFoot)
    {
        if (sentOff || match == null) return;
        match.ResolveSlideTackleContact(this, contactPoint, hasContactFoot);
    }

    void UpdateBalanceRecovery()
    {
        if (!recoveryAnimationPending || Time.time < balanceRecoveryUntil) return;
        recoveryAnimationPending = false;

        if (animationDriver != null && animationDriver.TryPlayAction("GetUp"))
            getUpUntil = Time.time + 0.90f;
        else
            getUpUntil = Time.time;
    }

    bool IsBalanceRecovering()
    {
        return Time.time < balanceRecoveryUntil ||
            Time.time < getUpUntil ||
            Time.time < slideTackleRecoveryUntil;
    }

    // MatchRuntime uses this to avoid charging sprint stamina while the
    // controlled player is locked in a knockdown/get-up/slide recovery state.
    public bool IsRecoveringBalance => IsBalanceRecovering();

    void ApplyRecoveryMovementLock()
    {
        planarMoveVelocity = Vector3.MoveTowards(planarMoveVelocity, Vector3.zero,
            18f * Time.deltaTime);
        if (animationDriver != null) animationDriver.SetLocomotion(0f, false);
        ClampPitch();
    }
    void MoveUser()
    {
        if (IsBalanceRecovering())
        {
            ApplyRecoveryMovementLock();
            return;
        }
        // Use the exact input snapshot already sampled at the start of this
        // frame; movement and close-ball control must never read different
        // joystick states during the same player update.
        Vector3 move = sampledUserMoveInput;
        float movementScale = match.IsShieldHeld ? 0.68f : (match.IsSprintHeld ? 1.45f : 1f);
        Vector3 desiredVelocity = move * speed * movementScale;
        float turnBrake = 1f;
        if (planarMoveVelocity.sqrMagnitude > 0.04f && desiredVelocity.sqrMagnitude > 0.04f)
        {
            float turnDot = Vector3.Dot(planarMoveVelocity.normalized, desiredVelocity.normalized);
            // Brake before a sharp reversal so the player plants and turns instead
            // of instantly sliding sideways at full speed. Immediately after an
            // opponent touch, slightly raise only the minimum braking response:
            // this helps the carrier shed stale opposite momentum sooner without
            // snapping the body direction or changing normal-turn acceleration.
            float recoveryTurnBlend = match.GetRecentOpponentTouchBlend(this);
            float minimumTurnBrake = Mathf.Lerp(0.48f, 0.58f, recoveryTurnBlend);
            turnBrake = Mathf.Lerp(minimumTurnBrake, 1f,
                Mathf.InverseLerp(-0.65f, 0.75f, turnDot));
        }
        bool hasMoveInput = move.sqrMagnitude >= 0.0025f;
        // Releasing the stick should plant the player promptly. Use a firmer,
        // dedicated braking rate only for neutral input; directional acceleration
        // and the existing sharp-turn response remain unchanged.
        float acceleration = !hasMoveInput ? 27f :
            desiredVelocity.sqrMagnitude > planarMoveVelocity.sqrMagnitude
                ? 15.5f * turnBrake : 21f;
        planarMoveVelocity = Vector3.MoveTowards(planarMoveVelocity, desiredVelocity,
            acceleration * Time.deltaTime);
        if (!hasMoveInput && planarMoveVelocity.sqrMagnitude < 0.0064f)
            planarMoveVelocity = Vector3.zero;

        transform.position += planarMoveVelocity * Time.deltaTime;
        if (planarMoveVelocity.sqrMagnitude > 0.04f) Face(planarMoveVelocity);

        if (animationDriver != null)
            animationDriver.SetLocomotion(planarMoveVelocity.magnitude / 7.54f,
                hasMoveInput && match.IsSprintHeld &&
                planarMoveVelocity.magnitude > speed * 0.8f);
        ClampPitch();
        UpdateUserBallControl(move);
    }
    void TrackUserMoveInput(Vector3 move)
    {
        bool hasMoveInput = move.sqrMagnitude >= 0.0025f;
        if (hasMoveInput && !userMoveInputWasActive)
            moveInputResumeStartedAt = Time.time;
        userMoveInputWasActive = hasMoveInput;

        // A neutral stick ends the previous dribble-turn session even when
        // movement is locked and MoveUser cannot run its normal cleanup.
        if (!hasMoveInput)
        {
            lastUserDribbleInputDirection = Vector3.zero;
            hasLastUserDribbleInputDirection = false;
            lastUserDribbleDirectionChangeAt = -10f;
        }
    }

    void UpdateUserBallControl(Vector3 move)
    {
        // Input edges are sampled centrally in Update before temporary
        // movement/action locks, so ball control only consumes the current state.
        bool hasMoveInput = move.sqrMagnitude >= 0.0025f;
        if (match == null || match.ball == null || pendingBallContact) return;
        if (Time.time < ballActionControlSuppressedUntil) return;
        // Shielding takes priority only when a live opponent is actually
        // close enough to engage; otherwise preserve ordinary close control.
        if (match.IsShieldHeld && ApplyBallShield()) return;

        Rigidbody ballBody = match.ball;
        Vector3 ballPosition = ballBody.position;
        if (ballPosition.y > 1.15f) return;
        float moveResumeProgress = Mathf.Clamp01(
            (Time.time - moveInputResumeStartedAt) / 0.24f);
        float moveResumeBlend = hasMoveInput
            ? 1f - Mathf.SmoothStep(0f, 1f, moveResumeProgress)
            : 0f;
        float receptionCarryProgress = Mathf.Clamp01(
            (Time.time - lastGroundReceptionTime) / 0.32f);
        float receptionCarryBlend = 1f -
            Mathf.SmoothStep(0f, 1f, receptionCarryProgress);

        Vector3 currentVelocity = ballBody.velocity;
        Vector3 horizontalVelocity = new Vector3(currentVelocity.x, 0f, currentVelocity.z);
        // Calculate the short opponent-touch recovery before steering is blended,
        // so every use below shares the same bounded recovery value.
        float recentOpponentTouchBlend = hasMoveInput
            ? match.GetRecentOpponentTouchBlend(this)
            : 0f;
        // Reception carry and opponent-touch recovery describe different
        // ball-control handoffs. If a fresh reception is active, let its
        // dedicated blend own the first touch instead of stacking both assists.
        float looseBallRecoveryBlend = recentOpponentTouchBlend *
            (1f - receptionCarryBlend) *
            (1f - Mathf.InverseLerp(3.2f, 5.0f, horizontalVelocity.magnitude));

        Vector3 playerToBall = ballPosition - transform.position;
        playerToBall.y = 0f;

        // During a turn, keep the touch lane aligned with the player's real
        // momentum until the body has redirected. Blend toward stick input as
        // movement catches up, rather than sending the ball instantly sideways.
        float dribbleTurnBlend = 0f;
        float rapidTurnBlend = 0f;
        Vector3 direction;
        if (hasMoveInput)
        {
            Vector3 inputDirection = move.normalized;
            // Track distinct stick-direction changes. If the player reverses
            // again shortly after the previous turn, briefly tighten the carry
            // lane so the ball does not keep following the abandoned arc.
            if (hasLastUserDribbleInputDirection &&
                Vector3.Dot(lastUserDribbleInputDirection, inputDirection) < 0.72f)
                lastUserDribbleDirectionChangeAt = Time.time;
            lastUserDribbleInputDirection = inputDirection;
            hasLastUserDribbleInputDirection = true;
            rapidTurnBlend = 1f - Mathf.Clamp01(
                (Time.time - lastUserDribbleDirectionChangeAt) / 0.42f);
            Vector3 movementDirection = planarMoveVelocity.sqrMagnitude > 0.1225f
                ? planarMoveVelocity.normalized
                : inputDirection;
            float movementAlignment = Vector3.Dot(movementDirection, inputDirection);
            dribbleTurnBlend = Mathf.InverseLerp(0.15f, 0.85f, 1f - movementAlignment);
            float alignmentInfluence = Mathf.InverseLerp(-0.35f, 0.85f, movementAlignment);
            // Even on a sharp reversal, let the ball begin responding to the
            // new stick direction before the player's full body momentum turns.
            // The small floor avoids a delayed, wide dribble arc without snapping.
            float inputInfluence = Mathf.Lerp(0.18f, 1.0f, alignmentInfluence);
            // Immediately after reception, let a new stick direction shape
            // the first touch a little earlier, while retaining body momentum.
            inputInfluence = Mathf.Min(0.96f,
                inputInfluence + receptionCarryBlend * dribbleTurnBlend * 0.18f);
            // After a light defensive poke, hand steering back to the new
            // dribble direction a little earlier once the player regains reach.
            // Keep this blend tied to an actual turn and the short recovery
            // window so straight carries and fast loose balls remain untouched.
            inputInfluence = Mathf.Min(0.98f,
                inputInfluence + looseBallRecoveryBlend * dribbleTurnBlend * 0.10f);
            // After a quick stick-direction change, let the next controlled
            // touch follow the requested lane a fraction earlier. Fade the
            // assist for fast-moving balls and keep it too small to snap direction.
            float rapidTurnSteeringRecovery = rapidTurnBlend * dribbleTurnBlend *
                (1f - Mathf.InverseLerp(3.6f, 4.6f, horizontalVelocity.magnitude));
            inputInfluence = Mathf.Min(0.99f,
                inputInfluence + rapidTurnSteeringRecovery * 0.035f);
            direction = Vector3.Slerp(movementDirection, inputDirection, inputInfluence);
        }
        else
        {
            // With no stick input, use the player's facing as a narrow settling
            // reference so a nearby controlled ball can lose residual roll.
            direction = transform.forward;
        }
        direction.y = 0f;
        if (direction.sqrMagnitude < 0.001f)
            return;
        direction.Normalize();

        // Close control is a deliberate touch, not a magnetic force field:
        // the short recovery window only adds a few centimetres to the moving
        // touch range and still requires the ball to remain in front of the player.
        float controlRange = hasMoveInput
            ? Mathf.Lerp(1.25f, 1.42f, looseBallRecoveryBlend)
            : 0.92f;
        if (playerToBall.sqrMagnitude > controlRange * controlRange) return;
        float forwardBallDistance = Vector3.Dot(playerToBall, direction);
        float lateralLimit = hasMoveInput
            ? 0.95f + receptionCarryBlend * dribbleTurnBlend * 0.08f
                + looseBallRecoveryBlend * 0.08f
            : 0.70f;
        float lateralBallOffset = Vector3.Dot(
            playerToBall, Vector3.Cross(Vector3.up, direction));
        if (forwardBallDistance < -0.10f ||
            Mathf.Abs(lateralBallOffset) > lateralLimit)
            return;

        // A controlled touch requires recent deliberate movement input.
        // Keep a short release window for natural settling, but do not let an
        // idle player continuously steer a loose ball that merely rolls nearby.
        if (hasMoveInput)
            lastUserBallControlInputAt = Time.time;
        else if (Time.time - lastUserBallControlInputAt > 0.22f)
            return;

        // As the ball drifts toward either side of the moving control lane,
        // blend in a small recovery factor before it reaches the lane boundary.
        float lateralLaneRecovery = hasMoveInput
            ? Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.35f, lateralLimit, Mathf.Abs(lateralBallOffset)))
            : 0f;

        // Apply pressure-aware close control only when an active opponent is
        // genuinely near the ball carrier. This is a soft response, not a
        // defender magnet or an automatic shield action.
        Transform[] nearbyOpponents = home ? match.away : match.home;
        float nearestOpponentDistance = float.MaxValue;
        float nearestSideOpponentDistance = float.MaxValue;
        float nearestSideOpponentSign = 0f;
        Vector3 touchSideAxis = Vector3.Cross(Vector3.up, direction);
        if (nearbyOpponents != null && hasMoveInput)
        {
            foreach (Transform opponent in nearbyOpponents)
            {
                // Only a live, enabled player from the opposing side can apply
                // close-control pressure; stale roster entries must not steer
                // the user's ball touch or create phantom side pressure.
                if (!IsActiveOpponent(opponent)) continue;
                Vector3 opponentOffset = opponent.position - ballPosition;
                opponentOffset.y = 0f;
                nearestOpponentDistance = Mathf.Min(
                    nearestOpponentDistance, opponentOffset.magnitude);

                // Side pressure is considered only when the defender is near
                // the carrier's lateral lane, not when closing from far ahead
                // or trailing well behind.
                float alongTouchLane = Vector3.Dot(opponentOffset, direction);
                float acrossTouchLane = Vector3.Dot(opponentOffset, touchSideAxis);
                float sideDistance = Mathf.Abs(acrossTouchLane);
                if (Mathf.Abs(alongTouchLane) <= 1.8f &&
                    sideDistance < nearestSideOpponentDistance &&
                    opponentOffset.sqrMagnitude <= 3.2f * 3.2f)
                {
                    nearestSideOpponentDistance = sideDistance;
                    nearestSideOpponentSign = Mathf.Sign(acrossTouchLane);
                }
            }
        }
        float closePressureBlend = hasMoveInput
            ? 1f - Mathf.InverseLerp(1.35f, 3.8f, nearestOpponentDistance)
            : 0f;
        float sidePressureBlend = hasMoveInput && nearestSideOpponentSign != 0f
            ? 1f - Mathf.InverseLerp(0.85f, 2.35f, nearestSideOpponentDistance)
            : 0f;

        float velocityAlignment = horizontalVelocity.sqrMagnitude > 0.04f
            ? Vector3.Dot(horizontalVelocity.normalized, direction)
            : 1f;
        // When another direction change follows quickly, keep the next touch
        // a little closer to the new lane. Fade the extra containment for fast
        // balls so a pass or clearance is not mistaken for a dribble touch.
        float rapidTurnRecoveryBlend = rapidTurnBlend * dribbleTurnBlend *
            (1f - Mathf.InverseLerp(4.2f, 5.0f, horizontalVelocity.magnitude));
        // If the receiver immediately reverses the stick after a ground pass,
        // reduce the old pass momentum carried into the first dribble touch.
        // Keep most of it for aligned touches; only sharp reversals use the
        // lower retention, so the ball does not continue toward the passer.
        float receptionTurnBlend = hasMoveInput
            ? Mathf.Clamp01((0.65f - velocityAlignment) / 1.0f)
            : 0f;
        // Do not brake a fast-moving pass or clearance just because it passes
        // close to the controlled player.
        if (!hasMoveInput && horizontalVelocity.sqrMagnitude > 5.5f * 5.5f)
            return;
        Vector3 targetVelocity;
        float runBlend = 0f;
        float sprintBlend = 0f;
        float receptionRunHandoffBlend = 0f;
        float slowReceptionAccelerationBlend = 0f;
        float normalRunTurnBlend = 0f;
        float turnExitCarryBlend = 0f;
        float gentleRunSteerBlend = 0f;
        float slowdownControlBlend = 0f;
        float slowdownMomentumHandoffBlend = 0f;
        float turnPaceRecoveryContribution = 0f;
        float runToDribbleTurnBlend = 0f;
        float sprintToCloseControlBlend = 0f;
        float sprintExitRecoveryBlend = 0f;
        float resumeContainment = 0f;
        float shortDribbleToRunBlend = 0f;
        float sprintTurnContainment = 0f;
        float turnExitSprintContainment = 0f;
        runBlend = 0f;
        sprintBlend = 0f;
        receptionRunHandoffBlend = 0f;
        slowReceptionAccelerationBlend = 0f;
        normalRunTurnBlend = 0f;
        turnExitCarryBlend = 0f;
        gentleRunSteerBlend = 0f;
        slowdownControlBlend = 0f;
        slowdownMomentumHandoffBlend = 0f;
        turnPaceRecoveryContribution = 0f;
        runToDribbleTurnBlend = 0f;
        sprintToCloseControlBlend = 0f;
        sprintExitRecoveryBlend = 0f;
        resumeContainment = 0f;
        shortDribbleToRunBlend = 0f;
        sprintTurnContainment = 0f;
        turnExitSprintContainment = 0f;

        if (hasMoveInput)
        {
            // Use the current input direction rather than carrying the player's
            // previous sprint velocity into the ball after a sharp turn.
            float maxBallSpeed = match.IsSprintHeld ? 5.0f : 3.9f;
            float runSpeed = Mathf.Min(planarMoveVelocity.magnitude, maxBallSpeed);
            runBlend = Mathf.Clamp01(runSpeed / Mathf.Max(maxBallSpeed, 0.1f));
            // Smooth the handoff from a controlled ground reception into a
            // normal run when the receiver is already moving with the pass.
            // Opposing-direction first touches retain their stronger correction.
            float receptionRunHandoffPace = Mathf.InverseLerp(0.6f, 2.4f, runSpeed);
            receptionRunHandoffBlend = receptionCarryBlend *
                (1f - receptionTurnBlend) *
                Mathf.SmoothStep(0f, 1f, receptionRunHandoffPace) *
                (1f - Mathf.InverseLerp(4.2f, 5.0f, horizontalVelocity.magnitude));
            // After a slow ground reception, the first accelerating steps can
            // move the player ahead of the ball. Restore a little lead and response
            // only while the reception window is active and the ball remains slow.
            float slowReceptionAccelerationPace = Mathf.InverseLerp(0.35f, 1.8f, runSpeed);
            slowReceptionAccelerationBlend = receptionCarryBlend *
                (1f - receptionTurnBlend) *
                Mathf.SmoothStep(0f, 1f, slowReceptionAccelerationPace) *
                (1f - Mathf.InverseLerp(1.4f, 3.0f, horizontalVelocity.magnitude));

            // Blend the sprint lead from actual player speed, not the sprint
            // button alone. This avoids a sudden forward target jump when sprint
            // is pressed before the player's acceleration has caught up.
            float sprintTopSpeed = Mathf.Max(speed * 1.45f, speed + 0.1f);
            sprintBlend = Mathf.InverseLerp(speed, sprintTopSpeed, planarMoveVelocity.magnitude);
            // During a sharp change of direction at normal running pace,
            // tighten the next touch briefly without stacking with sprint turns.
            normalRunTurnBlend = runBlend *
                Mathf.SmoothStep(0f, 1f, Mathf.Clamp01(dribbleTurnBlend)) *
                (1f - sprintBlend);
            // As the player exits a turn and the ball's roll realigns with
            // the new straight run, briefly restore a little forward lead.
            // Fade this handoff outside normal running and while the turn
            // itself is still sharp, so it cannot stack with turn containment.
            float turnExitAlignment = Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.35f, 0.85f, velocityAlignment));
            float turnExitSharpnessFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.Clamp01(dribbleTurnBlend * 1.5f));
            float turnExitSpeedFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(4.2f, 5.0f, horizontalVelocity.magnitude));
            turnExitCarryBlend = rapidTurnBlend * runBlend * (1f - sprintBlend) *
                turnExitAlignment * turnExitSharpnessFade * turnExitSpeedFade;
            // Gentle steering changes during a normal run need a small,
            // progressive lead adjustment before a full turn is registered.
            // Keep this separate from sharp-turn containment and fade it for sprint.
            float gentleRunSteerProgress = Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.10f, 0.55f, dribbleTurnBlend));
            float gentleRunSteerFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.65f, 1f, dribbleTurnBlend));
            gentleRunSteerBlend = runBlend * (1f - sprintBlend) *
                gentleRunSteerProgress * gentleRunSteerFade *
                (1f - Mathf.InverseLerp(4.2f, 5.0f, horizontalVelocity.magnitude));

            float runningLead = Mathf.Lerp(0.64f, 0.76f, sprintBlend);

            // Walking and slow jogging use a shorter touch distance so the
            // ball remains within a natural step instead of rolling away.
            // The close-control lead grows smoothly with actual movement speed.
            float lowPaceBlend = Mathf.InverseLerp(0.55f, 2.2f, runSpeed);
            float lowPaceLead = Mathf.Lerp(0.28f, 0.40f, lowPaceBlend);
            float desiredLead = Mathf.Lerp(lowPaceLead, runningLead, runBlend);

            // When the ball is already rolling forward with the player, shorten
            // the next target step slightly. This prevents consecutive carry
            // corrections from repeatedly pushing an already-paced ball too far
            // ahead; backward or sideways ball motion does not reduce the lead.
            float ballForwardSpeed = Mathf.Max(0f, Vector3.Dot(horizontalVelocity, direction));
            // If the ball falls noticeably behind the normal running touch point,
            // add a tiny recovery bias for a straight, non-sprint stride only.
            // The blend fades for turns and fast balls to avoid sticky close control.
            float straightRunLeadDeficit = Mathf.InverseLerp(
                0.10f, 0.38f, desiredLead - forwardBallDistance);
            float straightRunLeadRecoveryBlend = runBlend * (1f - sprintBlend) *
                (1f - dribbleTurnBlend) * straightRunLeadDeficit *
                (1f - Mathf.InverseLerp(3.8f, 4.8f, horizontalVelocity.magnitude));
            float momentumLeadReduction = Mathf.Clamp(ballForwardSpeed * 0.025f, 0f, 0.12f);
            // When the player eases from sprint to a walk, the ball can retain
            // more forward speed than the new stride can comfortably contain.
            // Detect only that forward-speed gap, then shorten the next touch
            // lead and increase control response by a small bounded amount.
            float forwardSpeedExcess = Mathf.Max(0f, ballForwardSpeed - runSpeed);
            slowdownControlBlend = Mathf.InverseLerp(0.35f, 2.0f, forwardSpeedExcess);
            // As the carrier settles from a run into a walk, bring the next
            // touch point slightly closer only when the ball still rolls ahead.
            // This reduces separation without forcing an abrupt stop or affecting turns.
            float walkSettlePaceBlend = Mathf.InverseLerp(0.65f, 1.35f, runSpeed);
            float walkSettleContainment = slowdownControlBlend *
                (1f - Mathf.SmoothStep(0f, 1f, walkSettlePaceBlend)) *
                (1f - dribbleTurnBlend) *
                (1f - Mathf.InverseLerp(3.2f, 4.4f, ballForwardSpeed));
            // During a straight sprint, shorten the lead slightly when the
            // ball is already rolling quickly ahead of the carrier. Fade this
            // containment for sharp turns and genuinely fast free balls.
            float sprintForwardContainment = sprintBlend *
                Mathf.InverseLerp(2.5f, 4.4f, ballForwardSpeed) *
                (1f - dribbleTurnBlend) *
                (1f - Mathf.InverseLerp(4.6f, 5.0f, horizontalVelocity.magnitude));
            // During a straight, gentle deceleration, retain a trace of the
            // ball's existing roll so the touch does not feel abruptly stopped.
            // Turning and faster balls fade this handoff out automatically.
            slowdownMomentumHandoffBlend = slowdownControlBlend *
                (1f - dribbleTurnBlend) *
                (1f - Mathf.InverseLerp(3.0f, 4.6f, horizontalVelocity.magnitude));
            // Once the player rebuilds pace after a turn-induced slowdown,
            // restore the normal forward carry gradually instead of keeping
            // the ball trapped in the shortened recovery stride.
            float turnPaceRecoveryProgress = Mathf.InverseLerp(
                0.8f, 2.4f, runSpeed);
            float turnPaceRecoveryBlend = turnExitCarryBlend *
                (1f - slowdownControlBlend) *
                Mathf.SmoothStep(0f, 1f, turnPaceRecoveryProgress);
            // Pace recovery is nested inside the broader turn-exit handoff.
            // Reduce its separate contribution as that parent blend rises,
            // preventing the same exit phase from being counted twice.
            turnPaceRecoveryContribution = turnPaceRecoveryBlend *
                (1f - turnExitCarryBlend * 0.5f);
            // As the player accelerates again while residual ball momentum is
            // still ahead, gently restore the normal corrective touch response.
            // Keep this separate from turn recovery and fade it for turns/sprint.
            float slowdownResumeCarryBlend = slowdownControlBlend *
                Mathf.InverseLerp(0.75f, 2.35f, runSpeed) *
                (1f - sprintBlend) *
                (1f - dribbleTurnBlend) *
                Mathf.InverseLerp(0.55f, 0.9f, velocityAlignment);
            // When pace drops while the stick turns, contain the old forward
            // roll for a short interval. Favor a fresh direction change, but
            // fade the assist for fast balls that should remain free. 
            runToDribbleTurnBlend = slowdownControlBlend * dribbleTurnBlend *
                Mathf.Lerp(0.35f, 1f, rapidTurnBlend) *
                (1f - Mathf.InverseLerp(4.2f, 5.0f, horizontalVelocity.magnitude));
            // When the player drops out of sprint pace, briefly tighten the
            // next touch if the ball still carries forward sprint momentum.
            // Fade this out for very fast balls so the close-control assist
            // cannot brake a pass or clearance that should remain free.
            sprintToCloseControlBlend = sprintBlend * slowdownControlBlend *
                (1f - Mathf.InverseLerp(4.6f, 5.0f, ballForwardSpeed));
            // After sprint pace has fallen back to a normal run, briefly retain
            // a small close-control bias if the ball still carries excess speed.
            // This is separate from active-sprint containment and fades for turns
            // and genuinely fast balls.
            sprintExitRecoveryBlend = (1f - sprintBlend) * slowdownControlBlend *
                Mathf.InverseLerp(2.0f, 3.2f, runSpeed) *
                (1f - dribbleTurnBlend) *
                (1f - Mathf.InverseLerp(4.2f, 5.0f, horizontalVelocity.magnitude));
            float resumeBallSpeedExcess = Mathf.Max(0f, ballForwardSpeed - runSpeed);
            resumeContainment = moveResumeBlend *
                Mathf.InverseLerp(0.25f, 1.5f, resumeBallSpeedExcess);
            desiredLead = Mathf.Max(0.22f,
                desiredLead - momentumLeadReduction
                - gentleRunSteerBlend * 0.018f
                - slowdownControlBlend * 0.10f
                - walkSettleContainment * 0.045f
                - sprintForwardContainment * 0.045f
                - sprintToCloseControlBlend * 0.07f
                - sprintExitRecoveryBlend * 0.022f
                - resumeContainment * 0.08f
                - runToDribbleTurnBlend * 0.04f);

            // As a compact dribble grows into a normal run, let the next
            // touch point move forward gradually with the player's real pace.
            // Exclude full sprint so this handoff does not stack with sprint lead.
            float shortDribbleToRunPace = Mathf.InverseLerp(1.0f, 3.0f, runSpeed);
            shortDribbleToRunBlend =
                Mathf.SmoothStep(0f, 1f, shortDribbleToRunPace) * (1f - sprintBlend);
            desiredLead = Mathf.Min(0.78f,
                desiredLead + shortDribbleToRunBlend * 0.04f
                + turnExitCarryBlend * 0.04f
                + turnPaceRecoveryContribution * 0.025f
                + slowReceptionAccelerationBlend * 0.025f);

            // During the walk-to-run handoff, contain a small part of the
            // growing forward lead so the ball does not jump ahead of the
            // carrier. Fade this out at full running pace, sprint, or fast balls.
            float walkToRunLeadContainment =
                Mathf.InverseLerp(0.9f, 1.8f, runSpeed) *
                (1f - Mathf.InverseLerp(2.8f, 3.8f, runSpeed)) *
                (1f - sprintBlend) *
                (1f - Mathf.InverseLerp(3.2f, 4.4f, horizontalVelocity.magnitude));
            desiredLead = Mathf.Max(0.22f,
                desiredLead - walkToRunLeadContainment * 0.025f);

            // At sprint pace, a sharp turn can otherwise leave the ball
            // outside the next stride while the player's momentum redirects.
            // Bring the touch point a little closer only when sprint and turn
            // overlap; normal running and straight sprinting keep their lead.
            sprintTurnContainment = sprintBlend * dribbleTurnBlend;
            // If sprint begins just as a sharp turn is ending, briefly keep
            // the touch target compact while the ball finishes aligning.
            // This handoff fades as the recent-turn window expires or alignment recovers.
            turnExitSprintContainment = rapidTurnBlend * sprintBlend *
                (1f - dribbleTurnBlend) *
                (1f - Mathf.InverseLerp(0.35f, 0.80f, velocityAlignment));
            desiredLead = Mathf.Max(0.22f,
                desiredLead - dribbleTurnBlend * 0.05f
                - sprintTurnContainment * 0.07f
                - turnExitSprintContainment * 0.025f
                - normalRunTurnBlend * 0.047f
                - rapidTurnBlend * dribbleTurnBlend * 0.085f
                - rapidTurnRecoveryBlend * 0.025f
                - runToDribbleTurnBlend * 0.025f
                - closePressureBlend * 0.08f
                - looseBallRecoveryBlend * 0.04f
                - looseBallRecoveryBlend * dribbleTurnBlend * 0.03f);
            // During a gradual pace change, keep the next touch lane very
            // slightly aligned with the ball's existing travel direction.
            // The blend is tiny and requires forward, already-aligned motion;
            // sharp turns and low-speed stationary control keep the input lane.
            Vector3 currentBallDirection = horizontalVelocity.sqrMagnitude > 0.25f
                ? horizontalVelocity.normalized
                : direction;
            float paceChangeLaneBlend = slowdownControlBlend *
                Mathf.InverseLerp(0.8f, 2.2f, ballForwardSpeed) *
                Mathf.InverseLerp(0.55f, 0.90f, velocityAlignment) *
                (1f - dribbleTurnBlend);
            // During the middle of normal-run acceleration, preserve a tiny
            // amount of the ball's already-aligned travel lane between touches.
            // Fade it at low pace, steady top pace, sharp turns, sprint, and fast roll.
            float runAccelerationLaneBlend = runBlend * (1f - sprintBlend) *
                Mathf.InverseLerp(0.75f, 1.9f, runSpeed) *
                (1f - Mathf.InverseLerp(2.8f, 3.7f, runSpeed)) *
                Mathf.InverseLerp(0.68f, 0.92f, velocityAlignment) *
                (1f - dribbleTurnBlend) *
                (1f - Mathf.InverseLerp(3.4f, 4.2f, horizontalVelocity.magnitude));
            float touchLaneBlend = paceChangeLaneBlend * 0.035f +
                runAccelerationLaneBlend * 0.018f;
            Vector3 touchLaneDirection = Vector3.Slerp(
                direction, currentBallDirection, touchLaneBlend);
            // During a direction change, bias the touch lane back toward the
            // already input-aware player direction by a tiny amount. This
            // prevents old ball travel from lingering in the next touch target.
            float turnTouchLaneRecovery = dribbleTurnBlend *
                Mathf.Lerp(0.012f, 0.03f, rapidTurnBlend) *
                (1f - Mathf.InverseLerp(3.6f, 4.6f, horizontalVelocity.magnitude));
            touchLaneDirection = Vector3.Slerp(
                touchLaneDirection, direction, turnTouchLaneRecovery);
            // After the body has redirected, keep a very small settling bias
            // toward the current run direction while the recent-turn window fades.
            // This prevents the previous ball lane from reappearing between touches.
            float straightRunLaneSettleProgress = Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.8f, 2.4f, runSpeed));
            // Fade the post-turn lane settle smoothly as sprint takes over,
            // avoiding a linear handoff competing with the faster stride.
            float sprintLaneSettleFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.25f, 0.8f, sprintBlend));
            float turnSettleLaneRecovery = rapidTurnBlend * runBlend *
                sprintLaneSettleFade * (1f - dribbleTurnBlend) *
                straightRunLaneSettleProgress * 0.012f;
            touchLaneDirection = Vector3.Slerp(
                touchLaneDirection, direction, turnSettleLaneRecovery);
            // As the body finishes straightening, retain a trace of the ball's
            // aligned travel lane so the next carry touch does not snap abruptly.
            // This is lane-only and deliberately much smaller than the turn recovery.
            // The settle recovery already biases this lane toward player
            // input. Reduce the separate ball-lane carry when both tail effects overlap.
            float turnExitLaneCarryOverlap = Mathf.Clamp01(
                turnSettleLaneRecovery / 0.012f);
            // Stop retaining the old ball lane earlier and smoothly as sprint
            // takes over; the player-facing settle lane remains authoritative.
            float turnExitSprintLaneFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.15f, 0.65f, sprintBlend));
            float turnExitLaneCarryBlend =
                Mathf.SmoothStep(0f, 1f, turnExitCarryBlend) *
                turnExitSprintLaneFade *
                (1f - rapidTurnBlend * 0.85f) *
                (1f - turnExitLaneCarryOverlap * 0.5f) * 0.012f;
            touchLaneDirection = Vector3.Slerp(
                touchLaneDirection, currentBallDirection, turnExitLaneCarryBlend);
            Vector3 desiredPoint = transform.position + touchLaneDirection * desiredLead;
            // Nudge the next touch a few centimetres away from a defender
            // pressing directly from the side. The blend fades with distance
            // and never changes the player's movement or locks the ball.
            desiredPoint -= touchSideAxis *
                (nearestSideOpponentSign * sidePressureBlend * 0.07f);
            Vector3 correction = desiredPoint - ballPosition;
            correction.y = 0f;
            // During a steady straight stride, suppress only tiny side-to-side
            // correction noise. Meaningful lateral gaps remain fully recoverable.
            Vector3 lateralTouchCorrection = correction -
                direction * Vector3.Dot(correction, direction);
            float steadyStrideSideSettleBlend = runBlend * (1f - sprintBlend) *
                (1f - dribbleTurnBlend) * (1f - rapidTurnBlend * 0.85f) *
                (1f - Mathf.InverseLerp(0.05f, 0.22f, lateralTouchCorrection.magnitude));
            correction -= lateralTouchCorrection * (steadyStrideSideSettleBlend * 0.08f);

            // The second and third carry touches gently recover a ball that is
            // drifting toward the edge of the close-control lane. Keep the
            // correction modest when the ball is already near its target point.
            float correctionDistance = correction.magnitude;
            float touchRecovery = Mathf.InverseLerp(0.25f, 0.95f, correctionDistance);
            float correctionStrength = Mathf.Lerp(1.15f, 1.32f, touchRecovery);
            // When the ball is already almost on the intended touch lane,
            // soften the correction slightly to avoid tiny left-right oscillations
            // across repeated touches. The effect fades out before a real miss.
            float nearLaneSettleProgress = Mathf.InverseLerp(
                0.08f, 0.28f, correctionDistance);
            float nearLaneSettleBlend = 1f -
                Mathf.SmoothStep(0f, 1f, nearLaneSettleProgress);
            correctionStrength *= Mathf.Lerp(1f, 0.94f, nearLaneSettleBlend);
            // During an aligned ground reception, avoid adding another strong
            // correction when the ball is already on the intended touch lane.
            // Opposing-direction receptions keep their normal recovery response.
            float receptionNearLaneSettleBlend = receptionCarryBlend *
                (1f - receptionTurnBlend) * nearLaneSettleBlend;
            correctionStrength *= Mathf.Lerp(1f, 0.97f, receptionNearLaneSettleBlend);
            // A quick change of direction needs a little more guidance toward
            // the new lane, but keep the increase small to avoid a sharp snap.
            correctionStrength += dribbleTurnBlend * 0.10f;
            // Add a restrained recovery bias when sprinting through a turn,
            // helping the ball stay in the shortened stride lane.
            correctionStrength += sprintTurnContainment * 0.05f;
            correctionStrength += normalRunTurnBlend * 0.050f;
            // A modest bias contains residual sprint roll after the player
            // has already reduced pace; it does not alter the ball position.
            // Treat slowdown-related assists as one shared, bounded budget.
            // Several recovery conditions can overlap across consecutive touches;
            // cap their combined contribution so they cannot stack into a hard snap.
            float slowdownAssistBudget = slowdownControlBlend * 0.06f +
                sprintToCloseControlBlend * 0.055f +
                slowdownResumeCarryBlend * 0.012f +
                resumeContainment * 0.05f;
            correctionStrength += Mathf.Min(slowdownAssistBudget, 0.075f);
            correctionStrength += shortDribbleToRunBlend * 0.025f;
            correctionStrength += gentleRunSteerBlend * 0.012f;
            correctionStrength += runToDribbleTurnBlend * 0.025f;
            // Keep the ball connected as the body straightens after a turn;
            // the small bias only restores forward carry during the handoff.
            // Near-lane settling already reduces the base correction.
            // Scale the turn-exit bonuses down in that same small-error zone
            // so directional recovery and distance recovery do not stack.
            float turnExitNearLaneFade = 1f - nearLaneSettleBlend * 0.5f;
            correctionStrength += turnExitCarryBlend *
                turnExitNearLaneFade * 0.03f;
            correctionStrength += turnPaceRecoveryContribution *
                turnExitNearLaneFade * 0.015f;
            // Briefly contain residual ball roll when movement resumes after
            // releasing the stick, without applying a positional snap.
            // Give the first post-reception turn a restrained extra guide
            // toward the requested lane; the normal acceleration cap remains.
            correctionStrength += receptionCarryBlend * dribbleTurnBlend * 0.06f;
            // A second quick turn gets a small extra lane-recovery bias.
            correctionStrength += rapidTurnBlend * dribbleTurnBlend * 0.09f;
            correctionStrength += rapidTurnRecoveryBlend * 0.025f;
            // Under close defensive pressure, guide the ball into a slightly
            // tighter stride lane without changing its position directly.
            correctionStrength += closePressureBlend * 0.08f;
            correctionStrength += sidePressureBlend * 0.04f;
            correctionStrength += looseBallRecoveryBlend * 0.06f;
            // Smooth the handoff from loose-ball recovery into the first
            // deliberate dribble touch without making the ball magnetic.
            correctionStrength += looseBallRecoveryBlend * dribbleTurnBlend * 0.04f;
            // Recover side drift a little more decisively during a straight
            // normal run. Fade this narrow assist during turns, sprinting, and
            // fast-ball situations so it does not fight a deliberate touch.
            float straightRunLateralRecoveryBlend = runBlend * (1f - sprintBlend) *
                (1f - dribbleTurnBlend) *
                (1f - Mathf.InverseLerp(4.2f, 5.0f, horizontalVelocity.magnitude));
            // The existing lane recovery remains the base response; this adds
            // only a small, speed-gated refinement for a straight running stride.
            // Directional lane settling has already reduced the old-ball
            // heading. Limit the extra lateral-distance assist when that
            // directional recovery is strong, avoiding two corrections for
            // the same sideways error on consecutive carry touches.
            float lateralDirectionOverlap = Mathf.Clamp01(
                (turnTouchLaneRecovery + turnSettleLaneRecovery) / 0.04f);
            float lateralDistanceAssistFade = 1f -
                lateralDirectionOverlap * 0.25f;
            correctionStrength += lateralLaneRecovery *
                lateralDistanceAssistFade * 0.12f;
            correctionStrength += lateralLaneRecovery *
                straightRunLateralRecoveryBlend *
                lateralDistanceAssistFade * 0.025f;
            // Close a small forward stride gap without pulling a ball that is
            // already at the intended lead or carrying fast momentum.
            correctionStrength += straightRunLeadRecoveryBlend * 0.025f;

            // On the first steps after stopping, ease the corrective pull so
            // the ball accelerates with the player instead of jumping ahead.
            // Restore the normal touch response as real movement speed builds.
            float restartBlend = Mathf.InverseLerp(0.35f, 1.8f, runSpeed);
            correctionStrength *= Mathf.Lerp(0.62f, 1.0f, restartBlend);
            // Ease only the corrective touch during the first moments after
            // movement resumes from a full stop. Player carry speed remains
            // unchanged, while the ball avoids a sudden corrective surge.
            correctionStrength *= Mathf.Lerp(0.92f, 1.0f, 1f - moveResumeBlend);

            // Keep the accumulated touch assists from adding an excessive
            // correction impulse when several small recovery blends overlap.
            // The cap affects only the correction component, not player carry.
            float boundedCorrectionStrength = correctionStrength;
            if (correctionStrength > 1.35f)
            {
                float correctionCapProgress = Mathf.SmoothStep(0f, 1f,
                    Mathf.InverseLerp(1.35f, 1.75f, correctionStrength));
                boundedCorrectionStrength = Mathf.Lerp(
                    1.35f, 1.55f, correctionCapProgress);
            }
            Vector3 directionalCarry = direction * runSpeed;
            targetVelocity = directionalCarry + correction * boundedCorrectionStrength;
            targetVelocity = Vector3.ClampMagnitude(targetVelocity, maxBallSpeed);

            // During a straight run-to-walk slowdown, preserve a trace of the
            // ball's current roll across consecutive touches. This handoff is
            // tightly gated above and stays small so it cannot override input.
            float slowdownTouchMomentumHandoff = slowdownMomentumHandoffBlend *
                Mathf.InverseLerp(0.35f, 0.85f, velocityAlignment);
            targetVelocity = Vector3.Lerp(
                targetVelocity, horizontalVelocity, slowdownTouchMomentumHandoff * 0.025f);

            // On the first steps after a stationary release, soften only a
            // small part of the new touch velocity toward the ball's current
            // roll. This avoids a sudden first-touch surge without delaying
            // player movement or weakening established dribble control.
            float firstStepTouchHandoff = moveResumeBlend *
                (1f - Mathf.InverseLerp(2.4f, 3.6f, horizontalVelocity.magnitude));
            // After winning the ball back, a genuine stick turn already receives
            // a bounded loose-ball steering recovery. Reduce only the competing
            // old-roll handoff during that turn; straight recovery carries and
            // ordinary post-stop first touches keep their existing blend.
            firstStepTouchHandoff *=
                1f - looseBallRecoveryBlend * dribbleTurnBlend * 0.5f;
            targetVelocity = Vector3.Lerp(
                targetVelocity, horizontalVelocity, firstStepTouchHandoff * 0.045f);

            // Momentum handoffs blend the current roll back into the target.
            // Re-apply the speed ceiling afterward so an already-fast ball
            // cannot push the controlled-touch target beyond the configured cap.
            targetVelocity = Vector3.ClampMagnitude(targetVelocity, maxBallSpeed);
        }
        else
        {
            // Releasing the stick while carrying the ball should ease the
            // existing roll down over a few frames, not apply an abrupt stop.
            // Retention fades as the player's own momentum settles, preserving
            // close control without turning a free pass into a controlled touch.
            float playerCoastBlend = Mathf.InverseLerp(0.25f, 2.0f, planarMoveVelocity.magnitude);
            float coastRetention = Mathf.Lerp(0.30f, 0.68f, playerCoastBlend);

            // If the ball has nearly stopped beside the player, gently guide
            // it back into a compact resting touch lane. This only runs inside
            // the existing stationary close-control range and fades out as
            // ball speed rises, so it cannot pull in a moving pass.
            Vector3 settlePoint = transform.position + direction * 0.32f;
            Vector3 settleCorrection = settlePoint - ballPosition;
            settleCorrection.y = 0f;
            float slowBallBlend = 1f - Mathf.InverseLerp(0.35f, 2.2f, horizontalVelocity.magnitude);
            Vector3 settleVelocity = Vector3.ClampMagnitude(
                settleCorrection * (0.72f * slowBallBlend), 1.15f);
            targetVelocity = horizontalVelocity * coastRetention + settleVelocity;
            targetVelocity = Vector3.ClampMagnitude(targetVelocity, 1.5f);

            // After the stick is released, gently reduce sideways drift in the
            // resting touch lane. Keep this subtle and speed-gated so a rolling
            // ball still coasts naturally instead of being pulled to the feet.
            float idleBallSpeedFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.35f, 1.35f, horizontalVelocity.magnitude));
            float idlePlayerSpeedFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.15f, 1.4f, planarMoveVelocity.magnitude));
            float idleLaneDistanceFade = 1f - Mathf.SmoothStep(0f, 1f,
                Mathf.InverseLerp(0.35f, 0.92f, playerToBall.magnitude));
            float idleLaneSettleBlend = idleBallSpeedFade *
                idlePlayerSpeedFade * idleLaneDistanceFade;
            Vector3 idleForwardVelocity = direction *
                Vector3.Dot(targetVelocity, direction);
            targetVelocity = Vector3.Lerp(
                targetVelocity, idleForwardVelocity, idleLaneSettleBlend * 0.035f);
        }

        // Preserve a small portion of the just-received ball momentum while
        // the first controlled dribble touch takes over. This short handoff
        // avoids a visible pause between reception and carrying the ball.
        // When input is released and both player and ball are already slow,
        // ease the remaining roll down slightly instead of letting the ball
        // drift away or applying a hard stop. Moving balls keep their coast.
        if (receptionCarryBlend > 0f)
        {
            float carryRetention = receptionCarryBlend *
                Mathf.Lerp(0.22f, 0.07f, receptionTurnBlend);
            carryRetention = Mathf.Clamp01(carryRetention +
                receptionRunHandoffBlend * 0.06f);
            targetVelocity = Vector3.Lerp(targetVelocity, horizontalVelocity, carryRetention);
        }
        // Apply low-speed settling after reception momentum handoff so the two
        // blends do not partially cancel each other when movement input is released.
        float stopPlayerSpeedFade = 1f - Mathf.SmoothStep(0f, 1f,
            Mathf.InverseLerp(0.15f, 0.85f, planarMoveVelocity.magnitude));
        float stopBallSpeedFade = 1f - Mathf.SmoothStep(0f, 1f,
            Mathf.InverseLerp(0.25f, 1.4f, horizontalVelocity.magnitude));
        float stopSettleBlend = hasMoveInput
            ? 0f
            : stopPlayerSpeedFade * stopBallSpeedFade;
        float stopSettleProgress = Mathf.Clamp01(stopSettleBlend);
        targetVelocity = Vector3.Lerp(targetVelocity, Vector3.zero,
            stopSettleProgress * 0.12f);

        // Preserve a trace of the existing roll between consecutive straight
        // running touches. This is deliberately small and fades during turns,
        // sprinting, and faster ball movement so it cannot soften a deliberate pass.
        float straightRunTouchContinuity = hasMoveInput
            ? runBlend * (1f - sprintBlend) * (1f - dribbleTurnBlend) *
              Mathf.InverseLerp(0.45f, 0.88f, velocityAlignment) *
              (1f - Mathf.InverseLerp(3.0f, 4.4f, horizontalVelocity.magnitude))
            : 0f;
        targetVelocity = Vector3.Lerp(targetVelocity, horizontalVelocity,
            straightRunTouchContinuity * 0.035f);
        // Preserve only a tiny part of forward roll while easing out of pace;
        // the bounded blend avoids a dead stop without letting the ball run away.
        if (slowdownMomentumHandoffBlend > 0f)
            targetVelocity = Vector3.Lerp(targetVelocity, horizontalVelocity,
                slowdownMomentumHandoffBlend * 0.045f);

        // Increase the correction only when the ball's momentum conflicts with
        // the current input. A near-reversal needs firmer control than a gentle arc.
        // MoveTowards still limits acceleration, so the ball never snaps direction.
        float turnCorrection = Mathf.Clamp01((0.65f - velocityAlignment) / 1.0f);
        float response = hasMoveInput
            ? Mathf.Lerp(7.0f, 10.8f, turnCorrection)
            : 6.8f;
        // Slightly soften the response only for an aligned first-touch handoff,
        // preventing a sudden change in ball acceleration as running resumes.
        response = Mathf.Max(6.4f, response - receptionRunHandoffBlend * 0.30f);
        // Keep the first resumed touch fractionally softer, then restore the
        // normal acceleration response over the existing resume window.
        response = Mathf.Max(6.4f, response - moveResumeBlend * 0.22f);
        // Offset a small part of the aligned-handoff softening while the player
        // accelerates out of a slow reception, without changing the reversal path.
        response += slowReceptionAccelerationBlend * 0.18f;
        if (hasMoveInput)
        {
            // Slightly shorten the ball's response delay during a sharp input
            // reversal, while MoveTowards still bounds the per-frame change.
            response += dribbleTurnBlend * 0.45f;
            response += sprintTurnContainment * 0.25f;
            // Preserve a little extra ball control when accelerating out of a turn.
            response += turnExitSprintContainment * 0.12f;
            response += normalRunTurnBlend * 0.16f;
            response += slowdownControlBlend * 0.40f;
            response += sprintToCloseControlBlend * 0.24f;
            response += sprintExitRecoveryBlend * 0.10f;
            response += shortDribbleToRunBlend * 0.12f;
            response += runToDribbleTurnBlend * 0.12f;
            response += turnExitCarryBlend * 0.08f;
            response += turnPaceRecoveryContribution * 0.06f;
            response += gentleRunSteerBlend * 0.035f;
            response += resumeContainment * 0.35f;
            // Help the new direction take over during an immediate post-pass
            // reversal, while retaining the normal per-frame acceleration cap.
            response += receptionCarryBlend * receptionTurnBlend * 0.35f;
            response += rapidTurnBlend * dribbleTurnBlend * 0.42f;
            response += rapidTurnRecoveryBlend * 0.12f;
            response += closePressureBlend * 0.35f;
            response += sidePressureBlend * 0.18f;
            response += looseBallRecoveryBlend * 0.45f;
            response += looseBallRecoveryBlend * dribbleTurnBlend * 0.20f;
            response += lateralLaneRecovery * 0.30f;

            // Add only a small recovery response as the ball approaches the
            // outer control radius, helping consecutive touches stay connected.
            float edgeRecoveryProgress = Mathf.InverseLerp(
                0.75f, 1.25f, playerToBall.magnitude);
            float edgeRecovery = Mathf.SmoothStep(0f, 1f, edgeRecoveryProgress);
            // Lane and edge recovery can peak together. Remove a small shared
            // portion so their overlapping response does not over-correct a touch.
            float recoveryOverlap = lateralLaneRecovery * edgeRecovery;
            response += edgeRecovery * 0.6f - recoveryOverlap * 0.12f;
        }
        Vector3 controlledVelocity = Vector3.MoveTowards(
            horizontalVelocity, targetVelocity, response * Time.deltaTime);
        if (hasMoveInput)
            match.RecordPossessionTouch(this);
        ballBody.velocity = new Vector3(controlledVelocity.x, currentVelocity.y, controlledVelocity.z);
    }

    bool ApplyBallShield()
    {
        Rigidbody ballBody = match.ball;
        if (ballBody == null) return false;
        Vector3 ballPosition = ballBody.position;
        Vector3 playerToBall = ballPosition - transform.position;
        playerToBall.y = 0f;
        if (ballPosition.y > 1.25f || playerToBall.sqrMagnitude > 2.9f * 2.9f)
            return false;

        Transform[] opponents = home ? match.away : match.home;
        Transform nearestOpponent = null;
        float nearestDistance = 3.6f;
        if (opponents != null)
        {
            foreach (Transform opponent in opponents)
            {
                // Shield direction must come from a live opponent in this
                // match, never a disabled, benched, dismissed, or stale roster entry.
                // A recovering opponent remains a physical body, but is not an
                // active challenger who should determine the shielding direction.
                if (!IsTacticallyAvailableOpponent(opponent)) continue;
                Vector3 offset = opponent.position - transform.position;
                offset.y = 0f;
                float distance = offset.magnitude;
                if (distance < nearestDistance)
                {
                    nearestDistance = distance;
                    nearestOpponent = opponent;
                }
            }
        }
        if (nearestOpponent == null) return false;

        Vector3 opponentDirection = nearestOpponent.position - transform.position;
        opponentDirection.y = 0f;
        if (opponentDirection.sqrMagnitude < 0.01f) return false;
        opponentDirection.Normalize();

        // Face the defender and keep the ball on the far side of the player's body.
        Face(-opponentDirection);
        Vector3 protectedBallPoint = transform.position - opponentDirection * 0.88f;
        Vector3 correction = protectedBallPoint - ballPosition;
        correction.y = 0f;
        Vector3 current = ballBody.velocity;
        Vector3 horizontal = new Vector3(current.x, 0f, current.z);
        Vector3 protectedVelocity = correction * 3.1f - opponentDirection * 0.35f;
        protectedVelocity = Vector3.ClampMagnitude(protectedVelocity, 3.2f);
        Vector3 blended = Vector3.Lerp(horizontal, protectedVelocity, Mathf.Clamp01(Time.deltaTime * 5.5f));
        match.RecordPossessionTouch(this);
        ballBody.velocity = new Vector3(blended.x, current.y, blended.z);
        return true;
    }

    void MoveAI()
    {
        if (IsBalanceRecovering())
        {
            ApplyRecoveryMovementLock();
            return;
        }
        Vector3 ballPos = match.ball.position;
        float attack = AttackDirection;
        bool defendingRightGoal = attack < 0f;
        Vector3 target;
        bool pressingOpponent = false;
        bool goalkeeperTrackingShot = false;
        if (IsGoalkeeper)
        {
            float ownX = -AttackDirection * 47.5f;
            Vector3 ballVelocity = match.ball.velocity;
            bool shotTowardGoal = ballVelocity.x * -AttackDirection > 0.25f;
            goalkeeperTrackingShot = shotTowardGoal;
            float distanceFromGoal = Mathf.Abs(ballPos.x - ownX);
            float predictedZ = ballPos.z;
            if (shotTowardGoal)
            {
                float travelTime = Mathf.Clamp((ownX - ballPos.x) / ballVelocity.x, 0f, 1.1f);
                predictedZ += ballVelocity.z * travelTime;
            }

            // When a shot is incoming, guard its projected crossing point.
            // During open play, use a restrained angle-bisector position instead
            // of mirroring the ball's full lateral movement across the pitch.
            float keeperZ;
            if (shotTowardGoal)
            {
                keeperZ = Mathf.Clamp(predictedZ * 0.94f, -3.15f, 3.15f);
            }
            else
            {
                float angleCoverage = Mathf.Clamp01((42f - distanceFromGoal) / 30f);
                keeperZ = Mathf.Clamp(ballPos.z * 0.32f * angleCoverage, -1.75f, 1.75f);
            }

            // Step off the line for a through ball inside the defensive third,
            // but retreat to the goal line when a shot is already travelling in.
            float advance = 0f;
            bool ballInOwnHalf = defendingRightGoal ? ballPos.x > 27f : ballPos.x < -27f;
            if (!shotTowardGoal && ballInOwnHalf && ballPos.y < 2.2f && distanceFromGoal < 22f)
            {
                float ballDepth = Mathf.Clamp(22f - distanceFromGoal, 0f, 9f);
                advance = ballDepth * 0.62f;
                // Never run beyond the ball; retain a small safety buffer.
                advance = Mathf.Min(advance, Mathf.Max(0f, distanceFromGoal - 3.5f));
            }

            // Keep a compact central stance when the ball is distant, then
            // shift laterally as the attacking angle becomes more dangerous.
            target = new Vector3(ownX + attack * advance, .9f, keeperZ);
            if (Mathf.Abs(ballPos.x - ownX) < 10f && shotTowardGoal)
                target.x += attack * .35f;

            // Claim a reachable, central aerial cross before it drops into the six-yard box.
            Vector3 crossInterceptionTarget;
            float crossInterceptionTime;
            if (TryGetGoalkeeperCrossInterceptionTarget(
                ballPos, ballVelocity, out crossInterceptionTarget, out crossInterceptionTime))
            {
                target = new Vector3(
                    crossInterceptionTarget.x, 0.9f, crossInterceptionTarget.z);
                goalkeeperTrackingShot = true;
            }
        }
        else if (!IsGoalkeeper &&
            match.TryGetGoalkeeperReboundAttackTarget(this, ballPos, out target))
        {
            // Only the selected runner attacks the keeper's fresh parry;
            // teammates keep their own defensive/support lanes.
        }
        else if (IsOpponentInPossession(ballPos))
        {
            // The nearest defender presses only inside a local engagement radius.
            // At long range the team holds its defensive shape instead of sending
            // one player on a full-pitch chase.
            float engagementDistance = Vector3.Distance(
                new Vector2(transform.position.x, transform.position.z),
                new Vector2(ballPos.x, ballPos.z));
            if (match.IsNearestTeammate(this) && engagementDistance <= 22f)
            {
                target = GetPressingTarget(ballPos, attack);
                pressingOpponent = true;
            }
            else
            {
                target = GetDefensiveCoverTarget(ballPos, attack);
            }
        }
        else
        {
            float looseBallDistance = Vector3.Distance(
                new Vector2(transform.position.x, transform.position.z),
                new Vector2(ballPos.x, ballPos.z));
            bool nearestOutfielder = match.IsNearestTeammate(this);
            if (nearestOutfielder && looseBallDistance <= 26f)
            {
                // Only the nearest outfielder contests a reachable loose ball.
                target = ballPos + new Vector3(-attack * 1.05f, 0f,
                    Mathf.Sign(transform.position.z - ballPos.z) * 0.8f);
            }
            else
            {
                // During a dangerous low cross or a loose rebound, keep
                // the remaining defenders spread across the goalmouth lanes.
                Vector3 groundBallCoverTarget;
                if (match.TryGetDefensiveGroundBallCoverTarget(
                    this, ballPos, attack, true, out groundBallCoverTarget))
                {
                    target = groundBallCoverTarget;
                }
                else
                {
                    // Everyone else preserves a useful support lane instead of
                    // following the ball across the pitch.
                    target = GetOffBallSupportPosition(ballPos, attack);
                }

                // One away outfielder can screen a nearby passing lane. Include
                // this player in the search so the selected screening role can
                // actually belong to the current agent.
                if (!home)
                {
                    Transform[] teammates = match.away;
                    FootballerAgent nearestScreenAgent = null;
                    float nearestScreenDistance = float.MaxValue;
                    if (teammates != null)
                    {
                        foreach (Transform teammate in teammates)
                        {
                            if (teammate == null) continue;
                            FootballerAgent teammateAgent =
                                teammate.GetComponent<FootballerAgent>();
                            // Only active members of this side may claim the
                            // screening role; inactive bench entries must not win
                            // the distance comparison and suppress an active player.
                            if (teammateAgent == null || teammateAgent.match != match ||
                                !teammateAgent.isActiveAndEnabled ||
                                !teammate.gameObject.activeInHierarchy ||
                                teammateAgent.IsSentOff || teammateAgent.IsRecoveringBalance ||
                                teammateAgent.home != home || teammateAgent.IsGoalkeeper ||
                                match.IsNearestTeammate(teammateAgent))
                                continue;

                            float candidateDistance = Vector3.Distance(
                                new Vector2(teammate.position.x, teammate.position.z),
                                new Vector2(ballPos.x, ballPos.z));
                            if (candidateDistance < nearestScreenDistance)
                            {
                                nearestScreenDistance = candidateDistance;
                                nearestScreenAgent = teammateAgent;
                            }
                        }
                    }

                    if (nearestScreenAgent == this && nearestScreenDistance < 15f)
                    {
                        Vector3 screenPoint = Vector3.Lerp(
                            formationPosition, ballPos, 0.32f);
                        screenPoint.x -= attack * 1.4f;
                        target = Vector3.Lerp(target, screenPoint, 0.58f);
                    }
                }
            }
        }
        Vector3 interceptionTarget;
        if (!IsGoalkeeper && TryGetPassInterceptionTarget(out interceptionTarget))
            target = Vector3.Lerp(target, interceptionTarget, 0.72f);

        Vector3 aerialReceptionTarget;
        if (!IsGoalkeeper && TryGetAerialReceptionTarget(out aerialReceptionTarget))
            target = Vector3.Lerp(target, aerialReceptionTarget, 0.82f);

        target.y = .9f;
        Vector3 delta = target - transform.position; delta.y = 0;
        delta += GetCollisionAvoidance() * 0.65f;
        // Tactical pace is based on pitch-plane proximity; ball height must not
        // make an outfielder slow down while tracking an aerial ball above them.
        Vector2 playerToBall = new Vector2(
            transform.position.x - ballPos.x, transform.position.z - ballPos.z);
        float distanceToBall = playerToBall.magnitude;
        float pace = IsGoalkeeper
            ? (goalkeeperTrackingShot ? 6.0f : 5.0f)
            : pressingOpponent ? speed * 1.10f
            : speed * (distanceToBall < 12f ? 0.9f : 0.68f);
        Vector3 desiredAIVelocity = delta.sqrMagnitude > .12f
            ? Vector3.ClampMagnitude(delta.normalized * pace, pace) : Vector3.zero;
        float accelerationTarget = IsGoalkeeper
            ? (goalkeeperTrackingShot ? 16f : 12f)
            : pressingOpponent ? 14f : 10.5f;
        float aiAcceleration = desiredAIVelocity.sqrMagnitude > planarMoveVelocity.sqrMagnitude
            ? accelerationTarget : 15f;
        planarMoveVelocity = Vector3.MoveTowards(planarMoveVelocity, desiredAIVelocity,
            aiAcceleration * Time.deltaTime);
        transform.position += planarMoveVelocity * Time.deltaTime;
        if (IsGoalkeeper)
            Face(new Vector3(AttackDirection, 0f, 0f));
        else if (planarMoveVelocity.sqrMagnitude > 0.04f)
            Face(planarMoveVelocity);

        if (animationDriver != null)
            animationDriver.SetLocomotion(planarMoveVelocity.magnitude / 7.54f, false);
        ClampPitch();
        if (IsGoalkeeper) TryGoalkeeperSave();
        else
        {
            TryAIDefensiveChallenge();
            TryAIPlayBall();
        }
    }

    float EstimateAITravelTimeToPoint(Vector3 target, Vector3 ballPosition)
    {
        Vector3 offset = target - transform.position;
        offset.y = 0f;
        float distance = offset.magnitude;
        if (distance < 0.05f) return 0f;

        Vector3 toBall = ballPosition - transform.position;
        toBall.y = 0f;
        float pace = Mathf.Max(1f,
            speed * (toBall.magnitude < 12f ? 0.9f : 0.68f));
        Vector3 movement = Vector3.ProjectOnPlane(planarMoveVelocity, Vector3.up);
        float velocityTowardTarget = Mathf.Clamp(
            Vector3.Dot(movement, offset / distance), 0f, pace);
        const float acceleration = 10.5f;
        float timeToTopSpeed = (pace - velocityTowardTarget) / acceleration;
        float accelerationDistance = velocityTowardTarget * timeToTopSpeed +
            0.5f * acceleration * timeToTopSpeed * timeToTopSpeed;

        if (distance <= accelerationDistance)
        {
            float discriminant = velocityTowardTarget * velocityTowardTarget +
                2f * acceleration * distance;
            return (-velocityTowardTarget + Mathf.Sqrt(discriminant)) / acceleration;
        }

        return timeToTopSpeed + (distance - accelerationDistance) / pace;
    }

    bool TryGetPassInterceptionTarget(out Vector3 target)
    {
        target = Vector3.zero;
        if (match == null || match.ball == null ||
            !isActiveAndEnabled || !gameObject.activeInHierarchy || sentOff ||
            IsBalanceRecovering() || match.IsOffsideCandidate(this))
            return false;
        Vector3 velocity = match.ball.velocity;
        velocity.y = 0f;
        float speedNow = velocity.magnitude;
        if (speedNow < 4.2f || match.ball.position.y > 2.8f) return false;

        Vector3 predicted = match.ball.position + velocity * 0.42f;
        predicted.y = 0.9f;
        predicted.x = Mathf.Clamp(predicted.x, -51f, 51f);
        predicted.z = Mathf.Clamp(predicted.z, -32f, 32f);

        Transform[] teammates = home ? match.home : match.away;
        if (teammates == null) return false;
        // Compare estimated arrival times rather than distance divided by
        // top speed. Each player has a different current momentum and must
        // accelerate before reaching the interception point.
        float myScore = EstimateAITravelTimeToPoint(predicted, match.ball.position);
        // The interception point is only 0.42 seconds ahead of the ball.
        // Do not send a defender chasing a point they cannot plausibly reach
        // before the pass has already moved beyond that prediction window.
        if (myScore > 0.60f) return false;
        foreach (Transform teammate in teammates)
        {
            if (teammate == null || teammate == transform) continue;
            FootballerAgent agent = teammate.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != match ||
                !agent.isActiveAndEnabled || !teammate.gameObject.activeInHierarchy ||
                agent.IsSentOff || agent.IsRecoveringBalance ||
                agent.home != home || agent.IsGoalkeeper ||
                match.IsOffsideCandidate(agent)) continue;
            float otherScore = agent.EstimateAITravelTimeToPoint(
                predicted, match.ball.position);
            if (otherScore <= 0.60f && otherScore + 0.08f < myScore)
                return false;
        }

        Vector3 ballToPredicted = predicted - match.ball.position;
        Vector3 toOurGoal = new Vector3(-AttackDirection, 0f, 0f);
        // Intercept only passes travelling into our half or across our defensive lane.
        bool threatensUs = Vector3.Dot(ballToPredicted.normalized, toOurGoal) > -0.2f ||
            Mathf.Abs(predicted.x - transform.position.x) < 5.5f;
        Vector3 myToPredicted = predicted - transform.position;
        myToPredicted.y = 0f;
        if (!threatensUs || myToPredicted.magnitude > 8.5f) return false;
        target = predicted;
        return true;
    }

    public void CancelSlideTackleMotionFromMatch()
    {
        if (!slideTackleActive) return;

        slideTackleActive = false;
        slideTackleRecoveryUntil = Time.time + 0.12f;
        planarMoveVelocity = Vector3.zero;
        if (animationDriver != null)
            animationDriver.SetLocomotion(0f, false);
        ClampPitch();
    }

    public bool TryBeginSlideTackle(
        Vector3 direction,
        float distance,
        float duration,
        float recoveryDuration)
    {
        if (match == null || match.IsRestarting || match.IsKickoffPending ||
            match.IsSetPiecePending || slideTackleActive || IsBalanceRecovering() || pendingBallContact ||
            direction.sqrMagnitude < 0.001f)
            return false;

        direction.y = 0f;
        if (direction.sqrMagnitude < 0.001f)
            return false;
        direction.Normalize();

        // Start only when the actual tackle action is available. MatchRuntime
        // retains its compatibility path when a prefab has no valid trigger.
        if (animationDriver == null || !animationDriver.TryPlayAction("Tackle"))
            return false;

        slideTackleStartPosition = transform.position;
        slideTackleDirection = direction;
        slideTackleStartTime = Time.time;
        slideTackleDuration = Mathf.Clamp(duration, 0.35f, 1.0f);
        slideTackleDistance = Mathf.Clamp(distance, 0.35f, 2.0f);
        slideTackleRecoveryDuration = Mathf.Clamp(recoveryDuration, 0.05f, 0.9f);
        slideTackleRecoveryUntil = 0f;
        planarMoveVelocity = Vector3.zero;
        slideTackleActive = true;
        Face(slideTackleDirection);
        animationDriver.SetLocomotion(0f, false);
        return true;
    }

    public void CancelSlideTackleFromMatch()
    {
        slideTackleActive = false;
        slideTackleStartTime = 0f;
        slideTackleDirection = Vector3.zero;
        slideTackleDuration = 0f;
        slideTackleDistance = 0f;
        slideTackleRecoveryDuration = 0f;
        slideTackleRecoveryUntil = 0f;
        planarMoveVelocity = Vector3.zero;
        if (animationDriver != null)
            animationDriver.SetLocomotion(0f, false);
    }

    public void StopTransientMovementAtMatchEnd()
    {
        CancelSlideTackleFromMatch();
        goalkeeperDiveActive = false;
        goalkeeperDiveStartPosition = Vector3.zero;
        goalkeeperDiveTargetPosition = Vector3.zero;
        goalkeeperDiveStartTime = 0f;
        goalkeeperDiveDuration = 0f;
        balanceRecoveryUntil = 0f;
        getUpUntil = 0f;
        recoveryAnimationPending = false;
        planarMoveVelocity = Vector3.zero;
        if (animationDriver != null)
            animationDriver.ClearPendingActions();
    }

    void UpdateSlideTackle()
    {
        if (!slideTackleActive)
            return;

        float elapsed = Time.time - slideTackleStartTime;
        float normalizedTime = Mathf.Clamp01(elapsed / Mathf.Max(slideTackleDuration, 0.01f));
        // Smooth acceleration and deceleration keep the slide grounded and avoid
        // a sudden teleport at either end of the movement.
        float easedTime = normalizedTime * normalizedTime * (3f - 2f * normalizedTime);
        transform.position = slideTackleStartPosition +
            slideTackleDirection * (slideTackleDistance * easedTime);
        Face(slideTackleDirection);
        ClampPitch();

        if (normalizedTime < 1f)
            return;

        slideTackleActive = false;
        planarMoveVelocity = Vector3.zero;
        slideTackleRecoveryUntil = Time.time + slideTackleRecoveryDuration;
        if (animationDriver != null)
            animationDriver.SetLocomotion(0f, false);
    }

    public void ApplyDuelContact(Vector3 direction, float severity)
    {
        if (sentOff || match == null || match.IsRestarting ||
            match.IsKickoffPending || match.IsSetPiecePending ||
            float.IsNaN(severity) || float.IsInfinity(severity) ||
            float.IsNaN(direction.x) || float.IsInfinity(direction.x) ||
            float.IsNaN(direction.y) || float.IsInfinity(direction.y) ||
            float.IsNaN(direction.z) || float.IsInfinity(direction.z) ||
            float.IsNaN(transform.position.x) || float.IsInfinity(transform.position.x) ||
            float.IsNaN(transform.position.y) || float.IsInfinity(transform.position.y) ||
            float.IsNaN(transform.position.z) || float.IsInfinity(transform.position.z))
            return;

        direction.y = 0f;
        if (direction.sqrMagnitude < 0.001f)
            direction = transform.forward;
        direction.y = 0f;
        if (float.IsNaN(direction.x) || float.IsInfinity(direction.x) ||
            float.IsNaN(direction.z) || float.IsInfinity(direction.z) ||
            direction.sqrMagnitude < 0.001f)
            direction = Vector3.forward;
        direction.Normalize();

        float strength = Mathf.Clamp01(severity);
        bool controlledShield = match.IsControlled(this) && match.IsShieldHeld;
        float impactStrength = strength * (controlledShield ? 0.72f : 1f);

        // Keep the impact grounded: a short body displacement is combined with
        // part of the player's existing momentum instead of replacing it outright.
        // Shielding softens, but never removes, the effect of a physical challenge.
        transform.position += direction * (0.06f + 0.13f * impactStrength);
        Vector3 impactVelocity = direction * (0.55f + 1.05f * impactStrength);
        planarMoveVelocity = Vector3.ClampMagnitude(
            planarMoveVelocity * 0.32f + impactVelocity, 2.25f);
        balanceRecoveryUntil = Time.time + Mathf.Lerp(0.16f, 0.50f, impactStrength);
        recoveryAnimationPending = true;
        getUpUntil = 0f;

        if (animationDriver != null)
            animationDriver.TryPlayAction(impactStrength >= 0.68f ? "Fall" : "Stumble");
        ClampPitch();
    }

    void TryAIDefensiveChallenge()
    {
        // Keep the action boundary safe even if this method is reached outside
        // the normal Update -> MoveAI path (for example after a state transition).
        if (sentOff || !isActiveAndEnabled || !gameObject.activeInHierarchy ||
            match == null || match.ball == null || match.IsMatchEnded ||
            match.IsRestarting || match.IsKickoffPending || match.IsSetPiecePending ||
            IsBalanceRecovering() || match.IsControlled(this) ||
            match.IsBallContactPending || Time.time < nextAITouchTime ||
            !IsOpponentInPossession(match.ball.position) || !match.IsNearestTeammate(this) ||
            match.ball.position.y > 1.35f) return;

        Transform[] opponents = home ? match.away : match.home;
        if (opponents == null) return;
        Transform carrier = null;
        float nearestBody = 2.25f;
        foreach (Transform opponent in opponents)
        {
            if (!IsTacticallyAvailableOpponent(opponent)) continue;
            Vector3 bodyOffset = opponent.position - transform.position;
            bodyOffset.y = 0f;
            float bodyDistance = bodyOffset.magnitude;
            Vector3 ballOffset = match.ball.position - opponent.position;
            ballOffset.y = 0f;
            if (bodyDistance < nearestBody && ballOffset.magnitude < 1.65f)
            {
                nearestBody = bodyDistance;
                carrier = opponent;
            }
        }
        if (carrier == null) return;

        Vector3 toCarrier = carrier.position - transform.position;
        toCarrier.y = 0f;
        if (toCarrier.sqrMagnitude < 0.01f) return;
        Vector3 direction = toCarrier.normalized;
        Vector3 facing = transform.forward;
        facing.y = 0f;
        if (facing.sqrMagnitude < 0.01f) facing = direction;
        facing.Normalize();
        float facingQuality = Mathf.Clamp01((Vector3.Dot(facing, direction) + 0.15f) / 1.15f);
        Vector3 ballOffsetFromCarrier = match.ball.position - carrier.position;
        ballOffsetFromCarrier.y = 0f;
        float ballDistance = ballOffsetFromCarrier.magnitude;
        // Allow close rear approaches to enter the same contact referee check:
        // a genuine ball-first touch stays legal, while a late rear slide is a foul.
        if (ballDistance > 1.55f || nearestBody > 1.95f) return;

        float challengeQuality = facingQuality * 0.55f +
            Mathf.Clamp01((1.8f - ballDistance) / 1.4f) * 0.3f +
            Mathf.Clamp01((2.1f - nearestBody) / 1.4f) * 0.15f;
        Vector3 release = (new Vector3(AttackDirection, 0f, direction.z * 0.18f)).normalized;
        FootballerAgent carrierAgent = carrier.GetComponent<FootballerAgent>();
        Vector3 carrierBallSide = ballOffsetFromCarrier.sqrMagnitude > 0.01f
            ? ballOffsetFromCarrier.normalized : -direction;
        bool cleanWin = challengeQuality >= 0.68f && ballDistance < 1.05f;
        bool poke = !cleanWin;

        // AI tackles use the same authored contact event as a user slide tackle.
        // The ball/carrier outcome is held until the slide reaches its contact frame.
        FootballerAnimationEventRelay tackleRelay =
            GetComponentInChildren<FootballerAnimationEventRelay>(true);
        bool slideStarted = tackleRelay != null &&
            TryBeginSlideTackle(
                direction,
                cleanWin ? 1.55f : 1.18f,
                0.70f,
                cleanWin ? 0.22f : 0.40f);

        if (slideStarted && match.QueueSlideTackleContact(
            this, carrier, direction, cleanWin, poke,
            AttackDirection, 1.05f))
        {
            nextAITouchTime = Time.time + 0.95f;
            return;
        }

        if (slideStarted)
            CancelSlideTackleMotionFromMatch();

        // Compatibility path for older prefabs without a working Tackle relay.
        if (match.TryAwardFoul(this, carrier, direction, cleanWin,
            transform.position + transform.forward * 0.65f, false))
            return;

        if (cleanWin)
        {
            match.RecordBallTouch(this);
            Vector3 contestDirection = (release * 0.72f + carrierBallSide * 0.28f).normalized;
            match.ball.velocity = Vector3.zero;
            match.ball.angularVelocity = Vector3.zero;
            match.ball.AddForce(contestDirection * 4.6f + Vector3.up * 0.22f,
                ForceMode.VelocityChange);
            ApplyDuelContact(direction, 0.72f);
            if (carrierAgent != null) carrierAgent.ApplyDuelContact(-direction, 0.62f);
        }
        else
        {
            match.RecordBallTouch(this);
            Vector3 pokeDirection = (carrierBallSide * 0.72f + release * 0.28f).normalized;
            match.ball.AddForce(pokeDirection * 2.0f + Vector3.up * 0.10f,
                ForceMode.VelocityChange);
            ApplyDuelContact(direction, 0.28f);
            if (carrierAgent != null) carrierAgent.ApplyDuelContact(-direction, 0.24f);
        }

        // A legacy prefab without the relay still shows the tackle pose while
        // using the immediate compatibility result.
        if (!slideStarted && animationDriver != null)
            animationDriver.TryPlayAction("Tackle");

        nextAITouchTime = Time.time + 0.95f;
    }
    bool IsActiveOpponent(Transform candidate)
    {
        // Opponent queries feed possession detection, pressing, pressure and
        // defensive challenges. A stale roster entry from another match must
        // never influence this player's tactical decisions.
        if (match == null || candidate == null ||
            !candidate.gameObject.activeInHierarchy)
            return false;
        FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
        return agent != null && agent.match == match &&
            agent.isActiveAndEnabled && !agent.IsSentOff &&
            agent.home != home;
    }

    // Tactical possession, pressing and marking require an opponent who
    // can currently move and compete. Keep IsActiveOpponent broader for
    // physical-space and offside queries where a recovering player still exists.
    bool IsTacticallyAvailableOpponent(Transform candidate)
    {
        if (!IsActiveOpponent(candidate))
            return false;
        FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
        // An offside opponent cannot legally challenge or claim possession;
        // keep them out of tactical pressure decisions while retaining their
        // physical presence in collision and defensive-line calculations.
        return agent != null && !agent.IsRecoveringBalance &&
            !match.IsOffsideCandidate(agent);
    }

    bool IsOpponentInPossession(Vector3 ballPos)
    {
        if (match == null || match.ball == null || this.match != match ||
            !isActiveAndEnabled || !gameObject.activeInHierarchy || sentOff)
            return false;

        Transform[] opponents = home ? match.away : match.home;
        if (opponents == null) return false;
        float nearestOpponent = float.MaxValue;
        foreach (Transform opponent in opponents)
        {
            if (!IsTacticallyAvailableOpponent(opponent)) continue;
            Vector3 offset = opponent.position - ballPos;
            offset.y = 0f;
            nearestOpponent = Mathf.Min(nearestOpponent, offset.magnitude);
        }

        Transform[] teammates = home ? match.home : match.away;
        float nearestTeammate = GetNearestTeamBallDistance(teammates, ballPos);
        // Require a nearby opponent to be clearly closer than our team; this avoids
        // treating a free or bouncing ball as settled opposition possession.
        return nearestOpponent < 2.0f && nearestOpponent + 0.65f < nearestTeammate &&
            match.ball.position.y < 2.1f;
    }

    Vector3 GetPressingTarget(Vector3 ballPos, float attack)
    {
        Transform[] opponents = home ? match.away : match.home;
        Transform carrier = null;
        float nearest = float.MaxValue;
        if (opponents != null)
        {
            foreach (Transform opponent in opponents)
            {
                if (!IsTacticallyAvailableOpponent(opponent)) continue;
                Vector3 offset = opponent.position - ballPos;
                offset.y = 0f;
                float distance = offset.magnitude;
                if (distance < nearest)
                {
                    nearest = distance;
                    carrier = opponent;
                }
            }
        }

        if (carrier == null) return ballPos;

        // Lead a moving ball carrier slightly instead of chasing the position
        // they have already vacated. Keep the lead short and bounded so stale
        // or unusually fast locomotion cannot pull the press away from the ball.
        FootballerAgent carrierAgent = carrier.GetComponent<FootballerAgent>();
        Vector3 carrierVelocity = carrierAgent != null
            ? carrierAgent.CurrentPlanarMovementVelocity : Vector3.zero;
        Vector3 carrierLead = Vector3.ClampMagnitude(carrierVelocity * 0.18f, 0.8f);
        Vector3 predictedCarrierPosition = carrier.position + carrierLead;
        Vector3 goalSide = new Vector3(-attack, 0f, 0f);
        Vector3 target = predictedCarrierPosition + goalSide * 1.35f;
        target.z += Mathf.Clamp(transform.position.z - predictedCarrierPosition.z,
            -0.65f, 0.65f);
        return target;
    }

    Vector3 GetDefensiveCoverTarget(Vector3 ballPos, float attack)
    {
        Vector3 crossCoverTarget;
        if (match != null &&
            match.TryGetDefensiveCrossCoverTarget(this, ballPos, attack, false, out crossCoverTarget))
        {
            // During a dangerous wide delivery, preserve separate post and box zones
            // instead of collapsing all cover defenders onto individual runners.
            Vector3 crossTarget = crossCoverTarget;
            float crossGoalSideLimit = ballPos.x - attack * 1.8f;
            if ((crossTarget.x - crossGoalSideLimit) * attack > 0f)
                crossTarget.x = crossGoalSideLimit;
            crossTarget.x = Mathf.Clamp(crossTarget.x, -48f, 48f);
            crossTarget.z = Mathf.Clamp(crossTarget.z, -28f, 28f);
            return crossTarget;
        }

        Vector3 groundBallCoverTarget;
        if (match != null &&
            match.TryGetDefensiveGroundBallCoverTarget(
                this, ballPos, attack, false, out groundBallCoverTarget))
        {
            Vector3 groundTarget = groundBallCoverTarget;
            float groundGoalSideLimit = ballPos.x - attack * 1.8f;
            if ((groundTarget.x - groundGoalSideLimit) * attack > 0f)
                groundTarget.x = groundGoalSideLimit;
            groundTarget.x = Mathf.Clamp(groundTarget.x, -48f, 48f);
            groundTarget.z = Mathf.Clamp(groundTarget.z, -28f, 28f);
            return groundTarget;
        }

        Transform markedOpponent = match != null
            ? match.GetDefensiveMarkingTarget(this, ballPos, attack)
            : null;

        Vector3 target = formationPosition;
        if (markedOpponent != null)
        {
            // Stay between the marked attacker and our goal, leaving a small buffer
            // rather than standing directly on top of the opponent.
            target = markedOpponent.position + new Vector3(-attack * 2.8f, 0f,
                Mathf.Clamp(transform.position.z - markedOpponent.position.z, -1.45f, 1.45f));
        }
        else
        {
            target = Vector3.Lerp(formationPosition, ballPos, 0.22f);
            target.x -= attack * 2.0f;
        }

        // Keep cover players goal-side of the ball and spread them across the pitch.
        float goalSideLimit = ballPos.x - attack * 1.8f;
        if ((target.x - goalSideLimit) * attack > 0f)
            target.x = goalSideLimit;
        target.x = Mathf.Clamp(target.x, -48f, 48f);
        target.z = Mathf.Clamp(target.z, -28f, 28f);
        target.y = 0.9f;
        return target;
    }

    Vector3 GetOffBallSupportPosition(Vector3 ballPos, float attack)
    {
        Transform[] teammates = home ? match.home : match.away;
        Vector3 target = formationPosition;

        // Shift the team as a unit toward play, while preserving each player's lane.
        float ballProgress = ballPos.x * attack;
        float playerProgress = formationPosition.x * attack;
        float forwardShift = Mathf.Clamp((ballProgress - playerProgress) * 0.18f, -3.5f, 6.5f);
        target.x += attack * forwardShift;

        // Offer a nearby passing lane without pulling every player into the same spot.
        float lateralShift = Mathf.Clamp((ballPos.z - formationPosition.z) * 0.20f, -4.5f, 4.5f);
        target.z += lateralShift;

        // Players already ahead of the ball spread wider; deeper players support forward.
        if (playerProgress > ballProgress + 5f)
            target.z += Mathf.Sign(formationPosition.z == 0f ? (number % 2 == 0 ? 1f : -1f) : formationPosition.z) * 1.8f;
        else if (playerProgress < ballProgress - 4f)
            target.x += attack * 1.8f;

        // When our team has the closest player to the ball, create forward passing options.
        // Use the formation lane to stagger runs instead of sending everyone straight ahead.
        Transform[] opponents = home ? match.away : match.home;
        float ownNearestDistance = GetNearestTeamBallDistance(teammates, ballPos);
        float opponentNearestDistance = GetNearestTeamBallDistance(opponents, ballPos);
        bool teamHasBall = ownNearestDistance <= opponentNearestDistance + 0.75f;
        if (teamHasBall && !IsGoalkeeper)
        {
            bool holdingMidfielder = IsHoldingMidfielder;
            bool attackingMidfielder = IsAttackingMidfielder;
            float runAmount = Mathf.Clamp((ballProgress - playerProgress) * 0.16f + 2.2f, 1.4f, 4.2f);

            // Keep one or two midfielders available behind the ball as safe
            // recycling options while the wide players and forwards advance.
            if (holdingMidfielder)
                runAmount = Mathf.Clamp(runAmount * 0.28f, 0.35f, 1.25f);
            else if (attackingMidfielder)
                runAmount *= 1.18f;

            target.x += attack * runAmount;

            // Wide players preserve width; central midfielders stagger their
            // support lanes instead of standing on the same passing line.
            float laneSign = Mathf.Sign(formationPosition.z == 0f
                ? (number % 2 == 0 ? 1f : -1f)
                : formationPosition.z);
            float laneWidth = Mathf.Abs(formationPosition.z) > 7f ? 1.35f :
                (holdingMidfielder ? 1.05f : (attackingMidfielder ? 0.8f : 0.55f));
            target.z += laneSign * laneWidth;

            if (holdingMidfielder && playerProgress > ballProgress - 2f)
                target.x -= attack * 1.1f;
        }

        // In the attacking third, forwards time diagonal runs beyond the defensive line.
        // Each runner gets a distinct lane so the box is attacked with staggered options.
        if (teamHasBall && !IsGoalkeeper && ballProgress > 24f && playerProgress > 15f)
        {
            Vector3 penaltyRun = GetPenaltyAreaRunTarget(ballPos, attack, opponents);
            target = Vector3.Lerp(target, penaltyRun, 0.68f);
        }

        // Keep a small separation from teammates so support runs do not collapse into a crowd.
        if (teammates != null)
        {
            Vector3 separation = Vector3.zero;
            int nearbyCount = 0;
            foreach (Transform teammate in teammates)
            {
                if (teammate == null || teammate == transform ||
                    !teammate.gameObject.activeInHierarchy)
                    continue;
                FootballerAgent teammateAgent = teammate.GetComponent<FootballerAgent>();
                // Support spacing must use only active teammates owned by this
                // match; stale roster transforms can otherwise repel players
                // toward positions occupied in a different match.
                if (teammateAgent == null || teammateAgent.match != match ||
                    !teammateAgent.isActiveAndEnabled ||
                    !teammate.gameObject.activeInHierarchy ||
                    teammateAgent.IsSentOff || teammateAgent.home != home)
                    continue;
                Vector3 awayFromMate = transform.position - teammate.position;
                awayFromMate.y = 0f;
                float distance = awayFromMate.magnitude;
                if (distance > 0.1f && distance < 3.2f)
                {
                    separation += awayFromMate.normalized * (3.2f - distance);
                    nearbyCount++;
                }
            }
            if (nearbyCount > 0)
                target += Vector3.ClampMagnitude(separation / nearbyCount, 1.6f);
        }

        target.y = 0.9f;
        target.x = Mathf.Clamp(target.x, -48f, 48f);
        target.z = Mathf.Clamp(target.z, -29f, 29f);
        return target;
    }

    Vector3 GetPenaltyAreaRunTarget(Vector3 ballPos, float attack, Transform[] opponents)
    {
        float goalX = attack * 52.5f;
        float distanceToGoal = Mathf.Abs(goalX - ballPos.x);
        float desiredForward = Mathf.Clamp(distanceToGoal * 0.28f, 3.5f, 8.5f);
        bool centralForward = Mathf.Abs(formationPosition.z) <= 8f &&
            !IsMidfielder;
        bool wideRunner = Mathf.Abs(formationPosition.z) > 8f;

        // The central striker attacks the goal line more directly, while wide
        // runners arrive a fraction later to leave a lane for a cut-back.
        if (centralForward)
            desiredForward = Mathf.Min(desiredForward + 1.35f, 9.5f);
        else if (wideRunner)
            desiredForward = Mathf.Max(3.0f, desiredForward - 0.9f);

        float runX = ballPos.x + attack * desiredForward;

        // Time the run against the second-last defender and the ball position.
        // This keeps support runners from automatically sprinting beyond the
        // offside line while still allowing a run beyond the defensive line
        // when the ball has already been played past it.
        float highestDefenderProgress = float.MinValue;
        float secondHighestDefenderProgress = float.MinValue;
        if (opponents != null)
        {
            foreach (Transform defender in opponents)
            {
                // The offside line must be built from defenders who can
                // actually participate in this match, not stale roster entries.
                if (!IsActiveOpponent(defender)) continue;
                float defenderProgress = defender.position.x * attack;
                if (defenderProgress > highestDefenderProgress)
                {
                    secondHighestDefenderProgress = highestDefenderProgress;
                    highestDefenderProgress = defenderProgress;
                }
                else if (defenderProgress > secondHighestDefenderProgress)
                {
                    secondHighestDefenderProgress = defenderProgress;
                }
            }
        }

        if (secondHighestDefenderProgress > float.MinValue * 0.5f)
        {
            float onsideLimit = Mathf.Max(ballPos.x * attack, secondHighestDefenderProgress) - 0.75f;
            float runProgress = runX * attack;
            if (runProgress > onsideLimit)
                runX = onsideLimit * attack;
        }

        // Avoid entering the six-yard area too early; leave room for a cut-back or pass.
        float safeGoalLimit = goalX - attack * 7.5f;
        if ((runX - safeGoalLimit) * attack > 0f)
            runX = safeGoalLimit;

        float laneSign = Mathf.Sign(formationPosition.z == 0f
            ? (number % 2 == 0 ? 1f : -1f)
            : formationPosition.z);
        float laneOffset;
        if (centralForward)
        {
            // Keep the main striker between the posts, adjusting slightly toward
            // the ball so a low cross or cut-back has a central target.
            laneOffset = Mathf.Clamp(ballPos.z * 0.18f, -2.4f, 2.4f);
        }
        else if (wideRunner)
        {
            // Wingers narrow their starting lane on arrival instead of occupying
            // the same central channel as the striker.
            laneOffset = Mathf.Clamp(formationPosition.z * 0.52f, -11f, 11f);
        }
        else
        {
            // Midfield support stays just outside the main finishing lane.
            laneOffset = laneSign * (number % 3 == 0 ? 4.0f : 2.2f);
        }
        float runZ = Mathf.Lerp(transform.position.z, laneOffset, 0.42f);

        // If a defender occupies the running lane, bend the run toward the clearer side.
        if (opponents != null)
        {
            float bestClearance = -1f;
            float bestZ = runZ;
            for (int side = -1; side <= 1; side++)
            {
                float candidateZ = Mathf.Clamp(runZ + side * 3.8f, -27f, 27f);
                Vector3 candidate = new Vector3(runX, 0.9f, candidateZ);
                float nearestDefender = 30f;
                foreach (Transform defender in opponents)
                {
                    // Lane clearance must use the same live-match defender set
                    // as the offside-line calculation above.
                    if (!IsActiveOpponent(defender)) continue;
                    Vector3 offset = defender.position - candidate;
                    offset.y = 0f;
                    nearestDefender = Mathf.Min(nearestDefender, offset.magnitude);
                }
                float clearance = nearestDefender - Mathf.Abs(candidateZ - laneOffset) * 0.22f;
                if (clearance > bestClearance)
                {
                    bestClearance = clearance;
                    bestZ = candidateZ;
                }
            }
            runZ = bestZ;
        }

        return new Vector3(Mathf.Clamp(runX, -48f, 48f), 0.9f, Mathf.Clamp(runZ, -27f, 27f));
    }

    float GetNearestTeamBallDistance(Transform[] team, Vector3 ballPos)
    {
        if (match == null || team == null || team.Length == 0 ||
            (team != match.home && team != match.away))
            return float.MaxValue;
        bool expectedHome = team == match.home;
        float nearest = float.MaxValue;
        foreach (Transform player in team)
        {
            if (player == null || !player.gameObject.activeInHierarchy) continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != match ||
                !agent.isActiveAndEnabled || agent.IsSentOff ||
                agent.IsRecoveringBalance || agent.home != expectedHome ||
                match.IsOffsideCandidate(agent)) continue;
            Vector3 offset = player.position - ballPos;
            offset.y = 0f;
            float distance = offset.magnitude;
            if (distance < nearest) nearest = distance;
        }
        return nearest;
    }

    bool TryGetAerialReceptionTarget(out Vector3 receptionTarget)
    {
        receptionTarget = Vector3.zero;
        if (match == null || match.ball == null ||
            !isActiveAndEnabled || !gameObject.activeInHierarchy || sentOff ||
            IsBalanceRecovering() || match.IsOffsideCandidate(this))
            return false;
        Vector3 ballPosition = match.ball.position;
        Vector3 ballVelocity = match.ball.velocity;
        if (ballPosition.y < 1.8f || ballPosition.y > 8.5f ||
            ballVelocity.sqrMagnitude < 1.0f)
            return false;

        // Estimate when the descending cross reaches a controllable heading height.
        float discriminant = ballVelocity.y * ballVelocity.y +
            19.6f * (ballPosition.y - 1.75f);
        if (discriminant < 0f) return false;
        float flightTime = (ballVelocity.y + Mathf.Sqrt(discriminant)) / 9.8f;
        if (flightTime < 0.12f || flightTime > 1.85f) return false;

        Vector3 landingPoint = ballPosition + ballVelocity * flightTime;
        landingPoint.y = 0.9f;
        if (Mathf.Abs(landingPoint.x) > 49.5f || Mathf.Abs(landingPoint.z) > 32.5f)
            return false;

        Transform[] teammates = home ? match.home : match.away;
        if (teammates == null) return false;
        Transform bestPlayer = null;
        float bestScore = float.MaxValue;
        float attack = AttackDirection;
        // Opponent spacing at the shared drop point is identical for every
        // candidate receiver, so evaluate it once rather than rescanning the
        // opposing roster for each teammate.
        float nearestOpponentAtDrop = GetNearestOpponentDistance(
            home ? match.away : match.home, landingPoint);
        float spacePenalty = Mathf.Clamp(2.4f - nearestOpponentAtDrop, 0f, 2.4f) * 0.32f;

        foreach (Transform teammate in teammates)
        {
            if (teammate == null) continue;
            FootballerAgent agent = teammate.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != match ||
                !agent.isActiveAndEnabled || !teammate.gameObject.activeInHierarchy ||
                agent.IsSentOff || agent.IsRecoveringBalance ||
                agent.home != home || agent.IsGoalkeeper ||
                match.IsOffsideCandidate(agent)) continue;

            Vector3 offset = landingPoint - teammate.position;
            offset.y = 0f;
            float distance = offset.magnitude;
            // Match MoveAI's pace tier using the player's distance to the ball,
            // not the distance to the landing point. The two can differ greatly on
            // a high cross, so using the latter can promise an unreachable sprint.
            Vector3 ballOffset = ballPosition - teammate.position;
            ballOffset.y = 0f;
            float estimatedPace = speed * (ballOffset.magnitude < 12f ? 0.9f : 0.68f);

            // Include only velocity already carrying the receiver toward the drop
            // point, then account for the same acceleration envelope used by MoveAI.
            // This avoids assigning an aerial run to a player whose current momentum
            // points away from the ball or whose remaining flight time is too short.
            Vector3 currentVelocity = Vector3.ProjectOnPlane(
                agent.planarMoveVelocity, Vector3.up);
            float velocityTowardDrop = Mathf.Clamp(
                Vector3.Dot(currentVelocity, offset.normalized), 0f, estimatedPace);
            const float receptionAcceleration = 10.5f;
            float timeToTopSpeed = (estimatedPace - velocityTowardDrop) /
                receptionAcceleration;
            float acceleratedReach;
            if (flightTime <= timeToTopSpeed)
            {
                acceleratedReach = velocityTowardDrop * flightTime +
                    0.5f * receptionAcceleration * flightTime * flightTime;
            }
            else
            {
                float accelerationDistance = velocityTowardDrop * timeToTopSpeed +
                    0.5f * receptionAcceleration * timeToTopSpeed * timeToTopSpeed;
                acceleratedReach = accelerationDistance +
                    estimatedPace * (flightTime - timeToTopSpeed);
            }
            float reachableDistance = Mathf.Min(18f, acceleratedReach + 1.0f);
            if (distance > reachableDistance) continue;

            float forwardPosition = (teammate.position.x - ballPosition.x) * attack;

            // Prefer a receiver who can meet the ball with a little space,
            // rather than sending every teammate into the same crowded drop zone.
            float rolePenalty = 0f;
            if (agent.IsForward || agent.IsAttackingMidfielder)
                rolePenalty = -0.28f;
            else if (agent.IsHoldingMidfielder)
                rolePenalty = 0.18f;

            float score = distance - Mathf.Clamp(forwardPosition, -4f, 8f) * 0.12f +
                spacePenalty + rolePenalty;
            if (score < bestScore)
            {
                bestScore = score;
                bestPlayer = teammate;
            }
        }

        if (bestPlayer != transform) return false;
        receptionTarget = landingPoint;
        receptionTarget.x -= attack * 0.35f;
        return true;
    }

    void TryAIPlayBall()
    {
        // AI ball actions are valid only for a live, non-controlled participant
        // during open play; do not rely solely on the caller's Update guards.
        if (sentOff || !isActiveAndEnabled || !gameObject.activeInHierarchy ||
            match == null || match.ball == null || match.IsMatchEnded ||
            match.IsRestarting || match.IsKickoffPending || match.IsSetPiecePending ||
            IsBalanceRecovering() || match.IsOffsideCandidate(this) ||
            match.IsControlled(this))
            return;

        // Home is the user's team. No home player may autonomously release the
        // ball: the user selects the carrier and chooses pass or shot. Keep the
        // explicit team guard as well as the controlled-player guard so a future
        // control-routing change cannot turn a home player into an AI kicker.
        if (home) return;
        if (IsGoalkeeper || match.IsBallContactPending || Time.time < nextAITouchTime) return;
        Vector3 toBall = match.ball.position - transform.position;
        Vector3 flatToBall = toBall;
        flatToBall.y = 0f;
        Vector3 reboundAttackTarget;
        bool selectedForKeeperRebound = match.TryGetGoalkeeperReboundAttackTarget(
            this, match.ball.position, out reboundAttackTarget);

        // Contest a reachable aerial ball when this player is the closest teammate.
        // Players are kinematic in this prototype, so the ball receives the heading impulse
        // while the optional Header animation supplies the visible jump/contact pose.
        bool aerialBall = match.ball.position.y > 1.25f && match.ball.position.y < 3.65f;
        bool descendingOrLow = match.ball.velocity.y < 1.5f || match.ball.position.y < 2.05f;
        if (aerialBall && descendingOrLow && flatToBall.magnitude < 1.85f &&
            toBall.y > -0.25f && match.IsNearestTeammate(this))
        {
            float aerialAttack = AttackDirection;
            Vector3 headerDirection = new Vector3(aerialAttack, 0.18f,
                Mathf.Clamp((match.ball.position.z - transform.position.z) * 0.12f, -0.32f, 0.32f)).normalized;
            Vector3 headerImpulse = headerDirection * 8.2f + Vector3.up * 1.1f;
            match.PlayHeaderContactAction(this, headerImpulse, 0.95f);
            nextAITouchTime = Time.time + 1.05f;
            return;
        }

        // During a fresh goalkeeper parry, the designated rebound runner keeps
        // contact priority even if another teammate is marginally closer to the
        // ball's instantaneous position than to the shared predicted drop point.
        if (toBall.magnitude > 1.65f ||
            (!selectedForKeeperRebound && !match.IsNearestTeammate(this))) return;
        float attack = AttackDirection;

        float distanceToGoal = Mathf.Abs((attack * 52.5f) - transform.position.x);
        Transform[] opponents = home ? match.away : match.home;
        float nearestPressure = GetNearestOpponentDistance(opponents, transform.position);
        Transform receiver = FindAdvancedTeammate(attack);
        bool inShootingRange = distanceToGoal < 27f;
        bool clearShotLane = inShootingRange && IsShootingLaneClear(attack, opponents);
        bool reboundSecondTouch = selectedForKeeperRebound;
        bool goodReboundShotAngle = Mathf.Abs(transform.position.z) < 14f;

        // A selected rebound runner may shoot a little earlier than in settled
        // possession, but only with a clear lane, a central enough angle and
        // enough separation to complete the contact animation safely.
        bool shouldShootRebound = reboundSecondTouch && goodReboundShotAngle &&
            distanceToGoal < 19f && nearestPressure > 1.35f && clearShotLane;
        bool shouldShootNormally = !reboundSecondTouch && clearShotLane &&
            (distanceToGoal < 17f || nearestPressure > 2.2f);
        if (shouldShootRebound || shouldShootNormally)
        {
            Vector3 goal = new Vector3(attack * 52.5f, 0f,
                Mathf.Clamp(-transform.position.z * 0.34f, -3.1f, 3.1f));
            Vector3 shotDirection = goal - transform.position;
            shotDirection.y = 0f;
            if (shotDirection.sqrMagnitude < 0.01f) shotDirection = new Vector3(attack, 0f, 0f);
            Vector3 shotImpulse = shotDirection.normalized * (distanceToGoal < 14f ? 21f : 19f) +
                Vector3.up * (distanceToGoal < 14f ? 2.7f : 3.1f);
            match.PlayBallContactAction(this, "Shoot", shotImpulse, true, false, 1.0f);
            nextAITouchTime = Time.time + 1.25f;
            return;
        }

        // If a teammate has a cleaner forward option, release the ball rather than force a shot.
        if (receiver != null && (nearestPressure < 3.8f || !inShootingRange || !clearShotLane))
        {
            Vector3 passDirection = receiver.position - transform.position;
            passDirection.y = 0f;
            if (passDirection.sqrMagnitude > 0.01f)
            {
                Vector3 passImpulse = passDirection.normalized * 11.8f + Vector3.up * 1.25f;
                match.PlayBallContactAction(this, "Pass", passImpulse, false, false, 1.0f);
                nextAITouchTime = Time.time + 1.1f;
                return;
            }
        }

        // Keep possession through a purposeful dribble if the forward lane is blocked.
        if (nearestPressure < 5.2f && TryAIDribble(attack)) return;

        // Do not manufacture a blind forward pass when no receiver or dribble lane
        // is available. The old fallback launched the ball on every failed decision,
        // making possession look like an unsolicited pass. Re-evaluate shortly and
        // let the carrier retain the ball until a deliberate option opens.
        nextAITouchTime = Time.time + 0.35f;
    }
    float GetNearestOpponentDistance(Transform[] opponents, Vector3 position)
    {
        if (opponents == null) return 20f;
        float nearest = float.MaxValue;
        foreach (Transform opponent in opponents)
        {
            if (!IsActiveOpponent(opponent)) continue;
            FootballerAgent opponentAgent = opponent.GetComponent<FootballerAgent>();
            // A recovering defender is still physically on the pitch, but cannot
            // contest the drop point. Do not let that temporary lock make an
            // aerial reception appear more crowded than it is.
            if (opponentAgent == null || opponentAgent.IsRecoveringBalance)
                continue;
            Vector3 offset = opponent.position - position;
            offset.y = 0f;
            nearest = Mathf.Min(nearest, offset.magnitude);
        }
        return nearest;
    }

    bool IsShootingLaneClear(float attack, Transform[] opponents)
    {
        if (opponents == null) return true;
        Vector3 goal = new Vector3(attack * 52.5f, 0f, 0f);
        Vector3 origin = transform.position;
        Vector3 direction = goal - origin;
        direction.y = 0f;
        float distance = direction.magnitude;
        if (distance < 0.01f) return true;
        direction /= distance;

        foreach (Transform defender in opponents)
        {
            if (!IsActiveOpponent(defender)) continue;
            Vector3 offset = defender.position - origin;
            offset.y = 0f;
            float alongShot = Vector3.Dot(offset, direction);
            if (alongShot < 0.8f || alongShot > distance - 1.2f) continue;
            float lateralDistance = (offset - direction * alongShot).magnitude;
            if (lateralDistance < 1.85f) return false;
        }
        return true;
    }

    bool TryAIDribble(float attack)
    {
        if (match == null || match.ball == null || match.ball.position.y > 1.15f)
            return false;

        Transform[] opponents = home ? match.away : match.home;
        if (opponents == null) return false;

        float nearestPressure = float.MaxValue;
        foreach (Transform defender in opponents)
        {
            // Only a defender able to compete should trigger the close-pressure
            // dribble response; the later lane scan still respects physical bodies.
            if (!IsTacticallyAvailableOpponent(defender)) continue;
            Vector3 offset = defender.position - transform.position;
            offset.y = 0f;
            float distance = offset.magnitude;
            if (distance < nearestPressure) nearestPressure = distance;
        }
        if (nearestPressure > 5.2f) return false;

        Vector3 bestDirection = new Vector3(attack, 0f, 0f);
        float bestScore = float.NegativeInfinity;
        for (int laneIndex = 0; laneIndex < AIDribbleLaneOffsets.Length; laneIndex++)
        {
            Vector2 laneOffset = AIDribbleLaneOffsets[laneIndex];
            Vector3 lane = new Vector3(
                laneOffset.x * attack, 0f, laneOffset.y).normalized;
            float clearance = 7f;
            float forwardProgress = lane.x * attack;
            foreach (Transform defender in opponents)
            {
                // Use the same live-opponent filter as the pressure scan above.
                // Inactive, disabled, sent-off or stale players must not make a
                // dribbling lane look blocked when they cannot defend this match.
                if (!IsActiveOpponent(defender)) continue;
                Vector3 relative = defender.position - transform.position;
                relative.y = 0f;
                float along = Vector3.Dot(relative, lane);
                if (along < -0.5f || along > 6.5f) continue;
                float sideDistance = (relative - lane * along).magnitude;
                float influence = Mathf.Clamp01((6.5f - along) / 6.5f);
                clearance = Mathf.Min(clearance, sideDistance + (1f - influence) * 1.4f);
            }

            // Favor space and forward movement; strongly penalize a lane aimed at a defender.
            float score = Mathf.Min(clearance, 5f) * 1.15f + forwardProgress * 1.35f;
            if (score > bestScore)
            {
                bestScore = score;
                bestDirection = lane;
            }
        }

        // Measure against this team's attacking goal; away players attack -X.
        float goalDistance = Mathf.Abs((attack * 52.5f) - transform.position.x);
        float touchSpeed = goalDistance < 18f ? 3.0f : 4.1f;
        Vector3 desiredBallPoint = transform.position + bestDirection * 1.2f;
        Vector3 correction = desiredBallPoint - match.ball.position;
        correction.y = 0f;
        Vector3 targetVelocity = bestDirection * touchSpeed + correction * 1.8f;
        targetVelocity = Vector3.ClampMagnitude(targetVelocity, 5.2f);

        Face(bestDirection);
        if (!match.PlayDribbleContactAction(this, targetVelocity, 0.72f, 0.95f, false))
            return false;

        nextAITouchTime = Time.time + 0.72f;
        return true;
    }

    bool TryGetGoalkeeperCrossInterceptionTarget(
        Vector3 ballPosition, Vector3 ballVelocity,
        out Vector3 interceptionTarget, out float timeToIntercept)
    {
        interceptionTarget = Vector3.zero;
        timeToIntercept = 0f;
        if (!IsGoalkeeper || match == null || match.ball == null ||
            !isActiveAndEnabled || !gameObject.activeInHierarchy ||
            sentOff || IsBalanceRecovering() ||
            float.IsNaN(ballPosition.x) || float.IsInfinity(ballPosition.x) ||
            float.IsNaN(ballPosition.y) || float.IsInfinity(ballPosition.y) ||
            float.IsNaN(ballPosition.z) || float.IsInfinity(ballPosition.z) ||
            float.IsNaN(ballVelocity.x) || float.IsInfinity(ballVelocity.x) ||
            float.IsNaN(ballVelocity.y) || float.IsInfinity(ballVelocity.y) ||
            float.IsNaN(ballVelocity.z) || float.IsInfinity(ballVelocity.z))
            return false;

        // Only claim a descending delivery travelling into the central six-yard area.
        if (ballPosition.y < 1.9f || ballPosition.y > 8.5f ||
            ballVelocity.y >= 1.1f ||
            ballVelocity.x * -AttackDirection <= 0.35f)
            return false;

        const float catchHeight = 1.65f;
        float discriminant = ballVelocity.y * ballVelocity.y +
            19.6f * (ballPosition.y - catchHeight);
        if (discriminant < 0f) return false;
        float flightTime = (ballVelocity.y + Mathf.Sqrt(discriminant)) / 9.8f;
        if (flightTime < 0.12f || flightTime > 1.85f) return false;

        Vector3 predicted = ballPosition + ballVelocity * flightTime;
        float ownGoalX = -AttackDirection * 49.2f;
        float goalDepth = (predicted.x - ownGoalX) * AttackDirection;
        if (goalDepth < 1.0f || goalDepth > 8.5f ||
            Mathf.Abs(predicted.z) > 3.65f)
            return false;

        Vector3 planarOffset = predicted - transform.position;
        planarOffset.y = 0f;
        float reachableDistance = Mathf.Min(11.5f, 1.25f + 5.2f * flightTime);
        if (planarOffset.magnitude > reachableDistance)
            return false;

        interceptionTarget = predicted;
        timeToIntercept = flightTime;
        return true;
    }

    void BeginGoalkeeperDive(float predictedCrossingZ, float timeToGoal, bool lowSave)
    {
        if (!IsGoalkeeper)
            return;

        float reachScale = lowSave ? 0.98f : 0.82f;
        float lateralLimit = lowSave ? 1.55f : 1.3f;
        float lateralOffset = Mathf.Clamp(
            (predictedCrossingZ - transform.position.z) * reachScale,
            -lateralLimit, lateralLimit);
        float attackDirection = AttackDirection;
        float forwardLunge = lowSave ? 0.22f : 0.12f;

        goalkeeperDiveStartPosition = transform.position;
        goalkeeperDiveTargetPosition = goalkeeperDiveStartPosition +
            new Vector3(-attackDirection * forwardLunge, 0f, lateralOffset);
        goalkeeperDiveTargetPosition.z = Mathf.Clamp(goalkeeperDiveTargetPosition.z, -3.25f, 3.25f);
        goalkeeperDiveStartTime = Time.time;
        goalkeeperDiveDuration = lowSave
            ? Mathf.Clamp(0.34f + timeToGoal * 0.22f, 0.38f, 0.54f)
            : Mathf.Clamp(0.24f + timeToGoal * 0.18f, 0.28f, 0.42f);
        goalkeeperDiveActive = true;
        planarMoveVelocity = Vector3.zero;
    }

    void UpdateGoalkeeperDive()
    {
        if (!goalkeeperDiveActive)
            return;

        float progress = Mathf.Clamp01(
            (Time.time - goalkeeperDiveStartTime) / Mathf.Max(0.01f, goalkeeperDiveDuration));
        float easedProgress = 1f - Mathf.Pow(1f - progress, 3f);

        // This is a short gameplay root translation, not an animation root-motion
        // curve. The Generic skeleton stays untouched while the authored save pose
        // drives the torso, arms, and legs.
        transform.position = Vector3.Lerp(
            goalkeeperDiveStartPosition, goalkeeperDiveTargetPosition, easedProgress);

        // Preserve the same dive trajectory while resolving overlaps with nearby players.
        Vector3 positionBeforeContact = transform.position;
        ClampPitch();
        Vector3 contactCorrection = transform.position - positionBeforeContact;
        goalkeeperDiveStartPosition += contactCorrection;
        goalkeeperDiveTargetPosition += contactCorrection;
        goalkeeperDiveTargetPosition.z = Mathf.Clamp(
            goalkeeperDiveTargetPosition.z, -3.25f, 3.25f);

        if (animationDriver != null)
            animationDriver.SetLocomotion(0f, false);

        if (progress >= 1f)
        {
            goalkeeperDiveActive = false;
            planarMoveVelocity = Vector3.zero;
        }
    }

    bool RegisterGoalkeeperActionCooldown(bool contactHandled, float cooldown)
    {
        if (!contactHandled)
            return false;

        nextAITouchTime = Time.time + Mathf.Max(0f, cooldown);
        return true;
    }

    void TryGoalkeeperSave()
    {
        if (match.IsBallContactPending || Time.time < nextAITouchTime) return;

        Vector3 ballPosition = match.ball.position;
        Vector3 ballVelocity = match.ball.velocity;
        float ownX = -AttackDirection * 49.2f;
        bool defendingRightGoal = AttackDirection < 0f;

        // A keeper has priority on a reachable central cross once it enters
        // catching range; defenders retain the separate post and box-cover lanes.
        Vector3 crossInterceptionTarget;
        float crossInterceptionTime;
        if (TryGetGoalkeeperCrossInterceptionTarget(
                ballPosition, ballVelocity,
                out crossInterceptionTarget, out crossInterceptionTime) &&
            crossInterceptionTime <= 0.58f &&
            ballPosition.y >= 0.75f && ballPosition.y <= 2.75f &&
            ballVelocity.magnitude <= 16f)
        {
            Vector3 keeperToCross = ballPosition - transform.position;
            keeperToCross.y = 0f;
            if (keeperToCross.magnitude <= 2.05f)
            {
                Vector3 crossClearance = new Vector3(
                    AttackDirection, 0.24f,
                    Mathf.Abs(ballPosition.z) < 1.5f
                        ? AttackDirection * 0.72f
                        : -Mathf.Sign(ballPosition.z) * 0.58f).normalized * 8.2f;
                bool crossCatchAnimationStarted;
                bool crossCatchHandled = match.TryPlayGoalkeeperContactAction(
                    this, "Catch", crossClearance, 0.82f, 0.80f, 1f,
                    out crossCatchAnimationStarted);
                if (RegisterGoalkeeperActionCooldown(crossCatchHandled, 1.55f))
                    return;
            }
        }

        // Secure a slow rebound or loose ball near the keeper before an attacker
        // can take a second touch. The ball is attached only at the Catch event.
        Vector3 looseBallOffset = ballPosition - transform.position;
        looseBallOffset.y = 0f;
        bool inKeeperZone = defendingRightGoal ? ballPosition.x > 38f : ballPosition.x < -38f;
        if (inKeeperZone && ballPosition.y < 1.25f && ballVelocity.magnitude < 3.8f &&
            looseBallOffset.magnitude < 2.0f)
        {
            Transform[] opponents = home ? match.away : match.home;
            float nearestAttacker = float.MaxValue;
            if (opponents != null)
            {
                foreach (Transform opponent in opponents)
                {
                    // A keeper's catch decision must use only live opponents owned
                    // by this match; stale roster transforms or non-player objects
                    // must not falsely block a safe collection.
                    // A recovering attacker cannot contest a loose-ball catch;
                    // do not force an unnecessary keeper clearance because of them.
                    if (!IsTacticallyAvailableOpponent(opponent)) continue;
                    Vector3 offset = opponent.position - ballPosition;
                    offset.y = 0f;
                    nearestAttacker = Mathf.Min(nearestAttacker, offset.magnitude);
                }
            }

            if (nearestAttacker > 1.15f)
            {
                Vector3 safeRelease = new Vector3(AttackDirection, 0.22f,
                    Mathf.Abs(ballPosition.z) < 2f ? 0.72f : -Mathf.Sign(ballPosition.z) * 0.65f).normalized;
                bool looseCatchAnimationStarted;
                bool looseCatchHandled = match.TryPlayGoalkeeperContactAction(
                    this, "Catch", safeRelease * 7.2f, 0.82f, 0.80f, 1f,
                    out looseCatchAnimationStarted);
                RegisterGoalkeeperActionCooldown(looseCatchHandled, 1.55f);
                return;
            }
        }

        bool movingTowardGoal = defendingRightGoal ? ballVelocity.x > 0.35f : ballVelocity.x < -0.35f;
        bool beforeGoalTrigger = defendingRightGoal ? ballPosition.x < 51.45f : ballPosition.x > -51.45f;
        if (!movingTowardGoal || !beforeGoalTrigger || ballPosition.y > 5.2f)
            return;

        // Predict the ball's position when it reaches the goalkeeper's line.
        float timeToGoal = (ownX - ballPosition.x) / ballVelocity.x;
        if (timeToGoal <= 0f || timeToGoal > 1.05f) return;

        float predictedCrossingZ = ballPosition.z + ballVelocity.z * timeToGoal;
        float predictedCrossingY = ballPosition.y + ballVelocity.y * timeToGoal -
            4.9f * timeToGoal * timeToGoal;

        // Ignore shots outside the posts or clearly above the crossbar/below the ground.
        if (Mathf.Abs(predictedCrossingZ) > 3.45f ||
            predictedCrossingY < 0.12f || predictedCrossingY > 2.75f)
            return;

        Vector3 keeperToBall = ballPosition - transform.position;
        keeperToBall.y = 0f;
        float lateralReach = Mathf.Abs(predictedCrossingZ - transform.position.z);
        float shotSpeed = ballVelocity.magnitude;
        // A keeper should not teleport into an unreachable save. The available
        // lateral reach grows with flight time, with only a small allowance for
        // very fast shots that need an earlier explosive movement.
        float reactionReach = 1.05f +
            Mathf.Clamp(timeToGoal, 0f, 0.9f) * 2.15f +
            Mathf.Clamp((shotSpeed - 10f) * 0.035f, 0f, 0.25f);
        if (keeperToBall.magnitude > 3.8f || lateralReach > reactionReach + 0.55f)
            return;

        // A clean catch requires both a reachable chest-height ball and a
        // moderate approach speed. Faster shots continue into the save/parry path.
        bool catchableAerial = ballPosition.y > 0.75f && ballPosition.y < 2.25f &&
            ballVelocity.magnitude < 13.5f && keeperToBall.magnitude < 1.85f &&
            lateralReach < 1.15f;
        if (catchableAerial)
        {
            Vector3 catchClearance = new Vector3(AttackDirection, 0.24f,
                Mathf.Abs(ballPosition.z) < 2f ? (AttackDirection * 0.68f) :
                -Mathf.Sign(ballPosition.z) * 0.55f).normalized * 7.8f;
            bool aerialCatchAnimationStarted;
            bool aerialCatchHandled = match.TryPlayGoalkeeperContactAction(
                this, "Catch", catchClearance, 0.82f, 0.80f, 1f,
                out aerialCatchAnimationStarted);
            RegisterGoalkeeperActionCooldown(aerialCatchHandled, 1.55f);
            return;
        }

        // Choose a dive side from the projected shot, not a random coin flip.
        float side;
        if (Mathf.Abs(predictedCrossingZ - transform.position.z) > 0.35f)
            side = Mathf.Sign(predictedCrossingZ - transform.position.z);
        else if (Mathf.Abs(ballVelocity.z) > 0.35f)
            side = Mathf.Sign(ballVelocity.z);
        else
            side = transform.position.z >= 0f ? -1f : 1f;

        bool centralSave = Mathf.Abs(predictedCrossingZ - transform.position.z) < 0.55f &&
            Mathf.Abs(ballVelocity.z) < 0.55f;
        bool lowSave = predictedCrossingY < 0.82f;
        Vector3 clearance = new Vector3(AttackDirection,
            predictedCrossingY > 1.75f ? 0.32f : (lowSave ? 0.10f : 0.16f),
            side * (lowSave ? 0.30f : 0.42f)).normalized;
        float towardViewRight = (predictedCrossingZ - transform.position.z) * (-AttackDirection);
        string saveAction = lowSave
            ? (centralSave ? "SaveLowCenter" : (towardViewRight < 0f ? "SaveLowLeft" : "SaveLowRight"))
            : (centralSave ? "SaveCenter" : (towardViewRight < 0f ? "SaveLeft" : "SaveRight"));

        // Faster shots are parried with more authority; slower efforts are
        // redirected with less power to avoid unrealistic rebounds.
        float parryPower = Mathf.Lerp(7.6f, 10.5f,
            Mathf.InverseLerp(5f, 24f, shotSpeed));
        bool saveAnimationStarted;
        bool saveContactHandled = match.TryPlayGoalkeeperContactAction(
            this, saveAction, clearance * parryPower, 0f, 0.75f, timeToGoal,
            out saveAnimationStarted);
        RegisterGoalkeeperActionCooldown(saveContactHandled, 1.0f);
        if (saveAnimationStarted)
            BeginGoalkeeperDive(predictedCrossingZ, timeToGoal, lowSave);
    }
    bool IsEligiblePassReceiver(FootballerAgent passer, Transform candidateTransform)
    {
        if (passer == null || candidateTransform == null || candidateTransform == passer.transform)
            return false;
        FootballerAgent candidate = candidateTransform.GetComponent<FootballerAgent>();
        return candidate != null && candidate.match == passer.match &&
            candidate.home == passer.home && candidate.isActiveAndEnabled &&
            candidate.gameObject.activeInHierarchy && !candidate.IsSentOff;
    }

    bool IsEligiblePassOpponent(FootballerAgent passer, Transform candidateTransform)
    {
        if (passer == null || candidateTransform == null)
            return false;
        FootballerAgent candidate = candidateTransform.GetComponent<FootballerAgent>();
        return candidate != null && candidate.match == passer.match &&
            candidate.home != passer.home && candidate.isActiveAndEnabled &&
            candidate.gameObject.activeInHierarchy && !candidate.IsSentOff;
    }

    Transform FindAdvancedTeammate(float attack)
    {
        Transform best = null;
        float bestScore = float.MaxValue;
        Transform[] team = home ? match.home : match.away;
        if (team == null) return null;
        foreach (Transform mate in team)
        {
            if (!IsEligiblePassReceiver(this, mate)) continue;
            float progress = (mate.position.x - transform.position.x) * attack;
            if (progress < 1.5f) continue;
            Vector3 mateOffset = mate.position - transform.position;
            mateOffset.y = 0f;
            float distance = mateOffset.magnitude;
            float pressure = 0f;
            Transform[] opponents = home ? match.away : match.home;
            if (opponents != null)
            {
                foreach (Transform opponent in opponents)
                {
                    if (!IsEligiblePassOpponent(this, opponent)) continue;
                    Vector3 defenderOffset = opponent.position - mate.position;
                    defenderOffset.y = 0f;
                    float defenderDistance = defenderOffset.magnitude;
                    if (defenderDistance < 4.5f) pressure += (4.5f - defenderDistance) * 1.6f;
                }
            }
            float score = distance - progress * .22f + pressure;
            if (score < bestScore) { bestScore = score; best = mate; }
        }
        return best;
    }
    Vector3 GetCollisionAvoidance()
    {
        if (match == null) return Vector3.zero;
        Vector3 force = Vector3.zero;
        int count = 0;
        AccumulateAvoidance(match.home, ref force, ref count);
        AccumulateAvoidance(match.away, ref force, ref count);
        if (count == 0) return Vector3.zero;
        return Vector3.ClampMagnitude(force / count, 1.5f);
    }

    void AccumulateAvoidance(Transform[] players, ref Vector3 force, ref int count)
    {
        if (match == null || players == null) return;
        bool expectedHome = players == match.home;
        foreach (Transform other in players)
        {
            if (other == null || other == transform ||
                !other.gameObject.activeInHierarchy) continue;
            FootballerAgent otherAgent = other.GetComponent<FootballerAgent>();
            if (otherAgent == null || otherAgent.match != match ||
                otherAgent.home != expectedHome || !otherAgent.isActiveAndEnabled ||
                otherAgent.IsSentOff) continue;
            Vector3 offset = transform.position - other.position;
            offset.y = 0f;
            float distance = offset.magnitude;
            const float desiredSpacing = 1.15f;
            if (distance < .01f || distance >= desiredSpacing) continue;
            float strength = (desiredSpacing - distance) / desiredSpacing;
            force += offset.normalized * strength;
            count++;
        }
    }

    void Face(Vector3 dir)
    {
        dir.y = 0;
        if (dir.sqrMagnitude > .001f)
        {
            Quaternion desiredRotation = Quaternion.LookRotation(dir);
            float turnRate = Mathf.Lerp(420f, 620f,
                Mathf.Clamp01(planarMoveVelocity.magnitude / Mathf.Max(speed * 1.45f, 0.1f)));
            transform.rotation = Quaternion.RotateTowards(transform.rotation, desiredRotation,
                turnRate * Time.deltaTime);
        }
    }
    void ClampPitch()
    {
        Vector3 p = transform.position;
        // A corrupted player root must not feed NaN/Infinity into the next
        // movement, marking, collision, or animation update. Prefer this
        // player's captured formation slot; use the pitch origin only when
        // no valid formation position was captured.
        if (float.IsNaN(p.x) || float.IsInfinity(p.x) ||
            float.IsNaN(p.y) || float.IsInfinity(p.y) ||
            float.IsNaN(p.z) || float.IsInfinity(p.z))
        {
            Vector3 fallback = formationCaptured ? formationPosition : Vector3.zero;
            if (float.IsNaN(fallback.x) || float.IsInfinity(fallback.x) ||
                float.IsNaN(fallback.y) || float.IsInfinity(fallback.y) ||
                float.IsNaN(fallback.z) || float.IsInfinity(fallback.z))
                fallback = Vector3.zero;
            p = fallback;
            planarMoveVelocity = Vector3.zero;
            slideTackleActive = false;
            goalkeeperDiveActive = false;
        }
        p.x = Mathf.Clamp(p.x, -51, 51);
        p.y = .9f;
        p.z = Mathf.Clamp(p.z, -33, 33);
        transform.position = p;

        // Position recovery alone is insufficient if rotation or residual
        // momentum is corrupted: LookRotation, steering and animation can
        // still propagate non-finite values on the next frame.
        Quaternion currentRotation = transform.rotation;
        bool invalidRotation = float.IsNaN(currentRotation.x) || float.IsInfinity(currentRotation.x) ||
            float.IsNaN(currentRotation.y) || float.IsInfinity(currentRotation.y) ||
            float.IsNaN(currentRotation.z) || float.IsInfinity(currentRotation.z) ||
            float.IsNaN(currentRotation.w) || float.IsInfinity(currentRotation.w) ||
            currentRotation.x * currentRotation.x + currentRotation.y * currentRotation.y +
            currentRotation.z * currentRotation.z + currentRotation.w * currentRotation.w < 0.0001f;
        if (invalidRotation)
        {
            Quaternion fallbackRotation = formationCaptured ? formationRotation : Quaternion.identity;
            bool invalidFallback = float.IsNaN(fallbackRotation.x) || float.IsInfinity(fallbackRotation.x) ||
                float.IsNaN(fallbackRotation.y) || float.IsInfinity(fallbackRotation.y) ||
                float.IsNaN(fallbackRotation.z) || float.IsInfinity(fallbackRotation.z) ||
                float.IsNaN(fallbackRotation.w) || float.IsInfinity(fallbackRotation.w) ||
                fallbackRotation.x * fallbackRotation.x + fallbackRotation.y * fallbackRotation.y +
                fallbackRotation.z * fallbackRotation.z + fallbackRotation.w * fallbackRotation.w < 0.0001f;
            transform.rotation = invalidFallback ? Quaternion.identity : fallbackRotation;
        }
        if (float.IsNaN(planarMoveVelocity.x) || float.IsInfinity(planarMoveVelocity.x) ||
            float.IsNaN(planarMoveVelocity.y) || float.IsInfinity(planarMoveVelocity.y) ||
            float.IsNaN(planarMoveVelocity.z) || float.IsInfinity(planarMoveVelocity.z))
            planarMoveVelocity = Vector3.zero;
    }
}