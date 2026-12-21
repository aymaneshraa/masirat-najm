using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using System.Collections.Generic;
using System;
using UnityEngine.SceneManagement;

public class BeALegendBootstrap : MonoBehaviour
{
    static readonly Dictionary<Color, Material> sharedMaterialCache = new Dictionary<Color, Material>();
    GameObject cachedPlayerPrefab;
    MatchRuntime runtimeMatch;
    GameObject halfTimePanel;
    Text halfTimeScoreText;
    GameObject fullTimePanel;
    Text fullTimeSummaryText;
    bool fullTimePanelShown;
    bool gameBuilt;
    BeALegendMatchAudio matchAudio;
    TouchMatchControls touchControls;
    bool resumeAfterApplicationPause;
    bool applicationPaused;
    bool matchStarted;
    const float MatchAutoSaveIntervalSeconds = 30f;
    float nextMatchAutoSaveAt;
    string activeMatchId;
    string activeHomeTeamId;
    string activeAwayTeamId;

    void OnApplicationPause(bool paused)
    {
        if (paused)
        {
            BeALegendPlayerSettings.SavePendingChanges();

            // Mobile platforms can deliver duplicate pause notifications.
            // Preserve the original running/paused state until the matching
            // resume callback instead of overwriting it on a second pause.
            if (applicationPaused)
                return;

            applicationPaused = true;
            TryAutoSaveActiveMatch();
            resumeAfterApplicationPause = Time.timeScale > 0f;
            if (resumeAfterApplicationPause)
                Time.timeScale = 0f;

            AudioListener.pause = true;
            return;
        }

        if (!applicationPaused)
        {
            AudioListener.pause = Time.timeScale <= 0f;
            return;
        }

        if (resumeAfterApplicationPause)
            Time.timeScale = 1f;
        resumeAfterApplicationPause = false;
        applicationPaused = false;
        AudioListener.pause = Time.timeScale <= 0f;
    }

    bool TryAutoSaveActiveMatch()
    {
        if (!matchStarted || runtimeMatch == null || runtimeMatch.IsMatchEnded ||
            string.IsNullOrWhiteSpace(activeMatchId) ||
            string.IsNullOrWhiteSpace(activeHomeTeamId) ||
            string.IsNullOrWhiteSpace(activeAwayTeamId))
            return false;

        string reason;
        if (!runtimeMatch.TrySaveCurrentMatch(activeMatchId, activeHomeTeamId,
            activeAwayTeamId, out reason))
        {
            Debug.LogWarning("[Be A Legend] Suspend auto-save was skipped: " + reason);
            return false;
        }

        Debug.Log("[Be A Legend] Active match auto-saved before application suspension.");
        return true;
    }

    void OnApplicationQuit()
    {
        TryAutoSaveActiveMatch();
        BeALegendPlayerSettings.SavePendingChanges();
    }

    void Update()
    {
        if (touchControls != null && runtimeMatch != null &&
            touchControls.game != runtimeMatch)
            touchControls.BindToMatch(runtimeMatch);

        if (matchAudio != null && runtimeMatch != null)
            matchAudio.Tick(runtimeMatch);

        if (!applicationPaused && matchStarted && runtimeMatch != null &&
            !runtimeMatch.IsMatchEnded && Time.unscaledTime >= nextMatchAutoSaveAt)
        {
            nextMatchAutoSaveAt = Time.unscaledTime + MatchAutoSaveIntervalSeconds;
            TryAutoSaveActiveMatch();
        }

        if (runtimeMatch == null || halfTimePanel == null)
            return;

        bool shouldShow = runtimeMatch.IsHalfTime;
        if (halfTimePanel.activeSelf != shouldShow)
            halfTimePanel.SetActive(shouldShow);

        if (shouldShow && halfTimeScoreText != null)
            halfTimeScoreText.text = runtimeMatch.homeTeamName + "  " +
                runtimeMatch.homeScore + "  -  " + runtimeMatch.awayScore + "  " +
                runtimeMatch.awayTeamName;

        if (runtimeMatch.IsMatchEnded && fullTimePanel != null && !fullTimePanelShown)
        {
            fullTimePanelShown = true;
            if (fullTimeSummaryText != null)
                fullTimeSummaryText.text = BuildFullTimeSummary(runtimeMatch);
            fullTimePanel.SetActive(true);
            if (touchControls != null) touchControls.enabled = false;
        }
    }

    string BuildFullTimeSummary(MatchRuntime game)
    {
        CareerSaveData career = CareerProgression.Data;
        CareerSeasonFixture completedFixture = null;
        if (!string.IsNullOrWhiteSpace(game.CurrentMatchId))
        {
            if (career.seasonFixtures != null)
                completedFixture = career.seasonFixtures.Find(x =>
                    x != null && x.played && x.matchId == game.CurrentMatchId);
            if (completedFixture == null && career.secondDivisionFixtures != null)
                completedFixture = career.secondDivisionFixtures.Find(x =>
                    x != null && x.played && x.matchId == game.CurrentMatchId);
        }

        bool playerIsAway = completedFixture != null &&
            completedFixture.awayTeamId == career.seasonTeamId;
        bool hasCareerClubFixture = completedFixture != null &&
            (completedFixture.homeTeamId == career.seasonTeamId ||
             completedFixture.awayTeamId == career.seasonTeamId);
        int playerGoals = playerIsAway ? game.awayScore : game.homeScore;
        int opponentGoals = playerIsAway ? game.homeScore : game.awayScore;

        int experienceAward = 100;
        int coinAward = 25;
        string resultLabel;
        if (playerGoals > opponentGoals)
        {
            experienceAward += 100;
            coinAward += 50;
            resultLabel = hasCareerClubFixture ? "YOUR CLUB VICTORY" : "HOME TEAM VICTORY";
        }
        else if (playerGoals == opponentGoals)
        {
            experienceAward += 40;
            coinAward += 20;
            resultLabel = "DRAW";
        }
        else
            resultLabel = hasCareerClubFixture ? "YOUR CLUB DEFEAT" : "AWAY TEAM VICTORY";

        System.Text.StringBuilder summary = new System.Text.StringBuilder();
        summary.AppendLine(game.homeTeamName + "   " + game.homeScore +
            "  -  " + game.awayScore + "   " + game.awayTeamName);
        summary.AppendLine(resultLabel);
        summary.AppendLine();
        summary.AppendLine("MATCH REWARDS");
        summary.AppendLine("APPEARANCE: +100 XP  /  +25 COINS");
        if (playerGoals > opponentGoals)
            summary.AppendLine("WIN BONUS: +100 XP  /  +50 COINS");
        else if (playerGoals == opponentGoals)
            summary.AppendLine("DRAW BONUS: +40 XP  /  +20 COINS");
        else
            summary.AppendLine("NO RESULT BONUS");
        summary.AppendLine("THIS MATCH: +" + experienceAward + " XP  /  +" +
            coinAward + " COINS");
        summary.AppendLine("CAREER TOTAL: LV " + career.level + "  /  " +
            career.experience + " XP  /  " + career.coins + " COINS");
        CareerMatchResult completedMatch = career.recentMatches != null
            ? career.recentMatches.Find(x => x != null && x.matchId == game.CurrentMatchId)
            : null;
        if (completedMatch != null && completedMatch.playerStats != null &&
            completedMatch.playerStats.Count > 0)
        {
            summary.AppendLine();
            summary.AppendLine("YOUR MATCH PERFORMANCE");
            summary.AppendLine("------------------------------");
            foreach (CareerMatchPlayerStats stats in completedMatch.playerStats)
            {
                if (stats == null) continue;
                int resolvedPasses = stats.completedPasses + stats.failedPasses;
                string passAccuracy = resolvedPasses > 0
                    ? (stats.completedPasses * 100f / resolvedPasses).ToString("F0") + "%"
                    : "N/A";
                string shotAccuracy = stats.shots > 0
                    ? (Mathf.Clamp(stats.shotsOnTarget, 0, stats.shots) * 100f /
                        stats.shots).ToString("F0") + "%"
                    : "N/A";
                summary.AppendLine(stats.playerName);
                summary.AppendLine("ATTACK   Goals " + stats.goals +
                    "  |  Shots " + stats.shots + "  |  On target " +
                    stats.shotsOnTarget + "  |  Accuracy " + shotAccuracy);
                summary.AppendLine("BUILD-UP Passes " + stats.passes +
                    "  |  Completed " + stats.completedPasses +
                    "  |  Incomplete " + stats.failedPasses +
                    "  |  Accuracy " + passAccuracy);
                summary.AppendLine("DEFENCE  Tackles " + stats.successfulTackles +
                    "  |  Interceptions " + stats.interceptions +
                    "  |  Recoveries " + stats.ballRecoveries);
                summary.AppendLine("SKILL    Successful dribbles " + stats.dribbles);
                summary.AppendLine("------------------------------");
            }
            summary.AppendLine("Accuracy is based only on resolved attempts. N/A means no valid attempts were recorded.");
            summary.AppendLine("Interceptions require controlled possession after an opponent touch; recoveries are loose-ball wins.");
            summary.AppendLine();
            summary.AppendLine("EVENT-BASED PLAYER RATINGS  /  5.0-10.0");
            int eligiblePlayers;
            CareerMatchPlayerStats bestRated = CareerProgression.GetBestRatedPlayer(
                completedMatch.playerStats, out eligiblePlayers);
            foreach (CareerMatchPlayerStats ratedPlayer in completedMatch.playerStats)
            {
                float rating = CareerProgression.CalculatePerformanceRating(ratedPlayer);
                if (rating < 0f) continue;
                summary.AppendLine(ratedPlayer.playerName + "  " + rating.ToString("F1") + "/10");
            }
            if (eligiblePlayers >= 2 && bestRated != null)
                summary.AppendLine("PLAYER OF THE MATCH: " + bestRated.playerName +
                    "  (" + CareerProgression.CalculatePerformanceRating(bestRated).ToString("F1") + "/10)");
            else
                summary.AppendLine("PLAYER OF THE MATCH: NOT AWARDED — INSUFFICIENT PLAYER PERFORMANCE DATA.");
            summary.AppendLine("Ratings are estimates from recorded events only, not minutes-adjusted official ratings.");
        }
        summary.AppendLine();
        summary.AppendLine(BuildNextFixtureSummary(career));
        return summary.ToString();
    }

    string BuildNextFixtureSummary(CareerSaveData career)
    {
        if (career == null || string.IsNullOrWhiteSpace(career.seasonTeamId))
            return "NEXT FIXTURE: OPEN CAREER HUB TO VIEW YOUR SCHEDULE.";
        if (career.seasonComplete)
            return "NEXT FIXTURE: SEASON COMPLETE. START THE NEXT SEASON FROM THE SEASON TAB.";

        string clubId = career.seasonTeamId;
        bool secondDivision = CareerProgression.IsSecondDivisionTeam(clubId);
        List<CareerSeasonFixture> fixtures = secondDivision
            ? career.secondDivisionFixtures : career.seasonFixtures;
        CareerSeasonFixture next = null;
        if (fixtures != null)
            foreach (CareerSeasonFixture fixture in fixtures)
                if (fixture != null && !fixture.played &&
                    (fixture.homeTeamId == clubId || fixture.awayTeamId == clubId) &&
                    (next == null || fixture.round < next.round))
                    next = fixture;

        string nextLine = next == null
            ? "NEXT FIXTURE: NO UNPLAYED FIXTURE FOUND."
            : "NEXT FIXTURE: ROUND " + next.round.ToString("00") +
                "  " + CareerProgression.GetTeamNameById(next.homeTeamId) +
                " vs " + CareerProgression.GetTeamNameById(next.awayTeamId);
        return nextLine + "\n" + (secondDivision
            ? "DIVISION: SECOND DIVISION  /  10 FIXTURES"
            : "DIVISION: FIRST DIVISION  /  20 FIXTURES");
    }
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    static void Boot()
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        // Android builds now launch the preserved original V143 game through
        // OriginalGameWebViewHost. Do not also spawn the unrelated prototype
        // pitch, capsule teams, or prototype HUD over the original game.
        return;
#else
        if (FindAnyObjectByType<BeALegendBootstrap>() == null)
            new GameObject("BE A LEGEND - Runtime").AddComponent<BeALegendBootstrap>();
#endif
    }

    void Awake()
    {
        Application.targetFrameRate = 60;
        Screen.sleepTimeout = SleepTimeout.NeverSleep;
        BuildGame();
    }

    void OnDestroy()
    {
        foreach (KeyValuePair<Color, Material> entry in sharedMaterialCache)
        {
            Material material = entry.Value;
            if (material == null) continue;
            if (Application.isPlaying) Destroy(material);
            else DestroyImmediate(material);
        }
        sharedMaterialCache.Clear();
    }

    void BuildGame()
    {
        if (gameBuilt) return;
        gameBuilt = true;

        // Keep authored scene roots untouched; every root created by this
        // bootstrap becomes a child so destroying/recreating the runtime
        // cannot leave an orphaned pitch, roster, camera, or HUD behind.
        HashSet<GameObject> rootsBeforeBuild =
            new HashSet<GameObject>(SceneManager.GetActiveScene().GetRootGameObjects());

        BeALegendPlayerSettings.Load();
        cachedPlayerPrefab = Resources.Load<GameObject>("Players/BeALegendPlayer");
        AudioListener.volume = BeALegendPlayerSettings.MasterVolume;
        matchAudio = new GameObject("Be A Legend Match Audio").AddComponent<BeALegendMatchAudio>();

        RenderSettings.ambientLight = new Color(.62f,.66f,.72f);
        var light = new GameObject("Sun").AddComponent<Light>();
        light.type = LightType.Directional; light.intensity = 1.15f;
        light.transform.rotation = Quaternion.Euler(48,-32,0);

        MakeCube("Pitch Base", new Vector3(0,-.15f,0), new Vector3(105,.3f,68), new Color(.08f,.34f,.15f));
        BuildPitchSurface();
        BuildMarkings();
        BuildGoal(-1); BuildGoal(1);

        var stadium = gameObject.AddComponent<BeALegendStadiumPresentation>();
        stadium.Build();

        var ball = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        ball.name="Match Ball"; ball.transform.position=new Vector3(0,.35f,0); ball.transform.localScale=Vector3.one*.35f;
        ball.GetComponent<Renderer>().sharedMaterial=Mat(Color.white);
        var rb=ball.AddComponent<Rigidbody>(); rb.mass=.43f; rb.drag=.52f; rb.angularDrag=.38f;
        rb.collisionDetectionMode=CollisionDetectionMode.ContinuousDynamic;
        ball.AddComponent<BallMarker>();

        var game = gameObject.AddComponent<MatchRuntime>();
        game.matchLengthMinutes = BeALegendPlayerSettings.MatchDurationMinutes;
        runtimeMatch = game;
        var homeTeam = MakeTeam(true);
        var awayTeam = MakeTeam(false);
        var homeBench = MakeBenchTeam(true);
        var awayBench = MakeBenchTeam(false);
        game.Initialize(ball, homeTeam, awayTeam, homeBench, awayBench);

        var cameraObject = new GameObject("Broadcast Camera");
        cameraObject.tag = "MainCamera";
        var cam = cameraObject.AddComponent<Camera>();
        BroadcastCamera broadcastCamera = cameraObject.AddComponent<BroadcastCamera>();
        broadcastCamera.target = ball.transform;
        broadcastCamera.height = BeALegendPlayerSettings.CameraHeight;
        broadcastCamera.sidelineOffset = BeALegendPlayerSettings.CameraSidelineOffset;
        game.SetBroadcastCamera(broadcastCamera);

        BuildUI(game, broadcastCamera, homeTeam, awayTeam, homeBench, awayBench);
        AdoptGeneratedSceneRoots(rootsBeforeBuild);
    }

    void AdoptGeneratedSceneRoots(HashSet<GameObject> rootsBeforeBuild)
    {
        if (rootsBeforeBuild == null) return;
        GameObject[] roots = SceneManager.GetActiveScene().GetRootGameObjects();
        for (int i = 0; i < roots.Length; i++)
        {
            GameObject root = roots[i];
            if (root == null || root == gameObject || rootsBeforeBuild.Contains(root))
                continue;
            root.transform.SetParent(transform, true);
        }
    }

    List<Transform> MakeTeam(bool home)
    {
        var list=new List<Transform>();
        Color c=home?new Color(.08f,.25f,.85f):new Color(.86f,.12f,.12f);
        for(int i=0;i<11;i++)
        {
            int row=i==0?0:(i<=4?1:(i<=7?2:3));
            int col=i==0?0:(i<=4?i-2:(i<=7?i-5:i-8));
            float z=(col-1.5f)*10f;
            float x=home?-28+row*17:28-row*17;
            if(i==0) { x=home?-46:46; z=0; }
            GameObject p;
            if (cachedPlayerPrefab != null)
            {
                p = Instantiate(cachedPlayerPrefab);
                p.name = (home ? "Home " : "Away ") + (i + 1);
                p.transform.position = new Vector3(x, .9f, z);
                p.transform.rotation = Quaternion.identity;
                p.transform.localScale = Vector3.one;
                foreach (Renderer visual in p.GetComponentsInChildren<Renderer>(true))
                {
                    if (visual is SkinnedMeshRenderer) continue;
                    if (visual.sharedMaterial == null) visual.sharedMaterial = Mat(c);
                }
            }
            else
            {
                p = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                p.name = (home ? "Home " : "Away ") + (i + 1);
                p.transform.position = new Vector3(x, .9f, z);
                p.transform.localScale = new Vector3(.72f, .9f, .72f);
                p.GetComponent<Renderer>().sharedMaterial = Mat(c);
            }
            Rigidbody body = p.GetComponent<Rigidbody>();
            if (body == null) body = p.AddComponent<Rigidbody>();
            body.isKinematic = true;
            FootballerAgent ctl = p.GetComponent<FootballerAgent>();
            if (ctl == null) ctl = p.AddComponent<FootballerAgent>();
            ctl.home = home;
            ctl.number = i + 1;
            ctl.displayName = (home ? "Home Player " : "Away Player ") + (i + 1).ToString("00");
            ctl.isCaptain = i == (home ? 9 : 8);
            ctl.CaptureFormationPosition();
            list.Add(p.transform);
        }
        return list;
    }

    List<Transform> MakeBenchTeam(bool home)
    {
        var list = new List<Transform>();
        Color kit = home ? new Color(.08f,.25f,.85f) : new Color(.86f,.12f,.12f);
        for (int i = 0; i < 5; i++)
        {
            int shirtNumber = 12 + i;
            GameObject player;
            if (cachedPlayerPrefab != null)
            {
                player = Instantiate(cachedPlayerPrefab);
                player.name = (home ? "Home Substitute " : "Away Substitute ") + shirtNumber;
                player.transform.position = new Vector3(home ? -58f : 58f, .9f, -12f + i * 6f);
                player.transform.rotation = Quaternion.identity;
                player.transform.localScale = Vector3.one;
                foreach (Renderer visual in player.GetComponentsInChildren<Renderer>(true))
                {
                    if (visual is SkinnedMeshRenderer) continue;
                    if (visual.sharedMaterial == null) visual.sharedMaterial = Mat(kit);
                }
            }
            else
            {
                player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
                player.name = (home ? "Home Substitute " : "Away Substitute ") + shirtNumber;
                player.transform.position = new Vector3(home ? -58f : 58f, .9f, -12f + i * 6f);
                player.transform.localScale = new Vector3(.72f, .9f, .72f);
                player.GetComponent<Renderer>().sharedMaterial = Mat(kit);
            }

            Rigidbody body = player.GetComponent<Rigidbody>();
            if (body == null) body = player.AddComponent<Rigidbody>();
            body.isKinematic = true;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent == null) agent = player.AddComponent<FootballerAgent>();
            agent.home = home;
            agent.number = shirtNumber;
            agent.displayName = (home ? "Home Substitute " : "Away Substitute ") + shirtNumber;
            agent.isCaptain = false;
            agent.CaptureFormationPosition();
            player.SetActive(false);
            list.Add(player.transform);
        }
        return list;
    }

    void BuildMarkings()
    {
        Line("Touchline North",new Vector3(-52.5f,.02f,-34),new Vector3(52.5f,.02f,-34));
        Line("Touchline South",new Vector3(-52.5f,.02f,34),new Vector3(52.5f,.02f,34));
        Line("Goal line A",new Vector3(-52.5f,.02f,-34),new Vector3(-52.5f,.02f,34));
        Line("Goal line B",new Vector3(52.5f,.02f,-34),new Vector3(52.5f,.02f,34));
        Line("Halfway",new Vector3(0,.025f,-34),new Vector3(0,.025f,34));
        Circle(new Vector3(0,.03f,0),9.15f);
        BoxLine(-52.5f,-20.16f,16.5f,40); BoxLine(52.5f,-20.16f,16.5f,40);
        BoxLine(-52.5f,-9.16f,5.5f,18.32f); BoxLine(52.5f,-9.16f,5.5f,18.32f);
        BuildCornerArcs();
        BuildPenaltySpotsAndD();
        BuildCornerFlags();
    }
    void BuildPitchSurface()
    {
        // Alternating grass bands are thin mesh primitives just above the pitch base.
        Color[] greens =
        {
            new Color(0.075f, 0.31f, 0.13f),
            new Color(0.09f, 0.36f, 0.16f)
        };
        const int bands = 14;
        float bandWidth = 68f / bands;
        for (int i = 0; i < bands; i++)
        {
            var strip = GameObject.CreatePrimitive(PrimitiveType.Cube);
            strip.name = "Mowed Grass Band " + (i + 1);
            strip.transform.position = new Vector3(0f, 0.008f, -34f + bandWidth * (i + 0.5f));
            strip.transform.localScale = new Vector3(104.8f, 0.012f, bandWidth + 0.015f);
            strip.GetComponent<Renderer>().sharedMaterial = Mat(greens[i % 2]);
            Destroy(strip.GetComponent<Collider>());
        }
    }

    void BuildPenaltySpotsAndD()
    {
        MakeFlatDisc("Center Spot", new Vector3(0f, 0.035f, 0f), 0.16f);
        MakeFlatDisc("Penalty Spot Home", new Vector3(-41.5f, 0.035f, 0f), 0.14f);
        MakeFlatDisc("Penalty Spot Away", new Vector3(41.5f, 0.035f, 0f), 0.14f);
        BuildPenaltyArc(-1);
        BuildPenaltyArc(1);
    }

    void BuildPenaltyArc(int side)
    {
        var arcObject = new GameObject("Penalty D Arc " + side);
        var line = arcObject.AddComponent<LineRenderer>();
        line.useWorldSpace = true;
        line.positionCount = 33;
        line.startWidth = 0.11f;
        line.endWidth = 0.11f;
        line.sharedMaterial = Mat(Color.white);
        // The D is the outside portion of a 9.15m radius circle around the spot.
        float centerX = side * 41.5f;
        for (int i = 0; i <= 32; i++)
        {
            float angle = Mathf.Lerp(-0.92f, 0.92f, i / 32f);
            float x = centerX - side * 9.15f * Mathf.Cos(angle);
            float z = 9.15f * Mathf.Sin(angle);
            line.SetPosition(i, new Vector3(x, 0.04f, z));
        }
    }

    void BuildCornerFlags()
    {
        for (int xSide = -1; xSide <= 1; xSide += 2)
        {
            for (int zSide = -1; zSide <= 1; zSide += 2)
            {
                Vector3 basePoint = new Vector3(xSide * 52.5f, 0f, zSide * 34f);
                var pole = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                pole.name = "Corner Flag Pole";
                pole.transform.position = basePoint + Vector3.up * 0.85f;
                pole.transform.localScale = new Vector3(0.035f, 0.85f, 0.035f);
                pole.GetComponent<Renderer>().sharedMaterial = Mat(Color.white);
                Destroy(pole.GetComponent<Collider>());

                var flag = GameObject.CreatePrimitive(PrimitiveType.Cube);
                flag.name = "Corner Flag Cloth";
                flag.transform.position = basePoint + new Vector3(xSide * 0.22f, 1.48f, 0f);
                flag.transform.localScale = new Vector3(0.44f, 0.25f, 0.035f);
                flag.GetComponent<Renderer>().sharedMaterial = Mat(new Color(0.9f, 0.12f, 0.08f));
                Destroy(flag.GetComponent<Collider>());
            }
        }
    }

    void MakeFlatDisc(string objectName, Vector3 position, float radius)
    {
        var disc = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        disc.name = objectName;
        disc.transform.position = position;
        disc.transform.localScale = new Vector3(radius * 2f, 0.006f, radius * 2f);
        disc.GetComponent<Renderer>().sharedMaterial = Mat(Color.white);
        Destroy(disc.GetComponent<Collider>());
    }

    void BuildCornerArcs()
    {
        const int segments = 16;
        const float radius = 0.95f;
        for (int xSign = -1; xSign <= 1; xSign += 2)
        {
            for (int zSign = -1; zSign <= 1; zSign += 2)
            {
                var arc = new GameObject("Corner Arc " + xSign + " " + zSign);
                var line = arc.AddComponent<LineRenderer>();
                line.useWorldSpace = true;
                line.loop = false;
                line.positionCount = segments + 1;
                line.startWidth = 0.10f;
                line.endWidth = 0.10f;
                line.sharedMaterial = Mat(Color.white);
                for (int i = 0; i <= segments; i++)
                {
                    float angle = (Mathf.PI * 0.5f) * i / segments;
                    Vector3 point = new Vector3(
                        xSign * 52.5f - xSign * Mathf.Cos(angle) * radius,
                        0.035f,
                        zSign * 34f - zSign * Mathf.Sin(angle) * radius);
                    line.SetPosition(i, point);
                }
            }
        }
    }
    void BoxLine(float x,float z,float dx,float dz)
    {
        float sign=x<0?1:-1;
        Line("Penalty box side",new Vector3(x+sign*dx,.03f,z),new Vector3(x+sign*dx,.03f,z+dz));
        Line("Penalty box end",new Vector3(x,.03f,z+dz),new Vector3(x+sign*dx,.03f,z+dz));
        Line("Penalty box goal-line edge",new Vector3(x,.03f,z),new Vector3(x+sign*dx,.03f,z));
    }
    void Circle(Vector3 center,float r)
    {
        var go=new GameObject("Center Circle"); var lr=go.AddComponent<LineRenderer>();
        lr.useWorldSpace=true; lr.loop=true; lr.positionCount=64; lr.startWidth=.12f; lr.endWidth=.12f;
        lr.sharedMaterial=Mat(Color.white);
        for(int i=0;i<64;i++){float a=i*Mathf.PI*2/64;lr.SetPosition(i,center+new Vector3(Mathf.Cos(a)*r,0,Mathf.Sin(a)*r));}
    }
    void Line(string n,Vector3 a,Vector3 b)
    {
        var go=new GameObject(n); var lr=go.AddComponent<LineRenderer>();
        lr.positionCount=2;lr.SetPosition(0,a);lr.SetPosition(1,b);lr.startWidth=.12f;lr.endWidth=.12f;lr.sharedMaterial=Mat(Color.white);
    }
    void BuildGoal(int side)
    {
        float x=side*52.5f;
        MakeCube("Goal Crossbar",new Vector3(x,2.44f,0),new Vector3(.18f,.18f,7.32f),Color.white);
        MakeCube("Goal Post L",new Vector3(x,1.22f,-3.66f),new Vector3(.18f,2.44f,.18f),Color.white);
        MakeCube("Goal Post R",new Vector3(x,1.22f,3.66f),new Vector3(.18f,2.44f,.18f),Color.white);
        var trigger=MakeCube("Goal Trigger "+side,new Vector3(x+side*.65f,1.2f,0),new Vector3(3.1f,2.4f,7.2f),new Color(1,1,1,.05f));
        trigger.GetComponent<BoxCollider>().isTrigger=true;
        trigger.AddComponent<GoalTrigger>().homeGoal=side<0;
    }
    GameObject MakeCube(string n,Vector3 pos,Vector3 scale,Color color)
    {
        var g=GameObject.CreatePrimitive(PrimitiveType.Cube);g.name=n;g.transform.position=pos;g.transform.localScale=scale;g.GetComponent<Renderer>().sharedMaterial=Mat(color);return g;
    }
    Material Mat(Color c)
    {
        Material cached;
        if (sharedMaterialCache.TryGetValue(c, out cached) && cached != null)
            return cached;

        // Select a shader that belongs to the active render pipeline. Asking
        // for URP/Lit in a Built-in project can return a missing shader in an
        // Android player, which renders every runtime mesh bright magenta.
        bool usesScriptablePipeline =
            UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline != null;
        Shader shader = usesScriptablePipeline
            ? Shader.Find("Universal Render Pipeline/Lit")
            : Shader.Find("Standard");
        if (shader == null) shader = Shader.Find("Unlit/Color");
        if (shader == null)
            shader = usesScriptablePipeline ? Shader.Find("Standard") :
                Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null)
        {
            Debug.LogError("[Be A Legend] No compatible shader is available for runtime materials.", this);
            return null;
        }

        Material material = new Material(shader) { color = c };
        sharedMaterialCache[c] = material;
        return material;
    }
    void BuildUI(MatchRuntime game, BroadcastCamera broadcastCamera, List<Transform> homeTeam, List<Transform> awayTeam,
        List<Transform> homeBench, List<Transform> awayBench)
    {
        var canvasGO=new GameObject("Match HUD",typeof(Canvas),typeof(CanvasScaler),typeof(GraphicRaycaster));
        var canvas=canvasGO.GetComponent<Canvas>();canvas.renderMode=RenderMode.ScreenSpaceOverlay;
        var scaler=canvasGO.GetComponent<CanvasScaler>();scaler.uiScaleMode=CanvasScaler.ScaleMode.ScaleWithScreenSize;scaler.referenceResolution=new Vector2(1920,1080);
        if(FindAnyObjectByType<EventSystem>()==null)new GameObject("EventSystem",typeof(EventSystem),typeof(StandaloneInputModule));
        var panel=new GameObject("Score Panel",typeof(Image));panel.transform.SetParent(canvas.transform,false);
        var rect=panel.GetComponent<RectTransform>();rect.anchorMin=new Vector2(.35f,.9f);rect.anchorMax=new Vector2(.65f,.99f);rect.offsetMin=rect.offsetMax=Vector2.zero;
        panel.GetComponent<Image>().color=new Color(.02f,.05f,.08f,.82f);
        var txt=new GameObject("Score",typeof(Text));txt.transform.SetParent(panel.transform,false);
        var tr=txt.GetComponent<RectTransform>();tr.anchorMin=Vector2.zero;tr.anchorMax=Vector2.one;tr.offsetMin=tr.offsetMax=Vector2.zero;
        var text=txt.GetComponent<Text>();text.font=Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");text.alignment=TextAnchor.MiddleCenter;text.fontSize=34;text.color=Color.white;
        game.scoreText=text;
        var careerGO=new GameObject("Career Stats",typeof(Text));careerGO.transform.SetParent(canvas.transform,false);
        var careerRect=careerGO.GetComponent<RectTransform>();careerRect.anchorMin=new Vector2(.015f,.91f);careerRect.anchorMax=new Vector2(.34f,.985f);careerRect.offsetMin=careerRect.offsetMax=Vector2.zero;
        var careerLabel=careerGO.GetComponent<Text>();careerLabel.font=Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");careerLabel.alignment=TextAnchor.MiddleLeft;careerLabel.fontSize=20;careerLabel.color=Color.white;careerLabel.horizontalOverflow=HorizontalWrapMode.Wrap;game.careerText=careerLabel;
        touchControls = new GameObject("Touch Controls").AddComponent<TouchMatchControls>();
        touchControls.BindToMatch(game);
        touchControls.transform.SetParent(canvas.transform, false);
        touchControls.enabled = false;

        halfTimePanel = new GameObject("Half Time Overlay", typeof(Image));
        halfTimePanel.transform.SetParent(canvas.transform, false);
        var halfTimeRect = halfTimePanel.GetComponent<RectTransform>();
        halfTimeRect.anchorMin = new Vector2(.20f,.28f);
        halfTimeRect.anchorMax = new Vector2(.80f,.72f);
        halfTimeRect.offsetMin = halfTimeRect.offsetMax = Vector2.zero;
        halfTimePanel.GetComponent<Image>().color = new Color(.015f,.035f,.06f,.97f);
        var halfTimeTitle = CreateMenuText(halfTimePanel.transform, "HALF TIME",
            new Vector2(.08f,.62f), new Vector2(.92f,.90f), 46);
        halfTimeTitle.fontStyle = FontStyle.Bold;
        halfTimeScoreText = CreateMenuText(halfTimePanel.transform, "",
            new Vector2(.08f,.36f), new Vector2(.92f,.62f), 30);
        halfTimeScoreText.alignment = TextAnchor.MiddleCenter;
        var secondHalfButton = CreateMenuButton(halfTimePanel.transform, "START SECOND HALF",
            new Vector2(.22f,.08f), new Vector2(.78f,.34f));
        secondHalfButton.onClick.AddListener(() => {
            if (game.StartSecondHalf())
                halfTimePanel.SetActive(false);
        });
        halfTimePanel.SetActive(false);

        // Main menu and pause overlay are built at runtime so the project remains
        // playable without requiring a hand-authored scene or prefab hierarchy.
        var menu = new GameObject("Main Menu Overlay", typeof(Image));
        menu.transform.SetParent(canvas.transform, false);
        var menuRect = menu.GetComponent<RectTransform>();
        menuRect.anchorMin = Vector2.zero; menuRect.anchorMax = Vector2.one;
        menuRect.offsetMin = menuRect.offsetMax = Vector2.zero;
        menu.GetComponent<Image>().color = new Color(.015f, .035f, .06f, .94f);

        var titleObject = new GameObject("Game Title", typeof(Text));
        titleObject.transform.SetParent(menu.transform, false);
        var titleRect = titleObject.GetComponent<RectTransform>();
        titleRect.anchorMin = new Vector2(.12f, .60f); titleRect.anchorMax = new Vector2(.88f, .86f);
        titleRect.offsetMin = titleRect.offsetMax = Vector2.zero;
        var title = titleObject.GetComponent<Text>();
        title.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        title.text = "BE A LEGEND"; title.fontSize = 64; title.fontStyle = FontStyle.Bold;
        title.alignment = TextAnchor.MiddleCenter; title.color = Color.white;

        var subtitleObject = new GameObject("Game Subtitle", typeof(Text));
        subtitleObject.transform.SetParent(menu.transform, false);
        var subtitleRect = subtitleObject.GetComponent<RectTransform>();
        subtitleRect.anchorMin = new Vector2(.15f, .49f); subtitleRect.anchorMax = new Vector2(.85f, .61f);
        subtitleRect.offsetMin = subtitleRect.offsetMax = Vector2.zero;
        var subtitle = subtitleObject.GetComponent<Text>();
        subtitle.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        subtitle.text = "THE ROAD TO FOOTBALL LEGEND"; subtitle.fontSize = 24;
        subtitle.alignment = TextAnchor.MiddleCenter; subtitle.color = new Color(.72f,.82f,.92f);

        string[] teamNames = new string[BeALegendTeamCatalog.MatchTeamCount];
        Color[] teamColors = new Color[BeALegendTeamCatalog.MatchTeamCount];
        for (int teamIndex = 0; teamIndex < BeALegendTeamCatalog.MatchTeamCount; teamIndex++)
        {
            teamNames[teamIndex] = BeALegendTeamCatalog.GetMatchTeamName(teamIndex);
            teamColors[teamIndex] = BeALegendTeamCatalog.GetMatchTeamColor(teamIndex);
        }
        int homeChoice = BeALegendPlayerSettings.SelectedHomeTeam;
        int awayChoice = BeALegendPlayerSettings.SelectedAwayTeam;
        var homeTeamLabel = CreateMenuText(menu.transform, "HOME: " + teamNames[homeChoice],
            new Vector2(.12f,.49f), new Vector2(.48f,.57f), 22);
        var awayTeamLabel = CreateMenuText(menu.transform, "AWAY: " + teamNames[awayChoice],
            new Vector2(.52f,.49f), new Vector2(.88f,.57f), 22);
        var homeCycle = CreateMenuButton(menu.transform, "CHANGE HOME", new Vector2(.15f,.42f), new Vector2(.43f,.49f));
        var awayCycle = CreateMenuButton(menu.transform, "CHANGE AWAY", new Vector2(.57f,.42f), new Vector2(.85f,.49f));

        string[] formationNames = new string[BeALegendTeamCatalog.FormationCount];
        for (int formationIndex = 0; formationIndex < formationNames.Length; formationIndex++)
            formationNames[formationIndex] = BeALegendTeamCatalog.GetFormationName(formationIndex);
        int homeFormation = BeALegendPlayerSettings.HomeFormation;
        int awayFormation = BeALegendPlayerSettings.AwayFormation;
        var homeFormationLabel = CreateMenuText(menu.transform, "HOME FORMATION: " + formationNames[homeFormation],
            new Vector2(.08f,.345f), new Vector2(.48f,.405f), 19);
        var awayFormationLabel = CreateMenuText(menu.transform, "AWAY FORMATION: " + formationNames[awayFormation],
            new Vector2(.52f,.345f), new Vector2(.92f,.405f), 19);
        var homeFormationButton = CreateMenuButton(menu.transform, "CHANGE HOME SHAPE",
            new Vector2(.12f,.285f), new Vector2(.46f,.345f));
        var awayFormationButton = CreateMenuButton(menu.transform, "CHANGE AWAY SHAPE",
            new Vector2(.54f,.285f), new Vector2(.88f,.345f));
        homeFormationButton.onClick.AddListener(() => {
            homeFormation = (homeFormation + 1) % formationNames.Length;
            homeFormationLabel.text = "HOME FORMATION: " + formationNames[homeFormation];
            BeALegendPlayerSettings.SetFormations(homeFormation, awayFormation);
            ApplyTeamFormation(homeTeam, homeFormation, true);
            ApplyCareerTacticalRoles(homeTeam, BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice), homeFormation, true);
            game.RefreshKickoffFormationPositions();
        });
        awayFormationButton.onClick.AddListener(() => {
            awayFormation = (awayFormation + 1) % formationNames.Length;
            awayFormationLabel.text = "AWAY FORMATION: " + formationNames[awayFormation];
            BeALegendPlayerSettings.SetFormations(homeFormation, awayFormation);
            ApplyTeamFormation(awayTeam, awayFormation, false);
            game.RefreshKickoffFormationPositions();
        });
        ApplyTeamFormation(homeTeam, homeFormation, true);
        ApplyTeamFormation(awayTeam, awayFormation, false);
        game.RefreshKickoffFormationPositions();
        Action<bool> refreshTeams = isHome => {
            if (isHome) {
                string homeClubId = BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
                homeTeamLabel.text = "HOME: " + teamNames[homeChoice] +
                    (CareerProgression.IsSecondDivisionTeam(homeClubId) ? "  [D2]" : "  [D1]");
                ApplyTeamKit(homeTeam, teamColors[homeChoice]);
                ApplyTeamKit(homeBench, teamColors[homeChoice]);
                ApplyTeamIdentity(homeTeam, homeBench, homeChoice, true);
                ApplyCareerTacticalRoles(homeTeam, homeClubId, homeFormation, true);
                game.homeTeamName = teamNames[homeChoice];
            } else {
                string awayClubId = BeALegendTeamCatalog.GetMatchTeamStableId(awayChoice);
                awayTeamLabel.text = "AWAY: " + teamNames[awayChoice] +
                    (CareerProgression.IsSecondDivisionTeam(awayClubId) ? "  [D2]" : "  [D1]");
                ApplyTeamKit(awayTeam, teamColors[awayChoice]);
                ApplyTeamKit(awayBench, teamColors[awayChoice]);
                ApplyTeamIdentity(awayTeam, awayBench, awayChoice, false);
                game.awayTeamName = teamNames[awayChoice];
            }
        };
        homeCycle.onClick.AddListener(() => {
            homeChoice = BeALegendTeamCatalog.GetNextDistinctMatchTeamIndex(homeChoice, awayChoice, 1);
            BeALegendPlayerSettings.SetSelectedTeams(homeChoice, awayChoice);
            refreshTeams(true);
        });
        awayCycle.onClick.AddListener(() => {
            awayChoice = BeALegendTeamCatalog.GetNextDistinctMatchTeamIndex(awayChoice, homeChoice, 1);
            BeALegendPlayerSettings.SetSelectedTeams(homeChoice, awayChoice);
            refreshTeams(false);
        });
        refreshTeams(true); refreshTeams(false);

        // Career hub: a real in-game navigation surface backed by the current
        // roster/team data, not a collection of disconnected placeholder buttons.
        var careerButton = CreateMenuButton(menu.transform, "CAREER HUB",
            new Vector2(.08f,.20f), new Vector2(.30f,.27f));
        var careerPanel = new GameObject("Career Hub Panel", typeof(Image));
        careerPanel.transform.SetParent(menu.transform, false);
        var careerPanelRect = careerPanel.GetComponent<RectTransform>();
        careerPanelRect.anchorMin = new Vector2(.08f,.07f);
        careerPanelRect.anchorMax = new Vector2(.92f,.93f);
        careerPanelRect.offsetMin = careerPanelRect.offsetMax = Vector2.zero;
        careerPanel.GetComponent<Image>().color = new Color(.012f,.032f,.055f,.995f);
        CreateMenuText(careerPanel.transform, "BE A LEGEND  /  CAREER HUB",
            new Vector2(.05f,.87f), new Vector2(.95f,.97f), 30).fontStyle = FontStyle.Bold;
        var careerPageTitle = CreateMenuText(careerPanel.transform, "CAREER OVERVIEW",
            new Vector2(.08f,.76f), new Vector2(.92f,.85f), 24);
        careerPageTitle.fontStyle = FontStyle.Bold;
        var careerPageBody = CreateMenuText(careerPanel.transform, "",
            new Vector2(.06f,.25f), new Vector2(.53f,.74f), 13);
        careerPageBody.alignment = TextAnchor.UpperLeft;
        careerPageBody.horizontalOverflow = HorizontalWrapMode.Wrap;
        careerPageBody.verticalOverflow = VerticalWrapMode.Overflow;

        var formationMapPanel = new GameObject("Career Formation Map", typeof(Image));
        formationMapPanel.transform.SetParent(careerPanel.transform, false);
        RectTransform formationMapRect = formationMapPanel.GetComponent<RectTransform>();
        formationMapRect.anchorMin = new Vector2(.56f,.26f);
        formationMapRect.anchorMax = new Vector2(.94f,.74f);
        formationMapRect.offsetMin = formationMapRect.offsetMax = Vector2.zero;
        Image formationMapImage = formationMapPanel.GetComponent<Image>();
        formationMapImage.color = new Color(.035f,.25f,.13f,.98f);
        Text mapTitle = CreateMenuText(formationMapPanel.transform, "TACTICAL PITCH",
            new Vector2(.05f,.91f), new Vector2(.95f,.99f), 13);
        mapTitle.alignment = TextAnchor.MiddleCenter;
        GameObject pitchOutline = new GameObject("Pitch Outline", typeof(Image));
        pitchOutline.transform.SetParent(formationMapPanel.transform, false);
        RectTransform pitchOutlineRect = pitchOutline.GetComponent<RectTransform>();
        pitchOutlineRect.anchorMin = new Vector2(.08f,.08f);
        pitchOutlineRect.anchorMax = new Vector2(.92f,.90f);
        pitchOutlineRect.offsetMin = pitchOutlineRect.offsetMax = Vector2.zero;
        pitchOutline.GetComponent<Image>().color = new Color(.75f,.9f,.78f,.25f);
        Button[] formationPlayerButtons = new Button[11];
        Button formationNudgeLeft = CreateMenuButton(formationMapPanel.transform, "LEFT",
            new Vector2(.02f,.005f), new Vector2(.25f,.075f));
        Button formationNudgeDown = CreateMenuButton(formationMapPanel.transform, "DOWN",
            new Vector2(.27f,.005f), new Vector2(.49f,.075f));
        Button formationNudgeUp = CreateMenuButton(formationMapPanel.transform, "UP",
            new Vector2(.51f,.005f), new Vector2(.73f,.075f));
        Button formationNudgeRight = CreateMenuButton(formationMapPanel.transform, "RIGHT",
            new Vector2(.75f,.005f), new Vector2(.98f,.075f));
        formationNudgeLeft.GetComponentInChildren<Text>().fontSize = 11;
        formationNudgeDown.GetComponentInChildren<Text>().fontSize = 11;
        formationNudgeUp.GetComponentInChildren<Text>().fontSize = 11;
        formationNudgeRight.GetComponentInChildren<Text>().fontSize = 11;
        for (int mapIndex = 0; mapIndex < formationPlayerButtons.Length; mapIndex++)
        {
            Button mapButton = CreateMenuButton(formationMapPanel.transform,
                (mapIndex + 1).ToString("00"),
                new Vector2(.45f,.45f), new Vector2(.55f,.55f));
            Text mapLabel = mapButton.GetComponentInChildren<Text>();
            if (mapLabel != null) mapLabel.fontSize = 13;
            formationPlayerButtons[mapIndex] = mapButton;
        }
        CareerSeasonFixture selectedSeasonFixture = null;
        var playSeasonFixtureButton = CreateMenuButton(careerPanel.transform,
            "PLAY NEXT FIXTURE", new Vector2(.59f,.48f), new Vector2(.91f,.57f));
        playSeasonFixtureButton.gameObject.SetActive(false);
        var startNewSeasonButton = CreateMenuButton(careerPanel.transform,
            "START NEW SEASON", new Vector2(.59f,.37f), new Vector2(.91f,.46f));
        startNewSeasonButton.gameObject.SetActive(false);
        startNewSeasonButton.onClick.AddListener(() => {
            CareerSaveData currentCareer = CareerProgression.Data;
            string selectedClubId = !string.IsNullOrWhiteSpace(currentCareer.seasonTeamId)
                ? currentCareer.seasonTeamId
                : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            if (!CareerProgression.StartNewSeason(selectedClubId)) return;
            CareerSaveData restartedSeason = CareerProgression.Data;
            refreshTeams(true);
            refreshTeams(false);
            selectedSeasonFixture = restartedSeason.seasonFixtures.Find(f =>
                f != null && !f.played &&
                (f.homeTeamId == selectedClubId || f.awayTeamId == selectedClubId));
            if (selectedSeasonFixture == null)
                selectedSeasonFixture = restartedSeason.secondDivisionFixtures.Find(f =>
                    f != null && !f.played &&
                    (f.homeTeamId == selectedClubId || f.awayTeamId == selectedClubId));
            startNewSeasonButton.gameObject.SetActive(false);
            playSeasonFixtureButton.gameObject.SetActive(selectedSeasonFixture != null);
            if (selectedSeasonFixture != null)
                playSeasonFixtureButton.GetComponentInChildren<Text>().text =
                    "PLAY R" + selectedSeasonFixture.round.ToString("00") +
                    "  " + CareerProgression.GetTeamNameById(selectedSeasonFixture.homeTeamId) +
                    " vs " + CareerProgression.GetTeamNameById(selectedSeasonFixture.awayTeamId);
            careerPageTitle.text = "NEW SEASON STARTED";
            careerPageBody.text = "SEASON " + restartedSeason.seasonNumber +
                " IS READY. PLAY YOUR NEXT FIXTURE TO BEGIN ROUND 1.";
        });
        playSeasonFixtureButton.onClick.AddListener(() => {
            if (selectedSeasonFixture == null || selectedSeasonFixture.played)
                return;
            int fixtureHomeIndex = -1, fixtureAwayIndex = -1;
            for (int i = 0; i < BeALegendTeamCatalog.MatchTeamCount; i++) {
                string id = BeALegendTeamCatalog.GetMatchTeamStableId(i);
                if (id == selectedSeasonFixture.homeTeamId) fixtureHomeIndex = i;
                if (id == selectedSeasonFixture.awayTeamId) fixtureAwayIndex = i;
            }
            if (!BeALegendTeamCatalog.AreDistinctMatchTeams(fixtureHomeIndex, fixtureAwayIndex))
                return;
            homeChoice = fixtureHomeIndex;
            awayChoice = fixtureAwayIndex;
            BeALegendPlayerSettings.SetSelectedTeams(homeChoice, awayChoice);
            refreshTeams(true);
            refreshTeams(false);
            careerPanel.SetActive(false);
            subtitle.text = "ROUND " + selectedSeasonFixture.round +
                " SELECTED: PRESS KICK OFF TO PLAY.";
        });

        Action showPlayerProfile = null;
        var advanceScoutingButton = CreateMenuButton(careerPanel.transform,
            "SCOUT NEXT TARGET", new Vector2(.59f,.14f), new Vector2(.91f,.22f));
        advanceScoutingButton.gameObject.SetActive(false);
        var createTransferOfferButton = CreateMenuButton(careerPanel.transform,
            "MAKE OFFER", new Vector2(.04f,.14f), new Vector2(.34f,.22f));
        var acceptTransferOfferButton = CreateMenuButton(careerPanel.transform,
            "ACCEPT", new Vector2(.36f,.14f), new Vector2(.63f,.22f));
        var rejectTransferOfferButton = CreateMenuButton(careerPanel.transform,
            "REJECT", new Vector2(.65f,.14f), new Vector2(.95f,.22f));
        var previousSquadSwapButton = CreateMenuButton(careerPanel.transform,
            "PREV SLOT", new Vector2(.04f,.14f), new Vector2(.27f,.22f));
        var swapSquadPlayersButton = CreateMenuButton(careerPanel.transform,
            "SWAP XI / BENCH", new Vector2(.30f,.14f), new Vector2(.70f,.22f));
        var nextSquadSwapButton = CreateMenuButton(careerPanel.transform,
            "NEXT SLOT", new Vector2(.58f,.14f), new Vector2(.76f,.22f));
        var cycleSquadRoleButton = CreateMenuButton(careerPanel.transform,
            "CYCLE ROLE", new Vector2(.79f,.14f), new Vector2(.96f,.22f));
        previousSquadSwapButton.gameObject.SetActive(false);
        swapSquadPlayersButton.gameObject.SetActive(false);
        nextSquadSwapButton.gameObject.SetActive(false);
        int squadSwapIndex = 0;
        createTransferOfferButton.gameObject.SetActive(false);
        acceptTransferOfferButton.gameObject.SetActive(false);
        rejectTransferOfferButton.gameObject.SetActive(false);
        Action<int> showCareerPage = null;
        showCareerPage = page => {
            playSeasonFixtureButton.gameObject.SetActive(false);
            startNewSeasonButton.gameObject.SetActive(false);
            advanceScoutingButton.gameObject.SetActive(false);
            createTransferOfferButton.gameObject.SetActive(false);
            acceptTransferOfferButton.gameObject.SetActive(false);
            rejectTransferOfferButton.gameObject.SetActive(false);
            previousSquadSwapButton.gameObject.SetActive(false);
            swapSquadPlayersButton.gameObject.SetActive(false);
            nextSquadSwapButton.gameObject.SetActive(false);
            cycleSquadRoleButton.gameObject.SetActive(false);
            formationMapPanel.SetActive(page == 1);
            formationNudgeLeft.gameObject.SetActive(page == 1);
            formationNudgeDown.gameObject.SetActive(page == 1);
            formationNudgeUp.gameObject.SetActive(page == 1);
            formationNudgeRight.gameObject.SetActive(page == 1);
            careerPageBody.fontSize = page == 6 ? 15 : ((page == 5 || (page == 8 || page == 9)) ? 14 : ((page == 3 || page == 7) ? 15 : 20));
            if (page == 0) {
                careerPageTitle.text = "CAREER OVERVIEW";
                CareerSaveData overviewCareer = CareerProgression.Data;
                string overviewClubName = !string.IsNullOrWhiteSpace(overviewCareer.seasonTeamId)
                    ? CareerProgression.GetTeamNameById(overviewCareer.seasonTeamId)
                    : teamNames[homeChoice];
                careerPageBody.text =
                    "CLUB: " + overviewClubName + "\n" +
                    "SELECTED MATCH: " + teamNames[homeChoice] + "  vs  " + teamNames[awayChoice] + "\n" +
                    BuildNextFixtureSummary(overviewCareer) + "\n\n" +
                    "SQUAD SIZE: " + homeTeam.Count + " PLAYERS\n" +
                    "BENCH: " + (homeBench == null ? 0 : homeBench.Count) + " PLAYERS\n\n" +
                    "Your career hub is connected to the selected club and current squad. " +
                    "Season progression, contracts and transfer negotiations are not yet enabled.";
            } else if (page == 1) {
                careerPageTitle.text = "PLAYER & SQUAD";
                careerPageBody.fontSize = 15;
                CareerSaveData squadCareer = CareerProgression.Data;
                string squadClubId = !string.IsNullOrWhiteSpace(squadCareer.seasonTeamId)
                    ? squadCareer.seasonTeamId
                    : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
                int squadTeamIndex = -1;
                for (int team = 0; team < BeALegendTeamCatalog.MatchTeamCount; team++)
                    if (BeALegendTeamCatalog.GetMatchTeamStableId(team) == squadClubId)
                    { squadTeamIndex = team; break; }
                CareerClubSquadSelection squadSelection =
                    CareerProgression.GetCareerSquadSelection(squadClubId);
                careerPageBody.rectTransform.anchorMin = new Vector2(.06f,.25f);
                careerPageBody.rectTransform.anchorMax = new Vector2(.53f,.74f);
                careerPageBody.fontSize = 13;
                for (int mapIndex = 0; mapIndex < formationPlayerButtons.Length; mapIndex++)
                {
                    bool available = mapIndex < homeTeam.Count && homeTeam[mapIndex] != null;
                    Button mapButton = formationPlayerButtons[mapIndex];
                    mapButton.gameObject.SetActive(available);
                    if (!available) continue;
                    FootballerAgent mapAgent = homeTeam[mapIndex].GetComponent<FootballerAgent>();
                    Vector3 mapPosition = mapAgent != null ? mapAgent.FormationPosition :
                        homeTeam[mapIndex].position;
                    RectTransform mapButtonRect = mapButton.GetComponent<RectTransform>();
                    Vector2 mapAnchor = GetCareerFormationMapAnchor(mapPosition);
                    mapButtonRect.anchorMin = mapAnchor - new Vector2(.055f,.045f);
                    mapButtonRect.anchorMax = mapAnchor + new Vector2(.055f,.045f);
                    mapButtonRect.offsetMin = mapButtonRect.offsetMax = Vector2.zero;
                    Image mapButtonImage = mapButton.GetComponent<Image>();
                    mapButtonImage.color = mapIndex == squadSwapIndex
                        ? new Color(.95f,.62f,.12f,1f) : new Color(.08f,.42f,.72f,.96f);
                    Text mapLabel = mapButton.GetComponentInChildren<Text>();
                    if (mapLabel != null) mapLabel.text = (mapIndex + 1).ToString("00");
                }
                System.Text.StringBuilder body = new System.Text.StringBuilder();
                body.AppendLine("CLUB: " + CareerProgression.GetTeamNameById(squadClubId));
                body.AppendLine("STARTING XI  /  TAP A SHIRT ON THE PITCH TO SELECT");
                body.AppendLine("SAVED STARTING XI  /  " +
                    (squadSelection != null ? squadSelection.startingXI.Count : 0) + " PLAYERS");
                if (squadSelection != null)
                    for (int i = 0; i < squadSelection.startingXI.Count; i++)
                    {
                        string id = squadSelection.startingXI[i];
                        int shirt = BeALegendTeamCatalog.GetMatchRosterSlotForPlayer(id, squadTeamIndex);
                        string name = shirt > 0
                            ? BeALegendTeamCatalog.GetMatchPlayerName(squadTeamIndex, shirt)
                            : "PLAYER NO LONGER IN THIS CLUB ROSTER";
                        int savedRole = squadSelection.startingRoles != null &&
                            i < squadSelection.startingRoles.Count ? squadSelection.startingRoles[i] : -1;
                        FootballerAgent displayedAgent = i < homeTeam.Count && homeTeam[i] != null
                            ? homeTeam[i].GetComponent<FootballerAgent>() : null;
                        string roleLabel = savedRole >= 0 ? TacticalRoleLabel(savedRole) :
                            (displayedAgent != null ? TacticalRoleLabel((int)displayedAgent.TacticalRole) :
                                "FORMATION DEFAULT");
                        body.AppendLine((i == squadSwapIndex ? "> " : "  ") +
                            (i + 1).ToString("00") + ". #" +
                            (shirt > 0 ? shirt.ToString("00") : "--") + "  " + name +
                            "  |  " + roleLabel);
                    }
                body.AppendLine();
                body.AppendLine("SAVED SUBSTITUTES  /  " +
                    (squadSelection != null ? squadSelection.substitutes.Count : 0) + " PLAYERS");
                if (squadSelection != null)
                    for (int i = 0; i < squadSelection.substitutes.Count; i++)
                    {
                        string id = squadSelection.substitutes[i];
                        int shirt = BeALegendTeamCatalog.GetMatchRosterSlotForPlayer(id, squadTeamIndex);
                        string name = shirt > 0
                            ? BeALegendTeamCatalog.GetMatchPlayerName(squadTeamIndex, shirt)
                            : "PLAYER NO LONGER IN THIS CLUB ROSTER";
                        int savedRole = squadSelection.substituteRoles != null &&
                            i < squadSelection.substituteRoles.Count ? squadSelection.substituteRoles[i] : -1;
                        body.AppendLine("B" + (i + 1).ToString("00") + ". #" +
                            (shirt > 0 ? shirt.ToString("00") : "--") + "  " + name +
                            "  |  " + (savedRole >= 0 ? TacticalRoleLabel(savedRole) : "FLEX / BENCH"));
                    }
                body.AppendLine();
                int selectedRole = squadSelection != null &&
                    squadSwapIndex < squadSelection.startingRoles.Count
                    ? squadSelection.startingRoles[squadSwapIndex] : -1;
                body.AppendLine("SELECTED PAIR: STARTER " + (squadSwapIndex + 1) +
                    "  <->  SUBSTITUTE " + (squadSwapIndex + 1));
                body.AppendLine("STARTER ROLE: " + TacticalRoleLabel(selectedRole));
                body.AppendLine("Use LEFT / RIGHT / UP / DOWN to move the selected player; positions save per player.");
                body.AppendLine("Use SWAP XI / BENCH to exchange players; CYCLE ROLE changes the selected starter role.");

                careerPageBody.text = body.ToString();
                bool canSwap = squadSelection != null &&
                    squadSelection.startingXI.Count > 0 && squadSelection.substitutes.Count > 0;
                for (int mapIndex = 0; mapIndex < formationPlayerButtons.Length; mapIndex++)
                {
                    int selectedMapIndex = mapIndex;
                    formationPlayerButtons[mapIndex].onClick.RemoveAllListeners();
                    formationPlayerButtons[mapIndex].onClick.AddListener(() => {
                        squadSwapIndex = selectedMapIndex;
                        showCareerPage(1);
                    });
                }
                previousSquadSwapButton.gameObject.SetActive(canSwap);
                swapSquadPlayersButton.gameObject.SetActive(canSwap);
                nextSquadSwapButton.gameObject.SetActive(canSwap);
                cycleSquadRoleButton.gameObject.SetActive(canSwap && squadSwapIndex > 0);
                if (canSwap)
                    squadSwapIndex = Mathf.Clamp(squadSwapIndex,
                        0, Mathf.Min(squadSelection.startingXI.Count,
                            squadSelection.substitutes.Count) - 1);
            } else if (page == 2) {
                careerPageTitle.text = "CLUB TACTICS";
                careerPageBody.text =
                    "HOME FORMATION: " + formationNames[homeFormation] + "\n" +
                    "AWAY FORMATION: " + formationNames[awayFormation] + "\n\n" +
                    "Use the formation controls on the main screen to change the team's shape. " +
                    "Squad and captain management remain available from the main menu.";
            } else if (page == 3) {
                showPlayerProfile();
            } else if (page == 4) {
                careerPageTitle.text = "CAREER STATISTICS";
                careerPageBody.fontSize = 16;
                CareerSaveData stats = CareerProgression.Data;
                System.Text.StringBuilder careerStatsText = new System.Text.StringBuilder();
                careerStatsText.AppendLine("OVERALL CAREER RECORD  /  LOCAL PLAYER PROFILE");
                careerStatsText.AppendLine("LEVEL: " + stats.level + "     EXPERIENCE: " + stats.experience);
                careerStatsText.AppendLine("APPEARANCES: " + stats.appearances);
                careerStatsText.AppendLine("WINS: " + stats.wins + "     DRAWS: " + stats.draws +
                    "     LOSSES: " + stats.losses);
                careerStatsText.AppendLine("GOALS: " + stats.goals + "     SHOTS: " + stats.shots);
                careerStatsText.AppendLine("PASSES: " + stats.passes + "     TACKLES: " +
                    stats.successfulTackles + "     DRIBBLES: " + stats.dribbles);
                careerStatsText.AppendLine("COINS: " + stats.coins);
                careerStatsText.AppendLine();
                careerStatsText.AppendLine("PLAYER CAREER LEADERS  /  TRACKED MATCH DATA");
                if (stats.playerCareerStats == null || stats.playerCareerStats.Count == 0)
                    careerStatsText.AppendLine("PLAYER TOTALS WILL APPEAR AFTER MATCH PERFORMANCE IS SAVED.");
                else
                {
                    List<CareerPlayerCareerStats> leaders =
                        new List<CareerPlayerCareerStats>(stats.playerCareerStats);
                    leaders.Sort((a, b) => {
                        int goalsOrder = b.goals.CompareTo(a.goals);
                        if (goalsOrder != 0) return goalsOrder;
                        int shotsOrder = b.shots.CompareTo(a.shots);
                        return shotsOrder != 0 ? shotsOrder :
                            string.CompareOrdinal(a.playerName, b.playerName);
                    });
                    int leaderCount = Mathf.Min(5, leaders.Count);
                    for (int i = 0; i < leaderCount; i++)
                    {
                        CareerPlayerCareerStats player = leaders[i];
                        if (player == null) continue;
                        int passAttempts = player.completedPasses + player.failedPasses;
                        string passAccuracy = passAttempts > 0
                            ? (player.completedPasses * 100f / passAttempts).ToString("F0") + "%"
                            : "N/A";
                        careerStatsText.AppendLine((i + 1) + ". " + player.playerName +
                            "  |  " + player.matchesTracked + " MATCHES");
                        careerStatsText.AppendLine("G " + player.goals + "  SH " + player.shots +
                            "  SOT " + player.shotsOnTarget + "  PASS " +
                            player.completedPasses + "/" + passAttempts + " (" + passAccuracy + ")");
                        careerStatsText.AppendLine("TACKLES " + player.successfulTackles +
                            "  INT " + player.interceptions + "  REC " +
                            player.ballRecoveries + "  DRIBBLES " + player.dribbles);
                    }
                }
                careerStatsText.AppendLine();
                careerStatsText.AppendLine("PLAYER LEADERS INCLUDE ONLY MATCHES WITH SAVED PLAYER PERFORMANCE DATA.");
                careerPageBody.text = careerStatsText.ToString();
            } else if (page == 7) {
                careerPageTitle.text = "PLAYER DEVELOPMENT";
                careerPageBody.fontSize = 15;
                CareerSaveData developmentData = CareerProgression.Data;
                System.Text.StringBuilder development = new System.Text.StringBuilder();
                development.AppendLine("SQUAD FORM  /  LAST 5 RATED MATCHES");
                development.AppendLine("PLAYERS ARE RANKED BY THEIR AVAILABLE RECENT EVENT RATINGS.");
                development.AppendLine();
                List<CareerPlayerCareerStats> developmentPlayers =
                    developmentData.playerCareerStats != null
                    ? new List<CareerPlayerCareerStats>(developmentData.playerCareerStats)
                    : new List<CareerPlayerCareerStats>();
                developmentPlayers.Sort((a, b) => {
                    List<float> aRatings = CareerProgression.GetRecentPlayerRatings(
                        a.playerId, developmentData.recentMatches, 5);
                    List<float> bRatings = CareerProgression.GetRecentPlayerRatings(
                        b.playerId, developmentData.recentMatches, 5);
                    float aAverage = CareerProgression.CalculateAverageRating(aRatings);
                    float bAverage = CareerProgression.CalculateAverageRating(bRatings);
                    int order = bAverage.CompareTo(aAverage);
                    return order != 0 ? order : string.CompareOrdinal(a.playerName, b.playerName);
                });
                int shownDevelopmentPlayers = 0;
                for (int i = 0; i < developmentPlayers.Count && shownDevelopmentPlayers < 5; i++)
                {
                    CareerPlayerCareerStats player = developmentPlayers[i];
                    if (player == null || string.IsNullOrWhiteSpace(player.playerId)) continue;
                    List<float> ratings = CareerProgression.GetRecentPlayerRatings(
                        player.playerId, developmentData.recentMatches, 5);
                    if (ratings.Count == 0) continue;
                    shownDevelopmentPlayers++;
                    float average = CareerProgression.CalculateAverageRating(ratings);
                    float best = ratings[0], worst = ratings[0];
                    System.Text.StringBuilder trend = new System.Text.StringBuilder();
                    for (int r = 0; r < ratings.Count; r++)
                    {
                        if (ratings[r] > best) best = ratings[r];
                        if (ratings[r] < worst) worst = ratings[r];
                        if (r > 0) trend.Append("  >  ");
                        trend.Append(ratings[r].ToString("F1"));
                    }
                    int currentCount = Mathf.Min(3, ratings.Count);
                    float currentTotal = 0f;
                    for (int r = 0; r < currentCount; r++) currentTotal += ratings[r];
                    float currentAverage = currentTotal / currentCount;
                    int previousCount = Mathf.Min(2, Mathf.Max(0, ratings.Count - currentCount));
                    float previousAverage = -1f;
                    if (previousCount > 0)
                    {
                        float previousTotal = 0f;
                        for (int r = currentCount; r < currentCount + previousCount; r++)
                            previousTotal += ratings[r];
                        previousAverage = previousTotal / previousCount;
                    }
                    string direction = previousAverage < 0f ? "BASELINE NOT READY" :
                        currentAverage > previousAverage + 0.05f ? "IMPROVING" :
                        currentAverage < previousAverage - 0.05f ? "DECLINING" : "STABLE";
                    development.AppendLine(shownDevelopmentPlayers + ". " + player.playerName +
                        "  |  AVG " + average.ToString("F1") + "/10");
                    development.AppendLine("NEWEST -> OLDER: " + trend);
                    development.AppendLine("BEST " + best.ToString("F1") +
                        "  |  LOWEST " + worst.ToString("F1") +
                        "  |  RECENT FORM: " + direction);
                    development.AppendLine();
                }
                if (shownDevelopmentPlayers == 0)
                    development.AppendLine("NO PLAYER HAS ENOUGH SAVED EVENTS TO SHOW A FORM TREND YET.");
                development.AppendLine("Comparison uses the newest up to 3 rated matches against the preceding up to 2 rated matches.");
                development.AppendLine("This is a recent form indicator, not proof of long-term growth or a minutes-adjusted rating.");
                careerPageBody.text = development.ToString();
            } else if (page == 8) {
                careerPageTitle.text = "SCOUTING NETWORK";
                careerPageBody.fontSize = 14;
                CareerSaveData scoutingData = CareerProgression.Data;
                string scoutingClubId = !string.IsNullOrWhiteSpace(scoutingData.seasonTeamId)
                    ? scoutingData.seasonTeamId
                    : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
                CareerProgression.EnsureScoutingBoard(scoutingClubId);
                scoutingData = CareerProgression.Data;
                System.Text.StringBuilder scouting = new System.Text.StringBuilder();
                scouting.AppendLine("SCOUTING SHORTLIST  /  CLUB OBSERVATION");
                scouting.AppendLine("TARGETS ARE REAL CATALOGUE PLAYERS FROM OTHER CLUBS.");
                scouting.AppendLine("SCOUTING STAGE TRACKS REPORT PROGRESS, NOT PLAYER ABILITY.");
                scouting.AppendLine();
                int shownTargets = 0;
                bool hasUnfinishedTarget = false;
                int totalScoutingTargets = scoutingData.scoutingTargets != null
                    ? scoutingData.scoutingTargets.Count : 0;
                foreach (CareerScoutingTarget target in scoutingData.scoutingTargets)
                {
                    if (target == null) continue;
                    shownTargets++;
                    if (target.scoutingStage < 3) hasUnfinishedTarget = true;
                    if (shownTargets > 4) continue;
                    scouting.AppendLine(shownTargets + ". " + target.playerName +
                        "  |  #" + target.shirtNumber.ToString("00"));
                    scouting.AppendLine("CLUB: " + CareerProgression.GetTeamNameById(target.clubId));
                    scouting.AppendLine("REPORT: " +
                        CareerProgression.GetScoutingStageLabel(target.scoutingStage));
                    if (target.scoutingStage >= 1)
                        scouting.AppendLine("IDENTITY CONFIRMED: " + target.playerId);
                    if (target.scoutingStage >= 2)
                        scouting.AppendLine("SQUAD SOURCE CONFIRMED: " + target.clubId +
                            "  |  CATALOGUE SHIRT #" + target.shirtNumber.ToString("00"));
                    if (target.scoutingStage >= 3)
                        scouting.AppendLine("FINAL NOTE: TECHNICAL ATTRIBUTES, AGE AND CONTRACT STATUS ARE NOT AVAILABLE IN CURRENT DATA.");
                    scouting.AppendLine();
                }
                if (shownTargets == 0)
                    scouting.AppendLine("NO SCOUTING TARGETS AVAILABLE FOR THIS CLUB.");
                else if (shownTargets > 4)
                    scouting.AppendLine("SHOWING 4 OF " + totalScoutingTargets + " SAVED TARGETS.");
                scouting.AppendLine("NO TRANSFER AVAILABILITY OR CONTRACT OFFER IS IMPLIED BY THIS SHORTLIST.");
                advanceScoutingButton.gameObject.SetActive(hasUnfinishedTarget);
                careerPageBody.text = scouting.ToString();
            } else if (page == 9) {
                careerPageTitle.text = "TRANSFER MARKET";
                careerPageBody.fontSize = 14;
                CareerSaveData transferData = CareerProgression.Data;
                string buyingClubId = !string.IsNullOrWhiteSpace(transferData.seasonTeamId)
                    ? transferData.seasonTeamId
                    : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
                System.Text.StringBuilder market = new System.Text.StringBuilder();
                market.AppendLine("CLUB TRANSFER BUDGET: " +
                    transferData.clubTransferBudget + " CREDITS");
                market.AppendLine("PROTOTYPE TERMS: 250 FEE  |  15 WEEKLY WAGE  |  2 SEASONS");
                market.AppendLine("TERMS ARE FIXED TEST VALUES, NOT PLAYER VALUATIONS.");
                market.AppendLine();
                int pendingCount = 0;
                bool hasEligibleProspect = false;
                if (transferData.scoutingTargets != null)
                {
                    foreach (CareerScoutingTarget prospect in transferData.scoutingTargets)
                    {
                        if (prospect == null || prospect.scoutingStage < 2 ||
                            prospect.clubId == buyingClubId ||
                            transferData.transferOffers.Exists(o => o != null &&
                                o.playerId == prospect.playerId && o.status == 0) ||
                            transferData.playerContracts.Exists(c => c != null &&
                                c.playerId == prospect.playerId && c.active))
                            continue;
                        hasEligibleProspect = true;
                        break;
                    }
                }
                int shownOffers = 0;
                if (transferData.transferOffers != null)
                {
                    foreach (CareerTransferOffer offer in transferData.transferOffers)
                    {
                        if (offer == null) continue;
                        if (offer.status == 0) pendingCount++;
                        if (shownOffers >= 4) continue;
                        shownOffers++;
                        market.AppendLine(offer.playerName + "  |  " +
                            CareerProgression.GetTransferOfferStatusLabel(offer.status));
                        market.AppendLine(CareerProgression.GetTeamNameById(offer.sellingClubId) +
                            " -> " + CareerProgression.GetTeamNameById(offer.buyingClubId));
                        market.AppendLine("FEE " + offer.transferFee + "  |  WAGE " +
                            offer.weeklyWage + "/WEEK  |  " + offer.contractSeasons + " SEASONS");
                        market.AppendLine();
                    }
                }
                int shownContracts = 0;
                if (transferData.playerContracts != null)
                {
                    market.AppendLine("AGREED CONTRACTS");
                    foreach (CareerPlayerContract contract in transferData.playerContracts)
                    {
                        if (contract == null || !contract.active || shownContracts >= 4) continue;
                        shownContracts++;
                        market.AppendLine(contract.playerName + "  |  " +
                            CareerProgression.GetTeamNameById(contract.clubId));
                        market.AppendLine("FROM " +
                            CareerProgression.GetTeamNameById(contract.previousClubId) +
                            "  |  REMAINING " + contract.remainingSeasons + " SEASONS");
                    }
                }
                if (shownOffers == 0 && shownContracts == 0)
                    market.AppendLine("NO OFFERS OR CONTRACTS YET. COMPLETE A SCOUTING REPORT FIRST.");
                market.AppendLine();
                market.AppendLine("CONTRACTS ARE SAVED AS CAREER AGREEMENTS. LIVE MATCH SQUAD TRANSFER INTEGRATION IS THE NEXT STEP.");
                createTransferOfferButton.gameObject.SetActive(hasEligibleProspect);
                acceptTransferOfferButton.gameObject.SetActive(pendingCount > 0);
                rejectTransferOfferButton.gameObject.SetActive(pendingCount > 0);
                careerPageBody.text = market.ToString();
            } else if (page == 5) {
                careerPageTitle.text = "MATCH HISTORY";
                CareerSaveData historyData = CareerProgression.Data;
                System.Text.StringBuilder history = new System.Text.StringBuilder();
                int shownMatches = 0;
                long totalGoals = 0;
                int matchesWithPlayerStats = 0;
                int storedMatchCount = historyData.recentMatches != null
                    ? historyData.recentMatches.Count : 0;
                history.AppendLine("CAREER MATCH CENTRE");
                history.AppendLine("LATEST RESULTS  |  NEWEST FIRST");
                history.AppendLine();
                if (historyData.recentMatches == null || historyData.recentMatches.Count == 0)
                    history.AppendLine("NO COMPLETED MATCHES RECORDED YET.");
                else
                {
                    for (int i = 0; i < historyData.recentMatches.Count && shownMatches < 8; i++)
                    {
                        CareerMatchResult result = historyData.recentMatches[i];
                        if (result == null) continue;
                        shownMatches++;
                        totalGoals += Mathf.Max(0, result.homeGoals) +
                            Mathf.Max(0, result.awayGoals);
                        history.AppendLine("MATCH " + shownMatches.ToString("00"));
                        history.AppendLine(result.homeTeamName + "  " +
                            result.homeGoals + "  -  " + result.awayGoals + "  " +
                            result.awayTeamName);
                        if (result.completedUtcTicks > DateTime.MinValue.Ticks &&
                            result.completedUtcTicks <= DateTime.MaxValue.Ticks)
                            history.AppendLine(new DateTime(result.completedUtcTicks,
                                DateTimeKind.Utc).ToLocalTime().ToString("dd MMM yyyy  |  HH:mm"));
                        if (result.playerStats != null && result.playerStats.Count > 0)
                        {
                            matchesWithPlayerStats++;
                            history.AppendLine("PLAYER PERFORMANCE");
                            for (int statIndex = 0; statIndex < result.playerStats.Count; statIndex++)
                            {
                                CareerMatchPlayerStats playerStats = result.playerStats[statIndex];
                                if (playerStats == null) continue;
                                int resolvedPasses = Mathf.Max(0, playerStats.completedPasses) +
                                    Mathf.Max(0, playerStats.failedPasses);
                                string passRate = resolvedPasses > 0
                                    ? (Mathf.Clamp(playerStats.completedPasses, 0, resolvedPasses) *
                                        100f / resolvedPasses).ToString("F0") + "%"
                                    : "N/A";
                                string shotRate = playerStats.shots > 0
                                    ? (Mathf.Clamp(playerStats.shotsOnTarget, 0,
                                        playerStats.shots) * 100f / playerStats.shots).ToString("F0") + "%"
                                    : "N/A";
                                history.AppendLine((string.IsNullOrWhiteSpace(playerStats.playerName)
                                    ? "PLAYER" : playerStats.playerName) +
                                    "  |  G " + Mathf.Max(0, playerStats.goals) +
                                    "  |  SH " + Mathf.Max(0, playerStats.shots) +
                                    " (" + shotRate + ")");
                                history.AppendLine("PASSES " +
                                    Mathf.Max(0, playerStats.completedPasses) + "/" +
                                    resolvedPasses + " (" + passRate + ")" +
                                    "  |  TACKLES " + Mathf.Max(0, playerStats.successfulTackles) +
                                    "  |  INT " + Mathf.Max(0, playerStats.interceptions) +
                                    "  |  REC " + Mathf.Max(0, playerStats.ballRecoveries) +
                                    "  |  DRIBBLES " + Mathf.Max(0, playerStats.dribbles));
                            }
                        }
                        else
                            history.AppendLine("PLAYER PERFORMANCE: NOT RECORDED FOR THIS MATCH");
                        history.AppendLine("----------------------------------------");
                    }
                }
                history.AppendLine();
                history.AppendLine("RECENT HISTORY SUMMARY");
                history.AppendLine("MATCHES SHOWN: " + shownMatches + " / " + storedMatchCount + " STORED");
                history.AppendLine("TOTAL GOALS IN THESE MATCHES: " + totalGoals);
                history.AppendLine("MATCHES WITH PLAYER DATA: " + matchesWithPlayerStats);
                history.AppendLine("SHOWING THE 8 MOST RECENT MATCHES FOR READABILITY. UP TO 25 ARE RETAINED IN CAREER DATA.");
                careerPageBody.text = history.ToString();
            } else {
                careerPageTitle.text = "SEASON FIXTURES & TABLE";
                CareerSaveData existingCareer = CareerProgression.Data;
                string clubId = !string.IsNullOrWhiteSpace(existingCareer.seasonTeamId)
                    ? existingCareer.seasonTeamId
                    : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
                if (!CareerProgression.EnsureSeason(clubId)) {
                    careerPageBody.text = "SEASON SCHEDULE COULD NOT BE CREATED.";
                    return;
                }
                CareerSaveData season = CareerProgression.Data;
                selectedSeasonFixture = null;
                if (season.seasonComplete) {
                    playSeasonFixtureButton.gameObject.SetActive(false);
                    startNewSeasonButton.gameObject.SetActive(true);
                    CareerSeasonArchive latest = season.completedSeasons != null &&
                        season.completedSeasons.Count > 0
                        ? season.completedSeasons[season.completedSeasons.Count - 1] : null;
                    System.Text.StringBuilder completedText = new System.Text.StringBuilder();
                    completedText.AppendLine("SEASON " + season.seasonNumber + " COMPLETE");
                    if (latest != null) {
                        completedText.AppendLine("CHAMPIONS: " + CareerProgression.GetTeamNameById(latest.championId));
                        completedText.AppendLine("RUNNER-UP: " + CareerProgression.GetTeamNameById(latest.runnerUpId));
                        completedText.AppendLine("RELEGATED: " + CareerProgression.GetTeamNameById(latest.relegatedId));
                        completedText.AppendLine("PROMOTED: " + CareerProgression.GetTeamNameById(latest.promotedId));
                        completedText.AppendLine();
                        completedText.AppendLine("FINAL FIRST DIVISION TABLE");
                        foreach (string row in latest.finalTable) completedText.AppendLine(row);
                        completedText.AppendLine();
                        completedText.AppendLine("FINAL SECOND DIVISION TABLE");
                        if (latest.secondDivisionFinalTable != null)
                            foreach (string row in latest.secondDivisionFinalTable)
                                completedText.AppendLine(row);
                    }
                    completedText.AppendLine();
                    completedText.AppendLine("PROMOTION AND RELEGATION WILL BE APPLIED WHEN THE NEXT SEASON STARTS.");
                    completedText.AppendLine("START A NEW SEASON TO APPLY THE CLUB EXCHANGE. THE ARCHIVE WILL BE PRESERVED.");
                    careerPageBody.text = completedText.ToString();
                    return;
                }
                startNewSeasonButton.gameObject.SetActive(false);
                foreach (CareerSeasonFixture candidate in season.seasonFixtures) {
                    if (candidate != null && !candidate.played &&
                        (candidate.homeTeamId == clubId || candidate.awayTeamId == clubId)) {
                        selectedSeasonFixture = candidate;
                        break;
                    }
                }
                if (selectedSeasonFixture == null && season.secondDivisionFixtures != null)
                    foreach (CareerSeasonFixture candidate in season.secondDivisionFixtures) {
                        if (candidate != null && !candidate.played &&
                            (candidate.homeTeamId == clubId || candidate.awayTeamId == clubId)) {
                            selectedSeasonFixture = candidate;
                            break;
                        }
                    }
                playSeasonFixtureButton.gameObject.SetActive(selectedSeasonFixture != null);
                if (selectedSeasonFixture != null) {
                    playSeasonFixtureButton.GetComponentInChildren<Text>().text =
                        "PLAY R" + selectedSeasonFixture.round.ToString("00") +
                        "  " + CareerProgression.GetTeamNameById(selectedSeasonFixture.homeTeamId) +
                        " vs " + CareerProgression.GetTeamNameById(selectedSeasonFixture.awayTeamId);
                }
                System.Text.StringBuilder seasonText = new System.Text.StringBuilder();
                seasonText.AppendLine("LEAGUE: " + season.firstDivisionTeamIds.Count +
                    " CLUBS  /  DOUBLE ROUND ROBIN");
                seasonText.AppendLine("YOUR CLUB: " + CareerProgression.GetTeamNameById(clubId));
                seasonText.AppendLine("YOUR DIVISION: " +
                    (CareerProgression.IsSecondDivisionTeam(clubId)
                        ? "SECOND DIVISION" : "FIRST DIVISION"));
                bool playerInSecondDivision = CareerProgression.IsSecondDivisionTeam(clubId);
                seasonText.AppendLine(playerInSecondDivision
                    ? "10 ROUNDS  /  10 FIXTURES"
                    : "10 ROUNDS  /  20 FIXTURES");
                seasonText.AppendLine();
                seasonText.AppendLine("YOUR DIVISION FIXTURES");
                List<CareerSeasonFixture> playerDivisionFixtures = playerInSecondDivision
                    ? season.secondDivisionFixtures : season.seasonFixtures;
                foreach (CareerSeasonFixture fixture in playerDivisionFixtures) {
                    if (fixture == null || (fixture.homeTeamId != clubId &&
                        fixture.awayTeamId != clubId)) continue;
                    string homeName = CareerProgression.GetTeamNameById(fixture.homeTeamId);
                    string awayName = CareerProgression.GetTeamNameById(fixture.awayTeamId);
                    seasonText.Append("R").Append(fixture.round.ToString("00")).Append("  ");
                    if (fixture.played)
                        seasonText.Append(homeName).Append("  ").Append(fixture.homeGoals)
                            .Append(" - ").Append(fixture.awayGoals).Append("  ").Append(awayName);
                    else
                        seasonText.Append(homeName).Append("  vs  ").Append(awayName)
                            .Append("  [SCHEDULED]");
                    seasonText.AppendLine();
                }
                seasonText.AppendLine();
                seasonText.AppendLine("LEAGUE TABLE  (P / W / D / L / GD / PTS)");
                foreach (string row in CareerProgression.BuildStandings())
                    seasonText.AppendLine(row);
                seasonText.AppendLine();
                seasonText.AppendLine("SECOND DIVISION  /  " +
                    season.secondDivisionTeamIds.Count + " CLUBS  /  " +
                    season.secondDivisionFixtures.Count + " FIXTURES");
                if (!playerInSecondDivision && season.secondDivisionFixtures != null)
                {
                    foreach (CareerSeasonFixture fixture in season.secondDivisionFixtures)
                    {
                        if (fixture == null) continue;
                        seasonText.Append("R").Append(fixture.round.ToString("00")).Append("  ")
                            .Append(CareerProgression.GetTeamNameById(fixture.homeTeamId));
                        if (fixture.played)
                            seasonText.Append("  ").Append(fixture.homeGoals).Append(" - ")
                                .Append(fixture.awayGoals).Append("  ");
                        else
                            seasonText.Append("  vs  ");
                        seasonText.Append(CareerProgression.GetTeamNameById(fixture.awayTeamId));
                        if (!fixture.played) seasonText.Append("  [SIMULATED AFTER ROUND]");
                        seasonText.AppendLine();
                    }
                }
                seasonText.AppendLine();
                seasonText.AppendLine("SECOND DIVISION TABLE  (P / W / D / L / GD / PTS)");
                foreach (string row in CareerProgression.BuildSecondDivisionStandings())
                    seasonText.AppendLine(row);
                seasonText.AppendLine();
                string promotedClubId = !string.IsNullOrWhiteSpace(season.pendingPromotedTeamId)
                    ? season.pendingPromotedTeamId : season.lastPromotedTeamId;
                string relegatedClubId = !string.IsNullOrWhiteSpace(season.pendingRelegatedTeamId)
                    ? season.pendingRelegatedTeamId : season.lastRelegatedTeamId;
                if (!string.IsNullOrWhiteSpace(promotedClubId) ||
                    !string.IsNullOrWhiteSpace(relegatedClubId))
                {
                    seasonText.AppendLine("LATEST DIVISION MOVEMENT");
                    seasonText.AppendLine("PROMOTED: " +
                        CareerProgression.GetTeamNameById(promotedClubId) +
                        (string.IsNullOrWhiteSpace(season.pendingPromotedTeamId) ? "  [APPLIED]" : "  [PENDING]"));
                    seasonText.AppendLine("RELEGATED: " +
                        CareerProgression.GetTeamNameById(relegatedClubId) +
                        (string.IsNullOrWhiteSpace(season.pendingRelegatedTeamId) ? "  [APPLIED]" : "  [PENDING]"));
                }
                seasonText.AppendLine();
                seasonText.AppendLine("Promotion/relegation is applied at START NEW SEASON. Stable club and player IDs remain unchanged across divisions.");
                careerPageBody.text = seasonText.ToString();
            }
        };
        int profilePlayerIndex = 0;
        showPlayerProfile = () => {
            careerPageTitle.text = "PLAYER PROFILE";
            if (homeTeam == null || homeTeam.Count == 0) {
                careerPageBody.text = "NO FIRST-TEAM PLAYERS ARE AVAILABLE.";
                return;
            }
            profilePlayerIndex = (profilePlayerIndex % homeTeam.Count + homeTeam.Count) % homeTeam.Count;
            Transform selectedPlayer = homeTeam[profilePlayerIndex];
            FootballerAgent agent = selectedPlayer != null
                ? selectedPlayer.GetComponent<FootballerAgent>() : null;
            if (agent == null) {
                careerPageBody.text = "PLAYER DATA IS UNAVAILABLE.";
                return;
            }
            string stablePlayerId = agent.StablePlayerId;
            CareerSaveData profileSave = CareerProgression.Data;
            CareerPlayerCareerStats careerPlayer = !string.IsNullOrWhiteSpace(stablePlayerId) &&
                profileSave.playerCareerStats != null
                ? profileSave.playerCareerStats.Find(x => x != null &&
                    string.Equals(x.playerId, stablePlayerId, StringComparison.Ordinal))
                : null;
            System.Text.StringBuilder profile = new System.Text.StringBuilder();
            profile.AppendLine("CLUB: " + teamNames[homeChoice]);
            profile.AppendLine("PLAYER: " + agent.displayName);
            profile.AppendLine("SHIRT NUMBER: #" + agent.number.ToString("00"));
            profile.AppendLine("TACTICAL ROLE: " + agent.TacticalRole.ToString().ToUpperInvariant());
            profile.AppendLine("CAPTAIN: " + (agent.isCaptain ? "YES" : "NO"));
            profile.AppendLine("SQUAD STATUS: " + (agent.IsSentOff ? "SENT OFF" :
                (selectedPlayer.gameObject.activeInHierarchy ? "ACTIVE" : "INACTIVE")));
            profile.AppendLine("PLAYER ID: " + (string.IsNullOrWhiteSpace(stablePlayerId)
                ? "NOT ASSIGNED" : stablePlayerId));
            profile.AppendLine();
            profile.AppendLine("CAREER TOTALS  /  TRACKED MATCHES");
            if (careerPlayer == null)
                profile.AppendLine("NO SAVED PLAYER PERFORMANCE DATA FOR THIS PLAYER YET.");
            else
            {
                int passAttempts = careerPlayer.completedPasses + careerPlayer.failedPasses;
                string passAccuracy = passAttempts > 0
                    ? (careerPlayer.completedPasses * 100f / passAttempts).ToString("F0") + "%"
                    : "N/A";
                string shotAccuracy = careerPlayer.shots > 0
                    ? (careerPlayer.shotsOnTarget * 100f / careerPlayer.shots).ToString("F0") + "%"
                    : "N/A";
                profile.AppendLine("MATCHES: " + careerPlayer.matchesTracked +
                    "  |  GOALS: " + careerPlayer.goals);
                profile.AppendLine("SHOTS: " + careerPlayer.shots + "  |  ON TARGET: " +
                    careerPlayer.shotsOnTarget + " (" + shotAccuracy + ")");
                profile.AppendLine("PASSES: " + careerPlayer.completedPasses + "/" +
                    passAttempts + " (" + passAccuracy + ")");
                profile.AppendLine("TACKLES: " + careerPlayer.successfulTackles +
                    "  |  INT: " + careerPlayer.interceptions +
                    "  |  REC: " + careerPlayer.ballRecoveries);
                profile.AppendLine("DRIBBLES: " + careerPlayer.dribbles);
            }
            profile.AppendLine();
            profile.AppendLine("LAST 5 TRACKED MATCHES");
            int trackedRecent = 0;
            int bestGoals = -1;
            float ratingTotal = 0f;
            int ratedMatches = 0;
            string bestMatchLabel = "NOT AVAILABLE";
            if (!string.IsNullOrWhiteSpace(stablePlayerId) && profileSave.recentMatches != null)
            {
                for (int i = 0; i < profileSave.recentMatches.Count && trackedRecent < 5; i++)
                {
                    CareerMatchResult match = profileSave.recentMatches[i];
                    if (match == null || match.playerStats == null) continue;
                    CareerMatchPlayerStats playerMatch = match.playerStats.Find(x =>
                        x != null && string.Equals(x.playerId, stablePlayerId, StringComparison.Ordinal));
                    if (playerMatch == null) continue;
                    trackedRecent++;
                    float matchRating = CareerProgression.CalculatePerformanceRating(playerMatch);
                    if (matchRating >= 0f)
                    {
                        ratingTotal += matchRating;
                        ratedMatches++;
                    }
                    string matchDate = match.completedUtcTicks > DateTime.MinValue.Ticks &&
                        match.completedUtcTicks <= DateTime.MaxValue.Ticks
                        ? new DateTime(match.completedUtcTicks, DateTimeKind.Utc)
                            .ToLocalTime().ToString("dd MMM yy")
                        : "DATE N/A";
                    string matchLabel = match.homeTeamName + " " + match.homeGoals +
                        "-" + match.awayGoals + " " + match.awayTeamName;
                    profile.AppendLine(trackedRecent + ". " + matchLabel + "  |  " + matchDate);
                    profile.AppendLine("G " + playerMatch.goals + "  SH " +
                        playerMatch.shots + "  PASS " + playerMatch.completedPasses +
                        "/" + (playerMatch.completedPasses + playerMatch.failedPasses) +
                        "  TKL " + playerMatch.successfulTackles +
                        (matchRating >= 0f ? "  RATING " + matchRating.ToString("F1") : "  RATING N/A"));
                    if (playerMatch.goals > bestGoals)
                    {
                        bestGoals = playerMatch.goals;
                        bestMatchLabel = matchLabel + " (" + playerMatch.goals + " GOALS)";
                    }
                }
            }
            if (trackedRecent == 0)
                profile.AppendLine("NO RECENT MATCH PERFORMANCE IS STORED FOR THIS PLAYER.");
            else
            {
                profile.AppendLine("AVERAGE EVENT RATING: " + (ratedMatches > 0
                    ? (ratingTotal / ratedMatches).ToString("F1") + "/10"
                    : "N/A — NO RATED EVENTS"));
                List<float> profileFormRatings = CareerProgression.GetRecentPlayerRatings(
                    stablePlayerId, profileSave.recentMatches, 5);
                if (profileFormRatings.Count > 0)
                {
                    System.Text.StringBuilder formLine = new System.Text.StringBuilder();
                    float formBest = profileFormRatings[0], formWorst = profileFormRatings[0];
                    for (int formIndex = 0; formIndex < profileFormRatings.Count; formIndex++)
                    {
                        if (formIndex > 0) formLine.Append("  >  ");
                        formLine.Append(profileFormRatings[formIndex].ToString("F1"));
                        formBest = Mathf.Max(formBest, profileFormRatings[formIndex]);
                        formWorst = Mathf.Min(formWorst, profileFormRatings[formIndex]);
                    }
                    profile.AppendLine("FORM NEWEST -> OLDER: " + formLine);
                    profile.AppendLine("FORM BEST: " + formBest.ToString("F1") +
                        "  |  FORM LOWEST: " + formWorst.ToString("F1"));
                }
                profile.AppendLine();
                profile.AppendLine("BEST RECENT GOAL RETURN: " + bestMatchLabel);
            }
            profile.AppendLine();
            profile.AppendLine("Only matches with saved player performance are included. No missing match stats are estimated.");
            careerPageBody.text = profile.ToString();
        };
        var careerOverviewTab = CreateMenuButton(careerPanel.transform, "OVERVIEW",
            new Vector2(.015f,.15f), new Vector2(.145f,.23f));
        var careerSquadTab = CreateMenuButton(careerPanel.transform, "SQUAD",
            new Vector2(.157f,.15f), new Vector2(.287f,.23f));
        var careerTacticsTab = CreateMenuButton(careerPanel.transform, "TACTICS",
            new Vector2(.299f,.15f), new Vector2(.429f,.23f));
        var careerProfileTab = CreateMenuButton(careerPanel.transform, "PROFILE",
            new Vector2(.441f,.15f), new Vector2(.571f,.23f));
        var careerStatisticsTab = CreateMenuButton(careerPanel.transform, "STATS",
            new Vector2(.583f,.15f), new Vector2(.713f,.23f));
        var careerMatchesTab = CreateMenuButton(careerPanel.transform, "MATCHES",
            new Vector2(.725f,.15f), new Vector2(.855f,.23f));
        var careerSeasonTab = CreateMenuButton(careerPanel.transform, "SEASON",
            new Vector2(.867f,.15f), new Vector2(.997f,.23f));
        careerOverviewTab.onClick.AddListener(() => showCareerPage(0));
        careerSquadTab.onClick.AddListener(() => showCareerPage(1));
        careerTacticsTab.onClick.AddListener(() => showCareerPage(2));
        previousSquadSwapButton.onClick.AddListener(() => {
            squadSwapIndex = Mathf.Max(0, squadSwapIndex - 1);
            showCareerPage(1);
        });
        nextSquadSwapButton.onClick.AddListener(() => {
            CareerSaveData current = CareerProgression.Data;
            string clubId = !string.IsNullOrWhiteSpace(current.seasonTeamId)
                ? current.seasonTeamId : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            CareerClubSquadSelection selection = CareerProgression.GetCareerSquadSelection(clubId);
            int max = selection == null ? 0 :
                Mathf.Min(selection.startingXI.Count, selection.substitutes.Count) - 1;
            squadSwapIndex = max <= 0 ? 0 : (squadSwapIndex + 1) % (max + 1);
            showCareerPage(1);
        });
        cycleSquadRoleButton.onClick.AddListener(() => {
            CareerSaveData current = CareerProgression.Data;
            string clubId = !string.IsNullOrWhiteSpace(current.seasonTeamId)
                ? current.seasonTeamId : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            int currentRole = CareerProgression.GetCareerSquadRole(clubId, squadSwapIndex);
            if (currentRole < 0)
            {
                FootballerAgent currentAgent = squadSwapIndex < homeTeam.Count && homeTeam[squadSwapIndex] != null
                    ? homeTeam[squadSwapIndex].GetComponent<FootballerAgent>() : null;
                currentRole = currentAgent != null ? (int)currentAgent.TacticalRole :
                    (int)FootballerTacticalRole.CentralMidfielder;
            }
            int[] roles = {
                (int)FootballerTacticalRole.Defender,
                (int)FootballerTacticalRole.HoldingMidfielder,
                (int)FootballerTacticalRole.CentralMidfielder,
                (int)FootballerTacticalRole.WideMidfielder,
                (int)FootballerTacticalRole.AttackingMidfielder,
                (int)FootballerTacticalRole.Forward,
                (int)FootballerTacticalRole.WideForward
            };
            int next = 0;
            for (int i = 0; i < roles.Length; i++)
                if (roles[i] == currentRole) { next = (i + 1) % roles.Length; break; }
            CareerProgression.SetCareerSquadRole(clubId, squadSwapIndex, roles[next]);
            ApplyCareerTacticalRoles(homeTeam, clubId, homeFormation, true);
            showCareerPage(1);
        });
        Action<int, int> nudgeSelectedFormationPlayer = (longitudinalStep, lateralStep) => {
            CareerSaveData current = CareerProgression.Data;
            string clubId = !string.IsNullOrWhiteSpace(current.seasonTeamId)
                ? current.seasonTeamId : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            if (squadSwapIndex < 0 || squadSwapIndex >= homeTeam.Count ||
                homeTeam[squadSwapIndex] == null) return;
            FootballerAgent selectedAgent = homeTeam[squadSwapIndex].GetComponent<FootballerAgent>();
            CareerClubSquadSelection selection = CareerProgression.GetCareerSquadSelection(clubId);
            if (selectedAgent == null || selection == null ||
                squadSwapIndex >= selection.startingXI.Count) return;
            string playerId = selection.startingXI[squadSwapIndex];
            Vector3 localPosition;
            if (!CareerProgression.GetCareerFormationPosition(clubId, playerId,
                out localPosition))
                localPosition = new Vector3(-selectedAgent.FormationPosition.x,
                    .9f, selectedAgent.FormationPosition.z);
            float nextX = localPosition.x + longitudinalStep * 2.5f;
            float nextZ = localPosition.z + lateralStep * 2.5f;
            if (!CareerProgression.SetCareerFormationPosition(clubId, playerId, nextX, nextZ))
            {
                subtitle.text = "POSITION NOT SAVED: KEEP PLAYERS 4M APART.";
                return;
            }
            ApplyCareerTacticalRoles(homeTeam, clubId, homeFormation, true);
            showCareerPage(1);
        };
        formationNudgeLeft.onClick.AddListener(() => nudgeSelectedFormationPlayer(0, -1));
        formationNudgeRight.onClick.AddListener(() => nudgeSelectedFormationPlayer(0, 1));
        formationNudgeUp.onClick.AddListener(() => nudgeSelectedFormationPlayer(1, 0));
        formationNudgeDown.onClick.AddListener(() => nudgeSelectedFormationPlayer(-1, 0));
        swapSquadPlayersButton.onClick.AddListener(() => {
            CareerSaveData current = CareerProgression.Data;
            string clubId = !string.IsNullOrWhiteSpace(current.seasonTeamId)
                ? current.seasonTeamId : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            CareerProgression.SwapCareerSquadPlayers(clubId, squadSwapIndex, squadSwapIndex);
            showCareerPage(1);
        });
        createTransferOfferButton.onClick.AddListener(() => {
            CareerSaveData transferData = CareerProgression.Data;
            string buyingClubId = !string.IsNullOrWhiteSpace(transferData.seasonTeamId)
                ? transferData.seasonTeamId
                : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            CareerScoutingTarget prospect = transferData.scoutingTargets.Find(x =>
                x != null && x.scoutingStage >= 2 && x.clubId != buyingClubId &&
                !transferData.transferOffers.Exists(o => o != null &&
                    o.playerId == x.playerId && o.status == 0) &&
                !transferData.playerContracts.Exists(c => c != null &&
                    c.playerId == x.playerId && c.active));
            if (prospect != null)
                CareerProgression.CreateTransferOffer(prospect.playerId, buyingClubId);
            showCareerPage(9);
        });
        acceptTransferOfferButton.onClick.AddListener(() => {
            CareerSaveData transferData = CareerProgression.Data;
            CareerTransferOffer pending = transferData.transferOffers.Find(x =>
                x != null && x.status == 0);
            if (pending != null)
                CareerProgression.RespondToTransferOffer(pending.playerId, true);
            showCareerPage(9);
        });
        rejectTransferOfferButton.onClick.AddListener(() => {
            CareerSaveData transferData = CareerProgression.Data;
            CareerTransferOffer pending = transferData.transferOffers.Find(x =>
                x != null && x.status == 0);
            if (pending != null)
                CareerProgression.RespondToTransferOffer(pending.playerId, false);
            showCareerPage(9);
        });
        advanceScoutingButton.onClick.AddListener(() => {
            CareerSaveData scoutingData = CareerProgression.Data;
            string scoutingClubId = !string.IsNullOrWhiteSpace(scoutingData.seasonTeamId)
                ? scoutingData.seasonTeamId
                : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            CareerProgression.EnsureScoutingBoard(scoutingClubId);
            CareerScoutingTarget nextTarget = scoutingData.scoutingTargets.Find(x =>
                x != null && x.scoutingStage < 3);
            if (nextTarget != null)
                CareerProgression.AdvanceScoutingReport(nextTarget.playerId);
            showCareerPage(8);
        });
        careerProfileTab.onClick.AddListener(() => showCareerPage(3));
        careerStatisticsTab.onClick.AddListener(() => showCareerPage(4));
        careerMatchesTab.onClick.AddListener(() => showCareerPage(5));
        careerSeasonTab.onClick.AddListener(() => showCareerPage(6));
        var previousProfilePlayer = CreateMenuButton(careerPanel.transform, "PREVIOUS",
            new Vector2(.055f,.035f), new Vector2(.255f,.115f));
        previousProfilePlayer.onClick.AddListener(() => {
            profilePlayerIndex = (profilePlayerIndex - 1 + homeTeam.Count) % homeTeam.Count;
            showPlayerProfile();
        });
        var nextProfilePlayer = CreateMenuButton(careerPanel.transform, "NEXT",
            new Vector2(.745f,.035f), new Vector2(.945f,.115f));
        nextProfilePlayer.onClick.AddListener(() => {
            profilePlayerIndex = (profilePlayerIndex + 1) % homeTeam.Count;
            showPlayerProfile();
        });
        var playerDevelopmentTab = CreateMenuButton(careerPanel.transform, "FORM",
            new Vector2(.265f,.035f), new Vector2(.375f,.115f));
        playerDevelopmentTab.onClick.AddListener(() => showCareerPage(7));
        var scoutingTab = CreateMenuButton(careerPanel.transform, "SCOUT",
            new Vector2(.63f,.035f), new Vector2(.735f,.115f));
        scoutingTab.onClick.AddListener(() => showCareerPage(8));
        var transferMarketTab = CreateMenuButton(careerPanel.transform, "TRANSFERS",
            new Vector2(.74f,.035f), new Vector2(.88f,.115f));
        transferMarketTab.onClick.AddListener(() => showCareerPage(9));
        var closeCareer = CreateMenuButton(careerPanel.transform, "BACK",
            new Vector2(.38f,.035f), new Vector2(.62f,.115f));
        closeCareer.onClick.AddListener(() => careerPanel.SetActive(false));
        careerButton.onClick.AddListener(() => {
            CareerSaveData currentCareer = CareerProgression.Data;
            string clubId = !string.IsNullOrWhiteSpace(currentCareer.seasonTeamId)
                ? currentCareer.seasonTeamId
                : BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            CareerProgression.EnsureSeason(clubId);
            showCareerPage(0);
            careerPanel.SetActive(true);
        });
        careerPanel.SetActive(false);

        var squadButton = CreateMenuButton(menu.transform, "SQUAD MANAGEMENT", new Vector2(.34f,.20f), new Vector2(.66f,.27f));
        var squadPanel = new GameObject("Squad Management Panel", typeof(Image));
        squadPanel.transform.SetParent(menu.transform, false);
        var squadRect = squadPanel.GetComponent<RectTransform>();
        squadRect.anchorMin = new Vector2(.14f,.08f); squadRect.anchorMax = new Vector2(.86f,.92f);
        squadRect.offsetMin = squadRect.offsetMax = Vector2.zero;
        squadPanel.GetComponent<Image>().color = new Color(.02f,.045f,.07f,.99f);
        CreateMenuText(squadPanel.transform, "SQUAD MANAGEMENT",
            new Vector2(.06f,.86f), new Vector2(.94f,.97f), 30).fontStyle = FontStyle.Bold;
        var rosterText = CreateMenuText(squadPanel.transform, "", new Vector2(.08f,.34f), new Vector2(.92f,.84f), 19);
        rosterText.alignment = TextAnchor.MiddleLeft;
        int homeCaptain = 10, awayCaptain = 9;
        Action refreshRoster = () => {
            System.Text.StringBuilder roster = new System.Text.StringBuilder();
            roster.AppendLine("HOME SQUAD");
            foreach (Transform player in homeTeam) {
                if (player == null) continue;
                FootballerAgent a = player.GetComponent<FootballerAgent>();
                if (a == null) continue;
                roster.AppendLine((a.isCaptain ? "★ " : "   ") + a.number.ToString("00") + "  " + a.displayName);
            }
            roster.AppendLine();
            roster.AppendLine("HOME SUBSTITUTES: " + FormatSubstituteNumbers(homeBench));
            roster.AppendLine("AWAY SUBSTITUTES: " + FormatSubstituteNumbers(awayBench));
            roster.AppendLine("SUBSTITUTIONS USED: HOME " + game.HomeSubstitutionsUsed + "/" +
                MatchRuntime.MaximumSubstitutionsPerTeam + "  |  AWAY " + game.AwaySubstitutionsUsed + "/" +
                MatchRuntime.MaximumSubstitutionsPerTeam);
            roster.AppendLine("SUBSTITUTIONS LEFT: HOME " + game.HomeSubstitutionsRemaining +
                "  |  AWAY " + game.AwaySubstitutionsRemaining);
            roster.AppendLine();
            roster.AppendLine("AWAY CAPTAIN: #" + awayCaptain.ToString("00"));
            roster.AppendLine("HOME CAPTAIN: #" + homeCaptain.ToString("00"));
            rosterText.text = roster.ToString();
        };
        Action<bool> assignCaptain = isHome => {
            List<Transform> team = isHome ? homeTeam : awayTeam;
            int selected = isHome ? homeCaptain : awayCaptain;
            foreach (Transform player in team) {
                if (player == null) continue;
                FootballerAgent a = player.GetComponent<FootballerAgent>();
                if (a == null) continue;
                a.isCaptain = a.number == selected;
            }
            refreshRoster();
        };
        var nextHomeCaptain = CreateMenuButton(squadPanel.transform, "NEXT HOME CAPTAIN",
            new Vector2(.08f,.22f), new Vector2(.46f,.32f));
        nextHomeCaptain.onClick.AddListener(() => {
            homeCaptain = homeCaptain >= 11 ? 2 : homeCaptain + 1;
            assignCaptain(true);
        });
        var nextAwayCaptain = CreateMenuButton(squadPanel.transform, "NEXT AWAY CAPTAIN",
            new Vector2(.54f,.22f), new Vector2(.92f,.32f));
        nextAwayCaptain.onClick.AddListener(() => {
            awayCaptain = awayCaptain >= 11 ? 2 : awayCaptain + 1;
            assignCaptain(false);
        });
        var closeSquad = CreateMenuButton(squadPanel.transform, "BACK",
            new Vector2(.35f,.07f), new Vector2(.65f,.17f));
        closeSquad.onClick.AddListener(() => squadPanel.SetActive(false));
        refreshRoster();
        squadPanel.SetActive(false);
        squadButton.onClick.AddListener(() => { refreshRoster(); squadPanel.SetActive(true); });

        Slider matchDurationSlider = null;
        var startButton = CreateMenuButton(menu.transform, "KICK OFF", new Vector2(.20f,.115f), new Vector2(.48f,.185f));
        startButton.onClick.AddListener(() => {
            // A completed match is terminal. Reinitialize the existing runtime
            // with the newly selected teams before assigning the next fixture ID.
            if (game.IsMatchEnded)
            {
                if (game.ball == null)
                {
                    subtitle.text = "NEXT MATCH COULD NOT START: MATCH BALL IS MISSING.";
                    return;
                }
                game.Initialize(game.ball.gameObject, homeTeam, awayTeam,
                    homeBench, awayBench);
                if (game.IsMatchEnded)
                {
                    subtitle.text = "NEXT MATCH COULD NOT START: MATCH RESET FAILED.";
                    return;
                }
                fullTimePanelShown = false;
                if (fullTimePanel != null)
                    fullTimePanel.SetActive(false);
            }

            // The pre-match roster, team identity, and formation controls must
            // not remain editable when the same menu is reused as the pause menu.
            matchStarted = true;
            nextMatchAutoSaveAt = Time.unscaledTime + MatchAutoSaveIntervalSeconds;
            activeHomeTeamId = BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            activeAwayTeamId = BeALegendTeamCatalog.GetMatchTeamStableId(awayChoice);
            activeMatchId = "match-" + activeHomeTeamId + "-" + activeAwayTeamId + "-" + DateTime.UtcNow.Ticks;
            if (selectedSeasonFixture != null &&
                selectedSeasonFixture.homeTeamId == activeHomeTeamId &&
                selectedSeasonFixture.awayTeamId == activeAwayTeamId &&
                !selectedSeasonFixture.played &&
                game.SetCareerFixtureIdentity(selectedSeasonFixture.fixtureId)) {
                activeMatchId = selectedSeasonFixture.fixtureId;
                selectedSeasonFixture = null;
            }
            BeALegendPlayerSettings.SavePendingChanges();
            matchDurationSlider.interactable = false;
            homeCycle.interactable = false;
            awayCycle.interactable = false;
            homeFormationButton.interactable = false;
            awayFormationButton.interactable = false;
            squadButton.interactable = false;
            AudioListener.pause = false;
            Time.timeScale = 1f;
            menu.SetActive(false);
            if (touchControls != null) touchControls.enabled = true;
        });

        var continueButton = CreateMenuButton(menu.transform, "CONTINUE SAVED MATCH",
            new Vector2(.52f,.115f), new Vector2(.80f,.185f));
        continueButton.onClick.AddListener(() => {
            string homeId = BeALegendTeamCatalog.GetMatchTeamStableId(homeChoice);
            string awayId = BeALegendTeamCatalog.GetMatchTeamStableId(awayChoice);
            string restoreReason;
            if (!game.TryLoadAndRestoreCurrentMatch(homeId, awayId, out restoreReason))
            {
                subtitle.text = "CONTINUE UNAVAILABLE: " + restoreReason;
                return;
            }

            matchStarted = true;
            nextMatchAutoSaveAt = Time.unscaledTime + MatchAutoSaveIntervalSeconds;
            activeMatchId = game.CurrentMatchId;
            activeHomeTeamId = homeId;
            activeAwayTeamId = awayId;
            BeALegendPlayerSettings.SavePendingChanges();
            matchDurationSlider.interactable = false;
            homeCycle.interactable = false;
            awayCycle.interactable = false;
            homeFormationButton.interactable = false;
            awayFormationButton.interactable = false;
            squadButton.interactable = false;
            AudioListener.pause = Time.timeScale <= 0f;
            menu.SetActive(false);
            if (touchControls != null) touchControls.enabled = true;
        });

        var settingsButton = CreateMenuButton(menu.transform, "SETTINGS", new Vector2(.20f,.035f), new Vector2(.48f,.105f));
        var saveMatchButton = CreateMenuButton(menu.transform, "SAVE MATCH",
            new Vector2(.52f,.035f), new Vector2(.80f,.105f));
        saveMatchButton.onClick.AddListener(() => {
            if (!matchStarted || game.IsMatchEnded)
                return;
            string saveReason;
            if (string.IsNullOrEmpty(activeMatchId))
                activeMatchId = "match-" + activeHomeTeamId + "-" + activeAwayTeamId + "-" + DateTime.UtcNow.Ticks;
            if (game.TrySaveCurrentMatch(activeMatchId, activeHomeTeamId, activeAwayTeamId, out saveReason))
            {
                nextMatchAutoSaveAt = Time.unscaledTime + MatchAutoSaveIntervalSeconds;
                subtitle.text = "MATCH SAVED - YOU CAN CONTINUE IT LATER";
            }
            else
                subtitle.text = "SAVE FAILED: " + saveReason;
        });
        saveMatchButton.gameObject.SetActive(false);
        var settingsPanel = new GameObject("Settings Panel", typeof(Image));
        settingsPanel.transform.SetParent(menu.transform, false);
        var settingsRect = settingsPanel.GetComponent<RectTransform>();
        settingsRect.anchorMin = new Vector2(.18f,.10f); settingsRect.anchorMax = new Vector2(.82f,.90f);
        settingsRect.offsetMin = settingsRect.offsetMax = Vector2.zero;
        settingsPanel.GetComponent<Image>().color = new Color(.025f,.055f,.085f,.98f);
        settingsPanel.SetActive(false);

        var settingsTitle = CreateMenuText(settingsPanel.transform, "MATCH SETTINGS",
            new Vector2(.08f,.82f), new Vector2(.92f,.96f), 34);
        settingsTitle.fontStyle = FontStyle.Bold;
        CreateSettingSlider(settingsPanel.transform, "MASTER VOLUME", .08f, .66f, AudioListener.volume,
            value => { AudioListener.volume = value; BeALegendPlayerSettings.SetMasterVolume(value); },
            value => "MASTER VOLUME  " + Mathf.RoundToInt(value * 100f) + "%");
        CreateSettingSlider(settingsPanel.transform, "CAMERA HEIGHT", .08f, .47f, broadcastCamera.height,
            value => { broadcastCamera.height = value; BeALegendPlayerSettings.SetCameraHeight(value); },
            value => "CAMERA HEIGHT  " + value.ToString("0.0") + "m", 12f, 35f);
        CreateSettingSlider(settingsPanel.transform, "CAMERA SIDELINE", .08f, .28f, broadcastCamera.sidelineOffset,
            value => { broadcastCamera.sidelineOffset = value; BeALegendPlayerSettings.SetCameraSidelineOffset(value); },
            value => "CAMERA SIDELINE  " + value.ToString("0.0") + "m", -70f, -30f);
        matchDurationSlider = CreateSettingSlider(settingsPanel.transform, "MATCH DURATION", .08f, .10f,
            game.matchLengthMinutes,
            value => {
                if (game.TrySetMatchDurationMinutes(value))
                    BeALegendPlayerSettings.SetMatchDurationMinutes(value);
            },
            value => "MATCH DURATION  " + value.ToString("0") + " MIN",
            BeALegendPlayerSettings.MinimumMatchDurationMinutes,
            BeALegendPlayerSettings.MaximumMatchDurationMinutes, true);
        var closeSettings = CreateMenuButton(settingsPanel.transform, "BACK", new Vector2(.35f,.02f), new Vector2(.65f,.08f));
        closeSettings.onClick.AddListener(() => {
            BeALegendPlayerSettings.SavePendingChanges();
            settingsPanel.SetActive(false);
        });
        settingsButton.onClick.AddListener(() => settingsPanel.SetActive(true));

        var pauseButton = CreateMenuButton(canvas.transform, "PAUSE", new Vector2(.88f,.91f), new Vector2(.985f,.985f));
        pauseButton.onClick.AddListener(() => {
            // Half-time and full-time are terminal pause states owned by
            // MatchRuntime; the pause control must not resume simulation there.
            if (game.IsHalfTime || game.IsMatchEnded)
                return;

            bool paused = Time.timeScale > 0f;
            AudioListener.pause = paused;
            Time.timeScale = paused ? 0f : 1f;
            menu.SetActive(paused);
            if (touchControls != null) touchControls.enabled = !paused;
            saveMatchButton.gameObject.SetActive(paused && matchStarted && !game.IsMatchEnded);
            if (paused) subtitle.text = "MATCH PAUSED";
            else subtitle.text = "THE ROAD TO FOOTBALL LEGEND";
        });

        // Full-time presentation is a separate terminal overlay. It never
        // resumes the ended match; navigation returns to the existing career hub.
        fullTimePanel = new GameObject("Full Time Results Overlay", typeof(Image));
        fullTimePanel.transform.SetParent(canvas.transform, false);
        RectTransform fullTimeRect = fullTimePanel.GetComponent<RectTransform>();
        fullTimeRect.anchorMin = new Vector2(.12f,.10f);
        fullTimeRect.anchorMax = new Vector2(.88f,.90f);
        fullTimeRect.offsetMin = fullTimeRect.offsetMax = Vector2.zero;
        fullTimePanel.GetComponent<Image>().color = new Color(.008f,.025f,.045f,.985f);
        Text fullTimeTitle = CreateMenuText(fullTimePanel.transform, "FULL TIME",
            new Vector2(.06f,.84f), new Vector2(.94f,.97f), 42);
        fullTimeTitle.fontStyle = FontStyle.Bold;
        fullTimeSummaryText = CreateMenuText(fullTimePanel.transform, "",
            new Vector2(.07f,.25f), new Vector2(.93f,.82f), 23);
        fullTimeSummaryText.alignment = TextAnchor.UpperCenter;
        fullTimeSummaryText.horizontalOverflow = HorizontalWrapMode.Wrap;
        fullTimeSummaryText.verticalOverflow = VerticalWrapMode.Overflow;

        var openCareerAfterMatch = CreateMenuButton(fullTimePanel.transform,
            "CAREER HUB", new Vector2(.08f,.07f), new Vector2(.46f,.19f));
        openCareerAfterMatch.onClick.AddListener(() => {
            fullTimePanel.SetActive(false);
            if (touchControls != null) touchControls.enabled = false;
            menu.SetActive(true);
            careerButton.onClick.Invoke();
        });
        var openHistoryAfterMatch = CreateMenuButton(fullTimePanel.transform,
            "MATCH HISTORY", new Vector2(.54f,.07f), new Vector2(.92f,.19f));
        openHistoryAfterMatch.onClick.AddListener(() => {
            fullTimePanel.SetActive(false);
            menu.SetActive(true);
            careerButton.onClick.Invoke();
            careerMatchesTab.onClick.Invoke();
        });
        fullTimePanel.SetActive(false);

        // The game world is ready behind the title screen; simulation begins
        // only after the player presses Kick Off.
        Time.timeScale = 0f;
        AudioListener.pause = true;
    }

    static string FormatSubstituteNumbers(List<Transform> bench)
    {
        if (bench == null || bench.Count == 0)
            return "NONE";

        List<string> numbers = new List<string>();
        foreach (Transform substitute in bench)
        {
            if (substitute == null)
                continue;
            FootballerAgent agent = substitute.GetComponent<FootballerAgent>();
            if (agent == null)
                continue;
            numbers.Add(agent.number.ToString("00"));
        }

        return numbers.Count > 0 ? string.Join("  ", numbers.ToArray()) : "NONE";
    }

    void ApplyTeamFormation(List<Transform> players, int formation, bool isHome)
    {
        if (players == null) return;
        float ownHalf = isHome ? -1f : 1f;
        float attack = -ownHalf;
        float[] defenderZ = { -25f, -8f, 8f, 25f };
        float[] midfield433Z = { -17f, 0f, 17f };
        float[] midfield442Z = { -25f, -8f, 8f, 25f };
        float[] forward433Z = { -19f, 0f, 19f };
        float[] forward442Z = { -10f, 10f };
        float[] midfield4231Z = { -11f, 11f };
        float[] attackingMidZ = { -20f, 0f, 20f };

        foreach (Transform player in players)
        {
            if (player == null) continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent == null) continue;
            int shirt = agent.number;
            float x;
            float z = 0f;
            FootballerTacticalRole tacticalRole = FootballerTacticalRole.CentralMidfielder;

            if (shirt == 1)
            {
                tacticalRole = FootballerTacticalRole.Goalkeeper;
                x = ownHalf * 46f;
            }
            else if (shirt >= 2 && shirt <= 5)
            {
                tacticalRole = FootballerTacticalRole.Defender;
                int slot = shirt - 2;
                x = ownHalf * 31f;
                z = defenderZ[slot];
            }
            else if (formation == 0) // 4-3-3
            {
                if (shirt <= 8)
                {
                    int slot = Mathf.Clamp(shirt - 6, 0, 2);
                    tacticalRole = shirt == 7
                        ? FootballerTacticalRole.HoldingMidfielder
                        : FootballerTacticalRole.CentralMidfielder;
                    x = ownHalf * 17f;
                    z = midfield433Z[slot];
                }
                else
                {
                    int slot = Mathf.Clamp(shirt - 9, 0, 2);
                    tacticalRole = shirt == 10
                        ? FootballerTacticalRole.Forward
                        : FootballerTacticalRole.WideForward;
                    x = ownHalf * 7f;
                    z = forward433Z[slot];
                }
            }
            else if (formation == 1) // 4-4-2
            {
                if (shirt <= 9)
                {
                    int slot = Mathf.Clamp(shirt - 6, 0, 3);
                    tacticalRole = shirt == 7
                        ? FootballerTacticalRole.HoldingMidfielder
                        : shirt == 8 ? FootballerTacticalRole.CentralMidfielder
                        : FootballerTacticalRole.WideMidfielder;
                    x = ownHalf * 19f;
                    z = midfield442Z[slot];
                }
                else
                {
                    tacticalRole = FootballerTacticalRole.Forward;
                    int slot = Mathf.Clamp(shirt - 10, 0, 1);
                    x = ownHalf * 7f;
                    z = forward442Z[slot];
                }
            }
            else // 4-2-3-1
            {
                if (shirt <= 7)
                {
                    tacticalRole = FootballerTacticalRole.HoldingMidfielder;
                    int slot = Mathf.Clamp(shirt - 6, 0, 1);
                    x = ownHalf * 20f;
                    z = midfield4231Z[slot];
                }
                else if (shirt <= 10)
                {
                    tacticalRole = FootballerTacticalRole.AttackingMidfielder;
                    int slot = Mathf.Clamp(shirt - 8, 0, 2);
                    x = ownHalf * 10f;
                    z = attackingMidZ[slot];
                }
                else
                {
                    tacticalRole = FootballerTacticalRole.Forward;
                    x = ownHalf * 5f;
                    z = 0f;
                }
            }

            agent.SetTacticalRole(tacticalRole);
            Vector3 position = new Vector3(x, 0.9f, z);
            Vector3 facing = new Vector3(attack, 0f, 0f);
            agent.SetFormationPosition(position, facing);
        }
    }

    static Vector2 GetCareerFormationMapAnchor(Vector3 formationPosition)
    {
        return new Vector2(
            Mathf.Clamp01(.5f + formationPosition.z / 76f),
            Mathf.Clamp01(.5f - formationPosition.x / 112f));
    }

    static float GetRoleLaneOffset(int ordinal, int count, float halfWidth)
    {
        if (count <= 1) return 0f;
        return -halfWidth + (2f * halfWidth * ordinal / (count - 1));
    }

    static void ApplyCareerTacticalRoles(List<Transform> starters, string clubId,
        int formation, bool isHome)
    {
        if (starters == null) return;
        CareerClubSquadSelection selection = CareerProgression.GetCareerSquadSelection(clubId);
        float ownHalf = isHome ? -1f : 1f;
        float attack = -ownHalf;
        int roleCount = Enum.GetValues(typeof(FootballerTacticalRole)).Length;
        FootballerTacticalRole[] roles = new FootballerTacticalRole[starters.Count];
        int[] counts = new int[roleCount];
        int[] ordinals = new int[starters.Count];

        for (int i = 0; i < starters.Count; i++)
        {
            Transform player = starters[i];
            FootballerAgent agent = player != null ? player.GetComponent<FootballerAgent>() : null;
            if (agent == null) continue;
            int savedRole = selection != null && selection.startingRoles != null &&
                i < selection.startingRoles.Count ? selection.startingRoles[i] : -1;
            FootballerTacticalRole role = agent.TacticalRole;
            if (savedRole >= 0 && savedRole < roleCount &&
                (i > 0 || savedRole == (int)FootballerTacticalRole.Goalkeeper) &&
                (i == 0 || savedRole != (int)FootballerTacticalRole.Goalkeeper))
                role = (FootballerTacticalRole)savedRole;
            if (i == 0) role = FootballerTacticalRole.Goalkeeper;
            if ((int)role < 0 || (int)role >= roleCount)
                role = FootballerTacticalRole.CentralMidfielder;
            roles[i] = role;
            ordinals[i] = counts[(int)role]++;
        }

        for (int i = 0; i < starters.Count; i++)
        {
            Transform player = starters[i];
            if (player == null) continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent == null) continue;
            FootballerTacticalRole role = roles[i];
            int ordinal = ordinals[i];
            int count = Mathf.Max(1, counts[(int)role]);
            float x;
            float z;
            float width;
            switch (role)
            {
                case FootballerTacticalRole.Goalkeeper:
                    x = ownHalf * 46f; z = 0f; break;
                case FootballerTacticalRole.Defender:
                    x = ownHalf * 31f; width = 25f;
                    z = GetRoleLaneOffset(ordinal, count, width); break;
                case FootballerTacticalRole.HoldingMidfielder:
                    x = ownHalf * (formation == 2 ? 20f : 19f); width = 11f;
                    z = GetRoleLaneOffset(ordinal, count, width); break;
                case FootballerTacticalRole.CentralMidfielder:
                    x = ownHalf * (formation == 0 ? 17f : 20f); width = 17f;
                    z = GetRoleLaneOffset(ordinal, count, width); break;
                case FootballerTacticalRole.WideMidfielder:
                    x = ownHalf * 19f; width = 25f;
                    z = GetRoleLaneOffset(ordinal, count, width); break;
                case FootballerTacticalRole.AttackingMidfielder:
                    x = ownHalf * (formation == 2 ? 10f : 13f); width = 20f;
                    z = GetRoleLaneOffset(ordinal, count, width); break;
                case FootballerTacticalRole.Forward:
                    x = ownHalf * (formation == 1 ? 7f : 6f); width = 10f;
                    z = GetRoleLaneOffset(ordinal, count, width); break;
                default:
                    x = ownHalf * 7f; width = 19f;
                    z = GetRoleLaneOffset(ordinal, count, width); break;
            }
            agent.SetTacticalRole(role);
            string stablePlayerId = selection != null && selection.startingXI != null &&
                i < selection.startingXI.Count ? selection.startingXI[i] : agent.StablePlayerId;
            CareerFormationPlayerPosition manualPosition =
                selection != null && selection.formationPositions != null
                    ? selection.formationPositions.Find(saved =>
                        saved != null && saved.playerId == stablePlayerId)
                    : null;
            if (manualPosition != null)
            {
                if (role == FootballerTacticalRole.Goalkeeper)
                {
                    x = ownHalf * Mathf.Clamp(manualPosition.localX, 40f, 49f);
                    z = Mathf.Clamp(manualPosition.lateralZ, -7.32f, 7.32f);
                }
                else
                {
                    x = ownHalf * Mathf.Clamp(manualPosition.localX, -44f, 39f);
                    z = Mathf.Clamp(manualPosition.lateralZ, -33.5f, 33.5f);
                }
            }
            agent.SetFormationPosition(new Vector3(x, 0.9f, z),
                new Vector3(attack, 0f, 0f));
        }
    }

    static string TacticalRoleLabel(int role)
    {
        if (role < 0 || role >= Enum.GetValues(typeof(FootballerTacticalRole)).Length)
            return "FORMATION DEFAULT";
        return ((FootballerTacticalRole)role).ToString().ToUpperInvariant()
            .Replace("HOLDINGMIDFIELDER", "HOLDING MIDFIELDER")
            .Replace("CENTRALMIDFIELDER", "CENTRAL MIDFIELDER")
            .Replace("WIDEMIDFIELDER", "WIDE MIDFIELDER")
            .Replace("ATTACKINGMIDFIELDER", "ATTACKING MIDFIELDER")
            .Replace("WIDEFORWARD", "WIDE FORWARD");
    }

    void ApplyTeamIdentity(List<Transform> starters, List<Transform> substitutes,
        int teamIndex, bool isHome)
    {
        IList<string> selectedStarters = null;
        IList<string> selectedSubstitutes = null;
        if (isHome)
        {
            CareerClubSquadSelection selection = CareerProgression.GetCareerSquadSelection(
                BeALegendTeamCatalog.GetMatchTeamStableId(teamIndex));
            if (selection != null)
            {
                selectedStarters = selection.startingXI;
                selectedSubstitutes = selection.substitutes;
            }
        }
        ApplyRosterIdentity(starters, teamIndex, isHome, selectedStarters, true);
        ApplyRosterIdentity(substitutes, teamIndex, isHome, selectedSubstitutes, false);
    }

    static void ApplyRosterIdentity(List<Transform> players, int teamIndex, bool isHome,
        IList<string> selectedPlayerIds, bool activeOnPitch)
    {
        if (players == null)
            return;

        string side = isHome ? "HOME" : "AWAY";
        string clubName = BeALegendTeamCatalog.GetMatchTeamName(teamIndex);
        for (int i = 0; i < players.Count; i++)
        {
            Transform player = players[i];
            if (player == null)
                continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent == null)
                continue;

            string stableId = selectedPlayerIds != null
                ? (i < selectedPlayerIds.Count ? selectedPlayerIds[i] : string.Empty)
                : BeALegendTeamCatalog.GetMatchStablePlayerId(teamIndex, agent.number);
            int rosterShirt = BeALegendTeamCatalog.GetMatchRosterSlotForPlayer(stableId, teamIndex);
            string playerName = rosterShirt > 0
                ? BeALegendTeamCatalog.GetMatchPlayerName(teamIndex, rosterShirt)
                : string.Empty;
            if (string.IsNullOrWhiteSpace(stableId) || rosterShirt < 1 ||
                string.IsNullOrWhiteSpace(playerName))
            {
                agent.displayName = "VACANT ROSTER SLOT";
                player.gameObject.name = side + " " + clubName + " #" +
                    agent.number.ToString("00") + " - VACANT";
                player.gameObject.SetActive(false);
                continue;
            }

            // The same identity routine serves the starting XI and the bench.
            // Keep valid substitutes inactive until MatchRuntime accepts a substitution.
            player.gameObject.SetActive(activeOnPitch);
            if (!agent.SetStablePlayerId(stableId))
                Debug.LogError("Could not assign stable roster identity to " + player.name, player);
            agent.displayName = playerName;
            player.gameObject.name = side + " " + clubName + " #" +
                rosterShirt.ToString("00") + " - " + playerName;
        }
    }

    static readonly int BaseColorPropertyId = Shader.PropertyToID("_BaseColor");
    static readonly int ColorPropertyId = Shader.PropertyToID("_Color");

    void ApplyTeamKit(List<Transform> players, Color kitColor)
    {
        if (players == null) return;
        MaterialPropertyBlock propertyBlock = new MaterialPropertyBlock();
        foreach (Transform player in players)
        {
            if (player == null) continue;
            foreach (Renderer visual in player.GetComponentsInChildren<Renderer>(true))
            {
                if (visual is SkinnedMeshRenderer) continue;
                Material shared = visual.sharedMaterial;
                if (shared == null) continue;

                propertyBlock.Clear();
                visual.GetPropertyBlock(propertyBlock);
                bool hasColorProperty = false;
                if (shared.HasProperty(BaseColorPropertyId))
                {
                    propertyBlock.SetColor(BaseColorPropertyId, kitColor);
                    hasColorProperty = true;
                }
                if (shared.HasProperty(ColorPropertyId))
                {
                    propertyBlock.SetColor(ColorPropertyId, kitColor);
                    hasColorProperty = true;
                }
                if (hasColorProperty)
                    visual.SetPropertyBlock(propertyBlock);
            }
        }
    }

    Text CreateMenuText(Transform parent, string caption, Vector2 anchorMin, Vector2 anchorMax, int fontSize)
    {
        var textObject = new GameObject(caption, typeof(Text));
        textObject.transform.SetParent(parent, false);
        var rect = textObject.GetComponent<RectTransform>();
        rect.anchorMin = anchorMin; rect.anchorMax = anchorMax;
        rect.offsetMin = rect.offsetMax = Vector2.zero;
        var label = textObject.GetComponent<Text>();
        label.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        label.text = caption; label.fontSize = fontSize;
        label.alignment = TextAnchor.MiddleCenter; label.color = Color.white;
        return label;
    }

    Slider CreateSettingSlider(Transform parent, string caption, float left, float y, float initialValue,
        Action<float> onChanged, Func<float, string> format, float minValue = 0f,
        float maxValue = 1f, bool wholeNumbers = false)
    {
        var label = CreateMenuText(parent, format(initialValue),
            new Vector2(left, y + .055f), new Vector2(1f - left, y + .15f), 20);
        var sliderObject = new GameObject(caption + " Slider", typeof(RectTransform), typeof(Image), typeof(Slider));
        sliderObject.transform.SetParent(parent, false);
        var rect = sliderObject.GetComponent<RectTransform>();
        rect.anchorMin = new Vector2(left + .04f, y); rect.anchorMax = new Vector2(1f - left - .04f, y + .045f);
        rect.offsetMin = rect.offsetMax = Vector2.zero;
        var background = sliderObject.GetComponent<Image>();
        background.color = new Color(.18f,.24f,.30f,1f);
        var fillObject = new GameObject("Fill", typeof(RectTransform), typeof(Image));
        fillObject.transform.SetParent(sliderObject.transform, false);
        var fillRect = fillObject.GetComponent<RectTransform>();
        fillRect.anchorMin = Vector2.zero; fillRect.anchorMax = Vector2.one;
        fillRect.offsetMin = fillRect.offsetMax = Vector2.zero;
        fillObject.GetComponent<Image>().color = new Color(.12f,.58f,.88f,1f);
        var slider = sliderObject.GetComponent<Slider>();
        slider.minValue = minValue; slider.maxValue = maxValue;
        slider.wholeNumbers = wholeNumbers; slider.direction = Slider.Direction.LeftToRight;
        slider.fillRect = fillRect; slider.targetGraphic = background;
        slider.value = Mathf.Clamp(initialValue, minValue, maxValue);
        slider.onValueChanged.AddListener(value => { onChanged(value); label.text = format(value); });
        onChanged(slider.value);
        return slider;
    }

    Button CreateMenuButton(Transform parent, string caption, Vector2 anchorMin, Vector2 anchorMax)
    {
        var buttonObject = new GameObject(caption + " Button", typeof(Image), typeof(Button));
        buttonObject.transform.SetParent(parent, false);
        var rect = buttonObject.GetComponent<RectTransform>();
        rect.anchorMin = anchorMin; rect.anchorMax = anchorMax;
        rect.offsetMin = rect.offsetMax = Vector2.zero;
        buttonObject.GetComponent<Image>().color = new Color(.08f,.42f,.72f,.96f);
        var labelObject = new GameObject("Label", typeof(Text));
        labelObject.transform.SetParent(buttonObject.transform, false);
        var labelRect = labelObject.GetComponent<RectTransform>();
        labelRect.anchorMin = Vector2.zero; labelRect.anchorMax = Vector2.one;
        labelRect.offsetMin = labelRect.offsetMax = Vector2.zero;
        var label = labelObject.GetComponent<Text>();
        label.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        label.text = caption; label.fontSize = 26; label.fontStyle = FontStyle.Bold;
        label.alignment = TextAnchor.MiddleCenter; label.color = Color.white;
        return buttonObject.GetComponent<Button>();
    }
}