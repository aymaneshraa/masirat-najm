using UnityEngine;
using System;
using System.Collections.Generic;

// Safely maps imported GLB clips to gameplay actions and locomotion parameters.
[DisallowMultipleComponent]
public sealed class FootballerAnimationDriver : MonoBehaviour
{
    Animator animator;
    int speedHash, sprintHash, movingHash;
    bool hasSpeed, hasSprint, hasMoving;
    bool initialized;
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
        if (animator == null || animator.runtimeAnimatorController == null) return;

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
        if (!IsAnimatorReady() || string.IsNullOrEmpty(action)) return;

        int triggerHash;
        if (!actionTriggers.TryGetValue(action, out triggerHash)) return;

        // Avoid restarting the same action every frame and clear competing requests.
        if (lastActionHash == triggerHash && Time.time - lastActionTime < 0.16f)
            return;

        foreach (int otherTrigger in actionTriggers.Values)
            if (otherTrigger != triggerHash) animator.ResetTrigger(otherTrigger);

        animator.ResetTrigger(triggerHash);
        animator.SetTrigger(triggerHash);
        lastActionHash = triggerHash;
        lastActionTime = Time.time;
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
        return initialized && animator != null && animator.isActiveAndEnabled &&
            animator.runtimeAnimatorController != null;
    }
}
