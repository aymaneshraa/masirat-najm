using System.Collections.Generic;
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
    private const int ExpectedBonesPerSkin = 80;
    private const int ExpectedFingerBonesPerHand = 15;

    private static readonly string[] RequiredAnimationNames =
    {
        "idle", "idle_2", "idle_3", "walk", "run",
        "cheer", "clap", "dancing", "talk", "wave"
    };

    private static bool ValidateRequiredAnimationClips(
        GameObject root,
        out Dictionary<string, AnimationClip> requiredClips)
    {
        requiredClips = new Dictionary<string, AnimationClip>(System.StringComparer.OrdinalIgnoreCase);
        Object[] assets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        var missingClips = new List<string>();
        var invalidClips = new List<string>();

        foreach (string clipName in RequiredAnimationNames)
        {
            AnimationClip clip = FindExactClip(assets, clipName);
            if (clip == null)
            {
                missingClips.Add(clipName);
                continue;
            }

            if (clip.legacy || clip.length <= 0f)
            {
                invalidClips.Add(clipName + " (legacy=" + clip.legacy +
                    ", length=" + clip.length.ToString("F3") + "s)");
                continue;
            }

            EditorCurveBinding[] bindings = AnimationUtility.GetCurveBindings(clip);
            int transformBindings = 0;
            var missingPaths = new HashSet<string>();

            foreach (EditorCurveBinding binding in bindings)
            {
                if (binding.type != typeof(Transform))
                    continue;

                transformBindings++;
                Transform target = string.IsNullOrEmpty(binding.path)
                    ? root.transform
                    : root.transform.Find(binding.path);

                if (target == null)
                    missingPaths.Add(binding.path);
            }

            if (transformBindings == 0 || missingPaths.Count > 0)
            {
                invalidClips.Add(clipName + " (Transform bindings=" + transformBindings +
                    ", unresolved paths=" + missingPaths.Count + ")");
                foreach (string missingPath in missingPaths)
                    Debug.LogError("[Be A Legend] Clip '" + clipName +
                        "' references a Transform path absent from the source hierarchy: '" + missingPath + "'.", root);
                continue;
            }

            requiredClips.Add(clipName, clip);
        }

        if (missingClips.Count > 0 || invalidClips.Count > 0)
        {
            Debug.LogError("[Be A Legend] Player prefab build stopped. All 10 original GLB clips must exist by their exact names, be non-Legacy Mecanim-compatible clips, have valid lengths, and every Transform curve path must resolve. Missing: " +
                (missingClips.Count == 0 ? "none" : string.Join(", ", missingClips.ToArray())) +
                ". Invalid: " + (invalidClips.Count == 0 ? "none" : string.Join(", ", invalidClips.ToArray())) +
                ". Check glTFast import settings and the GLB Inspector report.", root);
            return false;
        }

        Debug.Log("[Be A Legend] Required source animations validated: 10/10 non-Legacy clips with resolvable Transform paths.", root);
        return true;
    }

    private static AnimationClip FindExactClip(Object[] assets, string clipName)
    {
        foreach (Object asset in assets)
        {
            AnimationClip clip = asset as AnimationClip;
            if (clip == null || clip.name.StartsWith("__preview__"))
                continue;

            if (string.Equals(clip.name.Trim(), clipName, System.StringComparison.OrdinalIgnoreCase))
                return clip;
        }
        return null;
    }

    private static AnimatorController BuildLocomotionController(
        Dictionary<string, AnimationClip> requiredClips)
    {
        Object[] assets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        AnimationClip idle = requiredClips["idle"];
        AnimationClip walk = requiredClips["walk"];
        AnimationClip run = requiredClips["run"];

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

        // All seven non-locomotion clips are mandatory parts of the original ten-clip set.
        AddActionState(machine, locomotion, controller, "IdleVariant2", requiredClips["idle_2"]);
        AddActionState(machine, locomotion, controller, "IdleVariant3", requiredClips["idle_3"]);
        AddActionState(machine, locomotion, controller, "Cheer", requiredClips["cheer"]);
        AddActionState(machine, locomotion, controller, "Clap", requiredClips["clap"]);
        AddActionState(machine, locomotion, controller, "Dance", requiredClips["dancing"]);
        AddActionState(machine, locomotion, controller, "Talk", requiredClips["talk"]);
        AddActionState(machine, locomotion, controller, "Wave", requiredClips["wave"]);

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
        Debug.Log("[Be A Legend] Animator Controller built from all 10 validated original GLB clips: idle, idle_2, idle_3, walk, run, cheer, clap, dancing, talk, wave.");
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
        AddActionState(machine, locomotion, controller, action, clip);
    }

    private static void AddActionState(
        AnimatorStateMachine machine,
        AnimatorState locomotion,
        AnimatorController controller,
        string action,
        AnimationClip clip)
    {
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

    private static bool ValidateSourceRig(GameObject root)
    {
        SkinnedMeshRenderer[] skins = root.GetComponentsInChildren<SkinnedMeshRenderer>(true);
        if (skins.Length == 0)
        {
            Debug.LogError("[Be A Legend] Source GLB has no SkinnedMeshRenderer; refusing to build a placeholder player prefab.");
            return false;
        }

        var hierarchy = new HashSet<Transform>(root.GetComponentsInChildren<Transform>(true));
        var allSkinBones = new HashSet<Transform>();
        var boneNames = new HashSet<string>(System.StringComparer.OrdinalIgnoreCase);
        var weightedFingerBones = new HashSet<string>(System.StringComparer.OrdinalIgnoreCase);
        HashSet<Transform> firstSkinBoneSet = null;

        int totalBoneReferences = 0;
        int invalidReferences = 0;
        int duplicateReferences = 0;
        int invalidRootBones = 0;
        int bindPoseMismatches = 0;
        int unexpectedSkinBoneCounts = 0;
        int skinSkeletonMismatches = 0;
        int invalidWeightIndices = 0;
        int invalidWeightSums = 0;
        int leftFingerWeightedVertices = 0;
        int rightFingerWeightedVertices = 0;

        for (int skinIndex = 0; skinIndex < skins.Length; skinIndex++)
        {
            SkinnedMeshRenderer skin = skins[skinIndex];
            if (skin.sharedMesh == null || skin.bones == null || skin.bones.Length == 0)
            {
                Debug.LogError("[Be A Legend] Invalid skin '" + skin.name + "': mesh or bone references are missing.");
                return false;
            }

            totalBoneReferences += skin.bones.Length;
            var skinBoneSet = new HashSet<Transform>();

            foreach (Transform bone in skin.bones)
            {
                if (bone == null || !hierarchy.Contains(bone))
                {
                    invalidReferences++;
                    continue;
                }

                if (!skinBoneSet.Add(bone))
                    duplicateReferences++;

                boneNames.Add(bone.name);
                allSkinBones.Add(bone);
            }

            if (skin.bones.Length != ExpectedBonesPerSkin ||
                skinBoneSet.Count != ExpectedBonesPerSkin)
            {
                unexpectedSkinBoneCounts++;
                Debug.LogError("[Be A Legend] Skin '" + skin.name + "' has " +
                    skin.bones.Length + " references and " + skinBoneSet.Count +
                    " unique valid bones; exactly " + ExpectedBonesPerSkin + " are required.");
            }

            if (skin.rootBone == null || !hierarchy.Contains(skin.rootBone))
            {
                invalidRootBones++;
                Debug.LogError("[Be A Legend] Skin '" + skin.name +
                    "' has a missing or external Root Bone.");
            }

            if (skin.sharedMesh.bindposes == null ||
                skin.sharedMesh.bindposes.Length != skin.bones.Length)
            {
                bindPoseMismatches++;
                Debug.LogError("[Be A Legend] Bind-pose count does not match bone count on skin '" + skin.name + "'.");
            }

            if (firstSkinBoneSet == null)
                firstSkinBoneSet = skinBoneSet;
            else if (!firstSkinBoneSet.SetEquals(skinBoneSet))
            {
                skinSkeletonMismatches++;
                Debug.LogError("[Be A Legend] Skin '" + skin.name +
                    "' does not reference the exact same Transform skeleton as the other source Skinned Meshes.");
            }

            // Validate the imported vertex-to-bone map, not just the existence of
            // finger transforms. This catches bad joint indices and broken weights
            // before a prefab can make stretched hands visible in gameplay.
            BoneWeight[] vertexWeights = skin.sharedMesh.boneWeights;
            if (vertexWeights == null || vertexWeights.Length != skin.sharedMesh.vertexCount)
            {
                Debug.LogError("[Be A Legend] Skin '" + skin.name +
                    "' has no readable per-vertex bone weights. Prefab creation stopped.");
                return false;
            }

            for (int vertex = 0; vertex < vertexWeights.Length; vertex++)
            {
                BoneWeight weight = vertexWeights[vertex];
                float sum = weight.weight0 + weight.weight1 + weight.weight2 + weight.weight3;
                if (sum <= 0.0001f || Mathf.Abs(sum - 1f) > 0.025f)
                    invalidWeightSums++;

                bool leftFingerVertex = false;
                bool rightFingerVertex = false;

                for (int slot = 0; slot < 4; slot++)
                {
                    float influence = GetBoneWeight(weight, slot);
                    if (influence <= 0.000001f)
                        continue;

                    int boneIndex = GetBoneIndex(weight, slot);
                    if (boneIndex < 0 || boneIndex >= skin.bones.Length)
                    {
                        invalidWeightIndices++;
                        continue;
                    }

                    Transform weightedBone = skin.bones[boneIndex];
                    if (weightedBone == null)
                    {
                        invalidWeightIndices++;
                        continue;
                    }

                    string weightedName = weightedBone.name;
                    if (weightedName.StartsWith("Bip01_L_Finger", System.StringComparison.OrdinalIgnoreCase))
                    {
                        weightedFingerBones.Add(weightedName);
                        leftFingerVertex = true;
                    }
                    else if (weightedName.StartsWith("Bip01_R_Finger", System.StringComparison.OrdinalIgnoreCase))
                    {
                        weightedFingerBones.Add(weightedName);
                        rightFingerVertex = true;
                    }
                }

                if (leftFingerVertex) leftFingerWeightedVertices++;
                if (rightFingerVertex) rightFingerWeightedVertices++;
            }
        }

        int leftHandFingerCount = CountBonePrefix(boneNames, "Bip01_L_Finger");
        int rightHandFingerCount = CountBonePrefix(boneNames, "Bip01_R_Finger");
        int leftWeightedFingerCount = CountBonePrefix(weightedFingerBones, "Bip01_L_Finger");
        int rightWeightedFingerCount = CountBonePrefix(weightedFingerBones, "Bip01_R_Finger");
        bool leftHand = boneNames.Contains("Bip01_L_Hand");
        bool rightHand = boneNames.Contains("Bip01_R_Hand");
        bool leftFingers = leftHandFingerCount == ExpectedFingerBonesPerHand;
        bool rightFingers = rightHandFingerCount == ExpectedFingerBonesPerHand;
        bool leftFingerWeights = leftWeightedFingerCount == ExpectedFingerBonesPerHand &&
                                 leftFingerWeightedVertices > 0;
        bool rightFingerWeights = rightWeightedFingerCount == ExpectedFingerBonesPerHand &&
                                  rightFingerWeightedVertices > 0;

        Debug.Log("[Be A Legend] Source GLB rig/skin check: skins=" + skins.Length +
                  ", unique skeleton transforms=" + allSkinBones.Count +
                  ", unique bone names=" + boneNames.Count +
                  ", bone references=" + totalBoneReferences +
                  ", hands L/R=" + leftHand + "/" + rightHand +
                  ", finger bones L/R=" + leftHandFingerCount + "/" + rightHandFingerCount +
                  ", weighted finger bones L/R=" + leftWeightedFingerCount + "/" + rightWeightedFingerCount +
                  ", weighted finger vertices L/R=" + leftFingerWeightedVertices + "/" + rightFingerWeightedVertices +
                  ", invalid references=" + invalidReferences +
                  ", duplicate references=" + duplicateReferences +
                  ", invalid Root Bones=" + invalidRootBones +
                  ", invalid weight indices=" + invalidWeightIndices +
                  ", invalid weight sums=" + invalidWeightSums +
                  ", unexpected per-skin bone counts=" + unexpectedSkinBoneCounts +
                  ", different skin skeletons=" + skinSkeletonMismatches +
                  ", bind-pose mismatches=" + bindPoseMismatches + ".");

        if (invalidReferences > 0 || duplicateReferences > 0 ||
            invalidRootBones > 0 || bindPoseMismatches > 0 ||
            invalidWeightIndices > 0 || invalidWeightSums > 0 ||
            unexpectedSkinBoneCounts > 0 || skinSkeletonMismatches > 0 ||
            allSkinBones.Count != ExpectedBonesPerSkin ||
            boneNames.Count != ExpectedBonesPerSkin ||
            !leftHand || !rightHand || !leftFingers || !rightFingers ||
            !leftFingerWeights || !rightFingerWeights)
        {
            Debug.LogError("[Be A Legend] Source GLB rig/skin validation failed. Every source Skinned Mesh must use the same complete 80-bone skeleton, with valid Root Bones, Bind Poses, and weighted finger chains. Prefab creation stopped.");
            return false;
        }

        return true;
    }

    private static int GetBoneIndex(BoneWeight weight, int slot)
    {
        switch (slot)
        {
            case 0: return weight.boneIndex0;
            case 1: return weight.boneIndex1;
            case 2: return weight.boneIndex2;
            default: return weight.boneIndex3;
        }
    }

    private static float GetBoneWeight(BoneWeight weight, int slot)
    {
        switch (slot)
        {
            case 0: return weight.weight0;
            case 1: return weight.weight1;
            case 2: return weight.weight2;
            default: return weight.weight3;
        }
    }

    private static int CountBonePrefix(HashSet<string> boneNames, string prefix)
    {
        int count = 0;
        foreach (string boneName in boneNames)
            if (boneName.StartsWith(prefix, System.StringComparison.OrdinalIgnoreCase))
                count++;
        return count;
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

        if (!ValidateSourceRig(instance))
        {
            Object.DestroyImmediate(instance);
            return;
        }

        Dictionary<string, AnimationClip> requiredClips;
        if (!ValidateRequiredAnimationClips(instance, out requiredClips))
        {
            Object.DestroyImmediate(instance);
            return;
        }

        // glTFast's Mecanim import creates an Animator on the imported scene root.
        Animator animator = instance.GetComponent<Animator>();
        if (animator == null) animator = instance.GetComponentInChildren<Animator>(true);
        if (animator == null) animator = instance.AddComponent<Animator>();

        // Keep this exact named-bone source on a Generic Avatar. A Humanoid Avatar
        // remaps proportions and finger chains and can make the fingers look stretched.
        // The source clips already target this hierarchy, so HumanPose retargeting is
        // intentionally not used for this character.
        // Always create the Generic Avatar from this exact instantiated hierarchy.
        // Do not reuse a previously imported avatar that might have been configured
        // for Humanoid retargeting or generated from a different hierarchy.
        Avatar genericAvatar = AvatarBuilder.BuildGenericAvatar(instance, string.Empty);
        if (genericAvatar == null || !genericAvatar.isValid || genericAvatar.isHuman)
        {
            if (genericAvatar != null)
                Object.DestroyImmediate(genericAvatar);

            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] Generic Avatar creation failed. The imported GLB hierarchy is not usable as a Generic rig.");
            return;
        }

        genericAvatar.name = "BeALegendAvatar";

        if (AssetDatabase.LoadAssetAtPath<Avatar>(AvatarPath) != null)
            AssetDatabase.DeleteAsset(AvatarPath);

        AssetDatabase.CreateAsset(genericAvatar, AvatarPath);
        animator.avatar = genericAvatar;

        if (animator.avatar == null || !animator.avatar.isValid || animator.avatar.isHuman)
        {
            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] A valid Generic Avatar is required; Humanoid Avatar assignment is blocked for this source GLB.");
            return;
        }

        animator.applyRootMotion = false;
        animator.cullingMode = AnimatorCullingMode.AlwaysAnimate;
        animator.updateMode = AnimatorUpdateMode.Normal;

        AnimatorController controller = BuildLocomotionController(requiredClips);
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

        Debug.Log("[Be A Legend] Player prefab created with the original Generic rig (no Humanoid retarget), both hand/finger chains validated, and GLB Mecanim animations at " + OutputPath);
    }
}
