using System.IO;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

public static class BeALegendCharacterSetup
{
    private const string ModelPath = "Assets/Art/Characters/Sports_Male_01_animations.glb";
    private const string OutputFolder = "Assets/Resources/Players";
    private const string OutputPath = OutputFolder + "/BeALegendPlayer.prefab";
    private const string ControllerPath = OutputFolder + "/BeALegend.controller";

    private static AnimatorController BuildLocomotionController()
    {
        Object[] assets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        AnimationClip idle = FindClip(assets, "idle", "stand");
        AnimationClip walk = FindClip(assets, "walk");
        AnimationClip run = FindClip(assets, "run", "jog");
        if (idle == null || walk == null || run == null)
        {
            Debug.LogWarning("[Be A Legend] Automatic locomotion controller skipped. Required idle, walk and run/jog clips were not all found. Use Audit GLB Character to inspect clip names.");
            return null;
        }

        if (AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath) != null)
            AssetDatabase.DeleteAsset(ControllerPath);

        AnimatorController controller = AnimatorController.CreateAnimatorControllerAtPath(ControllerPath);
        controller.AddParameter("Speed", AnimatorControllerParameterType.Float);
        controller.AddParameter("Sprint", AnimatorControllerParameterType.Bool);
        controller.AddParameter("Moving", AnimatorControllerParameterType.Bool);

        AnimatorStateMachine machine = controller.layers[0].stateMachine;
        BlendTree blend = new BlendTree();
        blend.name = "Locomotion";
        blend.blendType = BlendTreeType.Simple1D;
        blend.blendParameter = "Speed";
        blend.useAutomaticThresholds = false;
        AssetDatabase.AddObjectToAsset(blend, controller);
        blend.AddChild(idle, 0f);
        blend.AddChild(walk, .45f);
        blend.AddChild(run, 1f);

        AnimatorState locomotion = machine.AddState("Locomotion");
        locomotion.motion = blend;
        machine.defaultState = locomotion;

        AddActionState(machine, locomotion, assets, controller, "Shoot", "shoot", "kick");
        AddActionState(machine, locomotion, assets, controller, "Pass", "pass", "short pass");
        AddActionState(machine, locomotion, assets, controller, "Tackle", "tackle", "slide");
        AddActionState(machine, locomotion, assets, controller, "Dribble", "dribble", "skill");
        AddActionState(machine, locomotion, assets, controller, "Save", "save", "dive", "goalkeeper");
        AddActionState(machine, locomotion, assets, controller, "SaveLeft", "save left", "dive left", "left dive");
        AddActionState(machine, locomotion, assets, controller, "SaveRight", "save right", "dive right", "right dive");
        AddActionState(machine, locomotion, assets, controller, "SaveCenter", "save center", "central save", "block");
        AddActionState(machine, locomotion, assets, controller, "Catch", "catch", "claim", "hold ball");
        AddActionState(machine, locomotion, assets, controller, "Header", "header", "heading", "head");

        // These three triggers are required by FootballerAgent's duel recovery logic.
        AddActionState(machine, locomotion, assets, controller, "Stumble",
            "stumble", "stagger", "trip");
        AddActionState(machine, locomotion, assets, controller, "Fall",
            "fall", "knockdown", "knock down");
        AddActionState(machine, locomotion, assets, controller, "GetUp",
            "get up", "getup", "stand up", "recover");

        EditorUtility.SetDirty(controller);
        AssetDatabase.SaveAssets();
        Debug.Log("[Be A Legend] Locomotion controller created: " + idle.name + ", " + walk.name + ", " + run.name);
        return controller;
    }

    private static void AddActionState(AnimatorStateMachine machine, AnimatorState locomotion,
        Object[] assets, AnimatorController controller, string action, params string[] keywords)
    {
        AnimationClip clip = FindClip(assets, keywords);
        if (clip == null)
        {
            if (action == "Stumble" || action == "Fall" || action == "GetUp")
                Debug.LogWarning("[Be A Legend] Required recovery clip not matched for " + action +
                    ". Run Audit GLB Character and map the exact imported clip name.");
            return;
        }

        string parameter = action + "Trigger";
        controller.AddParameter(parameter, AnimatorControllerParameterType.Trigger);

        AnimatorState state = machine.AddState(action);
        state.motion = clip;

        AnimatorStateTransition enter = machine.AddAnyStateTransition(state);
        enter.hasExitTime = false;
        enter.duration = .08f;
        enter.AddCondition(AnimatorConditionMode.If, 0f, parameter);

        AnimatorStateTransition exit = state.AddTransition(locomotion);
        exit.hasExitTime = true;
        exit.exitTime = .92f;
        exit.duration = .12f;

        Debug.Log("[Be A Legend] Action animation added: " + action + " -> " + clip.name);
    }

    private static AnimationClip FindClip(Object[] assets, params string[] keywords)
    {
        foreach (Object asset in assets)
        {
            AnimationClip clip = asset as AnimationClip;
            if (clip == null || clip.name.StartsWith("__preview__")) continue;

            string clipName = clip.name.ToLowerInvariant();
            foreach (string keyword in keywords)
            {
                if (!string.IsNullOrEmpty(keyword) &&
                    clipName.Contains(keyword.ToLowerInvariant()))
                    return clip;
            }
        }
        return null;
    }

    [MenuItem("Be A Legend/Character Tools/Build Player Prefab")]
    public static void BuildPlayerPrefab()
    {
        GameObject source = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
        if (source == null)
        {
            Debug.LogError("[Be A Legend] Character model is not imported as a GameObject. Resolve GLB import errors first.");
            return;
        }

        GameObject instance = PrefabUtility.InstantiatePrefab(source) as GameObject;
        if (instance == null) instance = Object.Instantiate(source);
        instance.name = "BeALegendPlayer";

        Animator animator = instance.GetComponent<Animator>();
        if (animator == null) animator = instance.GetComponentInChildren<Animator>(true);
        if (animator == null)
        {
            animator = instance.AddComponent<Animator>();
            foreach (Animator childAnimator in instance.GetComponentsInChildren<Animator>(true))
            {
                if (childAnimator.avatar != null && childAnimator.avatar.isValid)
                {
                    animator.avatar = childAnimator.avatar;
                    break;
                }
            }
        }

        if (animator.avatar == null || !animator.avatar.isValid)
        {
            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] No valid Avatar found. Do not build a runtime player prefab until the rig is configured.");
            return;
        }

        if (!animator.avatar.isHuman)
        {
            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] Avatar is valid but not Humanoid. Configure the rig as Humanoid before building the player prefab.");
            return;
        }

        // Gameplay movement owns the transform; animation must not move the player root.
        animator.applyRootMotion = false;
        animator.cullingMode = AnimatorCullingMode.AlwaysAnimate;
        animator.updateMode = AnimatorUpdateMode.Normal;

        Directory.CreateDirectory(OutputFolder);
        AnimatorController controller = BuildLocomotionController();
        if (controller != null) animator.runtimeAnimatorController = controller;

        PrefabUtility.SaveAsPrefabAsset(instance, OutputPath);
        Object.DestroyImmediate(instance);
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        Debug.Log("[Be A Legend] Player prefab created at " + OutputPath +
            ". Runtime bootstrap will use it automatically; otherwise it safely falls back to capsules.");
    }
}
