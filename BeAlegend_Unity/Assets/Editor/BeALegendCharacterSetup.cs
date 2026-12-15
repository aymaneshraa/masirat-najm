using System.IO;
using UnityEditor;
using UnityEngine;

public static class BeALegendCharacterSetup
{
    private const string ModelPath = "Assets/Art/Characters/Sports_Male_01_animations.glb";
    private const string OutputFolder = "Assets/Resources/Players";
    private const string OutputPath = OutputFolder + "/BeALegendPlayer.prefab";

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

        Directory.CreateDirectory(OutputFolder);
        PrefabUtility.SaveAsPrefabAsset(instance, OutputPath);
        Object.DestroyImmediate(instance);
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        Debug.Log("[Be A Legend] Player prefab created at " + OutputPath + ". Runtime bootstrap will use it automatically; otherwise it safely falls back to capsules.");
    }
}
