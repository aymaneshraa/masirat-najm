using UnityEngine;
using System;
using System.Collections.Generic;

// Safely maps imported GLB clips to gameplay actions and locomotion parameters.
[DisallowMultipleComponent]
public sealed class FootballerAnimationDriver : MonoBehaviour
{
    Animator animator;
    RuntimeAnimatorController cachedController;
    static readonly HashSet<string> loggedMissingActions =
        new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    int speedHash, sprintHash, movingHash;
    bool hasSpeed, hasSprint, hasMoving;
    bool initialized;
    float nextAnimatorSearchAt;
    readonly Dictionary<string, int> actionTriggers =
        new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

    float lastActionTime = -10f;
    int lastActionHash;
    float idleVariationTimer;
    bool nextIdleVariationIsTwo = true;

    void Awake()
    {
        animator = GetComponent<Animator>();
        if (animator == null) animator = GetComponentInChildren<Animator>(true);
        CacheAnimatorParameters();
    }

    void OnEnable()
    {
        lastActionTime = -10f;
        lastActionHash = 0;
        idleVariationTimer = 0f;
        nextIdleVariationIsTwo = true;
    }

    void CacheAnimatorParameters()
    {
        initialized = false;
        actionTriggers.Clear();
        hasSpeed = hasSprint = hasMoving = false;
        lastActionHash = 0;
        lastActionTime = -10f;
        cachedController = animator != null ? animator.runtimeAnimatorController : null;
        if (animator == null || cachedController == null) return;

        foreach (AnimatorControllerParameter parameter in animator.parameters)
        {
            string parameterName = parameter.name;
            if (parameter.type == AnimatorControllerParameterType.Trigger)
            {
                string actionName = parameterName;
                if (actionName.EndsWith("Trigger", StringComparison.OrdinalIgnoreCase))
                    actionName = actionName.Substring(0, actionName.Length - "Trigger".Length);
                else if (actionName.EndsWith("Action", StringComparison.OrdinalIgnoreCase))
                    actionName = actionName.Substring(0, actionName.Length - "Action".Length);

                if (!string.IsNullOrEmpty(actionName))
                    actionTriggers[actionName] = Animator.StringToHash(parameterName);
            }
            else if (parameter.type == AnimatorControllerParameterType.Float &&
                (parameterName == "Speed" || parameterName == "MoveSpeed" ||
                 parameterName == "Velocity" || parameterName == "LocomotionSpeed"))
            {
                speedHash = Animator.StringToHash(parameterName);
                hasSpeed = true;
            }
            else if (parameter.type == AnimatorControllerParameterType.Bool &&
                (parameterName == "Sprint" || parameterName == "IsRunning" ||
                 parameterName == "Run"))
            {
                sprintHash = Animator.StringToHash(parameterName);
                hasSprint = true;
            }
            else if (parameter.type == AnimatorControllerParameterType.Bool &&
                (parameterName == "Moving" || parameterName == "IsMoving"))
            {
                movingHash = Animator.StringToHash(parameterName);
                hasMoving = true;
            }
        }
        initialized = true;
    }

    public void PlayAction(string action)
    {
        TryPlayAction(action);
    }

    // Returns true only when a valid Animator trigger was accepted.
    // Callers can then safely wait for an AnimationEvent before applying physics.
    public bool TryPlayAction(string action)
    {
        if (!IsAnimatorReady() || string.IsNullOrEmpty(action)) return false;

        string actionKey = action.Trim();
        if (actionKey.Length == 0) return false;

        int triggerHash;
        if (!actionTriggers.TryGetValue(actionKey, out triggerHash))
        {
            // Gameplay events can request football-specific clips that are not in
            // the current source GLB. Report each missing action once per session
            // instead of silently hiding the missing asset or spamming every frame.
            if (loggedMissingActions.Add(actionKey))
            {
                Debug.LogWarning(
                    "[Be A Legend] No Animator trigger/clip is available for action '" +
                    actionKey + "'. Gameplay logic remains active; no unrelated animation will be substituted.",
                    this);
            }
            return false;
        }

        // Avoid restarting the same action every frame and clear competing requests.
        if (lastActionHash == triggerHash && Time.time - lastActionTime < 0.16f)
            return false;

        foreach (int otherTrigger in actionTriggers.Values)
            if (otherTrigger != triggerHash) animator.ResetTrigger(otherTrigger);

        animator.ResetTrigger(triggerHash);
        animator.SetTrigger(triggerHash);
        lastActionHash = triggerHash;
        lastActionTime = Time.time;
        return true;
    }

    public void ResetForNewMatch()
    {
        lastActionTime = -10f;
        lastActionHash = 0;
        idleVariationTimer = 0f;
        nextIdleVariationIsTwo = true;

        if (animator == null || animator.runtimeAnimatorController == null)
            return;

        // Rebuild the cache first: if a runtime controller was replaced since
        // Awake, the old trigger hashes do not describe the active controller.
        if (!initialized || animator.runtimeAnimatorController != cachedController)
            CacheAnimatorParameters();

        if (!initialized) return;

        // Reset triggers discovered on the currently assigned controller, not
        // the stale trigger list from a previous controller instance.
        foreach (int triggerHash in actionTriggers.Values)
            animator.ResetTrigger(triggerHash);

        if (hasSpeed) animator.SetFloat(speedHash, 0f);
        if (hasSprint) animator.SetBool(sprintHash, false);
        if (hasMoving) animator.SetBool(movingHash, false);
    }

    public void ClearPendingActions()
    {
        // Full time and match teardown must not leave an unconsumed action
        // trigger that can fire after the gameplay state has become terminal.
        lastActionHash = 0;
        lastActionTime = Time.time;
        idleVariationTimer = 0f;

        if (!IsAnimatorReady())
            return;

        foreach (int triggerHash in actionTriggers.Values)
            animator.ResetTrigger(triggerHash);

        if (hasSpeed) animator.SetFloat(speedHash, 0f);
        if (hasSprint) animator.SetBool(sprintHash, false);
        if (hasMoving) animator.SetBool(movingHash, false);
    }

    public void SetLocomotion(float normalizedSpeed, bool sprinting)
    {
        if (!IsAnimatorReady()) return;

        float speed = Mathf.Clamp01(normalizedSpeed);
        if (speed < 0.035f) speed = 0f;

        if (hasSpeed) animator.SetFloat(speedHash, speed, 0.14f, Time.deltaTime);
        if (hasSprint) animator.SetBool(sprintHash, sprinting && speed > 0.08f);
        if (hasMoving) animator.SetBool(movingHash, speed > 0.05f);

        // Cycle through the two genuine idle variations while the player is still.
        // Wait after any action so a celebration or gameplay animation is not interrupted.
        if (speed > 0.06f)
        {
            idleVariationTimer = 0f;
        }
        else if (Time.time - lastActionTime > 2.25f)
        {
            idleVariationTimer += Time.deltaTime;
            if (idleVariationTimer >= 8f)
            {
                PlayAction(nextIdleVariationIsTwo ? "IdleVariant2" : "IdleVariant3");
                nextIdleVariationIsTwo = !nextIdleVariationIsTwo;
                idleVariationTimer = 0f;
            }
        }
    }

    bool IsAnimatorReady()
    {
        // Runtime model swaps can destroy the old Animator while this driver
        // remains on the footballer root. Reacquire the replacement instead of
        // permanently disabling locomotion and action playback.
        if (animator == null)
        {
            if (Time.unscaledTime < nextAnimatorSearchAt)
                return false;

            nextAnimatorSearchAt = Time.unscaledTime + 0.5f;
            animator = GetComponent<Animator>();
            if (animator == null)
                animator = GetComponentInChildren<Animator>(true);

            if (animator == null)
            {
                initialized = false;
                cachedController = null;
                actionTriggers.Clear();
                hasSpeed = hasSprint = hasMoving = false;
                return false;
            }

            CacheAnimatorParameters();
        }

        if (!animator.isActiveAndEnabled) return false;

        // A prefab or runtime setup may assign/replace its controller after Awake.
        // Rebuild the parameter cache only when the controller reference changes.
        if (animator.runtimeAnimatorController != cachedController)
            CacheAnimatorParameters();

        return initialized && animator.runtimeAnimatorController != null;
    }
}
