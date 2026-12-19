#if UNITY_EDITOR
using System;
using System.Text;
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
        RunCheck("Player prefab asset", AuditPlayerPrefabAsset, report, ref passed, ref failed);
        RunCheck("Animator controller and Generic Avatar", AuditAnimatorAssets, report, ref passed, ref failed);
        RunCheck("Generated action clips", AuditGeneratedActionClips, report, ref passed, ref failed);
        RunCheck("Animator parameter contract", AuditAnimatorParameterContract, report, ref passed, ref failed);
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
            return "One Animator references the generated Controller and valid Generic Avatar.";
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

    // NEXT PREFLIGHT METHODS
}
#endif
