#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using System.Collections.Generic;
using System.IO;

[InitializeOnLoad]
public static class BeALegendProjectSetup
{
    static BeALegendProjectSetup()
    {
        EditorApplication.delayCall += EnsureMainScene;
        EditorApplication.playModeStateChanged += OnPlayModeStateChanged;
    }

    static void OnPlayModeStateChanged(PlayModeStateChange state)
    {
        // Scene assets are created only after returning to Edit Mode.
        // A delayed callback can otherwise fire while Unity is entering Play Mode.
        if (state == PlayModeStateChange.EnteredEditMode)
            EditorApplication.delayCall += EnsureMainScene;
    }

    static void EnsureMainScene()
    {
        if (EditorApplication.isPlayingOrWillChangePlaymode)
            return;

        const string folder="Assets/Scenes";
        const string scenePath=folder+"/BeALegendMatch.unity";
        if(!Directory.Exists(folder))Directory.CreateDirectory(folder);
        if (!File.Exists(scenePath))
        {
            Scene previousActiveScene = SceneManager.GetActiveScene();
            Scene generatedScene = default(Scene);
            bool sceneSaved = false;
            try
            {
                generatedScene = EditorSceneManager.NewScene(
                    NewSceneSetup.EmptyScene, NewSceneMode.Additive);
                sceneSaved = EditorSceneManager.SaveScene(generatedScene, scenePath);
            }
            finally
            {
                if (previousActiveScene.IsValid() && previousActiveScene.isLoaded)
                    SceneManager.SetActiveScene(previousActiveScene);
                if (generatedScene.IsValid() && generatedScene.isLoaded)
                    EditorSceneManager.CloseScene(generatedScene, true);
            }

            if (!sceneSaved)
            {
                Debug.LogError("[Be A Legend] Could not create the default match scene: " + scenePath);
                return;
            }
        }
        List<EditorBuildSettingsScene> scenes =
            new List<EditorBuildSettingsScene>(EditorBuildSettings.scenes ?? new EditorBuildSettingsScene[0]);
        bool sceneFound = false;
        for (int i = 0; i < scenes.Count; i++)
        {
            if (!string.Equals(scenes[i].path, scenePath, System.StringComparison.Ordinal))
                continue;

            if (!scenes[i].enabled)
                scenes[i] = new EditorBuildSettingsScene(scenePath, true);
            sceneFound = true;
            break;
        }

        if (!sceneFound)
            scenes.Add(new EditorBuildSettingsScene(scenePath, true));

        EditorBuildSettings.scenes = scenes.ToArray();
        AssetDatabase.SaveAssets();
    }
}
#endif