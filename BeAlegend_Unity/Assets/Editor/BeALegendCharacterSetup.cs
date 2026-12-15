using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

public static class BeALegendCharacterSetup
{
    private const string ModelPath = "Assets/Art/Characters/Sports_Male_01_animations.glb";
    private const string OutputFolder = "Assets/Resources/Players";
    private const string OutputPath = OutputFolder + "/BeALegendPlayer.prefab";
    private const string ControllerPath = OutputFolder + "/BeALegend.controller";
    private const string AvatarPath = OutputFolder + "/BeALegendAvatar.asset";

    private static AnimatorController BuildLocomotionController()
    {
        Object[] assets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        AnimationClip idle = FindClip(assets, "idle", "stand");
        AnimationClip walk = FindClip(assets, "walk");
        AnimationClip run = FindClip(assets, "run", "jog");

        if (idle == null || walk == null || run == null)
        {
            Debug.LogError("[Be A Legend] Cannot build the controller. Required GLB clips not found: idle, walk, run. Select the GLB and check its import report.");
            return null;
        }

        if (AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath) != null)
            AssetDatabase.DeleteAsset(ControllerPath);

        AnimatorController controller = AnimatorController.CreateAnimatorControllerAtPath(ControllerPath);
        controller.AddParameter("Speed", AnimatorControllerParameterType.Float);
        controller.AddParameter("Sprint", AnimatorControllerParameterType.Bool);
        controller.AddParameter("Moving", AnimatorControllerParameterType.Bool);

        AnimatorStateMachine machine = controller.layers[0].stateMachine;
        BlendTree blend = new BlendTree
        {
            name = "Locomotion",
            blendType = BlendTreeType.Simple1D,
            blendParameter = "Speed",
            useAutomaticThresholds = false
        };
        AssetDatabase.AddObjectToAsset(blend, controller);
        blend.AddChild(idle, 0f);
        blend.AddChild(walk, 0.45f);
        blend.AddChild(run, 1f);

        AnimatorState locomotion = machine.AddState("Locomotion");
        locomotion.motion = blend;
        machine.defaultState = locomotion;

        // The three locomotion clips plus two genuine idle variations.
        AddActionState(machine, locomotion, assets, controller, "IdleVariant2", "idle_2");
        AddActionState(machine, locomotion, assets, controller, "IdleVariant3", "idle_3");

        // Actual non-locomotion clips found in Sports_Male_01_animations.glb.
        AddActionState(machine, locomotion, assets, controller, "Cheer", "cheer");
        AddActionState(machine, locomotion, assets, controller, "Clap", "clap");
        AddActionState(machine, locomotion, assets, controller, "Dance", "dancing");
        AddActionState(machine, locomotion, assets, controller, "Talk", "talk");
        AddActionState(machine, locomotion, assets, controller, "Wave", "wave");

        // Football actions are only added when a real matching source clip exists.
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

        // Keep these absent unless genuine recovery clips are added to the source GLB.
        AddActionState(machine, locomotion, assets, controller, "Stumble", "stumble", "stagger", "trip");
        AddActionState(machine, locomotion, assets, controller, "Fall", "fall", "knockdown", "knock down");
        AddActionState(machine, locomotion, assets, controller, "GetUp", "get up", "getup", "stand up", "recover");

        EditorUtility.SetDirty(controller);
        AssetDatabase.SaveAssets();
        Debug.Log("[Be A Legend] Animator Controller built from imported GLB clips: idle, idle_2, idle_3, walk, run, cheer, clap, dancing, talk, wave.");
        return controller;
    }

    private static void AddActionState(
        AnimatorStateMachine machine,
        AnimatorState locomotion,
        Object[] assets,
        AnimatorController controller,
        string action,
        params string[] keywords)
    {
        AnimationClip clip = FindClip(assets, keywords);
        if (clip == null)
        {
            Debug.LogWarning("[Be A Legend] No source animation clip for '" + action +
                "'. The trigger was not created; gameplay calls will safely do nothing until a real clip is added.");
            return;
        }

        string parameter = action + "Trigger";
        controller.AddParameter(parameter, AnimatorControllerParameterType.Trigger);

        AnimatorState state = machine.AddState(action);
        state.motion = clip;

        AnimatorStateTransition enter = machine.AddAnyStateTransition(state);
        enter.hasExitTime = false;
        enter.duration = 0.08f;
        enter.AddCondition(AnimatorConditionMode.If, 0f, parameter);

        AnimatorStateTransition exit = state.AddTransition(locomotion);
        exit.hasExitTime = true;
        exit.exitTime = 0.92f;
        exit.duration = 0.12f;

        Debug.Log("[Be A Legend] Animation mapped: " + action + " -> " + clip.name);
    }

    private static AnimationClip FindClip(Object[] assets, params string[] keywords)
    {
        // Prefer an exact clip-name match before checking descriptive aliases.
        foreach (Object asset in assets)
        {
            AnimationClip clip = asset as AnimationClip;
            if (clip == null || clip.name.StartsWith("__preview__")) continue;
            string candidate = clip.name.Trim();
            foreach (string keyword in keywords)
                if (string.Equals(candidate, keyword, System.StringComparison.OrdinalIgnoreCase))
                    return clip;
        }

        foreach (Object asset in assets)
        {
            AnimationClip clip = asset as AnimationClip;
            if (clip == null || clip.name.StartsWith("__preview__")) continue;
            string candidate = clip.name.ToLowerInvariant();
            foreach (string keyword in keywords)
                if (!string.IsNullOrEmpty(keyword) && candidate.Contains(keyword.ToLowerInvariant()))
                    return clip;
        }
        return null;
    }

    [MenuItem("Be A Legend/Character Tools/Build Player Prefab")]
    public static void BuildPlayerPrefab()
    {
        GameObject source = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
        if (source == null)
        {
            Debug.LogError("[Be A Legend] GLB root was not imported. Confirm glTFast is installed and resolve import errors first.");
            return;
        }

        if (!AssetDatabase.IsValidFolder("Assets/Resources"))
            AssetDatabase.CreateFolder("Assets", "Resources");
        if (!AssetDatabase.IsValidFolder(OutputFolder))
            AssetDatabase.CreateFolder("Assets/Resources", "Players");
        GameObject instance = PrefabUtility.InstantiatePrefab(source) as GameObject;
        if (instance == null) instance = Object.Instantiate(source);
        instance.name = "BeALegendPlayer";

        // glTFast's Mecanim import creates an Animator on the imported scene root.
        Animator animator = instance.GetComponent<Animator>();
        if (animator == null) animator = instance.GetComponentInChildren<Animator>(true);
        if (animator == null) animator = instance.AddComponent<Animator>();

        // This source is a named-bone GLB, not a preconfigured Humanoid model.
        // Build a Generic Avatar from its complete imported hierarchy instead of
        // rejecting it for not having a Humanoid Avatar.
        if (animator.avatar == null || !animator.avatar.isValid)
        {
            if (AssetDatabase.LoadAssetAtPath<Avatar>(AvatarPath) != null)
                AssetDatabase.DeleteAsset(AvatarPath);

            Avatar genericAvatar = AvatarBuilder.BuildGenericAvatar(instance, string.Empty);
            if (genericAvatar == null || !genericAvatar.isValid)
            {
                Object.DestroyImmediate(instance);
                Debug.LogError("[Be A Legend] Generic Avatar creation failed. The imported GLB hierarchy is not usable as an Animator rig.");
                return;
            }

            genericAvatar.name = "BeALegendAvatar";
            AssetDatabase.CreateAsset(genericAvatar, AvatarPath);
            animator.avatar = genericAvatar;
        }

        if (animator.avatar == null || !animator.avatar.isValid)
        {
            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] Animator Avatar is invalid; player prefab was not created.");
            return;
        }

        animator.applyRootMotion = false;
        animator.cullingMode = AnimatorCullingMode.AlwaysAnimate;
        animator.updateMode = AnimatorUpdateMode.Normal;

        AnimatorController controller = BuildLocomotionController();
        if (controller == null)
        {
            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] Player prefab was not saved because its required locomotion controller could not be built.");
            return;
        }

        animator.runtimeAnimatorController = controller;
        PrefabUtility.SaveAsPrefabAsset(instance, OutputPath);
        Object.DestroyImmediate(instance);
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        Debug.Log("[Be A Legend] Player prefab created with a valid Generic Avatar and GLB Mecanim animations at " + OutputPath);
    }
}
