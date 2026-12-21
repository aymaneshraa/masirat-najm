#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;
using System.Collections.Generic;
using System.IO;

/// <summary>
/// Registers the default match scene only when it already exists.
/// The original game is previewed from StreamingAssets using the
/// "Tools > Masiret Nagm > Preview Original Game in Browser" command.
/// Do not create or replace scenes automatically during Editor startup.
/// </summary>
[InitializeOnLoad]
public static class BeALegendProjectSetup
{
    const string MatchScenePath = "Assets/Scenes/BeALegendMatch.unity";

    static BeALegendProjectSetup()
    {
        EditorApplication.delayCall += RegisterExistingMatchScene;
    }

    static void RegisterExistingMatchScene()
    {
        // This setup is registration-only. It must never create scenes,
        // particularly while Unity is opening an untitled/unsaved scene.
        if (EditorApplication.isCompiling ||
            EditorApplication.isUpdating ||
            EditorApplication.isPlayingOrWillChangePlaymode)
            return;

        if (!File.Exists(MatchScenePath))
        {
            Debug.Log("[Be A Legend] No generated prototype match scene is present. " +
                      "The original game can be tested using Tools > Masiret Nagm > Preview Original Game in Browser.");
            return;
        }

        List<EditorBuildSettingsScene> scenes =
            new List<EditorBuildSettingsScene>(
                EditorBuildSettings.scenes ?? new EditorBuildSettingsScene[0]);

        bool changed = false;
        bool found = false;
        for (int i = 0; i < scenes.Count; i++)
        {
            if (!string.Equals(scenes[i].path, MatchScenePath,
                System.StringComparison.Ordinal))
                continue;

            found = true;
            if (!scenes[i].enabled)
            {
                scenes[i] = new EditorBuildSettingsScene(MatchScenePath, true);
                changed = true;
            }
            break;
        }

        if (!found)
        {
            scenes.Add(new EditorBuildSettingsScene(MatchScenePath, true));
            changed = true;
        }

        if (changed)
        {
            EditorBuildSettings.scenes = scenes.ToArray();
            AssetDatabase.SaveAssets();
            Debug.Log("[Be A Legend] Registered existing match scene in Build Settings.");
        }
    }

    [MenuItem("Tools/Be A Legend/Register Existing Match Scene")]
    static void RegisterExistingMatchSceneFromMenu()
    {
        RegisterExistingMatchScene();
    }
}
#endif
