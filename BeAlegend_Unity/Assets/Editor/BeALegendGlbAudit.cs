using System.Text;
using UnityEditor;
using UnityEngine;

public static class BeALegendGlbAudit
{
    private const string ModelPath = "Assets/Art/Characters/Sports_Male_01_animations.glb";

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
        report.AppendLine("=== BE A LEGEND GLB CHARACTER AUDIT ===");
        report.AppendLine("Asset: " + ModelPath);
        report.AppendLine("Root: " + model.name);

        SkinnedMeshRenderer[] skins = model.GetComponentsInChildren<SkinnedMeshRenderer>(true);
        report.AppendLine("Skinned meshes: " + skins.Length);
        for (int i = 0; i < skins.Length; i++)
        {
            SkinnedMeshRenderer skin = skins[i];
            int boneCount = skin.bones == null ? 0 : skin.bones.Length;
            int missingBones = 0;
            if (skin.bones != null)
            {
                foreach (Transform bone in skin.bones)
                    if (bone == null) missingBones++;
            }
            report.AppendLine("Skin " + i + ": " + skin.name +
                              " | bones=" + boneCount +
                              " | missing=" + missingBones +
                              " | mesh=" + (skin.sharedMesh == null ? "NONE" : skin.sharedMesh.name));
        }

        Animator[] animators = model.GetComponentsInChildren<Animator>(true);
        report.AppendLine("Animators: " + animators.Length);
        foreach (Animator animator in animators)
        {
            Avatar avatar = animator.avatar;
            report.AppendLine("Animator: " + animator.name +
                              " | avatar=" + (avatar == null ? "NONE" : avatar.name) +
                              " | human=" + (avatar != null && avatar.isHuman) +
                              " | valid=" + (avatar != null && avatar.isValid));
        }

        int clipCount = 0;
        foreach (Object asset in imported)
        {
            AnimationClip clip = asset as AnimationClip;
            if (clip == null || clip.name.StartsWith("__preview__")) continue;
            clipCount++;
            report.AppendLine("Clip: " + clip.name + " | seconds=" + clip.length.ToString("F2"));
        }
        report.AppendLine("Animation clips: " + clipCount);
        report.AppendLine("=== END AUDIT ===");
        Debug.Log(report.ToString(), model);
    }
}
