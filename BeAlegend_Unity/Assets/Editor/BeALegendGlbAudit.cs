using System.Collections.Generic;
using System.Text;
using UnityEditor;
using UnityEngine;

public static class BeALegendGlbAudit
{
    private const string ModelPath = "Assets/Art/Characters/Sports_Male_01_animations.glb";
    private const int ExpectedBonesPerSkin = 80;
    private const int ExpectedFingerBonesPerHand = 15;

    private static bool IsFiniteVector(Vector3 value)
    {
        return !float.IsNaN(value.x) && !float.IsInfinity(value.x) &&
            !float.IsNaN(value.y) && !float.IsInfinity(value.y) &&
            !float.IsNaN(value.z) && !float.IsInfinity(value.z);
    }

    private static bool IsFiniteMatrix(Matrix4x4 value)
    {
        for (int row = 0; row < 4; row++)
            for (int column = 0; column < 4; column++)
                if (float.IsNaN(value[row, column]) || float.IsInfinity(value[row, column]))
                    return false;
        return true;
    }

    [MenuItem("Be A Legend/Character Tools/Audit GLB Character")]
    public static void AuditCharacter()
    {
        Object[] imported = AssetDatabase.LoadAllAssetsAtPath(ModelPath);
        GameObject model = AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath);
        if (model == null)
        {
            Debug.LogError("[Be A Legend] GLB root was not imported. Check Package Manager and the GLB importer console errors.");
            return;
        }

        var report = new StringBuilder();
        int errors = 0;
        int warnings = 0;

        report.AppendLine("=== BE A LEGEND GLB RIG + ANIMATION AUDIT ===");
        report.AppendLine("Asset: " + ModelPath);
        report.AppendLine("Root: " + model.name);

        Transform[] hierarchy = model.GetComponentsInChildren<Transform>(true);
        var hierarchySet = new HashSet<Transform>(hierarchy);
        report.AppendLine("Hierarchy transforms: " + hierarchy.Length);

        SkinnedMeshRenderer[] skins = model.GetComponentsInChildren<SkinnedMeshRenderer>(true);
        report.AppendLine("Skinned meshes: " + skins.Length);

        var allSkinBones = new HashSet<Transform>();
        HashSet<Transform> firstSkinBoneSet = null;
        bool allSkinsShareSameSkeleton = true;
        int invalidWeightIndices = 0;
        int invalidWeightSums = 0;
        int leftFingerWeightedVertices = 0;
        int rightFingerWeightedVertices = 0;
        var weightedFingerBones = new HashSet<string>(System.StringComparer.OrdinalIgnoreCase);

        if (skins.Length == 0)
        {
            errors++;
            report.AppendLine("ERROR: No SkinnedMeshRenderer was imported.");
        }

        for (int i = 0; i < skins.Length; i++)
        {
            SkinnedMeshRenderer skin = skins[i];
            Transform[] bones = skin.bones ?? new Transform[0];
            var skinBoneSet = new HashSet<Transform>();
            int missingBones = 0;
            int externalBones = 0;
            int duplicateBones = 0;

            foreach (Transform bone in bones)
            {
                if (bone == null)
                {
                    missingBones++;
                    continue;
                }

                if (!hierarchySet.Contains(bone))
                    externalBones++;

                if (!skinBoneSet.Add(bone))
                    duplicateBones++;

                allSkinBones.Add(bone);
            }

            int bindPoseCount = skin.sharedMesh == null || skin.sharedMesh.bindposes == null
                ? 0
                : skin.sharedMesh.bindposes.Length;
            bool bindPoseMismatch = skin.sharedMesh != null && bindPoseCount != bones.Length;
            int nonFiniteBindPoses = 0;
            if (skin.sharedMesh != null)
            {
                Matrix4x4[] bindPoses = skin.sharedMesh.bindposes;
                for (int bindPoseIndex = 0; bindPoseIndex < bindPoses.Length; bindPoseIndex++)
                    if (!IsFiniteMatrix(bindPoses[bindPoseIndex]))
                        nonFiniteBindPoses++;
            }
            bool rootBoneMissing = skin.rootBone == null;
            bool rootBoneExternal = skin.rootBone != null && !hierarchySet.Contains(skin.rootBone);

            report.AppendLine(
                "Skin " + i + ": " + skin.name +
                " | bones=" + bones.Length +
                " | unique=" + skinBoneSet.Count +
                " | missing=" + missingBones +
                " | outside hierarchy=" + externalBones +
                " | duplicate refs=" + duplicateBones +
                " | bindposes=" + bindPoseCount +
                " | non-finite bindposes=" + nonFiniteBindPoses +
                " | mesh=" + (skin.sharedMesh == null ? "NONE" : skin.sharedMesh.name) +
                " | rootBone=" + (skin.rootBone == null ? "NONE" : GetRelativePath(model.transform, skin.rootBone)));

            if (bones.Length != ExpectedBonesPerSkin)
            {
                errors++;
                report.AppendLine("  ERROR: Expected " + ExpectedBonesPerSkin + " bones in this source Skin.");
            }

            if (skin.sharedMesh == null)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " has no mesh.");
            }
            else
            {
                Mesh mesh = skin.sharedMesh;
                Vector3[] meshVertices = mesh.vertices;
                int invalidVertices = 0;
                if (meshVertices == null || meshVertices.Length != mesh.vertexCount)
                {
                    errors++;
                    report.AppendLine("  ERROR: Mesh vertex data length does not match vertexCount.");
                }
                else
                {
                    for (int vertex = 0; vertex < meshVertices.Length; vertex++)
                        if (!IsFiniteVector(meshVertices[vertex]))
                            invalidVertices++;
                }
                if (invalidVertices > 0)
                {
                    errors++;
                    report.AppendLine("  ERROR: Mesh contains " + invalidVertices +
                        " vertices with NaN or Infinity coordinates.");
                }

                Vector3[] meshNormals = mesh.normals;
                Vector4[] meshTangents = mesh.tangents;
                int invalidNormals = 0;
                int invalidTangents = 0;
                int invalidBlendShapeFrames = 0;
                int duplicateBlendShapeNames = 0;
                var blendShapeNames = new HashSet<string>(System.StringComparer.OrdinalIgnoreCase);
                for (int shapeIndex = 0; shapeIndex < mesh.blendShapeCount; shapeIndex++)
                {
                    string shapeName = mesh.GetBlendShapeName(shapeIndex);
                    if (string.IsNullOrEmpty(shapeName))
                        invalidBlendShapeFrames++;
                    else if (!blendShapeNames.Add(shapeName))
                        duplicateBlendShapeNames++;

                    int frameCount = mesh.GetBlendShapeFrameCount(shapeIndex);
                    if (frameCount <= 0)
                    {
                        invalidBlendShapeFrames++;
                        continue;
                    }

                    float previousFrameWeight = float.NegativeInfinity;
                    for (int frameIndex = 0; frameIndex < frameCount; frameIndex++)
                    {
                        float frameWeight = mesh.GetBlendShapeFrameWeight(shapeIndex, frameIndex);
                        if (float.IsNaN(frameWeight) || float.IsInfinity(frameWeight) ||
                            frameWeight <= previousFrameWeight)
                            invalidBlendShapeFrames++;
                        previousFrameWeight = frameWeight;
                    }
                }
                if (meshNormals.Length > 0 && meshNormals.Length != mesh.vertexCount)
                {
                    errors++;
                    report.AppendLine("  ERROR: Mesh normal count does not match vertexCount.");
                }
                else
                {
                    for (int normalIndex = 0; normalIndex < meshNormals.Length; normalIndex++)
                        if (!IsFiniteVector(meshNormals[normalIndex]))
                            invalidNormals++;
                }
                if (meshTangents.Length > 0 && meshTangents.Length != mesh.vertexCount)
                {
                    errors++;
                    report.AppendLine("  ERROR: Mesh tangent count does not match vertexCount.");
                }
                else
                {
                    for (int tangentIndex = 0; tangentIndex < meshTangents.Length; tangentIndex++)
                    {
                        Vector4 tangent = meshTangents[tangentIndex];
                        if (float.IsNaN(tangent.x) || float.IsInfinity(tangent.x) ||
                            float.IsNaN(tangent.y) || float.IsInfinity(tangent.y) ||
                            float.IsNaN(tangent.z) || float.IsInfinity(tangent.z) ||
                            float.IsNaN(tangent.w) || float.IsInfinity(tangent.w))
                            invalidTangents++;
                    }
                }
                if (invalidNormals > 0 || invalidTangents > 0)
                {
                    errors++;
                    report.AppendLine("  ERROR: Mesh contains non-finite normal vectors (" +
                        invalidNormals + ") or tangent vectors (" + invalidTangents + ").");
                }
                if (invalidBlendShapeFrames > 0)
                {
                    errors++;
                    report.AppendLine("  ERROR: Mesh contains " + invalidBlendShapeFrames +
                        " invalid blend-shape names, frame lists, or frame weights.");
                }
                if (duplicateBlendShapeNames > 0)
                {
                    warnings++;
                    report.AppendLine("  WARNING: Mesh contains " + duplicateBlendShapeNames +
                        " duplicate blend-shape names; animation bindings may be ambiguous.");
                }

                int invalidIndices = 0;
                int emptySubMeshes = 0;
                long totalIndices = 0;
                if (mesh.vertexCount <= 0 || mesh.subMeshCount <= 0)
                {
                    errors++;
                    report.AppendLine("  ERROR: Skin " + i + " mesh has no vertices or submeshes.");
                }
                for (int subMesh = 0; subMesh < mesh.subMeshCount; subMesh++)
                {
                    int[] indices = mesh.GetIndices(subMesh);
                    totalIndices += indices.Length;
                    if (indices.Length == 0)
                    {
                        emptySubMeshes++;
                        continue;
                    }
                    for (int index = 0; index < indices.Length; index++)
                        if (indices[index] < 0 || indices[index] >= mesh.vertexCount)
                            invalidIndices++;
                }

                report.AppendLine("  Mesh attributes: normals=" + meshNormals.Length +
                    ", tangents=" + meshTangents.Length +
                    ", blend shapes=" + mesh.blendShapeCount +
                    ", invalid blend-shape frames=" + invalidBlendShapeFrames +
                    ", duplicate blend-shape names=" + duplicateBlendShapeNames +
                    ", invalid normals=" + invalidNormals +
                    ", invalid tangents=" + invalidTangents);
                report.AppendLine("  Mesh geometry: vertices=" + mesh.vertexCount +
                    ", submeshes=" + mesh.subMeshCount +
                    ", indices=" + totalIndices +
                    ", empty submeshes=" + emptySubMeshes +
                    ", out-of-range indices=" + invalidIndices);
                if (totalIndices == 0 || emptySubMeshes > 0 || invalidIndices > 0)
                {
                    errors++;
                    report.AppendLine("  ERROR: Mesh submesh index data is empty or references vertices outside the mesh.");
                }
            }
            if (bones.Length == 0)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " has no bone references.");
            }
            if (missingBones > 0)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " contains null bone references.");
            }
            if (externalBones > 0)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " references bones outside the imported model hierarchy.");
            }
            if (duplicateBones > 0)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " contains duplicate Transform references.");
            }
            if (bindPoseMismatch)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " bone count does not match its mesh bind-pose count.");
            }
            if (nonFiniteBindPoses > 0)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " contains " + nonFiniteBindPoses +
                    " bind-pose matrices with NaN or Infinity values.");
            }
            if (rootBoneMissing || rootBoneExternal)
            {
                errors++;
                report.AppendLine("  ERROR: Skin " + i + " has a missing or external root bone.");
            }

            int skinLeftFingerVertices = 0;
            int skinRightFingerVertices = 0;
            var skinWeightedFingerBones = new HashSet<string>(System.StringComparer.OrdinalIgnoreCase);
            if (skin.sharedMesh != null)
            {
                BoneWeight[] vertexWeights = skin.sharedMesh.boneWeights;
                if (vertexWeights == null || vertexWeights.Length != skin.sharedMesh.vertexCount)
                {
                    errors++;
                    report.AppendLine("  ERROR: Skin " + i + " does not expose one BoneWeight per mesh vertex.");
                }
                else
                {
                    for (int vertex = 0; vertex < vertexWeights.Length; vertex++)
                    {
                        BoneWeight weight = vertexWeights[vertex];
                        float sum = weight.weight0 + weight.weight1 + weight.weight2 + weight.weight3;
                        if (sum <= 0.0001f || Mathf.Abs(sum - 1f) > 0.025f)
                            invalidWeightSums++;

                        bool leftVertex = false;
                        bool rightVertex = false;
                        for (int slot = 0; slot < 4; slot++)
                        {
                            float influence = GetBoneWeight(weight, slot);
                            if (influence <= 0.000001f)
                                continue;

                            int boneIndex = GetBoneIndex(weight, slot);
                            if (boneIndex < 0 || boneIndex >= bones.Length || bones[boneIndex] == null)
                            {
                                invalidWeightIndices++;
                                continue;
                            }

                            string boneName = bones[boneIndex].name;
                            if (boneName.StartsWith("Bip01_L_Finger", System.StringComparison.OrdinalIgnoreCase))
                            {
                                skinWeightedFingerBones.Add(boneName);
                                leftVertex = true;
                            }
                            else if (boneName.StartsWith("Bip01_R_Finger", System.StringComparison.OrdinalIgnoreCase))
                            {
                                skinWeightedFingerBones.Add(boneName);
                                rightVertex = true;
                            }
                        }

                        if (leftVertex) skinLeftFingerVertices++;
                        if (rightVertex) skinRightFingerVertices++;
                    }
                }
            }

            leftFingerWeightedVertices += skinLeftFingerVertices;
            rightFingerWeightedVertices += skinRightFingerVertices;
            foreach (string weightedBone in skinWeightedFingerBones)
                weightedFingerBones.Add(weightedBone);

            report.AppendLine("  Finger skin weights: left vertices=" + skinLeftFingerVertices +
                              ", right vertices=" + skinRightFingerVertices +
                              ", unique weighted finger bones=" + skinWeightedFingerBones.Count);

            if (firstSkinBoneSet == null)
                firstSkinBoneSet = skinBoneSet;
            else if (!firstSkinBoneSet.SetEquals(skinBoneSet))
                allSkinsShareSameSkeleton = false;
        }

        report.AppendLine("Unique skin bones: " + allSkinBones.Count);
        int namedFingerBones = 0;
        int leftFingerBoneCount = 0;
        int rightFingerBoneCount = 0;
        bool leftHandFound = false;
        bool rightHandFound = false;
        foreach (Transform bone in allSkinBones)
        {
            if (IsHandOrFingerName(bone.name))
                namedFingerBones++;

            if (string.Equals(bone.name, "Bip01_L_Hand", System.StringComparison.OrdinalIgnoreCase))
                leftHandFound = true;
            if (string.Equals(bone.name, "Bip01_R_Hand", System.StringComparison.OrdinalIgnoreCase))
                rightHandFound = true;
            if (bone.name.StartsWith("Bip01_L_Finger", System.StringComparison.OrdinalIgnoreCase))
                leftFingerBoneCount++;
            if (bone.name.StartsWith("Bip01_R_Finger", System.StringComparison.OrdinalIgnoreCase))
                rightFingerBoneCount++;
        }
        report.AppendLine("Named hand/finger bones: " + namedFingerBones);
        report.AppendLine("Hands present L/R: " + leftHandFound + "/" + rightHandFound);
        report.AppendLine("Finger bones L/R: " + leftFingerBoneCount + "/" + rightFingerBoneCount);
        int leftWeightedFingerBoneCount = CountPrefix(weightedFingerBones, "Bip01_L_Finger");
        int rightWeightedFingerBoneCount = CountPrefix(weightedFingerBones, "Bip01_R_Finger");
        report.AppendLine("Weighted finger bones L/R: " + leftWeightedFingerBoneCount + "/" + rightWeightedFingerBoneCount);
        report.AppendLine("Vertices influenced by finger bones L/R: " +
                          leftFingerWeightedVertices + "/" + rightFingerWeightedVertices);
        report.AppendLine("Invalid skin-weight bone indices: " + invalidWeightIndices);
        report.AppendLine("Vertices with invalid weight sums: " + invalidWeightSums);

        if (invalidWeightIndices > 0 || invalidWeightSums > 0 ||
            leftWeightedFingerBoneCount != ExpectedFingerBonesPerHand ||
            rightWeightedFingerBoneCount != ExpectedFingerBonesPerHand ||
            leftFingerWeightedVertices == 0 || rightFingerWeightedVertices == 0)
        {
            errors++;
            report.AppendLine("ERROR: Imported mesh weights must reference valid bones, sum to 1, and use all 15 finger bones on both hands.");
        }

        if (allSkinBones.Count != ExpectedBonesPerSkin ||
            !leftHandFound || !rightHandFound ||
            leftFingerBoneCount != ExpectedFingerBonesPerHand ||
            rightFingerBoneCount != ExpectedFingerBonesPerHand)
        {
            errors++;
            report.AppendLine("ERROR: Source hand rig must contain 80 unique bones, both hands, and exactly 15 finger bones per hand.");
        }

        if (skins.Length > 1)
        {
            report.AppendLine("Skins share the exact same bone set: " + allSkinsShareSameSkeleton);
            if (!allSkinsShareSameSkeleton)
            {
                warnings++;
                report.AppendLine("WARNING: Skinned meshes use different bone sets. Confirm that this is intentional before combining or retargeting them.");
            }
        }

        if (namedFingerBones == 0)
        {
            warnings++;
            report.AppendLine("WARNING: No hand/finger bones were recognized by name. Inspect the hierarchy for the source rig's finger joints.");
        }

        Animator[] animators = model.GetComponentsInChildren<Animator>(true);
        report.AppendLine("Animators: " + animators.Length);
        foreach (Animator animator in animators)
        {
            Avatar avatar = animator.avatar;
            report.AppendLine("Animator: " + GetRelativePath(model.transform, animator.transform) +
                              " | avatar=" + (avatar == null ? "NONE" : avatar.name) +
                              " | human=" + (avatar != null && avatar.isHuman) +
                              " | valid=" + (avatar != null && avatar.isValid));
            if (avatar != null && !avatar.isValid)
            {
                warnings++;
                report.AppendLine("  WARNING: Imported Animator has an invalid Avatar; the prefab builder must create a valid Generic Avatar.");
            }
        }

        int clipCount = 0;
        int totalTransformBindings = 0;
        int missingBindingPaths = 0;
        int handFingerBindings = 0;
        int handFingerRotationTracks = 0;
        int handFingerScaleTracks = 0;
        int suspiciousHandFingerScaleTracks = 0;

        foreach (Object asset in imported)
        {
            AnimationClip clip = asset as AnimationClip;
            if (clip == null || clip.name.StartsWith("__preview__"))
                continue;

            clipCount++;
            EditorCurveBinding[] bindings = AnimationUtility.GetCurveBindings(clip);
            var uniquePaths = new HashSet<string>();
            var missingPaths = new HashSet<string>();
            int transformBindingsThisClip = 0;

            foreach (EditorCurveBinding binding in bindings)
            {
                if (binding.type != typeof(Transform))
                    continue;

                totalTransformBindings++;
                transformBindingsThisClip++;
                uniquePaths.Add(binding.path);

                Transform resolved = string.IsNullOrEmpty(binding.path)
                    ? model.transform
                    : model.transform.Find(binding.path);

                if (resolved == null)
                    missingPaths.Add(binding.path);

                bool isHandFingerBinding = IsHandOrFingerName(binding.path) ||
                    IsHandOrFingerName(binding.propertyName);
                if (isHandFingerBinding)
                {
                    handFingerBindings++;
                    if (binding.propertyName.StartsWith("m_LocalRotation.", System.StringComparison.OrdinalIgnoreCase))
                        handFingerRotationTracks++;
                }

                if (isHandFingerBinding &&
                    binding.propertyName.StartsWith("m_LocalScale.", System.StringComparison.OrdinalIgnoreCase))
                {
                    AnimationCurve scaleCurve = AnimationUtility.GetEditorCurve(clip, binding);
                    if (scaleCurve != null && scaleCurve.length > 0)
                    {
                        handFingerScaleTracks++;
                        float minScale;
                        float maxScale;
                        GetCurveRange(scaleCurve, out minScale, out maxScale);

                        report.AppendLine("  Hand/finger scale: " + binding.path +
                                          " | " + binding.propertyName +
                                          " | range=" + minScale.ToString("F3") +
                                          " .. " + maxScale.ToString("F3"));

                        // Large scale changes on finger/hand bones are a common source
                        // of visible stretching. Report only; never rewrite source clips.
                        if (minScale < 0.85f || maxScale > 1.15f || minScale < 0f)
                        {
                            suspiciousHandFingerScaleTracks++;
                            warnings++;
                            report.AppendLine("  WARNING: Hand/finger scale curve leaves the safe inspection band (0.85..1.15). Review this clip on the original Generic rig before retargeting.");
                        }
                    }
                }
            }

            report.AppendLine("Clip: " + clip.name +
                              " | seconds=" + clip.length.ToString("F2") +
                              " | transform bindings=" + transformBindingsThisClip +
                              " | unique paths=" + uniquePaths.Count +
                              " | unresolved paths=" + missingPaths.Count);

            if (missingPaths.Count > 0)
            {
                missingBindingPaths += missingPaths.Count;
                errors++;
                foreach (string missingPath in missingPaths)
                    report.AppendLine("  ERROR: Animation path not found in imported hierarchy: '" + missingPath + "'");
            }
        }

        report.AppendLine("Animation clips: " + clipCount);
        report.AppendLine("Transform curve bindings: " + totalTransformBindings);
        report.AppendLine("Hand/finger curve bindings: " + handFingerBindings);
        report.AppendLine("Hand/finger rotation tracks: " + handFingerRotationTracks);
        report.AppendLine("Hand/finger scale tracks: " + handFingerScaleTracks);
        report.AppendLine("Suspicious hand/finger scale tracks: " + suspiciousHandFingerScaleTracks);
        if (handFingerScaleTracks == 0)
            report.AppendLine("SOURCE FINDING: No animated Scale curves were imported for hands/fingers; inspect the Generic rig and skin weights rather than shortening bones.");
        report.AppendLine("Unresolved animation paths: " + missingBindingPaths);

        if (clipCount == 0)
        {
            errors++;
            report.AppendLine("ERROR: No usable AnimationClip assets were imported from the GLB.");
        }
        if (totalTransformBindings == 0)
        {
            warnings++;
            report.AppendLine("WARNING: No Transform animation curves were found. Confirm the glTFast import report and clip extraction.");
        }
        if (handFingerBindings == 0)
        {
            warnings++;
            report.AppendLine("WARNING: No hand/finger animation curves were recognized. This can explain static hands, but does not by itself prove a rig error.");
        }

        report.AppendLine("--------------------------------------------------");
        report.AppendLine("RESULT: " + (errors == 0 ? (warnings == 0 ? "PASS" : "PASS WITH WARNINGS") : "FAIL"));
        report.AppendLine("Errors: " + errors + " | Warnings: " + warnings);
        report.AppendLine("Interpretation: a PASS confirms bone references and animation paths are internally consistent; it does not replace visual Play Mode testing.");
        report.AppendLine("=== END AUDIT ===");

        if (errors > 0)
            Debug.LogError(report.ToString(), model);
        else if (warnings > 0)
            Debug.LogWarning(report.ToString(), model);
        else
            Debug.Log(report.ToString(), model);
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

    private static int CountPrefix(HashSet<string> names, string prefix)
    {
        int count = 0;
        foreach (string name in names)
            if (name.StartsWith(prefix, System.StringComparison.OrdinalIgnoreCase))
                count++;
        return count;
    }

    private static void GetCurveRange(AnimationCurve curve, out float min, out float max)
    {
        min = float.PositiveInfinity;
        max = float.NegativeInfinity;
        Keyframe[] keys = curve.keys;

        for (int i = 0; i < keys.Length; i++)
        {
            float value = curve.Evaluate(keys[i].time);
            min = Mathf.Min(min, value);
            max = Mathf.Max(max, value);

            if (i + 1 < keys.Length)
            {
                float midpoint = (keys[i].time + keys[i + 1].time) * 0.5f;
                float middleValue = curve.Evaluate(midpoint);
                min = Mathf.Min(min, middleValue);
                max = Mathf.Max(max, middleValue);
            }
        }

        if (keys.Length == 0)
        {
            min = 1f;
            max = 1f;
        }
    }

    private static bool IsHandOrFingerName(string value)
    {
        if (string.IsNullOrEmpty(value))
            return false;

        string name = value.ToLowerInvariant();
        // "Bip01_MMiddleEyebrow" belongs to the face, not the hand rig.
        if (name.Contains("eyebrow"))
            return false;

        return name.Contains("hand") ||
               name.Contains("finger") ||
               name.Contains("thumb") ||
               name.Contains("index") ||
               name.Contains("middle") ||
               name.Contains("ring") ||
               name.Contains("pinky") ||
               name.Contains("little");
    }

    private static string GetRelativePath(Transform root, Transform target)
    {
        if (target == null)
            return "NONE";
        if (target == root)
            return string.Empty;

        var names = new Stack<string>();
        Transform current = target;
        while (current != null && current != root)
        {
            names.Push(current.name);
            current = current.parent;
        }

        if (current != root)
            return "<outside model>";

        return string.Join("/", names.ToArray());
    }
}
