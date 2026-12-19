#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using System.IO;

[InitializeOnLoad]
public static class BeALegendProjectSetup
{
    static BeALegendProjectSetup()
    {
        EditorApplication.delayCall += EnsureMainScene;
    }
    static void EnsureMainScene()
    {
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
        var scenes=new EditorBuildSettingsScene[1];
        scenes[0]=new EditorBuildSettingsScene(scenePath,true);
        EditorBuildSettings.scenes=scenes;
        AssetDatabase.SaveAssets();
    }
}
#endif