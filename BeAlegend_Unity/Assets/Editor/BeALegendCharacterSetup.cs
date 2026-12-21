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
    private const string BuildStagingFolder = "Assets/Editor/__BeALegendBuildStaging";
    private const string BuildBackupFolder = "Assets/Editor/__BeALegendBuildBackup";
    private const string BuildManifestPath = BuildBackupFolder + "/transaction-manifest.txt";
    private const string StagingGeneratedActionFolder = BuildStagingFolder + "/GeneratedActions";
    private const string StagingOutputPath = BuildStagingFolder + "/BeALegendPlayer.prefab";
    private const string StagingControllerPath = BuildStagingFolder + "/BeALegend.controller";
    private const string StagingAvatarPath = BuildStagingFolder + "/BeALegendAvatar.asset";
    private static readonly string[] GeneratedActionNames = { "Shoot", "Pass", "ThrowIn", "Tackle", "Dribble", "Header", "Catch", "SaveCenter", "SaveLeft", "SaveRight", "SaveLowCenter", "SaveLowLeft", "SaveLowRight", "Stumble", "Fall", "GetUp" };
    private const int GoalkeeperActionBoneCount = 14;
    private const int ExpectedBonesPerSkin = 80;
    private const int ExpectedFingerBonesPerHand = 15;
    private const float BallContactNormalizedTime = 0.42f;
    private const float DribbleContactNormalizedTime = 0.42f;
    private const float TackleContactNormalizedTime = 0.42f;
    private const float GoalkeeperContactNormalizedTime = 0.18f;
    private const float ThrowInContactNormalizedTime = 0.58f;

    private static readonly string[] RequiredAnimationNames =
    {
        "idle", "idle_2", "idle_3", "walk", "run",
        "cheer", "clap", "dancing", "talk", "wave"
    };

    private static bool IsFiniteFloat(float value)
    {
        return !float.IsNaN(value) && !float.IsInfinity(value);
    }

    private static bool HasValidCurveKeys(AnimationCurve curve, float clipLength)
    {
        if (curve == null || curve.length == 0 || !IsFiniteFloat(clipLength) || clipLength <= 0f)
            return false;

        Keyframe[] keys = curve.keys;
        float previousTime = float.NegativeInfinity;
        for (int i = 0; i < keys.Length; i++)
        {
            if (!IsFiniteFloat(keys[i].time) || !IsFiniteFloat(keys[i].value) ||
                keys[i].time < -0.0001f || keys[i].time > clipLength + 0.001f ||
                keys[i].time <= previousTime)
                return false;
            previousTime = keys[i].time;
        }
        return true;
    }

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
            int matchingClipCount = CountExactClips(assets, clipName);
            if (matchingClipCount > 1)
            {
                invalidClips.Add(clipName + " (duplicate exact-name clips=" + matchingClipCount + ")");
                continue;
            }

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
            int invalidCurveBindings = 0;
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

                AnimationCurve curve = AnimationUtility.GetEditorCurve(clip, binding);
                if (!HasValidCurveKeys(curve, clip.length))
                    invalidCurveBindings++;
            }

            int invalidEvents = 0;
            AnimationEvent[] sourceEvents = AnimationUtility.GetAnimationEvents(clip);
            if (sourceEvents != null)
            {
                foreach (AnimationEvent animationEvent in sourceEvents)
                {
                    if (animationEvent == null ||
                        string.IsNullOrEmpty(animationEvent.functionName) ||
                        !IsFiniteFloat(animationEvent.time) ||
                        animationEvent.time < -0.0001f ||
                        animationEvent.time > clip.length + 0.001f)
                        invalidEvents++;
                }
            }

            if (transformBindings == 0 || missingPaths.Count > 0 ||
                invalidCurveBindings > 0 || invalidEvents > 0)
            {
                invalidClips.Add(clipName + " (Transform bindings=" + transformBindings +
                    ", unresolved paths=" + missingPaths.Count +
                    ", invalid curves=" + invalidCurveBindings +
                    ", invalid AnimationEvents=" + invalidEvents + ")");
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

    private static int CountExactClips(Object[] assets, string clipName)
    {
        int count = 0;
        if (assets == null)
            return count;

        foreach (Object asset in assets)
        {
            AnimationClip clip = asset as AnimationClip;
            if (clip == null || clip.name.StartsWith("__preview__"))
                continue;
            if (string.Equals(clip.name.Trim(), clipName, System.StringComparison.OrdinalIgnoreCase))
                count++;
        }
        return count;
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
        public readonly Vector3[] EulerOffsets;

        public BoneRotationSpec(string boneName, params float[] angles)
        {
            BoneName = boneName;
            EulerOffsets = new Vector3[angles.Length];
            for (int i = 0; i < angles.Length; i++)
                EulerOffsets[i] = new Vector3(0f, 0f, angles[i]);
        }

        public BoneRotationSpec(string boneName, Vector3[] eulerOffsets)
        {
            BoneName = boneName;
            EulerOffsets = eulerOffsets;
        }
    }

    private sealed class BuildAssetEntry
    {
        public readonly string StagedPath;
        public readonly string FinalPath;
        public readonly string BackupPath;

        public BuildAssetEntry(string stagedPath, string finalPath, string backupPath)
        {
            StagedPath = stagedPath;
            FinalPath = finalPath;
            BackupPath = backupPath;
        }
    }

    private static bool BuildGeneratedFootballActionClips(
        GameObject root,
        string stagingActionFolder,
        out Dictionary<string, AnimationClip> generatedClips)
    {
        generatedClips = new Dictionary<string, AnimationClip>(System.StringComparer.OrdinalIgnoreCase);

        // These are exact joint names read from the source GLB, not Humanoid bone guesses.
        string[] requiredBoneNames =
        {
            "Bip01_R_Thigh", "Bip01_R_Calf", "Bip01_R_Foot",
            "Bip01_L_Thigh", "Bip01_L_Calf", "Bip01_L_Foot",
            "Bip01_R_UpperArm", "Bip01_R_Forearm",
            "Bip01_L_UpperArm", "Bip01_L_Forearm",
            "Bip01_Spine", "Bip01_Spine1", "Bip01_Spine2", "Bip01_Pelvis"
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

        // Curves are built from the source bones' current Generic local rotations.
        // Tackle and goalkeeper actions key 14 Generic bones for full-body poses;
        // other outfield actions key only the six leg bones.
        // No finger, scale or root-position curves are written; slide displacement
        // is performed by FootballerAgent at runtime, not by an animation curve.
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
                    // Low forward slide: one leg reaches for the ball while the
                    // other folds underneath; pelvis and spine lower the body.
                    new BoneRotationSpec("Bip01_R_Thigh", new Vector3[] { Vector3.zero, new Vector3(18f, 0f, -12f), new Vector3(30f, 0f, -22f), new Vector3(16f, 0f, -12f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Calf", new Vector3[] { Vector3.zero, new Vector3(8f, 0f, 2f), new Vector3(14f, 0f, 4f), new Vector3(6f, 0f, 2f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Foot", new Vector3[] { Vector3.zero, new Vector3(-4f, 0f, 0f), new Vector3(-8f, 0f, 0f), new Vector3(-3f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Thigh", new Vector3[] { Vector3.zero, new Vector3(22f, 0f, 12f), new Vector3(34f, 0f, 18f), new Vector3(18f, 0f, 10f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Calf", new Vector3[] { Vector3.zero, new Vector3(34f, 0f, 0f), new Vector3(58f, 0f, 0f), new Vector3(28f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Foot", new Vector3[] { Vector3.zero, new Vector3(-5f, 0f, 0f), new Vector3(-9f, 0f, 0f), new Vector3(-4f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(18f, 0f, -8f), new Vector3(28f, 0f, -14f), new Vector3(14f, 0f, -8f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(22f, 0f, -8f), new Vector3(34f, 0f, -14f), new Vector3(18f, 0f, -8f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(20f, 0f, -6f), new Vector3(30f, 0f, -12f), new Vector3(16f, 0f, -6f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(14f, 0f, -4f), new Vector3(22f, 0f, -8f), new Vector3(12f, 0f, -4f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(12f, 18f, -58f), new Vector3(22f, 24f, -74f), new Vector3(10f, 18f, -50f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -42f), new Vector3(0f, 0f, -58f), new Vector3(0f, 0f, -34f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-10f, -18f, 54f), new Vector3(-20f, -24f, 70f), new Vector3(-8f, -16f, 46f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -38f), new Vector3(0f, 0f, -54f), new Vector3(0f, 0f, -30f), Vector3.zero })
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
            },
            {
                "Catch",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -8f, -12f, -6f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 12f, 26f, 12f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -2f, -4f, -1f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, -8f, -12f, -6f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, 12f, 26f, 12f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, -2f, -4f, -1f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -3f), new Vector3(0f, 0f, -5f), new Vector3(0f, 0f, -2f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(-2f, 0f, -4f), new Vector3(-4f, 0f, -7f), new Vector3(-2f, 0f, -3f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(-2f, 0f, -6f), new Vector3(-4f, 0f, -9f), new Vector3(-2f, 0f, -4f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(-1f, 0f, -4f), new Vector3(-2f, 0f, -7f), new Vector3(-1f, 0f, -3f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(4f, 18f, -34f), new Vector3(8f, 25f, -48f), new Vector3(4f, 18f, -30f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -60f), new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -55f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-4f, -18f, 34f), new Vector3(-8f, -25f, 48f), new Vector3(-4f, -18f, 30f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -60f), new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -55f), Vector3.zero })
                }
            },
            {
                "SaveCenter",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -10f, -18f, -8f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 16f, 32f, 14f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -2f, -4f, -1f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, -10f, -18f, -8f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, 16f, 32f, 14f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, -2f, -4f, -1f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(-2f, 0f, 0f), new Vector3(-3f, 0f, 0f), new Vector3(-1f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(-3f, 0f, 0f), new Vector3(-5f, 0f, 0f), new Vector3(-2f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(-3f, 0f, 0f), new Vector3(-6f, 0f, 0f), new Vector3(-2f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(-2f, 0f, 0f), new Vector3(-4f, 0f, 0f), new Vector3(-1f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(8f, 20f, -48f), new Vector3(12f, 24f, -58f), new Vector3(8f, 18f, -42f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -72f), new Vector3(0f, 0f, -88f), new Vector3(0f, 0f, -65f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-8f, -20f, 48f), new Vector3(-12f, -24f, 58f), new Vector3(-8f, -18f, 42f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -72f), new Vector3(0f, 0f, -88f), new Vector3(0f, 0f, -65f), Vector3.zero })
                }
            },
            {
                "SaveLeft",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -12f, -24f, -12f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 18f, 34f, 14f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -2f, -5f, -1f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, 8f, 22f, 8f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, -8f, -18f, -6f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, 2f, 4f, 0f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -8f), new Vector3(0f, 0f, -18f), new Vector3(0f, 0f, -9f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(-2f, 0f, -12f), new Vector3(-5f, 0f, -28f), new Vector3(-2f, 0f, -13f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(-4f, 0f, -15f), new Vector3(-8f, 0f, -32f), new Vector3(-4f, 0f, -15f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(-4f, 0f, -12f), new Vector3(-7f, 0f, -25f), new Vector3(-3f, 0f, -12f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(4f, 18f, -62f), new Vector3(8f, 24f, -82f), new Vector3(4f, 18f, -54f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -68f), new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -55f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-8f, -12f, 30f), new Vector3(-12f, -16f, 42f), new Vector3(-6f, -12f, 28f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -58f), new Vector3(0f, 0f, -72f), new Vector3(0f, 0f, -48f), Vector3.zero })
                }
            },
            {
                "SaveRight",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, 8f, 22f, 8f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, -8f, -18f, -6f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, 2f, 4f, 0f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, -12f, -24f, -12f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, 18f, 34f, 14f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, -2f, -5f, -1f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, 8f), new Vector3(0f, 0f, 18f), new Vector3(0f, 0f, 9f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(-2f, 0f, 12f), new Vector3(-5f, 0f, 28f), new Vector3(-2f, 0f, 13f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(-4f, 0f, 15f), new Vector3(-8f, 0f, 32f), new Vector3(-4f, 0f, 15f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(-4f, 0f, 12f), new Vector3(-7f, 0f, 25f), new Vector3(-3f, 0f, 12f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(8f, 12f, -30f), new Vector3(12f, 16f, -42f), new Vector3(6f, 12f, -28f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -58f), new Vector3(0f, 0f, -72f), new Vector3(0f, 0f, -48f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-4f, -18f, 62f), new Vector3(-8f, -24f, 82f), new Vector3(-4f, -18f, 54f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -68f), new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -55f), Vector3.zero })
                }
            },
            {
                "SaveLowCenter",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -18f, -34f, -18f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 26f, 48f, 22f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -4f, -8f, -3f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, -18f, -34f, -18f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, 26f, 48f, 22f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, -4f, -8f, -3f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(14f, 0f, 0f), new Vector3(24f, 0f, 0f), new Vector3(13f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(12f, 0f, 0f), new Vector3(20f, 0f, 0f), new Vector3(10f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(10f, 0f, 0f), new Vector3(16f, 0f, 0f), new Vector3(8f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(7f, 0f, 0f), new Vector3(12f, 0f, 0f), new Vector3(6f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(10f, 8f, -58f), new Vector3(22f, 12f, -72f), new Vector3(10f, 8f, -50f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -78f), new Vector3(0f, 0f, -96f), new Vector3(0f, 0f, -68f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-10f, -8f, 58f), new Vector3(-22f, -12f, 72f), new Vector3(-10f, -8f, 50f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -78f), new Vector3(0f, 0f, -96f), new Vector3(0f, 0f, -68f), Vector3.zero })
                }
            },
            {
                "SaveLowLeft",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -20f, -38f, -20f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 28f, 50f, 22f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -4f, -8f, -3f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, -8f, -16f, -8f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, 12f, 24f, 10f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, -2f, -4f, -1f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(7f, 0f, -12f), new Vector3(14f, 0f, -24f), new Vector3(8f, 0f, -12f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(8f, 0f, -16f), new Vector3(16f, 0f, -30f), new Vector3(8f, 0f, -15f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(7f, 0f, -18f), new Vector3(14f, 0f, -32f), new Vector3(7f, 0f, -16f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(5f, 0f, -12f), new Vector3(10f, 0f, -24f), new Vector3(5f, 0f, -12f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(18f, 12f, -54f), new Vector3(32f, 16f, -68f), new Vector3(16f, 12f, -48f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -98f), new Vector3(0f, 0f, -70f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-2f, -20f, 38f), new Vector3(-6f, -28f, 52f), new Vector3(-2f, -18f, 34f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -62f), new Vector3(0f, 0f, -78f), new Vector3(0f, 0f, -52f), Vector3.zero })
                }
            },
            {
                "SaveLowRight",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -8f, -16f, -8f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 12f, 24f, 10f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -2f, -4f, -1f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, -20f, -38f, -20f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, 28f, 50f, 22f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, -4f, -8f, -3f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(7f, 0f, 12f), new Vector3(14f, 0f, 24f), new Vector3(8f, 0f, 12f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(8f, 0f, 16f), new Vector3(16f, 0f, 30f), new Vector3(8f, 0f, 15f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(7f, 0f, 18f), new Vector3(14f, 0f, 32f), new Vector3(7f, 0f, 16f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(5f, 0f, 12f), new Vector3(10f, 0f, 24f), new Vector3(5f, 0f, 12f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(2f, 20f, -38f), new Vector3(6f, 28f, -52f), new Vector3(2f, 18f, -34f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -62f), new Vector3(0f, 0f, -78f), new Vector3(0f, 0f, -52f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-18f, -12f, 54f), new Vector3(-32f, -16f, 68f), new Vector3(-16f, -12f, 48f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -98f), new Vector3(0f, 0f, -70f), Vector3.zero })
                }
            },
            {
                "Stumble",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -14f, -20f, -8f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 20f, 28f, 10f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -3f, -5f, -1f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, 7f, 15f, 5f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, -6f, -12f, -4f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, 2f, 3f, 0f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -7f), new Vector3(0f, 0f, 10f), new Vector3(0f, 0f, 4f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(-6f, 0f, -10f), new Vector3(-4f, 0f, 14f), new Vector3(-2f, 0f, 6f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(-8f, 0f, -12f), new Vector3(-6f, 0f, 16f), new Vector3(-3f, 0f, 7f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(-5f, 0f, -8f), new Vector3(-4f, 0f, 10f), new Vector3(-2f, 0f, 5f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(12f, 10f, -42f), new Vector3(18f, 16f, -64f), new Vector3(8f, 10f, -30f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -48f), new Vector3(0f, 0f, -70f), new Vector3(0f, 0f, -38f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-8f, -14f, 38f), new Vector3(-14f, -18f, 56f), new Vector3(-6f, -12f, 28f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -42f), new Vector3(0f, 0f, -64f), new Vector3(0f, 0f, -34f), Vector3.zero })
                }
            },
            {
                "Fall",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -26f, -42f, -32f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 42f, 68f, 46f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -5f, -10f, -5f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, 18f, 34f, 22f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, -18f, -32f, -20f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, 4f, 7f, 4f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(18f, 0f, -12f), new Vector3(34f, 0f, -24f), new Vector3(30f, 0f, -18f), new Vector3(22f, 0f, -10f) }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(24f, 0f, -12f), new Vector3(48f, 0f, -24f), new Vector3(46f, 0f, -20f), new Vector3(36f, 0f, -12f) }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(30f, 0f, -14f), new Vector3(54f, 0f, -26f), new Vector3(52f, 0f, -20f), new Vector3(40f, 0f, -12f) }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(24f, 0f, -10f), new Vector3(44f, 0f, -20f), new Vector3(42f, 0f, -16f), new Vector3(32f, 0f, -8f) }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(18f, 16f, -58f), new Vector3(34f, 20f, -88f), new Vector3(30f, 18f, -74f), new Vector3(24f, 14f, -48f) }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -68f), new Vector3(0f, 0f, -92f), new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -56f) }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-14f, -18f, 52f), new Vector3(-28f, -22f, 82f), new Vector3(-24f, -20f, 68f), new Vector3(-18f, -16f, 42f) }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -62f), new Vector3(0f, 0f, -88f), new Vector3(0f, 0f, -76f), new Vector3(0f, 0f, -52f) })
                }
            },
            {
                "GetUp",
                new[]
                {
                    new BoneRotationSpec("Bip01_R_Thigh", 0f, -34f, -26f, -14f, 0f),
                    new BoneRotationSpec("Bip01_R_Calf", 0f, 62f, 46f, 22f, 0f),
                    new BoneRotationSpec("Bip01_R_Foot", 0f, -8f, -5f, -2f, 0f),
                    new BoneRotationSpec("Bip01_L_Thigh", 0f, -28f, -20f, -10f, 0f),
                    new BoneRotationSpec("Bip01_L_Calf", 0f, 54f, 40f, 18f, 0f),
                    new BoneRotationSpec("Bip01_L_Foot", 0f, -6f, -4f, -1f, 0f),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(26f, 0f, 0f), new Vector3(18f, 0f, 0f), new Vector3(8f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(34f, 0f, 0f), new Vector3(24f, 0f, 0f), new Vector3(12f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(40f, 0f, 0f), new Vector3(28f, 0f, 0f), new Vector3(14f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(30f, 0f, 0f), new Vector3(20f, 0f, 0f), new Vector3(10f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(18f, 10f, -54f), new Vector3(24f, 12f, -42f), new Vector3(12f, 8f, -26f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -88f), new Vector3(0f, 0f, -72f), new Vector3(0f, 0f, -42f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-18f, -10f, 54f), new Vector3(-24f, -12f, 42f), new Vector3(-12f, -8f, 26f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -88f), new Vector3(0f, 0f, -72f), new Vector3(0f, 0f, -42f), Vector3.zero })
                }
            },
            {
                "Header",
                new[]
                {
                    // A compact aerial-header pose: brace the legs, lift both
                    // arms for balance, lean back briefly, then drive the torso
                    // forward through the heading follow-through.
                    new BoneRotationSpec("Bip01_R_Thigh", new Vector3[] { Vector3.zero, new Vector3(12f, 0f, -5f), new Vector3(20f, 0f, -8f), new Vector3(8f, 0f, -3f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Calf", new Vector3[] { Vector3.zero, new Vector3(14f, 0f, 0f), new Vector3(24f, 0f, 0f), new Vector3(9f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Foot", new Vector3[] { Vector3.zero, new Vector3(-3f, 0f, 0f), new Vector3(-5f, 0f, 0f), new Vector3(-2f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Thigh", new Vector3[] { Vector3.zero, new Vector3(10f, 0f, 5f), new Vector3(16f, 0f, 8f), new Vector3(6f, 0f, 3f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Calf", new Vector3[] { Vector3.zero, new Vector3(12f, 0f, 0f), new Vector3(21f, 0f, 0f), new Vector3(8f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Foot", new Vector3[] { Vector3.zero, new Vector3(-2f, 0f, 0f), new Vector3(-4f, 0f, 0f), new Vector3(-1f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(-7f, 0f, 0f), new Vector3(12f, 0f, 0f), new Vector3(5f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(-10f, 0f, 0f), new Vector3(18f, 0f, 0f), new Vector3(7f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(-12f, 0f, 0f), new Vector3(22f, 0f, 0f), new Vector3(9f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(-8f, 0f, 0f), new Vector3(14f, 0f, 0f), new Vector3(6f, 0f, 0f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(8f, 18f, -48f), new Vector3(18f, 24f, -66f), new Vector3(8f, 16f, -42f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -52f), new Vector3(0f, 0f, -68f), new Vector3(0f, 0f, -44f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-8f, -18f, 48f), new Vector3(-18f, -24f, 66f), new Vector3(-8f, -16f, 42f), Vector3.zero }),
                    new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -52f), new Vector3(0f, 0f, -68f), new Vector3(0f, 0f, -44f), Vector3.zero })
                }
            }
        };

        definitions.Add("ThrowIn", new[]
        {
            new BoneRotationSpec("Bip01_R_Thigh", 0f, -5f, -12f, -4f, 0f),
            new BoneRotationSpec("Bip01_R_Calf", 0f, 8f, 18f, 7f, 0f),
            new BoneRotationSpec("Bip01_R_Foot", 0f, 0f, -3f, 0f, 0f),
            new BoneRotationSpec("Bip01_L_Thigh", 0f, 4f, 10f, 3f, 0f),
            new BoneRotationSpec("Bip01_L_Calf", 0f, -4f, -10f, -3f, 0f),
            new BoneRotationSpec("Bip01_L_Foot", 0f, 0f, 2f, 0f, 0f),
            new BoneRotationSpec("Bip01_Pelvis", new Vector3[] { Vector3.zero, new Vector3(-9f, 0f, 0f), new Vector3(-15f, 0f, 0f), new Vector3(7f, 0f, 0f), Vector3.zero }),
            new BoneRotationSpec("Bip01_Spine", new Vector3[] { Vector3.zero, new Vector3(-12f, 0f, 0f), new Vector3(-22f, 0f, 0f), new Vector3(15f, 0f, 0f), Vector3.zero }),
            new BoneRotationSpec("Bip01_Spine1", new Vector3[] { Vector3.zero, new Vector3(-14f, 0f, 0f), new Vector3(-26f, 0f, 0f), new Vector3(17f, 0f, 0f), Vector3.zero }),
            new BoneRotationSpec("Bip01_Spine2", new Vector3[] { Vector3.zero, new Vector3(-10f, 0f, 0f), new Vector3(-18f, 0f, 0f), new Vector3(12f, 0f, 0f), Vector3.zero }),
            new BoneRotationSpec("Bip01_R_UpperArm", new Vector3[] { Vector3.zero, new Vector3(8f, 0f, -82f), new Vector3(20f, 0f, -112f), new Vector3(4f, 0f, -48f), Vector3.zero }),
            new BoneRotationSpec("Bip01_R_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -104f), new Vector3(0f, 0f, -52f), Vector3.zero }),
            new BoneRotationSpec("Bip01_L_UpperArm", new Vector3[] { Vector3.zero, new Vector3(-8f, 0f, 82f), new Vector3(-20f, 0f, 112f), new Vector3(-4f, 0f, 48f), Vector3.zero }),
            new BoneRotationSpec("Bip01_L_Forearm", new Vector3[] { Vector3.zero, new Vector3(0f, 0f, -82f), new Vector3(0f, 0f, -104f), new Vector3(0f, 0f, -52f), Vector3.zero })
        });

        if (normalizedTimes.Length == 0 || normalizedTimes[0] < 0f ||
            normalizedTimes[normalizedTimes.Length - 1] > 1f)
        {
            Debug.LogError("[Be A Legend] Generated action key-time profile is empty or outside normalized clip bounds.", root);
            return false;
        }

        foreach (KeyValuePair<string, BoneRotationSpec[]> definition in definitions)
        {
            if (definition.Value == null || definition.Value.Length == 0)
            {
                Debug.LogError("[Be A Legend] Generated action has an empty bone specification: " + definition.Key, root);
                return false;
            }

            var uniqueActionBones = new HashSet<string>(System.StringComparer.OrdinalIgnoreCase);
            foreach (BoneRotationSpec spec in definition.Value)
            {
                if (spec == null || string.IsNullOrEmpty(spec.BoneName) ||
                    !bones.ContainsKey(spec.BoneName) ||
                    spec.EulerOffsets == null || spec.EulerOffsets.Length != normalizedTimes.Length ||
                    !uniqueActionBones.Add(spec.BoneName))
                {
                    Debug.LogError("[Be A Legend] Generated action has a missing bone, duplicate bone, or mismatched key count: " +
                        definition.Key + " / " + (spec == null ? "null" : spec.BoneName), root);
                    return false;
                }

                foreach (Vector3 offset in spec.EulerOffsets)
                {
                    if (!IsFiniteFloat(offset.x) || !IsFiniteFloat(offset.y) || !IsFiniteFloat(offset.z))
                    {
                        Debug.LogError("[Be A Legend] Generated action contains a non-finite Euler offset: " +
                            definition.Key + " / " + spec.BoneName, root);
                        return false;
                    }
                }
            }
        }

        if (!AssetDatabase.IsValidFolder(stagingActionFolder))
        {
            Debug.LogError("[Be A Legend] Staging action folder is missing: " + stagingActionFolder, root);
            return false;
        }

        foreach (string requiredName in GeneratedActionNames)
        {
            if (!definitions.ContainsKey(requiredName))
            {
                AssetDatabase.DeleteAsset(stagingActionFolder);
                Debug.LogError("[Be A Legend] Internal generated-action definition is missing: " + requiredName, root);
                return false;
            }
        }

        foreach (string actionName in GeneratedActionNames)
        {
            BoneRotationSpec[] specs = definitions[actionName];
            float duration = actionName == "Shoot" ? 0.82f :
                actionName == "Pass" ? 0.62f :
                actionName == "ThrowIn" ? 0.94f :
                actionName == "Header" ? 0.64f :
                actionName == "Tackle" ? 0.78f :
                actionName == "Dribble" ? 0.52f :
                actionName == "Catch" ? 0.78f :
                actionName == "Stumble" ? 0.42f :
                actionName == "Fall" ? 0.74f :
                actionName == "GetUp" ? 0.88f :
                actionName.StartsWith("SaveLow", System.StringComparison.Ordinal) ? 0.96f : 0.86f;

            AnimationClip clip = new AnimationClip();
            clip.name = actionName + "_Generic";
            clip.frameRate = 30f;
            clip.legacy = false;
            clip.wrapMode = WrapMode.Once;
            AnimationClipSettings clipSettings = AnimationUtility.GetAnimationClipSettings(clip);
            clipSettings.startTime = 0f;
            clipSettings.stopTime = duration;
            clipSettings.loopTime = false;
            clipSettings.loopBlend = false;
            AnimationUtility.SetAnimationClipSettings(clip, clipSettings);

            foreach (BoneRotationSpec spec in specs)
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
                    Quaternion rotation = baseRotation * Quaternion.Euler(spec.EulerOffsets[key]);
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

            // Ball actions, aerial headers, and slide tackles resolve their
            // gameplay effect at the authored contact frame instead of at button-press time.
            if (actionName == "Shoot" || actionName == "Pass")
            {
                var contactEvent = new AnimationEvent
                {
                    functionName = "OnFootballBallContact",
                    time = duration * BallContactNormalizedTime
                };
                AnimationUtility.SetAnimationEvents(clip, new[] { contactEvent });
            }
            else if (actionName == "ThrowIn")
            {
                var throwInEvent = new AnimationEvent
                {
                    functionName = "OnFootballThrowInContact",
                    time = duration * ThrowInContactNormalizedTime
                };
                AnimationUtility.SetAnimationEvents(clip, new[] { throwInEvent });
            }
            else if (actionName == "Tackle")
            {
                var tackleEvent = new AnimationEvent
                {
                    functionName = "OnFootballTackleContact",
                    time = duration * TackleContactNormalizedTime
                };
                AnimationUtility.SetAnimationEvents(clip, new[] { tackleEvent });
            }
            else if (actionName == "Header")
            {
                var headerEvent = new AnimationEvent
                {
                    functionName = "OnFootballHeaderContact",
                    time = duration * BallContactNormalizedTime
                };
                AnimationUtility.SetAnimationEvents(clip, new[] { headerEvent });
            }
            else if (actionName == "Dribble")
            {
                var dribbleEvent = new AnimationEvent
                {
                    functionName = "OnFootballDribbleContact",
                    time = duration * DribbleContactNormalizedTime
                };
                AnimationUtility.SetAnimationEvents(clip, new[] { dribbleEvent });
            }
            else if (actionName == "Catch" ||
                actionName.StartsWith("Save", System.StringComparison.Ordinal))
            {
                var keeperEvent = new AnimationEvent
                {
                    functionName = "OnFootballKeeperContact",
                    time = duration * GoalkeeperContactNormalizedTime
                };
                AnimationUtility.SetAnimationEvents(clip, new[] { keeperEvent });
            }

            EditorCurveBinding[] bindings = AnimationUtility.GetCurveBindings(clip);
            int expectedCurveCount = specs.Length * 4;
            if (bindings.Length != expectedCurveCount)
            {
                Object.DestroyImmediate(clip);
                AssetDatabase.DeleteAsset(stagingActionFolder);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Staged " + actionName + " has " + bindings.Length +
                    " curves; exactly " + expectedCurveCount + " local-rotation curves are required.", root);
                return false;
            }

            foreach (EditorCurveBinding binding in bindings)
            {
                Transform target = string.IsNullOrEmpty(binding.path)
                    ? root.transform
                    : root.transform.Find(binding.path);
                if (binding.type != typeof(Transform) ||
                    !binding.propertyName.StartsWith("m_LocalRotation.", System.StringComparison.Ordinal) ||
                    target == null)
                {
                    Object.DestroyImmediate(clip);
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Staged " + actionName +
                        " contains an invalid rotation binding or unresolved source path: " + binding.path, root);
                    return false;
                }
            }

            string stagedPath = stagingActionFolder + "/" + actionName + "_Generic.anim";
            try
            {
                AssetDatabase.CreateAsset(clip, stagedPath);
            }
            catch (System.Exception exception)
            {
                if (clip != null && !AssetDatabase.Contains(clip))
                    Object.DestroyImmediate(clip);
                AssetDatabase.DeleteAsset(stagingActionFolder);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Could not stage " + actionName +
                    ". Details: " + exception.Message, root);
                return false;
            }
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        foreach (string actionName in GeneratedActionNames)
        {
            string stagedPath = stagingActionFolder + "/" + actionName + "_Generic.anim";
            AnimationClip stagedClip = AssetDatabase.LoadAssetAtPath<AnimationClip>(stagedPath);
            AnimationClipSettings stagedSettings = stagedClip != null
                ? AnimationUtility.GetAnimationClipSettings(stagedClip)
                : null;
            EditorCurveBinding[] stagedBindings = stagedClip != null
                ? AnimationUtility.GetCurveBindings(stagedClip)
                : new EditorCurveBinding[0];

            if (stagedClip == null || stagedClip.legacy || stagedClip.length <= 0f ||
                stagedSettings == null || stagedSettings.loopTime ||
                stagedBindings.Length != definitions[actionName].Length * 4)
            {
                AssetDatabase.DeleteAsset(stagingActionFolder);
                generatedClips.Clear();
                Debug.LogError("[Be A Legend] Staged action verification failed for " + actionName +
                    ". The complete staged action set was discarded.", root);
                return false;
            }

            if (actionName == "Shoot" || actionName == "Pass")
            {
                AnimationEvent[] contactEvents = AnimationUtility.GetAnimationEvents(stagedClip);
                if (contactEvents == null || contactEvents.Length != 1 ||
                    contactEvents[0].functionName != "OnFootballBallContact" ||
                    Mathf.Abs(contactEvents[0].time - stagedClip.length * BallContactNormalizedTime) > 0.02f)
                {
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Staged " + actionName +
                        " is missing its correctly timed football contact AnimationEvent.", root);
                    return false;
                }
            }
            else if (actionName == "Tackle")
            {
                AnimationEvent[] tackleEvents = AnimationUtility.GetAnimationEvents(stagedClip);
                if (tackleEvents == null || tackleEvents.Length != 1 ||
                    tackleEvents[0].functionName != "OnFootballTackleContact" ||
                    Mathf.Abs(tackleEvents[0].time - stagedClip.length * TackleContactNormalizedTime) > 0.02f)
                {
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Staged Tackle is missing its correctly timed slide-contact AnimationEvent.", root);
                    return false;
                }
            }
            else if (actionName == "ThrowIn")
            {
                AnimationEvent[] throwInEvents = AnimationUtility.GetAnimationEvents(stagedClip);
                if (throwInEvents == null || throwInEvents.Length != 1 ||
                    throwInEvents[0].functionName != "OnFootballThrowInContact" ||
                    Mathf.Abs(throwInEvents[0].time - stagedClip.length * ThrowInContactNormalizedTime) > 0.02f)
                {
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Staged ThrowIn is missing its correctly timed throw-release AnimationEvent.", root);
                    return false;
                }
            }
            else if (actionName == "Header")
            {
                AnimationEvent[] headerEvents = AnimationUtility.GetAnimationEvents(stagedClip);
                if (headerEvents == null || headerEvents.Length != 1 ||
                    headerEvents[0].functionName != "OnFootballHeaderContact" ||
                    Mathf.Abs(headerEvents[0].time - stagedClip.length * BallContactNormalizedTime) > 0.02f)
                {
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Staged Header is missing its correctly timed aerial-contact AnimationEvent.", root);
                    return false;
                }
            }
            else if (actionName == "Dribble")
            {
                AnimationEvent[] dribbleEvents = AnimationUtility.GetAnimationEvents(stagedClip);
                if (dribbleEvents == null || dribbleEvents.Length != 1 ||
                    dribbleEvents[0].functionName != "OnFootballDribbleContact" ||
                    Mathf.Abs(dribbleEvents[0].time - stagedClip.length * DribbleContactNormalizedTime) > 0.02f)
                {
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Staged Dribble is missing its correctly timed foot-touch AnimationEvent.", root);
                    return false;
                }
            }
            else if (actionName == "Catch" ||
                actionName.StartsWith("Save", System.StringComparison.Ordinal))
            {
                AnimationEvent[] keeperEvents = AnimationUtility.GetAnimationEvents(stagedClip);
                if (keeperEvents == null || keeperEvents.Length != 1 ||
                    keeperEvents[0].functionName != "OnFootballKeeperContact" ||
                    Mathf.Abs(keeperEvents[0].time - stagedClip.length * GoalkeeperContactNormalizedTime) > 0.02f)
                {
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Staged goalkeeper action " + actionName +
                        " is missing its correctly timed keeper-contact AnimationEvent.", root);
                    return false;
                }
            }

            foreach (EditorCurveBinding binding in stagedBindings)
            {
                Transform target = string.IsNullOrEmpty(binding.path)
                    ? root.transform
                    : root.transform.Find(binding.path);
                if (binding.type != typeof(Transform) ||
                    !binding.propertyName.StartsWith("m_LocalRotation.", System.StringComparison.Ordinal) ||
                    target == null)
                {
                    AssetDatabase.DeleteAsset(stagingActionFolder);
                    generatedClips.Clear();
                    Debug.LogError("[Be A Legend] Reloaded staged action " + actionName +
                        " contains an invalid curve binding: " + binding.path, root);
                    return false;
                }
            }

            generatedClips.Add(actionName, stagedClip);
        }

        Debug.Log("[Be A Legend] Staged all 15 Generic football, goalkeeper, aerial-header, and recovery action clips. They are not approved or installed until the complete Player build transaction succeeds.", root);
        return true;
    }

    private static AnimatorController BuildLocomotionController(
        Dictionary<string, AnimationClip> requiredClips,
        Dictionary<string, AnimationClip> generatedFootballClips,
        string controllerAssetPath)
    {
        Object[] assets = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        AnimationClip idle = requiredClips["idle"];
        AnimationClip walk = requiredClips["walk"];
        AnimationClip run = requiredClips["run"];

        if (AssetDatabase.LoadAssetAtPath<AnimatorController>(controllerAssetPath) != null)
        {
            Debug.LogError("[Be A Legend] Refusing to overwrite an existing staged Animator Controller: " + controllerAssetPath);
            return null;
        }

        AnimatorController controller = AnimatorController.CreateAnimatorControllerAtPath(controllerAssetPath);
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

        // Football and goalkeeper actions use authored clips on the exact source Generic rig.
        AddActionState(machine, locomotion, controller, "Shoot", generatedFootballClips["Shoot"]);
        AddActionState(machine, locomotion, controller, "Pass", generatedFootballClips["Pass"]);
        AddActionState(machine, locomotion, controller, "ThrowIn", generatedFootballClips["ThrowIn"]);
        AddActionState(machine, locomotion, controller, "Tackle", generatedFootballClips["Tackle"]);
        AddActionState(machine, locomotion, controller, "Dribble", generatedFootballClips["Dribble"]);
        AddActionState(machine, locomotion, controller, "Catch", generatedFootballClips["Catch"]);
        AddActionState(machine, locomotion, controller, "SaveCenter", generatedFootballClips["SaveCenter"]);
        AddActionState(machine, locomotion, controller, "SaveLeft", generatedFootballClips["SaveLeft"]);
        AddActionState(machine, locomotion, controller, "SaveRight", generatedFootballClips["SaveRight"]);
        AddActionState(machine, locomotion, controller, "SaveLowCenter", generatedFootballClips["SaveLowCenter"]);
        AddActionState(machine, locomotion, controller, "SaveLowLeft", generatedFootballClips["SaveLowLeft"]);
        AddActionState(machine, locomotion, controller, "SaveLowRight", generatedFootballClips["SaveLowRight"]);
        AddActionState(machine, locomotion, controller, "Stumble", generatedFootballClips["Stumble"]);
        AddActionState(machine, locomotion, controller, "Fall", generatedFootballClips["Fall"]);
        AddActionState(machine, locomotion, controller, "GetUp", generatedFootballClips["GetUp"]);
        AddActionState(machine, locomotion, controller, "Header", generatedFootballClips["Header"]);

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

    private static bool EnsureFolder(string parentFolder, string childName)
    {
        string path = parentFolder + "/" + childName;
        if (!AssetDatabase.IsValidFolder(path))
            AssetDatabase.CreateFolder(parentFolder, childName);
        return AssetDatabase.IsValidFolder(path);
    }

    private static bool EnsureBuildFolders()
    {
        if (!AssetDatabase.IsValidFolder("Assets/Resources"))
            AssetDatabase.CreateFolder("Assets", "Resources");
        if (!AssetDatabase.IsValidFolder("Assets/Resources"))
            return false;

        if (!AssetDatabase.IsValidFolder("Assets/Editor"))
            AssetDatabase.CreateFolder("Assets", "Editor");
        if (!AssetDatabase.IsValidFolder("Assets/Editor"))
            return false;

        if (!AssetDatabase.IsValidFolder(OutputFolder) &&
            !EnsureFolder("Assets/Resources", "Players"))
            return false;

        if (!EnsureFolder(OutputFolder, "GeneratedActions"))
            return false;

        // Do not create staging before interrupted-build recovery. Recovery uses
        // staged-file existence to distinguish old final assets from new installs.
        return true;
    }

    private static List<BuildAssetEntry> GetBuildAssetEntries()
    {
        var entries = new List<BuildAssetEntry>();
        entries.Add(new BuildAssetEntry(StagingAvatarPath, AvatarPath,
            BuildBackupFolder + "/BeALegendAvatar.asset"));
        entries.Add(new BuildAssetEntry(StagingControllerPath, ControllerPath,
            BuildBackupFolder + "/BeALegend.controller"));
        entries.Add(new BuildAssetEntry(StagingOutputPath, OutputPath,
            BuildBackupFolder + "/BeALegendPlayer.prefab"));

        foreach (string actionName in GeneratedActionNames)
        {
            string fileName = actionName + "_Generic.anim";
            entries.Add(new BuildAssetEntry(
                StagingGeneratedActionFolder + "/" + fileName,
                GeneratedActionFolder + "/" + fileName,
                BuildBackupFolder + "/GeneratedActions/" + fileName));
        }
        return entries;
    }

    private static bool HasAssetAtPath(string path)
    {
        return AssetDatabase.LoadMainAssetAtPath(path) != null;
    }

    private static bool ValidateBuildAssets(string rootFolder, out string problem)
    {
        problem = null;
        string avatarPath = rootFolder + "/BeALegendAvatar.asset";
        string controllerPath = rootFolder + "/BeALegend.controller";
        string prefabPath = rootFolder + "/BeALegendPlayer.prefab";
        string actionFolder = rootFolder + "/GeneratedActions";

        Avatar avatar = AssetDatabase.LoadAssetAtPath<Avatar>(avatarPath);
        AnimatorController controller = AssetDatabase.LoadAssetAtPath<AnimatorController>(controllerPath);
        GameObject prefab = AssetDatabase.LoadAssetAtPath<GameObject>(prefabPath);

        if (avatar == null || !avatar.isValid || avatar.isHuman)
        {
            problem = "Generic Avatar is missing, invalid, or Humanoid: " + avatarPath;
            return false;
        }

        if (controller == null)
        {
            problem = "Animator Controller is missing: " + controllerPath;
            return false;
        }

        string[] requiredParameterNames = { "Speed", "Sprint", "Moving" };
        AnimatorControllerParameterType[] requiredParameterTypes =
        {
            AnimatorControllerParameterType.Float,
            AnimatorControllerParameterType.Bool,
            AnimatorControllerParameterType.Bool
        };
        for (int parameterIndex = 0; parameterIndex < requiredParameterNames.Length; parameterIndex++)
        {
            bool parameterFound = false;
            foreach (AnimatorControllerParameter parameter in controller.parameters)
            {
                if (parameter.name == requiredParameterNames[parameterIndex] &&
                    parameter.type == requiredParameterTypes[parameterIndex])
                {
                    parameterFound = true;
                    break;
                }
            }

            if (!parameterFound)
            {
                problem = "Animator Controller is missing a required locomotion parameter or has the wrong type: " +
                    requiredParameterNames[parameterIndex];
                return false;
            }
        }

        if (controller.layers == null || controller.layers.Length == 0 ||
            controller.layers[0].stateMachine == null)
        {
            problem = "Animator Controller has no usable Base Layer state machine.";
            return false;
        }

        ChildAnimatorState[] controllerStates = controller.layers[0].stateMachine.states;
        AnimatorState defaultState = controller.layers[0].stateMachine.defaultState;
        bool hasLocomotionState = false;
        foreach (ChildAnimatorState childState in controllerStates)
        {
            if (childState.state != null && childState.state.name == "Locomotion" &&
                childState.state.motion is BlendTree)
            {
                hasLocomotionState = true;
                break;
            }
        }

        if (!hasLocomotionState || defaultState == null ||
            defaultState.name != "Locomotion" || defaultState.motion == null)
        {
            problem = "Animator Controller does not have a valid default Locomotion BlendTree state.";
            return false;
        }

        foreach (string actionName in GeneratedActionNames)
        {
            bool hasActionState = false;
            AnimationClip expectedClip = AssetDatabase.LoadAssetAtPath<AnimationClip>(
                actionFolder + "/" + actionName + "_Generic.anim");
            foreach (ChildAnimatorState childState in controllerStates)
            {
                if (childState.state != null && childState.state.name == actionName &&
                    childState.state.motion == expectedClip && expectedClip != null)
                {
                    hasActionState = true;
                    break;
                }
            }

            bool hasActionTrigger = false;
            foreach (AnimatorControllerParameter parameter in controller.parameters)
            {
                if (parameter.name == actionName + "Trigger" &&
                    parameter.type == AnimatorControllerParameterType.Trigger)
                {
                    hasActionTrigger = true;
                    break;
                }
            }

            if (!hasActionState || !hasActionTrigger)
            {
                problem = "Animator Controller is missing the generated state, matching clip, or trigger for action: " +
                    actionName;
                return false;
            }
        }

        string[] requiredRuntimeActions =
        {
            "IdleVariant2", "IdleVariant3", "Cheer", "Clap", "Dance", "Talk", "Wave",
            "Shoot", "Pass", "ThrowIn", "Tackle", "Dribble", "Catch",
            "SaveCenter", "SaveLeft", "SaveRight", "SaveLowCenter", "SaveLowLeft",
            "SaveLowRight", "Stumble", "Fall", "GetUp", "Header"
        };
        foreach (string actionName in requiredRuntimeActions)
        {
            string requiredTrigger = actionName + "Trigger";
            bool foundTrigger = false;
            foreach (AnimatorControllerParameter parameter in controller.parameters)
            {
                if (parameter.name == requiredTrigger &&
                    parameter.type == AnimatorControllerParameterType.Trigger)
                {
                    foundTrigger = true;
                    break;
                }
            }

            if (!foundTrigger)
            {
                problem = "Animator Controller is missing runtime action trigger: " + requiredTrigger;
                return false;
            }
        }

        if (prefab == null)
        {
            problem = "Player Prefab is missing: " + prefabPath;
            return false;
        }

        Animator[] animators = prefab.GetComponentsInChildren<Animator>(true);
        bool hasMatchingAnimator = false;
        bool hasContactRelay = false;
        foreach (Animator candidate in animators)
        {
            if (candidate == null) continue;
            if (candidate.avatar == avatar && candidate.runtimeAnimatorController == controller)
            {
                hasMatchingAnimator = true;
                if (candidate.GetComponent<FootballerAnimationEventRelay>() != null)
                    hasContactRelay = true;
            }
        }
        if (!hasMatchingAnimator)
        {
            problem = "The staged Player Prefab does not reference the matching Generic Avatar and Animator Controller.";
            return false;
        }
        if (!hasContactRelay)
        {
            problem = "The staged Player Prefab is missing FootballerAnimationEventRelay on the Animator GameObject.";
            return false;
        }

        bool hasRightContactFoot = false;
        Transform[] prefabHierarchy = prefab.GetComponentsInChildren<Transform>(true);
        foreach (Transform bone in prefabHierarchy)
        {
            if (bone != null && bone.name == "Bip01_R_Foot")
            {
                hasRightContactFoot = true;
                break;
            }
        }
        if (!hasRightContactFoot)
        {
            problem = "The staged Player Prefab is missing the exact Generic contact-foot bone Bip01_R_Foot.";
            return false;
        }

        foreach (string actionName in GeneratedActionNames)
        {
            string clipPath = actionFolder + "/" + actionName + "_Generic.anim";
            AnimationClip clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(clipPath);
            AnimationClipSettings settings = clip != null
                ? AnimationUtility.GetAnimationClipSettings(clip)
                : null;
            EditorCurveBinding[] bindings = clip != null
                ? AnimationUtility.GetCurveBindings(clip)
                : new EditorCurveBinding[0];

            int expectedCurveCount = actionName == "Tackle" || actionName == "Catch" ||
                actionName.StartsWith("Save", System.StringComparison.Ordinal) ||
                actionName == "Stumble" || actionName == "Fall" || actionName == "GetUp" ||
                actionName == "Header" || actionName == "ThrowIn"
                ? GoalkeeperActionBoneCount * 4 : 24;
            if (clip == null || clip.legacy || clip.length <= 0f ||
                settings == null || settings.loopTime || bindings.Length != expectedCurveCount)
            {
                problem = "Generated action clip is missing or invalid: " + clipPath +
                    " (expected " + expectedCurveCount + " rotation curves).";
                return false;
            }

            if (actionName == "Shoot" || actionName == "Pass")
            {
                AnimationEvent[] contactEvents = AnimationUtility.GetAnimationEvents(clip);
                if (contactEvents == null || contactEvents.Length != 1 ||
                    contactEvents[0].functionName != "OnFootballBallContact" ||
                    Mathf.Abs(contactEvents[0].time - clip.length * BallContactNormalizedTime) > 0.02f)
                {
                    problem = "Generated action clip has no valid ball-contact AnimationEvent: " + clipPath;
                    return false;
                }
            }
            else if (actionName == "Tackle")
            {
                AnimationEvent[] tackleEvents = AnimationUtility.GetAnimationEvents(clip);
                if (tackleEvents == null || tackleEvents.Length != 1 ||
                    tackleEvents[0].functionName != "OnFootballTackleContact" ||
                    Mathf.Abs(tackleEvents[0].time - clip.length * TackleContactNormalizedTime) > 0.02f)
                {
                    problem = "Generated Tackle clip has no valid slide-contact AnimationEvent: " + clipPath;
                    return false;
                }
            }
            else if (actionName == "ThrowIn")
            {
                AnimationEvent[] throwInEvents = AnimationUtility.GetAnimationEvents(clip);
                if (throwInEvents == null || throwInEvents.Length != 1 ||
                    throwInEvents[0].functionName != "OnFootballThrowInContact" ||
                    Mathf.Abs(throwInEvents[0].time - clip.length * ThrowInContactNormalizedTime) > 0.02f)
                {
                    problem = "Generated ThrowIn clip has no valid throw-release AnimationEvent: " + clipPath;
                    return false;
                }
            }
            else if (actionName == "Header")
            {
                AnimationEvent[] headerEvents = AnimationUtility.GetAnimationEvents(clip);
                if (headerEvents == null || headerEvents.Length != 1 ||
                    headerEvents[0].functionName != "OnFootballHeaderContact" ||
                    Mathf.Abs(headerEvents[0].time - clip.length * BallContactNormalizedTime) > 0.02f)
                {
                    problem = "Generated Header clip has no valid aerial-contact AnimationEvent: " + clipPath;
                    return false;
                }
            }
            else if (actionName == "Dribble")
            {
                AnimationEvent[] dribbleEvents = AnimationUtility.GetAnimationEvents(clip);
                if (dribbleEvents == null || dribbleEvents.Length != 1 ||
                    dribbleEvents[0].functionName != "OnFootballDribbleContact" ||
                    Mathf.Abs(dribbleEvents[0].time - clip.length * DribbleContactNormalizedTime) > 0.02f)
                {
                    problem = "Generated Dribble clip has no valid foot-touch AnimationEvent: " + clipPath;
                    return false;
                }
            }
            else if (actionName == "Catch" ||
                actionName.StartsWith("Save", System.StringComparison.Ordinal))
            {
                AnimationEvent[] keeperEvents = AnimationUtility.GetAnimationEvents(clip);
                if (keeperEvents == null || keeperEvents.Length != 1 ||
                    keeperEvents[0].functionName != "OnFootballKeeperContact" ||
                    Mathf.Abs(keeperEvents[0].time - clip.length * GoalkeeperContactNormalizedTime) > 0.02f)
                {
                    problem = "Generated goalkeeper action has no valid keeper-contact AnimationEvent: " + clipPath;
                    return false;
                }
            }

            foreach (EditorCurveBinding binding in bindings)
            {
                Transform target = string.IsNullOrEmpty(binding.path)
                    ? prefab.transform
                    : prefab.transform.Find(binding.path);
                if (binding.type != typeof(Transform) ||
                    !binding.propertyName.StartsWith("m_LocalRotation.", System.StringComparison.Ordinal) ||
                    target == null)
                {
                    problem = "Generated action clip has an unresolved or unsupported curve: " +
                        actionName + " / " + binding.path + " / " + binding.propertyName;
                    return false;
                }

                AnimationCurve curve = AnimationUtility.GetEditorCurve(clip, binding);
                if (!HasValidCurveKeys(curve, clip.length))
                {
                    problem = "Generated action clip contains invalid key times or values: " +
                        actionName + " / " + binding.path + " / " + binding.propertyName;
                    return false;
                }
            }

            string requiredTrigger = actionName + "Trigger";
            bool hasTrigger = false;
            foreach (AnimatorControllerParameter parameter in controller.parameters)
            {
                if (parameter.type == AnimatorControllerParameterType.Trigger &&
                    parameter.name == requiredTrigger)
                {
                    hasTrigger = true;
                    break;
                }
            }
            if (!hasTrigger)
            {
                problem = "Animator Controller is missing required trigger: " + requiredTrigger;
                return false;
            }

            bool stateUsesClip = false;
            foreach (ChildAnimatorState childState in controllerStates)
            {
                if (childState.state != null && childState.state.name == actionName &&
                    childState.state.motion == clip)
                {
                    stateUsesClip = true;
                    break;
                }
            }

            if (!stateUsesClip)
            {
                problem = "Animator Controller state '" + actionName +
                    "' is not wired to its matching generated clip.";
                return false;
            }
        }

        return true;
    }

    private static bool RollbackBuildSwap(
        List<string> installedFinalPaths,
        List<KeyValuePair<string, string>> backedUpAssets,
        List<BuildAssetEntry> entries)
    {
        bool rollbackSucceeded = true;

        for (int i = installedFinalPaths.Count - 1; i >= 0; i--)
        {
            string installedPath = installedFinalPaths[i];
            if (HasAssetAtPath(installedPath) && !AssetDatabase.DeleteAsset(installedPath))
            {
                rollbackSucceeded = false;
                Debug.LogError("[Be A Legend] Could not remove new build asset during rollback: " + installedPath);
            }
        }

        for (int i = backedUpAssets.Count - 1; i >= 0; i--)
        {
            string finalPath = backedUpAssets[i].Key;
            string backupPath = backedUpAssets[i].Value;
            if (!HasAssetAtPath(backupPath))
                continue;

            if (HasAssetAtPath(finalPath))
            {
                rollbackSucceeded = false;
                Debug.LogError("[Be A Legend] Cannot restore previous build asset because its final path is occupied: " + finalPath);
                continue;
            }

            string moveError = AssetDatabase.MoveAsset(backupPath, finalPath);
            if (!string.IsNullOrEmpty(moveError))
            {
                rollbackSucceeded = false;
                Debug.LogError("[Be A Legend] Could not restore build backup '" + backupPath +
                    "' to '" + finalPath + "': " + moveError);
            }
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        if (rollbackSucceeded)
        {
            if (AssetDatabase.IsValidFolder(BuildStagingFolder))
                AssetDatabase.DeleteAsset(BuildStagingFolder);
            if (AssetDatabase.IsValidFolder(BuildBackupFolder))
                AssetDatabase.DeleteAsset(BuildBackupFolder);
        }

        return rollbackSucceeded;
    }

    private static string GetAbsoluteBuildManifestPath()
    {
        string relativePath = BuildManifestPath.Substring("Assets/".Length)
            .Replace('/', System.IO.Path.DirectorySeparatorChar);
        return System.IO.Path.Combine(Application.dataPath, relativePath);
    }

    private static bool WriteBuildTransactionManifest(
        List<BuildAssetEntry> entries,
        out string problem)
    {
        problem = null;
        var lines = new List<string>();
        foreach (BuildAssetEntry entry in entries)
        {
            bool hadOriginal = HasAssetAtPath(entry.FinalPath);
            lines.Add(entry.FinalPath + "\t" + (hadOriginal ? "1" : "0"));
        }

        try
        {
            string absolutePath = GetAbsoluteBuildManifestPath();
            System.IO.File.WriteAllLines(absolutePath, lines.ToArray());
            AssetDatabase.Refresh();
            if (!System.IO.File.Exists(absolutePath))
            {
                problem = "The Player build transaction manifest could not be verified after writing.";
                return false;
            }
        }
        catch (System.Exception exception)
        {
            problem = "Could not write the Player build transaction manifest: " + exception.Message;
            return false;
        }

        return true;
    }

    private static bool TryReadBuildTransactionManifest(
        List<BuildAssetEntry> entries,
        out Dictionary<string, bool> originalAssets,
        out string problem)
    {
        originalAssets = new Dictionary<string, bool>(System.StringComparer.Ordinal);
        problem = null;
        string absolutePath = GetAbsoluteBuildManifestPath();

        if (!System.IO.File.Exists(absolutePath))
        {
            problem = "The build transaction manifest is missing.";
            return false;
        }

        try
        {
            string[] lines = System.IO.File.ReadAllLines(absolutePath);
            foreach (string line in lines)
            {
                if (string.IsNullOrEmpty(line))
                    continue;

                string[] fields = line.Split('\t');
                if (fields.Length != 2 || (fields[1] != "0" && fields[1] != "1") ||
                    originalAssets.ContainsKey(fields[0]))
                {
                    problem = "The build transaction manifest contains an invalid or duplicate entry.";
                    return false;
                }

                originalAssets.Add(fields[0], fields[1] == "1");
            }
        }
        catch (System.Exception exception)
        {
            problem = "Could not read the Player build transaction manifest: " + exception.Message;
            return false;
        }

        if (originalAssets.Count != entries.Count)
        {
            problem = "The build transaction manifest does not describe every expected Player asset.";
            return false;
        }

        foreach (BuildAssetEntry entry in entries)
        {
            if (!originalAssets.ContainsKey(entry.FinalPath))
            {
                problem = "The build transaction manifest is missing an entry for: " + entry.FinalPath;
                return false;
            }
        }

        return true;
    }

    private static bool TryRecoverInterruptedBuild()
    {
        if (!AssetDatabase.IsValidFolder(BuildBackupFolder))
            return true;

        // Reconcile on-disk files and .meta data before interpreting the recovery manifest.
        AssetDatabase.Refresh();

        string validationProblem;
        if (ValidateBuildAssets(OutputFolder, out validationProblem))
        {
            // All final assets are valid, so the previous transaction had completed
            // and only its backup cleanup was interrupted.
            if (AssetDatabase.DeleteAsset(BuildBackupFolder))
            {
                if (AssetDatabase.IsValidFolder(BuildStagingFolder))
                    AssetDatabase.DeleteAsset(BuildStagingFolder);
                AssetDatabase.Refresh();
                Debug.LogWarning("[Be A Legend] Removed a leftover backup after verifying the complete installed Player build.");
                return true;
            }

            Debug.LogError("[Be A Legend] Final Player build is valid, but leftover backup cleanup failed: " + BuildBackupFolder);
            return false;
        }

        List<BuildAssetEntry> entries = GetBuildAssetEntries();
        Dictionary<string, bool> originalAssets;
        string manifestProblem;
        if (!TryReadBuildTransactionManifest(entries, out originalAssets, out manifestProblem))
        {
            bool anyBackupAsset = false;
            foreach (BuildAssetEntry entry in entries)
                if (HasAssetAtPath(entry.BackupPath))
                    anyBackupAsset = true;

            if (!anyBackupAsset)
            {
                // A missing manifest is safe to clean only when no final asset was moved.
                if (AssetDatabase.DeleteAsset(BuildBackupFolder))
                {
                    if (AssetDatabase.IsValidFolder(BuildStagingFolder))
                        AssetDatabase.DeleteAsset(BuildStagingFolder);
                    AssetDatabase.Refresh();
                    Debug.LogWarning("[Be A Legend] Removed an empty pre-transaction backup folder; no previous Player asset had been moved.");
                    return true;
                }
            }

            Debug.LogError("[Be A Legend] Interrupted build recovery stopped: " + manifestProblem +
                ". Backup files were preserved; no ambiguous final asset was deleted.");
            return false;
        }

        bool restored = true;
        for (int i = entries.Count - 1; i >= 0; i--)
        {
            BuildAssetEntry entry = entries[i];
            bool hadOriginal = originalAssets[entry.FinalPath];
            bool backupExists = HasAssetAtPath(entry.BackupPath);
            bool stagingExists = HasAssetAtPath(entry.StagedPath);
            bool finalExists = HasAssetAtPath(entry.FinalPath);

            if (hadOriginal)
            {
                if (backupExists)
                {
                    if (finalExists && !AssetDatabase.DeleteAsset(entry.FinalPath))
                    {
                        restored = false;
                        Debug.LogError("[Be A Legend] Could not clear an interrupted replacement before restoring the original: " + entry.FinalPath);
                        continue;
                    }

                    string moveError = AssetDatabase.MoveAsset(entry.BackupPath, entry.FinalPath);
                    if (!string.IsNullOrEmpty(moveError))
                    {
                        restored = false;
                        Debug.LogError("[Be A Legend] Could not restore interrupted build backup '" +
                            entry.BackupPath + "': " + moveError);
                    }
                }
                else if (!finalExists)
                {
                    restored = false;
                    Debug.LogError("[Be A Legend] Original Player asset is missing from both its final and backup paths: " + entry.FinalPath);
                }
                // If the original is already at its final path and has no backup,
                // either it had not yet been moved or a previous recovery restored it.
            }
            else if (!stagingExists && finalExists)
            {
                // This path did not exist before the transaction. If its staged
                // asset has moved, the final file is an uncommitted new asset.
                if (!AssetDatabase.DeleteAsset(entry.FinalPath))
                {
                    restored = false;
                    Debug.LogError("[Be A Legend] Could not remove an interrupted new build asset: " + entry.FinalPath);
                }
            }
            else if (stagingExists && finalExists)
            {
                restored = false;
                Debug.LogError("[Be A Legend] Unexpected final asset appeared during recovery for a path that did not previously exist: " + entry.FinalPath);
            }
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        if (restored)
        {
            if (AssetDatabase.IsValidFolder(BuildStagingFolder))
                AssetDatabase.DeleteAsset(BuildStagingFolder);
            if (AssetDatabase.IsValidFolder(BuildBackupFolder))
                AssetDatabase.DeleteAsset(BuildBackupFolder);
            Debug.LogWarning("[Be A Legend] Recovered the previous Player build using its transaction manifest. A fresh build may now start.");
            return true;
        }

        Debug.LogError("[Be A Legend] Interrupted Player build recovery is incomplete. Backup files and the transaction manifest were preserved for safe retry.");
        return false;
    }

    private static bool CommitStagedBuild(out string problem)
    {
        problem = null;
        List<BuildAssetEntry> entries = GetBuildAssetEntries();

        if (AssetDatabase.IsValidFolder(BuildBackupFolder))
        {
            problem = "Backup folder already exists; interrupted build recovery must run before committing.";
            return false;
        }

        if (!EnsureFolder("Assets/Editor", "__BeALegendBuildBackup") ||
            !EnsureFolder(BuildBackupFolder, "GeneratedActions"))
        {
            problem = "Could not create the Player build backup folders.";
            return false;
        }

        var backedUpAssets = new List<KeyValuePair<string, string>>();
        var installedFinalPaths = new List<string>();

        string manifestProblem;
        if (!WriteBuildTransactionManifest(entries, out manifestProblem))
        {
            AssetDatabase.DeleteAsset(BuildBackupFolder);
            problem = manifestProblem;
            return false;
        }

        // Move every previous final asset aside before installing any new asset.
        foreach (BuildAssetEntry entry in entries)
        {
            if (!HasAssetAtPath(entry.FinalPath))
                continue;

            string moveError = AssetDatabase.MoveAsset(entry.FinalPath, entry.BackupPath);
            if (!string.IsNullOrEmpty(moveError))
            {
                bool rolledBack = RollbackBuildSwap(installedFinalPaths, backedUpAssets, entries);
                problem = "Could not back up '" + entry.FinalPath + "': " + moveError +
                    ". Rollback " + (rolledBack ? "completed." : "is incomplete; backup files were preserved.");
                return false;
            }
            backedUpAssets.Add(new KeyValuePair<string, string>(entry.FinalPath, entry.BackupPath));
        }

        // All final files are now backed up. Install the complete staged set.
        foreach (BuildAssetEntry entry in entries)
        {
            string moveError = AssetDatabase.MoveAsset(entry.StagedPath, entry.FinalPath);
            if (!string.IsNullOrEmpty(moveError))
            {
                bool rolledBack = RollbackBuildSwap(installedFinalPaths, backedUpAssets, entries);
                problem = "Could not install staged asset '" + entry.StagedPath + "': " + moveError +
                    ". Rollback " + (rolledBack ? "completed." : "is incomplete; backup files were preserved.");
                return false;
            }
            installedFinalPaths.Add(entry.FinalPath);
        }

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();

        if (!ValidateBuildAssets(OutputFolder, out problem))
        {
            bool rolledBack = RollbackBuildSwap(installedFinalPaths, backedUpAssets, entries);
            problem = "Installed Player build verification failed: " + problem +
                ". Rollback " + (rolledBack ? "completed." : "is incomplete; backup files were preserved.");
            return false;
        }

        // The entire prefab/controller/avatar/action set is verified. Only now
        // discard the prior version.
        if (!AssetDatabase.DeleteAsset(BuildBackupFolder))
            Debug.LogWarning("[Be A Legend] Player build succeeded, but its backup folder could not be removed: " + BuildBackupFolder);

        if (AssetDatabase.IsValidFolder(BuildStagingFolder))
            AssetDatabase.DeleteAsset(BuildStagingFolder);

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        return true;
    }

    public static bool EnsureBuiltPlayerAssetsForSmokeTest(out string problem)
    {
        problem = null;
        if (!EnsureBuildFolders())
        {
            problem = "Could not prepare the player asset folders.";
            return false;
        }

        if (!TryRecoverInterruptedBuild())
        {
            problem = "An interrupted player-build transaction could not be recovered. Preserve the backup folder.";
            return false;
        }

        AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
        if (ValidateBuildAssets(OutputFolder, out problem))
            return true;

        string initialProblem = problem;
        bool rebuild = EditorUtility.DisplayDialog(
            "Build Required Player Animation Assets",
            "The approved player prefab/controller is missing or incomplete:\\n\\n" +
            initialProblem + "\\n\\n" +
            "Rebuild the Generic Avatar, all 23 action triggers, animation clips, controller and player prefab now? " +
            "The existing approved asset set will be kept unless the complete new set passes validation.",
            "Build Player Assets",
            "Cancel");
        if (!rebuild)
        {
            problem = "Player animation asset rebuild was cancelled. " + initialProblem;
            return false;
        }

        BuildPlayerPrefab();
        AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
        if (ValidateBuildAssets(OutputFolder, out problem))
            return true;

        problem = "The rebuilt player assets did not pass validation. Initial issue: " +
            initialProblem + ". Rebuild result: " + problem;
        return false;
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

        if (!EnsureBuildFolders())
        {
            Debug.LogError("[Be A Legend] Could not prepare the Player build folders.");
            return;
        }

        if (!TryRecoverInterruptedBuild())
            return;

        if (AssetDatabase.IsValidFolder(BuildStagingFolder) &&
            !AssetDatabase.DeleteAsset(BuildStagingFolder))
        {
            Debug.LogError("[Be A Legend] Could not clear stale staging files. No approved Player assets were changed.");
            return;
        }

        if (!EnsureFolder("Assets/Editor", "__BeALegendBuildStaging") ||
            !EnsureFolder(BuildStagingFolder, "GeneratedActions"))
        {
            Debug.LogError("[Be A Legend] Could not create a clean staging area. No approved Player assets were changed.");
            return;
        }

        GameObject instance = null;
        Avatar generatedAvatar = null;
        try
        {
            instance = PrefabUtility.InstantiatePrefab(source) as GameObject;
            if (instance == null)
                instance = Object.Instantiate(source);
            instance.name = "BeALegendPlayer";

            if (!ValidateSourceRig(instance))
            {
                Object.DestroyImmediate(instance);
                instance = null;
                AssetDatabase.DeleteAsset(BuildStagingFolder);
                return;
            }

            Dictionary<string, AnimationClip> requiredClips;
            if (!ValidateRequiredAnimationClips(instance, out requiredClips))
            {
                Object.DestroyImmediate(instance);
                instance = null;
                AssetDatabase.DeleteAsset(BuildStagingFolder);
                return;
            }

            Animator animator = instance.GetComponent<Animator>();
            if (animator == null)
                animator = instance.GetComponentInChildren<Animator>(true);
            if (animator == null)
                animator = instance.AddComponent<Animator>();

            // Unity dispatches AnimationEvents to components on the Animator GameObject.
            if (animator.GetComponent<FootballerAnimationEventRelay>() == null)
                animator.gameObject.AddComponent<FootballerAnimationEventRelay>();

            // Keep the source on its own Generic hierarchy; never retarget this GLB through Humanoid.
            generatedAvatar = AvatarBuilder.BuildGenericAvatar(instance, string.Empty);
            if (generatedAvatar == null || !generatedAvatar.isValid || generatedAvatar.isHuman)
            {
                if (generatedAvatar != null)
                    Object.DestroyImmediate(generatedAvatar);
                generatedAvatar = null;
                throw new System.InvalidOperationException("Generic Avatar creation failed; the imported hierarchy is not usable.");
            }

            generatedAvatar.name = "BeALegendAvatar";
            AssetDatabase.CreateAsset(generatedAvatar, StagingAvatarPath);
            generatedAvatar = null; // AssetDatabase now owns the staged Avatar asset.

            Avatar stagedAvatar = AssetDatabase.LoadAssetAtPath<Avatar>(StagingAvatarPath);
            if (stagedAvatar == null || !stagedAvatar.isValid || stagedAvatar.isHuman)
                throw new System.InvalidOperationException("The staged Generic Avatar could not be reloaded and validated.");

            animator.avatar = stagedAvatar;
            if (animator.avatar == null || !animator.avatar.isValid || animator.avatar.isHuman)
                throw new System.InvalidOperationException("The Animator rejected the staged Generic Avatar.");

            animator.applyRootMotion = false;
            animator.cullingMode = AnimatorCullingMode.AlwaysAnimate;
            animator.updateMode = AnimatorUpdateMode.Normal;

            Dictionary<string, AnimationClip> generatedFootballClips;
            if (!BuildGeneratedFootballActionClips(instance, StagingGeneratedActionFolder, out generatedFootballClips))
                throw new System.InvalidOperationException("Generated football action clips failed staging validation.");

            AnimatorController controller = BuildLocomotionController(
                requiredClips, generatedFootballClips, StagingControllerPath);
            if (controller == null)
                throw new System.InvalidOperationException("The staged Animator Controller could not be created.");

            animator.runtimeAnimatorController = controller;
            bool prefabSavedSuccessfully;
            GameObject stagedPrefab = PrefabUtility.SaveAsPrefabAsset(
                instance, StagingOutputPath, out prefabSavedSuccessfully);
            Object.DestroyImmediate(instance);
            instance = null;

            if (!prefabSavedSuccessfully || stagedPrefab == null)
                throw new System.InvalidOperationException("Unity did not confirm creation of the staged Player Prefab.");

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            string validationProblem;
            if (!ValidateBuildAssets(BuildStagingFolder, out validationProblem))
                throw new System.InvalidOperationException("Staged Player build verification failed: " + validationProblem);

            if (!CommitStagedBuild(out validationProblem))
                throw new System.InvalidOperationException("Player build transaction failed: " + validationProblem);

            Debug.Log("[Be A Legend] Player build transaction completed: Generic Avatar, Animator Controller, Prefab, and all " +
                GeneratedActionNames.Length + " generated football/goalkeeper action clips were staged, validated, installed, and cross-checked together. Existing approved assets were retained until the complete replacement passed validation.");
        }
        catch (System.Exception exception)
        {
            if (instance != null)
                Object.DestroyImmediate(instance);
            if (generatedAvatar != null && !AssetDatabase.Contains(generatedAvatar))
                Object.DestroyImmediate(generatedAvatar);

            bool previousBuildRecovered = true;
            if (AssetDatabase.IsValidFolder(BuildBackupFolder))
                previousBuildRecovered = TryRecoverInterruptedBuild();
            else if (AssetDatabase.IsValidFolder(BuildStagingFolder) &&
                !AssetDatabase.DeleteAsset(BuildStagingFolder))
                previousBuildRecovered = false;

            if (previousBuildRecovered)
                Debug.LogError("[Be A Legend] Player build stopped. The previously approved asset set remains in place. Details: " + exception.Message);
            else
                Debug.LogError("[Be A Legend] Player build stopped and automatic recovery is incomplete. Do not delete Assets/Editor/__BeALegendBuildBackup or its transaction-manifest.txt; preserve them for recovery. Details: " + exception.Message);
        }
    }

    [MenuItem("Be A Legend/Character Tools/Audit Built Player")]
    public static void AuditBuiltPlayer()
    {
        if (!EnsureBuildFolders())
        {
            Debug.LogError("[Be A Legend] Could not prepare the Player asset folders for audit.");
            return;
        }

        if (!TryRecoverInterruptedBuild())
        {
            Debug.LogError("[Be A Legend] Built Player audit stopped because interrupted-build recovery is incomplete. Preserve the backup and manifest files.");
            return;
        }

        AssetDatabase.Refresh();

        string problem;
        if (!ValidateBuildAssets(OutputFolder, out problem))
        {
            Debug.LogError("[Be A Legend] Built Player audit: FAIL. " + problem);
            return;
        }

        GameObject prefab = AssetDatabase.LoadAssetAtPath<GameObject>(OutputPath);
        if (prefab == null)
        {
            Debug.LogError("[Be A Legend] Built Player audit: FAIL. Prefab could not be loaded from " + OutputPath);
            return;
        }

        GameObject instance = null;
        try
        {
            instance = PrefabUtility.InstantiatePrefab(prefab) as GameObject;
            if (instance == null)
                instance = Object.Instantiate(prefab);

            if (!ValidateSourceRig(instance))
            {
                Debug.LogError("[Be A Legend] Built Player audit: FAIL. The saved Prefab failed the original Generic skeleton and skin-weight checks.");
                return;
            }

            Dictionary<string, AnimationClip> requiredClips;
            if (!ValidateRequiredAnimationClips(instance, out requiredClips))
            {
                Debug.LogError("[Be A Legend] Built Player audit: FAIL. One or more original GLB clips no longer resolve against the saved Prefab hierarchy.");
                return;
            }

            var summaries = new List<string>();
            foreach (string actionName in GeneratedActionNames)
            {
                string clipPath = GeneratedActionFolder + "/" + actionName + "_Generic.anim";
                AnimationClip clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(clipPath);
                if (clip == null)
                    throw new System.InvalidOperationException("Generated action clip is missing: " + clipPath);

                EditorCurveBinding[] bindings = AnimationUtility.GetCurveBindings(clip);
                int totalKeys = 0;
                foreach (EditorCurveBinding binding in bindings)
                {
                    AnimationCurve curve = AnimationUtility.GetEditorCurve(clip, binding);
                    if (curve != null)
                        totalKeys += curve.length;
                }

                summaries.Add(actionName + "=" + clip.length.ToString("F2") +
                    "s/" + bindings.Length + " rotation curves/" + totalKeys + " keys");
            }

            Debug.Log("[Be A Legend] BUILT PLAYER AUDIT: PASS. Original clips=" +
                requiredClips.Count + "/10; generated actions=" + GeneratedActionNames.Length +
                "/" + GeneratedActionNames.Length + "; Generic Avatar; " +
                string.Join("; ", summaries.ToArray()) +
                ". Structural checks passed. Visual animation quality still requires Play Mode review.");
        }
        catch (System.Exception exception)
        {
            Debug.LogError("[Be A Legend] Built Player audit: FAIL. " + exception.Message);
        }
        finally
        {
            if (instance != null)
                Object.DestroyImmediate(instance);
        }
    }

}
