#if UNITY_EDITOR
using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

/// <summary>
/// Deterministic command-line Android build entry point for GitHub Actions.
/// Does not change the project's Unity editor version or package manifest.
/// </summary>
public static class BeALegendCIBuilder
{
    const string MatchScenePath = "Assets/Scenes/BeALegendMatch.unity";
    const string PlayerPrefabPath = "Assets/Resources/Players/BeALegendPlayer.prefab";
    const string AnimatorControllerPath = "Assets/Resources/Players/BeALegend.controller";
    const string AvatarPath = "Assets/Resources/Players/BeALegendAvatar.asset";
    const string ModelPath = "Assets/Art/Characters/Sports_Male_01_animations.glb";
    const string OutputDirectory = "Builds/Android";
    const string OutputPath = OutputDirectory + "/MasiratNajm.apk";

    public static void BuildAndroid()
    {
        try
        {
            Debug.Log("[Be A Legend CI] Starting Android build preflight.");
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);

            // The original playable game is the required Android entry point.
            // Fail early instead of silently building the unrelated prototype scene.
            string originalRoot = Path.Combine(Application.dataPath,
                "StreamingAssets/OriginalGame");
            Require(File.Exists(Path.Combine(originalRoot, "www/index.html")),
                "Original game entry page is missing from StreamingAssets/OriginalGame/www/index.html.");
            Require(File.Exists(Path.Combine(originalRoot, "www/js/core.js")),
                "Original match engine core.js is missing from the imported source.");
            Require(File.Exists(Path.Combine(originalRoot, "www/js/app.js")),
                "Original career/game app.js is missing from the imported source.");
            Require(File.Exists(Path.Combine(originalRoot, "www/js/native-compat.js")),
                "The Unity WebView native compatibility shim is missing.");
            Require(File.Exists(Path.Combine(Application.dataPath, "Scripts/OriginalGameWebViewHost.cs")),
                "OriginalGameWebViewHost.cs is missing from the Unity project.");

            Require(AssetDatabase.LoadAssetAtPath<GameObject>(ModelPath) != null,
                "The source GLB did not import. Check glTFast package resolution and import errors.");

            // Generate the character runtime assets using the same editor pipeline
            // used by the project's Character Tools menu.
            BeALegendCharacterSetup.BuildPlayerPrefab();
            AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
            Require(AssetDatabase.LoadAssetAtPath<GameObject>(PlayerPrefabPath) != null,
                "Player prefab generation did not produce " + PlayerPrefabPath + ".");
            Require(AssetDatabase.LoadAssetAtPath<RuntimeAnimatorController>(AnimatorControllerPath) != null,
                "Animator controller generation did not produce " + AnimatorControllerPath + ".");
            Avatar avatar = AssetDatabase.LoadAssetAtPath<Avatar>(AvatarPath);
            Require(avatar != null && avatar.isValid,
                "The generated Generic Avatar is missing or invalid.");

            EnsureMatchScene();
            AssetDatabase.SaveAssets();

            Require(EditorUserBuildSettings.activeBuildTarget == BuildTarget.Android,
                "The CI runner must start Unity with Android as the active build target. " +
                "Confirm Android Build Support is installed in the selected Unity image.");

            PlayerSettings.SetScriptingBackend(
                NamedBuildTarget.Android,
                ScriptingImplementation.IL2CPP);
            PlayerSettings.SetApplicationIdentifier(
                NamedBuildTarget.Android, "com.masiratnajm.game");
            PlayerSettings.productName = "مسيرة نجم";
            EditorUserBuildSettings.buildAppBundle = false;
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel24;
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;
            PlayerSettings.allowedAutorotateToPortrait = false;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.Android.forceInternetPermission = true;
            PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevelAuto;

            string androidAudit = BeALegendAndroidBuildSetup.AuditAndroidBuildSettings();
            Debug.Log("[Be A Legend CI] Android settings validated.\n" + androidAudit);

            string projectRoot = Directory.GetParent(Application.dataPath).FullName;
            string outputDirectory = Path.Combine(projectRoot, OutputDirectory);
            string outputPath = Path.Combine(projectRoot, OutputPath);
            Directory.CreateDirectory(outputDirectory);
            BuildPlayerOptions options = new BuildPlayerOptions
            {
                scenes = new[] { MatchScenePath },
                locationPathName = outputPath,
                target = BuildTarget.Android,
                options = BuildOptions.None
            };
            BuildReport report = BuildPipeline.BuildPlayer(options);
            if (report == null || report.summary.result != BuildResult.Succeeded ||
                report.summary.totalErrors > 0)
            {
                string result = report == null ? "No BuildReport returned." :
                    "Result=" + report.summary.result +
                    ", errors=" + report.summary.totalErrors +
                    ", warnings=" + report.summary.totalWarnings;
                throw new InvalidOperationException("Android APK build failed. " + result);
            }
            Require(File.Exists(outputPath) && new FileInfo(outputPath).Length > 1024,
                "Unity reported success but the APK output is missing or unexpectedly small.");

            Debug.Log("[Be A Legend CI] APK BUILD SUCCEEDED: " +
                Path.GetFullPath(outputPath) + " (" +
                new FileInfo(outputPath).Length + " bytes).");
        }
        catch (Exception exception)
        {
            Debug.LogError("[Be A Legend CI] BUILD FAILED: " + exception);
            EditorApplication.Exit(1);
            throw;
        }
        EditorApplication.Exit(0);
    }

    static void EnsureMatchScene()
    {
        string folder = "Assets/Scenes";
        if (!Directory.Exists(folder))
            Directory.CreateDirectory(folder);
        if (!File.Exists(MatchScenePath))
        {
            // In batch mode Unity may leave an untitled, unsaved scene active.
            // Additive scene creation is rejected in that state, so replace it
            // with a clean scene and save the required build scene directly.
            Scene generated = EditorSceneManager.NewScene(
                NewSceneSetup.EmptyScene, NewSceneMode.Single);
            bool saved = EditorSceneManager.SaveScene(generated, MatchScenePath);
            Require(saved, "Unity could not create the generated match scene.");
        }

        EditorBuildSettingsScene[] current = EditorBuildSettings.scenes ??
            new EditorBuildSettingsScene[0];
        bool found = false;
        for (int i = 0; i < current.Length; i++)
        {
            if (current[i] == null || current[i].path != MatchScenePath) continue;
            current[i] = new EditorBuildSettingsScene(MatchScenePath, true);
            found = true;
            break;
        }
        if (!found)
        {
            Array.Resize(ref current, current.Length + 1);
            current[current.Length - 1] =
                new EditorBuildSettingsScene(MatchScenePath, true);
        }
        EditorBuildSettings.scenes = current;
        AssetDatabase.Refresh();
    }

    static void Require(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }
}
#endif
