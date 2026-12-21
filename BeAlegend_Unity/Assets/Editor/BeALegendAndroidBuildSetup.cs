#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.Build;
using UnityEngine;

/// <summary>
/// Explicit, repeatable Android release configuration.
/// This tool never switches the active build target and never starts a build.
/// </summary>
public static class BeALegendAndroidBuildSetup
{
    const int MinimumSupportedAndroidApi = 24;

    [MenuItem("Be A Legend/Android/Configure 64-bit Android Build")]
    public static void ConfigureAndroidBuild()
    {
        PlayerSettings.SetScriptingBackend(
            NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);

        PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
        PlayerSettings.Android.forceInternetPermission = true;
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
        PlayerSettings.allowedAutorotateToLandscapeLeft = true;
        PlayerSettings.allowedAutorotateToLandscapeRight = true;
        PlayerSettings.allowedAutorotateToPortrait = false;
        PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
        PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel24;
        PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevelAuto;

        AssetDatabase.SaveAssets();

        string report = AuditAndroidBuildSettings();
        Debug.Log("[Be A Legend] Android configuration applied.\n" + report);
        EditorUtility.DisplayDialog(
            "Be A Legend - Android",
            "تم ضبط إعداد Android بمعمارية ARM64 وIL2CPP.\n\n" + report +
            "\n\nلم يتم تشغيل البناء تلقائيًا.",
            "موافق");
    }

    [MenuItem("Be A Legend/Android/Validate Android Build Settings")]
    public static void ValidateAndroidBuildSettings()
    {
        string report = AuditAndroidBuildSettings();
        Debug.Log("[Be A Legend] Android settings audit passed.\n" + report);
        EditorUtility.DisplayDialog("Be A Legend - Android Audit", report, "موافق");
    }

    public static string AuditAndroidBuildSettings()
    {
        ScriptingImplementation backend =
            PlayerSettings.GetScriptingBackend(NamedBuildTarget.Android);
        Require(backend == ScriptingImplementation.IL2CPP,
            "Android scripting backend must be IL2CPP; current value is " + backend + ".");

        AndroidArchitecture architecture = PlayerSettings.Android.targetArchitectures;
        Require(architecture == AndroidArchitecture.ARM64,
            "Android target architecture must be ARM64 only; current value is " +
            architecture + ".");

        AndroidSdkVersions minimum = PlayerSettings.Android.minSdkVersion;
        Require((int)minimum >= MinimumSupportedAndroidApi,
            "Android minimum API must be 24 or newer; current value is " + minimum + ".");

        AndroidSdkVersions target = PlayerSettings.Android.targetSdkVersion;
        Require(target == AndroidSdkVersions.AndroidApiLevelAuto ||
            (int)target >= (int)minimum,
            "Android target API must be Automatic or greater than/equal to the minimum API.");

        return "Backend: IL2CPP\nArchitecture: ARM64 (arm64-v8a)\nMinimum API: " +
            minimum + "\nTarget API: " + target +
            "\nActive Build Target: " + EditorUserBuildSettings.activeBuildTarget +
            " (unchanged by this tool).";
    }

    static void Require(bool condition, string message)
    {
        if (!condition)
            throw new System.InvalidOperationException(message);
    }
}
#endif
