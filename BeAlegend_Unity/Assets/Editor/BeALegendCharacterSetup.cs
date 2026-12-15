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
    private const string GeneratedActionFolder = OutputFolder + "/GeneratedActions";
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

    private sealed class BoneRotationSpec
    {
        public readonly string BoneName;
        public readonly float[] Angles;

        public BoneRotationSpec(string boneName, params float[] angles)
        {
            BoneName = boneName;
            Angles = angles;
        }
    }

    private static bool BuildGeneratedFootballActionClips(
        GameObject root,
        out Dictionary<string, AnimationClip> generatedClips)
    {
        generatedClips = new Dictionary<string, AnimationClip>(System.StringComparer.OrdinalIgnoreCase);

        // These are exact joint names read from the source GLB, not Humanoid bone guesses.
        string[] requiredBoneNames =
        {
            "Bip01_R_Thigh", "Bip01_R_Calf", "Bip01_R_Foot",
            "Bip01_L_Thigh", "Bip01_L_Calf", "Bip01_L_Foot"
        };

        var bones = new Dictionary<string, Transform>(System.StringComparer.OrdinalIgnoreCase);
        Transform[] hierarchy = root.GetComponentsInChildren<Transform>(true);
        foreach (string requiredName in requiredBoneNames)
        {
            Transform found = null;
            foreach (Transform candidate in hierarchy)
            {
                if (string.Equals(candidate.name, requiredName, System.StringComparison.OrdinalIgnoreCase))
                {
                    found = candidate;
                    break;
                }
            }

            if (found == null)
            {
                Debug.LogError("[Be A Legend] Football action generation stopped. Required source Generic bone is missing: " + requiredName, root);
                return false;
            }
            bones.Add(requiredName, found);
        }

        if (!AssetDatabase.IsValidFolder(GeneratedActionFolder))
            AssetDatabase.CreateFolder(OutputFolder, "GeneratedActions");
        if (!AssetDatabase.IsValidFolder(GeneratedActionFolder))
        {
            Debug.LogError("[Be A Legend] Could not create the GeneratedActions folder.", root);
            return false;
        }

        var bonePaths = new Dictionary<string, string>(System.StringComparer.OrdinalIgnoreCase);
        foreach (KeyValuePair<string, Transform> entry in bones)
        {
            string path = AnimationUtility.CalculateTransformPath(entry.Value, root.transform);
            if (string.IsNullOrEmpty(path))
            {
                Debug.LogError("[Be A Legend] Required Generic bone has no valid root-relative path: " + entry.Key, root);
                return false;
            }
            bonePaths.Add(entry.Key, path);
        }

        // Curves are built from each source bone's current Generic local rotation.
        // Only leg joints are keyed; no hand, finger, scale, root-position or root-motion curves are written.
        float[] normalizedTimes = { 0f, 0.18f, 0.42f, 0.72f, 1f };
        var definitions = new Dictionary<string, BoneRotationSpec[]>(System.StringComparer.OrdinalIgnoreCase)
        {
            {
                "Shoot",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -12f, -52f, -25f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 38f, 4f, 24f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -6f, 18f, 6f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, 7f, 12f, 3f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, -8f, -10f, -4f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, 3f, 4f, 0f, 0f)
                }
            },
            {
                "Pass",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -8f, -30f, -16f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 25f, 5f, 15f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -3f, 10f, 3f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, 4f, 6f, 2f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, -4f, -5f, -2f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, 1f, 2f, 0f, 0f)
                }
            },
            {
                "Tackle",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -12f, -48f, -16f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 18f, 3f, 8f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, 0f, 5f, 0f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, 9f, 12f, 4f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, -7f, -9f, -3f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, 2f, 3f, 0f, 0f)
                }
            },
            {
                "Dribble",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -14f, 5f, -8f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 18f, 4f, 14f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -2f, 6f, 2f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, 8f, -5f, 6f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, -7f, 3f, -5f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, 2f, -3f, 1f, 0f)
                }
            }
        };

        const string stagingFolderName = "__BuildStaging";
        const string backupFolderName = "__BuildBackup";
        string stagingFolder = GeneratedActionFolder + "/" + stagingFolderName;
        string backupFolder = GeneratedActionFolder + "/" + backupFolderName;
        string[] actionNames = { "Shoot", "Pass", "Tackle", "Dribble" };

        // A backup may remain if cleanup failed after a successful previous build.
        // It is safe to remove only when all four final clips form a valid complete set.
        if (AssetDatabase.IsValidFolder(backupFolder))
        {
            bool installedSetIsValid = true;
            foreach (string actionName in actionNames)
            {
                string finalPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
                AnimationClip finalClip = AssetDatabase.LoadAssetAtPath<AnimationClip>(finalPath);
                AnimationClipSettings finalSettings = finalClip != null
                    ? AnimationUtility.GetAnimationClipSettings(finalClip)
                    : null;
                if (finalClip == null || finalClip.legacy || finalClip.length <= 0f ||
                    finalSettings == null || finalSettings.loopTime)
                {
                    installedSetIsValid = false;
                    break;
                }
            }

            if (!installedSetIsValid || !AssetDatabase.DeleteAsset(backupFolder))
            {
                Debug.LogError("[Be A Legend] A previous generated-action backup folder exists and the final clip set is not safely verified for cleanup. Inspect " +
                    backupFolder + " before rebuilding; no existing clips were changed.", root);
                return false;
            }
            AssetDatabase.Refresh();
        }

        // Staging contains only disposable new clips, so a stale staging folder is safe to remove.
        if (AssetDatabase.IsValidFolder(stagingFolder))
            AssetDatabase.DeleteAsset(stagingFolder);
        if (!AssetDatabase.IsValidFolder(stagingFolder))
            AssetDatabase.CreateFolder(GeneratedActionFolder, stagingFolderName);
        if (!AssetDatabase.IsValidFolder(stagingFolder))
        {
            Debug.LogError("[Be A Legend] Could not create the temporary staging folder.", root);
            return false;
        }

        foreach (KeyValuePair<string, BoneRotationSpec[]> definition in definitions)
        {
            float duration = definition.Key == "Shoot" ? 0.82f :
                (definition.Key == "Pass" ? 0.62f :
                (definition.Key == "Tackle" ? 0.74f : 0.52f));

            AnimationClip clip = new AnimationClip();
            clip.name = definition.Key + "_Generic";
            clip.frameRate = 30f;
            clip.legacy = false;
            clip.wrapMode = WrapMode.Once;
            AnimationClipSettings clipSettings = AnimationUtility.GetAnimationClipSettings(clip);
            clipSettings.startTime = 0f;
            clipSettings.stopTime = duration;
            clipSettings.loopTime = false;
            clipSettings.loopBlend = false;
            AnimationUtility.SetAnimationClipSettings(clip, clipSettings);

            foreach (BoneRotationSpec spec in definition.Value)
            {
                Transform bone = bones[spec.BoneName];
                string bonePath = bonePaths[spec.BoneName];
                Quaternion baseRotation = bone.localRotation;
                var qx = new AnimationCurve();
                var qy = new AnimationCurve();
                var qz = new AnimationCurve();
                var qw = new AnimationCurve();

                for (int key = 0; key < normalizedTimes.Length; key++)
                {
                    float time = normalizedTimes[key] * duration;
                    Quaternion rotation = baseRotation * Quaternion.AngleAxis(spec.Angles[key], Vector3.forward);
                    qx.AddKey(new Keyframe(time, rotation.x));
                    qy.AddKey(new Keyframe(time, rotation.y));
                    qz.AddKey(new Keyframe(time, rotation.z));
                    qw.AddKey(new Keyframe(time, rotation.w));
                }

                AnimationUtility.SetEditorCurve(clip,
                    EditorCurveBinding.FloatCurve(bonePath, typeof(Transform), "m_LocalRotation.x"), qx);
                AnimationUtility.SetEditorCurve(clip,
                    EditorCurveBinding.FloatCurve(bonePath, typeof(Transform), "m_LocalRotation.y"), qy);
                AnimationUtility.SetEditorCurve(clip,
                    EditorCurveBinding.FloatCurve(bonePath, typeof(Transform), "m_LocalRotation.z"), qz);
                AnimationUtility.SetEditorCurve(clip,
                    EditorCurveBinding.FloatCurve(bonePath, typeof(Transform), "m_LocalRotation.w"), qw);
            }

            clip.EnsureQuaternionContinuity();

            // Every generated clip must contain exactly 6 bones x 4 quaternion channels.
            EditorCurveBinding[] generatedBindings = AnimationUtility.GetCurveBindings(clip);
            if (generatedBindings.Length != 24)
            {
                Object.DestroyImmediate(clip);
                AssetDatabase.DeleteAsset(stagingFolder);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Generated " + definition.Key +
                    " has " + generatedBindings.Length + " curves; exactly 24 leg-rotation curves are expected. Staged clips were removed; existing approved clips were not changed.", root);
                return false;
            }

            // Refuse to save a clip that writes outside the validated skeleton or touches scale.
            foreach (EditorCurveBinding binding in generatedBindings)
            {
                if (binding.type != typeof(Transform) ||
                    !binding.propertyName.StartsWith("m_LocalRotation.", System.StringComparison.Ordinal))
                {
                    Object.DestroyImmediate(clip);
                    AssetDatabase.DeleteAsset(stagingFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Generated " + definition.Key +
                        " contains an unexpected non-rotation curve. The clip was rejected and all staged clips were removed; existing approved clips were not changed.", root);
                    return false;
                }

                Transform target = string.IsNullOrEmpty(binding.path)
                    ? root.transform
                    : root.transform.Find(binding.path);
                if (target == null)
                {
                    Object.DestroyImmediate(clip);
                    AssetDatabase.DeleteAsset(stagingFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Generated " + definition.Key +
                        " contains an unresolved Generic bone path: " + binding.path + ". All staged clips were removed; existing approved clips were not changed.", root);
                    return false;
                }
            }

            string stagingAssetPath = stagingFolder + "/" + definition.Key + "_Generic.anim";
            try
            {
                AssetDatabase.CreateAsset(clip, stagingAssetPath);
            }
            catch (System.Exception exception)
            {
                if (clip != null)
                    Object.DestroyImmediate(clip);
                AssetDatabase.DeleteAsset(stagingFolder);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Could not stage generated action '" + definition.Key +
                    "'. Existing approved clips were not changed. Details: " + exception.Message, root);
                return false;
            }

            AnimationClip stagedClip = AssetDatabase.LoadAssetAtPath<AnimationClip>(stagingAssetPath);
            if (stagedClip == null)
            {
                AssetDatabase.DeleteAsset(stagingFolder);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Staged action asset could not be reloaded: " +
                    stagingAssetPath + ". Existing approved clips were not changed.", root);
                return false;
            }
            generatedClips.Add(definition.Key, stagedClip);
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        // Validate every staged replacement before moving or touching any approved clip.
        foreach (string generatedKey in actionNames)
        {
            string stagingAssetPath = stagingFolder + "/" + generatedKey + "_Generic.anim";
            AnimationClip stagedClip = AssetDatabase.LoadAssetAtPath<AnimationClip>(stagingAssetPath);
            AnimationClipSettings stagedSettings = stagedClip != null
                ? AnimationUtility.GetAnimationClipSettings(stagedClip)
                : null;
            if (stagedClip == null || stagedClip.legacy || stagedClip.length <= 0f ||
                stagedSettings == null || stagedSettings.loopTime)
            {
                AssetDatabase.DeleteAsset(stagingFolder);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Staged football action validation failed for '" +
                    generatedKey + "'. All staged clips were removed; existing approved clips were not changed.", root);
                return false;
            }
            generatedClips[generatedKey] = stagedClip;
        }

        if (!AssetDatabase.IsValidFolder(backupFolder))
            AssetDatabase.CreateFolder(GeneratedActionFolder, backupFolderName);
        if (!AssetDatabase.IsValidFolder(backupFolder))
        {
            AssetDatabase.DeleteAsset(stagingFolder);
            generatedClips.Clear();
            Debug.LogError("[Be A Legend] Could not create the rollback folder. Existing approved clips were not changed.", root);
            return false;
        }

        var backedUpAssets = new List<KeyValuePair<string, string>>();
        var installedAssets = new List<string>();

        // Move the previous set aside first. The originals remain recoverable until
        // all four validated replacements have been installed and reloaded.
        foreach (string actionName in actionNames)
        {
            string finalPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
            string backupPath = backupFolder + "/" + actionName + "_Generic.anim";
            if (AssetDatabase.LoadMainAssetAtPath(finalPath) == null)
                continue;

            string moveError = AssetDatabase.MoveAsset(finalPath, backupPath);
            if (!string.IsNullOrEmpty(moveError))
            {
                bool rolledBack = RollbackGeneratedActionSwap(
                    installedAssets, backedUpAssets, stagingFolder, backupFolder, root);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Could not back up the previous action '" +
                    actionName + "': " + moveError + ". Rollback " +
                    (rolledBack ? "completed." : "needs manual recovery; the backup folder was preserved."), root);
                return false;
            }
            backedUpAssets.Add(new KeyValuePair<string, string>(finalPath, backupPath));
        }

        // Install the complete staged set only after every old asset has been backed up.
        foreach (string actionName in actionNames)
        {
            string stagingAssetPath = stagingFolder + "/" + actionName + "_Generic.anim";
            string finalPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
            string moveError = AssetDatabase.MoveAsset(stagingAssetPath, finalPath);
            if (!string.IsNullOrEmpty(moveError))
            {
                bool rolledBack = RollbackGeneratedActionSwap(
                    installedAssets, backedUpAssets, stagingFolder, backupFolder, root);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Could not install generated action '" +
                    actionName + "': " + moveError + ". Rollback " +
                    (rolledBack ? "completed." : "needs manual recovery; the backup folder was preserved."), root);
                return false;
            }
            installedAssets.Add(finalPath);
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        // Confirm all installed paths resolve and retain the non-looping clip settings.
        foreach (string actionName in actionNames)
        {
            string finalPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
            AnimationClip finalClip = AssetDatabase.LoadAssetAtPath<AnimationClip>(finalPath);
            AnimationClipSettings finalSettings = finalClip != null
                ? AnimationUtility.GetAnimationClipSettings(finalClip)
                : null;
            if (finalClip == null || finalClip.legacy || finalClip.length <= 0f ||
                finalSettings == null || finalSettings.loopTime)
            {
                bool rolledBack = RollbackGeneratedActionSwap(
                    installedAssets, backedUpAssets, stagingFolder, backupFolder, root);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Installed action verification failed for '" +
                    actionName + "'. Rollback " +
                    (rolledBack ? "completed." : "needs manual recovery; the backup folder was preserved."), root);
                return false;
            }
            generatedClips[actionName] = finalClip;
        }

        // The new four-clip set is now verified. Only now discard the previous backup.
        if (AssetDatabase.IsValidFolder(backupFolder) && !AssetDatabase.DeleteAsset(backupFolder))
            Debug.LogWarning("[Be A Legend] New action clips are valid, but the temporary backup folder could not be removed: " + backupFolder, root);
        if (AssetDatabase.IsValidFolder(stagingFolder))
            AssetDatabase.DeleteAsset(stagingFolder);

        Debug.Log("[Be A Legend] Generated and verified 4 Generic football pose clips (Shoot, Pass, Tackle, Dribble). Replacements were staged and rolled back safely on failure. They use only source leg-joint rotations; visual quality still requires Play Mode review.", root);
        return true;
    }

    private static bool RollbackGeneratedActionSwap(
        List<string> installedAssets,
        List<KeyValuePair<string, string>> backedUpAssets,
        string stagingFolder,
        string backupFolder,
        GameObject context)
    {
        bool rollbackSucceeded = true;

        for (int i = installedAssets.Count - 1; i >= 0; i--)
        {
            string installedPath = installedAssets[i];
            if (AssetDatabase.LoadMainAssetAtPath(installedPath) != null &&
                !AssetDatabase.DeleteAsset(installedPath))
            {
                rollbackSucceeded = false;
                Debug.LogError("[Be A Legend] Could not remove failed generated asset during rollback: " + installedPath, context);
            }
        }

        for (int i = backedUpAssets.Count - 1; i >= 0; i--)
        {
            string originalPath = backedUpAssets[i].Key;
            string backupPath = backedUpAssets[i].Value;
            if (AssetDatabase.LoadMainAssetAtPath(backupPath) == null)
                continue;

            if (AssetDatabase.LoadMainAssetAtPath(originalPath) != null)
            {
                rollbackSucceeded = false;
                Debug.LogError("[Be A Legend] Cannot restore backup because the destination is occupied: " + originalPath, context);
                continue;
            }

            string moveError = AssetDatabase.MoveAsset(backupPath, originalPath);
            if (!string.IsNullOrEmpty(moveError))
            {
                rollbackSucceeded = false;
                Debug.LogError("[Be A Legend] Could not restore generated-action backup '" +
                    backupPath + "' to '" + originalPath + "': " + moveError, context);
            }
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        if (rollbackSucceeded)
        {
            if (AssetDatabase.IsValidFolder(stagingFolder))
                AssetDatabase.DeleteAsset(stagingFolder);
            if (AssetDatabase.IsValidFolder(backupFolder))
                AssetDatabase.DeleteAsset(backupFolder);
        }

        return rollbackSucceeded;
    }

    private static AnimatorController BuildLocomotionController(
        Dictionary<string, AnimationClip> requiredClips,
        Dictionary<string, AnimationClip> generatedFootballClips)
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

        // These four clips are generated against the exact source Generic leg transforms.
        AddActionState(machine, locomotion, controller, "Shoot", generatedFootballClips["Shoot"]);
        AddActionState(machine, locomotion, controller, "Pass", generatedFootballClips["Pass"]);
        AddActionState(machine, locomotion, controller, "Tackle", generatedFootballClips["Tackle"]);
        AddActionState(machine, locomotion, controller, "Dribble", generatedFootballClips["Dribble"]);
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

        Dictionary<string, AnimationClip> generatedFootballClips;
        if (!BuildGeneratedFootballActionClips(instance, out generatedFootballClips))
        {
            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] Player prefab was not saved because Generic football action generation failed.");
            return;
        }

        AnimatorController controller = BuildLocomotionController(requiredClips, generatedFootballClips);
        if (controller == null)
        {
            Object.DestroyImmediate(instance);
            Debug.LogError("[Be A Legend] Player prefab was not saved because its Animator Controller could not be rebuilt with generated football actions.");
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
