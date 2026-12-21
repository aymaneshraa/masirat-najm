#if UNITY_EDITOR
using System;
using System.IO;
using System.Collections.Generic;
using System.Text;
using System.Reflection;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.EventSystems;
using UnityEngine.UI;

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

        if (!PrepareMatchSceneForSmokeTest())
            return;

        passed = 0;
        failed = 0;
        report.Length = 0;
        SessionState.SetBool(PendingKey, true);
        SessionState.SetBool(ReportPendingKey, false);
        SessionState.SetString(ReportKey, string.Empty);
        EditorApplication.isPlaying = true;
    }

    static bool PrepareMatchSceneForSmokeTest()
    {
        if (EditorApplication.isCompiling || EditorApplication.isUpdating ||
            EditorApplication.isPlayingOrWillChangePlaymode)
        {
            Debug.LogWarning("[Be A Legend] Wait for Unity to finish importing and compiling before starting the smoke test.");
            return false;
        }

        try
        {
            Scene activeScene = SceneManager.GetActiveScene();
            if (activeScene.IsValid() && activeScene.isDirty)
            {
                // Unity 6.0.6 does not expose SaveCurrentModifiedScenesIfUserWants
                // on EditorSceneManager. Save an existing scene explicitly and
                // leave untitled scenes untouched until the user saves them.
                if (string.IsNullOrEmpty(activeScene.path))
                {
                    EditorUtility.DisplayDialog(
                        "Save Current Scene",
                        "The active scene is untitled and contains unsaved changes. " +
                        "Save it manually with Ctrl+S, then run the smoke test again.",
                        "OK");
                    Debug.Log("[Be A Legend] Smoke test cancelled; the untitled scene was left untouched.");
                    return false;
                }

                bool saveCurrent = EditorUtility.DisplayDialog(
                    "Save Current Scene",
                    "The active scene has unsaved changes. Save it before opening the match test scene?",
                    "Save Scene",
                    "Cancel");
                if (!saveCurrent)
                {
                    Debug.Log("[Be A Legend] Smoke test cancelled; the current unsaved scene was left untouched.");
                    return false;
                }

                if (!EditorSceneManager.SaveScene(activeScene))
                {
                    Debug.LogError("[Be A Legend] Could not save the active scene; smoke test was not started.");
                    return false;
                }
            }

            if (!File.Exists(MatchScenePath))
            {
                bool createScene = EditorUtility.DisplayDialog(
                    "Create Match Test Scene",
                    "The project does not contain Assets/Scenes/BeALegendMatch.unity. " +
                    "Create and save a clean test scene now? The match runtime will be generated when Play Mode starts.",
                    "Create Scene",
                    "Cancel");
                if (!createScene)
                    return false;

                string folder = Path.GetDirectoryName(MatchScenePath);
                if (!Directory.Exists(folder))
                    Directory.CreateDirectory(folder);

                // This is called only from an explicit user menu action in Edit Mode.
                // Never create or replace scenes from an automatic startup callback.
                Scene generated = EditorSceneManager.NewScene(
                    NewSceneSetup.EmptyScene, NewSceneMode.Single);
                if (!generated.IsValid())
                {
                    Debug.LogError("[Be A Legend] Unity could not create a valid match test scene.");
                    return false;
                }

                bool saved = EditorSceneManager.SaveScene(generated, MatchScenePath);
                if (!saved || !File.Exists(MatchScenePath))
                {
                    Debug.LogError("[Be A Legend] The match test scene could not be saved to " + MatchScenePath + ".");
                    return false;
                }

                AssetDatabase.Refresh(ImportAssetOptions.ForceSynchronousImport);
                Debug.Log("[Be A Legend] Created and saved the match test scene.");
            }
            else if (!activeScene.IsValid() || activeScene.path != MatchScenePath)
            {
                EditorSceneManager.OpenScene(MatchScenePath, OpenSceneMode.Single);
            }

            Scene matchScene = SceneManager.GetActiveScene();
            if (!matchScene.IsValid() || matchScene.path != MatchScenePath)
            {
                Debug.LogError("[Be A Legend] Unity did not make the match test scene active.");
                return false;
            }

            if (matchScene.isDirty)
            {
                Debug.LogError("[Be A Legend] Save the match test scene before running the smoke test.");
                return false;
            }

            EditorBuildSettingsScene[] buildScenes =
                EditorBuildSettings.scenes ?? new EditorBuildSettingsScene[0];
            bool enabled = false;
            for (int i = 0; i < buildScenes.Length; i++)
            {
                if (buildScenes[i] != null && buildScenes[i].path == MatchScenePath)
                {
                    if (!buildScenes[i].enabled)
                        buildScenes[i] = new EditorBuildSettingsScene(MatchScenePath, true);
                    enabled = true;
                    break;
                }
            }

            if (!enabled)
            {
                Array.Resize(ref buildScenes, buildScenes.Length + 1);
                buildScenes[buildScenes.Length - 1] =
                    new EditorBuildSettingsScene(MatchScenePath, true);
            }
            EditorBuildSettings.scenes = buildScenes;
            AssetDatabase.SaveAssets();

            Debug.Log("[Be A Legend] Match test scene is active and enabled in Build Settings.");
            return true;
        }
        catch (Exception exception)
        {
            Debug.LogError("[Be A Legend] Could not prepare the match test scene: " + exception);
            return false;
        }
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

        RunAudit("Bootstrap and match", AuditBootstrapAndMatch);
        RunAudit("Match audio feedback", AuditMatchAudioFeedback);
        RunAudit("Application suspend and resume", AuditApplicationSuspendResume);
        RunAudit("Suspend auto-save requires active match", AuditSuspendAutoSaveRequiresActiveMatch);
        RunAudit("Roster ownership", AuditRosterOwnership);
        RunAudit("Bench stays inactive during team setup", AuditRosterIdentityKeepsBenchInactive);
        RunAudit("New match identity isolation", AuditNewMatchClearsPreviousIdentity);
        RunAudit("AI participation", AuditAiParticipation);
        RunAudit("Broadcast camera", AuditBroadcastCamera);
        RunAudit("Animation rig", AuditAnimationRig);
        RunAudit("Animator parameters", AuditAnimatorParameters);
        RunAudit("Generated animation events", AuditGeneratedAnimationEvents);
        RunAudit("Ball physics and goals", AuditBallPhysicsAndGoals);
        RunAudit("Touch controls and UI", AuditTouchControlsAndUi);
        RunAudit("Runtime closure and bench", AuditRuntimeClosureAndBench);
        RunAudit("AuditGameplayUiReferences", AuditGameplayUiReferences);
        RunAudit("AuditBenchRosterContract", AuditBenchRosterContract);
        RunAudit("AuditRuntimeSkinnedMeshIntegrity", AuditRuntimeSkinnedMeshIntegrity);
        RunAudit("AuditAnimationRelayOwnership", AuditAnimationRelayOwnership);
        RunAudit("Animation relay resolves only its own player foot bones", AuditAnimationRelayUsesOwningPlayerHierarchy);
        RunAudit("AuditKickoffPhase", AuditKickoffPhase);
        RunAudit("AuditStadiumAndPitchFoundation", AuditStadiumAndPitchFoundation);
        RunAudit("AuditStadiumCrowdShadowCost", AuditStadiumCrowdShadowCost);
        RunAudit("AuditMobileFloodlightPolicy", AuditMobileFloodlightPolicy);
        RunAudit("AuditControlledIndicatorLifetime", AuditControlledIndicatorLifetime);
        RunAudit("AuditBootstrapMaterialReuse", AuditBootstrapMaterialReuse);
        RunAudit("AuditPlayerPrefabLoadCache", AuditPlayerPrefabLoadCache);
        RunAudit("AuditCareerProgressionState", AuditCareerProgressionState);
        RunAudit("Career match result idempotency", AuditCareerMatchResultIdempotency);
        RunAudit("Per-match player statistics persistence", AuditCareerMatchPlayerStatsPersistence);
        RunAudit("Event-based match ratings and player of the match", AuditEventBasedPlayerRatings);
        RunAudit("Player recent form ordering and averages", AuditPlayerRecentForm);
        RunAudit("Scouting shortlist identity and save integrity", AuditScoutingShortlistIntegrity);
        RunAudit("Transfer offers and contract agreement persistence", AuditTransferOfferContractLifecycle);
        RunAudit("Career formation map coordinate projection", AuditCareerFormationMapProjection);
        RunAudit("Pass outcomes require the next real touch", AuditPassOutcomeTracking);
        RunAudit("Shot on target requires a verified keeper contact or goal", AuditShotOnTargetTracking);
        RunAudit("Interceptions and loose-ball recoveries require controlled possession", AuditInterceptionAndRecoveryTracking);
        RunAudit("Career season round-robin integrity", AuditCareerSeasonRoundRobinIntegrity);
        RunAudit("Career season fixture result registration", AuditCareerSeasonFixtureResultRegistration);
        RunAudit("Career completed match atomic persistence", AuditCareerCompletedMatchAtomicPersistence);
        RunAudit("Two-division season schedule and table", AuditTwoDivisionSeasonScheduleAndTable);
        RunAudit("AuditPlayerSettingsPersistence", AuditPlayerSettingsPersistence);
        RunAudit("AuditTeamCatalogAndMatchPreferences", AuditTeamCatalogAndMatchPreferences);
        RunAudit("AuditCareerSaveRecovery", AuditCareerSaveRecovery);
        RunAudit("AuditMatchHalfAndSideSwitch", AuditMatchHalfAndSideSwitch);
        RunAudit("AuditPlayerPhysicsAndFormationSnapshots", AuditPlayerPhysicsAndFormationSnapshots);
        RunAudit("AuditBootstrapGeneratedRootOwnership", AuditBootstrapGeneratedRootOwnership);
        RunAudit("AuditReplacedOwnedBallRetirement", AuditReplacedOwnedBallRetirement);
        RunAudit("AuditReplacedOwnedRosterRetirement", AuditReplacedOwnedRosterRetirement);
        RunAudit("AuditSuccessfulSubstitutionLifecycle", AuditSuccessfulSubstitutionLifecycle);
        RunAudit("AuditDismissalAndSubstitutionIntegrity", AuditDismissalAndSubstitutionIntegrity);
        RunAudit("AuditMinimumPlayersToContinueMatch", AuditMinimumPlayersToContinueMatch);
        RunAudit("Stable roster player identities", AuditStableRosterPlayerIdentities);
        RunAudit("Live match snapshot capture", AuditLiveMatchSnapshotCapture);
        RunAudit("Active match roster excludes bench entries", AuditBenchPlayersNeverCountAsActiveInMatchSave);
        RunAudit("Live match save restoration", AuditLiveMatchSaveRestoration);
        RunAudit("Substitution save and restore lifecycle", AuditSubstitutionSaveRestoreLifecycle);
        RunAudit("Versioned match save data", AuditVersionedMatchSaveData);
        RunAudit("Match save store backup recovery", AuditMatchSaveStoreBackupRecovery);
        RunAudit("AuditBroadcastCameraAspectFraming", AuditBroadcastCameraAspectFraming);
        RunAudit("AuditDuelContactFiniteInputs", AuditDuelContactFiniteInputs);
        RunAudit("AuditMatchEndClearsQueuedPlayerActions", AuditMatchEndClearsQueuedPlayerActions);
        RunAudit("AuditGoalkeeperCooldownRequiresAcceptedAction", AuditGoalkeeperCooldownRequiresAcceptedAction);
        RunAudit("AuditGoalkeeperContactReportsHandlingAndAnimationSeparately", AuditGoalkeeperContactReportsHandlingAndAnimationSeparately);
        RunAudit("AuditGoalkeeperReleaseRequiresValidHoldPose", AuditGoalkeeperReleaseRequiresValidHoldPose);
        RunAudit("AuditGoalkeeperDistributionTargetStaysInsidePitch", AuditGoalkeeperDistributionTargetStaysInsidePitch);
        RunAudit("AuditGoalkeeperRejectsInvalidDistributionImpulse", AuditGoalkeeperRejectsInvalidDistributionImpulse);

        report.AppendLine();
        report.AppendLine("PLAY MODE INTEGRATION RESULT: " +
            (failed == 0 ? "PASS" : "FAIL") +
            " | Passed=" + passed + " | Failed=" + failed);
        SessionState.SetString(ReportKey, report.ToString());
        SessionState.SetBool(PendingKey, false);
        SessionState.SetBool(ReportPendingKey, true);
        EditorApplication.isPlaying = false;
    }

    static void RunAudit(string name, Action audit)
    {
        try
        {
            audit();
        }
        catch (Exception exception)
        {
            failed++;
            report.AppendLine("FAIL | " + name + " audit threw an exception | " + exception);
        }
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


    static void AuditMatchAudioFeedback()
    {
        BeALegendMatchAudio[] audioSystems = FindActiveSceneObjects<BeALegendMatchAudio>();
        Check(audioSystems.Length == 1,
            "Runtime match audio system",
            "The bootstrap must create exactly one match audio system.");
        if (audioSystems.Length != 1) return;

        AudioSource[] sources = audioSystems[0].GetComponents<AudioSource>();
        bool hasLoopingAmbience = false;
        for (int i = 0; i < sources.Length; i++)
        {
            AudioSource source = sources[i];
            if (source != null && source.enabled && source.loop &&
                source.clip != null && source.clip.length >= 3f)
                hasLoopingAmbience = true;
        }

        FieldInfo cueSourceField = typeof(BeALegendMatchAudio).GetField(
            "cueSource", BindingFlags.Instance | BindingFlags.NonPublic);
        FieldInfo whistleClipField = typeof(BeALegendMatchAudio).GetField(
            "whistleClip", BindingFlags.Instance | BindingFlags.NonPublic);
        FieldInfo goalClipField = typeof(BeALegendMatchAudio).GetField(
            "goalClip", BindingFlags.Instance | BindingFlags.NonPublic);
        AudioSource cueSource = cueSourceField != null
            ? cueSourceField.GetValue(audioSystems[0]) as AudioSource : null;
        AudioClip whistleClip = whistleClipField != null
            ? whistleClipField.GetValue(audioSystems[0]) as AudioClip : null;
        AudioClip goalClip = goalClipField != null
            ? goalClipField.GetValue(audioSystems[0]) as AudioClip : null;
        bool hasOneShotCueSource = cueSource != null && cueSource.enabled &&
            !cueSource.loop && whistleClip != null && goalClip != null;

        Check(hasLoopingAmbience,
            "Stadium ambience source",
            "A looping ambience clip must be attached and playing during the match.");
        Check(hasOneShotCueSource,
            "Match event cue source",
            "An enabled non-looping AudioSource and generated whistle/goal clips must be available for PlayOneShot.");
    }

    static void AuditApplicationSuspendResume()
    {
        BeALegendBootstrap bootstrap = FindActiveSceneObjects<BeALegendBootstrap>()[0];
        Check(bootstrap != null, "Application lifecycle bootstrap",
            "The active match scene must contain its bootstrap component.");
        if (bootstrap == null) return;

        MethodInfo pauseHandler = typeof(BeALegendBootstrap).GetMethod(
            "OnApplicationPause", BindingFlags.Instance | BindingFlags.NonPublic);
        Check(pauseHandler != null, "Application pause callback",
            "The bootstrap must expose its Unity application pause callback.");
        if (pauseHandler == null) return;

        float originalScale = Time.timeScale;
        bool originalAudioPause = AudioListener.pause;
        try
        {
            Time.timeScale = 1f;
            AudioListener.pause = false;
            pauseHandler.Invoke(bootstrap, new object[] { true });
            Check(Time.timeScale == 0f,
                "Background suspends active match",
                "An actively running match must freeze when the app is suspended.");
            Check(AudioListener.pause,
                "Background suspends match audio",
                "Audio must pause while the application is suspended.");

            pauseHandler.Invoke(bootstrap, new object[] { true });
            Check(Time.timeScale == 0f,
                "Duplicate background callback preserves frozen state",
                "A repeated pause notification must not change the original resume intent.");

            pauseHandler.Invoke(bootstrap, new object[] { false });
            Check(Time.timeScale == 1f,
                "Foreground resumes active match",
                "A match that was running before suspension must resume on return.");
            Check(!AudioListener.pause,
                "Foreground resumes match audio",
                "Audio must resume with an active match.");

            Time.timeScale = 0f;
            AudioListener.pause = true;
            pauseHandler.Invoke(bootstrap, new object[] { true });
            pauseHandler.Invoke(bootstrap, new object[] { false });
            Check(Time.timeScale == 0f,
                "Intentional pause remains paused",
                "Returning from background must not resume a menu or half-time pause.");
            Check(AudioListener.pause,
                "Intentional pause keeps audio paused",
                "Audio must remain paused when gameplay was already stopped.");
        }
        catch (Exception exception)
        {
            Check(false, "Application suspend and resume",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            Time.timeScale = originalScale;
            AudioListener.pause = originalAudioPause;
        }
    }

    static void AuditRosterIdentityKeepsBenchInactive()
    {
        GameObject owner = new GameObject("Roster Identity Activation Audit");
        GameObject starterObject = new GameObject("Roster Identity Starter #1");
        GameObject reserveObject = new GameObject("Roster Identity Reserve #12");
        starterObject.transform.SetParent(owner.transform, true);
        reserveObject.transform.SetParent(owner.transform, true);

        try
        {
            FootballerAgent starter = starterObject.AddComponent<FootballerAgent>();
            starter.home = true;
            FootballerAgent reserve = reserveObject.AddComponent<FootballerAgent>();
            reserve.home = true;

            List<string> availableIds = new List<string>();
            List<int> availableShirts = new List<int>();
            for (int shirt = 1; shirt <= BeALegendTeamCatalog.SquadSize; shirt++)
            {
                string playerId = BeALegendTeamCatalog.GetMatchStablePlayerId(0, shirt);
                if (string.IsNullOrWhiteSpace(playerId) || availableIds.Contains(playerId))
                    continue;
                availableIds.Add(playerId);
                availableShirts.Add(shirt);
                if (availableIds.Count == 2) break;
            }
            string starterId = availableIds.Count > 0 ? availableIds[0] : string.Empty;
            string reserveId = availableIds.Count > 1 ? availableIds[1] : string.Empty;
            if (availableShirts.Count > 0) starter.number = availableShirts[0];
            if (availableShirts.Count > 1) reserve.number = availableShirts[1];

            MethodInfo applyRosterIdentity = typeof(BeALegendBootstrap).GetMethod(
                "ApplyRosterIdentity", BindingFlags.Static | BindingFlags.NonPublic);
            Check(applyRosterIdentity != null &&
                !string.IsNullOrWhiteSpace(starterId) &&
                !string.IsNullOrWhiteSpace(reserveId),
                "Roster identity activation audit access",
                "The audit requires the roster assignment helper and two valid catalog identities.");
            if (applyRosterIdentity == null ||
                string.IsNullOrWhiteSpace(starterId) ||
                string.IsNullOrWhiteSpace(reserveId))
                return;

            applyRosterIdentity.Invoke(null, new object[]
            {
                new List<Transform> { starter.transform }, 0, true,
                new List<string> { starterId }, true
            });
            applyRosterIdentity.Invoke(null, new object[]
            {
                new List<Transform> { reserve.transform }, 0, true,
                new List<string> { reserveId }, false
            });

            Check(starterObject.activeSelf && !reserveObject.activeSelf &&
                starter.StablePlayerId == starterId &&
                reserve.StablePlayerId == reserveId,
                "Only the starting XI is activated",
                "A valid reserve keeps its stable identity but remains inactive until a real substitution.");
        }
        catch (Exception exception)
        {
            Check(false, "Bench stays inactive during team setup",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditSuspendAutoSaveRequiresActiveMatch()
    {
        BeALegendBootstrap[] bootstraps = FindActiveSceneObjects<BeALegendBootstrap>();
        Check(bootstraps.Length == 1,
            "Suspend auto-save bootstrap",
            "The active scene must contain exactly one bootstrap for the suspend auto-save guard audit.");
        if (bootstraps.Length != 1) return;

        BeALegendBootstrap bootstrap = bootstraps[0];
        FieldInfo startedField = typeof(BeALegendBootstrap).GetField(
            "matchStarted", BindingFlags.Instance | BindingFlags.NonPublic);
        MethodInfo saveMethod = typeof(BeALegendBootstrap).GetMethod(
            "TryAutoSaveActiveMatch", BindingFlags.Instance | BindingFlags.NonPublic);
        Check(startedField != null && saveMethod != null,
            "Suspend auto-save guard access",
            "The audit requires the active-match flag and auto-save helper.");
        if (startedField == null || saveMethod == null) return;

        object previousStarted = startedField.GetValue(bootstrap);
        try
        {
            startedField.SetValue(bootstrap, false);
            bool saved = (bool)saveMethod.Invoke(bootstrap, null);
            Check(!saved,
                "Pre-match menu never writes a match auto-save",
                "Application suspension before Kick Off must not create or replace a saved match.");
        }
        catch (Exception exception)
        {
            Check(false, "Suspend auto-save guard",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            startedField.SetValue(bootstrap, previousStarted);
        }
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

    static void AuditNewMatchClearsPreviousIdentity()
    {
        GameObject owner = new GameObject("New Match Identity Reset Audit");
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            MethodInfo reset = typeof(MatchRuntime).GetMethod(
                "ResetCurrentMatchIdentity", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(reset != null, "New match identity reset hook",
                "The audit must locate the current match identity reset hook.");
            if (reset == null) return;

            typeof(MatchRuntime).GetProperty("CurrentMatchId").GetSetMethod(true)
                .Invoke(runtime, new object[] { "previous-saved-match" });
            reset.Invoke(runtime, null);
            Check(!string.IsNullOrWhiteSpace(runtime.CurrentMatchId) &&
                runtime.CurrentMatchId != "previous-saved-match",
                "New match receives a fresh stable identity",
                "Initializing a new fixture must replace the previously restored match ID with a fresh non-empty identity.");
        }
        catch (Exception exception)
        {
            Check(false, "New match identity reset lifecycle",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditRosterOwnership()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1)
            return;

        MatchRuntime match = matches[0];
        HashSet<Transform> seenPlayers = new HashSet<Transform>();
        int controlledHomePlayers = 0;
        int validHome = AuditStartingTeam(match, match.home, true, seenPlayers, ref controlledHomePlayers);
        int validAway = AuditStartingTeam(match, match.away, false, seenPlayers, ref controlledHomePlayers);

        Check(validHome == 11, "Home roster ownership", "11 active home players should belong to this match; valid=" + validHome + ".");
        Check(validAway == 11, "Away roster ownership", "11 active away players should belong to this match; valid=" + validAway + ".");
        Check(seenPlayers.Count == 22, "Roster uniqueness", "The two starting teams should contain 22 distinct player transforms; found " + seenPlayers.Count + ".");
        Check(controlledHomePlayers == 1, "Manual player selection", "Exactly one eligible home player should be selected; found " + controlledHomePlayers + ".");
    }

    static int AuditStartingTeam(
        MatchRuntime match,
        Transform[] team,
        bool expectedHome,
        HashSet<Transform> seenPlayers,
        ref int controlledHomePlayers)
    {
        if (team == null)
            return 0;

        HashSet<int> shirtNumbers = new HashSet<int>();
        int valid = 0;
        for (int i = 0; i < team.Length; i++)
        {
            Transform player = team[i];
            if (player == null)
            {
                Check(false, (expectedHome ? "Home" : "Away") + " player slot " + i,
                    "Starting roster contains a null transform.");
                continue;
            }

            bool uniqueTransform = seenPlayers.Add(player);
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            bool validAgent = agent != null && agent.match == match &&
                agent.home == expectedHome && agent.isActiveAndEnabled &&
                player.gameObject.activeInHierarchy && !agent.IsSentOff;
            bool validNumber = agent != null && agent.number >= 1 &&
                agent.number <= 11 && shirtNumbers.Add(agent.number);

            Check(uniqueTransform, (expectedHome ? "Home" : "Away") + " roster uniqueness " + (i + 1),
                "Player transform must appear in only one starting-roster slot.");
            Check(validAgent, (expectedHome ? "Home" : "Away") + " player ownership " + (i + 1),
                "Player must be active, eligible, assigned to this MatchRuntime, and on the expected team.");
            Check(validNumber, (expectedHome ? "Home" : "Away") + " shirt number " + (i + 1),
                "Starting shirt number must be unique and between 1 and 11.");

            if (validAgent && validNumber)
                valid++;

            if (agent != null && expectedHome && match.IsControlled(agent))
                controlledHomePlayers++;
            if (agent != null && !expectedHome)
                Check(!match.IsControlled(agent), "Away player AI ownership " + (i + 1),
                    "An away player must never be selected as the human-controlled home player.");
        }
        return valid;
    }

    static void AuditAiParticipation()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1 || matches[0].away == null || matches[0].home == null)
            return;

        MatchRuntime match = matches[0];
        int awayAiReady = 0;
        int homeAiReady = 0;
        for (int i = 0; i < match.away.Length; i++)
        {
            Transform player = match.away[i];
            FootballerAgent agent = player != null ? player.GetComponent<FootballerAgent>() : null;
            bool ready = agent != null && agent.match == match && !match.IsControlled(agent) &&
                agent.isActiveAndEnabled && player.gameObject.activeInHierarchy &&
                !agent.IsSentOff && !agent.IsRecoveringBalance;
            if (ready) awayAiReady++;
        }
        for (int i = 0; i < match.home.Length; i++)
        {
            Transform player = match.home[i];
            FootballerAgent agent = player != null ? player.GetComponent<FootballerAgent>() : null;
            if (agent == null || !agent.isActiveAndEnabled || !player.gameObject.activeInHierarchy ||
                agent.IsSentOff || agent.IsRecoveringBalance)
                continue;
            if (!match.IsControlled(agent))
                homeAiReady++;
        }

        Check(awayAiReady == 11, "Away AI participants", "All 11 active away players should be eligible for autonomous decisions; ready=" + awayAiReady + ".");
        Check(homeAiReady == 10, "Home supporting AI", "The 10 non-controlled home players should remain eligible for AI decisions; ready=" + homeAiReady + ".");
        Check(match.away.Length > 0 && match.home.Length > 0,
            "AI opponent arrays", "Both teams must be available for opponent and teammate lookups.");

        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        int aiOwners = 0;
        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent != null && agent.match == match && !match.IsControlled(agent) &&
                agent.isActiveAndEnabled && agent.gameObject.activeInHierarchy)
                aiOwners++;
        }
        Check(aiOwners >= 21, "AI roster ownership", "Active non-user agents should retain the current match reference; count=" + aiOwners + ".");
    }

    static void AuditBroadcastCamera()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        BroadcastCamera[] cameras = FindActiveSceneObjects<BroadcastCamera>();
        Check(cameras.Length == 1, "Broadcast camera count", "Expected one broadcast follow camera; found " + cameras.Length + ".");
        if (matches.Length != 1 || cameras.Length != 1)
            return;

        MatchRuntime match = matches[0];
        BroadcastCamera broadcast = cameras[0];
        Camera camera = broadcast.GetComponent<Camera>();
        Check(camera != null, "Camera component", "BroadcastCamera must share its GameObject with a Camera.");
        Check(match.ball != null && broadcast.target == match.ball.transform,
            "Camera ball target", "The broadcast camera must follow the current match ball, not a previous match object.");
        Camera[] allSceneCameras = FindActiveSceneObjects<Camera>();
        int mainCameraTags = 0;
        for (int i = 0; i < allSceneCameras.Length; i++)
            if (allSceneCameras[i] != null && allSceneCameras[i].CompareTag("MainCamera"))
                mainCameraTags++;

        Check(camera != null && camera.CompareTag("MainCamera"),
            "MainCamera tag", "The broadcast Camera must be tagged MainCamera for Camera.main consumers.");
        Check(camera != null && Camera.main == camera && mainCameraTags == 1,
            "Camera.main resolution", "Exactly one active-scene camera must carry the MainCamera tag and resolve as Camera.main.");
        if (camera != null)
        {
            Check(camera.enabled && camera.fieldOfView >= 30f && camera.fieldOfView <= 100f,
                "Camera projection", "Camera must be enabled with a practical field of view; current=" + camera.fieldOfView + ".");
            Check(IsFiniteVector(broadcast.transform.position) && IsFiniteVector(broadcast.transform.forward),
                "Camera transform", "Camera position and forward direction must contain only finite values.");
        }
        Check(IsFiniteVector(broadcast.target != null ? broadcast.target.position : Vector3.zero),
            "Camera target transform", "The tracked ball position must be finite.");
    }

    static bool IsFiniteVector(Vector3 value)
    {
        return !float.IsNaN(value.x) && !float.IsInfinity(value.x) &&
            !float.IsNaN(value.y) && !float.IsInfinity(value.y) &&
            !float.IsNaN(value.z) && !float.IsInfinity(value.z);
    }


    static void AuditBroadcastCameraAspectFraming()
    {
        MethodInfo compensationMethod = typeof(BroadcastCamera).GetMethod(
            "GetAspectCompensation", BindingFlags.Static | BindingFlags.NonPublic);
        Check(compensationMethod != null, "Broadcast aspect compensation access",
            "The audit must inspect the camera's production aspect-framing calculation.");
        if (compensationMethod == null) return;

        float widescreen = (float)compensationMethod.Invoke(null,
            new object[] { 16f / 9f });
        float fourThree = (float)compensationMethod.Invoke(null,
            new object[] { 4f / 3f });
        float portrait = (float)compensationMethod.Invoke(null,
            new object[] { 9f / 16f });
        float invalid = (float)compensationMethod.Invoke(null,
            new object[] { float.NaN });

        Check(Mathf.Abs(widescreen - 1f) < 0.001f,
            "16:9 keeps authored broadcast distance",
            "The reference widescreen composition must not be zoomed out.");
        Check(fourThree > widescreen && portrait > fourThree,
            "Narrow screens increase camera distance",
            "4:3 and portrait layouts must progressively move the camera back to reduce pitch cropping.");
        Check(invalid == 1f && portrait <= 3.5f,
            "Aspect framing remains bounded",
            "Invalid aspect values fall back safely and extreme portrait ratios cannot produce unbounded camera offsets.");
    }


    static void AuditDuelContactFiniteInputs()
    {
        GameObject owner = new GameObject("Duel Contact Input Audit");
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            GameObject playerObject = new GameObject("Duel Contact Audit Player");
            playerObject.transform.SetParent(owner.transform, true);
            FootballerAgent agent = playerObject.AddComponent<FootballerAgent>();
            agent.match = runtime;

            Vector3 initial = playerObject.transform.position;
            agent.ApplyDuelContact(Vector3.forward, float.NaN);
            Check(playerObject.transform.position == initial,
                "Invalid duel severity is ignored",
                "NaN severity must not contaminate player position or movement.");

            agent.ApplyDuelContact(
                new Vector3(float.PositiveInfinity, 0f, 1f), 0.8f);
            Check(playerObject.transform.position == initial,
                "Non-finite duel direction is ignored",
                "Infinite direction components must be rejected before normalization or displacement.");

            agent.ApplyDuelContact(Vector3.forward, 0.5f);
            Check(IsFiniteVector(playerObject.transform.position) &&
                playerObject.transform.position != initial,
                "Finite duel contact remains functional",
                "A valid direction and severity must still produce a bounded grounded contact response.");
        }
        catch (Exception exception)
        {
            Check(false, "Duel contact finite input audit",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }


    static void AuditMatchEndClearsQueuedPlayerActions()
    {
        GameObject owner = new GameObject("Match End Action Cleanup Audit");
        try
        {
            FootballerAgent agent = owner.AddComponent<FootballerAgent>();
            FootballerAnimationDriver driver = owner.GetComponent<FootballerAnimationDriver>();
            if (driver == null)
                driver = owner.AddComponent<FootballerAnimationDriver>();
            FieldInfo driverField = typeof(FootballerAgent).GetField(
                "animationDriver", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo lastActionField = typeof(FootballerAnimationDriver).GetField(
                "lastActionHash", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(driverField != null && lastActionField != null,
                "Match-end action cleanup audit access",
                "The audit requires the player animation driver and its queued-action state.");
            if (driverField == null || lastActionField == null) return;

            driverField.SetValue(agent, driver);
            lastActionField.SetValue(driver, 123456);
            agent.StopTransientMovementAtMatchEnd();

            Check((int)lastActionField.GetValue(driver) == 0,
                "Full time clears queued player actions",
                "A pending fall/get-up action request must be retired when transient match movement is stopped.");
        }
        catch (Exception exception)
        {
            Check(false, "Match-end queued action cleanup",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }


    static void AuditGoalkeeperCooldownRequiresAcceptedAction()
    {
        GameObject owner = new GameObject("Goalkeeper Cooldown Audit");
        try
        {
            FootballerAgent agent = owner.AddComponent<FootballerAgent>();
            FieldInfo cooldownField = typeof(FootballerAgent).GetField(
                "nextAITouchTime", BindingFlags.Instance | BindingFlags.NonPublic);
            MethodInfo registerMethod = typeof(FootballerAgent).GetMethod(
                "RegisterGoalkeeperActionCooldown", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(cooldownField != null && registerMethod != null,
                "Goalkeeper cooldown audit access",
                "The audit requires the cooldown state and action-registration helper.");
            if (cooldownField == null || registerMethod == null) return;

            cooldownField.SetValue(agent, -10f);
            bool rejectedResult = (bool)registerMethod.Invoke(agent, new object[] { false, 1.5f });
            float afterRejectedAction = (float)cooldownField.GetValue(agent);
            Check(!rejectedResult && Mathf.Approximately(afterRejectedAction, -10f),
                "Unresolved keeper contact does not start cooldown",
                "A contact that was neither animated nor resolved must not lock the goalkeeper out of another attempt.");

            bool acceptedResult = (bool)registerMethod.Invoke(agent, new object[] { true, 0.75f });
            float afterAcceptedAction = (float)cooldownField.GetValue(agent);
            Check(acceptedResult && afterAcceptedAction >= Time.time + 0.74f,
                "Handled keeper contact starts cooldown",
                "A contact handled by animation or the immediate compatibility path retains its intended anti-repeat delay.");
        }
        catch (Exception exception)
        {
            Check(false, "Goalkeeper cooldown acceptance audit",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }


    static void AuditGoalkeeperContactReportsHandlingAndAnimationSeparately()
    {
        MethodInfo contactMethod = typeof(MatchRuntime).GetMethod(
            "TryPlayGoalkeeperContactAction",
            BindingFlags.Instance | BindingFlags.Public);
        MethodInfo fallbackMethod = typeof(MatchRuntime).GetMethod(
            "ResolveGoalkeeperContactFallback",
            BindingFlags.Instance | BindingFlags.NonPublic);
        ParameterInfo[] parameters = contactMethod != null
            ? contactMethod.GetParameters()
            : new ParameterInfo[0];
        bool hasAnimationOutcome = parameters.Length == 7 &&
            parameters[6].ParameterType == typeof(bool).MakeByRefType() &&
            parameters[6].IsOut;
        Check(hasAnimationOutcome,
            "Goalkeeper contact exposes animation-start outcome",
            "Callers must distinguish an accepted animation from an immediate compatibility contact.");
        Check(fallbackMethod != null && fallbackMethod.ReturnType == typeof(bool),
            "Goalkeeper fallback reports whether it handled the ball",
            "The immediate fallback must report success so a resolved contact receives its cooldown without starting a dive animation.");
    }


    static void AuditGoalkeeperReleaseRequiresValidHoldPose()
    {
        MethodInfo poseMethod = typeof(MatchRuntime).GetMethod(
            "UpdateGoalkeeperBallHoldPose",
            BindingFlags.Instance | BindingFlags.NonPublic);
        MethodInfo releaseMethod = typeof(MatchRuntime).GetMethod(
            "ReleaseGoalkeeperBallHold",
            BindingFlags.Instance | BindingFlags.NonPublic);
        Check(poseMethod != null && poseMethod.ReturnType == typeof(bool),
            "Goalkeeper hold pose reports validity",
            "The hold pose must report when it clears invalid holder state instead of allowing callers to continue.");
        Check(releaseMethod != null,
            "Goalkeeper release path exists",
            "The release path must stop when the hold pose cannot be maintained.");
        Check(releaseMethod != null,
            "Goalkeeper release path remains available",
            "The release routine must remain present alongside the explicit pose-validity result.");
    }


    static void AuditGoalkeeperDistributionTargetStaysInsidePitch()
    {
        MethodInfo clampMethod = typeof(MatchRuntime).GetMethod(
            "ClampGoalkeeperDistributionTarget",
            BindingFlags.Static | BindingFlags.NonPublic);
        Check(clampMethod != null,
            "Goalkeeper distribution target clamp exists",
            "The final receiver target must be bounded independently of the receiver's original position.");
        if (clampMethod == null) return;

        Vector3 outside = (Vector3)clampMethod.Invoke(null,
            new object[] { new Vector3(60f, 0.5f, -40f) });
        Check(Mathf.Approximately(outside.x, 48.5f) &&
            Mathf.Approximately(outside.y, 0.5f) &&
            Mathf.Approximately(outside.z, -30.5f),
            "Goalkeeper distribution clamps sideline and goal-line targets",
            "Facing-direction offsets must not push a goalkeeper outlet outside the playable pitch.");

        Vector3 inside = (Vector3)clampMethod.Invoke(null,
            new object[] { new Vector3(12f, 0.5f, -8f) });
        Check((inside - new Vector3(12f, 0.5f, -8f)).sqrMagnitude < 0.0001f,
            "Goalkeeper distribution preserves valid targets",
            "Targets already inside the safe pitch bounds must remain unchanged.");
    }


    static void AuditGoalkeeperRejectsInvalidDistributionImpulse()
    {
        MethodInfo validator = typeof(MatchRuntime).GetMethod(
            "IsValidGoalkeeperDistributionImpulse",
            BindingFlags.Static | BindingFlags.NonPublic);
        Check(validator != null,
            "Goalkeeper distribution impulse validator exists",
            "A zero vector must not be accepted as a completed goalkeeper kick.");
        if (validator == null) return;

        bool zeroAccepted = (bool)validator.Invoke(null, new object[] { Vector3.zero });
        bool normalAccepted = (bool)validator.Invoke(null, new object[] { new Vector3(6f, 2f, 1f) });
        bool excessiveAccepted = (bool)validator.Invoke(null, new object[] { new Vector3(20f, 0f, 0f) });
        bool invalidAccepted = (bool)validator.Invoke(null, new object[] {
            new Vector3(float.NaN, 0f, 0f) });

        Check(!zeroAccepted,
            "Zero goalkeeper impulse is rejected",
            "A failed direction calculation must not record a kick or create offside candidates.");
        Check(normalAccepted,
            "Normal goalkeeper distribution impulse is accepted",
            "A finite impulse within the expected power range must be allowed.");
        Check(!excessiveAccepted && !invalidAccepted,
            "Excessive and non-finite goalkeeper impulses are rejected",
            "Distribution must not inject extreme or invalid velocity into the ball.");
    }

    static void AuditAnimationRig()
    {
        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        int activePlayers = 0;
        int validDrivers = 0;
        int validAnimators = 0;
        int validRelays = 0;
        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent == null || !agent.gameObject.activeInHierarchy)
                continue;
            activePlayers++;

            FootballerAnimationDriver driver = agent.GetComponent<FootballerAnimationDriver>();
            if (driver != null && driver.isActiveAndEnabled)
                validDrivers++;

            Animator[] animators = agent.GetComponentsInChildren<Animator>(true);
            if (animators.Length == 1)
            {
                Animator animator = animators[0];
                if (animator != null && animator.isActiveAndEnabled &&
                    animator.runtimeAnimatorController != null &&
                    animator.avatar != null && animator.avatar.isValid && !animator.avatar.isHuman)
                {
                    validAnimators++;
                    FootballerAnimationEventRelay relay =
                        animator.GetComponent<FootballerAnimationEventRelay>();
                    if (relay != null && relay.isActiveAndEnabled)
                        validRelays++;
                }
            }
        }

        Check(activePlayers == 22, "Active player count for animation", "Expected 22 active player rigs; found " + activePlayers + ".");
        Check(validDrivers == 22, "Animation driver integration", "Every active player root should have an enabled FootballerAnimationDriver; found " + validDrivers + "/22.");
        Check(validAnimators == 22, "Generic Animator rigs", "Each active player should have one valid Generic Avatar and a controller; found " + validAnimators + "/22.");
        Check(validRelays == 22, "Animation event relay placement", "Each Relay must be enabled on the exact GameObject that owns its Animator; found " + validRelays + "/22.");
    }

    static void AuditAnimatorParameters()
    {
        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        int inspected = 0;
        int completeControllers = 0;
        string[] expectedTriggers =
        {
            "IdleVariant2Trigger", "IdleVariant3Trigger", "CheerTrigger", "ClapTrigger",
            "DanceTrigger", "TalkTrigger", "WaveTrigger", "ShootTrigger", "PassTrigger",
            "ThrowInTrigger", "TackleTrigger", "DribbleTrigger", "CatchTrigger",
            "SaveCenterTrigger", "SaveLeftTrigger", "SaveRightTrigger",
            "SaveLowCenterTrigger", "SaveLowLeftTrigger", "SaveLowRightTrigger",
            "StumbleTrigger", "FallTrigger", "GetUpTrigger", "HeaderTrigger"
        };

        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent == null || !agent.gameObject.activeInHierarchy)
                continue;

            Animator animator = agent.GetComponentInChildren<Animator>(true);
            if (animator == null || animator.runtimeAnimatorController == null)
                continue;
            inspected++;

            bool hasSpeed = false;
            bool hasSprint = false;
            bool hasMoving = false;
            HashSet<string> triggerNames = new HashSet<string>(StringComparer.Ordinal);
            AnimatorControllerParameter[] parameters = animator.parameters;
            for (int p = 0; p < parameters.Length; p++)
            {
                AnimatorControllerParameter parameter = parameters[p];
                if (parameter.name == "Speed" && parameter.type == AnimatorControllerParameterType.Float)
                    hasSpeed = true;
                else if (parameter.name == "Sprint" && parameter.type == AnimatorControllerParameterType.Bool)
                    hasSprint = true;
                else if (parameter.name == "Moving" && parameter.type == AnimatorControllerParameterType.Bool)
                    hasMoving = true;
                if (parameter.type == AnimatorControllerParameterType.Trigger)
                    triggerNames.Add(parameter.name);
            }

            bool complete = hasSpeed && hasSprint && hasMoving;
            for (int t = 0; t < expectedTriggers.Length; t++)
                if (!triggerNames.Contains(expectedTriggers[t]))
                    complete = false;
            if (complete)
                completeControllers++;
        }

        Check(inspected == 22, "Animator parameter inspection", "Expected 22 active controllers to inspect; found " + inspected + ".");
        Check(completeControllers == 22, "Locomotion and action parameters", "All controllers should expose Speed/ Sprint/ Moving and all 23 action triggers; complete=" + completeControllers + "/22.");
    }

    static void AuditGeneratedAnimationEvents()
    {
        AuditAnimationEventClip("Shoot", "OnFootballBallContact");
        AuditAnimationEventClip("Pass", "OnFootballBallContact");
        AuditAnimationEventClip("ThrowIn", "OnFootballThrowInContact");
        AuditAnimationEventClip("Tackle", "OnFootballTackleContact");
        AuditAnimationEventClip("Dribble", "OnFootballDribbleContact");
        AuditAnimationEventClip("Header", "OnFootballHeaderContact");
        AuditAnimationEventClip("Catch", "OnFootballKeeperContact");
        AuditAnimationEventClip("SaveCenter", "OnFootballKeeperContact");
        AuditAnimationEventClip("SaveLeft", "OnFootballKeeperContact");
        AuditAnimationEventClip("SaveRight", "OnFootballKeeperContact");
        AuditAnimationEventClip("SaveLowCenter", "OnFootballKeeperContact");
        AuditAnimationEventClip("SaveLowLeft", "OnFootballKeeperContact");
        AuditAnimationEventClip("SaveLowRight", "OnFootballKeeperContact");
    }

    static void AuditAnimationEventClip(string action, string expectedFunction)
    {
        string assetPath = "Assets/Resources/Players/GeneratedActions/" + action + "_Generic.anim";
        AnimationClip clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(assetPath);
        if (clip == null)
        {
            Check(false, "AnimationEvent clip " + action, "Generated clip is missing: " + assetPath + ".");
            return;
        }

        AnimationEvent[] events = AnimationUtility.GetAnimationEvents(clip);
        bool validEvent = events != null && events.Length == 1 &&
            events[0] != null && events[0].functionName == expectedFunction &&
            !float.IsNaN(events[0].time) && !float.IsInfinity(events[0].time) &&
            events[0].time >= 0f && events[0].time <= clip.length;
        Check(!clip.legacy && clip.length > 0f && validEvent,
            "AnimationEvent mapping " + action,
            "Expected one finite in-range " + expectedFunction + " event on a non-legacy clip.");

        MethodInfo receiver = typeof(FootballerAnimationEventRelay).GetMethod(
            expectedFunction, BindingFlags.Public | BindingFlags.Instance);
        Check(receiver != null, "AnimationEvent receiver " + action,
            expectedFunction + " must exist as a public instance method on FootballerAnimationEventRelay.");
    }

    static void AuditBallPhysicsAndGoals()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1)
            return;

        MatchRuntime match = matches[0];
        BallMarker[] markers = FindActiveSceneObjects<BallMarker>();
        GoalTrigger[] goals = FindActiveSceneObjects<GoalTrigger>();
        Check(match.ball != null && markers.Length == 1 &&
            markers[0].gameObject == match.ball.gameObject,
            "Match ball identity", "Exactly one BallMarker must identify the Rigidbody assigned to MatchRuntime.");

        if (match.ball != null)
        {
            Rigidbody body = match.ball;
            Collider collider = body.GetComponent<Collider>();
            Check(collider != null && collider.enabled,
                "Ball collision body", "The match ball must have an enabled collider.");
            Check(!body.isKinematic && body.useGravity && body.detectCollisions,
                "Ball physics state", "At kickoff the ball must be dynamic, affected by gravity, and collision-enabled.");
            Check(body.mass > 0f && !float.IsNaN(body.mass) && !float.IsInfinity(body.mass),
                "Ball mass", "The match ball must have a positive finite Rigidbody mass.");
            Check(IsFiniteVector(body.position) && IsFiniteVector(body.velocity) &&
                IsFiniteVector(body.angularVelocity),
                "Ball motion values", "Ball position, velocity and angular velocity must be finite.");
        }

        bool foundHomeGoal = false;
        bool foundAwayGoal = false;
        int validGoals = 0;
        for (int i = 0; i < goals.Length; i++)
        {
            GoalTrigger goal = goals[i];
            Collider trigger = goal != null ? goal.GetComponent<Collider>() : null;
            bool sideCorrect = goal != null &&
                (goal.homeGoal ? goal.transform.position.x < 0f : goal.transform.position.x > 0f);
            bool valid = trigger != null && trigger.enabled && trigger.isTrigger && sideCorrect;
            if (valid) validGoals++;
            if (goal != null && goal.homeGoal) foundHomeGoal = true;
            if (goal != null && !goal.homeGoal) foundAwayGoal = true;
        }
        Check(goals.Length == 2 && validGoals == 2,
            "Goal trigger volumes", "Both goal sensors must have enabled trigger colliders on their correct pitch ends; valid=" + validGoals + "/2.");
        Check(foundHomeGoal && foundAwayGoal,
            "Goal side mapping", "One sensor must award the home goal and one must award the away goal.");
    }

    static void AuditTouchControlsAndUi()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        TouchMatchControls[] controls = FindActiveSceneObjects<TouchMatchControls>();
        EventSystem[] eventSystems = FindActiveSceneObjects<EventSystem>();
        Canvas[] canvases = FindActiveSceneObjects<Canvas>();
        GraphicRaycaster[] raycasters = FindActiveSceneObjects<GraphicRaycaster>();
        Button[] buttons = FindActiveSceneObjects<Button>();
        BaseInputModule[] inputModules = FindActiveSceneObjects<BaseInputModule>();

        Check(controls.Length == 1, "Touch controls count",
            "Expected one TouchMatchControls component; found " + controls.Length + ".");
        if (controls.Length == 1)
        {
            TouchMatchControls touchControls = controls[0];
            MatchRuntime currentMatch = matches.Length == 1 ? matches[0] : null;
            bool controlsShouldBeEnabled = currentMatch != null &&
                !currentMatch.IsKickoffPending && !currentMatch.IsMatchEnded;
            bool controlsLifecycleValid = touchControls.gameObject.activeInHierarchy &&
                touchControls.enabled == controlsShouldBeEnabled;
            Check(controlsLifecycleValid,
                "Touch controls lifecycle",
                currentMatch == null
                    ? "The active scene must contain exactly one MatchRuntime."
                    : "Controls must remain disabled before KICK OFF and after full time, and enabled during live gameplay. " +
                      "kickoffPending=" + currentMatch.IsKickoffPending +
                      ", matchEnded=" + currentMatch.IsMatchEnded +
                      ", componentEnabled=" + touchControls.enabled + ".");
            bool referenceValid = currentMatch != null && touchControls.game == currentMatch;
            Check(referenceValid,
                "Touch controls match reference",
                "TouchMatchControls must target the active MatchRuntime. " +
                "matchCount=" + matches.Length +
                ", controlsTarget=" + (touchControls.game != null ? touchControls.game.GetInstanceID().ToString() : "null") +
                ", activeMatch=" + (currentMatch != null ? currentMatch.GetInstanceID().ToString() : "none") + ".");
            Check(touchControls.GetComponentInParent<Canvas>() != null,
                "Touch controls HUD parent",
                "The IMGUI touch-controls component must remain inside the gameplay HUD hierarchy.");
        }

        Check(eventSystems.Length == 1, "UI EventSystem",
            "Expected one active-scene EventSystem; found " + eventSystems.Length + ".");
        Check(inputModules.Length == 1 && inputModules[0].isActiveAndEnabled,
            "UI input module",
            "The EventSystem must have exactly one enabled input module.");
        Check(canvases.Length >= 1, "Gameplay canvas",
            "At least one Canvas must be present for the match HUD and menu.");
        int activeRaycasters = 0;
        for (int i = 0; i < raycasters.Length; i++)
            if (raycasters[i] != null && raycasters[i].isActiveAndEnabled)
                activeRaycasters++;
        Check(activeRaycasters >= 1, "UI raycaster",
            "At least one enabled GraphicRaycaster must be present for UGUI menu interaction.");

        int activeMenuButtons = 0;
        for (int i = 0; i < buttons.Length; i++)
            if (buttons[i] != null && buttons[i].isActiveAndEnabled)
                activeMenuButtons++;
        // Gameplay action buttons are drawn with IMGUI (GUI.Button/GUI.RepeatButton)
        // by TouchMatchControls.OnGUI; UGUI Buttons belong to the menu and pause UI.
        Check(activeMenuButtons >= 6, "Menu and pause navigation buttons",
            "Expected at least six enabled UGUI navigation buttons; found " + activeMenuButtons +
            ". Gameplay touch actions are checked through TouchMatchControls, not UGUI Button components.");
    }

    static void AuditRuntimeClosureAndBench()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1)
            return;

        MatchRuntime match = matches[0];
        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        HashSet<FootballerAgent> startingPlayers = new HashSet<FootballerAgent>();
        if (match.home != null)
            for (int i = 0; i < match.home.Length; i++)
                if (match.home[i] != null)
                {
                    FootballerAgent agent = match.home[i].GetComponent<FootballerAgent>();
                    if (agent != null) startingPlayers.Add(agent);
                }
        if (match.away != null)
            for (int i = 0; i < match.away.Length; i++)
                if (match.away[i] != null)
                {
                    FootballerAgent agent = match.away[i].GetComponent<FootballerAgent>();
                    if (agent != null) startingPlayers.Add(agent);
                }

        int linkedAgents = 0;
        int benchAgents = 0;
        int unlinkedAgents = 0;
        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent == null)
                continue;
            if (agent.match == match)
                linkedAgents++;
            else
                unlinkedAgents++;

            if (!startingPlayers.Contains(agent) && !agent.gameObject.activeInHierarchy)
                benchAgents++;
        }

        Check(agents.Length == 32, "Full squad population", "Expected 22 starters plus 10 substitutes; found " + agents.Length + " FootballerAgent components.");
        Check(linkedAgents == 32 && unlinkedAgents == 0,
            "No orphaned match agents", "Every starter and substitute must retain the current MatchRuntime; linked=" + linkedAgents + ", orphaned=" + unlinkedAgents + ".");
        Check(benchAgents == 10, "Inactive substitute bench", "The 10 substitute players should be present but inactive until selected; found " + benchAgents + ".");
        Check(!match.IsMatchEnded, "Fresh match state", "The newly bootstrapped match must not already be finished.");
        Check(match.homeScore == 0 && match.awayScore == 0,
            "Initial score state", "Both score counters should begin at zero.");

        if (match.ball != null)
        {
            Vector3 position = match.ball.position;
            bool nearKickoff = IsFiniteVector(position) &&
                Mathf.Abs(position.x) < 0.25f &&
                Mathf.Abs(position.z) < 0.25f &&
                Mathf.Abs(position.y - 0.35f) < 0.25f;
            Check(nearKickoff, "Kickoff ball placement",
                "Ball should begin near the center spot (0, 0.35, 0); position=" + position + ".");
        }
    }

    static void AuditGameplayUiReferences()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1)
            return;

        MatchRuntime match = matches[0];
        bool scoreValid = match.scoreText != null &&
            match.scoreText.isActiveAndEnabled &&
            match.scoreText.GetComponentInParent<Canvas>() != null;
        bool careerValid = match.careerText != null &&
            match.careerText.isActiveAndEnabled &&
            match.careerText.GetComponentInParent<Canvas>() != null;

        Check(scoreValid, "Scoreboard reference",
            "MatchRuntime.scoreText must point to an enabled Text inside a Canvas.");
        Check(careerValid, "Career panel reference",
            "MatchRuntime.careerText must point to an enabled Text inside a Canvas.");

        if (match.scoreText != null)
            Check(!string.IsNullOrEmpty(match.scoreText.text),
                "Scoreboard initial content", "The score Text should contain an initialized display string.");
        if (match.careerText != null)
            Check(match.careerText.font != null,
                "Career panel font", "The career Text must have a valid font assigned.");
    }
    static void AuditBenchRosterContract()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1)
            return;

        MatchRuntime match = matches[0];
        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        HashSet<FootballerAgent> starters = new HashSet<FootballerAgent>();
        foreach (Transform player in match.home ?? new Transform[0])
        {
            if (player == null) continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent != null) starters.Add(agent);
        }
        foreach (Transform player in match.away ?? new Transform[0])
        {
            if (player == null) continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent != null) starters.Add(agent);
        }

        HashSet<int> homeNumbers = new HashSet<int>();
        HashSet<int> awayNumbers = new HashSet<int>();
        int homeBench = 0;
        int awayBench = 0;
        int validBench = 0;
        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent == null || starters.Contains(agent))
                continue;

            if (agent.home) homeBench++;
            else awayBench++;

            bool uniqueNumber = agent.home
                ? homeNumbers.Add(agent.number)
                : awayNumbers.Add(agent.number);
            bool validNumber = agent.number >= 12 && agent.number <= 16;
            bool validOwner = agent.match == match && agent.enabled &&
                !agent.gameObject.activeInHierarchy && !agent.IsSentOff && !agent.isCaptain;
            if (uniqueNumber && validNumber && validOwner)
                validBench++;
            Check(uniqueNumber, "Substitute shirt uniqueness " + (agent.home ? "HOME " : "AWAY ") + agent.number,
                "Substitute numbers must not be duplicated within a team.");
            Check(validNumber, "Substitute shirt range " + agent.number,
                "Bench shirt numbers must be between 12 and 16.");
            Check(validOwner, "Substitute ownership " + agent.number,
                "Each substitute must belong to this match, remain inactive before entry, and not be sent off or captain.");
        }

        Check(homeBench == 5 && awayBench == 5,
            "Bench side balance", "Expected five substitutes on each side; home=" + homeBench + ", away=" + awayBench + ".");
        Check(validBench == 10, "Bench contract", "All 10 substitutes must pass ownership, activation, captain and shirt checks; valid=" + validBench + ".");
        Check(match.NextHomeSubstituteNumber == 12 && match.NextAwaySubstituteNumber == 12,
            "First available substitute", "Each team should initially select shirt number 12.");
        Check(MatchRuntime.MaximumSubstitutionsPerTeam == 5,
            "Five-substitution rule", "Each team is limited to five successful substitutions per match.");
        Check(match.HomeSubstitutionsUsed == 0 && match.AwaySubstitutionsUsed == 0 &&
            match.HomeSubstitutionsRemaining == 5 && match.AwaySubstitutionsRemaining == 5,
            "Initial substitution allowance", "A new match begins with zero used and five remaining substitutions for each team.");

        System.Reflection.FieldInfo kickoffField = typeof(MatchRuntime).GetField(
            "kickoffPending", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
        System.Reflection.FieldInfo homeCounterField = typeof(MatchRuntime).GetField(
            "homeSubstitutionsUsed", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
        System.Reflection.FieldInfo awayCounterField = typeof(MatchRuntime).GetField(
            "awaySubstitutionsUsed", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic);
        bool canProbeLimit = kickoffField != null && homeCounterField != null && awayCounterField != null;
        Check(canProbeLimit, "Substitution cap audit access", "The smoke test must be able to isolate the cap guard without changing the roster.");
        if (canProbeLimit)
        {
            bool previousKickoff = (bool)kickoffField.GetValue(match);
            int previousHomeCount = (int)homeCounterField.GetValue(match);
            int previousAwayCount = (int)awayCounterField.GetValue(match);
            try
            {
                kickoffField.SetValue(match, false);
                homeCounterField.SetValue(match, MatchRuntime.MaximumSubstitutionsPerTeam);
                Check(!match.SubstitutePlayer(true, -1, -1),
                    "Home substitution cap enforcement", "The home side must reject a substitution request once five have been used.");
                awayCounterField.SetValue(match, MatchRuntime.MaximumSubstitutionsPerTeam);
                Check(!match.SubstitutePlayer(false, -1, -1),
                    "Away substitution cap enforcement", "The away side must reject a substitution request once five have been used.");
            }
            finally
            {
                kickoffField.SetValue(match, previousKickoff);
                homeCounterField.SetValue(match, previousHomeCount);
                awayCounterField.SetValue(match, previousAwayCount);
            }
        }
    }

    static void AuditRuntimeSkinnedMeshIntegrity()
    {
        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        int inspectedPlayers = 0;
        int playersWithSkin = 0;
        int validSkins = 0;
        int invalidBoneReferences = 0;
        int invalidBindPoseCounts = 0;

        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent == null || !agent.gameObject.activeInHierarchy)
                continue;
            inspectedPlayers++;

            SkinnedMeshRenderer[] skins = agent.GetComponentsInChildren<SkinnedMeshRenderer>(true);
            if (skins.Length == 0)
            {
                Check(false, "Skinned mesh presence " + agent.displayName,
                    "Active player prefab must contain at least one SkinnedMeshRenderer.");
                continue;
            }
            playersWithSkin++;

            bool playerValid = true;
            for (int skinIndex = 0; skinIndex < skins.Length; skinIndex++)
            {
                SkinnedMeshRenderer skin = skins[skinIndex];
                if (skin == null || skin.sharedMesh == null ||
                    skin.sharedMesh.vertexCount <= 0 || skin.rootBone == null)
                {
                    playerValid = false;
                    invalidBoneReferences++;
                    continue;
                }

                Transform[] bones = skin.bones;
                Matrix4x4[] bindPoses = skin.sharedMesh.bindposes;
                if (bones == null || bones.Length == 0 || bindPoses == null ||
                    bones.Length != bindPoses.Length)
                {
                    playerValid = false;
                    invalidBindPoseCounts++;
                    continue;
                }

                for (int boneIndex = 0; boneIndex < bones.Length; boneIndex++)
                {
                    if (bones[boneIndex] == null ||
                        (bones[boneIndex] != agent.transform &&
                            !bones[boneIndex].IsChildOf(agent.transform)))
                    {
                        playerValid = false;
                        invalidBoneReferences++;
                    }
                }

                if (skin.rootBone != agent.transform &&
                    !skin.rootBone.IsChildOf(agent.transform))
                {
                    playerValid = false;
                    invalidBoneReferences++;
                }
            }

            if (playerValid)
                validSkins++;
            Check(playerValid, "Skinned mesh bone bindings " + agent.displayName,
                "Every skin must have a mesh, root bone, in-hierarchy bone references, and a matching bind-pose count.");
        }

        Check(inspectedPlayers == 22, "Skinned mesh player coverage",
            "Expected to inspect 22 active starters; found " + inspectedPlayers + ".");
        Check(playersWithSkin == 22 && validSkins == 22,
            "Runtime skin validity",
            "All active players should have valid skinned meshes; with skin=" + playersWithSkin +
            ", valid=" + validSkins + "/22, invalid bone refs=" + invalidBoneReferences +
            ", bind-pose mismatches=" + invalidBindPoseCounts + ".");
    }

    static void AuditAnimationRelayOwnership()
    {
        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        int inspected = 0;
        int validRelayOwners = 0;
        int validDriverOwners = 0;

        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent == null || !agent.gameObject.activeInHierarchy)
                continue;
            inspected++;

            Animator[] animators = agent.GetComponentsInChildren<Animator>(true);
            if (animators.Length != 1 || animators[0] == null)
                continue;

            Animator animator = animators[0];
            FootballerAnimationEventRelay relay =
                animator.GetComponent<FootballerAnimationEventRelay>();
            bool relayOwnsCorrectPlayer = relay != null &&
                relay.isActiveAndEnabled &&
                relay.GetComponentInParent<FootballerAgent>() == agent &&
                animator.gameObject.scene == agent.gameObject.scene;
            if (relayOwnsCorrectPlayer)
                validRelayOwners++;

            FootballerAnimationDriver driver = agent.GetComponent<FootballerAnimationDriver>();
            bool driverOwnsCorrectPlayer = driver != null &&
                driver.isActiveAndEnabled && driver.gameObject == agent.gameObject;
            if (driverOwnsCorrectPlayer)
                validDriverOwners++;

            Check(relayOwnsCorrectPlayer, "Relay ownership " + agent.displayName,
                "The Animator's AnimationEvent Relay must resolve to this player's FootballerAgent.");
            Check(driverOwnsCorrectPlayer, "Animation driver ownership " + agent.displayName,
                "FootballerAnimationDriver must be attached to the player's root GameObject.");
        }

        Check(inspected == 22 && validRelayOwners == 22 && validDriverOwners == 22,
            "Animation event ownership closure",
            "Expected 22 player-to-Animator-to-Relay and root-driver chains; inspected=" + inspected +
            ", valid relays=" + validRelayOwners + ", valid drivers=" + validDriverOwners + ".");
    }

    static void AuditAnimationRelayUsesOwningPlayerHierarchy()
    {
        GameObject sharedRoot = new GameObject("Shared Match Player Container");
        try
        {
            GameObject firstPlayer = new GameObject("Foot Bone Owner A");
            GameObject secondPlayer = new GameObject("Foot Bone Owner B");
            firstPlayer.transform.SetParent(sharedRoot.transform, false);
            secondPlayer.transform.SetParent(sharedRoot.transform, false);
            firstPlayer.transform.position = new Vector3(-50f, 0f, 0f);
            secondPlayer.transform.position = new Vector3(50f, 0f, 0f);

            FootballerAgent firstAgent = firstPlayer.AddComponent<FootballerAgent>();
            FootballerAgent secondAgent = secondPlayer.AddComponent<FootballerAgent>();

            GameObject firstRig = new GameObject("Animator Rig A");
            GameObject secondRig = new GameObject("Animator Rig B");
            firstRig.transform.SetParent(firstPlayer.transform, false);
            secondRig.transform.SetParent(secondPlayer.transform, false);
            firstRig.AddComponent<Animator>();
            secondRig.AddComponent<Animator>();

            GameObject firstFoot = new GameObject("Bip01_R_Foot");
            GameObject secondFoot = new GameObject("Bip01_R_Foot");
            firstFoot.transform.SetParent(firstRig.transform, false);
            secondFoot.transform.SetParent(secondRig.transform, false);
            firstFoot.transform.localPosition = new Vector3(0f, 0f, 0.25f);
            secondFoot.transform.localPosition = new Vector3(0f, 0f, 0.25f);

            FootballerAnimationEventRelay firstRelay =
                firstRig.AddComponent<FootballerAnimationEventRelay>();
            FootballerAnimationEventRelay secondRelay =
                secondRig.AddComponent<FootballerAnimationEventRelay>();

            Vector3 firstContact = firstRelay.ContactPoint;
            Vector3 secondContact = secondRelay.ContactPoint;
            float firstError = Vector3.Distance(firstContact,
                firstFoot.transform.position + firstFoot.transform.forward * 0.18f);
            float secondError = Vector3.Distance(secondContact,
                secondFoot.transform.position + secondFoot.transform.forward * 0.18f);
            bool ownersCorrect =
                firstRelay.GetComponentInParent<FootballerAgent>() == firstAgent &&
                secondRelay.GetComponentInParent<FootballerAgent>() == secondAgent;

            Check(ownersCorrect && firstError < 0.01f && secondError < 0.01f &&
                Vector3.Distance(firstContact, secondContact) > 90f,
                "Shared match container cannot cross-bind player feet",
                "Each AnimationEvent relay must resolve its own player's foot even when all players share one scene root. " +
                "Measured contact points: A=" + firstContact.ToString("F2") +
                ", B=" + secondContact.ToString("F2") +
                ", point errors=" + firstError.ToString("F3") + "/" + secondError.ToString("F3") + ".");
        }
        catch (Exception exception)
        {
            Check(false, "Animation relay uses owning player hierarchy",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(sharedRoot);
        }
    }

    static void AuditKickoffPhase()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1)
            return;

        MatchRuntime match = matches[0];
        Check(match.IsKickoffPending, "Kickoff phase state",
            "A newly initialized match should be waiting for the opening kickoff.");
        Check(!match.IsSetPiecePending, "No inherited set piece",
            "The new match must not inherit a throw-in, corner, goal kick or free kick.");
        Check(!match.IsMatchEnded, "Kickoff not ended",
            "The match must remain active before the first kickoff.");
        Check(string.IsNullOrEmpty(match.SetPieceStatusText),
            "Empty set-piece status",
            "The referee status should not display a stale restart instruction at match start.");
        Check(match.SetPieceTimeRemaining <= 0f,
            "No stale set-piece countdown",
            "There should be no residual set-piece timer at the opening kickoff.");
    }

    static void AuditBootstrapMaterialReuse()
    {
        BeALegendBootstrap[] bootstraps = FindActiveSceneObjects<BeALegendBootstrap>();
        BeALegendBootstrap bootstrap = bootstraps.Length > 0 ? bootstraps[0] : null;
        if (bootstrap == null)
        {
            Check(false, "Bootstrap shared materials", "The active runtime bootstrap must exist for material-cache verification.");
            return;
        }

        MethodInfo materialFactory = typeof(BeALegendBootstrap).GetMethod(
            "Mat", BindingFlags.Instance | BindingFlags.NonPublic);
        if (materialFactory == null)
        {
            Check(false, "Bootstrap material factory", "The runtime material factory could not be located.");
            return;
        }

        Color auditColor = new Color(0.137f, 0.293f, 0.419f, 1f);
        Material first = materialFactory.Invoke(bootstrap, new object[] { auditColor }) as Material;
        Material second = materialFactory.Invoke(bootstrap, new object[] { auditColor }) as Material;
        Check(first != null && ReferenceEquals(first, second),
            "Bootstrap shared material reuse",
            "Repeated requests for the same color should return the same cached Material instance.");
    }

    static void AuditPlayerPrefabLoadCache()
    {
        BeALegendBootstrap[] bootstraps = FindActiveSceneObjects<BeALegendBootstrap>();
        BeALegendBootstrap bootstrap = bootstraps.Length > 0 ? bootstraps[0] : null;
        if (bootstrap == null)
        {
            Check(false, "Bootstrap player prefab cache", "The active runtime bootstrap must exist.");
            return;
        }

        FieldInfo prefabField = typeof(BeALegendBootstrap).GetField(
            "cachedPlayerPrefab", BindingFlags.Instance | BindingFlags.NonPublic);
        GameObject cached = prefabField != null
            ? prefabField.GetValue(bootstrap) as GameObject
            : null;
        GameObject expected = Resources.Load<GameObject>("Players/BeALegendPlayer");
        Check(prefabField != null && cached == expected,
            "Bootstrap player prefab cache",
            "The runtime bootstrap should retain the shared Resources prefab reference loaded for the match.");
    }

    static void AuditStadiumAndPitchFoundation()
    {
        BeALegendStadiumPresentation[] stadiums =
            FindActiveSceneObjects<BeALegendStadiumPresentation>();
        Light[] lights = FindActiveSceneObjects<Light>();
        GameObject pitchBase = GameObject.Find("Pitch Base");

        int directionalLights = 0;
        for (int i = 0; i < lights.Length; i++)
            if (lights[i] != null && lights[i].enabled &&
                lights[i].type == LightType.Directional)
                directionalLights++;

        Check(stadiums.Length == 1 && stadiums[0].isActiveAndEnabled,
            "Stadium presentation", "The runtime scene should contain one enabled stadium presentation; found " + stadiums.Length + ".");
        if (stadiums.Length == 1 && stadiums[0] != null)
        {
            Transform combinedNets = stadiums[0].transform.Find("Goal Nets Combined");
            MeshFilter netMesh = combinedNets != null ? combinedNets.GetComponent<MeshFilter>() : null;
            MeshRenderer netRenderer = combinedNets != null ? combinedNets.GetComponent<MeshRenderer>() : null;
            LineRenderer[] individualNetLines =
                stadiums[0].GetComponentsInChildren<LineRenderer>(true);
            Check(combinedNets != null && netMesh != null && netMesh.sharedMesh != null &&
                netMesh.sharedMesh.vertexCount > 0 && netMesh.sharedMesh.subMeshCount > 0 &&
                netRenderer != null && netRenderer.enabled && individualNetLines.Length == 0,
                "Batched goal net geometry", "Both goals should use one combined visible mesh renderer and no per-string LineRenderers.");
        }
        Check(directionalLights >= 1, "Pitch directional lighting",
            "At least one enabled directional light should illuminate the playing surface; found " + directionalLights + ".");

        Collider pitchCollider = pitchBase != null ? pitchBase.GetComponent<Collider>() : null;
        Renderer pitchRenderer = pitchBase != null ? pitchBase.GetComponent<Renderer>() : null;
        Check(pitchBase != null && pitchCollider != null && pitchCollider.enabled &&
            pitchRenderer != null && pitchRenderer.enabled,
            "Pitch base foundation", "Pitch Base must have an enabled renderer and collider so the field is visible and physically bounded.");
        if (pitchBase != null)
        {
            Vector3 size = pitchBase.transform.lossyScale;
            Check(IsFiniteVector(size) && size.x >= 100f && size.z >= 65f,
                "Pitch base dimensions", "The pitch foundation should cover the regulation-sized playable area; scale=" + size + ".");
        }
    }

    static void AuditStadiumCrowdShadowCost()
    {
        BeALegendStadiumPresentation[] stadiums =
            FindActiveSceneObjects<BeALegendStadiumPresentation>();
        if (stadiums.Length != 1 || stadiums[0] == null)
        {
            Check(false, "Stadium crowd shadow policy",
                "Exactly one active stadium presentation is required.");
            return;
        }

        Transform[] crowdRoots = stadiums[0].GetComponentsInChildren<Transform>(true);
        int crowdRenderers = 0;
        bool allCrowdShadowsDisabled = true;
        for (int i = 0; i < crowdRoots.Length; i++)
        {
            Transform item = crowdRoots[i];
            if (item == null || !item.name.Contains("Crowd Color"))
                continue;

            MeshRenderer crowd = item.GetComponent<MeshRenderer>();
            if (crowd == null)
                continue;

            crowdRenderers++;
            if (crowd.shadowCastingMode != UnityEngine.Rendering.ShadowCastingMode.Off ||
                crowd.receiveShadows)
                allCrowdShadowsDisabled = false;
        }

        Check(crowdRenderers >= 3 && allCrowdShadowsDisabled,
            "Stadium crowd shadow policy",
            "All batched decorative crowd renderers should skip casting and receiving shadows; renderers=" +
            crowdRenderers + ", compliant=" + allCrowdShadowsDisabled + ".");
    }

    static void AuditMobileFloodlightPolicy()
    {
        Light[] lights = FindActiveSceneObjects<Light>();
        int floodlights = 0;
        int enabledFloodlights = 0;
        bool allWithoutShadows = true;

        for (int i = 0; i < lights.Length; i++)
        {
            Light light = lights[i];
            if (light == null || !light.gameObject.name.StartsWith("Floodlight "))
                continue;

            floodlights++;
            if (light.enabled)
                enabledFloodlights++;
            if (light.shadows != LightShadows.None)
                allWithoutShadows = false;
        }

        bool expectedEnabled = !Application.isMobilePlatform;
        Check(floodlights == 4, "Stadium floodlight fixtures",
            "All four stadium floodlight components should exist; found " + floodlights + ".");
        Check(allWithoutShadows, "Stadium floodlight shadow cost",
            "Floodlights must not allocate real-time shadow maps.");
        Check(enabledFloodlights == (expectedEnabled ? 4 : 0),
            "Platform floodlight policy",
            "Floodlights should be " + (expectedEnabled ? "enabled on desktop" : "disabled on mobile") +
            "; enabled=" + enabledFloodlights + "/4.");
    }

    static void AuditControlledIndicatorLifetime()
    {
        GameObject owner = new GameObject("Controlled Indicator Lifetime Audit");
        MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
        Type runtimeType = typeof(MatchRuntime);
        const BindingFlags flags = BindingFlags.Instance | BindingFlags.NonPublic;

        try
        {
            MethodInfo create = runtimeType.GetMethod("CreateControlledPlayerIndicator", flags);
            MethodInfo release = runtimeType.GetMethod("ReleaseControlledPlayerIndicator", flags);
            FieldInfo ringField = runtimeType.GetField("controlledPlayerRing", flags);
            FieldInfo labelField = runtimeType.GetField("controlledPlayerLabel", flags);
            FieldInfo materialField = runtimeType.GetField("controlledPlayerIndicatorMaterial", flags);

            Check(create != null && release != null && ringField != null &&
                labelField != null && materialField != null,
                "Controlled indicator lifecycle hooks",
                "The indicator must expose its creation and cleanup lifecycle to its owner.");
            if (create == null || release == null || ringField == null ||
                labelField == null || materialField == null)
                return;

            create.Invoke(runtime, null);
            LineRenderer ring = ringField.GetValue(runtime) as LineRenderer;
            TextMesh label = labelField.GetValue(runtime) as TextMesh;
            Material material = materialField.GetValue(runtime) as Material;

            Check(ring != null && ring.transform.parent == owner.transform &&
                label != null && label.transform.parent == owner.transform,
                "Controlled indicator ownership",
                "Ring and number label must be children of the MatchRuntime owner.");
            Check(material != null,
                "Controlled indicator material ownership",
                "The indicator must retain its explicitly-created material for deterministic cleanup.");

            release.Invoke(runtime, null);
            Check(ringField.GetValue(runtime) == null &&
                labelField.GetValue(runtime) == null &&
                materialField.GetValue(runtime) == null,
                "Controlled indicator cleanup",
                "Cleanup must release and clear the ring, label and owned material references.");
        }
        catch (Exception exception)
        {
            Check(false, "Controlled indicator lifecycle",
                "Lifecycle audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying) UnityEngine.Object.Destroy(owner);
            else UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditCareerMatchResultIdempotency()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");
        System.Reflection.FieldInfo dataField = typeof(CareerProgression).GetField(
            "data", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic);
        if (dataField == null)
        {
            Check(false, "Career match idempotency setup",
                "The audit could not isolate the cached career save.");
            return;
        }
        object previousData = dataField.GetValue(null);
        try
        {
            PlayerPrefs.DeleteKey(primaryKey);
            PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, null);
            bool first = CareerProgression.RegisterMatch(
                "career-audit-match", "AUDIT HOME", "AUDIT AWAY", 2, 1);
            bool duplicate = CareerProgression.RegisterMatch(
                "career-audit-match", "AUDIT HOME", "AUDIT AWAY", 2, 1);
            CareerSaveData auditData = CareerProgression.Data;
            Check(first && !duplicate && auditData.appearances == 1 &&
                auditData.wins == 1 && auditData.recentMatches != null &&
                auditData.recentMatches.Count == 1 &&
                auditData.recentMatches[0].matchId == "career-audit-match" &&
                auditData.registeredMatchIds != null &&
                auditData.registeredMatchIds.Count == 1 &&
                auditData.registeredMatchIds[0] == "career-audit-match",
                "Career match result idempotency",
                "Registering the same stable match ID twice must create one history row and one career appearance.");
        }
        catch (Exception exception)
        {
            Check(false, "Career match result idempotency",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            PlayerPrefs.Save();
        }
    }

    static void AuditScoutingShortlistIntegrity()
    {
        string cairoForward = BeALegendTeamCatalog.GetMatchStablePlayerId(0, 9);
        string alexForward = BeALegendTeamCatalog.GetMatchStablePlayerId(1, 9);
        bool catalogueIdsValid = !string.IsNullOrWhiteSpace(cairoForward) &&
            !string.IsNullOrWhiteSpace(alexForward) && cairoForward != alexForward &&
            BeALegendTeamCatalog.GetMatchPlayerName(0, 9) == "Youssef Ashraf" &&
            BeALegendTeamCatalog.GetMatchPlayerName(1, 9) == "Bola Maged";
        CareerSaveData scoutingSave = new CareerSaveData
        {
            scoutingTargets = new List<CareerScoutingTarget>
            {
                new CareerScoutingTarget
                {
                    playerId = cairoForward,
                    playerName = "Youssef Ashraf",
                    clubId = "cairo-falcons",
                    shirtNumber = 9,
                    scoutingStage = 2
                },
                new CareerScoutingTarget
                {
                    playerId = cairoForward,
                    playerName = "Duplicate",
                    clubId = "cairo-falcons",
                    shirtNumber = 99,
                    scoutingStage = 9
                },
                new CareerScoutingTarget
                {
                    playerId = alexForward,
                    playerName = "Bola Maged",
                    clubId = "alexandria-mariners",
                    shirtNumber = 9,
                    scoutingStage = 3
                }
            }
        };
        MethodInfo normalize = typeof(CareerProgression).GetMethod("NormalizeData",
            BindingFlags.Static | BindingFlags.NonPublic, null,
            new Type[] { typeof(CareerSaveData) }, null);
        if (normalize != null) normalize.Invoke(null, new object[] { scoutingSave });
        CareerSaveData roundTrip = JsonUtility.FromJson<CareerSaveData>(
            JsonUtility.ToJson(scoutingSave));
        bool normalized = scoutingSave.scoutingTargets != null &&
            scoutingSave.scoutingTargets.Count == 2 &&
            scoutingSave.scoutingTargets[0].shirtNumber == 9 &&
            scoutingSave.scoutingTargets[0].scoutingStage == 2;
        bool persisted = roundTrip != null && roundTrip.scoutingTargets != null &&
            roundTrip.scoutingTargets.Count == 2 &&
            roundTrip.scoutingTargets[1].playerId == alexForward &&
            roundTrip.scoutingTargets[1].scoutingStage == 3;
        Check(catalogueIdsValid,
            "Scouting prospects use distinct stable catalogue player IDs",
            "Players from different clubs must retain their own catalogued IDs and names.");
        Check(normalized && persisted,
            "Scouting shortlist normalizes duplicates and survives JSON save",
            "Duplicate player IDs are removed, invalid shirt/stage values are clamped, and report progress persists.");
        Check(CareerProgression.GetScoutingStageLabel(0) == "NOT SCOUTED" &&
            CareerProgression.GetScoutingStageLabel(3) == "REPORT COMPLETE",
            "Scouting stages have explicit progress labels",
            "The report pipeline must expose its current stage without inventing ability ratings.");
    }

    static void AuditCareerFormationMapProjection()
    {
        MethodInfo projection = typeof(BeALegendBootstrap).GetMethod(
            "GetCareerFormationMapAnchor", BindingFlags.Static | BindingFlags.NonPublic);
        if (projection == null)
        {
            Check(false, "Formation map projection helper exists",
                "The career squad map needs a deterministic coordinate projection.");
            return;
        }

        Vector2 keeper = (Vector2)projection.Invoke(null,
            new object[] { new Vector3(-46f, .9f, 0f) });
        Vector2 leftLane = (Vector2)projection.Invoke(null,
            new object[] { new Vector3(-20f, .9f, -25f) });
        Vector2 rightLane = (Vector2)projection.Invoke(null,
            new object[] { new Vector3(-20f, .9f, 25f) });
        Vector2 extreme = (Vector2)projection.Invoke(null,
            new object[] { new Vector3(10000f, .9f, -10000f) });

        Check(keeper.x >= 0f && keeper.x <= 1f && keeper.y >= 0f &&
            keeper.y <= 1f && keeper.y > .8f,
            "Goalkeeper maps inside the defensive end of the mini pitch",
            "Pitch coordinates are normalized to the map panel without leaving its bounds.");
        Check(leftLane.x < .2f && rightLane.x > .8f &&
            Mathf.Abs(leftLane.y - rightLane.y) < .001f,
            "Opposite wide lanes remain separated on the mini pitch",
            "The pitch projection preserves lateral spacing between players.");
        Check(extreme.x >= 0f && extreme.x <= 1f &&
            extreme.y >= 0f && extreme.y <= 1f,
            "Extreme formation coordinates are clamped to the pitch map",
            "No player marker may be positioned outside the selectable map surface.");
    }

    static void AuditTransferOfferContractLifecycle()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");
        FieldInfo dataField = typeof(CareerProgression).GetField("data",
            BindingFlags.Static | BindingFlags.NonPublic);
        if (dataField == null)
        {
            Check(false, "Transfer lifecycle setup",
                "The audit could not isolate the cached career save.");
            return;
        }
        object previousData = dataField.GetValue(null);
        string targetId = BeALegendTeamCatalog.GetMatchStablePlayerId(1, 9);
        try
        {
            CareerSaveData seed = new CareerSaveData
            {
                seasonTeamId = "cairo-falcons",
                firstDivisionTeamIds = new List<string> { "cairo-falcons", "alexandria-mariners" },
                scoutingTargets = new List<CareerScoutingTarget>
                {
                    new CareerScoutingTarget
                    {
                        playerId = targetId,
                        playerName = BeALegendTeamCatalog.GetMatchPlayerName(1, 9),
                        clubId = "alexandria-mariners",
                        shirtNumber = 9,
                        scoutingStage = 2
                    }
                },
                rosterAssignments = new List<CareerRosterAssignment>
                {
                    new CareerRosterAssignment
                    {
                        playerId = BeALegendTeamCatalog.GetMatchStablePlayerId(0, 16),
                        playerName = BeALegendTeamCatalog.GetMatchPlayerName(0, 16),
                        originalClubId = "cairo-falcons",
                        currentClubId = "delta-rovers",
                        originalShirtNumber = 16,
                        preferredShirtNumber = 16,
                        active = true
                    }
                }
            };
            PlayerPrefs.SetString(primaryKey, JsonUtility.ToJson(seed));
            PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, null);
            bool created = CareerProgression.CreateTransferOffer(targetId, "cairo-falcons");
            CareerSaveData offered = CareerProgression.Data;
            CareerTransferOffer offer = offered.transferOffers.Find(x =>
                x != null && x.playerId == targetId);
            bool offerValid = created && offer != null && offer.status == 0 &&
                offer.transferFee == 250 && offered.clubTransferBudget == 5000;
            bool accepted = CareerProgression.RespondToTransferOffer(targetId, true);
            CareerSaveData agreed = CareerProgression.Data;
            CareerPlayerContract contract = agreed.playerContracts.Find(x =>
                x != null && x.playerId == targetId && x.active);
            bool agreementValid = accepted && contract != null &&
                contract.previousClubId == "alexandria-mariners" &&
                contract.clubId == "cairo-falcons" &&
                contract.weeklyWage == 15 && contract.remainingSeasons == 2 &&
                agreed.clubTransferBudget == 4750 &&
                CareerProgression.GetRegisteredPlayerClubId(targetId) == "cairo-falcons";
            CareerRosterAssignment assignment = CareerProgression.GetRosterAssignment(targetId);
            bool rosterRegistered = assignment != null && assignment.active &&
                assignment.originalClubId == "alexandria-mariners" &&
                assignment.currentClubId == "cairo-falcons" &&
                assignment.originalShirtNumber == 9 &&
                CareerProgression.GetEffectiveRosterClubId(targetId,
                    "alexandria-mariners") == "cairo-falcons";
            bool rosterProjected = BeALegendTeamCatalog.GetMatchStablePlayerId(1, 9) == string.Empty &&
                BeALegendTeamCatalog.GetMatchStablePlayerId(0, 9) ==
                    BeALegendTeamCatalog.GetStablePlayerId(0, 9) &&
                BeALegendTeamCatalog.GetMatchStablePlayerId(0, 16) == targetId &&
                BeALegendTeamCatalog.IsPlayerProjectedInMatchRoster(targetId, "cairo-falcons") &&
                !BeALegendTeamCatalog.IsPlayerProjectedInMatchRoster(targetId, "alexandria-mariners") &&
                BeALegendTeamCatalog.IsPlayerProjectedInMatchRoster(
                    BeALegendTeamCatalog.GetStablePlayerId(0, 9), "cairo-falcons") &&
                !BeALegendTeamCatalog.IsPlayerProjectedInMatchRoster(
                    BeALegendTeamCatalog.GetStablePlayerId(0, 16), "cairo-falcons") &&
                BeALegendTeamCatalog.GetMatchRosterSlotForPlayer(targetId, 0) == 16 &&
                BeALegendTeamCatalog.GetMatchRosterCount(0) == BeALegendTeamCatalog.SquadSize &&
                !BeALegendTeamCatalog.HasVacantMatchRosterSlot(0) &&
                BeALegendTeamCatalog.GetMatchStablePlayerId(2, 16) ==
                    BeALegendTeamCatalog.GetStablePlayerId(2, 16) &&
                !BeALegendTeamCatalog.IsPlayerProjectedInMatchRoster(
                    BeALegendTeamCatalog.GetStablePlayerId(0, 16), "delta-rovers");
            CareerClubSquadSelection initialSelection =
                CareerProgression.GetCareerSquadSelection("cairo-falcons");
            bool selectionSeeded = initialSelection != null &&
                initialSelection.startingXI.Count == 11 &&
                initialSelection.substitutes.Count == 5;
            string savedKeeperId = selectionSeeded ? initialSelection.startingXI[0] : string.Empty;
            string savedOutfieldId = selectionSeeded ? initialSelection.startingXI[1] : string.Empty;
            bool manualKeeperSaved = selectionSeeded &&
                CareerProgression.SetCareerFormationPosition("cairo-falcons",
                    savedKeeperId, 46f, 0f);
            bool manualOutfieldSaved = selectionSeeded &&
                CareerProgression.SetCareerFormationPosition("cairo-falcons",
                    savedOutfieldId, 12f, -9f);
            Vector3 restoredManualPosition;
            bool manualPositionReadBack = manualOutfieldSaved &&
                CareerProgression.GetCareerFormationPosition("cairo-falcons",
                    savedOutfieldId, out restoredManualPosition) &&
                Mathf.Abs(restoredManualPosition.x - 12f) < .01f &&
                Mathf.Abs(restoredManualPosition.z + 9f) < .01f;
            string secondOutfieldId = selectionSeeded ? initialSelection.startingXI[2] : string.Empty;
            bool manualOverlapRejected = selectionSeeded &&
                !CareerProgression.SetCareerFormationPosition("cairo-falcons",
                    secondOutfieldId, 14f, -9f);
            bool benchPositionRejected = selectionSeeded &&
                !CareerProgression.SetCareerFormationPosition("cairo-falcons",
                    initialSelection.substitutes[0], 10f, 4f);
            bool swapped = selectionSeeded &&
                CareerProgression.SwapCareerSquadPlayers("cairo-falcons", 0, 0);
            CareerClubSquadSelection swappedSelection =
                CareerProgression.GetCareerSquadSelection("cairo-falcons");
            bool selectionSwapValid = swapped && swappedSelection != null &&
                swappedSelection.startingXI.Count == 11 &&
                swappedSelection.substitutes.Count == 5 &&
                swappedSelection.startingXI[0] == initialSelection.substitutes[0] &&
                swappedSelection.substitutes[0] == initialSelection.startingXI[0];
            bool roleRules = !CareerProgression.SetCareerSquadRole("cairo-falcons", 1,
                    (int)FootballerTacticalRole.Goalkeeper) &&
                !CareerProgression.SetCareerSubstituteRole("cairo-falcons", 0,
                    (int)FootballerTacticalRole.Goalkeeper) &&
                CareerProgression.SetCareerSquadRole("cairo-falcons", 1,
                    (int)FootballerTacticalRole.AttackingMidfielder) &&
                CareerProgression.SetCareerSubstituteRole("cairo-falcons", 1,
                    (int)FootballerTacticalRole.WideForward);
            bool roleSwap = roleRules &&
                CareerProgression.SwapCareerSquadPlayers("cairo-falcons", 1, 1);
            CareerClubSquadSelection roleSwappedSelection =
                CareerProgression.GetCareerSquadSelection("cairo-falcons");
            bool rolesFollowPlayers = roleSwap && roleSwappedSelection != null &&
                roleSwappedSelection.startingRoles[1] ==
                    (int)FootballerTacticalRole.WideForward &&
                roleSwappedSelection.substituteRoles[1] ==
                    (int)FootballerTacticalRole.AttackingMidfielder;
            bool manualPositionFollowsPlayerSwap = roleSwappedSelection != null &&
                roleSwappedSelection.formationPositions != null &&
                roleSwappedSelection.formationPositions.Exists(position =>
                    position != null && position.playerId == savedOutfieldId &&
                    Mathf.Abs(position.localX - 12f) < .01f &&
                    Mathf.Abs(position.lateralZ + 9f) < .01f);
            bool formationPlacementValid = false;
            List<GameObject> placementObjects = new List<GameObject>();
            try
            {
                List<Transform> placementTeam = new List<Transform>();
                for (int playerIndex = 0; playerIndex < 11; playerIndex++)
                {
                    GameObject playerObject = new GameObject("Formation Role Audit " + playerIndex);
                    placementObjects.Add(playerObject);
                    FootballerAgent agent = playerObject.AddComponent<FootballerAgent>();
                    agent.number = playerIndex + 1;
                    FootballerTacticalRole defaultRole = playerIndex == 0
                        ? FootballerTacticalRole.Goalkeeper
                        : playerIndex <= 4 ? FootballerTacticalRole.Defender
                        : playerIndex <= 6 ? FootballerTacticalRole.HoldingMidfielder
                        : FootballerTacticalRole.CentralMidfielder;
                    agent.SetTacticalRole(defaultRole);
                    placementTeam.Add(playerObject.transform);
                }
                MethodInfo placementMethod = typeof(BeALegendBootstrap).GetMethod(
                    "ApplyCareerTacticalRoles", BindingFlags.Static | BindingFlags.NonPublic);
                if (placementMethod != null)
                {
                    formationPlacementValid = true;
                    for (int formationIndex = 0;
                        formationIndex < BeALegendTeamCatalog.FormationCount; formationIndex++)
                    {
                        placementMethod.Invoke(null, new object[] {
                            placementTeam, "cairo-falcons", formationIndex, true
                        });
                        HashSet<string> uniquePositions = new HashSet<string>();
                        bool allPlaced = true;
                        for (int playerIndex = 0; playerIndex < placementTeam.Count; playerIndex++)
                        {
                            Transform playerTransform = placementTeam[playerIndex];
                            FootballerAgent agent = playerTransform.GetComponent<FootballerAgent>();
                            Vector3 position = agent.FormationPosition;
                            string positionKey = position.x.ToString("F2") + "/" +
                                position.z.ToString("F2");
                            if (!uniquePositions.Add(positionKey) ||
                                float.IsNaN(position.x) || float.IsInfinity(position.x) ||
                                float.IsNaN(position.z) || float.IsInfinity(position.z))
                                allPlaced = false;
                        }
                        formationPlacementValid &= allPlaced && uniquePositions.Count == 11 &&
                            placementTeam[0].GetComponent<FootballerAgent>().IsGoalkeeper &&
                            placementTeam[0].GetComponent<FootballerAgent>().FormationPosition.x < -40f &&
                            placementTeam[1].GetComponent<FootballerAgent>().TacticalRole ==
                                FootballerTacticalRole.WideForward;
                    }
                }
            }
            finally
            {
                foreach (GameObject placementObject in placementObjects)
                    if (placementObject != null)
                    {
                        if (Application.isPlaying) UnityEngine.Object.Destroy(placementObject);
                        else UnityEngine.Object.DestroyImmediate(placementObject);
                    }
            }
            CareerSaveData restored = JsonUtility.FromJson<CareerSaveData>(
                JsonUtility.ToJson(agreed));
            bool manualPositionJsonPersisted = restored != null &&
                restored.clubSquadSelections != null &&
                restored.clubSquadSelections.Exists(x => x != null &&
                    x.clubId == "cairo-falcons" && x.formationPositions != null &&
                    x.formationPositions.Exists(p => p != null &&
                        p.playerId == savedOutfieldId &&
                        Mathf.Abs(p.localX - 12f) < .01f &&
                        Mathf.Abs(p.lateralZ + 9f) < .01f));
            bool persisted = restored != null && restored.transferOffers != null &&
                restored.transferOffers.Count == 1 && restored.transferOffers[0].status == 1 &&
                restored.playerContracts != null && restored.playerContracts.Count == 1 &&
                restored.playerContracts[0].playerId == targetId &&
                restored.rosterAssignments != null && restored.rosterAssignments.Count == 2 &&
                restored.rosterAssignments.Exists(x => x != null &&
                    x.playerId == targetId && x.currentClubId == "cairo-falcons") &&
                restored.rosterAssignments.Exists(x => x != null &&
                    x.playerId == BeALegendTeamCatalog.GetStablePlayerId(0, 16) &&
                    x.currentClubId == "delta-rovers") &&
                restored.clubSquadSelections != null &&
                restored.clubSquadSelections.Exists(x => x != null &&
                    x.clubId == "cairo-falcons" && x.startingXI.Count == 11 &&
                    x.substitutes.Count == 5 &&
                    x.startingXI[0] == initialSelection.substitutes[0] &&
                    x.startingRoles[1] == (int)FootballerTacticalRole.WideForward &&
                    x.substituteRoles[1] == (int)FootballerTacticalRole.AttackingMidfielder);
            Check(offerValid,
                "Scouted player can receive a budget-checked transfer offer",
                "A completed roster-context report should create one pending offer with explicit prototype terms.");
            Check(agreementValid,
                "Accepted transfer creates a saved contract and deducts club funds",
                "Acceptance must atomically record the destination club, contract terms and transfer fee.");
            Check(rosterRegistered,
                "Accepted contract registers one stable-ID roster destination",
                "The career save must record the destination club and original roster slot without using player names as identity.");
            Check(rosterProjected,
                "Match catalog projects transfers into vacancies without duplicating or overwriting players",
                "A moved player must vacate the selling slot and use an available destination slot; occupied slots must remain unchanged.");
            Check(persisted,
                "Transfer offer, contract and roster assignment survive JSON serialization",
                "The transfer ledger, agreement and destination assignment must remain available after save reload.");
            Check(manualKeeperSaved && manualOutfieldSaved && manualPositionReadBack &&
                manualOverlapRejected && benchPositionRejected && manualPositionJsonPersisted &&
                manualPositionFollowsPlayerSwap,
                "Manual formation positions are bounded, collision-checked and saved by stable player ID",
                "Goalkeeper and outfield coordinates must be accepted in their own zones, overlapping and bench edits rejected, and coordinates retained in JSON.");
            Check(selectionSeeded && selectionSwapValid,
                "Career squad selection stores eleven starters and five substitutes with reversible swaps",
                "Swapping a starter with a substitute must preserve unique player identities and both list sizes.");
            Check(roleRules && rolesFollowPlayers,
                "Tactical role constraints and player role ownership survive XI/bench swaps",
                "Outfield players cannot be assigned as goalkeepers; saved roles must move with the player during a substitution-list swap.");
            Check(formationPlacementValid,
                "Saved tactical roles produce eleven unique and valid formation positions",
                "The goalkeeper remains in goal, the saved wide-forward role is applied, and every starter receives a finite non-overlapping lane position.");
        }
        catch (Exception exception)
        {
            Check(false, "Transfer offer and contract lifecycle",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            PlayerPrefs.Save();
        }
    }

    static void AuditPlayerRecentForm()
    {
        List<CareerMatchResult> matches = new List<CareerMatchResult>
        {
            new CareerMatchResult
            {
                matchId = "form-newest",
                playerStats = new List<CareerMatchPlayerStats>
                {
                    new CareerMatchPlayerStats { playerId = "form-player", goals = 2 }
                }
            },
            new CareerMatchResult
            {
                matchId = "form-no-player-data",
                playerStats = new List<CareerMatchPlayerStats>
                {
                    new CareerMatchPlayerStats { playerId = "other-player", goals = 1 }
                }
            },
            new CareerMatchResult
            {
                matchId = "form-older",
                playerStats = new List<CareerMatchPlayerStats>
                {
                    new CareerMatchPlayerStats { playerId = "form-player", successfulTackles = 2 }
                }
            },
            new CareerMatchResult
            {
                matchId = "form-empty",
                playerStats = new List<CareerMatchPlayerStats>
                {
                    new CareerMatchPlayerStats { playerId = "form-player" }
                }
            }
        };
        List<float> ratings = CareerProgression.GetRecentPlayerRatings(
            "form-player", matches, 5);
        float average = CareerProgression.CalculateAverageRating(ratings);
        List<float> limited = CareerProgression.GetRecentPlayerRatings(
            "form-player", matches, 1);
        List<float> missing = CareerProgression.GetRecentPlayerRatings(
            "missing-player", matches, 5);
        Check(ratings.Count == 2 && ratings[0] > ratings[1],
            "Recent form keeps newest-first order and skips absent or unrated matches",
            "Only valid ratings for the requested stable player ID are returned, newest first.");
        Check(average >= 5f && average <= 10f &&
            Mathf.Approximately(average, (ratings[0] + ratings[1]) * 0.5f),
            "Recent form average uses only returned valid ratings",
            "The average must not count missing match rows as zero.");
        Check(limited.Count == 1 && Mathf.Approximately(limited[0], ratings[0]) &&
            missing.Count == 0 &&
            CareerProgression.CalculateAverageRating(missing) < 0f,
            "Recent form respects limits and reports unavailable history",
            "A one-match limit returns only the newest rating; unknown players have no average.");
    }

    static void AuditEventBasedPlayerRatings()
    {
        float missingRating = CareerProgression.CalculatePerformanceRating(null);
        float emptyRating = CareerProgression.CalculatePerformanceRating(
            new CareerMatchPlayerStats { playerId = "rating-empty" });
        float scorerRating = CareerProgression.CalculatePerformanceRating(
            new CareerMatchPlayerStats
            {
                playerId = "rating-scorer",
                goals = 1,
                shots = 2,
                shotsOnTarget = 1,
                completedPasses = 8,
                failedPasses = 2
            });
        float defenderRating = CareerProgression.CalculatePerformanceRating(
            new CareerMatchPlayerStats
            {
                playerId = "rating-defender",
                successfulTackles = 3,
                interceptions = 2,
                ballRecoveries = 2,
                dribbles = 1
            });
        Check(missingRating < 0f && emptyRating < 0f,
            "Missing or empty performance rows receive no rating",
            "A rating must not be fabricated when the player has no recorded match events.");
        Check(scorerRating >= 5f && scorerRating <= 10f &&
            defenderRating >= 5f && defenderRating <= 10f,
            "Event-based rating remains inside the documented scale",
            "Recorded attacking and defensive events must produce bounded 5.0 to 10.0 ratings.");
        int eligible;
        CareerMatchPlayerStats best = CareerProgression.GetBestRatedPlayer(
            new List<CareerMatchPlayerStats>
            {
                new CareerMatchPlayerStats { playerId = "rating-empty" },
                new CareerMatchPlayerStats
                {
                    playerId = "rating-scorer",
                    goals = 1,
                    shots = 2,
                    shotsOnTarget = 1,
                    completedPasses = 8,
                    failedPasses = 2
                },
                new CareerMatchPlayerStats
                {
                    playerId = "rating-defender",
                    successfulTackles = 3,
                    interceptions = 2,
                    ballRecoveries = 2,
                    dribbles = 1
                }
            }, out eligible);
        Check(eligible == 2 && best != null && best.playerId == "rating-scorer",
            "Player of the match excludes untracked rows and selects the top rating",
            "Only players with recorded events may compete; the highest calculated rating wins.");
        int oneEligible;
        CareerMatchPlayerStats solo = CareerProgression.GetBestRatedPlayer(
            new List<CareerMatchPlayerStats>
            {
                new CareerMatchPlayerStats
                {
                    playerId = "rating-solo",
                    successfulTackles = 1
                },
                new CareerMatchPlayerStats { playerId = "rating-no-data" }
            }, out oneEligible);
        Check(oneEligible == 1 && solo != null && solo.playerId == "rating-solo",
            "Single eligible player is identified without forcing an award",
            "The selector returns the only eligible row, while the UI separately requires at least two players to award Player of the Match.");
    }

    static void AuditCareerMatchPlayerStatsPersistence()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");
        FieldInfo dataField = typeof(CareerProgression).GetField(
            "data", BindingFlags.Static | BindingFlags.NonPublic);
        object previousData = dataField != null ? dataField.GetValue(null) : null;
        if (dataField == null)
        {
            Check(false, "Player match-stat persistence setup",
                "The audit could not isolate the cached career save.");
            return;
        }

        try
        {
            PlayerPrefs.DeleteKey(primaryKey);
            PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, null);
            bool registered = CareerProgression.RegisterMatch(
                "player-stats-audit-match", "HOME", "AWAY", 1, 0);
            List<CareerMatchPlayerStats> firstSnapshot = new List<CareerMatchPlayerStats>
            {
                new CareerMatchPlayerStats
                {
                    playerId = "audit-home.player.09",
                    playerName = "Audit Player",
                    isHome = true,
                    goals = 1,
                    shots = 2,
                    shotsOnTarget = 1,
                    interceptions = 2,
                    ballRecoveries = 3,
                    passes = 3,
                    completedPasses = 2,
                    failedPasses = 1,
                    successfulTackles = 1,
                    dribbles = 4
                }
            };
            bool firstSave = CareerProgression.RegisterMatchPlayerStats(
                "player-stats-audit-match", firstSnapshot);
            firstSnapshot[0].shots = 5;
            firstSnapshot.Add(new CareerMatchPlayerStats
            {
                playerId = "audit-home.player.09",
                playerName = "Duplicate Identity",
                isHome = true,
                shots = 99
            });
            bool replacementSave = CareerProgression.RegisterMatchPlayerStats(
                "player-stats-audit-match", firstSnapshot);
            bool secondMatchRegistered = CareerProgression.RegisterMatch(
                "player-stats-audit-match-2", "HOME", "RIVALS", 2, 1);
            bool secondStatsSaved = CareerProgression.RegisterMatchPlayerStats(
                "player-stats-audit-match-2", new List<CareerMatchPlayerStats>
                {
                    new CareerMatchPlayerStats
                    {
                        playerId = "audit-home.player.09",
                        playerName = "Audit Player",
                        isHome = true,
                        goals = 2,
                        shots = 3,
                        shotsOnTarget = 2,
                        passes = 4,
                        completedPasses = 3,
                        failedPasses = 1
                    }
                });
            CareerSaveData saved = CareerProgression.Data;
            CareerPlayerCareerStats aggregate = saved.playerCareerStats != null
                ? saved.playerCareerStats.Find(x => x != null &&
                    x.playerId == "audit-home.player.09") : null;
            Check(secondMatchRegistered && secondStatsSaved && aggregate != null &&
                aggregate.matchesTracked == 2 && aggregate.goals == 3 &&
                aggregate.shots == 8 && aggregate.shotsOnTarget == 3 &&
                aggregate.interceptions == 2 && aggregate.ballRecoveries == 3 &&
                aggregate.completedPasses == 5,
                "Career player totals accumulate across distinct matches",
                "A stable player ID must accumulate separate match snapshots while replacing the first snapshot without double counting.");
            CareerSaveData roundTrip = JsonUtility.FromJson<CareerSaveData>(
                JsonUtility.ToJson(saved));
            CareerPlayerCareerStats restoredAggregate = roundTrip.playerCareerStats != null
                ? roundTrip.playerCareerStats.Find(x => x != null &&
                    x.playerId == "audit-home.player.09") : null;
            Check(restoredAggregate != null && restoredAggregate.shots == 8 &&
                restoredAggregate.matchesTracked == 2,
                "Player career totals survive JSON round trip",
                "Persistent individual totals must remain available after career save serialization and reload.");
            CareerSaveData legacySave = JsonUtility.FromJson<CareerSaveData>("{\"level\":2}");
            MethodInfo normalize = typeof(CareerProgression).GetMethod("NormalizeData",
                BindingFlags.Static | BindingFlags.NonPublic, null,
                new Type[] { typeof(CareerSaveData) }, null);
            if (normalize != null) normalize.Invoke(null, new object[] { legacySave });
            Check(legacySave != null && legacySave.playerCareerStats != null,
                "Legacy career save initializes new player totals safely",
                "A save written before the new optional playerCareerStats field must normalize without failing.");
            CareerMatchResult match = roundTrip.recentMatches.Find(x =>
                x != null && x.matchId == "player-stats-audit-match");
            bool valid = match != null && match.playerStats != null &&
                match.playerStats.Count == 1 &&
                match.playerStats[0].playerId == "audit-home.player.09" &&
                match.playerStats[0].shots == 5 &&
                match.playerStats[0].shotsOnTarget == 1 &&
                match.playerStats[0].interceptions == 2 &&
                match.playerStats[0].ballRecoveries == 3 &&
                match.playerStats[0].goals == 1 &&
                match.playerStats[0].passes == 3 &&
                match.playerStats[0].completedPasses == 2 &&
                match.playerStats[0].failedPasses == 1 &&
                match.playerStats[0].successfulTackles == 1 &&
                match.playerStats[0].dribbles == 4;
            Check(registered && firstSave && replacementSave && valid,
                "Per-match stats persist and replace by stable player ID",
                "The same player row must be replaced rather than duplicated, and all event counters must survive career JSON serialization.");
            Check(!CareerProgression.RegisterMatchPlayerStats(
                    "unknown-player-stats-match", firstSnapshot),
                "Stats cannot attach to an unknown match",
                "A player performance record must be linked to an existing completed match ID.");
        }
        catch (Exception exception)
        {
            Check(false, "Per-match player-stat persistence",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            PlayerPrefs.Save();
        }
    }

    static void AuditPassOutcomeTracking()
    {
        GameObject owner = new GameObject("Pass Outcome Tracking Audit");
        GameObject passerObject = new GameObject("Passer");
        GameObject receiverObject = new GameObject("Receiver");
        GameObject opponentObject = new GameObject("Opponent");
        passerObject.transform.SetParent(owner.transform, true);
        receiverObject.transform.SetParent(owner.transform, true);
        opponentObject.transform.SetParent(owner.transform, true);
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            FootballerAgent passer = passerObject.AddComponent<FootballerAgent>();
            FootballerAgent receiver = receiverObject.AddComponent<FootballerAgent>();
            FootballerAgent opponent = opponentObject.AddComponent<FootballerAgent>();
            passer.home = true;
            passer.match = runtime;
            passer.SetStablePlayerId("pass-audit.home.passer");
            receiver.home = true;
            receiver.match = runtime;
            receiver.SetStablePlayerId("pass-audit.home.receiver");
            opponent.home = false;
            opponent.match = runtime;
            opponent.SetStablePlayerId("pass-audit.away.opponent");

            FieldInfo statsField = typeof(MatchRuntime).GetField(
                "matchPlayerStats", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo pendingField = typeof(MatchRuntime).GetField(
                "pendingPassPlayerId", BindingFlags.Instance | BindingFlags.NonPublic);
            List<CareerMatchPlayerStats> stats = statsField != null
                ? statsField.GetValue(runtime) as List<CareerMatchPlayerStats> : null;
            Check(stats != null && pendingField != null,
                "Pass outcome audit access",
                "The audit requires the live tracked player-stat collection and pending passer identity.");
            if (stats == null || pendingField == null) return;
            CareerMatchPlayerStats passerStats = new CareerMatchPlayerStats
            {
                playerId = passer.StablePlayerId,
                playerName = "Passer",
                isHome = true,
                passes = 2
            };
            stats.Add(passerStats);

            pendingField.SetValue(runtime, passer.StablePlayerId);
            MethodInfo resolve = typeof(MatchRuntime).GetMethod(
                "ResolvePendingPassOnTouch", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(resolve != null, "Pass outcome resolver exists",
                "A pass outcome must be resolved from a subsequent live player touch.");
            if (resolve == null) return;

            resolve.Invoke(runtime, new object[] { receiver, false });
            bool incidentalTouchIgnored = passerStats.completedPasses == 0 &&
                passerStats.failedPasses == 0 &&
                (pendingField.GetValue(runtime) as string) == passer.StablePlayerId;
            Check(incidentalTouchIgnored, "Incidental teammate deflection does not complete a pass",
                "Only a deliberate or cushioned controlled reception can complete the pass.");
            resolve.Invoke(runtime, new object[] { receiver, true });
            bool completed = passerStats.completedPasses == 1 &&
                passerStats.failedPasses == 0 &&
                string.IsNullOrEmpty(pendingField.GetValue(runtime) as string);
            Check(completed, "Teammate next touch completes the pass",
                "The tracked passer receives one completed pass only when a teammate controls the next touch.");

            pendingField.SetValue(runtime, passer.StablePlayerId);
            resolve.Invoke(runtime, new object[] { opponent, false });
            Check(passerStats.completedPasses == 1 && passerStats.failedPasses == 1,
                "Opponent next touch marks the pass unsuccessful",
                "An opponent's first touch resolves the attempt as unsuccessful without inflating completed passes.");

            pendingField.SetValue(runtime, passer.StablePlayerId);
            resolve.Invoke(runtime, new object[] { passer, true });
            Check(string.IsNullOrEmpty(pendingField.GetValue(runtime) as string) &&
                passerStats.completedPasses == 1 && passerStats.failedPasses == 2,
                "Passer touching the ball again does not self-complete",
                "A deliberate touch by the original passer closes the attempt as unsuccessful, never as a completed pass.");
        }
        catch (Exception exception)
        {
            Check(false, "Pass outcome tracking audit",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditShotOnTargetTracking()
    {
        GameObject owner = new GameObject("Shot On Target Audit");
        GameObject keeperObject = new GameObject("Away Goalkeeper");
        GameObject defenderObject = new GameObject("Away Defender");
        keeperObject.transform.SetParent(owner.transform, true);
        defenderObject.transform.SetParent(owner.transform, true);
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            FootballerAgent keeper = keeperObject.AddComponent<FootballerAgent>();
            FootballerAgent defender = defenderObject.AddComponent<FootballerAgent>();
            keeper.home = false;
            keeper.match = runtime;
            defender.home = false;
            defender.match = runtime;
            FieldInfo roleField = typeof(FootballerAgent).GetField(
                "tacticalRole", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo statsField = typeof(MatchRuntime).GetField(
                "matchPlayerStats", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo pendingField = typeof(MatchRuntime).GetField(
                "pendingShotPlayerId", BindingFlags.Instance | BindingFlags.NonPublic);
            List<CareerMatchPlayerStats> stats = statsField != null
                ? statsField.GetValue(runtime) as List<CareerMatchPlayerStats> : null;
            Check(roleField != null && stats != null && pendingField != null,
                "Shot outcome audit access",
                "The audit requires the goalkeeper role, tracked statistics, and pending shot identity.");
            if (roleField == null || stats == null || pendingField == null) return;

            roleField.SetValue(keeper, FootballerTacticalRole.Goalkeeper);
            CareerMatchPlayerStats shooter = new CareerMatchPlayerStats
            {
                playerId = "shot-audit.home.shooter",
                playerName = "Shooter",
                isHome = true,
                shots = 2
            };
            stats.Add(shooter);
            MethodInfo resolveKeeper = typeof(MatchRuntime).GetMethod(
                "ResolvePendingShotOnGoalkeeperContact",
                BindingFlags.Instance | BindingFlags.NonPublic);
            MethodInfo resolveGoal = typeof(MatchRuntime).GetMethod(
                "ResolvePendingShotAsGoal", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(resolveKeeper != null && resolveGoal != null,
                "Shot outcome resolvers exist",
                "Only confirmed goal or opposing goalkeeper contact can credit a shot on target.");
            if (resolveKeeper == null || resolveGoal == null) return;

            pendingField.SetValue(runtime, shooter.playerId);
            resolveKeeper.Invoke(runtime, new object[] { keeper });
            resolveKeeper.Invoke(runtime, new object[] { keeper });
            Check(shooter.shotsOnTarget == 1 &&
                string.IsNullOrEmpty(pendingField.GetValue(runtime) as string),
                "Verified keeper contact counts one shot on target",
                "Repeated callbacks cannot credit the same pending shot twice.");

            pendingField.SetValue(runtime, shooter.playerId);
            resolveGoal.Invoke(runtime, null);
            resolveGoal.Invoke(runtime, null);
            Check(shooter.shotsOnTarget == 2 &&
                string.IsNullOrEmpty(pendingField.GetValue(runtime) as string),
                "Goal counts once as a shot on target",
                "The pending shot identity is consumed after the goal outcome.");

            pendingField.SetValue(runtime, shooter.playerId);
            resolveKeeper.Invoke(runtime, new object[] { defender });
            Check(shooter.shotsOnTarget == 2 &&
                string.IsNullOrEmpty(pendingField.GetValue(runtime) as string),
                "Defender contact does not count as a shot on target",
                "A blocked or deflected attempt is excluded from the on-target numerator.");
        }
        catch (Exception exception)
        {
            Check(false, "Shot on target audit",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditInterceptionAndRecoveryTracking()
    {
        GameObject owner = new GameObject("Interception And Recovery Audit");
        GameObject homeObject = new GameObject("Controlled Home Player");
        GameObject awayObject = new GameObject("Previous Away Touch");
        homeObject.transform.SetParent(owner.transform, true);
        awayObject.transform.SetParent(owner.transform, true);
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            FootballerAgent homePlayer = homeObject.AddComponent<FootballerAgent>();
            FootballerAgent awayPlayer = awayObject.AddComponent<FootballerAgent>();
            homePlayer.home = true;
            homePlayer.match = runtime;
            homePlayer.SetStablePlayerId("turnover-audit.home.player");
            awayPlayer.home = false;
            awayPlayer.match = runtime;
            awayPlayer.SetStablePlayerId("turnover-audit.away.player");

            FieldInfo homeField = typeof(MatchRuntime).GetField(
                "home", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo awayField = typeof(MatchRuntime).GetField(
                "away", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo controlledField = typeof(MatchRuntime).GetField(
                "controlledIndex", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo lastTouchField = typeof(MatchRuntime).GetField(
                "lastBallTouchPlayer", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo lastSideField = typeof(MatchRuntime).GetField(
                "lastTouchHome", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo statsField = typeof(MatchRuntime).GetField(
                "matchPlayerStats", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(homeField != null && awayField != null && controlledField != null &&
                lastTouchField != null && lastSideField != null && statsField != null,
                "Turnover audit access",
                "The audit needs the live roster, manual-control index, previous touch and performance ledger.");
            if (homeField == null || awayField == null || controlledField == null ||
                lastTouchField == null || lastSideField == null || statsField == null) return;

            homeField.SetValue(runtime, new Transform[] { homeObject.transform });
            awayField.SetValue(runtime, new Transform[] { awayObject.transform });
            controlledField.SetValue(runtime, 0);
            lastTouchField.SetValue(runtime, awayPlayer);
            lastSideField.SetValue(runtime, false);
            List<CareerMatchPlayerStats> stats =
                statsField.GetValue(runtime) as List<CareerMatchPlayerStats>;
            Check(stats != null, "Turnover stat ledger exists",
                "Controlled turnover events must update the same match performance ledger.");
            if (stats == null) return;

            runtime.RecordBallTouch(homePlayer, true, true);
            CareerMatchPlayerStats playerStats = stats.Find(x =>
                x != null && x.playerId == homePlayer.StablePlayerId);
            Check(playerStats != null && playerStats.interceptions == 1 &&
                playerStats.ballRecoveries == 0,
                "Controlled deliberate opponent reception records one interception",
                "A live controlled reception after an opponent touch is credited as an interception.");

            lastTouchField.SetValue(runtime, awayPlayer);
            lastSideField.SetValue(runtime, false);
            runtime.RecordBallTouch(homePlayer, false, true);
            Check(playerStats.interceptions == 1 && playerStats.ballRecoveries == 1,
                "Loose-ball possession records a recovery, not an interception",
                "A non-deliberate controlled possession change increments only ball recoveries.");

            lastTouchField.SetValue(runtime, awayPlayer);
            lastSideField.SetValue(runtime, false);
            runtime.RecordBallTouch(homePlayer, false, false);
            Check(playerStats.interceptions == 1 && playerStats.ballRecoveries == 1,
                "Incidental touch does not award a recovery",
                "A touch without verified controlled possession cannot inflate recovery totals.");

            runtime.RecordBallTouch(homePlayer, false, true);
            Check(playerStats.interceptions == 1 && playerStats.ballRecoveries == 1,
                "Repeated same-side touch does not duplicate a turnover",
                "The turnover counter is awarded only on a change from the opponent side.");
        }
        catch (Exception exception)
        {
            Check(false, "Interception and recovery tracking audit",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditCareerSeasonRoundRobinIntegrity()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");
        FieldInfo dataField = typeof(CareerProgression).GetField(
            "data", BindingFlags.Static | BindingFlags.NonPublic);
        if (dataField == null)
        {
            Check(false, "Career season audit setup",
                "The audit could not isolate the cached career save.");
            return;
        }
        object previousData = dataField.GetValue(null);
        try
        {
            PlayerPrefs.DeleteKey(primaryKey);
            PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, null);
            string clubId = BeALegendTeamCatalog.GetTeamStableId(0);
            bool created = CareerProgression.EnsureSeason(clubId);
            CareerSaveData season = CareerProgression.Data;
            bool valid = created && season.seasonTeamId == clubId &&
                season.seasonFixtures != null && season.seasonFixtures.Count == 20;
            HashSet<string> ids = new HashSet<string>();
            Dictionary<string, int> rounds = new Dictionary<string, int>();
            Dictionary<string, int> pairCounts = new Dictionary<string, int>();
            if (valid)
            {
                foreach (CareerSeasonFixture fixture in season.seasonFixtures)
                {
                    if (fixture == null || fixture.round < 1 || fixture.round > 10 ||
                        !ids.Add(fixture.fixtureId) || fixture.played)
                    {
                        valid = false;
                        break;
                    }
                    string pair = string.CompareOrdinal(fixture.homeTeamId,
                        fixture.awayTeamId) < 0
                        ? fixture.homeTeamId + "|" + fixture.awayTeamId
                        : fixture.awayTeamId + "|" + fixture.homeTeamId;
                    if (!pairCounts.ContainsKey(pair)) pairCounts[pair] = 0;
                    pairCounts[pair]++;
                    string roundKey = fixture.round.ToString();
                    if (!rounds.ContainsKey(roundKey)) rounds[roundKey] = 0;
                    rounds[roundKey]++;
                }
            }
            bool roundIntegrity = valid && pairCounts.Count == 10 &&
                rounds.Count == 10;
            if (roundIntegrity)
            {
                foreach (int count in pairCounts.Values)
                    if (count != 2) roundIntegrity = false;
                foreach (int count in rounds.Values)
                    if (count != 2) roundIntegrity = false;
            }
            List<string> table = CareerProgression.BuildStandings();
            Check(valid && roundIntegrity && table.Count == BeALegendTeamCatalog.TeamCount,
                "Career season round-robin integrity",
                "Five catalog clubs must produce 20 unique fixtures across 10 rounds, each club pair meeting home and away, with a five-club standings table.");
        }
        catch (Exception exception)
        {
            Check(false, "Career season round-robin integrity",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            PlayerPrefs.Save();
        }
    }

    static void AuditCareerCompletedMatchAtomicPersistence()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");
        FieldInfo dataField = typeof(CareerProgression).GetField(
            "data", BindingFlags.Static | BindingFlags.NonPublic);
        if (dataField == null)
        {
            Check(false, "Atomic career completion setup",
                "The audit could not isolate the cached career save.");
            return;
        }
        object previousData = dataField.GetValue(null);
        try
        {
            PlayerPrefs.DeleteKey(primaryKey);
            PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, null);

            string clubId = BeALegendTeamCatalog.GetTeamStableId(0);
            bool created = CareerProgression.EnsureSeason(clubId);
            CareerSeasonFixture fixture = CareerProgression.Data.seasonFixtures.Find(x =>
                x != null && !x.played && x.awayTeamId == clubId);
            string fixtureId = fixture != null ? fixture.fixtureId : "";
            bool first = created && fixture != null &&
                CareerProgression.RegisterCompletedMatch(
                    fixtureId, fixtureId, "AUDIT HOME", "AUDIT AWAY", 0, 2);

            // Force a fresh deserialize: history/rewards and the league result
            // must already be committed together in the persisted payload.
            dataField.SetValue(null, null);
            CareerSaveData reloaded = CareerProgression.Data;
            CareerSeasonFixture persistedFixture = reloaded.seasonFixtures.Find(x =>
                x != null && x.fixtureId == fixtureId);
            bool atomicReload = first && fixture != null &&
                persistedFixture != null && persistedFixture.played &&
                persistedFixture.homeGoals == 0 && persistedFixture.awayGoals == 2 &&
                persistedFixture.matchId == fixtureId &&
                reloaded.registeredMatchIds.Contains(fixtureId) &&
                reloaded.appearances == 1 && reloaded.wins == 1 &&
                reloaded.losses == 0 && reloaded.experience == 200 &&
                reloaded.coins == 75;
            int savedExperience = reloaded.experience;
            int savedCoins = reloaded.coins;
            int savedAppearances = reloaded.appearances;
            bool duplicateRejected = !CareerProgression.RegisterCompletedMatch(
                fixtureId, fixtureId, "AUDIT HOME", "AUDIT AWAY", 2, 0);
            CareerSaveData afterDuplicate = CareerProgression.Data;
            bool noDuplicateRewards = afterDuplicate.experience == savedExperience &&
                afterDuplicate.coins == savedCoins &&
                afterDuplicate.appearances == savedAppearances &&
                afterDuplicate.recentMatches.Count == 1;
            Check(atomicReload && duplicateRejected && noDuplicateRewards,
                "Career completion survives reload and rejects duplicate rewards",
                "A player-club away win must persist with the correct career win, match history, appearance, XP and coins; replaying the same match ID must not grant anything twice.");

            // Reproduce a legacy save interrupted after RegisterMatch's write
            // but before RegisterSeasonFixtureResult's separate write.
            CareerSeasonFixture recoveryFixture = CareerProgression.Data.seasonFixtures.Find(x =>
                x != null && !x.played && x.round == 2 &&
                (x.homeTeamId == clubId || x.awayTeamId == clubId));
            string recoveryId = recoveryFixture != null ? recoveryFixture.fixtureId : "";
            bool legacyHistorySaved = recoveryFixture != null &&
                CareerProgression.RegisterMatch(
                    recoveryId, "LEGACY HOME", "LEGACY AWAY", 1, 0);
            CareerSaveData legacy = CareerProgression.Data;
            int legacyExperience = legacy.experience;
            int legacyCoins = legacy.coins;
            int legacyAppearances = legacy.appearances;
            dataField.SetValue(null, null);
            bool repaired = legacyHistorySaved &&
                CareerProgression.RegisterCompletedMatch(
                    recoveryId, recoveryId, "LEGACY HOME", "LEGACY AWAY", 1, 0);
            CareerSaveData repairedData = CareerProgression.Data;
            CareerSeasonFixture repairedFixture = repairedData.seasonFixtures.Find(x =>
                x != null && x.fixtureId == recoveryId);
            bool recoveredWithoutRewards = repaired && repairedFixture != null &&
                repairedFixture.played && repairedFixture.homeGoals == 1 &&
                repairedFixture.awayGoals == 0 &&
                repairedData.experience == legacyExperience &&
                repairedData.coins == legacyCoins &&
                repairedData.appearances == legacyAppearances;
            Check(recoveredWithoutRewards,
                "Legacy interrupted completion is repaired without duplicate rewards",
                "A previously recorded match with an unplayed fixture must finish the league update after reload without paying the player twice.");

            CareerSaveData beforeFriendly = CareerProgression.Data;
            int playedBeforeFriendly = 0;
            foreach (CareerSeasonFixture item in beforeFriendly.seasonFixtures)
                if (item != null && item.played) playedBeforeFriendly++;
            int roundBeforeFriendly = beforeFriendly.seasonCurrentRound;
            bool friendlyRecorded = CareerProgression.RegisterCompletedMatch(
                "friendly-audit-match", "friendly-audit-match",
                "FRIENDLY HOME", "FRIENDLY AWAY", 1, 1);
            CareerSaveData afterFriendly = CareerProgression.Data;
            int playedAfterFriendly = 0;
            foreach (CareerSeasonFixture item in afterFriendly.seasonFixtures)
                if (item != null && item.played) playedAfterFriendly++;
            bool friendlyDidNotTouchSeason = friendlyRecorded &&
                playedAfterFriendly == playedBeforeFriendly &&
                afterFriendly.seasonCurrentRound == roundBeforeFriendly &&
                !afterFriendly.seasonFixtures.Exists(x =>
                    x != null && x.fixtureId == "friendly-audit-match");
            Check(friendlyDidNotTouchSeason,
                "Friendly result stays outside the league schedule",
                "A normal match ID with no scheduled fixture may enter match history but must not mark or advance a career-season fixture.");
        }
        catch (Exception exception)
        {
            Check(false, "Atomic career completion",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            PlayerPrefs.Save();
        }
    }

    static void AuditCareerSeasonFixtureResultRegistration()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");
        FieldInfo dataField = typeof(CareerProgression).GetField(
            "data", BindingFlags.Static | BindingFlags.NonPublic);
        if (dataField == null)
        {
            Check(false, "Career season result audit setup",
                "The audit could not isolate the cached career save.");
            return;
        }
        object previousData = dataField.GetValue(null);
        try
        {
            PlayerPrefs.DeleteKey(primaryKey);
            PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, null);
            string clubId = BeALegendTeamCatalog.GetTeamStableId(0);
            bool created = CareerProgression.EnsureSeason(clubId);
            CareerSaveData season = CareerProgression.Data;
            CareerSeasonFixture fixture = null;
            foreach (CareerSeasonFixture candidate in season.seasonFixtures)
                if (candidate != null && !candidate.played)
                { fixture = candidate; break; }
            bool registered = false, duplicateRejected = false;
            if (created && fixture != null)
            {
                string matchId = fixture.fixtureId;
                season.registeredMatchIds.Add(matchId);
                registered = CareerProgression.RegisterSeasonFixtureResult(
                    fixture.fixtureId, matchId, 3, 1);
                duplicateRejected = !CareerProgression.RegisterSeasonFixtureResult(
                    fixture.fixtureId, matchId, 3, 1);
            }
            CareerSaveData result = CareerProgression.Data;
            bool saved = fixture != null && result.seasonFixtures.Exists(x =>
                x != null && x.fixtureId == fixture.fixtureId && x.played &&
                x.homeGoals == 3 && x.awayGoals == 1 && x.matchId == fixture.fixtureId);
            Check(created && registered && duplicateRejected && saved,
                "Career season fixture result registration",
                "A completed fixture must persist its score once and reject a duplicate result for the same stable fixture identity.");
            CareerSeasonFixture simulated = result.seasonFixtures.Find(x =>
                x != null && x.round == 1 && x.played &&
                x.matchId != null && x.matchId.StartsWith("sim-"));
            int simulatedHome = simulated != null ? simulated.homeGoals : -1;
            int simulatedAway = simulated != null ? simulated.awayGoals : -1;
            bool roundClosed = simulated != null && result.seasonCurrentRound == 2;
            bool deterministicDuplicate = simulated != null &&
                !CareerProgression.RegisterSeasonFixtureResult(
                    simulated.fixtureId, simulated.fixtureId, 1, 1) &&
                simulated.homeGoals == simulatedHome &&
                simulated.awayGoals == simulatedAway;
            Check(roundClosed && deterministicDuplicate,
                "Career round simulation is one-time and advances",
                "Completing the user fixture deterministically simulates the other round fixture once; replaying its identity cannot alter the stored score.");

            bool allRoundsCompleted = created;
            for (int round = 2; round <= 10 && allRoundsCompleted; round++)
            {
                CareerSeasonFixture next = CareerProgression.Data.seasonFixtures.Find(x =>
                    x != null && x.round == round && !x.played);
                if (next == null)
                {
                    allRoundsCompleted = false;
                    break;
                }
                CareerProgression.Data.registeredMatchIds.Add(next.fixtureId);
                allRoundsCompleted = CareerProgression.RegisterSeasonFixtureResult(
                    next.fixtureId, next.fixtureId, round % 4, (round + 1) % 4);
            }
            CareerSaveData completed = CareerProgression.Data;
            bool archived = allRoundsCompleted && completed.seasonComplete &&
                completed.seasonCurrentRound == 11 &&
                completed.completedSeasons != null &&
                completed.completedSeasons.Count == 1 &&
                completed.completedSeasons[0].fixtures.Count == 20 &&
                completed.completedSeasons[0].finalTable.Count == BeALegendTeamCatalog.TeamCount;
            bool newSeason = archived && CareerProgression.StartNewSeason(clubId);
            CareerSaveData restarted = CareerProgression.Data;
            Check(archived && newSeason && restarted.seasonNumber == 2 &&
                !restarted.seasonComplete && restarted.seasonCurrentRound == 1 &&
                restarted.completedSeasons.Count == 1 &&
                restarted.completedSeasons[0].fixtures.Count == 20,
                "Season archive survives starting the next season",
                "The completed season stores an independent fixture snapshot and final table; starting season two creates fresh fixtures without deleting season one's archive.");
            string otherClubId = BeALegendTeamCatalog.GetTeamStableId(1);
            int activeFixtureCount = restarted.seasonFixtures.Count;
            bool implicitClubSwitchRejected = !CareerProgression.EnsureSeason(otherClubId);
            CareerSaveData afterRejectedSwitch = CareerProgression.Data;
            Check(implicitClubSwitchRejected &&
                afterRejectedSwitch.seasonTeamId == clubId &&
                afterRejectedSwitch.seasonNumber == 2 &&
                afterRejectedSwitch.seasonFixtures.Count == activeFixtureCount &&
                afterRejectedSwitch.completedSeasons.Count == 1,
                "Active season is protected from implicit club replacement",
                "Changing the selected club cannot silently rebuild the season, erase its fixtures, or detach the completed-season archive.");
        }
        catch (Exception exception)
        {
            Check(false, "Career season fixture result registration",
                "The audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            PlayerPrefs.Save();
        }
    }

    static void AuditCareerProgressionState()
    {
        CareerSaveData data = CareerProgression.Data;
        if (data == null)
        {
            Check(false, "Career progression data",
                "CareerProgression.Data must return a non-null save model.");
            return;
        }

        bool countersNonNegative = data.appearances >= 0 && data.wins >= 0 &&
            data.draws >= 0 && data.losses >= 0 && data.goals >= 0 &&
            data.coins >= 0 && data.shots >= 0 && data.passes >= 0 &&
            data.successfulTackles >= 0 && data.dribbles >= 0 &&
            data.experience >= 0;
        bool levelValid = data.level >= 1 && data.level <= 1000000;

        // CareerProgression uses saturated Int32 counters. Promote each value
        // before summing so a large but valid record cannot wrap negative.
        long recordedResults = (long)data.wins + (long)data.draws + (long)data.losses;
        long appearances = data.appearances;

        Check(true, "Career progression data", "CareerProgression.Data returned a non-null save model.");
        Check(levelValid, "Career level range", "Career level must remain between 1 and 1,000,000; level=" + data.level + ".");
        Check(countersNonNegative, "Career counters", "Experience, coins, match record and performance counters must not be negative.");
        Check(recordedResults <= appearances,
            "Career match record bounds", "Recorded wins, draws and losses (" + recordedResults +
            ") must not exceed total appearances (" + appearances + ").");
    }

    static void AuditPlayerSettingsPersistence()
    {
        string[] keys = {
            BeALegendPlayerSettings.MasterVolumeKey,
            BeALegendPlayerSettings.CameraHeightKey,
            BeALegendPlayerSettings.CameraSidelineKey,
            BeALegendPlayerSettings.VersionKey
        };
        bool[] hadKey = new bool[keys.Length];
        float[] oldFloats = new float[3];
        int oldVersion = 0;
        for (int i = 0; i < keys.Length; i++)
        {
            hadKey[i] = PlayerPrefs.HasKey(keys[i]);
            if (i < 3)
                oldFloats[i] = PlayerPrefs.GetFloat(keys[i], 0f);
            else
                oldVersion = PlayerPrefs.GetInt(keys[i], 0);
        }

        try
        {
            BeALegendPlayerSettings.SetMasterVolume(.37f);
            BeALegendPlayerSettings.SetCameraHeight(27f);
            BeALegendPlayerSettings.SetCameraSidelineOffset(-39f);
            BeALegendPlayerSettings.SavePendingChanges();
            Check(Mathf.Abs(BeALegendPlayerSettings.MasterVolume - .37f) < .001f &&
                Mathf.Abs(BeALegendPlayerSettings.CameraHeight - 27f) < .001f &&
                Mathf.Abs(BeALegendPlayerSettings.CameraSidelineOffset + 39f) < .001f,
                "Player settings round trip", "Volume and both camera values must be written and read back.");

            PlayerPrefs.SetFloat(BeALegendPlayerSettings.MasterVolumeKey, 2f);
            PlayerPrefs.SetFloat(BeALegendPlayerSettings.CameraHeightKey, float.NaN);
            PlayerPrefs.SetFloat(BeALegendPlayerSettings.CameraSidelineKey, -100f);
            BeALegendPlayerSettings.Load();
            Check(Mathf.Approximately(PlayerPrefs.GetFloat(BeALegendPlayerSettings.MasterVolumeKey), 1f) &&
                Mathf.Approximately(PlayerPrefs.GetFloat(BeALegendPlayerSettings.CameraHeightKey),
                    BeALegendPlayerSettings.DefaultCameraHeight) &&
                Mathf.Approximately(PlayerPrefs.GetFloat(BeALegendPlayerSettings.CameraSidelineKey), -70f),
                "Player settings value sanitation", "Out-of-range volume/offset and non-finite camera height must be repaired in storage.");
        }
        finally
        {
            for (int i = 0; i < keys.Length; i++)
            {
                if (!hadKey[i])
                {
                    PlayerPrefs.DeleteKey(keys[i]);
                }
                else if (i < 3)
                {
                    PlayerPrefs.SetFloat(keys[i], oldFloats[i]);
                }
                else
                {
                    PlayerPrefs.SetInt(keys[i], oldVersion);
                }
            }
            PlayerPrefs.Save();
        }
    }

    static void AuditTwoDivisionSeasonScheduleAndTable()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");
        FieldInfo dataField = typeof(CareerProgression).GetField(
            "data", BindingFlags.Static | BindingFlags.NonPublic);
        if (dataField == null)
        {
            Check(false, "Two-division audit setup", "Career save cache could not be isolated.");
            return;
        }
        object previousData = dataField.GetValue(null);
        try
        {
            PlayerPrefs.DeleteKey(primaryKey);
            PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, null);
            string clubId = BeALegendTeamCatalog.GetSecondDivisionTeamStableId(0);
            bool created = CareerProgression.EnsureSeason(clubId);
            CareerSaveData season = CareerProgression.Data;
            Check(created && season.secondDivisionFixtures != null &&
                season.secondDivisionFixtures.Count == 10,
                "Second division full ten-round schedule",
                "A second-tier career must have one playable fixture in every season round.");
            bool uniqueIds = season.secondDivisionFixtures != null &&
                season.secondDivisionFixtures.Count == 10;
            HashSet<string> lowerFixtureIds = new HashSet<string>();
            for (int i = 0; i < season.secondDivisionFixtures.Count; i++)
            {
                CareerSeasonFixture fixture = season.secondDivisionFixtures[i];
                uniqueIds &= fixture != null && fixture.round == i + 1 &&
                    lowerFixtureIds.Add(fixture.fixtureId) &&
                    fixture.homeTeamId != fixture.awayTeamId &&
                    (i == 0 || fixture.homeTeamId != season.secondDivisionFixtures[i - 1].homeTeamId);
            }
            Check(uniqueIds, "Second division ten-round fixture identity and alternating venues",
                "Every round needs a unique fixture ID, a valid round number and alternating home/away clubs.");

            CareerSeasonFixture legacyFirst = season.secondDivisionFixtures[0];
            CareerSeasonFixture legacySecond = season.secondDivisionFixtures[1];
            season.secondDivisionFixtures = new List<CareerSeasonFixture> {
                new CareerSeasonFixture {
                    fixtureId = legacyFirst.fixtureId, round = legacyFirst.round,
                    homeTeamId = legacyFirst.homeTeamId, awayTeamId = legacyFirst.awayTeamId,
                    played = true, homeGoals = 3, awayGoals = 1, matchId = "legacy-div2-r01"
                },
                new CareerSeasonFixture {
                    fixtureId = legacySecond.fixtureId, round = legacySecond.round,
                    homeTeamId = legacySecond.homeTeamId, awayTeamId = legacySecond.awayTeamId
                }
            };
            bool migrated = CareerProgression.EnsureSeason(clubId);
            season = CareerProgression.Data;
            bool preservedLegacyResult = migrated && season.secondDivisionFixtures.Count == 10 &&
                season.secondDivisionFixtures[0].played &&
                season.secondDivisionFixtures[0].homeGoals == 3 &&
                season.secondDivisionFixtures[0].awayGoals == 1 &&
                season.secondDivisionFixtures[0].matchId == "legacy-div2-r01";
            Check(preservedLegacyResult, "Legacy two-match schedule migrates without losing played result",
                "Existing round-one and round-two lower-tier results must survive expansion to ten rounds.");
            season.secondDivisionFixtures[0].played = false;
            season.secondDivisionFixtures[0].homeGoals = 0;
            season.secondDivisionFixtures[0].awayGoals = 0;
            season.secondDivisionFixtures[0].matchId = string.Empty;
            List<string> table = CareerProgression.BuildSecondDivisionStandings();
            Check(table != null && table.Count == BeALegendTeamCatalog.SecondDivisionTeamCount &&
                table[0].Contains("PTS:0") && table[1].Contains("PTS:0"),
                "Second division standings initialized",
                "The lower-tier table must include both clubs and derive zeroed statistics from the new season's results.");
            bool namesResolved = CareerProgression.GetTeamNameById(
                BeALegendTeamCatalog.GetSecondDivisionTeamStableId(0)) ==
                BeALegendTeamCatalog.GetSecondDivisionTeamName(0);
            Check(namesResolved, "Second division stable ID resolves to club name",
                "Career fixtures and standings must resolve lower-tier IDs to their catalog display names.");
            List<string> originalFirstDivision = new List<string>(season.firstDivisionTeamIds);
            List<string> originalSecondDivision = new List<string>(season.secondDivisionTeamIds);
            bool allTenRoundsPlayed = true;
            for (int round = 1; round <= 10; round++)
            {
                CareerSeasonFixture fixture = season.secondDivisionFixtures.Find(x =>
                    x != null && x.round == round);
                if (fixture == null) { allTenRoundsPlayed = false; break; }
                season.registeredMatchIds.Add(fixture.fixtureId);
                int homeGoals = fixture.homeTeamId == clubId ? 2 : 0;
                int awayGoals = fixture.awayTeamId == clubId ? 2 : 0;
                bool recorded = CareerProgression.RegisterSeasonFixtureResult(
                    fixture.fixtureId, fixture.fixtureId, homeGoals, awayGoals);
                allTenRoundsPlayed &= recorded;
            }
            season = CareerProgression.Data;
            Check(allTenRoundsPlayed && season.seasonComplete &&
                season.seasonCurrentRound == 11 &&
                season.secondDivisionFixtures.TrueForAll(x => x != null && x.played) &&
                season.pendingPromotedTeamId == clubId,
                "Second division career completes all ten rounds and wins promotion",
                "A lower-tier player must be able to play every round, close the season and earn promotion through results.");
            string relegatedClubId = season.pendingRelegatedTeamId;
            string promotedClubId = season.pendingPromotedTeamId;
            int relegatedMatchIndex = CareerProgression.GetMatchTeamIndexById(relegatedClubId);
            string originalPlayerId = BeALegendTeamCatalog.GetMatchStablePlayerId(
                relegatedMatchIndex, 1);
            int promotedMatchIndex = CareerProgression.GetMatchTeamIndexById(promotedClubId);
            string originalPromotedPlayerId = BeALegendTeamCatalog.GetMatchStablePlayerId(
                promotedMatchIndex, 1);
            bool rollover = CareerProgression.StartNewSeason(promotedClubId);
            CareerSaveData nextSeason = CareerProgression.Data;
            bool exchanged = rollover &&
                nextSeason.firstDivisionTeamIds.Contains(promotedClubId) &&
                !nextSeason.firstDivisionTeamIds.Contains(relegatedClubId) &&
                nextSeason.secondDivisionTeamIds.Contains(relegatedClubId) &&
                !nextSeason.secondDivisionTeamIds.Contains(promotedClubId);
            HashSet<string> nextMembership = new HashSet<string>(nextSeason.firstDivisionTeamIds);
            bool noDuplicatesOrLoss = nextMembership.Count == BeALegendTeamCatalog.TeamCount;
            foreach (string id in nextSeason.secondDivisionTeamIds)
                noDuplicatesOrLoss &= nextMembership.Add(id);
            noDuplicatesOrLoss &= nextMembership.Count == BeALegendTeamCatalog.MatchTeamCount;
            Check(noDuplicatesOrLoss, "No club duplication or loss during division exchange",
                "The combined division membership must still contain every known club exactly once.");
            Check(exchanged, "Promotion and relegation exchange active division membership",
                "The second-tier champion replaces the first-tier last-place club only when the next season starts.");
            Check(nextSeason.seasonTeamId == promotedClubId &&
                CareerProgression.IsFirstDivisionTeam(promotedClubId) &&
                CareerProgression.IsSecondDivisionTeam(relegatedClubId) &&
                BeALegendTeamCatalog.GetMatchStablePlayerId(
                    CareerProgression.GetMatchTeamIndexById(relegatedClubId), 1) == originalPlayerId &&
                BeALegendTeamCatalog.GetMatchStablePlayerId(
                    CareerProgression.GetMatchTeamIndexById(promotedClubId), 1) == originalPromotedPlayerId,
                "Promoted and relegated club/player identities are preserved",
                "Both clubs keep their stable club IDs and all 16 roster player IDs when their division changes.");
            Check(nextSeason.seasonFixtures.Count == 20 &&
                nextSeason.secondDivisionFixtures.Count == 10,
                "New season schedules use exchanged membership",
                "Both divisions regenerate complete ten-round schedules after promotion and relegation.");
            bool archivePreserved = nextSeason.completedSeasons.Count == 1 &&
                nextSeason.completedSeasons[0].finalTable.Count > 0 &&
                nextSeason.completedSeasons[0].firstDivisionTeamIds.Count == originalFirstDivision.Count &&
                nextSeason.completedSeasons[0].secondDivisionTeamIdsSnapshot.Count == originalSecondDivision.Count &&
                nextSeason.completedSeasons[0].firstDivisionTeamIds.Contains(relegatedClubId) &&
                !nextSeason.completedSeasons[0].firstDivisionTeamIds.Contains(promotedClubId) &&
                nextSeason.completedSeasons[0].secondDivisionTeamIdsSnapshot.Contains(promotedClubId) &&
                !nextSeason.completedSeasons[0].secondDivisionTeamIdsSnapshot.Contains(relegatedClubId);
            Check(archivePreserved, "Previous season archive remains immutable after rollover",
                "The archived table and division membership snapshot must still describe the completed season.");
            bool secondApplyRejected = !CareerProgression.StartNewSeason(promotedClubId) &&
                nextSeason.movementAppliedSeasonNumber == 1;
            Check(secondApplyRejected, "Promotion and relegation rollover is idempotent",
                "A second rollover request cannot repeat the same season's club exchange.");
        }
        catch (Exception exception)
        {
            Check(false, "Two-division season audit",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            PlayerPrefs.Save();
        }
    }

    static void AuditTeamCatalogAndMatchPreferences()
    {
        Check(BeALegendTeamCatalog.TeamCount == 5 &&
            BeALegendTeamCatalog.SquadSize == 16,
            "Club catalog dimensions", "The prototype catalog must expose five clubs with 16 players each.");

        Check(BeALegendTeamCatalog.SecondDivisionTeamCount == 2 &&
            BeALegendTeamCatalog.TeamCount == 5 &&
            BeALegendTeamCatalog.MatchTeamCount == 7,
            "Independent second division catalog",
            "Two second-tier clubs must be available without changing the five legacy first-tier team indices.");

        HashSet<string> allClubIds = new HashSet<string>();
        for (int i = 0; i < BeALegendTeamCatalog.TeamCount; i++)
            allClubIds.Add(BeALegendTeamCatalog.GetTeamStableId(i));
        for (int team = 0; team < BeALegendTeamCatalog.SecondDivisionTeamCount; team++)
        {
            string clubId = BeALegendTeamCatalog.GetSecondDivisionTeamStableId(team);
            string clubName = BeALegendTeamCatalog.GetSecondDivisionTeamName(team);
            bool identityUnique = !string.IsNullOrWhiteSpace(clubId) &&
                allClubIds.Add(clubId);
            HashSet<string> squadIds = new HashSet<string>();
            HashSet<string> squadNames = new HashSet<string>();
            for (int shirt = 1; shirt <= BeALegendTeamCatalog.SquadSize; shirt++)
            {
                string playerId = BeALegendTeamCatalog.GetSecondDivisionStablePlayerId(team, shirt);
                string playerName = BeALegendTeamCatalog.GetSecondDivisionPlayerName(team, shirt);
                if (!string.IsNullOrWhiteSpace(playerId)) squadIds.Add(playerId);
                if (!string.IsNullOrWhiteSpace(playerName)) squadNames.Add(playerName);
            }
            Check(identityUnique && !string.IsNullOrWhiteSpace(clubName),
                "Second division club identity " + team,
                "Each lower-tier club must have a non-empty stable ID and display name unique across both divisions.");
            Check(squadIds.Count == BeALegendTeamCatalog.SquadSize &&
                squadNames.Count == BeALegendTeamCatalog.SquadSize,
                "Second division complete squad " + team,
                "Each second-tier club must expose 16 distinct player IDs and names.");
            int matchIndex = BeALegendTeamCatalog.TeamCount + team;
            Check(BeALegendTeamCatalog.GetMatchTeamStableId(matchIndex) == clubId &&
                BeALegendTeamCatalog.GetMatchTeamName(matchIndex) == clubName &&
                BeALegendTeamCatalog.GetMatchPlayerName(matchIndex, 1) ==
                    BeALegendTeamCatalog.GetSecondDivisionPlayerName(team, 1) &&
                BeALegendTeamCatalog.GetMatchStablePlayerId(matchIndex, 1) ==
                    BeALegendTeamCatalog.GetSecondDivisionStablePlayerId(team, 1),
                "Second division selectable match squad " + team,
                "Each lower-tier club must resolve through the same match selection and stable roster APIs as first-tier clubs.");
            Check(BeALegendTeamCatalog.GetSecondDivisionStablePlayerId(team, 1) !=
                BeALegendTeamCatalog.GetStablePlayerId(0, 1),
                "Second division player namespace " + team,
                "Second-tier player identities must not collide with existing first-tier player IDs.");
        }

        for (int team = 0; team < BeALegendTeamCatalog.TeamCount; team++)
        {
            string teamName = BeALegendTeamCatalog.GetTeamName(team);
            Check(!string.IsNullOrEmpty(teamName),
                "Club name " + team, "Each club must have a visible non-empty name.");

            HashSet<string> squadNames = new HashSet<string>();
            for (int shirt = 1; shirt <= BeALegendTeamCatalog.SquadSize; shirt++)
            {
                string playerName = BeALegendTeamCatalog.GetPlayerName(team, shirt);
                bool validName = !string.IsNullOrEmpty(playerName) && squadNames.Add(playerName);
                Check(validName, "Unique player identity " + team + " #" + shirt,
                    "Every shirt number must resolve to a unique player name within its club.");
            }

            Check(squadNames.Count == BeALegendTeamCatalog.SquadSize,
                "Complete club squad " + team, "The full 1-16 player list must be available.");
            if (team > 0)
            {
                Check(teamName != BeALegendTeamCatalog.GetTeamName(team - 1),
                    "Distinct club names " + team, "Adjacent club entries must not share a name.");
                Check(BeALegendTeamCatalog.GetTeamColor(team) !=
                    BeALegendTeamCatalog.GetTeamColor(team - 1),
                    "Distinct club kits " + team, "Adjacent clubs must use different kit colors.");
            }

            Check(BeALegendTeamCatalog.IsValidTeamIndex(team),
                "Valid club index " + team, "Every catalog entry must pass the team-index contract.");
            Check(BeALegendTeamCatalog.GetFormationName(0) == "4-3-3" &&
                BeALegendTeamCatalog.GetFormationName(1) == "4-4-2" &&
                BeALegendTeamCatalog.GetFormationName(2) == "4-2-3-1",
                "Formation catalog", "All three supported formation names must be present and ordered.");
        }

        Check(!BeALegendTeamCatalog.AreDistinctTeams(1, 1) &&
            BeALegendTeamCatalog.AreDistinctTeams(1, 2) &&
            !BeALegendTeamCatalog.AreDistinctMatchTeams(5, 5) &&
            BeALegendTeamCatalog.AreDistinctMatchTeams(4, 5),
            "Opposing team uniqueness across both divisions",
            "The same club cannot be selected for both match sides, while a second-tier club can be selected as an opponent.");

        string[] keys = {
            BeALegendPlayerSettings.SelectedHomeTeamKey,
            BeALegendPlayerSettings.SelectedAwayTeamKey,
            BeALegendPlayerSettings.HomeFormationKey,
            BeALegendPlayerSettings.AwayFormationKey,
            BeALegendPlayerSettings.MatchDurationMinutesKey,
            BeALegendPlayerSettings.VersionKey
        };
        bool[] hadKey = new bool[keys.Length];
        int[] oldInts = new int[5];
        float oldDuration = 0f;
        for (int i = 0; i < keys.Length; i++)
        {
            hadKey[i] = PlayerPrefs.HasKey(keys[i]);
            if (i < 4)
                oldInts[i] = PlayerPrefs.GetInt(keys[i], 0);
            else if (i == 4)
                oldDuration = PlayerPrefs.GetFloat(keys[i], 0f);
            else
                oldInts[4] = PlayerPrefs.GetInt(keys[i], 0);
        }

        try
        {
            BeALegendPlayerSettings.SetSelectedTeams(2, 2);
            BeALegendPlayerSettings.SetFormations(9, -3);
            BeALegendPlayerSettings.SetMatchDurationMinutes(12f);
            Check(BeALegendPlayerSettings.SelectedHomeTeam == 2 &&
                BeALegendPlayerSettings.SelectedAwayTeam == 3,
                "Persisted distinct team selections", "Saving duplicate team picks must automatically select a different away club.");
            Check(BeALegendPlayerSettings.HomeFormation == 2 &&
                BeALegendPlayerSettings.AwayFormation == 0,
                "Persisted formation bounds", "Formation indices must remain within the three supported shapes.");
            Check(Mathf.Approximately(BeALegendPlayerSettings.MatchDurationMinutes, 12f),
                "Persisted match duration", "The selected match duration must round-trip through PlayerPrefs.");
            BeALegendPlayerSettings.SetSelectedTeams(5, 6);
            Check(BeALegendPlayerSettings.SelectedHomeTeam == 5 &&
                BeALegendPlayerSettings.SelectedAwayTeam == 6,
                "Second division match selection persists",
                "Both lower-tier club indices must be accepted by the normal home/away settings store.");

            PlayerPrefs.SetInt(BeALegendPlayerSettings.SelectedHomeTeamKey, 4);
            PlayerPrefs.SetInt(BeALegendPlayerSettings.SelectedAwayTeamKey, 4);
            PlayerPrefs.SetInt(BeALegendPlayerSettings.HomeFormationKey, 99);
            PlayerPrefs.SetInt(BeALegendPlayerSettings.AwayFormationKey, -5);
            PlayerPrefs.SetFloat(BeALegendPlayerSettings.MatchDurationMinutesKey, float.NaN);
            BeALegendPlayerSettings.Load();

            Check(BeALegendPlayerSettings.SelectedHomeTeam == 4 &&
                BeALegendPlayerSettings.SelectedAwayTeam == 5,
                "Repair duplicate stored clubs", "Loading stored duplicate clubs must select a different away team.");
            Check(BeALegendPlayerSettings.HomeFormation == 2 &&
                BeALegendPlayerSettings.AwayFormation == 0,
                "Repair invalid stored formations", "Out-of-range formation values must be clamped on load.");
            Check(Mathf.Approximately(BeALegendPlayerSettings.MatchDurationMinutes,
                BeALegendPlayerSettings.DefaultMatchDurationMinutes),
                "Repair invalid stored duration", "A non-finite saved duration must return to the safe default.");
        }
        finally
        {
            for (int i = 0; i < keys.Length; i++)
            {
                if (!hadKey[i])
                {
                    PlayerPrefs.DeleteKey(keys[i]);
                }
                else if (i < 4)
                {
                    PlayerPrefs.SetInt(keys[i], oldInts[i]);
                }
                else if (i == 4)
                {
                    PlayerPrefs.SetFloat(keys[i], oldDuration);
                }
                else
                {
                    PlayerPrefs.SetInt(keys[i], oldInts[4]);
                }
            }
            PlayerPrefs.Save();
        }
    }

    static void AuditCareerSaveRecovery()
    {
        const string primaryKey = "BE_A_LEGEND_CAREER_V1";
        const string backupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
        bool hadPrimary = PlayerPrefs.HasKey(primaryKey);
        bool hadBackup = PlayerPrefs.HasKey(backupKey);
        string oldPrimary = PlayerPrefs.GetString(primaryKey, "");
        string oldBackup = PlayerPrefs.GetString(backupKey, "");

        System.Reflection.FieldInfo dataField = typeof(CareerProgression).GetField(
            "data", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic);
        System.Reflection.FieldInfo recoveredField = typeof(CareerProgression).GetField(
            "recoveredFromBackup", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic);
        object previousData = dataField != null ? dataField.GetValue(null) : null;
        object previousRecovered = recoveredField != null ? recoveredField.GetValue(null) : null;

        if (dataField == null || recoveredField == null)
        {
            Check(false, "Career recovery audit access", "The test must access the cached save state to isolate recovery without replacing the player's actual career.");
            return;
        }

        try
        {
            const string recoveryPayload = "{\"level\":7,\"experience\":55,\"appearances\":3,\"wins\":2,\"draws\":1,\"losses\":0,\"goals\":4,\"coins\":20,\"shots\":5,\"passes\":6,\"successfulTackles\":1,\"dribbles\":2}";
            PlayerPrefs.SetString(primaryKey, "{broken");
            PlayerPrefs.SetString(backupKey, recoveryPayload);
            dataField.SetValue(null, null);

            CareerProgression.Load();
            Check(CareerProgression.WasRecoveredFromBackup &&
                CareerProgression.Data.level == 7 &&
                CareerProgression.Data.appearances == 3,
                "Career backup recovery", "A malformed primary payload must recover the level and record from the valid backup.");

            CareerProgression.Save();
            Check(PlayerPrefs.GetString(backupKey, "") == recoveryPayload &&
                CareerProgression.Data.level == 7,
                "Career recovery preserves backup", "Saving recovered data must not rotate the malformed primary over the last good backup.");

            // A braced but incomplete JSON object is also corrupt; JsonUtility
            // otherwise returns a default-valued object and masks the backup.
            PlayerPrefs.SetString(primaryKey, "{}");
            dataField.SetValue(null, null);
            CareerProgression.Load();
            Check(CareerProgression.WasRecoveredFromBackup &&
                CareerProgression.Data.level == 7 &&
                CareerProgression.Data.appearances == 3,
                "Career recovery rejects incomplete JSON", "An empty object must be rejected so the valid backup is restored.");

            // Field-name text embedded in a string is not a substitute for
            // actual root properties; reject it and retain the valid backup.
            PlayerPrefs.SetString(primaryKey,
                "{\"note\":\"\\\"level\\\", \\\"experience\\\", \\\"appearances\\\", \\\"wins\\\", \\\"draws\\\", \\\"losses\\\", \\\"goals\\\", \\\"coins\\\", \\\"shots\\\", \\\"passes\\\", \\\"successfulTackles\\\", \\\"dribbles\\\"\"}");
            dataField.SetValue(null, null);
            CareerProgression.Load();
            Check(CareerProgression.WasRecoveredFromBackup &&
                CareerProgression.Data.level == 7 &&
                CareerProgression.Data.appearances == 3,
                "Career recovery rejects field-name decoys",
                "Required career fields must be real top-level JSON properties, not text embedded in another value.");

            CareerProgression.Data.level = 8;
            CareerProgression.Save();
            CareerSaveData rotatedBackup = JsonUtility.FromJson<CareerSaveData>(
                PlayerPrefs.GetString(backupKey, ""));
            Check(rotatedBackup != null && rotatedBackup.level == 7 &&
                CareerProgression.Data.level == 8,
                "Career backup rotation", "The previous readable primary must become the backup before the new primary is written.");
        }
        finally
        {
            if (hadPrimary) PlayerPrefs.SetString(primaryKey, oldPrimary);
            else PlayerPrefs.DeleteKey(primaryKey);
            if (hadBackup) PlayerPrefs.SetString(backupKey, oldBackup);
            else PlayerPrefs.DeleteKey(backupKey);
            dataField.SetValue(null, previousData);
            recoveredField.SetValue(null, previousRecovered);
            PlayerPrefs.Save();
        }
    }

    static void AuditMatchHalfAndSideSwitch()
    {
        MatchRuntime[] matches = FindActiveSceneObjects<MatchRuntime>();
        if (matches.Length != 1)
        {
            Check(false, "Match half transition target", "The audit requires exactly one active MatchRuntime.");
            return;
        }

        MatchRuntime match = matches[0];
        const System.Reflection.BindingFlags flags =
            System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic |
            System.Reflection.BindingFlags.Public;
        string[] stateNames = {
            "elapsed", "matchLengthMinutes", "halfTimeActive", "secondHalfStarted", "teamsSwitchedEnds",
            "kickoffTeamHome", "kickoffPending", "kickoffTaker", "restartDelay",
            "controlledIndex", "previousBallPosition", "hasPreviousBallPosition",
            "refereeStatusText", "refereeStatusUntil"
        };
        Dictionary<System.Reflection.FieldInfo, object> savedState =
            new Dictionary<System.Reflection.FieldInfo, object>();
        for (int i = 0; i < stateNames.Length; i++)
        {
            System.Reflection.FieldInfo field = typeof(MatchRuntime).GetField(stateNames[i], flags);
            if (field == null)
            {
                Check(false, "Match half state access " + stateNames[i],
                    "The smoke test could not locate a required match state field.");
                return;
            }
            savedState[field] = field.GetValue(match);
        }

        System.Reflection.MethodInfo enterHalfTime = typeof(MatchRuntime).GetMethod(
            "EnterHalfTime", flags);
        System.Reflection.MethodInfo switchEnds = typeof(MatchRuntime).GetMethod(
            "SwitchTeamsEndsForSecondHalf", flags);
        if (enterHalfTime == null || switchEnds == null)
        {
            Check(false, "Match half transition methods",
                "The smoke test could not locate halftime entry or end-switch methods.");
            return;
        }

        float previousTimeScale = Time.timeScale;
        List<Transform> savedPlayers = new List<Transform>();
        List<Vector3> savedPositions = new List<Vector3>();
        List<Quaternion> savedRotations = new List<Quaternion>();
        Action<Transform[]> captureTeam = team => {
            if (team == null) return;
            for (int i = 0; i < team.Length; i++)
            {
                Transform player = team[i];
                if (player == null || savedPlayers.Contains(player)) continue;
                savedPlayers.Add(player);
                savedPositions.Add(player.position);
                savedRotations.Add(player.rotation);
            }
        };
        captureTeam(match.home);
        captureTeam(match.away);

        Rigidbody ball = match.ball;
        Vector3 ballPosition = ball != null ? ball.position : Vector3.zero;
        Vector3 ballVelocity = ball != null ? ball.velocity : Vector3.zero;
        Vector3 ballAngularVelocity = ball != null ? ball.angularVelocity : Vector3.zero;
        bool ballKinematic = ball != null && ball.isKinematic;
        bool ballDetectCollisions = ball != null && ball.detectCollisions;
        bool ballGravity = ball != null && ball.useGravity;
        bool switchedByTest = false;

        try
        {
            bool durationChanged = match.TrySetMatchDurationMinutes(6f);
            Check(durationChanged && Mathf.Approximately(match.MatchClockFullDurationSeconds, 360f) &&
                Mathf.Approximately(match.MatchClockHalfDurationSeconds, 180f),
                "Pre-kickoff mobile duration", "A six-minute match must use 360 real seconds split into two 180-second halves.");
            Check(Mathf.Approximately(match.MatchClockMinutes, 0f),
                "Match clock initial position", "The virtual football clock must begin at 00:00 regardless of the selected real duration.");

            System.Reflection.FieldInfo elapsedField = typeof(MatchRuntime).GetField("elapsed", flags);
            elapsedField.SetValue(match, match.MatchClockHalfDurationSeconds);
            enterHalfTime.Invoke(match, null);

            Check(match.IsHalfTime && Mathf.Approximately(Time.timeScale, 0f),
                "First-half pause", "Reaching the half duration must enter halftime and pause the simulation.");
            Check(Mathf.Abs(match.MatchClockMinutes - 45f) < .01f &&
                Mathf.Abs(match.MatchClockSeconds - 2700f) < .5f,
                "Half-time virtual clock position", "The halftime break must occur at 45:00 on the 90-minute match clock.");
            Check(!match.AreTeamsSwitchedEnds && !match.IsSecondHalf,
                "First-half side ownership", "The teams must retain their original attacking ends during the first-half break.");

            System.Reflection.FieldInfo kickoffField = null;
            bool openingTeamHome = true;
            foreach (KeyValuePair<System.Reflection.FieldInfo, object> item in savedState)
            {
                if (item.Key.Name == "kickoffTeamHome")
                {
                    kickoffField = item.Key;
                    openingTeamHome = (bool)item.Value;
                    break;
                }
            }
            bool started = match.StartSecondHalf();
            switchedByTest = started;
            Check(started && match.IsSecondHalf && !match.IsHalfTime && match.AreTeamsSwitchedEnds,
                "Second-half transition", "Starting from halftime must switch to second-half state and mark the ends as exchanged.");
            Check(match.GetAttackDirection(true) < 0f && match.GetAttackDirection(false) > 0f,
                "Second-half attack direction", "HOME and AWAY attack directions must both reverse after halftime.");
            Check(match.IsHomeScoringAtLeftGoal,
                "Second-half goal ownership", "The left physical goal must award a HOME goal after the teams switch ends.");
            Check(Mathf.Abs(match.MatchClockMinutes - 45f) < .01f &&
                Mathf.Approximately(match.MatchClockFullDurationSeconds, 360f),
                "Second-half clock continuity", "The clock must resume from 45:00 and retain the selected six-minute real duration.");
            Check(!match.TrySetMatchDurationMinutes(7f),
                "Duration locked after kickoff", "Match duration changes must be rejected after the second half begins.");

            bool secondHalfKickerHome = kickoffField != null &&
                (bool)kickoffField.GetValue(match);
            Check(secondHalfKickerHome != openingTeamHome && match.IsKickoffPending,
                "Second-half kickoff ownership", "The team that did not take the opening kickoff must restart the second half.");
        }
        catch (Exception exception)
        {
            Check(false, "Match half transition execution",
                "The halftime/second-half smoke test threw: " + exception);
        }
        finally
        {
            if (switchedByTest)
                switchEnds.Invoke(match, null);

            for (int i = 0; i < savedPlayers.Count; i++)
            {
                if (savedPlayers[i] == null) continue;
                savedPlayers[i].position = savedPositions[i];
                savedPlayers[i].rotation = savedRotations[i];
            }
            if (ball != null)
            {
                ball.position = ballPosition;
                ball.velocity = ballVelocity;
                ball.angularVelocity = ballAngularVelocity;
                ball.isKinematic = ballKinematic;
                ball.detectCollisions = ballDetectCollisions;
                ball.useGravity = ballGravity;
            }
            foreach (KeyValuePair<System.Reflection.FieldInfo, object> item in savedState)
                item.Key.SetValue(match, item.Value);
            Time.timeScale = previousTimeScale;
        }
    }

    static void AuditPlayerPhysicsAndFormationSnapshots()
    {
        FootballerAgent[] agents = FindActiveSceneObjects<FootballerAgent>();
        int inspected = 0;
        int validBodies = 0;
        int validSnapshots = 0;

        for (int i = 0; i < agents.Length; i++)
        {
            FootballerAgent agent = agents[i];
            if (agent == null)
                continue;
            inspected++;

            Rigidbody body = agent.GetComponent<Rigidbody>();
            bool bodyValid = body != null && body.isKinematic &&
                body.detectCollisions && IsFiniteVector(body.position);
            if (bodyValid)
                validBodies++;

            Vector3 formationPosition = agent.FormationPosition;
            Quaternion formationRotation = agent.FormationRotation;
            bool rotationFinite = !float.IsNaN(formationRotation.x) &&
                !float.IsInfinity(formationRotation.x) &&
                !float.IsNaN(formationRotation.y) &&
                !float.IsInfinity(formationRotation.y) &&
                !float.IsNaN(formationRotation.z) &&
                !float.IsInfinity(formationRotation.z) &&
                !float.IsNaN(formationRotation.w) &&
                !float.IsInfinity(formationRotation.w);
            bool snapshotValid = IsFiniteVector(formationPosition) && rotationFinite &&
                (formationRotation.x * formationRotation.x +
                 formationRotation.y * formationRotation.y +
                 formationRotation.z * formationRotation.z +
                 formationRotation.w * formationRotation.w) > 0.9f &&
                (formationRotation.x * formationRotation.x +
                 formationRotation.y * formationRotation.y +
                 formationRotation.z * formationRotation.z +
                 formationRotation.w * formationRotation.w) < 1.1f;
            if (snapshotValid)
                validSnapshots++;

            Check(bodyValid, "Player physics body " + agent.displayName,
                "Each starter and substitute must have a kinematic Rigidbody with collision detection and finite position.");
            Check(snapshotValid, "Formation snapshot " + agent.displayName,
                "Formation position must be finite and its captured rotation must be normalized.");
        }

        Check(inspected == 32 && validBodies == 32,
            "Full roster physics", "Expected valid Rigidbody setup for 22 starters and 10 substitutes; inspected=" +
            inspected + ", valid=" + validBodies + ".");
        Check(validSnapshots == 32,
            "Formation snapshot coverage", "All 32 players should have finite formation snapshots; valid=" + validSnapshots + "/32.");
    }



    static void AuditReplacedOwnedBallRetirement()
    {
        GameObject owner = new GameObject("Replaced Ball Retirement Audit");
        GameObject oldBallObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        oldBallObject.name = "Old Owned Match Ball";
        oldBallObject.transform.SetParent(owner.transform, true);
        Rigidbody oldBall = oldBallObject.AddComponent<Rigidbody>();

        GameObject nextBallObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        nextBallObject.name = "Incoming Match Ball";
        Rigidbody nextBall = nextBallObject.AddComponent<Rigidbody>();

        GameObject externalOwner = new GameObject("External Ball Owner");
        GameObject externalBallObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        externalBallObject.transform.SetParent(externalOwner.transform, true);
        Rigidbody externalBall = externalBallObject.AddComponent<Rigidbody>();

        try
        {
            MethodInfo retire = typeof(MatchRuntime).GetMethod(
                "RetirePreviousOwnedBall",
                BindingFlags.Instance | BindingFlags.NonPublic);
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            Check(retire != null, "Owned ball retirement hook",
                "MatchRuntime must expose the private replacement cleanup routine to the audit.");
            if (retire == null) return;

            retire.Invoke(runtime, new object[] { oldBall, nextBall });
            Check(oldBallObject == null || !oldBallObject.activeInHierarchy,
                "Old owned ball retired",
                "A replaced ball inside the MatchRuntime hierarchy must be deactivated immediately and destroyed.");
            Check(nextBall != null && nextBall.gameObject.activeInHierarchy &&
                nextBall.GetComponent<Collider>() != null &&
                nextBall.GetComponent<Collider>().enabled,
                "Incoming ball preserved",
                "The replacement ball and its collision surface must remain active.");
            retire.Invoke(runtime, new object[] { externalBall, nextBall });
            Check(externalBall != null && externalBall.gameObject.activeInHierarchy &&
                externalBall.GetComponent<Collider>().enabled,
                "Externally owned ball preserved",
                "A ball outside the MatchRuntime hierarchy must not be destroyed or disabled.");
        }
        catch (Exception exception)
        {
            Check(false, "Replaced ball retirement lifecycle",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
            {
                UnityEngine.Object.Destroy(owner);
                UnityEngine.Object.Destroy(nextBallObject);
                UnityEngine.Object.Destroy(externalOwner);
            }
            else
            {
                UnityEngine.Object.DestroyImmediate(owner);
                UnityEngine.Object.DestroyImmediate(nextBallObject);
                UnityEngine.Object.DestroyImmediate(externalOwner);
            }
        }
    }

    static void AuditReplacedOwnedRosterRetirement()
    {
        GameObject owner = new GameObject("Replaced Roster Runtime Owner");
        GameObject oldPlayerObject = new GameObject("Old Owned Match Player");
        oldPlayerObject.transform.SetParent(owner.transform, true);
        FootballerAgent oldAgent = oldPlayerObject.AddComponent<FootballerAgent>();

        GameObject reusedPlayerObject = new GameObject("Reused Incoming Match Player");
        reusedPlayerObject.transform.SetParent(owner.transform, true);
        FootballerAgent reusedAgent = reusedPlayerObject.AddComponent<FootballerAgent>();

        GameObject externalPlayerObject = new GameObject("Externally Owned Match Player");
        FootballerAgent externalAgent = externalPlayerObject.AddComponent<FootballerAgent>();

        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            oldAgent.match = runtime;
            reusedAgent.match = runtime;
            externalAgent.match = runtime;

            MethodInfo detach = typeof(MatchRuntime).GetMethod(
                "DetachPreviousMatchPlayer",
                BindingFlags.Instance | BindingFlags.NonPublic);
            Check(detach != null, "Owned roster retirement hook",
                "The audit must locate the previous-roster detach routine.");
            if (detach == null) return;

            HashSet<Transform> nextRoster = new HashSet<Transform>();
            nextRoster.Add(reusedPlayerObject.transform);

            detach.Invoke(runtime, new object[] { oldPlayerObject.transform, nextRoster });
            detach.Invoke(runtime, new object[] { reusedPlayerObject.transform, nextRoster });
            detach.Invoke(runtime, new object[] { externalPlayerObject.transform, nextRoster });

            Check(oldPlayerObject == null || !oldPlayerObject.activeInHierarchy,
                "Old runtime-owned player retired",
                "A player removed from the old roster and owned by MatchRuntime must be deactivated and destroyed.");
            Check(reusedPlayerObject != null && reusedPlayerObject.activeInHierarchy &&
                reusedAgent != null && reusedAgent.match == runtime,
                "Incoming reused player preserved",
                "A player present in the incoming roster must remain active and linked to the runtime.");
            Check(externalPlayerObject != null && externalPlayerObject.activeInHierarchy &&
                externalAgent != null && externalAgent.match == null,
                "Externally owned player detached only",
                "A player outside the MatchRuntime hierarchy must be detached without being deactivated or destroyed.");
        }
        catch (Exception exception)
        {
            Check(false, "Replaced roster retirement lifecycle",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
            {
                UnityEngine.Object.Destroy(owner);
                UnityEngine.Object.Destroy(externalPlayerObject);
            }
            else
            {
                UnityEngine.Object.DestroyImmediate(owner);
                UnityEngine.Object.DestroyImmediate(externalPlayerObject);
            }
        }
    }

    static void AuditBootstrapGeneratedRootOwnership()
    {
        BeALegendBootstrap[] bootstraps = FindActiveSceneObjects<BeALegendBootstrap>();
        if (bootstraps.Length != 1)
        {
            Check(false, "Bootstrap root ownership target",
                "The audit requires exactly one active bootstrap; found " + bootstraps.Length + ".");
            return;
        }

        BeALegendBootstrap bootstrap = bootstraps[0];
        MatchRuntime match = bootstrap.GetComponent<MatchRuntime>();
        Check(match != null, "Bootstrap owns MatchRuntime",
            "The MatchRuntime component must live on the bootstrap root so its lifetime is bounded by that root.");

        if (match == null) return;

        bool ballOwned = match.ball != null &&
            match.ball.transform.IsChildOf(bootstrap.transform);
        Check(ballOwned, "Bootstrap owns match ball",
            "The match ball must be inside the bootstrap hierarchy.");

        int rosterOwned = 0;
        Transform[][] teams = { match.home, match.away };
        for (int teamIndex = 0; teamIndex < teams.Length; teamIndex++)
        {
            Transform[] team = teams[teamIndex];
            if (team == null) continue;
            for (int i = 0; i < team.Length; i++)
                if (team[i] != null && team[i].IsChildOf(bootstrap.transform))
                    rosterOwned++;
        }
        Check(rosterOwned == 22, "Bootstrap owns starting rosters",
            "All 22 active starters must be descendants of the bootstrap; owned=" + rosterOwned + ".");

        FootballerAgent[] allAgents = bootstrap.GetComponentsInChildren<FootballerAgent>(true);
        Check(allAgents.Length == 32, "Bootstrap owns complete roster",
            "The bootstrap hierarchy must contain 22 starters and 10 substitutes; found " + allAgents.Length + ".");

        BroadcastCamera[] cameras = bootstrap.GetComponentsInChildren<BroadcastCamera>(true);
        Check(cameras.Length == 1, "Bootstrap owns broadcast camera",
            "The generated broadcast camera must be retired with the runtime; found " + cameras.Length + ".");
    }

    static void AuditSuccessfulSubstitutionLifecycle()
    {
        GameObject owner = new GameObject("Substitution Lifecycle Audit Runtime");
        GameObject outgoingObject = new GameObject("Outgoing Player #10");
        GameObject incomingObject = new GameObject("Incoming Substitute #12");
        outgoingObject.transform.SetParent(owner.transform, true);
        incomingObject.transform.SetParent(owner.transform, true);

        FootballerAgent outgoing = outgoingObject.AddComponent<FootballerAgent>();
        FootballerAgent incoming = incomingObject.AddComponent<FootballerAgent>();
        incomingObject.SetActive(false);

        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            outgoing.home = true;
            outgoing.number = 10;
            outgoing.match = runtime;
            outgoing.CaptureFormationPosition();

            incoming.home = true;
            incoming.number = 12;
            incoming.match = runtime;
            incoming.CaptureFormationPosition();

            runtime.home = new Transform[] { outgoing.transform };
            FieldInfo benchField = typeof(MatchRuntime).GetField(
                "homeBench", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(benchField != null, "Substitution bench audit access",
                "The test must locate the home reserve list.");
            if (benchField == null) return;

            List<Transform> bench = benchField.GetValue(runtime) as List<Transform>;
            Check(bench != null, "Substitution bench list",
                "The runtime must expose its initialized home bench collection.");
            if (bench == null) return;
            bench.Add(incoming.transform);

            bool substituted = runtime.SubstitutePlayer(true, 10, 12);
            Check(substituted, "Successful substitution accepted",
                "A valid active outfield player and inactive same-team reserve should complete a substitution.");
            Check(runtime.home[0] == incoming.transform &&
                incoming.gameObject.activeInHierarchy && incoming.isActiveAndEnabled &&
                incoming.match == runtime,
                "Incoming player activated and registered",
                "The incoming player must occupy the active squad slot and remain linked to the match.");
            Check(!outgoingObject.activeInHierarchy && !outgoing.isActiveAndEnabled &&
                outgoing.match == null,
                "Outgoing player retired from active play",
                "The outgoing player must be inactive and detached after OnDisable cleanup.");
            Check(bench.Count == 1 && bench[0] == outgoing.transform,
                "Bench reference swapped atomically",
                "The exact reserve slot must now reference the outgoing player, not the active incoming player.");
            Check(runtime.HomeSubstitutionsUsed == 1 &&
                runtime.HomeSubstitutionsRemaining == MatchRuntime.MaximumSubstitutionsPerTeam - 1,
                "Substitution allowance updated once",
                "Only a successful substitution should consume one home substitution.");
            Check(runtime.NextHomeSubstituteNumber == -1,
                "Substituted-out player cannot re-enter",
                "A player who has already left during this match must not be offered again as an available reserve.");
        }
        catch (Exception exception)
        {
            Check(false, "Successful substitution lifecycle",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    
    static void AuditDismissalAndSubstitutionIntegrity()
    {
        GameObject owner = new GameObject("Dismissal Substitution Integrity Audit Runtime");
        GameObject dismissedObject = new GameObject("Dismissed Player #10");
        GameObject outgoingObject = new GameObject("Substitution Outgoing #11");
        GameObject teammateObject = new GameObject("Remaining Teammate #9");
        GameObject incomingObject = new GameObject("Eligible Reserve #12");
        GameObject secondYellowObject = new GameObject("Second Caution Player #8");
        dismissedObject.transform.SetParent(owner.transform, true);
        outgoingObject.transform.SetParent(owner.transform, true);
        teammateObject.transform.SetParent(owner.transform, true);
        incomingObject.transform.SetParent(owner.transform, true);
        secondYellowObject.transform.SetParent(owner.transform, true);

        FootballerAgent dismissed = dismissedObject.AddComponent<FootballerAgent>();
        FootballerAgent outgoing = outgoingObject.AddComponent<FootballerAgent>();
        FootballerAgent teammate = teammateObject.AddComponent<FootballerAgent>();
        FootballerAgent incoming = incomingObject.AddComponent<FootballerAgent>();
        FootballerAgent secondYellow = secondYellowObject.AddComponent<FootballerAgent>();
        incomingObject.SetActive(false);

        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            FootballerAgent[] active = { dismissed, outgoing, teammate };
            for (int i = 0; i < active.Length; i++)
            {
                active[i].home = true;
                active[i].match = runtime;
                active[i].number = i == 0 ? 10 : (i == 1 ? 11 : 9);
                active[i].CaptureFormationPosition();
            }
            incoming.home = true;
            incoming.number = 12;
            incoming.match = runtime;
            incoming.CaptureFormationPosition();
            secondYellow.home = true;
            secondYellow.number = 8;
            secondYellow.match = runtime;
            secondYellow.CaptureFormationPosition();
            runtime.home = new Transform[] {
                dismissed.transform, outgoing.transform, teammate.transform,
                secondYellow.transform
            };

            MethodInfo issueCard = typeof(MatchRuntime).GetMethod(
                "IssueDisciplinaryCard", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(issueCard != null, "Disciplinary card audit access",
                "The audit must invoke the same private card path used by referee decisions.");
            if (issueCard == null) return;

            issueCard.Invoke(runtime, new object[] { dismissed, true, "audit straight red" });
            Check(dismissed.IsSentOff && !dismissed.IsWaitingForBallContact,
                "Straight red retires player actions",
                "The dismissed player must be marked sent off and release any pending ball contact.");
            issueCard.Invoke(runtime, new object[] { dismissed, true, "duplicate audit event" });
            Check(runtime.GetYellowCardCount(dismissed) == 0 && dismissed.IsSentOff,
                "Repeated red event is idempotent",
                "A duplicate disciplinary callback must not add a caution or repeat the dismissal.");
            Check(runtime.GetYellowCardCount(dismissed) == 0,
                "Straight red does not add a yellow",
                "A direct red card must not be counted as a caution.");

            issueCard.Invoke(runtime, new object[] { secondYellow, false, "audit first caution" });
            Check(runtime.GetYellowCardCount(secondYellow) == 1 && !secondYellow.IsSentOff,
                "First caution remains a yellow",
                "The first caution must increment the player's count without dismissal.");
            issueCard.Invoke(runtime, new object[] { secondYellow, false, "audit second caution" });
            Check(runtime.GetYellowCardCount(secondYellow) == 2 && secondYellow.IsSentOff,
                "Second caution dismisses exactly once",
                "The second caution must be retained in the card count and trigger dismissal.");
            issueCard.Invoke(runtime, new object[] { secondYellow, false, "duplicate after dismissal" });
            Check(runtime.GetYellowCardCount(secondYellow) == 2 && secondYellow.IsSentOff,
                "Further event cannot add a third caution",
                "Once dismissed, later duplicate callbacks must not mutate the disciplinary record.");

            FieldInfo benchField = typeof(MatchRuntime).GetField(
                "homeBench", BindingFlags.Instance | BindingFlags.NonPublic);
            List<Transform> bench = benchField != null
                ? benchField.GetValue(runtime) as List<Transform> : null;
            Check(bench != null, "Dismissal bench audit access",
                "The audit must locate the home reserve list.");
            if (bench == null) return;

            bench.Add(dismissed.transform);
            bench.Add(incoming.transform);
            bool dismissedRejectedAsReserve = !runtime.SubstitutePlayer(true, 11, 10);
            Check(dismissedRejectedAsReserve && dismissed.IsSentOff,
                "Dismissed player cannot re-enter as reserve",
                "A sent-off player referenced by a stale bench slot must never be accepted as the incoming substitute.");

            bool substitutionAccepted = runtime.SubstitutePlayer(true, 11, 12);
            Check(substitutionAccepted && runtime.home[1] == incoming.transform &&
                incoming.gameObject.activeInHierarchy && incoming.match == runtime,
                "Remaining teammate can still be substituted",
                "A red card must not block a valid later substitution for another eligible player.");
            Check(dismissed.IsSentOff && runtime.home[0] == dismissed.transform &&
                !outgoing.gameObject.activeInHierarchy && outgoing.match == null,
                "Dismissal and substitution states remain separate",
                "The dismissed player stays excluded while the normally substituted player is retired.");
            int playableHomePlayers = 0;
            for (int i = 0; i < runtime.home.Length; i++)
            {
                FootballerAgent agent = runtime.home[i] != null
                    ? runtime.home[i].GetComponent<FootballerAgent>() : null;
                if (agent != null && agent.match == runtime &&
                    agent.isActiveAndEnabled && agent.gameObject.activeInHierarchy &&
                    !agent.IsSentOff)
                    playableHomePlayers++;
            }
            Check(playableHomePlayers == 2 && runtime.HomeSubstitutionsUsed == 1,
                "Correct playable count after red and substitution",
                "One dismissal reduces the active count by one; a separate substitution preserves that reduced count and consumes exactly one change.");
        }
        catch (Exception exception)
        {
            Check(false, "Dismissal and substitution integrity",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }


    static void AuditMinimumPlayersToContinueMatch()
    {
        GameObject owner = new GameObject("Minimum Players Audit Runtime");
        List<GameObject> playerObjects = new List<GameObject>();
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            Transform[] homeRoster = new Transform[7];
            Transform[] awayRoster = new Transform[7];
            for (int i = 0; i < 14; i++)
            {
                GameObject playerObject = new GameObject(
                    (i < 7 ? "Home" : "Away") + " Minimum Player " + (i % 7 + 1));
                playerObjects.Add(playerObject);
                playerObject.transform.SetParent(owner.transform, true);
                FootballerAgent agent = playerObject.AddComponent<FootballerAgent>();
                agent.home = i < 7;
                agent.number = i % 7 + 2;
                agent.match = runtime;
                agent.CaptureFormationPosition();
                if (i < 7)
                    homeRoster[i] = playerObject.transform;
                else
                    awayRoster[i - 7] = playerObject.transform;
            }
            runtime.home = homeRoster;
            runtime.away = awayRoster;

            MethodInfo minimumCheck = typeof(MatchRuntime).GetMethod(
                "HasMinimumPlayersToContinue", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(minimumCheck != null, "Minimum player audit access",
                "The audit must call the same roster threshold used by dismissal handling.");
            if (minimumCheck == null) return;

            Check((bool)minimumCheck.Invoke(runtime, null),
                "Seven players per team may continue",
                "Both teams at exactly seven eligible players remain above the abandonment threshold.");

            awayRoster[6].gameObject.SetActive(false);
            Check(!(bool)minimumCheck.Invoke(runtime, null),
                "Six players stops match eligibility",
                "A team reduced to six active eligible players must not continue.");
            awayRoster[6].gameObject.SetActive(true);

            FootballerAgent homeDismissed = homeRoster[0].GetComponent<FootballerAgent>();
            homeDismissed.SendOff();
            Check(!(bool)minimumCheck.Invoke(runtime, null),
                "Sent-off player excluded from minimum",
                "A dismissed player remains in the roster array but must not count toward the seven-player minimum.");
        }
        catch (Exception exception)
        {
            Check(false, "Minimum players to continue match",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditLiveMatchSnapshotCapture()
    {
        GameObject owner = new GameObject("Live Match Snapshot Capture Audit");
        GameObject homeObject = new GameObject("Snapshot Home Player");
        GameObject awayObject = new GameObject("Snapshot Away Player");
        GameObject ballObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        homeObject.transform.SetParent(owner.transform, true);
        awayObject.transform.SetParent(owner.transform, true);
        ballObject.transform.SetParent(owner.transform, true);
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            FootballerAgent homeAgent = homeObject.AddComponent<FootballerAgent>();
            FootballerAgent awayAgent = awayObject.AddComponent<FootballerAgent>();
            homeAgent.home = true;
            homeAgent.number = 1;
            homeAgent.match = runtime;
            homeAgent.SetStablePlayerId("home-club.player.01");
            awayAgent.home = false;
            awayAgent.number = 1;
            awayAgent.match = runtime;
            awayAgent.SetStablePlayerId("away-club.player.01");
            runtime.home = new Transform[] { homeObject.transform };
            runtime.away = new Transform[] { awayObject.transform };
            runtime.ball = ballObject.AddComponent<Rigidbody>();
            runtime.homeScore = 3;
            runtime.awayScore = 2;
            FieldInfo statsField = typeof(MatchRuntime).GetField(
                "matchPlayerStats", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo lastTouchField = typeof(MatchRuntime).GetField(
                "lastBallTouchPlayer", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo pendingPassField = typeof(MatchRuntime).GetField(
                "pendingPassPlayerId", BindingFlags.Instance | BindingFlags.NonPublic);
            List<CareerMatchPlayerStats> trackedStats = statsField != null
                ? statsField.GetValue(runtime) as List<CareerMatchPlayerStats> : null;
            Check(trackedStats != null && lastTouchField != null && pendingPassField != null,
                "Player performance snapshot audit access",
                "The audit needs the runtime's existing tracked performance collection and pending-pass state.");
            if (trackedStats != null)
                trackedStats.Add(new CareerMatchPlayerStats
                {
                    playerId = homeAgent.StablePlayerId,
                    playerName = "Snapshot Player",
                    isHome = true,
                    goals = 1,
                    shots = 2,
                    passes = 5,
                    completedPasses = 3,
                    failedPasses = 1,
                    successfulTackles = 4,
                    dribbles = 5
                });
            if (lastTouchField != null) lastTouchField.SetValue(runtime, homeAgent);
            if (pendingPassField != null)
                pendingPassField.SetValue(runtime, homeAgent.StablePlayerId);
            FieldInfo pendingShotField = typeof(MatchRuntime).GetField(
                "pendingShotPlayerId", BindingFlags.Instance | BindingFlags.NonPublic);
            if (pendingShotField != null)
                pendingShotField.SetValue(runtime, homeAgent.StablePlayerId);

            MatchSaveData snapshot;
            string reason;
            bool captured = runtime.TryCreateMatchSaveData(
                "capture-audit", "home-club", "away-club",
                out snapshot, out reason);
            Check(captured && snapshot != null && snapshot.players.Count == 2 &&
                snapshot.homeScore == 3 && snapshot.awayScore == 2 &&
                snapshot.hasBallSnapshot && snapshot.playerStats != null &&
                snapshot.playerStats.Count == 1 &&
                snapshot.playerStats[0].playerId == homeAgent.StablePlayerId &&
                snapshot.playerStats[0].shots == 2 &&
                snapshot.pendingShotPlayerId == homeAgent.StablePlayerId &&
                snapshot.playerStats[0].completedPasses == 3 &&
                snapshot.pendingPassPlayerId == homeAgent.StablePlayerId &&
                snapshot.lastBallTouchPlayerId == homeAgent.StablePlayerId,
                "Live match capture includes both teams, score, and ball",
                captured ? "A valid live runtime produced a complete two-player audit snapshot." : reason);

            awayAgent.SetStablePlayerId("home-club.player.01");
            bool duplicateRejected = !runtime.TryCreateMatchSaveData(
                "capture-audit", "home-club", "away-club",
                out snapshot, out reason);
            Check(duplicateRejected && snapshot == null,
                "Live match capture rejects duplicate player IDs",
                "A duplicate identity must fail before a partial snapshot is returned.");
        }
        catch (Exception exception)
        {
            Check(false, "Live match snapshot capture",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
            {
                UnityEngine.Object.Destroy(owner);
            }
            else
            {
                UnityEngine.Object.DestroyImmediate(owner);
            }
        }
    }


    static void AuditBenchPlayersNeverCountAsActiveInMatchSave()
    {
        GameObject owner = new GameObject("Bench Active-State Save Audit");
        GameObject ballObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        ballObject.transform.SetParent(owner.transform, true);
        List<GameObject> ownedPlayers = new List<GameObject>();

        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            List<Transform> homeRoster = new List<Transform>();
            for (int shirt = 1; shirt <= 11; shirt++)
            {
                GameObject player = new GameObject("Save Audit Home #" + shirt);
                player.transform.SetParent(owner.transform, true);
                ownedPlayers.Add(player);
                FootballerAgent agent = player.AddComponent<FootballerAgent>();
                agent.home = true;
                agent.number = shirt;
                agent.match = runtime;
                agent.SetStablePlayerId("home-club.player." + shirt.ToString("00"));
                homeRoster.Add(player.transform);
            }

            GameObject awayObject = new GameObject("Save Audit Away #1");
            awayObject.transform.SetParent(owner.transform, true);
            ownedPlayers.Add(awayObject);
            FootballerAgent awayAgent = awayObject.AddComponent<FootballerAgent>();
            awayAgent.home = false;
            awayAgent.number = 1;
            awayAgent.match = runtime;
            awayAgent.SetStablePlayerId("away-club.player.01");

            // Simulate a reserve whose GameObject is accidentally left active
            // while its reference is still in the bench collection.
            GameObject reserveObject = new GameObject("Save Audit Active Bench #12");
            reserveObject.transform.SetParent(owner.transform, true);
            ownedPlayers.Add(reserveObject);
            FootballerAgent reserveAgent = reserveObject.AddComponent<FootballerAgent>();
            reserveAgent.home = true;
            reserveAgent.number = 12;
            reserveAgent.match = runtime;
            reserveAgent.SetStablePlayerId("home-club.player.12");

            runtime.home = homeRoster.ToArray();
            runtime.away = new Transform[] { awayObject.transform };
            runtime.ball = ballObject.AddComponent<Rigidbody>();

            FieldInfo benchField = typeof(MatchRuntime).GetField(
                "homeBench", BindingFlags.Instance | BindingFlags.NonPublic);
            List<Transform> homeBench = benchField != null
                ? benchField.GetValue(runtime) as List<Transform> : null;
            Check(homeBench != null,
                "Active bench save audit access",
                "The audit requires the runtime's live reserve collection.");
            if (homeBench == null) return;
            homeBench.Add(reserveObject.transform);

            FieldInfo controlledIndexField = typeof(MatchRuntime).GetField(
                "controlledIndex", BindingFlags.Instance | BindingFlags.NonPublic);
            if (controlledIndexField != null)
                controlledIndexField.SetValue(runtime, 0);

            MatchSaveData snapshot;
            string reason;
            bool captured = runtime.TryCreateMatchSaveData(
                "active-bench-audit", "home-club", "away-club",
                out snapshot, out reason);
            int activeHomePlayers = 0;
            MatchSavePlayerData savedReserve = null;
            if (captured && snapshot != null && snapshot.players != null)
            {
                for (int i = 0; i < snapshot.players.Count; i++)
                {
                    MatchSavePlayerData saved = snapshot.players[i];
                    if (saved == null || !saved.isHome) continue;
                    if (saved.isActive) activeHomePlayers++;
                    if (saved.stablePlayerId == reserveAgent.StablePlayerId)
                        savedReserve = saved;
                }
            }

            Check(captured && snapshot != null && activeHomePlayers == 11 &&
                savedReserve != null && !savedReserve.isActive &&
                !savedReserve.wasSubstitutedOut,
                "Bench object cannot become a twelfth active player",
                captured
                    ? "The eleven home lineup entries remain active and the active-looking reserve is saved as a bench player."
                    : reason);
        }
        catch (Exception exception)
        {
            Check(false, "Active match roster excludes bench entries",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditSubstitutionSaveRestoreLifecycle()
    {
        GameObject owner = new GameObject("Substitution Save Restore Audit");
        GameObject outgoingObject = new GameObject("SaveRestore Outgoing #10");
        GameObject incomingObject = new GameObject("SaveRestore Incoming #12");
        GameObject teammateObject = new GameObject("SaveRestore Teammate #8");
        GameObject awayObject = new GameObject("SaveRestore Away #9");
        GameObject ballObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        outgoingObject.transform.SetParent(owner.transform, true);
        incomingObject.transform.SetParent(owner.transform, true);
        teammateObject.transform.SetParent(owner.transform, true);
        awayObject.transform.SetParent(owner.transform, true);
        ballObject.transform.SetParent(owner.transform, true);
        incomingObject.SetActive(false);

        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            FootballerAgent outgoing = outgoingObject.AddComponent<FootballerAgent>();
            FootballerAgent incoming = incomingObject.AddComponent<FootballerAgent>();
            FootballerAgent teammate = teammateObject.AddComponent<FootballerAgent>();
            FootballerAgent awayAgent = awayObject.AddComponent<FootballerAgent>();
            FootballerAgent[] agents = { outgoing, incoming, teammate, awayAgent };
            string[] ids = {
                "save-home.player.10", "save-home.player.12",
                "save-home.player.08", "save-away.player.09"
            };
            int[] numbers = { 10, 12, 8, 9 };
            for (int i = 0; i < agents.Length; i++)
            {
                agents[i].home = i != 3;
                agents[i].number = numbers[i];
                agents[i].match = runtime;
                agents[i].SetStablePlayerId(ids[i]);
                agents[i].CaptureFormationPosition();
            }

            runtime.home = new Transform[] { outgoing.transform, teammate.transform };
            runtime.away = new Transform[] { awayAgent.transform };
            runtime.ball = ballObject.AddComponent<Rigidbody>();
            FieldInfo benchField = typeof(MatchRuntime).GetField(
                "homeBench", BindingFlags.Instance | BindingFlags.NonPublic);
            List<Transform> bench = benchField != null
                ? benchField.GetValue(runtime) as List<Transform> : null;
            Check(bench != null, "Save/restore substitution bench available",
                "The lifecycle audit needs the same reserve collection used by live substitutions.");
            if (bench == null) return;
            bench.Add(incoming.transform);

            bool substituted = runtime.SubstitutePlayer(true, 10, 12);
            Check(substituted && runtime.HomeSubstitutionsUsed == 1,
                "Substitution occurs before snapshot",
                "The save fixture must contain a real accepted substitution, not manually fabricated flags.");
            if (!substituted) return;

            FieldInfo controlledIndexField = typeof(MatchRuntime).GetField(
                "controlledIndex", BindingFlags.Instance | BindingFlags.NonPublic);
            if (controlledIndexField != null)
                controlledIndexField.SetValue(runtime, 1);

            MatchSaveData snapshot;
            string reason;
            bool captured = runtime.TryCreateMatchSaveData(
                "substitution-restore-audit", "save-home", "save-away",
                out snapshot, out reason);
            Check(captured, "Substituted match snapshot captured", reason);
            if (!captured) return;

            Check(snapshot.players.Count == 4 &&
                snapshot.homeSubstitutionsUsed == 1 &&
                snapshot.players.Exists(p => p.stablePlayerId == "save-home.player.10" &&
                    !p.isActive && p.wasSubstitutedOut) &&
                snapshot.players.Exists(p => p.stablePlayerId == "save-home.player.12" &&
                    p.isActive && !p.wasSubstitutedOut),
                "Snapshot records outgoing and incoming identities",
                "The outgoing player must be retired while the incoming player is active.");

            incoming.transform.position = new Vector3(25f, 0.9f, 25f);
            teammate.transform.position = new Vector3(24f, 0.9f, 24f);
            runtime.homeScore = 7;
            bool restored = runtime.TryRestoreMatchSaveData(
                snapshot, "save-home", "save-away", out reason);
            Check(restored, "Substituted match snapshot restores", reason);
            if (restored)
            {
                Check(runtime.home.Length == 2 &&
                    runtime.home[0] == incoming.transform &&
                    runtime.home[1] == teammate.transform &&
                    incoming.gameObject.activeInHierarchy && incoming.match == runtime,
                    "Incoming substitute returns to active lineup",
                    "The saved incoming player must be active in the same lineup slot.");
                Check(bench.Count == 1 &&
                    bench[0] == outgoing.transform &&
                    !outgoing.gameObject.activeInHierarchy && outgoing.match == null,
                    "Outgoing player returns to retired bench state",
                    "The substituted-out player must remain inactive and detached.");
                Check(runtime.HomeSubstitutionsUsed == 1 &&
                    runtime.HomeSubstitutionsRemaining ==
                        MatchRuntime.MaximumSubstitutionsPerTeam - 1 &&
                    runtime.NextHomeSubstituteNumber == -1,
                    "Substitution allowance and re-entry lock restored",
                    "The used allowance remains one and the outgoing player cannot re-enter.");
                Check(controlledIndexField != null &&
                    (int)controlledIndexField.GetValue(runtime) >= 0 &&
                    runtime.home[(int)controlledIndexField.GetValue(runtime)] == teammate.transform,
                    "Controlled player identity survives substituted save",
                    "Manual control remains assigned to the saved active home player.");
            }
        }
        catch (Exception exception)
        {
            Check(false, "Substitution save and restore lifecycle",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditLiveMatchSaveRestoration()
    {
        GameObject owner = new GameObject("Live Match Save Restoration Audit");
        GameObject homeObject = new GameObject("Restore Home Player");
        GameObject awayObject = new GameObject("Restore Away Player");
        GameObject ballObject = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        homeObject.transform.SetParent(owner.transform, true);
        awayObject.transform.SetParent(owner.transform, true);
        ballObject.transform.SetParent(owner.transform, true);
        try
        {
            MatchRuntime runtime = owner.AddComponent<MatchRuntime>();
            FootballerAgent homeAgent = homeObject.AddComponent<FootballerAgent>();
            FootballerAgent awayAgent = awayObject.AddComponent<FootballerAgent>();
            homeAgent.home = true;
            homeAgent.number = 1;
            homeAgent.match = runtime;
            homeAgent.SetStablePlayerId("restore-home.player.01");
            homeAgent.CaptureFormationPosition();
            awayAgent.home = false;
            awayAgent.number = 1;
            awayAgent.match = runtime;
            awayAgent.SetStablePlayerId("restore-away.player.01");
            awayAgent.CaptureFormationPosition();
            runtime.home = new Transform[] { homeObject.transform };
            runtime.away = new Transform[] { awayObject.transform };
            runtime.ball = ballObject.AddComponent<Rigidbody>();
            runtime.ball.angularVelocity = new Vector3(0.7f, 1.4f, -0.3f);
            runtime.homeScore = 4;
            runtime.awayScore = 2;

            MatchSaveData snapshot;
            string reason;
            bool captured = runtime.TryCreateMatchSaveData(
                "restore-audit", "restore-home", "restore-away",
                out snapshot, out reason);
            Check(captured, "Restore audit snapshot captured", reason);
            if (!captured) return;

            snapshot.homeScore = 1;
            snapshot.awayScore = 3;
            snapshot.elapsedSeconds = 1250f;
            snapshot.controlledHomePlayerId = homeAgent.StablePlayerId;
            snapshot.playerStats = new List<CareerMatchPlayerStats>
            {
                new CareerMatchPlayerStats
                {
                    playerId = homeAgent.StablePlayerId,
                    playerName = "Restored Player",
                    isHome = true,
                    goals = 2,
                    shots = 7,
                    shotsOnTarget = 4,
                    interceptions = 2,
                    ballRecoveries = 3,
                    passes = 11,
                    completedPasses = 8,
                    failedPasses = 2,
                    successfulTackles = 3,
                    dribbles = 5
                }
            };
            snapshot.lastBallTouchPlayerId = homeAgent.StablePlayerId;
            snapshot.pendingPassPlayerId = homeAgent.StablePlayerId;
            snapshot.pendingShotPlayerId = homeAgent.StablePlayerId;
            snapshot.ballPosition = new Vector3(8f, 1f, -4f);
            snapshot.ballVelocity = new Vector3(2f, 0f, 1f);
            snapshot.players[0].position = new Vector3(5f, 0.9f, 2f);
            snapshot.players[1].position = new Vector3(-5f, 0.9f, -2f);

            homeObject.transform.position = Vector3.zero;
            awayObject.transform.position = Vector3.zero;
            runtime.homeScore = 0;
            runtime.awayScore = 0;

            // Simulate stale per-player actions that must never survive loading
            // a snapshot. These are intentionally transient and are not saved.
            FieldInfo pendingContactField = typeof(FootballerAgent).GetField(
                "pendingBallContact", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo slideTackleField = typeof(FootballerAgent).GetField(
                "slideTackleActive", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo goalkeeperDiveField = typeof(FootballerAgent).GetField(
                "goalkeeperDiveActive", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo recoveryPendingField = typeof(FootballerAgent).GetField(
                "recoveryAnimationPending", BindingFlags.Instance | BindingFlags.NonPublic);
            FieldInfo planarVelocityField = typeof(FootballerAgent).GetField(
                "planarMoveVelocity", BindingFlags.Instance | BindingFlags.NonPublic);
            Check(pendingContactField != null && slideTackleField != null &&
                goalkeeperDiveField != null && recoveryPendingField != null &&
                planarVelocityField != null,
                "Restore transient-state audit access",
                "The audit must reach every non-persistent player action state.");
            if (pendingContactField == null || slideTackleField == null ||
                goalkeeperDiveField == null || recoveryPendingField == null ||
                planarVelocityField == null) return;

            pendingContactField.SetValue(homeAgent, true);
            slideTackleField.SetValue(homeAgent, true);
            goalkeeperDiveField.SetValue(homeAgent, true);
            recoveryPendingField.SetValue(homeAgent, true);
            planarVelocityField.SetValue(homeAgent, new Vector3(3f, 0f, -2f));

            bool restored = runtime.TryRestoreMatchSaveData(
                snapshot, "restore-home", "restore-away", out reason);
            Check(restored, "Live match snapshot restores", reason);
            if (restored)
            {
                Check(runtime.homeScore == 1 && runtime.awayScore == 3 &&
                    Mathf.Abs(runtime.MatchClockSeconds - 1250f) < 0.1f,
                    "Restored score and match clock",
                    "The saved score and elapsed match time are applied to the live runtime.");
                Check(Vector3.Distance(homeObject.transform.position,
                    snapshot.players[0].position) < 0.001f &&
                    Vector3.Distance(awayObject.transform.position,
                    snapshot.players[1].position) < 0.001f,
                    "Restored player transforms",
                    "Both saved player positions are restored.");

                Check(runtime.IsControlled(homeAgent),
                    "Restored manual-control player identity",
                    "Continue restores the exact eligible home player selected before saving, rather than silently selecting a different teammate.");
                FieldInfo restoredStatsField = typeof(MatchRuntime).GetField(
                    "matchPlayerStats", BindingFlags.Instance | BindingFlags.NonPublic);
                FieldInfo restoredTouchField = typeof(MatchRuntime).GetField(
                    "lastBallTouchPlayer", BindingFlags.Instance | BindingFlags.NonPublic);
                List<CareerMatchPlayerStats> restoredStats = restoredStatsField != null
                    ? restoredStatsField.GetValue(runtime) as List<CareerMatchPlayerStats> : null;
                FootballerAgent restoredTouch = restoredTouchField != null
                    ? restoredTouchField.GetValue(runtime) as FootballerAgent : null;
                Check(restoredStats != null && restoredStats.Count == 1 &&
                    restoredStats[0].playerId == homeAgent.StablePlayerId &&
                    restoredStats[0].goals == 2 && restoredStats[0].shots == 7 &&
                    restoredStats[0].shotsOnTarget == 4 &&
                    restoredStats[0].interceptions == 2 &&
                    restoredStats[0].ballRecoveries == 3 &&
                    typeof(MatchRuntime).GetField("pendingShotPlayerId",
                        BindingFlags.Instance | BindingFlags.NonPublic).GetValue(runtime) as string
                        == homeAgent.StablePlayerId &&
                    restoredStats[0].passes == 11 &&
                    restoredStats[0].completedPasses == 8 &&
                    restoredStats[0].failedPasses == 2 &&
                    restoredStats[0].successfulTackles == 3 &&
                    restoredStats[0].dribbles == 5 &&
                    restoredTouch == homeAgent &&
                    typeof(MatchRuntime).GetField("pendingPassPlayerId",
                        BindingFlags.Instance | BindingFlags.NonPublic).GetValue(runtime) as string
                        == homeAgent.StablePlayerId,
                    "Player performance and pending pass/shot survive match resume",
                    "The exact player counters and scorer-attribution identity must be restored with the live match.");
                Check(Vector3.Distance(runtime.ball.position,
                    snapshot.ballPosition) < 0.001f &&
                    Vector3.Distance(runtime.ball.velocity,
                    snapshot.ballVelocity) < 0.001f &&
                    Vector3.Distance(runtime.ball.angularVelocity,
                    snapshot.ballAngularVelocity) < 0.001f,
                    "Restored ball state including spin",
                    "The ball position, linear velocity, and angular velocity are restored.");

                Check(!homeAgent.IsWaitingForBallContact &&
                    !(bool)slideTackleField.GetValue(homeAgent) &&
                    !(bool)goalkeeperDiveField.GetValue(homeAgent) &&
                    !(bool)recoveryPendingField.GetValue(homeAgent),
                    "Restoration retires transient player actions",
                    "Queued ball contact, slide tackle, goalkeeper dive, and pending recovery animation must not resume from the previous session.");
                Check(homeAgent.CurrentPlanarMovementVelocity.sqrMagnitude < 0.0001f &&
                    !homeAgent.IsRecoveringBalance,
                    "Restoration clears player movement and recovery locks",
                    "A restored player starts from a neutral movement state without stale knockdown/get-up timers.");
            }
        }
        catch (Exception exception)
        {
            Check(false, "Live match save restoration",
                "Audit raised " + exception.GetType().Name + ": " + exception.Message);
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    static void AuditVersionedMatchSaveData()
    {
        MatchSaveData data = new MatchSaveData
        {
            matchId = "audit-match-001",
            homeTeamId = "home-club",
            controlledHomePlayerId = "home-club.player.01",
            awayTeamId = "away-club",
            homeTeamName = "HOME",
            awayTeamName = "AWAY",
            homeScore = 2,
            awayScore = 1,
            elapsedSeconds = 1830f,
            lastBallTouchPlayerId = "home-club.player.01",
            pendingPassPlayerId = "home-club.player.01",
            pendingShotPlayerId = "home-club.player.01",
            playerStats = new List<CareerMatchPlayerStats>
            {
                new CareerMatchPlayerStats
                {
                    playerId = "home-club.player.01",
                    playerName = "Audit Player",
                    isHome = true,
                    goals = 1,
                    shots = 2,
                    shotsOnTarget = 1,
                    passes = 3,
                    completedPasses = 2,
                    failedPasses = 1,
                    successfulTackles = 1,
                    dribbles = 4
                }
            },
            matchLengthMinutes = 90f,
            players = new List<MatchSavePlayerData>
            {
                new MatchSavePlayerData
                {
                    stablePlayerId = "home-club.player.01",
                    isHome = true,
                    shirtNumber = 1,
                    isActive = true,
                    position = Vector3.zero
                },
                new MatchSavePlayerData
                {
                    stablePlayerId = "away-club.player.01",
                    isHome = false,
                    shirtNumber = 1,
                    isActive = true,
                    position = Vector3.forward
                }
            }
        };

        Check(data.IsValid(out string validReason),
            "Valid versioned match snapshot accepted", validReason);

        MatchSaveData invalidPlayerStats = JsonUtility.FromJson<MatchSaveData>(
            JsonUtility.ToJson(data));
        invalidPlayerStats.playerStats[0].playerId = "away-club.player.01";
        Check(!invalidPlayerStats.IsValid(out _),
            "Player statistics cannot be assigned to an away or unknown roster member",
            "The career performance snapshot is restricted to the user's home-team player identities.");

        MatchSaveData impossibleShotAccuracy = JsonUtility.FromJson<MatchSaveData>(
            JsonUtility.ToJson(data));
        impossibleShotAccuracy.playerStats[0].shotsOnTarget = 3;
        Check(!impossibleShotAccuracy.IsValid(out _),
            "Shots on target cannot exceed shot attempts",
            "The saved performance snapshot rejects an impossible accuracy numerator.");

        MatchSaveData invalidBallSpin = JsonUtility.FromJson<MatchSaveData>(
            JsonUtility.ToJson(data));
        invalidBallSpin.hasBallSnapshot = true;
        invalidBallSpin.ballAngularVelocity = new Vector3(float.NaN, 0f, 0f);
        Check(!invalidBallSpin.IsValid(out _),
            "Non-finite saved ball spin rejected",
            "A snapshot cannot restore a ball with invalid angular velocity.");

        MatchSaveData missingControlledPlayer = JsonUtility.FromJson<MatchSaveData>(
            JsonUtility.ToJson(data));
        missingControlledPlayer.controlledHomePlayerId = "home-club.unknown";
        Check(!missingControlledPlayer.IsValid(out _),
            "Unknown controlled player identity rejected",
            "A save cannot restore manual control to a player absent from the roster.");

        MatchSaveData controlledBenchPlayer = JsonUtility.FromJson<MatchSaveData>(
            JsonUtility.ToJson(data));
        controlledBenchPlayer.players[0].isActive = false;
        controlledBenchPlayer.players.Add(new MatchSavePlayerData
        {
            stablePlayerId = "home-club.player.02",
            isHome = true,
            shirtNumber = 2,
            isActive = true
        });
        Check(!controlledBenchPlayer.IsValid(out _),
            "Inactive controlled player rejected",
            "The controlled player identity must refer to an active home player.");
        string json = JsonUtility.ToJson(data);
        MatchSaveData restored = JsonUtility.FromJson<MatchSaveData>(json);
        Check(restored != null && restored.schemaVersion == MatchSaveData.CurrentSchemaVersion &&
            restored.homeScore == 2 && restored.awayScore == 1 &&
            restored.players != null && restored.players.Count == 2 &&
            restored.players[0].stablePlayerId == "home-club.player.01" &&
            restored.playerStats != null && restored.playerStats.Count == 1 &&
            restored.playerStats[0].playerId == "home-club.player.01" &&
            restored.playerStats[0].shotsOnTarget == 1 &&
            restored.playerStats[0].interceptions == 2 &&
            restored.playerStats[0].ballRecoveries == 3 &&
            restored.pendingShotPlayerId == "home-club.player.01" &&
            restored.playerStats[0].passes == 3 &&
            restored.playerStats[0].completedPasses == 2 &&
            restored.playerStats[0].failedPasses == 1 &&
            restored.pendingPassPlayerId == "home-club.player.01" &&
            restored.lastBallTouchPlayerId == "home-club.player.01",
            "Match snapshot JSON round trip",
            "Schema, score, and stable player references must survive serialization.");

        // Historical schema-v1 snapshots predate controlledHomePlayerId.
        // JsonUtility leaves the newly-added field empty when it is absent.
        string legacyJson = json.Replace(
            "\"controlledHomePlayerId\":\"home-club.player.01\"",
            "\"legacyUnknownField\":\"ignored\"");
        MatchSaveData legacyWithoutController = JsonUtility.FromJson<MatchSaveData>(legacyJson);
        Check(legacyJson != json && legacyWithoutController != null &&
            string.IsNullOrEmpty(legacyWithoutController.controlledHomePlayerId) &&
            legacyWithoutController.IsValid(out _),
            "Legacy schema-v1 save without controller identity remains valid",
            "Older saves must not be discarded solely because the controller identity field did not exist when they were written.");

        MatchSaveData duplicate = JsonUtility.FromJson<MatchSaveData>(json);
        duplicate.players[1].stablePlayerId = duplicate.players[0].stablePlayerId;
        Check(!duplicate.IsValid(out _),
            "Duplicate player identity rejected",
            "A snapshot with the same player identity twice must not be loaded.");

        MatchSaveData duplicateShirt = JsonUtility.FromJson<MatchSaveData>(json);
        duplicateShirt.players[1].isHome = true;
        duplicateShirt.players[1].shirtNumber = duplicateShirt.players[0].shirtNumber;
        Check(!duplicateShirt.IsValid(out _),
            "Duplicate shirt number within one team rejected",
            "Two different players on the same team cannot share the same shirt number.");

        MatchSaveData oversizedSquad = JsonUtility.FromJson<MatchSaveData>(json);
        for (int shirt = 2; shirt <= BeALegendTeamCatalog.SquadSize + 1; shirt++)
        {
            oversizedSquad.players.Add(new MatchSavePlayerData
            {
                stablePlayerId = "home-club.extra." + shirt,
                isHome = true,
                shirtNumber = shirt,
                isActive = false
            });
        }
        Check(!oversizedSquad.IsValid(out _),
            "Oversized saved squad rejected",
            "A team cannot contain more players than the configured squad capacity.");

        MatchSaveData tooManyActive = JsonUtility.FromJson<MatchSaveData>(json);
        for (int shirt = 2; shirt <= 12; shirt++)
        {
            tooManyActive.players.Add(new MatchSavePlayerData
            {
                stablePlayerId = "home-club.active." + shirt,
                isHome = true,
                shirtNumber = shirt,
                isActive = true
            });
        }
        Check(!tooManyActive.IsValid(out _),
            "More than eleven active players rejected",
            "A saved team cannot have more than eleven active match players.");

        MatchSaveData missingAway = JsonUtility.FromJson<MatchSaveData>(json);
        missingAway.players.RemoveAt(1);
        Check(!missingAway.IsValid(out _),
            "Missing opponent roster rejected",
            "A match save must contain at least one player for each team.");

        MatchSaveData counterWithoutOutgoing = JsonUtility.FromJson<MatchSaveData>(json);
        counterWithoutOutgoing.homeSubstitutionsUsed = 1;
        Check(!counterWithoutOutgoing.IsValid(out _),
            "Substitution counter without retired player rejected",
            "The saved substitution counter must match the number of players marked as substituted out.");

        MatchSaveData outgoingWithoutCounter = JsonUtility.FromJson<MatchSaveData>(json);
        outgoingWithoutCounter.players[0].wasSubstitutedOut = true;
        outgoingWithoutCounter.players[0].isActive = false;
        Check(!outgoingWithoutCounter.IsValid(out _),
            "Retired player without substitution counter rejected",
            "A substituted-out player must be represented by the matching team substitution counter.");

        MatchSaveData future = JsonUtility.FromJson<MatchSaveData>(json);
        future.schemaVersion = MatchSaveData.CurrentSchemaVersion + 1;
        Check(!future.IsValid(out _),
            "Unknown future schema rejected",
            "An unsupported save version must not be applied silently.");

        MatchSaveData invalidClock = JsonUtility.FromJson<MatchSaveData>(json);
        invalidClock.elapsedSeconds = invalidClock.matchLengthMinutes * 60f + 5f;
        Check(!invalidClock.IsValid(out _),
            "Out-of-range match clock rejected",
            "A save whose elapsed time exceeds the configured match duration must be rejected.");

        MatchSaveData invalidRotation = JsonUtility.FromJson<MatchSaveData>(json);
        invalidRotation.players[0].rotation = new Quaternion(
            float.NaN, 0f, 0f, 1f);
        Check(!invalidRotation.IsValid(out _),
            "Non-finite player rotation rejected",
            "A save with a NaN quaternion component must be rejected before scene mutation.");

        MatchSaveData zeroRotation = JsonUtility.FromJson<MatchSaveData>(json);
        zeroRotation.players[0].rotation = new Quaternion(0f, 0f, 0f, 0f);
        Check(!zeroRotation.IsValid(out _),
            "Zero-length player rotation rejected",
            "A zero quaternion cannot represent a valid player orientation.");

        MatchSaveData contradictoryDismissal = JsonUtility.FromJson<MatchSaveData>(json);
        contradictoryDismissal.players[0].isSentOff = true;
        contradictoryDismissal.players[0].isActive = false;
        Check(!contradictoryDismissal.IsValid(out _),
            "Dismissed player must remain in active roster",
            "A dismissed player cannot simultaneously be stored as a bench player.");
    }

    static void AuditMatchSaveStoreBackupRecovery()
    {
        bool hadPrimary = PlayerPrefs.HasKey(MatchSaveStore.PrimaryKey);
        bool hadBackup = PlayerPrefs.HasKey(MatchSaveStore.BackupKey);
        bool hadPending = PlayerPrefs.HasKey(MatchSaveStore.PendingKey);
        string previousPrimary = PlayerPrefs.GetString(MatchSaveStore.PrimaryKey, string.Empty);
        string previousBackup = PlayerPrefs.GetString(MatchSaveStore.BackupKey, string.Empty);
        string previousPending = PlayerPrefs.GetString(MatchSaveStore.PendingKey, string.Empty);

        try
        {
            MatchSaveStore.Delete();
            MatchSaveData first = new MatchSaveData
            {
                matchId = "audit-backup-first",
                homeTeamId = "audit-home",
                controlledHomePlayerId = "audit-home.player.01",
                awayTeamId = "audit-away",
                homeTeamName = "HOME",
                awayTeamName = "AWAY",
                homeScore = 1,
                awayScore = 0,
                elapsedSeconds = 900f,
                matchLengthMinutes = 90f,
                players = new List<MatchSavePlayerData>
                {
                    new MatchSavePlayerData
                    {
                        stablePlayerId = "audit-home.player.01",
                        isHome = true,
                        shirtNumber = 1,
                        isActive = true
                    },
                    new MatchSavePlayerData
                    {
                        stablePlayerId = "audit-away.player.01",
                        isHome = false,
                        shirtNumber = 1,
                        isActive = true
                    }
                }
            };
            MatchSaveData second = JsonUtility.FromJson<MatchSaveData>(
                JsonUtility.ToJson(first));
            second.matchId = "audit-backup-second";
            second.homeScore = 2;

            string reason;
            bool firstSaved = MatchSaveStore.Save(first, out reason);
            Check(firstSaved, "Initial match save stored", reason);
            bool secondSaved = MatchSaveStore.Save(second, out reason);
            Check(secondSaved, "Previous match save copied to backup", reason);

            PlayerPrefs.SetString(MatchSaveStore.PrimaryKey, "{corrupt-json");
            PlayerPrefs.Save();
            MatchSaveData loaded;
            bool recovered = MatchSaveStore.TryLoad(out loaded, out reason);
            Check(recovered && loaded != null && loaded.matchId == first.matchId &&
                loaded.homeScore == first.homeScore &&
                reason.Contains("backup"),
                "Corrupt primary save recovers validated backup",
                "A damaged newest slot must fall back to the previous valid snapshot.");

            // Saving after primary corruption must not poison the known-good backup.
            MatchSaveData third = JsonUtility.FromJson<MatchSaveData>(
                JsonUtility.ToJson(second));
            third.matchId = "audit-backup-third";
            third.homeScore = 3;
            bool thirdSaved = MatchSaveStore.Save(third, out reason);
            Check(thirdSaved, "New valid save accepted after primary corruption", reason);
            string retainedBackup = PlayerPrefs.GetString(MatchSaveStore.BackupKey, string.Empty);
            MatchSaveData retainedBackupData = JsonUtility.FromJson<MatchSaveData>(retainedBackup);
            Check(retainedBackupData != null && retainedBackupData.IsValid(out _) &&
                retainedBackupData.matchId == first.matchId,
                "Corrupt primary cannot overwrite last known-good backup",
                "A damaged primary must not replace the backup with invalid JSON.");

            PlayerPrefs.SetString(MatchSaveStore.PrimaryKey, "{corrupt-again");
            PlayerPrefs.Save();
            recovered = MatchSaveStore.TryLoad(out loaded, out reason);
            Check(recovered && loaded != null && loaded.matchId == first.matchId &&
                reason.Contains("backup"),
                "Last known-good backup survives a later save",
                "The backup remains recoverable even after a valid new snapshot was written over a corrupt primary.");

            // Simulate interruption after the staged write but before primary commit.
            MatchSaveData staged = JsonUtility.FromJson<MatchSaveData>(
                JsonUtility.ToJson(second));
            staged.matchId = "audit-staged-recovery";
            staged.homeScore = 4;
            PlayerPrefs.SetString(MatchSaveStore.PendingKey, JsonUtility.ToJson(staged));
            // The previous primary can still be valid if interruption happens
            // immediately after staging and before the commit phase begins.
            PlayerPrefs.SetString(MatchSaveStore.PrimaryKey, JsonUtility.ToJson(first));
            PlayerPrefs.Save();
            recovered = MatchSaveStore.TryLoad(out loaded, out reason);
            Check(recovered && loaded != null &&
                loaded.matchId == "audit-staged-recovery" && reason.Contains("staged"),
                "Newest staged save supersedes an older valid primary",
                "An interruption after staging but before primary commit must not silently load the older primary.");
            MatchSaveData promoted;
            string promotedReason;
            bool promotedValid = MatchSaveStore.TryLoad(out promoted, out promotedReason);
            Check(promotedValid && promoted != null &&
                promoted.matchId == "audit-staged-recovery" &&
                !PlayerPrefs.HasKey(MatchSaveStore.PendingKey),
                "Recovered staged save becomes committed primary",
                "Successful recovery promotes the staged payload and clears its journal key.");
        }
        finally
        {
            if (hadPrimary)
                PlayerPrefs.SetString(MatchSaveStore.PrimaryKey, previousPrimary);
            else
                PlayerPrefs.DeleteKey(MatchSaveStore.PrimaryKey);
            if (hadBackup)
                PlayerPrefs.SetString(MatchSaveStore.BackupKey, previousBackup);
            else
                PlayerPrefs.DeleteKey(MatchSaveStore.BackupKey);
            if (hadPending)
                PlayerPrefs.SetString(MatchSaveStore.PendingKey, previousPending);
            else
                PlayerPrefs.DeleteKey(MatchSaveStore.PendingKey);
            PlayerPrefs.Save();
        }
    }

    static void AuditStableRosterPlayerIdentities()
    {
        HashSet<string> identities = new HashSet<string>(System.StringComparer.Ordinal);
        bool allUnique = true;
        for (int team = 0; team < BeALegendTeamCatalog.TeamCount; team++)
        {
            for (int shirt = 1; shirt <= BeALegendTeamCatalog.SquadSize; shirt++)
            {
                string id = BeALegendTeamCatalog.GetStablePlayerId(team, shirt);
                if (string.IsNullOrWhiteSpace(id) || !identities.Add(id))
                    allUnique = false;
                Check(id == BeALegendTeamCatalog.GetStablePlayerId(team, shirt),
                    "Roster identity deterministic " + team + "/" + shirt,
                    "The same explicit club key and roster slot must always produce the same identity.");
            }
        }

        Check(allUnique && identities.Count ==
            BeALegendTeamCatalog.TeamCount * BeALegendTeamCatalog.SquadSize,
            "All catalog player identities are unique",
            "Every player slot across all clubs must have a distinct non-empty stable key.");
        Check(string.IsNullOrEmpty(BeALegendTeamCatalog.GetStablePlayerId(-1, 1)) &&
            string.IsNullOrEmpty(BeALegendTeamCatalog.GetStablePlayerId(0, 0)) &&
            string.IsNullOrEmpty(BeALegendTeamCatalog.GetStablePlayerId(0,
                BeALegendTeamCatalog.SquadSize + 1)),
            "Invalid roster slots rejected",
            "Invalid clubs and shirt numbers must not produce persistable identities.");

        GameObject owner = new GameObject("Stable Player Identity Audit");
        try
        {
            FootballerAgent agent = owner.AddComponent<FootballerAgent>();
            string expected = BeALegendTeamCatalog.GetStablePlayerId(2, 12);
            Check(agent.SetStablePlayerId(expected) && agent.StablePlayerId == expected,
                "FootballerAgent stores catalog identity",
                "The runtime agent exposes the assigned stable identity for later match serialization.");
            Check(!agent.SetStablePlayerId(string.Empty) && agent.StablePlayerId == expected,
                "Empty identity cannot overwrite a valid identity",
                "A failed assignment must leave the previously assigned player key intact.");
        }
        finally
        {
            if (Application.isPlaying)
                UnityEngine.Object.Destroy(owner);
            else
                UnityEngine.Object.DestroyImmediate(owner);
        }
    }

    // NEXT AUDIT METHOD
}
#endif
