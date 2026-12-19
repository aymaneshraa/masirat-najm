#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.Text;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

// Lightweight Play Mode smoke tests that do not require the Unity Test Framework package.
[InitializeOnLoad]
public static class BeALegendPlayModeIntegrationTests
{
    const string MatchScenePath = "Assets/Scenes/BeALegendMatch.unity";
    const string PendingKey = "BeALegend.IntegrationTests.Pending";
    const string ReportPendingKey = "BeALegend.IntegrationTests.ReportPending";
    const string ReportKey = "BeALegend.IntegrationTests.Report";

    static int passed;
    static int failed;
    static readonly StringBuilder report = new StringBuilder();

    static BeALegendPlayModeIntegrationTests()
    {
        EditorApplication.playModeStateChanged -= HandlePlayModeStateChanged;
        EditorApplication.playModeStateChanged += HandlePlayModeStateChanged;
    }

    [MenuItem("Be A Legend/Integration Tests/Run Play Mode Smoke Test")]
    public static void RunPlayModeSmokeTest()
    {
        if (EditorApplication.isPlayingOrWillChangePlaymode)
        {
            Debug.LogWarning("[Be A Legend] Integration smoke test was not started because Unity is already entering or running Play Mode.");
            return;
        }

        Scene activeScene = SceneManager.GetActiveScene();
        if (!activeScene.IsValid() || activeScene.path != MatchScenePath)
        {
            Debug.LogError("[Be A Legend] Open Assets/Scenes/BeALegendMatch.unity as the active scene before running the integration smoke test.");
            return;
        }

        if (activeScene.isDirty)
        {
            Debug.LogError("[Be A Legend] Save the active match scene before running the integration smoke test. The runner will not discard unsaved scene changes.");
            return;
        }

        bool sceneEnabled = false;
        EditorBuildSettingsScene[] buildScenes = EditorBuildSettings.scenes;
        for (int i = 0; i < buildScenes.Length; i++)
        {
            if (buildScenes[i].path == MatchScenePath && buildScenes[i].enabled)
            {
                sceneEnabled = true;
                break;
            }
        }
        if (!sceneEnabled)
        {
            Debug.LogError("[Be A Legend] The match scene is not enabled in Build Settings; the integration smoke test was not started.");
            return;
        }

        passed = 0;
        failed = 0;
        report.Length = 0;
        SessionState.SetBool(PendingKey, true);
        SessionState.SetBool(ReportPendingKey, false);
        SessionState.SetString(ReportKey, string.Empty);
        EditorApplication.isPlaying = true;
    }

    static void HandlePlayModeStateChanged(PlayModeStateChange state)
    {
        if (state == PlayModeStateChange.EnteredPlayMode &&
            SessionState.GetBool(PendingKey, false))
        {
            EditorApplication.delayCall += RunAssertions;
        }
        else if (state == PlayModeStateChange.EnteredEditMode &&
            SessionState.GetBool(ReportPendingKey, false))
        {
            Debug.Log(SessionState.GetString(ReportKey, "[Be A Legend] Integration smoke test finished without a report."));
            SessionState.SetBool(ReportPendingKey, false);
            SessionState.SetString(ReportKey, string.Empty);
        }
    }

    static void RunAssertions()
    {
        passed = 0;
        failed = 0;
        report.Length = 0;

        try
        {
            AuditBootstrapAndMatch();
            // NEXT AUDIT CALL
        }
        catch (Exception exception)
        {
            failed++;
            report.AppendLine("FAIL | Runner exception | " + exception);
        }

        report.AppendLine();
        report.AppendLine("PLAY MODE INTEGRATION RESULT: " +
            (failed == 0 ? "PASS" : "FAIL") +
            " | Passed=" + passed + " | Failed=" + failed);
        SessionState.SetString(ReportKey, report.ToString());
        SessionState.SetBool(PendingKey, false);
        SessionState.SetBool(ReportPendingKey, true);
        EditorApplication.isPlaying = false;
    }

    static void Check(bool condition, string name, string detail)
    {
        if (condition)
        {
            passed++;
            report.AppendLine("PASS | " + name + " | " + detail);
        }
        else
        {
            failed++;
            report.AppendLine("FAIL | " + name + " | " + detail);
        }
    }

    static T[] FindActiveSceneObjects<T>() where T : Component
    {
        T[] all = Resources.FindObjectsOfTypeAll<T>();
        List<T> found = new List<T>();
        Scene activeScene = SceneManager.GetActiveScene();
        for (int i = 0; i < all.Length; i++)
        {
            T component = all[i];
            if (component == null)
                continue;
            Scene objectScene = component.gameObject.scene;
            if (objectScene.IsValid() && objectScene.isLoaded && objectScene == activeScene)
                found.Add(component);
        }
        return found.ToArray();
    }

    static void AuditBootstrapAndMatch()
    {
        BeALegendBootstrap[] bootstraps = FindActiveSceneObjects<BeALegendBootstrap>();
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        Check(bootstraps.Length == 1, "Runtime bootstrap", "Expected exactly one BeALegendBootstrap; found " + bootstraps.Length + ".");
        Check(matches.Length == 1, "Match runtime", "Expected exactly one MatchRuntime; found " + matches.Length + ".");

        if (matches.Length != 1)
            return;

        MatchRuntime match = matches[0];
        Check(match.ball != null, "Match ball reference", "MatchRuntime must own a valid Rigidbody ball.");
        Check(match.home != null && match.home.Length == 11,
            "Home starting roster", "Expected 11 home-player slots; found " +
            (match.home == null ? "null" : match.home.Length.ToString()) + ".");
        Check(match.away != null && match.away.Length == 11,
            "Away starting roster", "Expected 11 away-player slots; found " +
            (match.away == null ? "null" : match.away.Length.ToString()) + ".");
    }

    // NEXT AUDIT METHOD
}
#endif
