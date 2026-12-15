using UnityEngine;

// Drives common locomotion parameters when the imported character has a configured Animator Controller.
// It safely does nothing when the GLB has no controller or matching parameters.
[DisallowMultipleComponent]
public sealed class FootballerAnimationDriver : MonoBehaviour
{
    Animator animator;
    int speedHash, sprintHash, movingHash;
    bool hasSpeed, hasSprint, hasMoving;
    bool initialized;
    System.Collections.Generic.HashSet<int> actionTriggers = new System.Collections.Generic.HashSet<int>();

    void Awake()
    {
        animator = GetComponent<Animator>();
        if (animator == null) animator = GetComponentInChildren<Animator>(true);
        if (animator == null || animator.runtimeAnimatorController == null) return;

        foreach (AnimatorControllerParameter parameter in animator.parameters)
        {
            if (parameter.type == AnimatorControllerParameterType.Trigger && parameter.name.EndsWith("Trigger"))
                actionTriggers.Add(Animator.StringToHash(parameter.name));
            if (parameter.type == AnimatorControllerParameterType.Float &&
                (parameter.name == "Speed" || parameter.name == "MoveSpeed" || parameter.name == "Velocity"))
            {
                speedHash = Animator.StringToHash(parameter.name);
                hasSpeed = true;
            }
            else if (parameter.type == AnimatorControllerParameterType.Bool &&
                (parameter.name == "Sprint" || parameter.name == "IsRunning" || parameter.name == "Run"))
            {
                sprintHash = Animator.StringToHash(parameter.name);
                hasSprint = true;
            }
            else if (parameter.type == AnimatorControllerParameterType.Bool &&
                (parameter.name == "Moving" || parameter.name == "IsMoving"))
            {
                movingHash = Animator.StringToHash(parameter.name);
                hasMoving = true;
            }
        }
        initialized = true;
    }

    public void PlayAction(string action)
    {
        if (!initialized || animator == null || string.IsNullOrEmpty(action)) return;
        int hash = Animator.StringToHash(action + "Trigger");
        if (actionTriggers.Contains(hash)) animator.SetTrigger(hash);
    }

    public void SetLocomotion(float normalizedSpeed, bool sprinting)
    {
        if (!initialized || animator == null || !animator.isActiveAndEnabled) return;
        float speed = Mathf.Clamp01(normalizedSpeed);
        if (hasSpeed) animator.SetFloat(speedHash, speed, .12f, Time.deltaTime);
        if (hasSprint) animator.SetBool(sprintHash, sprinting && speed > .05f);
        if (hasMoving) animator.SetBool(movingHash, speed > .05f);
    }
}
