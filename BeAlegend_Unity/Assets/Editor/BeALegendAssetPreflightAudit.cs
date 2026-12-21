#if UNITY_EDITOR
using System;
using System.Text;
using System.IO;
using System.Reflection;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;
using UnityEngine.SceneManagement;

// Read-only checks for generated Unity assets. This audit does not build or modify assets.
public static class BeALegendAssetPreflightAudit
{
    const string ModelPath = "Assets/Art/Characters/Sports_Male_01_animations.glb";
    const string PlayerPrefabPath = "Assets/Resources/Players/BeALegendPlayer.prefab";
    const string ControllerPath = "Assets/Resources/Players/BeALegend.controller";
    const string AvatarPath = "Assets/Resources/Players/BeALegendAvatar.asset";
    const string GeneratedActionFolder = "Assets/Resources/Players/GeneratedActions";
    const string MatchScenePath = "Assets/Scenes/BeALegendMatch.unity";

    static readonly string[] RequiredSourceAnimationNames =
    {
        "idle", "idle_2", "idle_3", "walk", "run",
        "cheer", "clap", "dancing", "talk", "wave"
    };

    static readonly string[] GeneratedActionNames =
    {
        "Shoot", "Pass", "ThrowIn", "Tackle", "Dribble", "Header", "Catch",
        "SaveCenter", "SaveLeft", "SaveRight", "SaveLowCenter", "SaveLowLeft",
        "SaveLowRight", "Stumble", "Fall", "GetUp"
    };

    static readonly string[] ActionTriggerNames =
    {
        "IdleVariant2", "IdleVariant3", "Cheer", "Clap", "Dance", "Talk", "Wave",
        "Shoot", "Pass", "ThrowIn", "Tackle", "Dribble", "Header", "Catch",
        "SaveCenter", "SaveLeft", "SaveRight", "SaveLowCenter", "SaveLowLeft",
        "SaveLowRight", "Stumble", "Fall", "GetUp"
    };

    [MenuItem("Be A Legend/Integration Tests/Run Asset Preflight")]
    public static void RunAssetPreflight()
    {
        StringBuilder report = new StringBuilder();
        int passed = 0;
        int failed = 0;
        report.AppendLine("=== BE A LEGEND READ-ONLY ASSET PREFLIGHT ===");

        RunCheck("Imported source model", AuditImportedSourceModel, report, ref passed, ref failed);
        RunCheck("Match scene registration", AuditMatchSceneRegistration, report, ref passed, ref failed);
        RunCheck("Imported source animation clips", AuditImportedSourceAnimationClips, report, ref passed, ref failed);
        RunCheck("Player prefab asset", AuditPlayerPrefabAsset, report, ref passed, ref failed);
        RunCheck("Animator controller and Generic Avatar", AuditAnimatorAssets, report, ref passed, ref failed);
        RunCheck("Generated action clips", AuditGeneratedActionClips, report, ref passed, ref failed);
        RunCheck("Animator parameter contract", AuditAnimatorParameterContract, report, ref passed, ref failed);
        RunCheck("Animator action state graph", AuditAnimatorActionStates, report, ref passed, ref failed);
        RunCheck("Locomotion BlendTree profile", AuditLocomotionBlendTree, report, ref passed, ref failed);
        RunCheck("Animator layer configuration", AuditAnimatorLayerConfiguration, report, ref passed, ref failed);
        RunCheck("Player prefab component integrity", AuditPlayerPrefabComponents, report, ref passed, ref failed);
        RunCheck("Player prefab materials", AuditPlayerPrefabMaterials, report, ref passed, ref failed);
        RunCheck("Player prefab skin and mesh integrity", AuditPlayerPrefabSkins, report, ref passed, ref failed);
        RunCheck("Player skin bone weights", AuditPlayerSkinBoneWeights, report, ref passed, ref failed);
        RunCheck("Player skinned-mesh bounds", AuditPlayerSkinnedMeshBounds, report, ref passed, ref failed);
        RunCheck("Generated AnimationEvent relay contract", AuditGeneratedAnimationEventContract, report, ref passed, ref failed);
        RunCheck("Generated action clip curve bindings", AuditGeneratedActionClipBindings, report, ref passed, ref failed);
        RunCheck("Recovery action event isolation", AuditRecoveryActionEventIsolation, report, ref passed, ref failed);
        RunCheck("Unity editor and package manifest", AuditProjectManifest, report, ref passed, ref failed);
        // NEXT PREFLIGHT CALLS

        report.AppendLine();
        report.AppendLine("ASSET PREFLIGHT RESULT: " +
            (failed == 0 ? "PASS" : "FAIL") +
            " | Passed=" + passed + " | Failed=" + failed);
        Debug.Log(report.ToString());
        if (failed > 0)
            Debug.LogError("[Be A Legend] Asset preflight found " + failed +
                " issue(s). Review the detailed report above.");
        else
            Debug.Log("[Be A Legend] Asset preflight passed all " + passed + " checks.");
    }

    static void RunCheck(
        string name,
        Func<string> audit,
        StringBuilder report,
        ref int passed,
        ref int failed)
    {
        try
        {
            string detail = audit();
            passed++;
            report.AppendLine("PASS | " + name + " | " + detail);
        }
        catch (Exception exception)
        {
            failed++;
            report.AppendLine("FAIL | " + name + " | " + exception.Message);
        }
    }

    static void Require(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }

    static string AuditImportedSourceModel()
    {
        GameObject model = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
        Require(model != null, "The imported GLB root could not be loaded at " + ModelPath + ".");
        SkinnedMeshRenderer[] skins = model.GetComponentsInChildren<SkinnedMeshRenderer>(true);
        Require(skins.Length > 0,
            "The source GLB must import at least one SkinnedMeshRenderer; found " + skins.Length + ".");
        return "Loaded " + model.name + " with " + skins.Length + " skinned mesh renderer(s).";
    }

    static string AuditMatchSceneRegistration()
    {
        SceneAsset scene = AssetDatabase.LoadAssetAtPath<SceneAsset>(MatchScenePath);
        Require(scene != null, "The generated match scene is missing: " + MatchScenePath + ".");

        EditorBuildSettingsScene[] buildScenes = EditorBuildSettings.scenes ??
            new EditorBuildSettingsScene[0];
        bool enabled = false;
        for (int i = 0; i < buildScenes.Length; i++)
        {
            if (buildScenes[i] != null &&
                string.Equals(buildScenes[i].path, MatchScenePath, StringComparison.Ordinal) &&
                buildScenes[i].enabled)
            {
                enabled = true;
                break;
            }
        }
        Require(enabled, "The match scene exists but is not enabled in Build Settings.");
        return "Match scene exists and is enabled in Build Settings.";
    }

    static string AuditPlayerPrefabAsset()
    {
        GameObject prefabAsset = AssetDatabase.LoadAssetAtPath<GameObject>(PlayerPrefabPath);
        Require(prefabAsset != null, "The generated player Prefab is missing or unreadable: " + PlayerPrefabPath + ".");

        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Unity could not load the generated player Prefab contents.");
            Require(contents.transform != null, "The generated player Prefab has no root Transform.");
            return "Loaded Prefab '" + contents.name + "' from " + PlayerPrefabPath + ".";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static string AuditAnimatorAssets()
    {
        AnimatorController controllerAsset =
            AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath);
        Avatar avatarAsset = AssetDatabase.LoadAssetAtPath<Avatar>(AvatarPath);
        Require(controllerAsset != null,
            "The generated Animator Controller is missing or unreadable: " + ControllerPath + ".");
        Require(avatarAsset != null && avatarAsset.isValid && !avatarAsset.isHuman,
            "The generated Avatar must exist, be valid, and use the Generic rig: " + AvatarPath + ".");

        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Could not reload the player Prefab to inspect its Animator.");
            Animator[] animators = contents.GetComponentsInChildren<Animator>(true);
            Require(animators.Length == 1,
                "The player Prefab must contain exactly one Animator; found " + animators.Length + ".");

            Animator animator = animators[0];
            Require(animator.runtimeAnimatorController == controllerAsset,
                "The Prefab Animator does not reference the generated BeALegend.controller asset.");
            Require(animator.avatar == avatarAsset && animator.avatar.isValid && !animator.avatar.isHuman,
                "The Prefab Animator must reference the saved valid Generic Avatar asset.");
            Require(!animator.applyRootMotion,
                "The player Animator must keep Apply Root Motion disabled because FootballerAgent owns gameplay movement.");
            return "One Animator references the generated Controller and Generic Avatar with root motion disabled.";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static string AuditGeneratedActionClips()
    {
        System.Collections.Generic.HashSet<AnimationClip> uniqueClips =
            new System.Collections.Generic.HashSet<AnimationClip>();
        for (int i = 0; i < GeneratedActionNames.Length; i++)
        {
            string actionName = GeneratedActionNames[i];
            string path = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
            AnimationClip clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(path);
            Require(clip != null, "Generated action clip is missing or unreadable: " + path + ".");
            Require(!clip.legacy && !float.IsNaN(clip.length) &&
                !float.IsInfinity(clip.length) && clip.length > 0f,
                "Generated action clip must be non-Legacy with a finite positive length: " + path + ".");
            Require(uniqueClips.Add(clip),
                "Two generated action paths resolve to the same AnimationClip asset: " + path + ".");
        }
        return "All " + uniqueClips.Count +
            " generated football and goalkeeper action clips are unique and have valid lengths.";
    }

    static string AuditAnimatorParameterContract()
    {
        AnimatorController controller =
            AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath);
        Require(controller != null, "The generated Animator Controller is unavailable.");

        AnimatorControllerParameter[] parameters = controller.parameters;
        for (int requiredIndex = 0; requiredIndex < 3; requiredIndex++)
        {
            string requiredName = requiredIndex == 0 ? "Speed" :
                requiredIndex == 1 ? "Sprint" : "Moving";
            AnimatorControllerParameterType requiredType = requiredIndex == 0
                ? AnimatorControllerParameterType.Float
                : AnimatorControllerParameterType.Bool;
            int matches = 0;
            for (int i = 0; i < parameters.Length; i++)
                if (parameters[i].name == requiredName && parameters[i].type == requiredType)
                    matches++;
            Require(matches == 1,
                "Expected exactly one " + requiredType + " locomotion parameter named " +
                requiredName + "; valid matches=" + matches + ".");
        }

        int validTriggers = 0;
        for (int requiredIndex = 0; requiredIndex < ActionTriggerNames.Length; requiredIndex++)
        {
            string requiredName = ActionTriggerNames[requiredIndex] + "Trigger";
            int matches = 0;
            for (int i = 0; i < parameters.Length; i++)
                if (parameters[i].name == requiredName &&
                    parameters[i].type == AnimatorControllerParameterType.Trigger)
                    matches++;
            Require(matches == 1,
                "Expected exactly one Trigger parameter named " + requiredName +
                "; valid matches=" + matches + ".");
            validTriggers++;
        }

        return "Speed/Sprint/Moving types are correct and all " +
            validTriggers + " action triggers are present exactly once.";
    }

    static string AuditAnimatorActionStates()
    {
        AnimatorController controller =
            AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath);
        Require(controller != null && controller.layers != null && controller.layers.Length > 0,
            "The Animator Controller must contain at least one layer.");

        AnimatorStateMachine machine = controller.layers[0].stateMachine;
        Require(machine != null, "The first Animator layer has no StateMachine.");
        AnimatorState locomotion = machine.defaultState;
        Require(locomotion != null && locomotion.name == "Locomotion" &&
            locomotion.motion is BlendTree,
            "The default Animator state must be the Locomotion BlendTree.");

        System.Collections.Generic.Dictionary<string, string> sourceActions =
            new System.Collections.Generic.Dictionary<string, string>
            {
                { "IdleVariant2", "idle_2" },
                { "IdleVariant3", "idle_3" },
                { "Cheer", "cheer" },
                { "Clap", "clap" },
                { "Dance", "dancing" },
                { "Talk", "talk" },
                { "Wave", "wave" }
            };

        ChildAnimatorState[] states = machine.states;
        int verifiedStates = 0;
        for (int actionIndex = 0; actionIndex < ActionTriggerNames.Length; actionIndex++)
        {
            string actionName = ActionTriggerNames[actionIndex];
            AnimationClip expectedClip = null;
            if (sourceActions.ContainsKey(actionName))
            {
                UnityEngine.Object[] sourceAssets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
                for (int assetIndex = 0; assetIndex < sourceAssets.Length; assetIndex++)
                {
                    AnimationClip candidate = sourceAssets[assetIndex] as AnimationClip;
                    if (candidate != null && string.Equals(candidate.name.Trim(),
                        sourceActions[actionName], StringComparison.OrdinalIgnoreCase))
                    {
                        expectedClip = candidate;
                        break;
                    }
                }
            }
            else
            {
                expectedClip = AssetDatabase.LoadAssetAtPath<AnimationClip>(
                    GeneratedActionFolder + "/" + actionName + "_Generic.anim");
            }
            Require(expectedClip != null,
                "The source or generated AnimationClip for action " + actionName + " is missing.");

            AnimatorState actionState = null;
            for (int stateIndex = 0; stateIndex < states.Length; stateIndex++)
                if (states[stateIndex].state != null &&
                    states[stateIndex].state.name == actionName)
                {
                    actionState = states[stateIndex].state;
                    break;
                }
            Require(actionState != null && actionState.motion == expectedClip,
                "Animator state " + actionName + " must play its matching clip asset.");

            bool hasEntry = false;
            AnimatorStateTransition[] entryTransitions = machine.anyStateTransitions;
            for (int transitionIndex = 0; transitionIndex < entryTransitions.Length; transitionIndex++)
            {
                AnimatorStateTransition transition = entryTransitions[transitionIndex];
                if (transition == null || transition.destinationState != actionState ||
                    transition.hasExitTime)
                    continue;

                AnimatorCondition[] conditions = transition.conditions;
                for (int conditionIndex = 0; conditionIndex < conditions.Length; conditionIndex++)
                    if (conditions[conditionIndex].parameter == actionName + "Trigger" &&
                        conditions[conditionIndex].mode == AnimatorConditionMode.If)
                        hasEntry = true;
            }
            Require(hasEntry,
                "Animator state " + actionName + " has no Any State entry driven by " +
                actionName + "Trigger.");

            bool returnsToLocomotion = false;
            AnimatorStateTransition[] exits = actionState.transitions;
            for (int transitionIndex = 0; transitionIndex < exits.Length; transitionIndex++)
            {
                AnimatorStateTransition transition = exits[transitionIndex];
                if (transition != null && transition.destinationState == locomotion &&
                    transition.hasExitTime && transition.exitTime >= 0.9f)
                    returnsToLocomotion = true;
            }
            Require(returnsToLocomotion,
                "Animator state " + actionName +
                " must return to Locomotion through an exit-time transition.");
            verifiedStates++;
        }

        return "Verified " + verifiedStates +
            " action states, matching motions, trigger entry transitions and timed returns.";
    }

    static string AuditPlayerPrefabComponents()
    {
        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Could not load player Prefab contents.");

            Transform[] hierarchy = contents.GetComponentsInChildren<Transform>(true);
            int missingScripts = 0;
            for (int i = 0; i < hierarchy.Length; i++)
                missingScripts += GameObjectUtility.GetMonoBehavioursWithMissingScriptCount(
                    hierarchy[i].gameObject);
            Require(missingScripts == 0,
                "The player Prefab hierarchy contains " + missingScripts +
                " missing MonoBehaviour script reference(s).");

            FootballerAgent agent = contents.GetComponent<FootballerAgent>();
            FootballerAnimationDriver driver =
                contents.GetComponent<FootballerAnimationDriver>();
            Rigidbody body = contents.GetComponent<Rigidbody>();
            Animator[] animators = contents.GetComponentsInChildren<Animator>(true);
            SkinnedMeshRenderer[] skins =
                contents.GetComponentsInChildren<SkinnedMeshRenderer>(true);

            Require(agent != null, "FootballerAgent must be attached to the Prefab root.");
            Require(driver != null, "FootballerAnimationDriver must be attached to the Prefab root.");
            Require(body != null, "A Rigidbody must be attached to the Prefab root.");
            Require(animators.Length == 1,
                "Expected exactly one Animator in the Prefab hierarchy; found " +
                animators.Length + ".");
            Require(skins.Length > 0,
                "The generated player Prefab must contain a SkinnedMeshRenderer; found none.");

            return "No missing scripts; root has FootballerAgent, AnimationDriver and Rigidbody; " +
                "Animator count=" + animators.Length + ", skinned renderers=" + skins.Length + ".";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static string AuditPlayerPrefabSkins()
    {
        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Could not load player Prefab contents.");

            Transform[] hierarchy = contents.GetComponentsInChildren<Transform>(true);
            System.Collections.Generic.HashSet<Transform> hierarchySet =
                new System.Collections.Generic.HashSet<Transform>(hierarchy);
            SkinnedMeshRenderer[] skins =
                contents.GetComponentsInChildren<SkinnedMeshRenderer>(true);
            Require(skins.Length > 0, "The Prefab contains no SkinnedMeshRenderer.");

            int inspectedVertices = 0;
            long inspectedIndices = 0;
            for (int skinIndex = 0; skinIndex < skins.Length; skinIndex++)
            {
                SkinnedMeshRenderer skin = skins[skinIndex];
                Require(skin != null && skin.sharedMesh != null,
                    "Skinned renderer " + skinIndex + " has no valid Mesh.");
                Require(skin.rootBone != null && hierarchySet.Contains(skin.rootBone),
                    "Skinned renderer " + skinIndex + " has a missing rootBone or one outside the Prefab.");

                Mesh mesh = skin.sharedMesh;
                Transform[] bones = skin.bones;
                Matrix4x4[] bindPoses = mesh.bindposes;
                Require(mesh.vertexCount > 0 && mesh.subMeshCount > 0,
                    "Skinned mesh '" + mesh.name + "' has no vertices or submeshes.");
                Require(bones != null && bones.Length > 0 && bindPoses != null &&
                    bones.Length == bindPoses.Length,
                    "Skinned mesh '" + mesh.name +
                    "' must have a non-empty bone list matching its bind-pose count.");

                System.Collections.Generic.HashSet<Transform> uniqueBones =
                    new System.Collections.Generic.HashSet<Transform>();
                for (int boneIndex = 0; boneIndex < bones.Length; boneIndex++)
                {
                    Require(bones[boneIndex] != null && hierarchySet.Contains(bones[boneIndex]),
                        "Skinned mesh '" + mesh.name + "' has a null or external bone at index " +
                        boneIndex + ".");
                    Require(uniqueBones.Add(bones[boneIndex]),
                        "Skinned mesh '" + mesh.name + "' repeats bone reference " +
                        bones[boneIndex].name + ".");
                }

                Vector3[] vertices = mesh.vertices;
                Require(vertices != null && vertices.Length == mesh.vertexCount,
                    "Mesh '" + mesh.name + "' vertex data length does not match vertexCount.");
                for (int vertexIndex = 0; vertexIndex < vertices.Length; vertexIndex++)
                {
                    Vector3 vertex = vertices[vertexIndex];
                    Require(!float.IsNaN(vertex.x) && !float.IsInfinity(vertex.x) &&
                        !float.IsNaN(vertex.y) && !float.IsInfinity(vertex.y) &&
                        !float.IsNaN(vertex.z) && !float.IsInfinity(vertex.z),
                        "Mesh '" + mesh.name + "' contains a non-finite vertex at index " +
                        vertexIndex + ".");
                }
                inspectedVertices += vertices.Length;

                long meshIndices = 0;
                for (int subMesh = 0; subMesh < mesh.subMeshCount; subMesh++)
                {
                    int[] indices = mesh.GetIndices(subMesh);
                    Require(indices != null && indices.Length > 0,
                        "Mesh '" + mesh.name + "' has an empty submesh at index " + subMesh + ".");
                    for (int index = 0; index < indices.Length; index++)
                        Require(indices[index] >= 0 && indices[index] < mesh.vertexCount,
                            "Mesh '" + mesh.name + "' has an out-of-range index in submesh " +
                            subMesh + ".");
                    meshIndices += indices.Length;
                }
                Require(meshIndices > 0, "Mesh '" + mesh.name + "' has no indices.");
                inspectedIndices += meshIndices;
            }

            return "Validated " + skins.Length + " skin(s), " + inspectedVertices +
                " finite vertices and " + inspectedIndices +
                " in-range mesh indices with unique in-hierarchy bone bindings.";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static string AuditGeneratedAnimationEventContract()
    {
        string[,] eventContracts =
        {
            { "Shoot", "OnFootballBallContact" },
            { "Pass", "OnFootballBallContact" },
            { "ThrowIn", "OnFootballThrowInContact" },
            { "Tackle", "OnFootballTackleContact" },
            { "Dribble", "OnFootballDribbleContact" },
            { "Header", "OnFootballHeaderContact" },
            { "Catch", "OnFootballKeeperContact" },
            { "SaveCenter", "OnFootballKeeperContact" },
            { "SaveLeft", "OnFootballKeeperContact" },
            { "SaveRight", "OnFootballKeeperContact" },
            { "SaveLowCenter", "OnFootballKeeperContact" },
            { "SaveLowLeft", "OnFootballKeeperContact" },
            { "SaveLowRight", "OnFootballKeeperContact" }
        };

        int verifiedEvents = 0;
        for (int contractIndex = 0; contractIndex < eventContracts.GetLength(0); contractIndex++)
        {
            string actionName = eventContracts[contractIndex, 0];
            string methodName = eventContracts[contractIndex, 1];
            string clipPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
            AnimationClip clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(clipPath);
            Require(clip != null, "AnimationEvent clip is missing: " + clipPath + ".");

            AnimationEvent[] events = AnimationUtility.GetAnimationEvents(clip);
            Require(events != null && events.Length == 1,
                "Clip " + actionName + " must contain exactly one AnimationEvent; found " +
                (events == null ? 0 : events.Length) + ".");
            AnimationEvent animationEvent = events[0];
            Require(animationEvent != null && animationEvent.functionName == methodName,
                "Clip " + actionName + " must call " + methodName +
                "; found " + (animationEvent == null ? "null" : animationEvent.functionName) + ".");
            Require(!float.IsNaN(animationEvent.time) &&
                !float.IsInfinity(animationEvent.time) &&
                animationEvent.time >= 0f && animationEvent.time <= clip.length,
                "Clip " + actionName + " has an AnimationEvent time outside its finite duration.");

            MethodInfo relayMethod = typeof(FootballerAnimationEventRelay).GetMethod(
                methodName, BindingFlags.Public | BindingFlags.Instance);
            Require(relayMethod != null && relayMethod.ReturnType == typeof(void) &&
                relayMethod.GetParameters().Length == 0,
                "FootballerAnimationEventRelay must expose public void " +
                methodName + "() for clip " + actionName + ".");
            verifiedEvents++;
        }

        return "Verified " + verifiedEvents +
            " AnimationEvents, finite event times and matching public Relay methods.";
    }

    static string AuditImportedSourceAnimationClips()
    {
        GameObject model = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
        Require(model != null, "The imported character model could not be loaded.");

        UnityEngine.Object[] assets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        int verified = 0;
        for (int requiredIndex = 0; requiredIndex < RequiredSourceAnimationNames.Length; requiredIndex++)
        {
            string requiredName = RequiredSourceAnimationNames[requiredIndex];
            AnimationClip found = null;
            int matches = 0;
            for (int assetIndex = 0; assetIndex < assets.Length; assetIndex++)
            {
                AnimationClip candidate = assets[assetIndex] as AnimationClip;
                if (candidate == null || candidate.name.StartsWith("__preview__"))
                    continue;
                if (!string.Equals(candidate.name.Trim(), requiredName,
                    StringComparison.OrdinalIgnoreCase))
                    continue;

                matches++;
                found = candidate;
            }

            Require(matches == 1,
                "Expected exactly one imported source clip named '" + requiredName +
                "'; found " + matches + ".");
            Require(found != null && !found.legacy &&
                !float.IsNaN(found.length) && !float.IsInfinity(found.length) &&
                found.length > 0f,
                "Source clip '" + requiredName + "' must be non-Legacy with a finite positive length.");

            EditorCurveBinding[] bindings = AnimationUtility.GetCurveBindings(found);
            int transformBindings = 0;
            for (int bindingIndex = 0; bindingIndex < bindings.Length; bindingIndex++)
            {
                EditorCurveBinding binding = bindings[bindingIndex];
                if (binding.type != typeof(Transform))
                    continue;

                transformBindings++;
                Transform target = string.IsNullOrEmpty(binding.path)
                    ? model.transform
                    : model.transform.Find(binding.path);
                Require(target != null,
                    "Source clip '" + requiredName + "' references a missing Transform path '" +
                    binding.path + "'.");
            }
            Require(transformBindings > 0,
                "Source clip '" + requiredName + "' has no Transform animation curves.");
            verified++;
        }

        return "Verified " + verified +
            " unique source clips, finite durations and resolvable Transform curve paths.";
    }

    static string AuditLocomotionBlendTree()
    {
        AnimatorController controller =
            AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath);
        Require(controller != null && controller.layers.Length > 0,
            "The Animator Controller has no base layer.");

        AnimatorStateMachine machine = controller.layers[0].stateMachine;
        AnimatorState locomotion = machine != null ? machine.defaultState : null;
        BlendTree blend = locomotion != null ? locomotion.motion as BlendTree : null;
        Require(blend != null, "Locomotion must use a BlendTree.");
        Require(blend.blendType == BlendTreeType.Simple1D &&
            blend.blendParameter == "Speed" && !blend.useAutomaticThresholds,
            "Locomotion BlendTree must be a manual-threshold Simple1D tree driven by Speed.");

        UnityEngine.Object[] sourceAssets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        string[] expectedNames = { "idle", "walk", "run" };
        float[] expectedThresholds = { 0f, 0.45f, 1f };
        ChildMotion[] children = blend.children;
        Require(children.Length == expectedNames.Length,
            "Locomotion BlendTree must contain exactly idle, walk and run; found " +
            children.Length + " child motion(s).");

        for (int childIndex = 0; childIndex < expectedNames.Length; childIndex++)
        {
            AnimationClip expectedClip = null;
            int matches = 0;
            for (int assetIndex = 0; assetIndex < sourceAssets.Length; assetIndex++)
            {
                AnimationClip candidate = sourceAssets[assetIndex] as AnimationClip;
                if (candidate != null &&
                    string.Equals(candidate.name.Trim(), expectedNames[childIndex],
                        StringComparison.OrdinalIgnoreCase))
                {
                    expectedClip = candidate;
                    matches++;
                }
            }
            Require(matches == 1 && children[childIndex].motion == expectedClip,
                "BlendTree child " + childIndex + " must reference the unique source clip '" +
                expectedNames[childIndex] + "'.");
            Require(Mathf.Abs(children[childIndex].threshold - expectedThresholds[childIndex]) < 0.001f,
                "BlendTree threshold for '" + expectedNames[childIndex] +
                "' must be " + expectedThresholds[childIndex] + ".");
        }

        return "Simple1D Speed tree contains idle/walk/run at thresholds 0/0.45/1.";
    }

    static string AuditAnimatorLayerConfiguration()
    {
        AnimatorController controller =
            AssetDatabase.LoadAssetAtPath<AnimatorController>(ControllerPath);
        Require(controller != null, "The generated Animator Controller is missing.");

        AnimatorControllerLayer[] layers = controller.layers;
        Require(layers != null && layers.Length == 1,
            "The generated football controller should contain exactly one Base Layer; found " +
            (layers == null ? 0 : layers.Length) + ".");

        AnimatorControllerLayer baseLayer = layers[0];
        Require(baseLayer.name == "Base Layer",
            "The only Animator layer must retain the Base Layer name.");
        Require(baseLayer.syncedLayerIndex < 0,
            "The Base Layer must not be synchronized to another layer.");
        Require(!float.IsNaN(baseLayer.defaultWeight) &&
            !float.IsInfinity(baseLayer.defaultWeight) &&
            Mathf.Abs(baseLayer.defaultWeight - 1f) < 0.001f,
            "The Base Layer default weight must be finite and equal to 1.");

        return "Single Base Layer is independent and has full default weight.";
    }

    static string AuditPlayerPrefabMaterials()
    {
        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Could not load the player Prefab.");

            Renderer[] renderers = contents.GetComponentsInChildren<Renderer>(true);
            Require(renderers.Length > 0, "The player Prefab contains no Renderer components.");
            int materialSlots = 0;

            for (int rendererIndex = 0; rendererIndex < renderers.Length; rendererIndex++)
            {
                Renderer renderer = renderers[rendererIndex];
                Require(renderer != null,
                    "Player renderer at index " + rendererIndex + " is missing.");
                Material[] materials = renderer.sharedMaterials;
                Require(materials != null && materials.Length > 0,
                    "Renderer '" + renderer.name + "' has no material slots.");

                if (renderer is SkinnedMeshRenderer)
                {
                    SkinnedMeshRenderer skin = (SkinnedMeshRenderer)renderer;
                    Require(skin.sharedMesh != null &&
                        materials.Length == skin.sharedMesh.subMeshCount,
                        "Skinned renderer '" + renderer.name +
                        "' material slot count must match its Mesh submesh count.");
                }

                for (int materialIndex = 0; materialIndex < materials.Length; materialIndex++)
                {
                    Material material = materials[materialIndex];
                    Require(material != null,
                        "Renderer '" + renderer.name + "' has a missing material at slot " +
                        materialIndex + ".");
                    Require(material.shader != null,
                        "Material '" + material.name + "' has no Shader assigned.");
                    materialSlots++;
                }
            }

            return "Validated " + renderers.Length +
                " Renderer component(s) and " + materialSlots +
                " assigned material slot(s).";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static bool IsFiniteVector(Vector3 value)
    {
        return !float.IsNaN(value.x) && !float.IsInfinity(value.x) &&
            !float.IsNaN(value.y) && !float.IsInfinity(value.y) &&
            !float.IsNaN(value.z) && !float.IsInfinity(value.z);
    }

    static string AuditPlayerSkinnedMeshBounds()
    {
        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Could not load player Prefab contents.");
            SkinnedMeshRenderer[] skins =
                contents.GetComponentsInChildren<SkinnedMeshRenderer>(true);
            Require(skins.Length > 0, "Player Prefab has no SkinnedMeshRenderer.");

            for (int i = 0; i < skins.Length; i++)
            {
                SkinnedMeshRenderer skin = skins[i];
                Require(skin != null && skin.sharedMesh != null,
                    "Skinned renderer " + i + " has no valid Mesh.");
                Bounds bounds = skin.localBounds;
                Vector3 center = bounds.center;
                Vector3 size = bounds.size;
                Require(IsFiniteVector(center) && IsFiniteVector(size) &&
                    size.x > 0.001f && size.y > 0.001f && size.z > 0.001f,
                    "Skinned renderer '" + skin.name +
                    "' has non-finite, empty, or flat localBounds: center=" +
                    center + ", size=" + size + ".");
            }

            return "All " + skins.Length +
                " SkinnedMeshRenderer local bounds have finite centers and positive dimensions.";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static string AuditPlayerSkinBoneWeights()
    {
        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Could not load player Prefab contents.");
            SkinnedMeshRenderer[] skins =
                contents.GetComponentsInChildren<SkinnedMeshRenderer>(true);
            Require(skins.Length > 0, "Player Prefab has no SkinnedMeshRenderer.");

            int inspectedVertices = 0;
            for (int skinIndex = 0; skinIndex < skins.Length; skinIndex++)
            {
                SkinnedMeshRenderer skin = skins[skinIndex];
                Require(skin != null && skin.sharedMesh != null,
                    "Skinned renderer " + skinIndex + " has no valid Mesh.");
                Transform[] bones = skin.bones;
                BoneWeight[] weights = skin.sharedMesh.boneWeights;
                Require(weights != null && weights.Length == skin.sharedMesh.vertexCount,
                    "Mesh '" + skin.sharedMesh.name +
                    "' must expose one readable BoneWeight per vertex.");

                for (int vertexIndex = 0; vertexIndex < weights.Length; vertexIndex++)
                {
                    BoneWeight weight = weights[vertexIndex];
                    float[] influences =
                    {
                        weight.weight0, weight.weight1,
                        weight.weight2, weight.weight3
                    };
                    int[] indices =
                    {
                        weight.boneIndex0, weight.boneIndex1,
                        weight.boneIndex2, weight.boneIndex3
                    };
                    float sum = 0f;
                    for (int slot = 0; slot < influences.Length; slot++)
                    {
                        float influence = influences[slot];
                        Require(!float.IsNaN(influence) && !float.IsInfinity(influence) &&
                            influence >= -0.000001f,
                            "Mesh '" + skin.sharedMesh.name +
                            "' has an invalid bone weight at vertex " + vertexIndex + ".");
                        sum += influence;
                        if (influence <= 0.000001f)
                            continue;
                        Require(indices[slot] >= 0 && indices[slot] < bones.Length &&
                            bones[indices[slot]] != null,
                            "Mesh '" + skin.sharedMesh.name +
                            "' has an out-of-range weighted bone index at vertex " +
                            vertexIndex + ".");
                    }

                    Require(sum > 0.0001f && Mathf.Abs(sum - 1f) <= 0.025f,
                        "Mesh '" + skin.sharedMesh.name +
                        "' has unnormalized or empty bone weights at vertex " +
                        vertexIndex + "; sum=" + sum + ".");
                }
                inspectedVertices += weights.Length;
            }

            return "Validated finite, normalized four-slot skin weights for " +
                inspectedVertices + " vertices across " + skins.Length + " skin(s).";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static string AuditGeneratedActionClipBindings()
    {
        GameObject contents = null;
        try
        {
            contents = PrefabUtility.LoadPrefabContents(PlayerPrefabPath);
            Require(contents != null, "Could not load player Prefab contents.");

            int verifiedClips = 0;
            int verifiedCurves = 0;
            for (int actionIndex = 0; actionIndex < GeneratedActionNames.Length; actionIndex++)
            {
                string actionName = GeneratedActionNames[actionIndex];
                string clipPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
                AnimationClip clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(clipPath);
                Require(clip != null, "Generated action clip is missing: " + clipPath + ".");

                EditorCurveBinding[] bindings = AnimationUtility.GetCurveBindings(clip);
                Require(bindings != null && bindings.Length > 0,
                    "Generated action clip '" + actionName + "' has no animated curve bindings.");

                for (int bindingIndex = 0; bindingIndex < bindings.Length; bindingIndex++)
                {
                    EditorCurveBinding binding = bindings[bindingIndex];
                    Require(binding.type == typeof(Transform),
                        "Generated action clip '" + actionName +
                        "' contains a non-Transform curve binding of type " +
                        (binding.type == null ? "null" : binding.type.Name) + ".");
                    Transform target = string.IsNullOrEmpty(binding.path)
                        ? contents.transform
                        : contents.transform.Find(binding.path);
                    Require(target != null,
                        "Generated action clip '" + actionName +
                        "' references a missing Prefab Transform path '" + binding.path + "'.");
                    Require(binding.propertyName.StartsWith("m_LocalRotation.",
                        StringComparison.Ordinal),
                        "Generated action clip '" + actionName +
                        "' contains an unexpected animated property '" + binding.propertyName + "'.");
                    verifiedCurves++;
                }
                verifiedClips++;
            }

            return "Validated " + verifiedClips + " generated actions and " +
                verifiedCurves + " rotation curves against the saved player Prefab hierarchy.";
        }
        finally
        {
            if (contents != null)
                PrefabUtility.UnloadPrefabContents(contents);
        }
    }

    static string AuditRecoveryActionEventIsolation()
    {
        string[] recoveryActions = { "Stumble", "Fall", "GetUp" };
        int inspected = 0;
        for (int i = 0; i < recoveryActions.Length; i++)
        {
            string actionName = recoveryActions[i];
            string clipPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
            AnimationClip clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(clipPath);
            Require(clip != null, "Recovery action clip is missing: " + clipPath + ".");

            AnimationEvent[] events = AnimationUtility.GetAnimationEvents(clip);
            int eventCount = events == null ? 0 : events.Length;
            Require(eventCount == 0,
                "Recovery action '" + actionName +
                "' must not dispatch gameplay contact AnimationEvents; found " +
                eventCount + ".");
            inspected++;
        }

        return "Verified that Stumble, Fall and GetUp contain no gameplay contact events.";
    }

    static string AuditProjectManifest()
    {
        DirectoryInfo projectDirectory = Directory.GetParent(Application.dataPath);
        Require(projectDirectory != null && projectDirectory.Exists,
            "Unity project root could not be resolved from Application.dataPath.");

        string manifestPath = Path.Combine(projectDirectory.FullName, "Packages/manifest.json");
        string versionPath = Path.Combine(projectDirectory.FullName, "ProjectSettings/ProjectVersion.txt");
        Require(File.Exists(manifestPath), "Packages/manifest.json is missing from the Unity project root.");
        Require(File.Exists(versionPath), "ProjectSettings/ProjectVersion.txt is missing from the Unity project root.");

        string manifest = File.ReadAllText(manifestPath);
        string versionFile = File.ReadAllText(versionPath);
        Require(!string.IsNullOrEmpty(manifest) && !string.IsNullOrEmpty(versionFile),
            "Unity project manifest or version metadata is empty.");

        string[] requiredPackages =
        {
            "\"com.unity.cloud.gltfast\"",
            "\"com.unity.ugui\"",
            "\"com.unity.modules.animation\""
        };
        for (int i = 0; i < requiredPackages.Length; i++)
            Require(manifest.Contains(requiredPackages[i]),
                "Required Unity package dependency is missing from manifest: " + requiredPackages[i] + ".");

        const string versionKey = "m_EditorVersion:";
        int versionIndex = versionFile.IndexOf(versionKey, StringComparison.Ordinal);
        Require(versionIndex >= 0, "ProjectVersion.txt does not contain m_EditorVersion.");
        string projectVersion = versionFile.Substring(versionIndex + versionKey.Length).Trim()
            .Split('\n')[0].Trim();
        string runningVersion = Application.unityVersion;
        Require(!string.IsNullOrEmpty(projectVersion) && !string.IsNullOrEmpty(runningVersion),
            "Project or running Unity Editor version is empty.");

        string projectFamily = GetUnityVersionFamily(projectVersion);
        string editorFamily = GetUnityVersionFamily(runningVersion);
        Require(projectFamily == editorFamily,
            "Project Editor family " + projectFamily +
            " does not match the running Editor family " + editorFamily + ".");

        return "Unity " + projectVersion + " matches running Editor " + runningVersion +
            "; manifest includes glTFast, UGUI and Animation module dependencies.";
    }

    static string GetUnityVersionFamily(string version)
    {
        string[] parts = version.Split('.');
        if (parts.Length < 2)
            return string.Empty;
        return parts[0] + "." + parts[1];
    }

    // NEXT PREFLIGHT METHODS
}
#endif
