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
        if(!File.Exists(scenePath))
        {
            var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            EditorSceneManager.SaveScene(scene,scenePath);
        }
        var scenes=new EditorBuildSettingsScene[1];
        scenes[0]=new EditorBuildSettingsScene(scenePath,true);
        EditorBuildSettings.scenes=scenes;
        AssetDatabase.SaveAssets();
    }
}
#endif