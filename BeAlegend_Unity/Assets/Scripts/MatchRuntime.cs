using UnityEngine;
using System;
using UnityEngine.UI;
using System.Collections.Generic;

public class MatchRuntime : MonoBehaviour
{
    public Rigidbody ball; public Transform[] home, away; public Text scoreText, careerText;
    readonly List<Transform> homeBench = new List<Transform>();
    readonly List<Transform> awayBench = new List<Transform>();
    int nextHomeBenchIndex, nextAwayBenchIndex;
    public const int MaximumSubstitutionsPerTeam = 5;
    int homeSubstitutionsUsed, awaySubstitutionsUsed;
    public int HomeSubstitutionsUsed => homeSubstitutionsUsed;
    public int AwaySubstitutionsUsed => awaySubstitutionsUsed;
    public int HomeSubstitutionsRemaining => Mathf.Max(0, MaximumSubstitutionsPerTeam - homeSubstitutionsUsed);
    public int AwaySubstitutionsRemaining => Mathf.Max(0, MaximumSubstitutionsPerTeam - awaySubstitutionsUsed);
    public int NextHomeSubstituteNumber => FindNextAvailableBenchNumber(homeBench, nextHomeBenchIndex, true);
    public int NextAwaySubstituteNumber => FindNextAvailableBenchNumber(awayBench, nextAwayBenchIndex, false);
    public int homeScore, awayScore; public float matchLengthMinutes = 90f;
    /// <summary>Stable identity of the currently loaded or saved logical match.</summary>
    public string CurrentMatchId { get; private set; }
    public string homeTeamName = "HOME", awayTeamName = "AWAY";
    FootballerAgent pendingBallContactOwner;
    FootballerAgent lastBallTouchPlayer;
    string pendingPassPlayerId;
    string pendingShotPlayerId;
    readonly List<CareerMatchPlayerStats> matchPlayerStats = new List<CareerMatchPlayerStats>();
    bool pendingGoalkeeperContact;
    bool pendingGoalkeeperContactIsCatch;
    Vector3 pendingGoalkeeperContactImpulse;
    float pendingGoalkeeperHoldDuration;
    float pendingGoalkeeperContactExpiresAt;
    FootballerAgent pendingSlideTackleOwner;
    Transform pendingSlideTackleTarget;
    Vector3 pendingSlideTackleDirection;
    bool pendingSlideTackleCleanWin;
    bool pendingSlideTacklePoke;
    float pendingSlideTackleAttack;
    float pendingSlideTackleExpiresAt;
    FootballerAgent goalkeeperBallHolder;
    bool goalkeeperBallHoldActive;
    float goalkeeperBallHoldUntil;
    bool ballWasKinematicBeforeGoalkeeperHold;
    bool ballDetectCollisionsBeforeGoalkeeperHold;
    bool ballUseGravityBeforeGoalkeeperHold;
    float elapsed, restartDelay, nextTackleTime, nextDribbleTime;
    float lastSprintUseTime;
    int controlledIndex = -1;
    Vector2 mobileMove;
    bool sprintHeld, shieldHeld, matchEnded;
    bool halfTimeActive;
    bool secondHalfStarted;
    bool teamsSwitchedEnds;
    bool openingKickoffTeamHome = true;
    bool kickoffTeamHome = true;
    bool kickoffPending;
    FootballerAgent kickoffTaker;
    enum SetPieceKind { None, ThrowIn, Corner, GoalKick, FreeKick }
    SetPieceKind setPieceKind;
    bool setPieceActive;
    bool setPieceTeamHome;
    bool setPieceIsIndirectFreeKick;
    bool lastTouchHome = true;
    float lastBallTouchAt = -10f;
    float lastGoalkeeperParryAt = -10f;
    bool lastGoalkeeperParryHome;
    FootballerAgent goalkeeperReboundRunner;
    bool goalkeeperReboundRunnerHome;
    float goalkeeperReboundRunnerParryAt = -10f;
    float nextGoalkeeperReboundRunnerEvaluationAt;
    const float GoalkeeperReboundRunnerRecheckInterval = 0.22f;
    const float GoalkeeperReboundRunnerSwitchAdvantage = 2.25f;

    readonly Dictionary<FootballerAgent, int> yellowCards =
        new Dictionary<FootballerAgent, int>();
    readonly HashSet<FootballerAgent> sentOffPlayers =
        new HashSet<FootballerAgent>();
    // A substituted-out player cannot re-enter during the same match.
    readonly HashSet<FootballerAgent> substitutedOutPlayers =
        new HashSet<FootballerAgent>();
    readonly List<FootballerAgent> offsideCandidates =
        new List<FootballerAgent>();
    readonly List<float> offsideDefenderProgressCache = new List<float>(16);
    // Reusable workspace for deterministic team-wide defensive marking assignments.
    readonly List<FootballerAgent> defensiveMarkingDefenders = new List<FootballerAgent>(16);
    readonly List<FootballerAgent> defensiveMarkingAttackers = new List<FootballerAgent>(16);
    readonly bool[] defensiveMarkingDefenderAssigned = new bool[32];
    readonly bool[] defensiveMarkingAttackerAssigned = new bool[32];
    readonly float[,] defensiveMarkingScores = new float[32, 32];
    // Reusable cross-defence workspace: near post, far post, six-yard centre, penalty spot.
    readonly List<FootballerAgent> defensiveCrossDefenders = new List<FootballerAgent>(16);
    readonly Vector3[] defensiveCrossZones = new Vector3[4];
    readonly bool[] defensiveCrossDefenderAssigned = new bool[32];
    static readonly float[] FreeKickWallOffsets = { -1.65f, -0.55f, 0.55f, 1.65f };
    readonly HashSet<Transform> freeKickWallChosenPlayers = new HashSet<Transform>();
    bool offsideCheckActive;
    bool offsideTeamHome;

    bool advantageActive;
    bool advantageTeamHome;
    bool advantageTeamTouched;
    bool advantageOpponentTouched;
    float advantageExpiresAt;
    Vector3 advantageFoulPosition;

    string refereeStatusText;
    float refereeStatusUntil;
    float setPieceReadyAt;
    FootballerAgent setPieceTaker;
    Vector3 previousBallPosition;
    bool hasPreviousBallPosition;
    int setPieceSideSign;
    int setPieceGoalSign;
    BroadcastCamera broadcastCamera;
    Transform[] collisionPlayersCache;
    Vector3[] collisionCorrectionsCache;
    FootballerAgent[] collisionAgentsCache;
    float sprintStamina = 100f;
    const float SprintDrainPerSecond = 24f;
    const float SprintRecoveryPerSecond = 13f;
    const float SprintRecoveryDelay = 0.65f;
    public float SprintStaminaNormalized => sprintStamina / 100f;
    public bool IsSprintHeld => !shieldHeld && !kickoffPending && !setPieceActive &&
        restartDelay <= 0f && !halfTimeActive && !matchEnded && sprintStamina > 0.5f &&
        (sprintHeld || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift));
    public bool IsShieldHeld => !IsPlayerInputLocked && shieldHeld;
    public bool IsMatchEnded => matchEnded;
    public bool IsHalfTime => halfTimeActive;
    public bool IsSecondHalf => secondHalfStarted && !matchEnded;
    public bool AreTeamsSwitchedEnds => teamsSwitchedEnds;
    public int CurrentHalf => secondHalfStarted ? 2 : 1;
    public float MatchClockMinutes => Mathf.Clamp(
        elapsed / Mathf.Max(1f, MatchClockFullDurationSeconds) * 90f, 0f, 90f);
    public float MatchClockSeconds => MatchClockMinutes * 60f;
    public float MatchClockHalfDurationSeconds => GetSafeMatchLengthMinutes() * 30f;
    public float MatchClockFullDurationSeconds => GetSafeMatchLengthMinutes() * 60f;
    public bool CanChangeMatchDuration => kickoffPending && !matchEnded &&
        !halfTimeActive && !secondHalfStarted && elapsed <= 0.001f;
    public string MatchPeriodText => matchEnded ? "FULL TIME" :
        halfTimeActive ? "HALF TIME" : secondHalfStarted ? "2ND HALF" : "1ST HALF";
    public bool IsRestarting => restartDelay > 0f || matchEnded || halfTimeActive;
    public bool IsKickoffPending => kickoffPending;
    public bool IsSetPiecePending => setPieceActive;
    public bool IsOffsideCandidate(FootballerAgent player) =>
        offsideCheckActive && player != null && player.match == this &&
        IsCurrentMatchRosterPlayer(player) &&
        player.isActiveAndEnabled && player.gameObject.activeInHierarchy &&
        !player.IsSentOff && player.home == offsideTeamHome &&
        offsideCandidates.Contains(player);
    public string RefereeStatusText =>
        Time.time <= refereeStatusUntil ? refereeStatusText : "";
    public float SetPieceTimeRemaining => Mathf.Max(0f, setPieceReadyAt - Time.time);
    public string SetPieceStatusText
    {
        get
        {
            string restart = setPieceKind == SetPieceKind.FreeKick
                ? (setPieceIsIndirectFreeKick ? "INDIRECT FREE KICK" : "FREE KICK") :
                setPieceKind == SetPieceKind.ThrowIn ? "THROW-IN" :
                setPieceKind == SetPieceKind.Corner ? "CORNER KICK" :
                setPieceKind == SetPieceKind.GoalKick ? "GOAL KICK" : "";
            string instruction = setPieceKind == SetPieceKind.FreeKick && setPieceTeamHome
                ? (setPieceIsIndirectFreeKick ? "  PASS ONLY" : "  SHOOT / PASS") : "";
            return string.IsNullOrEmpty(restart) ? "" :
                restart + "  " + (setPieceTeamHome ? "HOME" : "AWAY") + instruction +
                (SetPieceTimeRemaining > 0f ? "  " + Mathf.CeilToInt(SetPieceTimeRemaining).ToString() : "  READY");
        }
    }
    public bool IsSetPieceTaker(FootballerAgent player) =>
        setPieceActive && IsEligibleRestartPlayer(player) &&
        player.home == setPieceTeamHome && setPieceTaker == player;
    public bool TrySetMatchDurationMinutes(float minutes)
    {
        if (!CanChangeMatchDuration || float.IsNaN(minutes) || float.IsInfinity(minutes))
            return false;
        matchLengthMinutes = Mathf.Clamp(minutes,
            BeALegendPlayerSettings.MinimumMatchDurationMinutes,
            BeALegendPlayerSettings.MaximumMatchDurationMinutes);
        return true;
    }

    float GetSafeMatchLengthMinutes()
    {
        if (float.IsNaN(matchLengthMinutes) || float.IsInfinity(matchLengthMinutes))
            return 90f;
        return Mathf.Clamp(matchLengthMinutes, 1f, 120f);
    }

    public bool TryGetDefensiveCrossCoverTarget(
        FootballerAgent requestingDefender, Vector3 ballPosition, float attack,
        bool allowLooseRebound, out Vector3 coverTarget)
    {
        coverTarget = Vector3.zero;
        if (requestingDefender == null || requestingDefender.match != this ||
            !requestingDefender.isActiveAndEnabled ||
            !requestingDefender.gameObject.activeInHierarchy ||
            requestingDefender.IsSentOff || requestingDefender.IsRecoveringBalance ||
            requestingDefender.IsGoalkeeper || ball == null ||
            !IsFiniteVector(ballPosition) || !IsFiniteVector(ball.velocity))
            return false;

        Vector3 ballVelocity = ball.velocity;
        // Only organize the box for an airborne delivery travelling toward this team's goal.
        if (ballPosition.y < 2.2f || ballPosition.y > 9f ||
            ballVelocity.y > 2.4f || ballVelocity.x * attack > -1.25f)
            return false;

        float discriminant = ballVelocity.y * ballVelocity.y +
            19.6f * (ballPosition.y - 0.9f);
        if (discriminant < 0f) return false;
        float flightTime = (ballVelocity.y + Mathf.Sqrt(discriminant)) / 9.8f;
        if (flightTime < 0.15f || flightTime > 2.15f) return false;

        Vector3 landingPoint = ballPosition + ballVelocity * flightTime;
        float ownGoalX = -attack * 49.2f;
        float landingDepth = (landingPoint.x - ownGoalX) * attack;
        if (landingDepth < 1.5f || landingDepth > 18.5f ||
            Mathf.Abs(landingPoint.z) > 13f)
            return false;

        // A wide origin or meaningful lateral travel distinguishes a delivery
        // into the box from a straight central clearance or long shot.
        if (Mathf.Abs(ballPosition.z) < 5.2f &&
            Mathf.Abs(ballVelocity.z) < 1.45f &&
            Mathf.Abs(landingPoint.z) < 4.2f)
            return false;

        Transform[] defendingTeam = requestingDefender.home ? home : away;
        if (defendingTeam == null) return false;
        defensiveCrossDefenders.Clear();
        for (int i = 0; i < defendingTeam.Length && defensiveCrossDefenders.Count < 32; i++)
        {
            Transform candidate = defendingTeam[i];
            if (candidate == null || !candidate.gameObject.activeInHierarchy) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != this ||
                agent.home != requestingDefender.home || !agent.isActiveAndEnabled ||
                agent.IsSentOff || agent.IsRecoveringBalance || agent.IsGoalkeeper ||
                !IsFiniteVector(candidate.position))
                continue;
            defensiveCrossDefenders.Add(agent);
        }
        int defenderCount = defensiveCrossDefenders.Count;
        if (defenderCount == 0) return false;

        float nearPostSign = Mathf.Abs(ballPosition.z) > 0.75f
            ? Mathf.Sign(ballPosition.z)
            : Mathf.Sign(landingPoint.z == 0f ? 1f : landingPoint.z);
        float nearPostZ = nearPostSign * 2.35f;
        float farPostZ = -nearPostZ;
        defensiveCrossZones[0] = new Vector3(
            ownGoalX + attack * 4.6f, 0.9f, nearPostZ);
        defensiveCrossZones[1] = new Vector3(
            ownGoalX + attack * 4.6f, 0.9f, farPostZ);
        defensiveCrossZones[2] = new Vector3(
            ownGoalX + attack * 5.8f, 0.9f,
            Mathf.Clamp(landingPoint.z * 0.18f, -1.15f, 1.15f));
        defensiveCrossZones[3] = new Vector3(
            ownGoalX + attack * 10.5f, 0.9f,
            Mathf.Clamp(landingPoint.z * 0.48f, -3.2f, 3.2f));

        for (int i = 0; i < defenderCount; i++)
            defensiveCrossDefenderAssigned[i] = false;

        // Assign one defender to each priority zone. The first three protect
        // both posts and the six-yard centre; the fourth guards the penalty spot.
        int zoneCount = Mathf.Min(defenderCount, defensiveCrossZones.Length);
        for (int zone = 0; zone < zoneCount; zone++)
        {
            int bestIndex = -1;
            float bestScore = float.MaxValue;
            int bestId = int.MaxValue;
            for (int i = 0; i < defenderCount; i++)
            {
                if (defensiveCrossDefenderAssigned[i]) continue;
                FootballerAgent candidate = defensiveCrossDefenders[i];
                Vector3 offset = candidate.transform.position - defensiveCrossZones[zone];
                offset.y = 0f;
                float roleBonus = candidate.TacticalRole == FootballerTacticalRole.Defender
                    ? 0.85f : 0f;
                float lanePenalty = Mathf.Abs(
                    candidate.FormationPosition.z - defensiveCrossZones[zone].z) * 0.16f;
                float score = offset.magnitude + lanePenalty - roleBonus;
                int candidateId = candidate.GetEntityId();
                if (score < bestScore - 0.0001f ||
                    (Mathf.Abs(score - bestScore) <= 0.0001f && candidateId < bestId))
                {
                    bestScore = score;
                    bestIndex = i;
                    bestId = candidateId;
                }
            }
            if (bestIndex < 0) break;
            defensiveCrossDefenderAssigned[bestIndex] = true;
            if (defensiveCrossDefenders[bestIndex] == requestingDefender)
            {
                coverTarget = defensiveCrossZones[zone];
                return true;
            }
        }
        return false;
    }

    public bool TryGetGoalkeeperReboundAttackTarget(
        FootballerAgent requestingAttacker, Vector3 ballPosition,
        out Vector3 attackTarget)
    {
        attackTarget = Vector3.zero;
        if (requestingAttacker == null || requestingAttacker.match != this ||
            requestingAttacker.IsGoalkeeper || !requestingAttacker.isActiveAndEnabled ||
            !requestingAttacker.gameObject.activeInHierarchy ||
            requestingAttacker.IsSentOff || requestingAttacker.IsRecoveringBalance ||
            ball == null || !IsFiniteVector(ballPosition) ||
            !IsFiniteVector(ball.velocity) ||
            !IsRecentGoalkeeperParryForTeam(!requestingAttacker.home))
            return false;

        Vector3 planarVelocity = new Vector3(ball.velocity.x, 0f, ball.velocity.z);
        float speedNow = planarVelocity.magnitude;
        if (speedNow < 0.45f || speedNow > 18f ||
            ballPosition.y < -0.05f || ballPosition.y > 4.2f)
        {
            // The rebound is no longer in a playable tracking state. Do not
            // let a runner assignment survive a settled, excessive, or invalid
            // ball state and become active again after an unrelated touch.
            if (goalkeeperReboundRunnerHome == requestingAttacker.home &&
                Mathf.Abs(goalkeeperReboundRunnerParryAt - lastGoalkeeperParryAt) < 0.0001f)
            {
                goalkeeperReboundRunner = null;
                goalkeeperReboundRunnerParryAt = -10f;
                nextGoalkeeperReboundRunnerEvaluationAt = 0f;
            }
            return false;
        }

        float predictionTime = Mathf.Clamp(0.34f - speedNow * 0.009f, 0.18f, 0.34f);
        Vector3 predicted = ballPosition + planarVelocity * predictionTime;
        predicted.y = 0.9f;
        predicted.x = Mathf.Clamp(predicted.x, -49f, 49f);
        predicted.z = Mathf.Clamp(predicted.z, -30f, 30f);
        Transform[] attackingTeam = requestingAttacker.home ? home : away;
        if (attackingTeam == null) return false;

        bool sameParry = goalkeeperReboundRunner != null &&
            goalkeeperReboundRunnerHome == requestingAttacker.home &&
            Mathf.Abs(goalkeeperReboundRunnerParryAt - lastGoalkeeperParryAt) < 0.0001f;
        bool cachedRunnerUsable = sameParry &&
            goalkeeperReboundRunner.match == this &&
            goalkeeperReboundRunner.home == requestingAttacker.home &&
            goalkeeperReboundRunner.isActiveAndEnabled &&
            goalkeeperReboundRunner.gameObject.activeInHierarchy &&
            IsCurrentMatchRosterPlayer(goalkeeperReboundRunner) &&
            !goalkeeperReboundRunner.IsGoalkeeper &&
            !goalkeeperReboundRunner.IsSentOff &&
            !goalkeeperReboundRunner.IsRecoveringBalance;
        if (cachedRunnerUsable)
        {
            Vector3 cachedOffset = predicted - goalkeeperReboundRunner.transform.position;
            cachedOffset.y = 0f;
            cachedRunnerUsable = cachedOffset.magnitude <= 23f;
        }

        // Keep one runner for a short interval so tiny changes in the moving
        // ball's prediction cannot make teammates exchange the assignment each frame.
        if (cachedRunnerUsable && Time.time < nextGoalkeeperReboundRunnerEvaluationAt)
        {
            if (goalkeeperReboundRunner == requestingAttacker)
            {
                Vector3 lane = planarVelocity.sqrMagnitude > 0.01f
                    ? new Vector3(-planarVelocity.z, 0f, planarVelocity.x).normalized
                    : Vector3.forward;
                float side = Mathf.Sign(
                    requestingAttacker.FormationPosition.z == 0f
                        ? (requestingAttacker.number % 2 == 0 ? 1f : -1f)
                        : requestingAttacker.FormationPosition.z);
                attackTarget = predicted + lane * side * 0.85f;
                attackTarget.x = Mathf.Clamp(attackTarget.x, -49f, 49f);
                attackTarget.z = Mathf.Clamp(attackTarget.z, -30f, 30f);
                return true;
            }
            return false;
        }

        FootballerAgent bestRunner = null;
        float bestScore = float.MaxValue;
        float cachedRunnerScore = float.MaxValue;
        int bestId = int.MaxValue;
        for (int i = 0; i < attackingTeam.Length; i++)
        {
            Transform candidate = attackingTeam[i];
            if (candidate == null || !candidate.gameObject.activeInHierarchy ||
                !IsFiniteVector(candidate.position))
                continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != this ||
                agent.home != requestingAttacker.home ||
                !IsCurrentMatchRosterPlayer(agent) || agent.IsGoalkeeper ||
                !agent.isActiveAndEnabled || agent.IsSentOff ||
                agent.IsRecoveringBalance)
                continue;

            Vector3 offset = predicted - candidate.position;
            offset.y = 0f;
            float distance = offset.magnitude;
            if (distance > 23f) continue;
            float roleBonus = !agent.IsMidfielder ? 1.35f :
                (agent.IsAttackingMidfielder ? 0.75f : 0f);
            float score = distance - roleBonus;
            if (agent == goalkeeperReboundRunner && cachedRunnerUsable)
                cachedRunnerScore = score;
            int candidateId = agent.GetInstanceID();
            if (score < bestScore - 0.0001f ||
                (Mathf.Abs(score - bestScore) <= 0.0001f && candidateId < bestId))
            {
                bestScore = score;
                bestRunner = agent;
                bestId = candidateId;
            }
        }

        // A replacement must be meaningfully better, not merely centimetres
        // closer. An invalid/out-of-range runner is replaced immediately.
        if (cachedRunnerUsable && bestRunner != null &&
            bestRunner != goalkeeperReboundRunner &&
            bestScore > cachedRunnerScore - GoalkeeperReboundRunnerSwitchAdvantage)
            bestRunner = goalkeeperReboundRunner;

        goalkeeperReboundRunner = bestRunner;
        goalkeeperReboundRunnerHome = requestingAttacker.home;
        goalkeeperReboundRunnerParryAt = lastGoalkeeperParryAt;
        nextGoalkeeperReboundRunnerEvaluationAt =
            Time.time + GoalkeeperReboundRunnerRecheckInterval;
        if (bestRunner != requestingAttacker) return false;

        Vector3 laneOffset = planarVelocity.sqrMagnitude > 0.01f
            ? new Vector3(-planarVelocity.z, 0f, planarVelocity.x).normalized
            : Vector3.forward;
        float laneSide = Mathf.Sign(
            requestingAttacker.FormationPosition.z == 0f
                ? (requestingAttacker.number % 2 == 0 ? 1f : -1f)
                : requestingAttacker.FormationPosition.z);
        attackTarget = predicted + laneOffset * laneSide * 0.85f;
        attackTarget.x = Mathf.Clamp(attackTarget.x, -49f, 49f);
        attackTarget.z = Mathf.Clamp(attackTarget.z, -30f, 30f);
        return true;
    }

    public bool TryGetDefensiveGroundBallCoverTarget(
        FootballerAgent requestingDefender, Vector3 ballPosition, float attack,
        bool allowLooseRebound, out Vector3 coverTarget)
    {
        coverTarget = Vector3.zero;
        if (requestingDefender == null || requestingDefender.match != this ||
            !requestingDefender.isActiveAndEnabled ||
            !requestingDefender.gameObject.activeInHierarchy ||
            requestingDefender.IsSentOff || requestingDefender.IsRecoveringBalance ||
            requestingDefender.IsGoalkeeper || ball == null ||
            !IsFiniteVector(ballPosition) || !IsFiniteVector(ball.velocity))
            return false;

        Vector3 velocity = ball.velocity;
        Vector3 planarVelocity = new Vector3(velocity.x, 0f, velocity.z);
        float planarSpeed = planarVelocity.magnitude;
        float ownGoalX = -attack * 49.2f;
        float depth = (ballPosition.x - ownGoalX) * attack;
        if (ballPosition.y > 1.45f || depth < 0.8f || depth > 22f ||
            Mathf.Abs(ballPosition.z) > 15f)
            return false;

        bool groundCross = planarSpeed >= 4.0f &&
            velocity.x * attack < -1.15f &&
            (Mathf.Abs(velocity.z) >= 1.15f || Mathf.Abs(ballPosition.z) >= 4.5f);
        bool recentKeeperParry = allowLooseRebound &&
            IsRecentGoalkeeperParryForTeam(requestingDefender.home);
        bool looseRebound = allowLooseRebound &&
            (planarSpeed <= 9.5f || (recentKeeperParry && planarSpeed <= 15.5f)) &&
            depth <= 16f && Mathf.Abs(ballPosition.z) <= 12.5f;
        if (!groundCross && !looseRebound)
            return false;

        Vector3 projectedBall = ballPosition + planarVelocity *
            (groundCross ? 0.42f : 0.24f);
        float projectedDepth = (projectedBall.x - ownGoalX) * attack;
        if (groundCross && (projectedDepth < 0.5f || projectedDepth > 20f))
            return false;

        Transform[] defendingTeam = requestingDefender.home ? home : away;
        if (defendingTeam == null) return false;
        defensiveCrossDefenders.Clear();
        for (int i = 0; i < defendingTeam.Length && defensiveCrossDefenders.Count < 32; i++)
        {
            Transform candidate = defendingTeam[i];
            if (candidate == null || !candidate.gameObject.activeInHierarchy) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != this ||
                agent.home != requestingDefender.home || !agent.isActiveAndEnabled ||
                agent.IsSentOff || agent.IsRecoveringBalance || agent.IsGoalkeeper ||
                !IsFiniteVector(candidate.position))
                continue;
            defensiveCrossDefenders.Add(agent);
        }
        int defenderCount = defensiveCrossDefenders.Count;
        if (defenderCount == 0) return false;

        float sideSign = Mathf.Abs(projectedBall.z) > 0.6f
            ? Mathf.Sign(projectedBall.z)
            : Mathf.Sign(ballPosition.z == 0f ? 1f : ballPosition.z);
        float laneZ = groundCross ? Mathf.Clamp(Mathf.Abs(projectedBall.z), 2.8f, 5.2f) : 3.1f;
        float lineX = ownGoalX + attack * (groundCross ? 6.2f : 5.0f);
        defensiveCrossZones[0] = new Vector3(lineX, 0.9f, sideSign * laneZ);
        defensiveCrossZones[1] = new Vector3(lineX, 0.9f, 0f);
        defensiveCrossZones[2] = new Vector3(lineX, 0.9f, -sideSign * laneZ);

        for (int i = 0; i < defenderCount; i++)
            defensiveCrossDefenderAssigned[i] = false;

        int zoneCount = Mathf.Min(defenderCount, 3);
        for (int zone = 0; zone < zoneCount; zone++)
        {
            int bestIndex = -1;
            float bestScore = float.MaxValue;
            int bestId = int.MaxValue;
            for (int i = 0; i < defenderCount; i++)
            {
                if (defensiveCrossDefenderAssigned[i]) continue;
                FootballerAgent candidate = defensiveCrossDefenders[i];
                Vector3 offset = candidate.transform.position - defensiveCrossZones[zone];
                offset.y = 0f;
                float roleBonus = candidate.TacticalRole == FootballerTacticalRole.Defender
                    ? 0.85f : 0f;
                float lanePenalty = Mathf.Abs(
                    candidate.FormationPosition.z - defensiveCrossZones[zone].z) * 0.14f;
                float score = offset.magnitude + lanePenalty - roleBonus;
                int candidateId = candidate.GetInstanceID();
                if (score < bestScore - 0.0001f ||
                    (Mathf.Abs(score - bestScore) <= 0.0001f && candidateId < bestId))
                {
                    bestScore = score;
                    bestIndex = i;
                    bestId = candidateId;
                }
            }
            if (bestIndex < 0) break;
            defensiveCrossDefenderAssigned[bestIndex] = true;
            if (defensiveCrossDefenders[bestIndex] == requestingDefender)
            {
                coverTarget = defensiveCrossZones[zone];
                return true;
            }
        }
        return false;
    }

    public Transform GetDefensiveMarkingTarget(FootballerAgent requestingDefender, Vector3 ballPosition, float attack)
    {
        if (requestingDefender == null || requestingDefender.match != this ||
            !requestingDefender.isActiveAndEnabled ||
            !requestingDefender.gameObject.activeInHierarchy ||
            requestingDefender.IsSentOff || requestingDefender.IsRecoveringBalance ||
            requestingDefender.IsGoalkeeper || !IsFiniteVector(ballPosition))
            return null;

        Transform[] defendingTeam = requestingDefender.home ? home : away;
        Transform[] attackingTeam = requestingDefender.home ? away : home;
        if (defendingTeam == null || attackingTeam == null) return null;

        defensiveMarkingDefenders.Clear();
        defensiveMarkingAttackers.Clear();
        for (int i = 0; i < defendingTeam.Length && defensiveMarkingDefenders.Count < 32; i++)
        {
            Transform candidate = defendingTeam[i];
            if (candidate == null || !candidate.gameObject.activeInHierarchy) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != this || agent.home != requestingDefender.home ||
                !agent.isActiveAndEnabled || agent.IsSentOff || agent.IsRecoveringBalance ||
                agent.IsGoalkeeper || !IsFiniteVector(candidate.position)) continue;
            defensiveMarkingDefenders.Add(agent);
        }
        for (int i = 0; i < attackingTeam.Length && defensiveMarkingAttackers.Count < 32; i++)
        {
            Transform candidate = attackingTeam[i];
            if (candidate == null || !candidate.gameObject.activeInHierarchy) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            if (agent == null || agent.match != this || agent.home != !requestingDefender.home ||
                !agent.isActiveAndEnabled || agent.IsSentOff || agent.IsRecoveringBalance ||
                agent.IsGoalkeeper || !IsFiniteVector(candidate.position)) continue;
            defensiveMarkingAttackers.Add(agent);
        }

        int defenderCount = defensiveMarkingDefenders.Count;
        int attackerCount = defensiveMarkingAttackers.Count;
        if (defenderCount == 0 || attackerCount == 0 ||
            defenderCount > 32 || attackerCount > 32) return null;

        for (int d = 0; d < defenderCount; d++)
        {
            defensiveMarkingDefenderAssigned[d] = false;
            FootballerAgent defender = defensiveMarkingDefenders[d];
            for (int a = 0; a < attackerCount; a++)
            {
                defensiveMarkingAttackerAssigned[a] = false;
                FootballerAgent attacker = defensiveMarkingAttackers[a];
                Vector3 toAttacker = attacker.transform.position - defender.transform.position;
                toAttacker.y = 0f;
                Vector3 attackerToBall = attacker.transform.position - ballPosition;
                attackerToBall.y = 0f;
                float opponentProgress = attacker.transform.position.x * -attack;
                float laneDistance = Mathf.Abs(
                    attacker.transform.position.z - defender.FormationPosition.z);
                float threatBonus = Mathf.Clamp(opponentProgress, -10f, 35f) * 0.12f;
                defensiveMarkingScores[d, a] = toAttacker.magnitude +
                    laneDistance * 0.38f - threatBonus +
                    Mathf.Clamp(attackerToBall.magnitude - 4f, 0f, 18f) * 0.12f;
            }
        }

        // Assign no more than one attacker to each defender and vice versa.
        int assignmentCount = Mathf.Min(defenderCount, attackerCount);
        for (int d = 0; d < defenderCount; d++) defensiveMarkingDefenderAssigned[d] = false;
        for (int a = 0; a < attackerCount; a++) defensiveMarkingAttackerAssigned[a] = false;
        for (int assignment = 0; assignment < assignmentCount; assignment++)
        {
            int bestDefender = -1;
            int bestAttacker = -1;
            float bestScore = float.MaxValue;
            int bestDefenderId = int.MaxValue;
            int bestAttackerId = int.MaxValue;
            for (int d = 0; d < defenderCount; d++)
            {
                if (defensiveMarkingDefenderAssigned[d]) continue;
                int defenderId = defensiveMarkingDefenders[d].GetInstanceID();
                for (int a = 0; a < attackerCount; a++)
                {
                    if (defensiveMarkingAttackerAssigned[a]) continue;
                    int attackerId = defensiveMarkingAttackers[a].GetInstanceID();
                    float score = defensiveMarkingScores[d, a];
                    bool better = score < bestScore - 0.0001f;
                    bool tied = Mathf.Abs(score - bestScore) <= 0.0001f;
                    if (better || (tied && (defenderId < bestDefenderId ||
                        (defenderId == bestDefenderId && attackerId < bestAttackerId))))
                    {
                        bestScore = score;
                        bestDefender = d;
                        bestAttacker = a;
                        bestDefenderId = defenderId;
                        bestAttackerId = attackerId;
                    }
                }
            }
            if (bestDefender < 0 || bestAttacker < 0) break;
            defensiveMarkingDefenderAssigned[bestDefender] = true;
            defensiveMarkingAttackerAssigned[bestAttacker] = true;
            if (defensiveMarkingDefenders[bestDefender] == requestingDefender)
                return defensiveMarkingAttackers[bestAttacker].transform;
        }
        return null;
    }

    public float GetAttackDirection(bool teamHome)
    {
        float direction = teamHome ? 1f : -1f;
        return teamsSwitchedEnds ? -direction : direction;
    }

    public void SetBroadcastCamera(BroadcastCamera camera)
    {
        broadcastCamera = camera;
        // Bind the current match ball immediately, including when a new
        // camera is attached after Initialize has already run.
        if (broadcastCamera != null && ball != null)
            broadcastCamera.ReturnToBallView(ball.transform);
    }

    public void RefreshKickoffFormationPositions()
    {
        if (kickoffPending)
            PositionKickoffPlayers();
    }
    CareerMatchPlayerStats GetOrCreateControlledPlayerStats(FootballerAgent player)
    {
        if (player == null || !player.home || !IsControlled(player) ||
            string.IsNullOrWhiteSpace(player.StablePlayerId))
            return null;
        for (int i = 0; i < matchPlayerStats.Count; i++)
            if (matchPlayerStats[i] != null &&
                matchPlayerStats[i].playerId == player.StablePlayerId)
                return matchPlayerStats[i];
        CareerMatchPlayerStats stats = new CareerMatchPlayerStats
        {
            playerId = player.StablePlayerId,
            playerName = string.IsNullOrWhiteSpace(player.displayName)
                ? player.name : player.displayName,
            isHome = player.home
        };
        matchPlayerStats.Add(stats);
        return stats;
    }

    CareerMatchPlayerStats FindTrackedPlayerStats(string playerId)
    {
        if (string.IsNullOrWhiteSpace(playerId)) return null;
        for (int i = 0; i < matchPlayerStats.Count; i++)
            if (matchPlayerStats[i] != null &&
                string.Equals(matchPlayerStats[i].playerId, playerId, System.StringComparison.Ordinal))
                return matchPlayerStats[i];
        return null;
    }

    void ResolvePendingPassOnTouch(FootballerAgent nextPlayer, bool deliberatePlay)
    {
        if (string.IsNullOrWhiteSpace(pendingPassPlayerId) || nextPlayer == null ||
            (nextPlayer.home && !deliberatePlay))
            return;
        CareerMatchPlayerStats passerStats = FindTrackedPlayerStats(pendingPassPlayerId);
        if (passerStats != null)
        {
            bool differentTeammate = nextPlayer.home && deliberatePlay &&
                !string.Equals(pendingPassPlayerId, nextPlayer.StablePlayerId,
                    StringComparison.Ordinal);
            if (differentTeammate)
                passerStats.completedPasses = passerStats.completedPasses == int.MaxValue
                    ? int.MaxValue : passerStats.completedPasses + 1;
            else
                passerStats.failedPasses = passerStats.failedPasses == int.MaxValue
                    ? int.MaxValue : passerStats.failedPasses + 1;
        }
        pendingPassPlayerId = null;
    }

    void ResolvePendingShotOnGoalkeeperContact(FootballerAgent keeper)
    {
        if (string.IsNullOrWhiteSpace(pendingShotPlayerId))
            return;
        CareerMatchPlayerStats shooter = FindTrackedPlayerStats(pendingShotPlayerId);
        if (shooter != null && keeper != null && keeper.IsGoalkeeper &&
            keeper.home != shooter.isHome)
            shooter.shotsOnTarget = shooter.shotsOnTarget == int.MaxValue
                ? int.MaxValue : shooter.shotsOnTarget + 1;
        pendingShotPlayerId = null;
    }

    void ResolvePendingShotAsGoal()
    {
        if (string.IsNullOrWhiteSpace(pendingShotPlayerId))
            return;
        CareerMatchPlayerStats shooter = FindTrackedPlayerStats(pendingShotPlayerId);
        if (shooter != null)
            shooter.shotsOnTarget = shooter.shotsOnTarget == int.MaxValue
                ? int.MaxValue : shooter.shotsOnTarget + 1;
        pendingShotPlayerId = null;
    }

    void RecordControlledPlayerAction(FootballerAgent player, string action)
    {
        CareerMatchPlayerStats stats = GetOrCreateControlledPlayerStats(player);
        if (stats == null) return;
        if (action == "SHOT") stats.shots = stats.shots == int.MaxValue ? int.MaxValue : stats.shots + 1;
        else if (action == "PASS") stats.passes = stats.passes == int.MaxValue ? int.MaxValue : stats.passes + 1;
        else if (action == "TACKLE") stats.successfulTackles = stats.successfulTackles == int.MaxValue
            ? int.MaxValue : stats.successfulTackles + 1;
        else if (action == "DRIBBLE") stats.dribbles = stats.dribbles == int.MaxValue
            ? int.MaxValue : stats.dribbles + 1;
        else if (action == "GOAL") stats.goals = stats.goals == int.MaxValue ? int.MaxValue : stats.goals + 1;
    }

    void RecordGoalForTrackedPlayer(FootballerAgent player)
    {
        if (player == null || !player.home ||
            string.IsNullOrWhiteSpace(player.StablePlayerId))
            return;
        for (int i = 0; i < matchPlayerStats.Count; i++)
        {
            CareerMatchPlayerStats stats = matchPlayerStats[i];
            if (stats == null || stats.playerId != player.StablePlayerId)
                continue;
            stats.goals = stats.goals == int.MaxValue ? int.MaxValue : stats.goals + 1;
            return;
        }
    }

    public void RecordBallTouch(FootballerAgent player, bool deliberatePlay = true, bool controlledRecovery = false)
    {
        if (matchEnded || halfTimeActive)
            return;

        // This central entry point may be reached by delayed gameplay callbacks;
        // only an active, enabled, non-dismissed participant can change touch state.
        if (player == null || player.match != this || !player.isActiveAndEnabled ||
            !player.gameObject.activeInHierarchy || player.IsSentOff ||
            player.IsRecoveringBalance || !IsFiniteVector(player.transform.position)) return;
        Transform[] touchRoster = player.home ? home : away;
        bool belongsToRoster = false;
        if (touchRoster != null)
            for (int i = 0; i < touchRoster.Length; i++)
                if (touchRoster[i] == player.transform) { belongsToRoster = true; break; }
        if (!belongsToRoster) return;
        bool possessionSideChanged = player.home != lastTouchHome;
        FootballerAgent previousTouchPlayer = lastBallTouchPlayer;
        if (possessionSideChanged && controlledRecovery && !setPieceActive &&
            !kickoffPending && restartDelay <= 0f && previousTouchPlayer != null &&
            previousTouchPlayer.home != player.home && player.home && IsControlled(player))
        {
            CareerMatchPlayerStats recoveryStats = GetOrCreateControlledPlayerStats(player);
            if (recoveryStats != null)
            {
                if (deliberatePlay && controlledRecovery)
                    recoveryStats.interceptions = recoveryStats.interceptions == int.MaxValue
                        ? int.MaxValue : recoveryStats.interceptions + 1;
                else if (controlledRecovery)
                    recoveryStats.ballRecoveries = recoveryStats.ballRecoveries == int.MaxValue
                        ? int.MaxValue : recoveryStats.ballRecoveries + 1;
            }
        }
        ResolvePendingPassOnTouch(player, deliberatePlay);
        // A keeper's verified contact is a shot on target (save/catch).
        // Any other live player touch ends the pending shot as blocked/deflected.
        if (!string.IsNullOrWhiteSpace(pendingShotPlayerId))
            ResolvePendingShotOnGoalkeeperContact(player);
        if (possessionSideChanged)
        {
            // End the former side's close-control input history when the ball
            // is touched by an opponent; leave body momentum and ball physics alone.
            Transform[] previousTeam = lastTouchHome ? home : away;
            if (previousTeam != null)
            {
                foreach (Transform formerPlayer in previousTeam)
                {
                    if (formerPlayer == null || !formerPlayer.gameObject.activeInHierarchy)
                        continue;
                    FootballerAgent formerAgent = formerPlayer.GetComponent<FootballerAgent>();
                    // Only reset input history for active teammates that
                    // actually belong to this match and the previous possession side.
                    if (formerAgent != null && formerAgent.match == this &&
                        formerAgent.home == lastTouchHome &&
                        formerAgent.isActiveAndEnabled && !formerAgent.IsSentOff)
                        formerAgent.NotifyOpponentBallTouch();
                }
            }
        }
        lastTouchHome = player.home;
        lastBallTouchPlayer = player;
        lastBallTouchAt = Time.time;

        if (offsideCheckActive && deliberatePlay && player.home != offsideTeamHome)
            ClearOffsideState();

        if (advantageActive && deliberatePlay)
        {
            if (player.home == advantageTeamHome)
                advantageTeamTouched = true;
            else
                advantageOpponentTouched = true;
        }
    }

    public bool TryCushionGroundReception(FootballerAgent receiver)
    {
        // A reception callback may arrive after a player has changed matches;
        // never let a foreign receiver modify this match's ball velocity.
        if (receiver == null || receiver.match != this ||
            !IsCurrentMatchRosterPlayer(receiver) ||
            !receiver.isActiveAndEnabled || !receiver.gameObject.activeInHierarchy ||
            receiver.IsSentOff || receiver.IsRecoveringBalance || ball == null ||
            !IsFiniteVector(receiver.transform.position) || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(receiver.transform.forward) ||
            restartDelay > 0f || matchEnded || setPieceActive ||
            IsBallContactPending || ball.position.y < -0.1f || ball.position.y > 0.48f)
            return false;

        Vector3 incoming = ball.velocity;
        if (float.IsNaN(incoming.x) || float.IsNaN(incoming.y) || float.IsNaN(incoming.z) ||
            float.IsInfinity(incoming.x) || float.IsInfinity(incoming.y) ||
            float.IsInfinity(incoming.z))
            return false;
        Vector3 horizontalIncoming = new Vector3(incoming.x, 0f, incoming.z);
        float speed = horizontalIncoming.magnitude;
        if (speed < 0.65f || speed > 12.0f)
            return false;

        bool slowGroundReception = speed < 2.2f;
        // Slow rollers are only treated as a pass reception when they are
        // genuinely at ground level and already very close to the receiver.
        if (slowGroundReception && ball.position.y > 0.22f)
            return false;

        Vector3 ballToReceiver = receiver.transform.position - ball.position;
        ballToReceiver.y = 0f;
        float receptionDistance = slowGroundReception ? 0.90f : 1.15f;
        if (ballToReceiver.sqrMagnitude > receptionDistance * receptionDistance ||
            ballToReceiver.sqrMagnitude < 0.0001f)
            return false;

        // A close first reception is active involvement in play. Check offside
        // before cushioning the ball so this alternate reception path cannot
        // bypass the whistle used by ordinary controlled ball actions.
        if (TryWhistleOffsideInvolvement(receiver, receptionDistance))
            return false;

        Vector3 incomingDirection = horizontalIncoming / speed;
        Vector3 towardReceiver = ballToReceiver.normalized;
        Vector3 facing = Vector3.ProjectOnPlane(receiver.transform.forward, Vector3.up).normalized;
        // Identify a genuine close reception arriving beside or slightly behind
        // the receiver's body. Keep the original approach gate strict for front
        // contacts, but allow a modestly wider angle for these close foot-side
        // arrivals so they are cushioned rather than treated as a hard collision.
        Vector3 receiverToBall = -ballToReceiver;
        Vector3 receiverRight = Vector3.Cross(Vector3.up, facing).normalized;
        float lateralBallOffset = Mathf.Abs(Vector3.Dot(receiverToBall, receiverRight));
        float rearBallOffset = Mathf.Max(0f, -Vector3.Dot(receiverToBall, facing));
        float sideOrRearArrival = Mathf.Clamp01(Mathf.Max(
            Mathf.InverseLerp(0.18f, 0.48f, lateralBallOffset),
            Mathf.InverseLerp(0.08f, 0.38f, rearBallOffset)));
        float approachDot = Vector3.Dot(incomingDirection, towardReceiver);
        float sharpSideArrival = sideOrRearArrival *
            Mathf.Clamp01(Mathf.InverseLerp(0.42f, 0.16f, approachDot)) *
            Mathf.Clamp01(Mathf.InverseLerp(0.16f, 0.34f, lateralBallOffset));
        float minimumApproachDot = Mathf.Lerp(0.30f, 0.17f, sideOrRearArrival);
        if (approachDot < minimumApproachDot)
            return false;
        // A receiver may still be finishing a turn when the pass arrives.
        // Reject only a clearly incompatible body orientation, not a brief
        // mismatch between the new facing and the incoming pass.
        if (facing.sqrMagnitude < 0.001f ||
            Vector3.Dot(facing, -incomingDirection) < -0.35f)
            return false;

        if (!receiver.CanApplyGroundReceptionTouch())
            return false;

        // Retain most of the pass direction, while allowing a receiver who is
        // changing direction to shape the first touch slightly toward open space.
        // The influence grows with alignment and stays modest when movement is
        // still catching up with the new facing; pass speed is never increased.
        Vector3 touchDirection = incomingDirection;
        float movementAlignment = -1f;
        float receiverSpeedBlend = 0f;
        float midTurnReceptionBlend = 0f;
        if (receiver.TryGetGroundReceptionMoveDirection(out Vector3 moveDirection))
        {
            movementAlignment = Vector3.Dot(incomingDirection, moveDirection);
            receiverSpeedBlend = Mathf.InverseLerp(1.5f, 6.5f,
                receiver.GroundReceptionMovementSpeed);
            if (movementAlignment > -0.20f)
            {
                // A fast receiver moving with the pass can guide the first touch
                // a little more naturally, but opposing movement never pulls
                // the ball sharply across the body.
                float alignmentBlend = Mathf.InverseLerp(-0.20f, 0.80f, movementAlignment);
                float movementInfluence = Mathf.Lerp(0.08f, 0.18f, alignmentBlend) *
                    Mathf.Lerp(0.85f, 1.15f, receiverSpeedBlend);
                movementInfluence = Mathf.Clamp(movementInfluence, 0.06f, 0.22f);
                touchDirection = Vector3.Slerp(incomingDirection, moveDirection,
                    movementInfluence).normalized;
            }

            // When the receiver has just turned, body facing can lead the
            // smoothed locomotion velocity. Let the first touch anticipate
            // that new direction slightly, without overriding the pass line.
            float facingMoveAlignment = Vector3.Dot(moveDirection, facing);
            // A receiver midway through a turn has a noticeable gap between
            // body facing and carried momentum. On a firm pass, add a very
            // small extra cushion only while that mismatch and pass-line
            // conflict are both present.
            midTurnReceptionBlend =
                Mathf.Clamp01(Mathf.InverseLerp(0.85f, 0.20f, facingMoveAlignment)) *
                Mathf.Clamp01(Mathf.InverseLerp(0.55f, -0.20f, movementAlignment));
            float turnIntentBlend = receiverSpeedBlend *
                Mathf.Clamp01(Mathf.InverseLerp(0.95f, 0.45f, facingMoveAlignment)) *
                Mathf.Clamp01(Mathf.InverseLerp(-0.20f, 0.65f,
                    Vector3.Dot(incomingDirection, facing))) * 0.06f;
            if (turnIntentBlend > 0.001f)
                touchDirection = Vector3.Slerp(touchDirection, facing,
                    turnIntentBlend).normalized;
        }

        // Softer receptions still take pace off ordinary passes, but preserve
        // more momentum on harder deliveries. A fast receiver moving with the
        // pass keeps a small extra share of its pace instead of losing control.
        float speedRetention = slowGroundReception
            ? Mathf.Lerp(0.92f, 0.82f, Mathf.InverseLerp(0.65f, 2.2f, speed))
            : Mathf.Lerp(0.82f, 0.90f, Mathf.InverseLerp(2.2f, 12.0f, speed));
        float alignedRunBonus = receiverSpeedBlend *
            Mathf.Clamp01(Mathf.InverseLerp(0.10f, 0.85f, movementAlignment)) * 0.015f;
        // If the receiver is still carrying strong momentum across or against
        // the pass, take a touch more pace off so the ball stays playable while
        // the player redirects after contact.
        float turningRunCushion = receiverSpeedBlend *
            Mathf.Clamp01(Mathf.InverseLerp(0.15f, -0.65f, movementAlignment)) * 0.028f;
        // A receiver moving across the pass has less room to absorb the ball
        // cleanly with the next stride. Remove a small extra amount of pace
        // around perpendicular movement; aligned runs keep their existing bonus.
        float crossRunCushion = receiverSpeedBlend *
            Mathf.Clamp01(1.0f - Mathf.Abs(movementAlignment)) * 0.025f;
        // A standing receiver has not yet built the stride needed to carry a
        // firm pass away cleanly. Apply a tiny extra cushion at very low
        // movement speed; it fades as the first steps develop.
        float stationaryStartCushion = (1.0f - receiverSpeedBlend) * 0.018f;
        // Firm deliveries are harder to settle during a direction change;
        // cap this additional mid-turn cushion at 0.8% of pass speed.
        float firmPassTurnCushion = Mathf.InverseLerp(7.0f, 12.0f, speed) *
            receiverSpeedBlend * midTurnReceptionBlend * 0.008f;
        // When the ball reaches the outside/inside foot lane or slips just
        // behind the body, remove a little extra pace to keep the next touch
        // within reach. The offset blend is zero for clean central receptions.
        float footSideReceptionCushion = sideOrRearArrival *
            Mathf.Lerp(0.008f, 0.016f, Mathf.InverseLerp(4.0f, 12.0f, speed));
        // Acute side-on arrivals carry across the player's foot lane. Add a
        // small speed-only cushion in this narrow case so the ball stays
        // reachable for the next touch without changing its travel direction.
        float sharpSidePassCushion = sharpSideArrival *
            Mathf.Lerp(0.006f, 0.012f, Mathf.InverseLerp(6.0f, 12.0f, speed));
        speedRetention = Mathf.Clamp(speedRetention + alignedRunBonus -
            turningRunCushion - crossRunCushion - stationaryStartCushion -
            firmPassTurnCushion - footSideReceptionCushion -
            sharpSidePassCushion,
            0.78f, 0.915f);
        float cushionedSpeed = speed * speedRetention;
        Vector3 cushioned = touchDirection * cushionedSpeed;
        // A low, rising bounce can otherwise pop straight back out of the
        // receiver's foot lane after the horizontal pass has been cushioned.
        // Dampen only the upward part, and only when the ball is genuinely
        // close to the turf; descending motion remains governed by physics.
        float nearGroundBlend = Mathf.Clamp01(Mathf.InverseLerp(0.46f, 0.10f,
            ball.position.y));
        float upwardBounceBlend = nearGroundBlend *
            Mathf.Clamp01(Mathf.InverseLerp(0.30f, 2.0f, incoming.y));
        float cushionedVerticalSpeed = incoming.y *
            (1.0f - upwardBounceBlend * 0.42f);
        ball.velocity = new Vector3(cushioned.x, cushionedVerticalSpeed, cushioned.z);
        receiver.NotifyGroundReceptionTouch();
        RecordBallTouch(receiver, true, true);
        return true;
    }

    // A brief recovery window lets the previous carrier contest a loose
    // ball after an opponent's poke without treating it as automatic possession.
    public float GetRecentOpponentTouchBlend(FootballerAgent player)
    {
        // This blend feeds close-control decisions; reject agents retained
        // by another match so stale callbacks cannot influence their movement.
        if (player == null || player.match != this ||
            !IsCurrentMatchRosterPlayer(player) ||
            !player.isActiveAndEnabled || !player.gameObject.activeInHierarchy ||
            player.IsSentOff || player.home == lastTouchHome)
            return 0f;
        return 1f - Mathf.Clamp01((Time.time - lastBallTouchAt) / 0.48f);
    }

    public void RecordPossessionTouch(FootballerAgent player)
    {
        // A close-control touch is not a pass or deliberate play to a teammate.
        // Keep any existing offside phase intact; candidates are created only
        // when a player actually releases the ball with a pass, shot or header.
        RecordBallTouch(player, false, true);
    }

    void ShowRefereeStatus(string message, float duration = 2.6f)
    {
        refereeStatusText = message;
        refereeStatusUntil = Time.time + Mathf.Max(0.25f, duration);
    }

    public int GetYellowCardCount(FootballerAgent player)
    {
        if (player == null) return 0;
        return yellowCards.TryGetValue(player, out int count) ? count : 0;
    }

    /// <summary>
    /// Builds a complete, validated snapshot of both starting rosters and benches.
    /// Team identifiers are supplied by the caller so a save cannot guess club identity.
    /// </summary>
    public bool TryCreateMatchSaveData(string matchId, string homeTeamId,
        string awayTeamId, out MatchSaveData data, out string reason)
    {
        data = null;
        if (string.IsNullOrWhiteSpace(matchId) ||
            string.IsNullOrWhiteSpace(homeTeamId) ||
            string.IsNullOrWhiteSpace(awayTeamId) || homeTeamId == awayTeamId)
        {
            reason = "A match ID and two distinct team IDs are required.";
            return false;
        }
        if (home == null || away == null || home.Length == 0 || away.Length == 0 ||
            ball == null || ball.isKinematic || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(ball.velocity) || !IsFiniteVector(ball.angularVelocity))
        {
            reason = "The live match, both active rosters, and a dynamic finite ball are required.";
            return false;
        }

        MatchSaveData snapshot = new MatchSaveData
        {
            matchId = matchId.Trim(),
            homeTeamId = homeTeamId.Trim(),
            awayTeamId = awayTeamId.Trim(),
            homeTeamName = homeTeamName,
            awayTeamName = awayTeamName,
            homeScore = homeScore,
            awayScore = awayScore,
            elapsedSeconds = elapsed,
            matchLengthMinutes = GetSafeMatchLengthMinutes(),
            secondHalfStarted = secondHalfStarted,
            halfTimeActive = halfTimeActive,
            matchEnded = matchEnded,
            teamsSwitchedEnds = teamsSwitchedEnds,
            homeSubstitutionsUsed = homeSubstitutionsUsed,
            awaySubstitutionsUsed = awaySubstitutionsUsed,
            ballPosition = ball.position,
            ballVelocity = ball.velocity,
            ballAngularVelocity = ball.angularVelocity,
            hasBallSnapshot = true,
            controlledHomePlayerId = Controlled != null
                ? Controlled.GetComponent<FootballerAgent>().StablePlayerId
                : string.Empty,
            lastBallTouchPlayerId = lastBallTouchPlayer != null
                ? lastBallTouchPlayer.StablePlayerId : string.Empty,
            pendingPassPlayerId = pendingPassPlayerId ?? string.Empty,
            pendingShotPlayerId = pendingShotPlayerId ?? string.Empty,
            playerStats = new List<CareerMatchPlayerStats>()
        };

        HashSet<string> capturedIds = new HashSet<string>(System.StringComparer.Ordinal);
        if (!AppendSavePlayers(snapshot, home, true, capturedIds, out reason) ||
            !AppendSavePlayers(snapshot, away, false, capturedIds, out reason) ||
            !AppendSavePlayers(snapshot, homeBench, true, capturedIds, out reason) ||
            !AppendSavePlayers(snapshot, awayBench, false, capturedIds, out reason))
            return false;

        for (int i = 0; i < matchPlayerStats.Count; i++)
        {
            CareerMatchPlayerStats source = matchPlayerStats[i];
            if (source == null) continue;
            snapshot.playerStats.Add(new CareerMatchPlayerStats
            {
                playerId = source.playerId,
                playerName = source.playerName,
                isHome = source.isHome,
                goals = source.goals,
                shots = source.shots,
                shotsOnTarget = source.shotsOnTarget,
                interceptions = source.interceptions,
                ballRecoveries = source.ballRecoveries,
                passes = source.passes,
                completedPasses = source.completedPasses,
                failedPasses = source.failedPasses,
                successfulTackles = source.successfulTackles,
                dribbles = source.dribbles
            });
        }

        if (!snapshot.IsValid(out reason))
            return false;
        data = snapshot;
        reason = string.Empty;
        return true;
    }

    /// <summary>
    /// Preflights a loaded snapshot against the already-built live rosters.
    /// This method is read-only: it never mutates the running match.
    /// </summary>
    public bool TryValidateMatchSaveCompatibility(MatchSaveData data,
        string expectedHomeTeamId, string expectedAwayTeamId, out string reason)
    {
        if (data == null)
        {
            reason = "Missing match save data.";
            return false;
        }
        if (!data.IsValid(out reason))
            return false;
        if (string.IsNullOrWhiteSpace(expectedHomeTeamId) ||
            string.IsNullOrWhiteSpace(expectedAwayTeamId) ||
            data.homeTeamId != expectedHomeTeamId ||
            data.awayTeamId != expectedAwayTeamId)
        {
            reason = "The saved teams do not match the teams selected for this match.";
            return false;
        }
        if (home == null || away == null || home.Length == 0 || away.Length == 0 ||
            homeBench == null || awayBench == null)
        {
            reason = "The current match rosters are not initialized.";
            return false;
        }

        Dictionary<string, FootballerAgent> livePlayers =
            new Dictionary<string, FootballerAgent>(System.StringComparer.Ordinal);
        if (!AddLiveRosterIdentities(home, true, livePlayers, out reason) ||
            !AddLiveRosterIdentities(away, false, livePlayers, out reason) ||
            !AddLiveRosterIdentities(homeBench, true, livePlayers, out reason) ||
            !AddLiveRosterIdentities(awayBench, false, livePlayers, out reason))
            return false;

        if (livePlayers.Count != data.players.Count)
        {
            reason = "The saved roster size does not match the currently generated squads.";
            return false;
        }
        for (int i = 0; i < data.players.Count; i++)
        {
            MatchSavePlayerData saved = data.players[i];
            FootballerAgent live;
            if (!livePlayers.TryGetValue(saved.stablePlayerId, out live) ||
                live.home != saved.isHome || live.number != saved.shirtNumber)
            {
                reason = "A saved player identity, team assignment, or shirt number does not match the live roster.";
                return false;
            }
        }
        reason = string.Empty;
        return true;
    }

    /// <summary>Loads the newest valid local save and restores it into the prepared squads.</summary>
    public bool TryLoadAndRestoreCurrentMatch(
        string expectedHomeTeamId, string expectedAwayTeamId, out string reason)
    {
        MatchSaveData data;
        if (!MatchSaveStore.TryLoad(out data, out reason))
            return false;
        return TryRestoreMatchSaveData(
            data, expectedHomeTeamId, expectedAwayTeamId, out reason);
    }

    /// <summary>
    /// Applies a previously validated snapshot to the already-created matching squads.
    /// The compatibility pass runs before any live state is changed.
    /// </summary>
    public bool TryRestoreMatchSaveData(MatchSaveData data,
        string expectedHomeTeamId, string expectedAwayTeamId, out string reason)
    {
        if (!TryValidateMatchSaveCompatibility(data, expectedHomeTeamId,
            expectedAwayTeamId, out reason))
            return false;

        Dictionary<string, FootballerAgent> livePlayers =
            new Dictionary<string, FootballerAgent>(System.StringComparer.Ordinal);
        AddLiveRosterIdentities(home, true, livePlayers, out reason);
        AddLiveRosterIdentities(away, false, livePlayers, out reason);
        AddLiveRosterIdentities(homeBench, true, livePlayers, out reason);
        AddLiveRosterIdentities(awayBench, false, livePlayers, out reason);

        List<Transform> restoredHome = new List<Transform>();
        List<Transform> restoredAway = new List<Transform>();
        List<Transform> restoredHomeBench = new List<Transform>();
        List<Transform> restoredAwayBench = new List<Transform>();
        Dictionary<FootballerAgent, MatchSavePlayerData> savedByAgent =
            new Dictionary<FootballerAgent, MatchSavePlayerData>();

        // Build every destination collection before mutating the scene.
        for (int i = 0; i < data.players.Count; i++)
        {
            MatchSavePlayerData saved = data.players[i];
            FootballerAgent agent = livePlayers[saved.stablePlayerId];
            if (saved.wasSubstitutedOut && (saved.isActive || saved.isSentOff))
            {
                reason = "A substituted-out player cannot be active or dismissed in the same snapshot.";
                return false;
            }
            if (saved.isSentOff && !saved.isActive)
            {
                reason = "A dismissed player must remain in the active match roster.";
                return false;
            }
            if (saved.yellowCards == 2 && !saved.isSentOff)
            {
                reason = "A player with two yellow cards must be dismissed.";
                return false;
            }
            if (saved.isActive)
            {
                if (saved.isHome) restoredHome.Add(agent.transform);
                else restoredAway.Add(agent.transform);
            }
            else if (saved.isHome)
                restoredHomeBench.Add(agent.transform);
            else
                restoredAwayBench.Add(agent.transform);
            savedByAgent.Add(agent, saved);
        }

        if (restoredHome.Count == 0 || restoredAway.Count == 0)
        {
            reason = "The saved match has no active players for one or both teams.";
            return false;
        }

        // Stop old animation/physics callbacks before changing player ownership.
        Time.timeScale = 1f;
        CancelPendingGoalkeeperContact(pendingBallContactOwner);
        if (pendingBallContactOwner != null)
            pendingBallContactOwner.CancelPendingBallContactFromMatch();
        pendingBallContactOwner = null;
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);
        ClearPendingSlideTackleContactState();
        CancelGoalkeeperBallHold(false);
        goalkeeperBallHolder = null;
        goalkeeperBallHoldUntil = 0f;

        yellowCards.Clear();
        sentOffPlayers.Clear();
        substitutedOutPlayers.Clear();
        ClearOffsideState();
        advantageActive = false;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        advantageExpiresAt = 0f;
        advantageFoulPosition = Vector3.zero;
        refereeStatusText = null;
        refereeStatusUntil = 0f;
        setPieceKind = SetPieceKind.None;
        setPieceActive = false;
        setPieceTeamHome = false;
        setPieceIsIndirectFreeKick = false;
        setPieceReadyAt = 0f;
        setPieceTaker = null;
        setPieceSideSign = 0;
        setPieceGoalSign = 0;
        kickoffPending = false;
        kickoffTaker = null;
        restartDelay = 0f;
        pendingBallContactOwner = null;
        pendingSlideTackleOwner = null;
        goalkeeperReboundRunner = null;
        goalkeeperReboundRunnerParryAt = -10f;
        nextGoalkeeperReboundRunnerEvaluationAt = 0f;

        // Reset each agent's transient action state, then restore its saved role in the match.
        foreach (KeyValuePair<FootballerAgent, MatchSavePlayerData> pair in savedByAgent)
        {
            FootballerAgent agent = pair.Key;
            MatchSavePlayerData saved = pair.Value;
            agent.match = this;
            agent.ResetForNewMatch();
            agent.gameObject.SetActive(saved.isActive);
            agent.match = saved.wasSubstitutedOut ? null : this;
            agent.transform.SetPositionAndRotation(saved.position, saved.rotation);
            if (saved.yellowCards > 0)
                yellowCards[agent] = saved.yellowCards;
            if (saved.wasSubstitutedOut)
                substitutedOutPlayers.Add(agent);
            if (saved.isSentOff)
            {
                sentOffPlayers.Add(agent);
                agent.SendOff();
            }
        }

        home = restoredHome.ToArray();
        away = restoredAway.ToArray();
        homeBench.Clear();
        homeBench.AddRange(restoredHomeBench);
        awayBench.Clear();
        awayBench.AddRange(restoredAwayBench);
        nextHomeBenchIndex = 0;
        nextAwayBenchIndex = 0;

        homeTeamName = data.homeTeamName;
        awayTeamName = data.awayTeamName;
        homeScore = data.homeScore;
        awayScore = data.awayScore;
        elapsed = data.elapsedSeconds;
        matchLengthMinutes = data.matchLengthMinutes;
        secondHalfStarted = data.secondHalfStarted;
        halfTimeActive = data.halfTimeActive;
        matchEnded = data.matchEnded;
        CurrentMatchId = data.matchId;
        matchPlayerStats.Clear();
        if (data.playerStats != null)
        {
            for (int i = 0; i < data.playerStats.Count; i++)
            {
                CareerMatchPlayerStats source = data.playerStats[i];
                if (source == null) continue;
                matchPlayerStats.Add(new CareerMatchPlayerStats
                {
                    playerId = source.playerId,
                    playerName = source.playerName,
                    isHome = source.isHome,
                    goals = source.goals,
                    shots = source.shots,
                    shotsOnTarget = source.shotsOnTarget,
                    interceptions = source.interceptions,
                    ballRecoveries = source.ballRecoveries,
                    passes = source.passes,
                    completedPasses = source.completedPasses,
                    failedPasses = source.failedPasses,
                    successfulTackles = source.successfulTackles,
                    dribbles = source.dribbles
                });
            }
        }
        pendingPassPlayerId = data.pendingPassPlayerId;
        pendingShotPlayerId = data.pendingShotPlayerId;
        lastBallTouchPlayer = null;
        if (!string.IsNullOrWhiteSpace(data.lastBallTouchPlayerId) &&
            livePlayers.TryGetValue(data.lastBallTouchPlayerId, out lastBallTouchPlayer))
        {
            lastTouchHome = lastBallTouchPlayer.home;
            lastBallTouchAt = Time.time;
        }
        else
        {
            lastTouchHome = true;
            lastBallTouchAt = -10f;
        }
        teamsSwitchedEnds = data.teamsSwitchedEnds;
        homeSubstitutionsUsed = data.homeSubstitutionsUsed;
        awaySubstitutionsUsed = data.awaySubstitutionsUsed;

        ball.position = data.ballPosition;
        ball.velocity = data.ballVelocity;
        ball.angularVelocity = data.ballAngularVelocity;
        ball.isKinematic = false;
        ball.detectCollisions = true;
        ball.useGravity = true;
        previousBallPosition = ball.position;
        hasPreviousBallPosition = true;

        mobileMove = Vector2.zero;
        sprintHeld = false;
        shieldHeld = false;
        sprintStamina = 100f;
        nextTackleTime = 0f;
        nextDribbleTime = 0f;
        lastSprintUseTime = Time.time;
        controlledIndex = -1;
        for (int i = 0; i < home.Length; i++)
        {
            FootballerAgent candidate = home[i] != null
                ? home[i].GetComponent<FootballerAgent>() : null;
            if (candidate != null && candidate.StablePlayerId == data.controlledHomePlayerId &&
                CanSelectManualControlPlayer(home[i]))
            {
                controlledIndex = i;
                break;
            }
        }
        if (controlledIndex < 0)
        {
            // Compatibility validation guarantees the saved identity exists and
            // is eligible; this fallback protects against a runtime component
            // becoming unavailable during scene application.
            SelectNearestHomeOutfieldPlayer();
        }
        CreateControlledPlayerIndicator();
        Time.timeScale = (matchEnded || halfTimeActive) ? 0f : 1f;

        reason = string.Empty;
        return true;
    }

    public bool SetCareerFixtureIdentity(string fixtureId)
    {
        if (matchEnded || string.IsNullOrWhiteSpace(fixtureId))
            return false;
        CurrentMatchId = fixtureId.Trim();
        return true;
    }

    void ResetCurrentMatchIdentity()
    {
        CurrentMatchId = System.Guid.NewGuid().ToString("N");
    }

    bool AddLiveRosterIdentities(IList<Transform> roster, bool expectedHome,
        Dictionary<string, FootballerAgent> players, out string reason)
    {
        if (roster == null)
        {
            reason = "A live roster collection is missing.";
            return false;
        }
        for (int i = 0; i < roster.Count; i++)
        {
            Transform entry = roster[i];
            FootballerAgent agent = entry != null
                ? entry.GetComponent<FootballerAgent>() : null;
            if (agent == null || agent.home != expectedHome ||
                string.IsNullOrWhiteSpace(agent.StablePlayerId) ||
                players.ContainsKey(agent.StablePlayerId))
            {
                reason = "The live roster contains a missing component, wrong-team player, or duplicate/missing stable identity.";
                return false;
            }
            players.Add(agent.StablePlayerId, agent);
        }
        reason = string.Empty;
        return true;
    }

    public bool TrySaveCurrentMatch(string matchId, string homeTeamId,
        string awayTeamId, out string reason)
    {
        MatchSaveData snapshot;
        if (!TryCreateMatchSaveData(matchId, homeTeamId, awayTeamId,
            out snapshot, out reason))
            return false;
        if (!MatchSaveStore.Save(snapshot, out reason))
            return false;
        CurrentMatchId = snapshot.matchId;
        return true;
    }

    bool AppendSavePlayers(MatchSaveData snapshot, IList<Transform> roster,
        bool expectedHome, HashSet<string> capturedIds, out string reason)
    {
        if (roster == null)
        {
            reason = "A required roster or bench collection is missing.";
            return false;
        }
        for (int i = 0; i < roster.Count; i++)
        {
            Transform entry = roster[i];
            FootballerAgent agent = entry != null
                ? entry.GetComponent<FootballerAgent>() : null;
            if (agent == null || agent.home != expectedHome ||
                string.IsNullOrWhiteSpace(agent.StablePlayerId) ||
                !capturedIds.Add(agent.StablePlayerId) ||
                !IsFiniteVector(entry.position))
            {
                reason = "A roster entry has a missing component, wrong team, duplicate/missing stable ID, or invalid position.";
                return false;
            }

            Quaternion rotation = entry.rotation;
            if (!IsFiniteValue(rotation.x) || !IsFiniteValue(rotation.y) ||
                !IsFiniteValue(rotation.z) || !IsFiniteValue(rotation.w))
            {
                reason = "A roster entry has a non-finite rotation.";
                return false;
            }

            snapshot.players.Add(new MatchSavePlayerData
            {
                stablePlayerId = agent.StablePlayerId,
                isHome = expectedHome,
                shirtNumber = agent.number,
                isActive = agent.match == this && agent.isActiveAndEnabled &&
                    entry.gameObject.activeInHierarchy,
                isSentOff = agent.IsSentOff,
                wasSubstitutedOut = agent.match != this,
                yellowCards = GetYellowCardCount(agent),
                position = entry.position,
                rotation = rotation
            });
        }
        reason = string.Empty;
        return true;
    }

    bool IsCurrentMatchRosterPlayer(FootballerAgent player)
    {
        if (player == null || player.match != this)
            return false;
        Transform[] roster = player.home ? home : away;
        if (roster == null)
            return false;
        for (int i = 0; i < roster.Length; i++)
            if (roster[i] == player.transform)
                return true;
        return false;
    }

    static int GetTacticalLine(FootballerTacticalRole role)
    {
        switch (role)
        {
            case FootballerTacticalRole.Defender:
                return 0;
            case FootballerTacticalRole.HoldingMidfielder:
            case FootballerTacticalRole.CentralMidfielder:
            case FootballerTacticalRole.WideMidfielder:
            case FootballerTacticalRole.AttackingMidfielder:
                return 1;
            case FootballerTacticalRole.Forward:
            case FootballerTacticalRole.WideForward:
                return 2;
            default:
                return -1;
        }
    }

    const int MinimumPlayersToContinueMatch = 7;

    int CountEligiblePlayers(Transform[] roster, bool expectedHome)
    {
        if (roster == null)
            return 0;

        int count = 0;
        for (int i = 0; i < roster.Length; i++)
        {
            Transform entry = roster[i];
            FootballerAgent agent = entry != null
                ? entry.GetComponent<FootballerAgent>() : null;
            if (agent == null || agent.match != this ||
                agent.home != expectedHome || !agent.isActiveAndEnabled ||
                !agent.gameObject.activeInHierarchy || agent.IsSentOff)
                continue;
            count++;
        }
        return count;
    }

    bool HasMinimumPlayersToContinue()
    {
        return CountEligiblePlayers(home, true) >= MinimumPlayersToContinueMatch &&
            CountEligiblePlayers(away, false) >= MinimumPlayersToContinueMatch;
    }

    void CheckMinimumPlayersAfterDismissal()
    {
        if (matchEnded || HasMinimumPlayersToContinue())
            return;

        int homeCount = CountEligiblePlayers(home, true);
        int awayCount = CountEligiblePlayers(away, false);
        string shortTeam = homeCount < MinimumPlayersToContinueMatch
            ? homeTeamName : awayTeamName;
        int remaining = Mathf.Min(homeCount, awayCount);

        Debug.LogWarning("[Be A Legend] Match abandoned: " + shortTeam +
            " has fewer than " + MinimumPlayersToContinueMatch +
            " eligible players (" + remaining + " minimum across teams).");

        // The competition's administrative forfeit score is not defined here.
        // Preserve the on-pitch score and terminate play rather than inventing
        // a scoreline or allowing an invalid match to continue.
        FinishMatch();
        if (scoreText)
            scoreText.text = "MATCH ABANDONED — " + shortTeam +
                " BELOW 7 PLAYERS   " + homeScore + " - " + awayScore;
    }

    void RebalanceTeamAfterDismissal(FootballerAgent dismissed)
    {
        if (dismissed == null || dismissed.IsGoalkeeper ||
            !IsCurrentMatchRosterPlayer(dismissed))
            return;

        int vacantLine = GetTacticalLine(dismissed.TacticalRole);
        if (vacantLine < 0)
            return;

        Transform[] roster = dismissed.home ? home : away;
        if (roster == null)
            return;

        // Fill the vacancy from the adjacent, more attacking line. If the
        // dismissed player was a forward, compact the team in the opposite
        // direction. The goalkeeper is never promoted into an outfield role.
        int direction = vacantLine == 2 ? -1 : 1;
        int line = vacantLine + direction;
        Vector3 vacancyPosition = dismissed.FormationPosition;
        FootballerTacticalRole vacancyRole = dismissed.TacticalRole;

        while (line >= 0 && line <= 2)
        {
            FootballerAgent selected = null;
            float nearestDistance = float.MaxValue;

            for (int i = 0; i < roster.Length; i++)
            {
                Transform entry = roster[i];
                if (entry == null)
                    continue;

                FootballerAgent candidate = entry.GetComponent<FootballerAgent>();
                if (candidate == null || candidate == dismissed ||
                    candidate.match != this || candidate.home != dismissed.home ||
                    !candidate.isActiveAndEnabled || !candidate.gameObject.activeInHierarchy ||
                    candidate.IsSentOff || candidate.IsGoalkeeper ||
                    candidate.IsRecoveringBalance ||
                    GetTacticalLine(candidate.TacticalRole) != line ||
                    !IsCurrentMatchRosterPlayer(candidate) ||
                    !IsFiniteVector(candidate.FormationPosition) ||
                    (candidate.home && IsControlled(candidate)))
                    continue;

                float distance = (candidate.FormationPosition - vacancyPosition).sqrMagnitude;
                if (float.IsNaN(distance) || float.IsInfinity(distance) ||
                    distance >= nearestDistance)
                    continue;

                nearestDistance = distance;
                selected = candidate;
            }

            if (selected == null)
                break;

            // Move the selected player's tactical destination into the vacancy.
            // Their previous slot becomes the next vacancy in the chain.
            Vector3 previousPosition = selected.FormationPosition;
            FootballerTacticalRole previousRole = selected.TacticalRole;
            selected.SetTacticalAssignment(vacancyRole, vacancyPosition);

            vacancyPosition = previousPosition;
            vacancyRole = previousRole;
            line += direction;
        }
    }

    bool IsEligibleRestartPlayer(FootballerAgent player)
    {
        // Restart roles must be owned by this match instance. A stale player
        // reference left in a team array after a roster change cannot take or
        // receive a kickoff, free kick, throw-in, or occupy the defensive wall.
        // Reject invalid world positions centrally so every delayed restart,
        // receiver-selection, and set-piece callback shares the same boundary.
        return IsCurrentMatchRosterPlayer(player) && player.isActiveAndEnabled &&
            player.gameObject.activeInHierarchy && !player.IsSentOff &&
            !player.IsRecoveringBalance && IsFiniteVector(player.transform.position);
    }

    public bool IsKickoffPlayer(FootballerAgent player)
    {
        return kickoffPending && IsEligibleRestartPlayer(player) &&
            player.home == kickoffTeamHome && player == kickoffTaker;
    }
    public bool IsBallContactPending => pendingBallContactOwner != null ||
        pendingSlideTackleOwner != null || goalkeeperBallHoldActive;
    const float MaximumFootContactDistance = 1.35f;
    const float MaximumAnimatedBallActionDistance = 1.85f;
    const float MaximumGoalkeeperHoldCoordinate = 1000f;
    private static bool IsFiniteValue(float value)
    {
        return !float.IsNaN(value) && !float.IsInfinity(value);
    }

    private static bool IsFiniteVector(Vector3 value)
    {
        return IsFiniteValue(value.x) && IsFiniteValue(value.y) && IsFiniteValue(value.z);
    }

    LineRenderer controlledPlayerRing;
    TextMesh controlledPlayerLabel;
    Material controlledPlayerIndicatorMaterial;
    public void SetShield(bool value)
    {
        shieldHeld = !IsPlayerInputLocked && value;
        if (IsPlayerInputLocked)
        {
            mobileMove = Vector2.zero;
            sprintHeld = false;
        }
        if (shieldHeld) sprintHeld = false;
    }
    bool IsEligibleManualControlPlayer(Transform candidate)
    {
        if (candidate == null || !candidate.gameObject.activeInHierarchy)
            return false;
        FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
        // Temporary balance recovery does not revoke player ownership. The
        // selected player must remain the controlled player while MoveUser()
        // applies its recovery lock, rather than silently falling through to AI.
        return agent != null && agent.isActiveAndEnabled && agent.home &&
            !agent.IsGoalkeeper && !agent.IsSentOff && agent.match == this &&
            IsCurrentMatchRosterPlayer(agent) && IsFiniteVector(candidate.position);
    }

    bool CanSelectManualControlPlayer(Transform candidate)
    {
        if (!IsEligibleManualControlPlayer(candidate))
            return false;
        FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
        // A recovering teammate may remain selected, but cannot be the target
        // of a new automatic or manual control handoff until recovery completes.
        return agent != null && !agent.IsRecoveringBalance;
    }

    public bool IsControlled(FootballerAgent p) =>
        p != null && IsEligibleManualControlPlayer(p.transform) &&
        home != null && controlledIndex >= 0 && controlledIndex < home.Length &&
        home[controlledIndex] == p.transform;

    Transform Controlled =>
        home != null && controlledIndex >= 0 && controlledIndex < home.Length &&
        IsEligibleManualControlPlayer(home[controlledIndex])
            ? home[controlledIndex] : null;
    void DetachPreviousMatchPlayer(Transform player, HashSet<Transform> nextRoster)
    {
        if (player == null || nextRoster == null || nextRoster.Contains(player))
            return;

        FootballerAgent agent = player.GetComponent<FootballerAgent>();
        if (agent == null || agent.match != this)
            return;

        // The old player is no longer owned by this MatchRuntime. Retire any
        // player-local asynchronous action and input history before detaching.
        agent.CancelPendingBallContactFromMatch();
        CancelPendingGoalkeeperContact(agent);
        CancelPendingSlideTackleContact(agent);
        agent.NotifyManualControlChanged(true);
        agent.match = null;

        // Players generated beneath this MatchRuntime belong to the old match.
        // Keep reusable roster entries and externally-owned players untouched,
        // but retire old owned objects so they cannot remain visible/collidable.
        RetirePreviousOwnedMatchPlayer(player);
    }

    void RetirePreviousOwnedMatchPlayer(Transform previousPlayer)
    {
        if (previousPlayer == null || !previousPlayer.IsChildOf(transform))
            return;

        GameObject previousPlayerObject = previousPlayer.gameObject;
        previousPlayerObject.SetActive(false);
        if (Application.isPlaying)
            Destroy(previousPlayerObject);
        else
            DestroyImmediate(previousPlayerObject);
    }

    void DetachPreviousMatchRoster(HashSet<Transform> nextRoster)
    {
        if (home != null)
            foreach (Transform player in home)
                DetachPreviousMatchPlayer(player, nextRoster);
        if (away != null)
            foreach (Transform player in away)
                DetachPreviousMatchPlayer(player, nextRoster);
        foreach (Transform player in homeBench)
            DetachPreviousMatchPlayer(player, nextRoster);
        foreach (Transform player in awayBench)
            DetachPreviousMatchPlayer(player, nextRoster);
    }

    bool TryValidateIncomingTeam(
        List<Transform> players,
        bool expectedHome,
        string teamName,
        bool required,
        bool expectedActive,
        HashSet<Transform> seen,
        out string reason)
    {
        reason = null;
        if (players == null || players.Count == 0)
        {
            if (required)
                reason = teamName + " team must contain at least one player.";
            return !required;
        }

        for (int i = 0; i < players.Count; i++)
        {
            Transform player = players[i];
            if (player == null)
            {
                reason = teamName + " roster contains a null player at slot " + i + ".";
                return false;
            }
            if (!seen.Add(player))
            {
                reason = "Player transform '" + player.name +
                    "' appears more than once across the incoming teams or benches.";
                return false;
            }

            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent == null || !agent.enabled || agent.home != expectedHome)
            {
                reason = teamName + " player '" + player.name +
                    "' must have an enabled FootballerAgent assigned to the correct side.";
                return false;
            }
            if (player.gameObject.activeInHierarchy != expectedActive)
            {
                reason = teamName + " player '" + player.name +
                    "' has an unexpected active state for its roster role.";
                return false;
            }
        }
        return true;
    }

    bool TryValidateIncomingTeamNumbers(
        List<Transform> players,
        HashSet<int> usedNumbers,
        string teamName,
        out string reason)
    {
        reason = null;
        if (players == null)
            return true;

        for (int i = 0; i < players.Count; i++)
        {
            Transform player = players[i];
            if (player == null)
                continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            if (agent == null)
            {
                reason = teamName + " player '" + player.name + "' has no FootballerAgent.";
                return false;
            }
            if (agent.number < 1 || agent.number > 99)
            {
                reason = teamName + " player '" + player.name +
                    "' has a shirt number outside the supported range 1-99.";
                return false;
            }
            if (!usedNumbers.Add(agent.number))
            {
                reason = teamName + " contains duplicate shirt number " + agent.number + ".";
                return false;
            }
        }
        return true;
    }

    bool TryValidateIncomingPlayerPhysics(
        List<Transform> players,
        string rosterName,
        out string reason)
    {
        reason = null;
        if (players == null)
            return true;

        for (int i = 0; i < players.Count; i++)
        {
            Transform player = players[i];
            if (player == null)
                continue;
            Rigidbody body = player.GetComponent<Rigidbody>();
            if (body == null || !body.isKinematic || !body.detectCollisions ||
                !IsFiniteValue(body.mass) || body.mass <= 0f ||
                !IsFiniteVector(player.position))
            {
                reason = rosterName + " player '" + player.name +
                    "' requires a kinematic collision-enabled Rigidbody, positive finite mass and finite position.";
                return false;
            }
        }
        return true;
    }

    bool TryValidateIncomingRosters(
        List<Transform> h,
        List<Transform> a,
        List<Transform> homeSubstitutes,
        List<Transform> awaySubstitutes,
        out string reason)
    {
        HashSet<Transform> seen = new HashSet<Transform>();
        if (!TryValidateIncomingTeam(h, true, "Home starters", true, true, seen, out reason))
            return false;
        if (!TryValidateIncomingTeam(a, false, "Away starters", true, true, seen, out reason))
            return false;
        if (!TryValidateIncomingTeam(homeSubstitutes, true, "Home substitutes", false, false, seen, out reason))
            return false;
        if (!TryValidateIncomingTeam(awaySubstitutes, false, "Away substitutes", false, false, seen, out reason))
            return false;

        HashSet<int> homeNumbers = new HashSet<int>();
        HashSet<int> awayNumbers = new HashSet<int>();
        if (!TryValidateIncomingTeamNumbers(h, homeNumbers, "Home", out reason) ||
            !TryValidateIncomingTeamNumbers(homeSubstitutes, homeNumbers, "Home", out reason) ||
            !TryValidateIncomingTeamNumbers(a, awayNumbers, "Away", out reason) ||
            !TryValidateIncomingTeamNumbers(awaySubstitutes, awayNumbers, "Away", out reason))
            return false;

        if (!TryValidateIncomingPlayerPhysics(h, "Home starters", out reason) ||
            !TryValidateIncomingPlayerPhysics(a, "Away starters", out reason) ||
            !TryValidateIncomingPlayerPhysics(homeSubstitutes, "Home substitutes", out reason) ||
            !TryValidateIncomingPlayerPhysics(awaySubstitutes, "Away substitutes", out reason))
            return false;
        return true;
    }

    public void Initialize(GameObject ballObject, List<Transform> h, List<Transform> a,
        List<Transform> homeSubstitutes = null, List<Transform> awaySubstitutes = null)
    {
        // Validate required match objects before retiring the current match.
        // A bad initialization request must not partially dismantle a live match.
        if (ballObject == null || h == null || a == null)
        {
            Debug.LogError("[Be A Legend] Match initialization rejected: ball object and both team lists are required.", this);
            return;
        }

        Rigidbody incomingBall = ballObject.GetComponent<Rigidbody>();
        if (incomingBall == null)
        {
            Debug.LogError("[Be A Legend] Match initialization rejected: the ball object has no Rigidbody.", ballObject);
            return;
        }

        BallMarker incomingBallMarker = ballObject.GetComponent<BallMarker>();
        Collider incomingBallCollider = ballObject.GetComponent<Collider>();
        if (incomingBallMarker == null || incomingBallCollider == null ||
            !incomingBallCollider.enabled || incomingBallCollider.isTrigger)
        {
            Debug.LogError("[Be A Legend] Match initialization rejected: the ball requires a BallMarker and an enabled non-trigger Collider on its Rigidbody object.", ballObject);
            return;
        }

        string rosterError;
        if (!TryValidateIncomingRosters(h, a, homeSubstitutes, awaySubstitutes, out rosterError))
        {
            Debug.LogError("[Be A Legend] Match initialization rejected: " + rosterError, this);
            return;
        }

        // A successful new-match initialization starts a new logical identity.
        // Do not let a previously loaded match ID leak into the new fixture.
        ResetCurrentMatchIdentity();
        lastBallTouchPlayer = null;
        pendingPassPlayerId = null;
        pendingShotPlayerId = null;
        matchPlayerStats.Clear();

        // A reused MatchRuntime may be initialized after full time or half time,
        // both of which freeze the global clock. A new validated match must
        // restore normal simulation before its players and ball are activated.
        Time.timeScale = 1f;

        // Retire animation-driven ball and tackle contacts before replacing
        // the previous teams; queued AnimationEvents must not resolve in the new match.
        FootballerAgent previousBallContactOwner = pendingBallContactOwner;
        CancelPendingGoalkeeperContact(previousBallContactOwner);
        pendingBallContactOwner = null;
        if (previousBallContactOwner != null)
            previousBallContactOwner.CancelPendingBallContactFromMatch();
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);
        ClearPendingSlideTackleContactState();

        // Clean up any previous match while its original Rigidbody is still
        // assigned; otherwise a held ball could remain kinematic on reuse.
        CancelGoalkeeperBallHold(false);
        goalkeeperBallHolder = null;
        goalkeeperBallHoldUntil = 0f;

        // Reset referee and phase state so the next match cannot inherit
        // cards, offside candidates, advantage, restart timing or kickoff ownership.
        yellowCards.Clear();
        sentOffPlayers.Clear();
        substitutedOutPlayers.Clear();
        ClearOffsideState();
        advantageActive = false;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        advantageExpiresAt = 0f;
        advantageFoulPosition = Vector3.zero;
        lastTouchHome = true;
        lastBallTouchAt = -10f;
        // A reused match must not inherit a recent goalkeeper parry or its
        // attacker assignment; otherwise the new match can treat unrelated
        // early play as a continuation of the previous match's rebound.
        lastGoalkeeperParryAt = -10f;
        lastGoalkeeperParryHome = false;
        goalkeeperReboundRunner = null;
        goalkeeperReboundRunnerHome = false;
        goalkeeperReboundRunnerParryAt = -10f;
        nextGoalkeeperReboundRunnerEvaluationAt = 0f;
        refereeStatusText = null;
        refereeStatusUntil = 0f;
        setPieceKind = SetPieceKind.None;
        setPieceActive = false;
        setPieceTeamHome = false;
        setPieceIsIndirectFreeKick = false;
        setPieceReadyAt = 0f;
        setPieceTaker = null;
        setPieceSideSign = 0;
        setPieceGoalSign = 0;
        kickoffTeamHome = true;
        kickoffPending = false;
        kickoffTaker = null;
        restartDelay = 0f;
        elapsed = 0f;
        halfTimeActive = false;
        secondHalfStarted = false;
        teamsSwitchedEnds = false;
        openingKickoffTeamHome = kickoffTeamHome;
        homeSubstitutionsUsed = 0;
        awaySubstitutionsUsed = 0;
        matchEnded = false;
        homeScore = 0;
        awayScore = 0;
        sprintStamina = 100f;
        nextTackleTime = 0f;
        nextDribbleTime = 0f;

        // A reused MatchRuntime must not carry virtual input from its previous match.
        mobileMove = Vector2.zero;
        sprintHeld = false;
        shieldHeld = false;

        // Preserve players reused by the next match, but detach every player
        // that belonged only to the previous active teams or their benches.
        HashSet<Transform> nextRoster = new HashSet<Transform>();
        if (h != null) foreach (Transform player in h) if (player != null) nextRoster.Add(player);
        if (a != null) foreach (Transform player in a) if (player != null) nextRoster.Add(player);
        if (homeSubstitutes != null) foreach (Transform player in homeSubstitutes) if (player != null) nextRoster.Add(player);
        if (awaySubstitutes != null) foreach (Transform player in awaySubstitutes) if (player != null) nextRoster.Add(player);
        DetachPreviousMatchRoster(nextRoster);

        Rigidbody previousBall = ball;
        RetirePreviousOwnedBall(previousBall, incomingBall);
        ball = incomingBall;
        // A previous full-time freeze must never leak into the next match.
        if (ball != null)
        {
            ball.isKinematic = false;
            ball.detectCollisions = true;
            ball.useGravity = true;
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            // Every newly initialized match starts from the center spot,
            // even when MatchRuntime reuses a ball left elsewhere last match.
            ball.position = new Vector3(0f, .35f, 0f);
        }
        // A reused MatchRuntime may receive a different ball instance; never
        // leave the broadcast camera following the previous match's ball.
        if (broadcastCamera != null && ball != null)
            broadcastCamera.ReturnToBallView(ball.transform);
        home=h.ToArray(); away=a.ToArray();
        homeBench.Clear(); awayBench.Clear();
        if (homeSubstitutes != null) homeBench.AddRange(homeSubstitutes);
        if (awaySubstitutes != null) awayBench.AddRange(awaySubstitutes);
        nextHomeBenchIndex = 0; nextAwayBenchIndex = 0;
        previousBallPosition = ball != null ? ball.position : Vector3.zero;
        hasPreviousBallPosition = ball != null;
        foreach (Transform p in home)
        {
            if (p == null) continue;
            FootballerAgent agent = p.GetComponent<FootballerAgent>();
            if (agent == null) continue;
            agent.match = this;
            agent.ResetForNewMatch();
        }
        foreach (Transform p in away)
        {
            if (p == null) continue;
            FootballerAgent agent = p.GetComponent<FootballerAgent>();
            if (agent == null) continue;
            agent.match = this;
            agent.ResetForNewMatch();
        }
        foreach (Transform p in homeBench)
        {
            if (p == null) continue;
            FootballerAgent agent = p.GetComponent<FootballerAgent>();
            if (agent == null) continue;
            agent.match = this;
            agent.ResetForNewMatch();
        }
        foreach (Transform p in awayBench)
        {
            if (p == null) continue;
            FootballerAgent agent = p.GetComponent<FootballerAgent>();
            if (agent == null) continue;
            agent.match = this;
            agent.ResetForNewMatch();
        }
        PositionKickoffPlayers();
        SelectNearestHomeOutfieldPlayer();
        CreateControlledPlayerIndicator();
        CareerProgression.Load();
        lastSprintUseTime = Time.time;
    }

    void RetirePreviousOwnedBall(Rigidbody previousBall, Rigidbody incomingBall)
    {
        // Reinitialization may supply a replacement ball. Only retire the old
        // object when it belongs to this runtime hierarchy; externally-owned
        // balls remain untouched.
        if (previousBall == null || previousBall == incomingBall ||
            !previousBall.transform.IsChildOf(transform))
            return;

        GameObject previousBallObject = previousBall.gameObject;
        previousBall.velocity = Vector3.zero;
        previousBall.angularVelocity = Vector3.zero;
        previousBall.isKinematic = true;
        previousBall.detectCollisions = false;

        Collider[] colliders = previousBallObject.GetComponentsInChildren<Collider>(true);
        for (int i = 0; i < colliders.Length; i++)
            if (colliders[i] != null)
                colliders[i].enabled = false;

        previousBallObject.SetActive(false);
        if (Application.isPlaying) Destroy(previousBallObject);
        else DestroyImmediate(previousBallObject);
    }

    void FixedUpdate()
    {
        // Track the ball at the physics cadence, not the rendered-frame cadence.
        // A fast ball can cross a boundary between two rendered Update calls;
        // sampling each physics step preserves the first boundary crossing.
        if (ball == null || ball.isKinematic || matchEnded || halfTimeActive ||
            kickoffPending || setPieceActive || restartDelay > 0f || IsBallContactPending)
            return;

        DetectBallOutOfPlay();
        if (ball != null && IsFiniteVector(ball.position))
        {
            previousBallPosition = ball.position;
            hasPreviousBallPosition = true;
        }
    }

    void Update()
    {
        if(matchEnded)return;

        RecoverInvalidBallState();

        // Recover control if a selected player is disabled, dismissed, moved
        // out of the home roster, or otherwise removed without the normal
        // substitution/card callback. Missing roster/ball data must also clear
        // the stale selection and virtual inputs instead of skipping recovery.
        if (home == null || home.Length == 0 || ball == null ||
            !IsEligibleManualControlPlayer(
                controlledIndex >= 0 && home != null && controlledIndex < home.Length
                    ? home[controlledIndex] : null))
            SelectNearestHomeOutfieldPlayer();

        // The kickoff taker can become unavailable after initial placement
        // (for example, through a delayed recovery or an external roster change).
        // Rebuild kickoff roles only when the assigned taker is no longer eligible;
        // otherwise this would repeatedly reposition the teams during the pause.
        if (kickoffPending && !IsKickoffPlayer(kickoffTaker))
            PositionKickoffPlayers();

        if (advantageActive)
            UpdateAdvantage();

        if (pendingGoalkeeperContact)
        {
            if (IsRestarting ||
                !IsEligibleGoalkeeperBallHolder(pendingBallContactOwner))
            {
                CancelPendingGoalkeeperContact(pendingBallContactOwner);
            }
            else if (Time.time >= pendingGoalkeeperContactExpiresAt)
            {
                Debug.LogWarning("[Be A Legend] Goalkeeper contact AnimationEvent timed out; applying a range-checked safety resolution.", pendingBallContactOwner);
                ResolveAnimationGoalkeeperContact(pendingBallContactOwner, true);
            }
        }

        if (!pendingGoalkeeperContact && pendingBallContactOwner != null)
        {
            FootballerAgent contactOwner = pendingBallContactOwner;
            bool invalidContactOwner = !contactOwner.isActiveAndEnabled ||
                contactOwner.IsSentOff || !contactOwner.gameObject.activeInHierarchy ||
                contactOwner.match != this || contactOwner.IsRecoveringBalance;
            bool invalidSetPieceOwner = setPieceActive &&
                (contactOwner != setPieceTaker || contactOwner.home != setPieceTeamHome);

            // AnimationEvents can be delayed beyond a dismissal, roster move,
            // balance recovery or set-piece reassignment. Retire the stale
            // request here instead of keeping the global ball-contact gate busy.
            if (IsRestarting || invalidContactOwner || invalidSetPieceOwner)
            {
                // Route cancellation through MatchRuntime so a pending throw-in
                // also completes its restart and restores the ball's physics.
                CancelPendingBallContact(contactOwner);
                contactOwner.CancelPendingBallContactFromMatch();
            }
        }

        if (pendingSlideTackleOwner != null)
        {
            FootballerAgent tackler = pendingSlideTackleOwner;
            FootballerAgent targetAgent = pendingSlideTackleTarget != null
                ? pendingSlideTackleTarget.GetComponent<FootballerAgent>() : null;
            bool invalidTackler = tackler.match != this ||
                !tackler.isActiveAndEnabled || tackler.IsSentOff ||
                !tackler.gameObject.activeInHierarchy;
            bool invalidTarget = pendingSlideTackleTarget == null ||
                !pendingSlideTackleTarget.gameObject.activeInHierarchy ||
                targetAgent == null || targetAgent.match != this ||
                !targetAgent.isActiveAndEnabled || targetAgent.IsSentOff ||
                !targetAgent.gameObject.activeInHierarchy;

            if (IsRestarting || IsKickoffPending || IsSetPiecePending || invalidTackler || invalidTarget)
            {
                CancelPendingSlideTackleContact(tackler);
            }
            else if (Time.time >= pendingSlideTackleExpiresAt)
            {
                Debug.LogWarning("[Be A Legend] Tackle contact AnimationEvent did not arrive before its timeout. " +
                    "The tackle outcome was cancelled instead of awarding an unconfirmed ball win.", pendingSlideTackleOwner);
                CancelPendingSlideTackleContact(pendingSlideTackleOwner);
            }
        }

        bool sprintButtonHeld =
            sprintHeld || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
        // Match MoveUser's remapped deadzone: inputStrength reaches the
        // movement-active threshold (0.05) at a raw stick magnitude of 0.145.
        // Drain stamina as soon as sprint can produce actual player movement,
        // rather than allowing boosted-speed movement in the gap below 0.20.
        const float sprintMovementInputThreshold = 0.145f;
        FootballerAgent sprintActor = Controlled != null
            ? Controlled.GetComponent<FootballerAgent>() : null;
        bool sprintActorCanMove = sprintActor != null &&
            sprintActor.isActiveAndEnabled && !sprintActor.IsRecoveringBalance;
        bool sprintWithMovement = !kickoffPending && !setPieceActive &&
            restartDelay <= 0f && !matchEnded && !shieldHeld && sprintButtonHeld &&
            sprintActorCanMove && ReadMoveInput().sqrMagnitude >=
                sprintMovementInputThreshold * sprintMovementInputThreshold;

        if (sprintWithMovement)
        {
            // Keep the recovery timer alive while sprint is requested, even if
            // stamina is empty; otherwise holding sprint can cause refill/drain flicker.
            lastSprintUseTime = Time.time;
            if (sprintStamina > 0.5f)
                sprintStamina = Mathf.Max(0f,
                    sprintStamina - SprintDrainPerSecond * Time.deltaTime);
        }
        else if (Time.time - lastSprintUseTime >= SprintRecoveryDelay)
        {
            sprintStamina = Mathf.Min(100f,
                sprintStamina + SprintRecoveryPerSecond * Time.deltaTime);
        }
        // The short post-goal presentation pause is not active match time.
        // Capture its state before counting down so the final pause frame is
        // excluded as well; ordinary set-piece delays continue to use the clock.
        bool goalRestartWasActive = restartDelay > 0f;
        if(restartDelay>0f){restartDelay-=Time.deltaTime;if(restartDelay<=0f)ResetForKickoff();}
        if (setPieceActive)
            UpdateSetPiece();
        if (!goalRestartWasActive)
            elapsed += Time.deltaTime;

        if (!secondHalfStarted && elapsed >= MatchClockHalfDurationSeconds)
        {
            elapsed = MatchClockHalfDurationSeconds;
            EnterHalfTime();
        }

        int clockSeconds = Mathf.FloorToInt(MatchClockSeconds);
        int clockMinutes = clockSeconds / 60;
        int clockRemainder = clockSeconds % 60;
        if (scoreText)
            scoreText.text = $"{homeTeamName}  {homeScore}  -  {awayScore}  {awayTeamName}     " +
                $"{MatchPeriodText}  {clockMinutes:00}:{clockRemainder:00}";
        if(careerText){CareerSaveData career=CareerProgression.Data;careerText.text=$"CAREER  LV {career.level}   XP {career.experience}   G {career.goals}   SH {career.shots}   P {career.passes}   T {career.successfulTackles}   D {career.dribbles}";}

        if (halfTimeActive)
            return;

        if(Input.GetKeyDown(KeyCode.Space))Shoot();
        if(Input.GetKeyDown(KeyCode.X))Pass();
        if(Input.GetKeyDown(KeyCode.B))ThroughPass();
        if(Input.GetKeyDown(KeyCode.N))Cross();
        if(Input.GetKeyDown(KeyCode.Tab))SwitchPlayer();
        if(Input.GetKeyDown(KeyCode.C))Tackle();
        if(Input.GetKeyDown(KeyCode.V))Dribble();
        if (secondHalfStarted && elapsed >= MatchClockFullDurationSeconds)
            FinishMatch();
    }

    void SwitchTeamsEndsForSecondHalf()
    {
        // Preserve each team's identity while mirroring its saved tactical
        // formation and facing direction across the halfway line.
        if (home != null)
        {
            for (int i = 0; i < home.Length; i++)
            {
                FootballerAgent agent = home[i] != null
                    ? home[i].GetComponent<FootballerAgent>() : null;
                if (agent != null && agent.match == this && agent.home &&
                    !agent.IsSentOff)
                    agent.SwitchFormationEnds();
            }
        }
        if (away != null)
        {
            for (int i = 0; i < away.Length; i++)
            {
                FootballerAgent agent = away[i] != null
                    ? away[i].GetComponent<FootballerAgent>() : null;
                if (agent != null && agent.match == this && !agent.home &&
                    !agent.IsSentOff)
                    agent.SwitchFormationEnds();
            }
        }
    }

    public bool StartSecondHalf()
    {
        if (!halfTimeActive || matchEnded || secondHalfStarted)
            return false;

        halfTimeActive = false;
        secondHalfStarted = true;
        teamsSwitchedEnds = true;
        kickoffTeamHome = !openingKickoffTeamHome;
        SwitchTeamsEndsForSecondHalf();
        restartDelay = 0f;
        ResetForKickoff();
        Time.timeScale = 1f;
        ShowRefereeStatus("SECOND HALF — " + (kickoffTeamHome ? homeTeamName : awayTeamName) + " KICK OFF", 3f);
        return true;
    }

    void EnterHalfTime()
    {
        if (matchEnded || halfTimeActive || secondHalfStarted)
            return;

        if (!string.IsNullOrWhiteSpace(pendingPassPlayerId))
        {
            CareerMatchPlayerStats pendingPassStats =
                FindTrackedPlayerStats(pendingPassPlayerId);
            if (pendingPassStats != null)
                pendingPassStats.failedPasses = pendingPassStats.failedPasses == int.MaxValue
                    ? int.MaxValue : pendingPassStats.failedPasses + 1;
            pendingPassPlayerId = null;
        }
        pendingShotPlayerId = null;
        halfTimeActive = true;
        ClearVirtualMovementInput();
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);
        CancelPendingGoalkeeperContact(pendingBallContactOwner);
        CancelGoalkeeperBallHold(false);
        if (pendingBallContactOwner != null)
        {
            FootballerAgent owner = pendingBallContactOwner;
            pendingBallContactOwner = null;
            owner.CancelPendingBallContactFromMatch();
        }

        kickoffPending = false;
        kickoffTaker = null;
        setPieceActive = false;
        setPieceKind = SetPieceKind.None;
        setPieceTaker = null;
        restartDelay = 0f;
        ClearOffsideState();
        advantageActive = false;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        advantageExpiresAt = 0f;

        if (ball != null)
        {
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            ball.useGravity = false;
            ball.detectCollisions = false;
            ball.isKinematic = true;
            ball.position = new Vector3(0f, .35f, 0f);
            previousBallPosition = ball.position;
            hasPreviousBallPosition = true;
        }

        if (scoreText)
            scoreText.text = $"HALF TIME   {homeTeamName} {homeScore} - {awayScore} {awayTeamName}";
        Time.timeScale = 0f;
    }

    void LateUpdate()
    {
        // Full time freezes post-movement collision corrections and UI tracking;
        // otherwise this loop can still reposition players after their agents stop.
        if (matchEnded) return;

        if (!setPieceActive)
            ResolvePlayerBodyContacts();
        UpdateControlledPlayerIndicator();

        if (!goalkeeperBallHoldActive || ball == null)
            return;

        if (IsRestarting || !IsEligibleGoalkeeperBallHolder(goalkeeperBallHolder))
        {
            CancelGoalkeeperBallHold(false);
            return;
        }

        if (!UpdateGoalkeeperBallHoldPose())
            return;
        if (Time.time >= goalkeeperBallHoldUntil)
            ReleaseGoalkeeperBallHold();
    }

    void ResolvePlayerBodyContacts()
    {
        if (home == null || away == null) return;

        int total = home.Length + away.Length;
        const float desiredSpacing = 0.88f;
        const float maximumCorrectionPerPlayer = 0.045f;
        // Reuse scratch buffers: this method runs every LateUpdate, so
        // allocating two roster-sized arrays here would create steady garbage
        // collection pressure on lower-memory mobile devices.
        if (collisionPlayersCache == null || collisionPlayersCache.Length != total)
        {
            collisionPlayersCache = new Transform[total];
            collisionCorrectionsCache = new Vector3[total];
            collisionAgentsCache = new FootballerAgent[total];
        }
        Transform[] players = collisionPlayersCache;
        Vector3[] corrections = collisionCorrectionsCache;
        FootballerAgent[] agents = collisionAgentsCache;
        for (int i = 0; i < total; i++)
        {
            players[i] = null;
            agents[i] = null;
            corrections[i] = Vector3.zero;
        }

        // Snapshot the complete roster and its agents before evaluating
        // pairs, so every later pair reads initialized cached references.
        for (int i = 0; i < total; i++)
        {
            Transform player = i < home.Length ? home[i] : away[i - home.Length];
            players[i] = player;
            if (player != null && player.gameObject.activeInHierarchy)
                agents[i] = player.GetComponent<FootballerAgent>();
        }

        // Collect contacts from one stable post-movement snapshot. Applying
        // corrections inside the pair loop made later pairs measure positions
        // already changed by earlier pairs, amplifying crowd jitter.
        for (int i = 0; i < total; i++)
        {
            Transform player = players[i];
            FootballerAgent agentA = agents[i];
            if (player == null || !player.gameObject.activeInHierarchy ||
                agentA == null || !agentA.isActiveAndEnabled ||
                agentA.match != this || agentA.IsSentOff ||
                !IsFiniteVector(player.position)) continue;

            for (int j = i + 1; j < total; j++)
            {
                Transform other = players[j];
                FootballerAgent agentB = agents[j];
                if (other == null || !other.gameObject.activeInHierarchy) continue;
                if (agentB == null || !agentB.isActiveAndEnabled ||
                    agentB.match != this || agentB.IsSentOff ||
                    !IsFiniteVector(other.position)) continue;

                Vector3 offset = player.position - other.position;
                offset.y = 0f;
                // Most roster pairs are not in contact range. Compare squared
                // distance first and pay for a square root only for actual overlaps.
                float distanceSqr = offset.sqrMagnitude;
                if (distanceSqr >= desiredSpacing * desiredSpacing) continue;
                float distance = Mathf.Sqrt(distanceSqr);

                Vector3 direction;
                if (distance > 0.001f)
                {
                    direction = offset / distance;
                }
                else
                {
                    int stableSide = ((i * 31 + j * 17) % 2 == 0) ? 1 : -1;
                    direction = new Vector3(stableSide, 0f, 0.25f * stableSide).normalized;
                }

                float correction = Mathf.Min(
                    (desiredSpacing - distance) * 0.28f,
                    maximumCorrectionPerPlayer);
                Vector3 displacement = direction * correction;
                corrections[i] += displacement;
                corrections[j] -= displacement;
            }
        }

        // Apply one bounded aggregate correction per player. Dense groups can
        // no longer accumulate an unbounded series of pairwise nudges.
        for (int i = 0; i < total; i++)
        {
            Transform player = players[i];
            if (player == null || corrections[i].sqrMagnitude < 0.000001f)
                continue;

            FootballerAgent agent = agents[i];
            if (agent == null || !agent.isActiveAndEnabled ||
                agent.match != this || agent.IsSentOff ||
                !player.gameObject.activeInHierarchy)
                continue;

            Vector3 displacement = Vector3.ClampMagnitude(
                corrections[i], maximumCorrectionPerPlayer);
            Vector3 next = player.position + displacement;
            next.x = Mathf.Clamp(next.x, -51f, 51f);
            next.z = Mathf.Clamp(next.z, -33f, 33f);
            player.position = next;
        }
    }

    void OnDestroy()
    {
        ReleaseControlledPlayerIndicator();
    }

    void ReleaseControlledPlayerIndicator()
    {
        if (controlledPlayerRing != null)
        {
            GameObject ringObject = controlledPlayerRing.gameObject;
            if (Application.isPlaying) Destroy(ringObject);
            else DestroyImmediate(ringObject);
            controlledPlayerRing = null;
        }

        if (controlledPlayerLabel != null)
        {
            GameObject labelObject = controlledPlayerLabel.gameObject;
            if (Application.isPlaying) Destroy(labelObject);
            else DestroyImmediate(labelObject);
            controlledPlayerLabel = null;
        }

        if (controlledPlayerIndicatorMaterial != null)
        {
            if (Application.isPlaying) Destroy(controlledPlayerIndicatorMaterial);
            else DestroyImmediate(controlledPlayerIndicatorMaterial);
            controlledPlayerIndicatorMaterial = null;
        }
    }

    void CreateControlledPlayerIndicator()
    {
        if (controlledPlayerRing != null) return;

        GameObject marker = new GameObject("Controlled Player Indicator");
        marker.transform.SetParent(transform, false);
        controlledPlayerRing = marker.AddComponent<LineRenderer>();
        controlledPlayerRing.useWorldSpace = true;
        controlledPlayerRing.loop = true;
        controlledPlayerRing.positionCount = 48;
        controlledPlayerRing.widthMultiplier = 0.13f;
        controlledPlayerRing.numCapVertices = 2;
        controlledPlayerRing.numCornerVertices = 2;
        controlledPlayerRing.startColor = new Color(1f, 0.88f, 0.05f, 1f);
        controlledPlayerRing.endColor = controlledPlayerRing.startColor;
        controlledPlayerRing.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        controlledPlayerRing.receiveShadows = false;

        Shader markerShader = Shader.Find("Universal Render Pipeline/Unlit") ??
            Shader.Find("Sprites/Default") ?? Shader.Find("Unlit/Color") ??
            Shader.Find("Standard");
        if (markerShader != null)
        {
            controlledPlayerIndicatorMaterial = new Material(markerShader);
            controlledPlayerIndicatorMaterial.color = new Color(1f, 0.88f, 0.05f, 1f);
            controlledPlayerRing.sharedMaterial = controlledPlayerIndicatorMaterial;
        }
        controlledPlayerRing.enabled = false;

        GameObject labelObject = new GameObject("Controlled Player Number");
        labelObject.transform.SetParent(transform, false);
        controlledPlayerLabel = labelObject.AddComponent<TextMesh>();
        controlledPlayerLabel.anchor = TextAnchor.LowerCenter;
        controlledPlayerLabel.alignment = TextAlignment.Center;
        controlledPlayerLabel.fontSize = 64;
        controlledPlayerLabel.characterSize = 0.22f;
        controlledPlayerLabel.fontStyle = FontStyle.Bold;
        controlledPlayerLabel.color = new Color(1f, 0.9f, 0.08f, 1f);
        Font builtInFont = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        if (builtInFont != null)
            controlledPlayerLabel.font = builtInFont;

        MeshRenderer labelRenderer = controlledPlayerLabel.GetComponent<MeshRenderer>();
        if (labelRenderer != null)
        {
            labelRenderer.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            labelRenderer.receiveShadows = false;
            labelRenderer.sortingOrder = 20;
        }
        controlledPlayerLabel.gameObject.SetActive(false);
    }

    void UpdateControlledPlayerIndicator()
    {
        if (controlledPlayerRing == null)
            CreateControlledPlayerIndicator();

        Transform player = Controlled;
        if (player == null)
        {
            controlledPlayerRing.enabled = false;
            if (controlledPlayerLabel != null)
                controlledPlayerLabel.gameObject.SetActive(false);
            return;
        }

        controlledPlayerRing.enabled = true;
        if (controlledPlayerLabel != null)
        {
            FootballerAgent selectedAgent = player.GetComponent<FootballerAgent>();
            controlledPlayerLabel.text = selectedAgent != null
                ? selectedAgent.number.ToString()
                : "?";
            controlledPlayerLabel.transform.position = player.position + Vector3.up * 2.55f;
            Camera activeCamera = Camera.main;
            if (activeCamera != null)
                controlledPlayerLabel.transform.rotation = Quaternion.LookRotation(
                    -activeCamera.transform.forward, activeCamera.transform.up);
            controlledPlayerLabel.gameObject.SetActive(true);
        }

        const float radius = 0.98f;
        Vector3 center = player.position;
        center.y = 0.045f;
        for (int i = 0; i < controlledPlayerRing.positionCount; i++)
        {
            float angle = i * Mathf.PI * 2f / controlledPlayerRing.positionCount;
            controlledPlayerRing.SetPosition(i, center +
                new Vector3(Mathf.Cos(angle) * radius, 0f, Mathf.Sin(angle) * radius));
        }
    }

    public bool IsRecentGoalkeeperParryForTeam(bool defendingTeamHome)
    {
        return !IsRestarting && !matchEnded &&
            lastGoalkeeperParryHome == defendingTeamHome &&
            Time.time - lastGoalkeeperParryAt >= 0f &&
            Time.time - lastGoalkeeperParryAt <= 1.25f;
    }

    void RegisterGoalkeeperParry(FootballerAgent keeper)
    {
        if (!IsEligibleGoalkeeperBallHolder(keeper) || ball == null ||
            !IsFiniteVector(ball.position) || !IsFiniteVector(ball.velocity))
            return;
        lastGoalkeeperParryHome = keeper.home;
        lastGoalkeeperParryAt = Time.time;
        goalkeeperReboundRunner = null;
        goalkeeperReboundRunnerParryAt = -10f;
        nextGoalkeeperReboundRunnerEvaluationAt = 0f;
    }

    public bool IsGoalkeeperBallHeldBy(FootballerAgent keeper)
    {
        return goalkeeperBallHoldActive && IsEligibleGoalkeeperBallHolder(keeper) &&
            goalkeeperBallHolder == keeper;
    }

    public bool IsGoalkeeperContactPending(FootballerAgent keeper)
    {
        return pendingGoalkeeperContact && IsEligibleGoalkeeperBallHolder(keeper) &&
            pendingBallContactOwner == keeper;
    }

    public bool TryPlayGoalkeeperContactAction(
        FootballerAgent keeper,
        string action,
        Vector3 clearanceImpulse,
        float holdDuration,
        float timeout,
        float timeToGoal,
        out bool animationStarted)
    {
        animationStarted = false;
        // Reject stale goalkeeper requests before animation lookup or the
        // immediate compatibility fallback can affect the ball.
        if (!IsEligibleGoalkeeperBallHolder(keeper) ||
            ball == null || !IsFiniteVector(keeper.transform.position) ||
            !IsFiniteVector(ball.position) || !IsFiniteVector(ball.velocity) ||
            !IsFiniteVector(ball.angularVelocity) ||
            IsRestarting || IsBallContactPending ||
            string.IsNullOrEmpty(action) || !IsFiniteValue(timeout) || timeout <= 0f ||
            !IsFiniteValue(holdDuration) || !IsFiniteValue(timeToGoal) ||
            !IsFiniteVector(clearanceImpulse))
            return false;

        bool isCatch = action == "Catch";
        if (!isCatch && !action.StartsWith("Save", System.StringComparison.Ordinal))
            return false;

        FootballerAnimationDriver animation = keeper.GetComponent<FootballerAnimationDriver>();
        if (animation == null)
            animation = keeper.GetComponentInChildren<FootballerAnimationDriver>(true);
        FootballerAnimationEventRelay relay =
            keeper.GetComponentInChildren<FootballerAnimationEventRelay>(true);

        if (animation == null || relay == null)
        {
            Debug.LogWarning("[Be A Legend] Goalkeeper " + action +
                " used the immediate compatibility path because its Animator or AnimationEvent relay is unavailable.", keeper);
            return ResolveGoalkeeperContactFallback(keeper, isCatch, clearanceImpulse, holdDuration);
        }

        if (!animation.TryPlayAction(action))
        {
            Debug.LogWarning("[Be A Legend] Goalkeeper " + action +
                " used the immediate compatibility path because the action could not start.", keeper);
            return ResolveGoalkeeperContactFallback(keeper, isCatch, clearanceImpulse, holdDuration);
        }

        // Very late shots cannot wait for the authored event without risking a goal.
        // Start the save pose, but resolve the emergency parry immediately.
        animationStarted = true;

        if (!isCatch && timeToGoal <= 0.20f)
            return ResolveGoalkeeperContactFallback(keeper, false, clearanceImpulse, 0f);

        pendingBallContactOwner = keeper;
        pendingGoalkeeperContact = true;
        pendingGoalkeeperContactIsCatch = isCatch;
        pendingGoalkeeperContactImpulse = clearanceImpulse;
        pendingGoalkeeperHoldDuration = Mathf.Clamp(holdDuration, 0.35f, 1.6f);
        pendingGoalkeeperContactExpiresAt = Time.time + Mathf.Clamp(timeout, 0.25f, 1.25f);
        return true;
    }

    public void ResolveAnimationGoalkeeperContact(
        FootballerAgent keeper,
        bool timeoutFallback)
    {
        if (!pendingGoalkeeperContact || keeper == null ||
            pendingBallContactOwner != keeper)
            return;

        bool isCatch = pendingGoalkeeperContactIsCatch;
        Vector3 clearanceImpulse = pendingGoalkeeperContactImpulse;
        float holdDuration = pendingGoalkeeperHoldDuration;
        ClearPendingGoalkeeperContactState();

        // The pending owner may have been dismissed or deactivated while
        // the keeper animation was waiting for its contact frame.
        if (IsRestarting || ball == null ||
            !IsEligibleGoalkeeperBallHolder(keeper) ||
            !IsFiniteVector(keeper.transform.position) ||
            !IsFiniteVector(ball.position) || !IsFiniteVector(ball.velocity) ||
            !IsFiniteVector(ball.angularVelocity) ||
            !IsFiniteVector(clearanceImpulse) || !IsFiniteValue(holdDuration))
            return;

        if (isCatch)
        {
            if (TryBeginGoalkeeperBallHold(keeper, holdDuration))
                return;

            Debug.LogWarning("[Be A Legend] Keeper catch contact was rejected because the ball left the secure-hold window; no delayed clearance was applied.", keeper);
            return;
        }

        Vector3 horizontalOffset = ball.position - keeper.transform.position;
        horizontalOffset.y = 0f;
        float ownGoalX = -GetAttackDirection(keeper.home) * 51.45f;
        bool ballStillInField = ownGoalX < 0f
            ? ball.position.x > ownGoalX
            : ball.position.x < ownGoalX;
        if (!ballStillInField || horizontalOffset.magnitude > 5.8f ||
            ball.position.y < -0.1f || ball.position.y > 5.6f)
        {
            Debug.LogWarning("[Be A Legend] Goalkeeper save contact was cancelled because the shot left the keeper's live reach window.", keeper);
            return;
        }

        RecordBallTouch(keeper, false);
        RegisterGoalkeeperParry(keeper);
        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Goalkeeper save used a range-checked safety parry because its AnimationEvent did not arrive.", keeper);

        ApplyBallImpulse(clearanceImpulse, false, false);
    }

    bool ResolveGoalkeeperContactFallback(
        FootballerAgent keeper,
        bool isCatch,
        Vector3 clearanceImpulse,
        float holdDuration)
    {
        if (ball == null || IsRestarting ||
            !IsEligibleGoalkeeperBallHolder(keeper))
            return false;

        if (isCatch)
        {
            if (TryBeginGoalkeeperBallHold(keeper, holdDuration))
                return true;

            // A failed catch must not turn into a remote clearance: delayed
            // animation callbacks may arrive after the ball has left reach.
            Vector3 catchOffset = ball.position - keeper.transform.position;
            catchOffset.y = 0f;
            if (!IsFiniteVector(catchOffset) ||
                catchOffset.magnitude > 1.9f ||
                ball.position.y < -0.1f || ball.position.y > 2.45f)
                return false;
        }

        RecordBallTouch(keeper, false);
        RegisterGoalkeeperParry(keeper);
        ApplyBallImpulse(clearanceImpulse, false, false);
        return true;
    }

    void ClearPendingGoalkeeperContactState()
    {
        pendingGoalkeeperContact = false;
        pendingGoalkeeperContactIsCatch = false;
        pendingGoalkeeperContactImpulse = Vector3.zero;
        pendingGoalkeeperHoldDuration = 0f;
        pendingGoalkeeperContactExpiresAt = 0f;
        pendingBallContactOwner = null;
    }

    public void CancelPendingGoalkeeperContact(FootballerAgent keeper)
    {
        if (pendingGoalkeeperContact &&
            (keeper == null || pendingBallContactOwner == keeper))
            ClearPendingGoalkeeperContactState();
    }

    bool IsEligibleGoalkeeperBallHolder(FootballerAgent keeper)
    {
        // A held-ball pose writes directly to the Rigidbody position each frame.
        // Reject a keeper whose transform became non-finite after the catch so
        // LateUpdate cancels possession instead of propagating NaN/Infinity to the ball.
        return keeper != null && keeper.IsGoalkeeper &&
            keeper.isActiveAndEnabled && !keeper.IsSentOff &&
            keeper.gameObject.activeInHierarchy && keeper.match == this &&
            IsCurrentMatchRosterPlayer(keeper) && !keeper.IsRecoveringBalance &&
            IsFiniteVector(keeper.transform.position) &&
            Mathf.Abs(keeper.transform.position.x) <= MaximumGoalkeeperHoldCoordinate &&
            Mathf.Abs(keeper.transform.position.y) <= MaximumGoalkeeperHoldCoordinate &&
            Mathf.Abs(keeper.transform.position.z) <= MaximumGoalkeeperHoldCoordinate;
    }

    public bool TryBeginGoalkeeperBallHold(FootballerAgent keeper, float holdDuration)
    {
        // A second catch request must not overwrite the original Rigidbody
        // settings captured by the active holder.
        if (goalkeeperBallHoldActive || !IsEligibleGoalkeeperBallHolder(keeper) || ball == null ||
            !IsFiniteVector(keeper.transform.position) ||
            !IsFiniteVector(ball.position) || !IsFiniteVector(ball.velocity) ||
            !IsFiniteVector(ball.angularVelocity) ||
            IsRestarting || IsBallContactPending ||
            !IsFiniteValue(holdDuration) || holdDuration <= 0f)
            return false;

        Vector3 flatOffset = ball.position - keeper.transform.position;
        flatOffset.y = 0f;
        if (!IsFiniteVector(flatOffset))
            return false;
        // A delayed catch contact must not pull a ball back up after it has
        // already dropped below the playable surface.
        if (flatOffset.magnitude > 1.9f || ball.position.y < -0.1f ||
            ball.position.y > 2.45f)
            return false;

        ballWasKinematicBeforeGoalkeeperHold = ball.isKinematic;
        ballDetectCollisionsBeforeGoalkeeperHold = ball.detectCollisions;
        ballUseGravityBeforeGoalkeeperHold = ball.useGravity;

        ball.velocity = Vector3.zero;
        ball.angularVelocity = Vector3.zero;
        ball.useGravity = false;
        ball.detectCollisions = false;
        ball.isKinematic = true;

        RecordBallTouch(keeper);
        goalkeeperBallHolder = keeper;
        goalkeeperBallHoldActive = true;
        goalkeeperBallHoldUntil = Time.time + Mathf.Clamp(holdDuration, 0.35f, 1.6f);
        if (!UpdateGoalkeeperBallHoldPose())
            return false;
        return true;
    }

    bool UpdateGoalkeeperBallHoldPose()
    {
        // Keep this low-level pose update safe even when called outside
        // the normal LateUpdate/release lifecycle checks.
        if (!IsEligibleGoalkeeperBallHolder(goalkeeperBallHolder) || ball == null)
            return false;

        // The ball is held in front of the keeper's chest. Team direction is
        // used rather than the player's local axes so both goals behave alike.
        float towardPitch = GetAttackDirection(goalkeeperBallHolder.home);
        Vector3 holdPosition = goalkeeperBallHolder.transform.position +
            new Vector3(towardPitch * 0.34f, 0.56f, 0.04f);
        if (!IsFiniteVector(holdPosition) ||
            Mathf.Abs(holdPosition.x) > MaximumGoalkeeperHoldCoordinate ||
            Mathf.Abs(holdPosition.y) > MaximumGoalkeeperHoldCoordinate ||
            Mathf.Abs(holdPosition.z) > MaximumGoalkeeperHoldCoordinate)
        {
            // Do not let an invalid derived pose contaminate the Rigidbody.
            goalkeeperBallHolder = null;
            goalkeeperBallHoldActive = false;
            goalkeeperBallHoldUntil = 0f;
            RestoreGoalkeeperHeldBall();
            return false;
        }
        ball.position = holdPosition;
        return true;
    }

    void RestoreGoalkeeperHeldBall()
    {
        if (ball == null)
            return;

        ball.isKinematic = ballWasKinematicBeforeGoalkeeperHold;
        ball.detectCollisions = ballDetectCollisionsBeforeGoalkeeperHold;
        ball.useGravity = ballUseGravityBeforeGoalkeeperHold;
        ball.velocity = Vector3.zero;
        ball.angularVelocity = Vector3.zero;
    }

    void ReleaseGoalkeeperBallHold()
    {
        FootballerAgent keeper = goalkeeperBallHolder;
        if (!goalkeeperBallHoldActive || !IsEligibleGoalkeeperBallHolder(keeper) ||
            ball == null)
        {
            // A keeper who left active play must not distribute the held ball
            // or create offside candidates from a stale possession.
            CancelGoalkeeperBallHold(false);
            return;
        }

        if (!IsFiniteVector(ball.position) || !IsFiniteVector(ball.velocity) ||
            !IsFiniteVector(ball.angularVelocity))
        {
            CancelGoalkeeperBallHold(false);
            return;
        }

        if (!UpdateGoalkeeperBallHoldPose())
            return;
        Vector3 distributionImpulse = BuildGoalkeeperDistributionImpulse(keeper);
        if (!IsValidGoalkeeperDistributionImpulse(distributionImpulse))
        {
            // A zero/invalid impulse is not a completed distribution. Release
            // possession safely without recording a kick or creating offside candidates.
            CancelGoalkeeperBallHold(false);
            return;
        }

        // End ownership before restoring dynamic physics and applying the
        // distribution impulse, so later frames cannot reposition this ball.
        goalkeeperBallHolder = null;
        goalkeeperBallHoldActive = false;
        goalkeeperBallHoldUntil = 0f;
        RestoreGoalkeeperHeldBall();
        RecordBallTouch(keeper);
        MarkOffsideCandidates(keeper);
        ball.AddForce(distributionImpulse, ForceMode.VelocityChange);
    }

    static bool IsValidGoalkeeperDistributionImpulse(Vector3 impulse)
    {
        if (!IsFiniteVector(impulse))
            return false;

        float magnitudeSqr = impulse.sqrMagnitude;
        return IsFiniteValue(magnitudeSqr) &&
            magnitudeSqr >= 0.01f && magnitudeSqr <= 100f;
    }

    static Vector3 ClampGoalkeeperDistributionTarget(Vector3 target)
    {
        if (!IsFiniteVector(target))
            return Vector3.zero;

        // Keep the pass target inside the playable pitch with a small safety margin.
        target.x = Mathf.Clamp(target.x, -48.5f, 48.5f);
        target.z = Mathf.Clamp(target.z, -30.5f, 30.5f);
        return target;
    }

    Vector3 BuildGoalkeeperDistributionImpulse(FootballerAgent keeper)
    {
        // Distribution may be requested by a delayed keeper event; never
        // calculate a release for a keeper that no longer belongs to this match.
        if (!IsEligibleGoalkeeperBallHolder(keeper) || ball == null ||
            !IsFiniteVector(keeper.transform.position) || !IsFiniteVector(ball.position))
            return Vector3.zero;

        float attack = GetAttackDirection(keeper.home);
        Transform[] teammates = keeper.home ? home : away;
        Transform[] opponents = keeper.home ? away : home;
        Vector3 origin = ball != null ? ball.position : keeper.transform.position;
        Transform best = null;
        Vector3 bestTarget = Vector3.zero;
        float bestScore = float.MaxValue;

        if (teammates != null)
        {
            foreach (Transform mate in teammates)
            {
                if (!IsEligiblePassReceiver(keeper, mate) ||
                    !IsFiniteVector(mate.position)) continue;

                Vector3 offset = mate.position - origin;
                offset.y = 0f;
                if (!IsFiniteVector(offset)) continue;
                float distance = offset.magnitude;
                float forward = offset.x * attack;
                if (!IsFiniteValue(distance) || !IsFiniteValue(forward) ||
                    distance < 7f || distance > 32f || forward < -2f) continue;

                Vector3 target = mate.position;
                Vector3 receiverForward = IsFiniteVector(mate.forward)
                    ? Vector3.ProjectOnPlane(mate.forward, Vector3.up) : Vector3.zero;
                float receiverForwardSqrMagnitude = receiverForward.sqrMagnitude;
                if (IsFiniteValue(receiverForwardSqrMagnitude) &&
                    receiverForwardSqrMagnitude > 0.01f)
                    target += receiverForward.normalized * 0.65f;
                target = ClampGoalkeeperDistributionTarget(target);
                if (!IsFiniteVector(target)) continue;
                float pressure = 0f;
                if (opponents != null)
                {
                    foreach (Transform opponent in opponents)
                    {
                        if (!IsEligiblePassOpponent(keeper, opponent) ||
                            !IsFiniteVector(opponent.position))
                            continue;
                        Vector3 defenderOffset = opponent.position - target;
                        defenderOffset.y = 0f;
                        if (!IsFiniteVector(defenderOffset)) continue;
                        float defenderDistance = defenderOffset.magnitude;
                        if (!IsFiniteValue(defenderDistance)) continue;
                        if (defenderDistance < 6f)
                            pressure += (6f - defenderDistance) * 1.35f;
                    }
                }

                float score = distance * 0.16f + pressure -
                    Mathf.Clamp(forward, 0f, 24f) * 0.20f;
                if (!IsFiniteValue(pressure) || !IsFiniteValue(score))
                    continue;
                if (score < bestScore)
                {
                    bestScore = score;
                    best = mate;
                    bestTarget = target;
                }
            }
        }

        if (best != null)
        {
            Vector3 toTarget = bestTarget - origin;
            if (!IsFiniteVector(toTarget))
                return Vector3.zero;
            float distance = toTarget.magnitude;
            if (!IsFiniteValue(distance) || distance <= 0.001f)
                return Vector3.zero;
            Vector3 direction = toTarget.normalized;
            if (!IsFiniteVector(direction))
                return Vector3.zero;
            float power = Mathf.Lerp(6.2f, 9.0f, Mathf.InverseLerp(8f, 30f, distance));
            // A short, controlled distribution is lower; longer outlets receive
            // a little more lift so the ball does not skim into nearby pressure.
            direction.y += Mathf.Lerp(0.08f, 0.24f, Mathf.InverseLerp(8f, 30f, distance));
            Vector3 distribution = direction.normalized * power;
            return IsFiniteVector(distribution) ? distribution : Vector3.zero;
        }

        Vector3 safeDirection = new Vector3(attack, 0.30f,
            Mathf.Abs(keeper.transform.position.z) < 2f
                ? (GetAttackDirection(keeper.home) * 0.68f)
                : -Mathf.Sign(keeper.transform.position.z) * 0.55f).normalized;
        Vector3 safeImpulse = safeDirection * 7.8f;
        return IsFiniteVector(safeImpulse) ? safeImpulse : Vector3.zero;
    }

    public void CancelGoalkeeperBallHold(FootballerAgent keeper)
    {
        // Only the current holder may cancel its own hold; never release or
        // disturb a different keeper's possession during unrelated cleanup.
        if (keeper != null && goalkeeperBallHolder == keeper)
            CancelGoalkeeperBallHold(false);
    }

    void CancelGoalkeeperBallHold(bool releaseBall)
    {
        if (!goalkeeperBallHoldActive)
        {
            // Normalize a partially-cleared hold as well; stale holder
            // references must never survive after the active flag is false.
            goalkeeperBallHolder = null;
            goalkeeperBallHoldUntil = 0f;
            return;
        }

        FootballerAgent keeper = goalkeeperBallHolder;
        // Preserve the ball's last valid position when the holder has left play;
        // never snap it back to an inactive keeper during cancellation.
        if (ball != null && IsEligibleGoalkeeperBallHolder(keeper))
            UpdateGoalkeeperBallHoldPose();

        goalkeeperBallHolder = null;
        goalkeeperBallHoldActive = false;
        goalkeeperBallHoldUntil = 0f;
        RestoreGoalkeeperHeldBall();

        if (releaseBall && ball != null)
        {
            Vector3 releaseDirection = new Vector3(keeper != null ? GetAttackDirection(keeper.home) : 1f,
                0.24f, 0f).normalized;
            ball.AddForce(releaseDirection * 5.5f, ForceMode.VelocityChange);
        }
    }

    public Vector2 ReadMoveInput()
    {
        // Apply the stoppage lock at the shared input boundary so neither the
        // mobile stick nor keyboard fallback can move a player before restart.
        if (IsPlayerInputLocked)
            return Vector2.zero;

        // Match the effective movement threshold after FootballerAgent's
        // input-strength remap; weaker mobile-stick residue must not mask keys.
        // A raw magnitude of 0.145 maps to the 0.05 movement-active threshold.
        const float inputSourceDeadzone = 0.145f;
        if (mobileMove.sqrMagnitude >= inputSourceDeadzone * inputSourceDeadzone)
            return mobileMove;

        Vector2 keyboard = new Vector2(
            Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
        if (float.IsNaN(keyboard.x) || float.IsNaN(keyboard.y) ||
            float.IsInfinity(keyboard.x) || float.IsInfinity(keyboard.y))
            return Vector2.zero;
        return Vector2.ClampMagnitude(keyboard, 1f);
    }
    bool IsPlayerInputLocked =>
        matchEnded || halfTimeActive || restartDelay > 0f || kickoffPending || setPieceActive;

    public void SetMobileMove(Vector2 v)
    {
        // UI callbacks can arrive during stoppages as well as after full time.
        // Do not retain stick input that would move the controlled player as
        // soon as a kickoff or set-piece lock is released.
        // Ignore malformed UI input instead of allowing NaN values to poison player movement.
        if (float.IsNaN(v.x) || float.IsNaN(v.y) ||
            float.IsInfinity(v.x) || float.IsInfinity(v.y))
        {
            mobileMove = Vector2.zero;
            return;
        }
        mobileMove = IsPlayerInputLocked ? Vector2.zero : Vector2.ClampMagnitude(v, 1f);
    }

    public void SetSprint(bool v)
    {
        sprintHeld = !IsPlayerInputLocked && v;
        if (IsPlayerInputLocked) mobileMove = Vector2.zero;
    }
    public void Shoot()
    {
        if (setPieceActive)
        {
            if (setPieceKind == SetPieceKind.FreeKick && setPieceTeamHome &&
                !setPieceIsIndirectFreeKick && Controlled != null)
                TryExecuteSetPiece(Controlled.GetComponent<FootballerAgent>(), true);
            else if (setPieceKind == SetPieceKind.FreeKick && setPieceIsIndirectFreeKick)
                ShowRefereeStatus("INDIRECT FREE KICK - PASS ONLY", 1.4f);
            return;
        }
        if (kickoffPending) return;
        Kick(24f, 4.2f, true);
    }
    public void Pass()
    {
        if (setPieceActive)
        {
            if (setPieceTeamHome && Controlled != null)
                TryExecuteSetPiece(Controlled.GetComponent<FootballerAgent>(), false);
            return;
        }
        if (kickoffPending)
        {
            if (kickoffTeamHome && Controlled != null)
                TryKickoffPass(Controlled.GetComponent<FootballerAgent>());
            return;
        }
        Kick(13f,1.4f,false);
    }

    public void ThroughPass()
    {
        Kick(15.5f, 0.85f, false, true, false);
    }

    public void Cross()
    {
        Kick(17.5f, 5.4f, false, false, true);
    }

    public bool TryKickoffPass(FootballerAgent kicker)
    {
        if (!IsKickoffPlayer(kicker) || ball == null || IsRestarting ||
            IsBallContactPending || !IsFiniteVector(kicker.transform.position) ||
            !IsFiniteVector(ball.position) ||
            Vector3.Distance(kicker.transform.position, ball.position) > 1.6f)
            return false;

        Transform[] team = kickoffTeamHome ? home : away;
        Transform receiver = null;
        if (team != null && team.Length > 8 && team[8] != null)
        {
            FootballerAgent preferredReceiver = team[8].GetComponent<FootballerAgent>();
            if (IsEligibleRestartPlayer(preferredReceiver) &&
                IsFiniteVector(team[8].position) && preferredReceiver.home == kickoffTeamHome &&
                !preferredReceiver.IsGoalkeeper && preferredReceiver != kicker)
                receiver = team[8];
        }
        if (receiver == null && team != null)
        {
            float nearest = float.MaxValue;
            foreach (Transform candidate in team)
            {
                if (candidate == null || candidate == kicker.transform ||
                    !IsFiniteVector(candidate.position)) continue;
                FootballerAgent candidateAgent = candidate.GetComponent<FootballerAgent>();
                if (!IsEligibleRestartPlayer(candidateAgent) ||
                    candidateAgent.home != kickoffTeamHome || candidateAgent.IsGoalkeeper)
                    continue;
                float distance = Vector3.Distance(candidate.position, kicker.transform.position);
                if (distance < nearest)
                {
                    nearest = distance;
                    receiver = candidate;
                }
            }
        }
        if (receiver == null)
            return false;

        Vector3 passDirection = receiver.position - kicker.transform.position;
        passDirection.y = 0f;
        if (passDirection.sqrMagnitude < 0.01f)
            passDirection = new Vector3(GetAttackDirection(kickoffTeamHome), 0f, 0f);

        Vector3 impulse = passDirection.normalized * 9.6f + Vector3.up * 0.75f;
        PlayBallContactAction(
            kicker, "Pass", impulse, false,
            kickoffTeamHome && IsControlled(kicker), 0.95f);

        bool actionAccepted = pendingBallContactOwner == kicker ||
            (ball.velocity.sqrMagnitude > 0.01f && !IsBallContactPending);
        if (!actionAccepted)
            return false;

        // Keep the kickoff lock while the Pass animation is waiting for its
        // authored contact event. Immediate compatibility impulses complete it now.
        if (pendingBallContactOwner != kicker)
        {
            kickoffPending = false;
            ClearVirtualMovementInput();
        }

        FootballerAgent receiverAgent = receiver.GetComponent<FootballerAgent>();
        Debug.Log("[Be A Legend] Kickoff pass started by " +
            (kickoffTeamHome ? "Home" : "Away") + " #" + kicker.number +
            " with a pass to #" + (receiverAgent != null ? receiverAgent.number.ToString() : "?") + ".", kicker);
        return true;
    }

    void PositionKickoffPlayers()
    {
        kickoffPending = true;
        kickoffTaker = null;

        // Keep both teams in their own half and outside the centre circle.
        PositionTeamForKickoff(home, true);
        PositionTeamForKickoff(away, false);

        Transform[] kickingTeam = kickoffTeamHome ? home : away;
        if (kickingTeam == null)
        {
            kickoffPending = false;
            return;
        }

        // Prefer the original #10, but never leave kickoff waiting for a player
        // who has been sent off. Select the closest active outfielder instead.
        FootballerAgent preferred = kickingTeam.Length > 9 && kickingTeam[9] != null
            ? kickingTeam[9].GetComponent<FootballerAgent>() : null;
        if (IsEligibleRestartPlayer(preferred) && preferred.home == kickoffTeamHome && !preferred.IsGoalkeeper)
            kickoffTaker = preferred;
        else
        {
            float nearest = float.MaxValue;
            foreach (Transform candidate in kickingTeam)
            {
                if (candidate == null) continue;
                FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
                if (!IsEligibleRestartPlayer(agent) || agent.home != kickoffTeamHome || agent.IsGoalkeeper) continue;
                Vector2 candidateGroundPosition = new Vector2(candidate.position.x, candidate.position.z);
                float distance = candidateGroundPosition.sqrMagnitude;
                if (distance < nearest)
                {
                    nearest = distance;
                    kickoffTaker = agent;
                }
            }
        }

        if (kickoffTaker == null)
        {
            kickoffPending = false;
            Debug.LogError("[Be A Legend] Kickoff cancelled because no active outfield player is available.");
            return;
        }

        float direction = GetAttackDirection(kickoffTeamHome);
        Transform kicker = kickoffTaker.transform;
        kicker.position = new Vector3(-direction * 0.82f, 0.9f, 0f);
        kicker.rotation = Quaternion.LookRotation(new Vector3(direction, 0f, 0f), Vector3.up);

        Transform receiver = null;
        if (kickingTeam.Length > 8 && kickingTeam[8] != null)
        {
            FootballerAgent preferredReceiver = kickingTeam[8].GetComponent<FootballerAgent>();
            if (IsEligibleRestartPlayer(preferredReceiver) &&
                preferredReceiver.home == kickoffTeamHome &&
                !preferredReceiver.IsGoalkeeper && preferredReceiver != kickoffTaker)
                receiver = kickingTeam[8];
        }
        if (receiver == null)
        {
            float nearest = float.MaxValue;
            foreach (Transform candidate in kickingTeam)
            {
                if (candidate == null || candidate == kicker) continue;
                FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
                if (!IsEligibleRestartPlayer(agent) || agent.home != kickoffTeamHome || agent.IsGoalkeeper) continue;
                Vector2 candidateGroundPosition = new Vector2(candidate.position.x, candidate.position.z);
                Vector2 kickerGroundPosition = new Vector2(kicker.position.x, kicker.position.z);
                float distance = (candidateGroundPosition - kickerGroundPosition).sqrMagnitude;
                if (distance < nearest)
                {
                    nearest = distance;
                    receiver = candidate;
                }
            }
        }

        if (receiver != null)
        {
            receiver.position = new Vector3(-direction * 10.4f, 0.9f, 0f);
            receiver.rotation = Quaternion.LookRotation(new Vector3(direction, 0f, 0f), Vector3.up);
        }

        if (kickoffTeamHome && home != null)
        {
            for (int i = 0; i < home.Length; i++)
                if (home[i] == kicker) { controlledIndex = i; break; }
        }
    }

    void PositionTeamForKickoff(Transform[] team, bool isHome)
    {
        if (team == null) return;
        for (int i = 0; i < team.Length; i++)
        {
            Transform player = team[i];
            if (player == null) continue;
            FootballerAgent agent = player.GetComponent<FootballerAgent>();
            // Only reposition players owned by this match. Team arrays can
            // outlive a roster handoff; a foreign/stale Transform must not be
            // pulled into this match's kickoff formation.
            if (!IsEligibleRestartPlayer(agent) ||
                agent.home != isHome || IsKickoffPlayer(agent)) continue;

            Vector3 position = player.position;
            if (!IsFiniteVector(position)) continue;
            float ownHalfSign = -GetAttackDirection(isHome);
            bool onWrongHalf = GetAttackDirection(isHome) > 0f ? position.x > -9.6f : position.x < 9.6f;
            if (onWrongHalf)
            {
                float depth = Mathf.Lerp(10.0f, 14.5f,
                    Mathf.Clamp01(Mathf.Abs(position.x) / 28f));
                position.x = ownHalfSign * depth;
            }
            // Kickoff placement must restore active players to the pitch
            // surface and keep them inside the touchlines after stoppages.
            position.y = 0.9f;
            position.z = Mathf.Clamp(position.z, -33f, 33f);
            player.position = position;
            player.rotation = Quaternion.LookRotation(
                new Vector3(GetAttackDirection(isHome), 0f, 0f), Vector3.up);
        }
    }
public void Dribble()
    {
        Transform player = Controlled;
        if (matchEnded || halfTimeActive || player == null || ball == null || restartDelay > 0f || kickoffPending || setPieceActive ||
            IsBallContactPending || Time.time < nextDribbleTime) return;
        if (ball.position.y > 1.2f) return;

        Vector3 toBall = ball.position - player.position;
        toBall.y = 0f;
        if (toBall.sqrMagnitude > 2.15f * 2.15f) return;

        FootballerAgent agent = player.GetComponent<FootballerAgent>();
        float attack = agent != null ? GetAttackDirection(agent.home) : 1f;
        Vector2 input = ReadMoveInput();
        Vector3 direction = input.sqrMagnitude > .04f
            ? new Vector3(input.x, 0f, input.y).normalized
            : (player.forward.sqrMagnitude > .01f ? Vector3.ProjectOnPlane(player.forward, Vector3.up).normalized : new Vector3(attack, 0f, 0f));

        // Dribble is a measured close-control touch, not a short-range pass.
        float touchSpeed = IsSprintHeld ? 3.0f : 1.85f;
        Vector3 desiredPoint = player.position + direction * (IsSprintHeld ? 0.96f : 0.74f);
        Vector3 correction = desiredPoint - ball.position;
        correction.y = 0f;
        Vector3 targetVelocity = direction * touchSpeed + correction * 0.72f;
        targetVelocity = Vector3.ClampMagnitude(targetVelocity, IsSprintHeld ? 4.0f : 2.8f);

        if (agent == null || !PlayDribbleContactAction(
            agent, targetVelocity, 0.42f, 0.95f, true))
            return;

        nextDribbleTime = Time.time + (IsSprintHeld ? .56f : .68f);
    }

    public void Tackle()
    {
        Transform tackler = Controlled;
        if (matchEnded || halfTimeActive || Time.time < nextTackleTime || tackler == null || ball == null ||
            away == null || restartDelay > 0f || kickoffPending || setPieceActive || IsBallContactPending ||
            !IsFiniteVector(tackler.position) || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(ball.velocity) || !IsFiniteVector(ball.angularVelocity))
            return;

        Vector3 playerToBall = ball.position - tackler.position;
        playerToBall.y = 0f;
        if (playerToBall.sqrMagnitude > 3.0f * 3.0f || ball.position.y > 1.35f)
            return;

        // Select from the actual opposing team, then verify that the player can
        // reach a live ball-carrier duel. This also keeps the method team-safe.
        FootballerAgent tacklerAgent = tackler.GetComponent<FootballerAgent>();
        if (tacklerAgent == null || !tacklerAgent.isActiveAndEnabled ||
            !tackler.gameObject.activeInHierarchy || !tacklerAgent.home ||
            tacklerAgent.IsSentOff || tacklerAgent.IsRecoveringBalance ||
            !IsControlled(tacklerAgent))
            return;

        Transform[] opposingTeam = away;
        if (opposingTeam == null) return;
        Transform target = null;
        float nearestBallDistance = 2.0f;
        float targetDistance = float.MaxValue;
        foreach (Transform opponent in opposingTeam)
        {
            if (opponent == null || !opponent.gameObject.activeInHierarchy) continue;
            FootballerAgent opponentAgent = opponent.GetComponent<FootballerAgent>();
            if (opponentAgent == null || !IsEligibleRestartPlayer(opponentAgent) ||
                opponentAgent.home || !IsFiniteVector(opponent.position))
                continue;
            Vector3 opponentToBall = ball.position - opponent.position;
            opponentToBall.y = 0f;
            float ballDistance = opponentToBall.magnitude;
            Vector3 playerToOpponent = opponent.position - tackler.position;
            playerToOpponent.y = 0f;
            float bodyDistance = playerToOpponent.magnitude;
            if (ballDistance < nearestBallDistance && bodyDistance <= 2.9f &&
                (ballDistance < nearestBallDistance - 0.05f || bodyDistance < targetDistance))
            {
                nearestBallDistance = ballDistance;
                targetDistance = bodyDistance;
                target = opponent;
            }
        }
        if (target == null) return;

        Vector3 toOpponent = target.position - tackler.position;
        toOpponent.y = 0f;
        Vector3 tackleDirection = toOpponent.sqrMagnitude > 0.01f ? toOpponent.normalized : tackler.forward;
        Vector3 facing = Vector3.ProjectOnPlane(tackler.forward, Vector3.up).normalized;
        if (facing.sqrMagnitude < 0.01f) facing = tackleDirection;

        Vector2 input = ReadMoveInput();
        Vector3 moveDirection = new Vector3(input.x, 0f, input.y);
        float approach = moveDirection.sqrMagnitude > 0.04f
            ? Mathf.Clamp01(Vector3.Dot(moveDirection.normalized, tackleDirection))
            : 0f;
        float facingQuality = Mathf.Clamp01((Vector3.Dot(facing, tackleDirection) + 0.25f) / 1.25f);
        float ballReach = Mathf.Clamp01((1.95f - nearestBallDistance) / 1.45f);
        float bodyReach = Mathf.Clamp01((2.9f - targetDistance) / 1.65f);

        // A front-on, well-timed challenge can win the ball cleanly.
        // Side/rear challenges are more likely to produce only a loose-ball poke.
        float duelQuality = facingQuality * 0.42f + approach * 0.22f +
            ballReach * 0.24f + bodyReach * 0.12f;
        bool cleanWin = duelQuality >= 0.66f && nearestBallDistance < 1.35f &&
            Vector3.Dot(facing, tackleDirection) > 0.15f;
        bool poke = duelQuality >= 0.34f && nearestBallDistance < 1.85f;
        nextTackleTime = Time.time + (cleanWin ? 0.92f : poke ? 1.05f : 1.18f);

        FootballerAgent tacklerAgentForDirection = tackler.GetComponent<FootballerAgent>();
        float attack = tacklerAgentForDirection != null ? GetAttackDirection(tacklerAgentForDirection.home) : 1f;
        FootballerAgent targetAgent = target.GetComponent<FootballerAgent>();
        FootballerAnimationDriver tackleAnimation = tackler.GetComponent<FootballerAnimationDriver>();

        float slideDistance = cleanWin ? 1.72f : poke ? 1.48f : 1.18f;
        float slideRecovery = cleanWin ? 0.20f : poke ? 0.34f : 0.52f;
        bool slideStarted = tacklerAgent != null &&
            tacklerAgent.TryBeginSlideTackle(tackleDirection, slideDistance, 0.70f, slideRecovery);
        FootballerAnimationEventRelay tackleRelay = tackler != null
            ? tackler.GetComponentInChildren<FootballerAnimationEventRelay>(true)
            : null;

        if (slideStarted && tackleRelay != null &&
            QueueSlideTackleContact(tacklerAgent, target, tackleDirection,
                cleanWin, poke, attack, 1.05f))
        {
            // The tackle outcome is resolved by the authored foot-contact event,
            // not by the initial button press. The global lock prevents competing touches.
            return;
        }

        if (!slideStarted && tackleAnimation != null)
            tackleAnimation.PlayAction("Tackle");

        // Compatibility fallback for a prefab/controller without the new relay event.
        // The freshly built prefab should take the event-driven branch above.
        if (TryAwardFoul(tacklerAgent, target, tackleDirection, cleanWin))
            return;

        if (cleanWin)
        {
            RecordBallTouch(tacklerAgent, false);
            Vector3 release = new Vector3(attack, 0f,
                Mathf.Clamp(tackleDirection.z * 0.28f, -0.35f, 0.35f)).normalized;
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            ball.AddForce(release * 6.8f + Vector3.up * 0.45f, ForceMode.VelocityChange);

            // The tackler now carries through the challenge with the slide;
            // the ball carrier absorbs the body contact and loses balance.
            if (targetAgent != null) targetAgent.ApplyDuelContact(-tackleDirection, 0.82f);
            else target.position -= tackleDirection * 0.18f;
            // Career progression belongs only to the manually controlled home player.
            // This compatibility fallback can also resolve AI tackles when an animation
            // relay is unavailable, so it must use the same ownership gate as the event path.
            if (tacklerAgent != null && tacklerAgent.home && IsControlled(tacklerAgent))
            {
                RecordControlledPlayerAction(tacklerAgent, "TACKLE");
                CareerProgression.RegisterSuccessfulTackle();
            }
        }
        else if (poke)
        {
            RecordBallTouch(tacklerAgent, false);
            Vector3 looseDirection = (ball.position - target.position);
            looseDirection.y = 0f;
            if (looseDirection.sqrMagnitude < 0.01f) looseDirection = tackleDirection;
            looseDirection = (looseDirection.normalized + new Vector3(attack * 0.35f, 0f, 0f)).normalized;
            ball.AddForce(looseDirection * 3.1f + Vector3.up * 0.22f, ForceMode.VelocityChange);

            // A glancing challenge still slides through, but only nudges the carrier.
            if (targetAgent != null) targetAgent.ApplyDuelContact(-tackleDirection, 0.28f);
        }
        else
        {
            // A missed slide leaves the tackler exposed and briefly recovering;
            // it does not manufacture a turnover or move the carrier.
            if (tacklerAgent == null) tackler.position -= tackleDirection * 0.08f;
        }
    }
    void Kick(float power,float lift,bool shot,
        bool throughBall = false, bool crossBall = false)
    {
        Transform p = Controlled;
        if (!p || !ball || matchEnded || halfTimeActive || restartDelay > 0f || kickoffPending ||
            setPieceActive || IsBallContactPending)
            return;

        // Input actions must belong to a live, eligible player; a stale
        // controlled Transform must never launch the ball without an actor.
        FootballerAgent actor = p.GetComponent<FootballerAgent>();
        if (actor == null || !actor.isActiveAndEnabled ||
            !p.gameObject.activeInHierarchy || actor.IsSentOff ||
            actor.IsRecoveringBalance || !IsControlled(actor))
            return;

        // A pass or shot must start from genuine close control. The old 3.2–3.8m
        // root-distance allowance let the keyboard trigger a remote impulse,
        // bypassing the foot-contact animation and making the ball appear to
        // launch while the player was still running toward it.
        if (!IsFiniteVector(p.position) || !IsFiniteVector(ball.position)) return;
        Vector3 ballOffset = ball.position - p.position;
        ballOffset.y = 0f;
        if (ballOffset.sqrMagnitude > 1.65f * 1.65f ||
            ball.position.y < -0.1f || ball.position.y > 1.25f)
            return;

        if (actor.IsWaitingForBallContact) return;
        float attackDirection = actor != null ? GetAttackDirection(actor.home) : 1f;
        Vector3 aim;
        float finalPower = power;
        float finalLift = lift;

        if (shot)
        {
            Vector3 goal = new Vector3(attackDirection * 52.5f, 0f, 0f);
            Vector3 toGoal = goal - p.position;
            toGoal.y = 0f;
            float distanceToGoal = toGoal.magnitude;
            Vector3 goalDirection = toGoal.sqrMagnitude > 0.01f
                ? toGoal.normalized
                : new Vector3(attackDirection, 0f, 0f);

            // Nearby defenders reduce the time and balance available for a clean strike.
            Transform[] opponents = actor != null && !actor.home ? home : away;
            float nearestPressure = 20f;
            if (opponents != null)
            {
                foreach (Transform opponent in opponents)
                {
                    // Shot quality must use only defenders from this live match
                    // and the opposing side, matching the eligibility rules used
                    // by pass-lane and receiver-pressure evaluation.
                    if (!IsEligiblePassOpponent(actor, opponent))
                        continue;

                    Vector3 offset = opponent.position - p.position;
                    offset.y = 0f;
                    nearestPressure = Mathf.Min(nearestPressure, offset.magnitude);
                }
            }
            float pressure = 1f - Mathf.Clamp01((nearestPressure - 0.85f) / 4.15f);

            Vector3 facing = Vector3.ProjectOnPlane(p.forward, Vector3.up).normalized;
            if (facing.sqrMagnitude < 0.01f) facing = goalDirection;
            float bodyAlignment = Mathf.Clamp01((Vector3.Dot(facing, goalDirection) + 0.15f) / 1.15f);

            Vector3 shotBallOffset = ball.position - p.position;
            shotBallOffset.y = 0f;
            float ballSide = shotBallOffset.sqrMagnitude > 0.01f
                ? Vector3.Dot(shotBallOffset.normalized, p.right)
                : 0f;
            float ballAlignment = 1f - Mathf.Clamp01(Mathf.Abs(ballSide) - 0.15f) * 0.42f;

            float distanceFactor = Mathf.Clamp01((distanceToGoal - 8f) / 42f);
            float quality = Mathf.Clamp01(0.48f + bodyAlignment * 0.27f +
                ballAlignment * 0.15f - pressure * 0.30f);

            // Long-range attempts gain a little power; close-range shots favor placement.
            finalPower = power * Mathf.Lerp(0.86f, 1.08f, distanceFactor) *
                Mathf.Lerp(0.78f, 1f, quality);
            finalLift = lift * Mathf.Lerp(0.72f, 1.08f, distanceFactor) *
                Mathf.Lerp(0.82f, 1f, quality);

            // Poor body alignment and close pressure widen the shot, deterministically.
            float sideSign = Mathf.Abs(ballSide) > 0.08f
                ? Mathf.Sign(ballSide)
                : (p.position.z >= 0f ? 1f : -1f);
            float lateralError = (1f - quality) * (1.2f + distanceFactor * 2.0f);
            Vector3 adjustedGoal = goal + Vector3.forward * sideSign * lateralError;
            aim = (adjustedGoal - p.position).normalized;
        }
        else if (throughBall)
        {
            aim = ThroughPassDirection(p);
            finalPower *= 1.04f;
            finalLift = Mathf.Min(finalLift, 0.95f);
        }
        else if (crossBall)
        {
            aim = CrossDirection(p);
            finalPower *= 1.08f;
            finalLift = Mathf.Max(finalLift, 5.0f);
        }
        else
        {
            aim = PassDirection(p);
        }

        if (aim.sqrMagnitude < .1f) aim = p.forward;
        Vector3 impulse = aim.normalized * finalPower + Vector3.up * finalLift;
        bool registerCareerStat = actor == null || !actor.IsGoalkeeper;
        PlayBallContactAction(actor, shot ? "Shoot" : "Pass",
            impulse, shot, registerCareerStat, 1.0f);
    }

    public void PlayBallContactAction(
        FootballerAgent source,
        string action,
        Vector3 impulse,
        bool shot,
        bool registerCareerStat,
        float contactTimeout)
    {
        // This is the final execution boundary for pass/shot actions.
        // Reject missing or inactive owners before touching animation or ball state.
        if (ball == null || source == null || source.match != this ||
            !IsCurrentMatchRosterPlayer(source) || float.IsNaN(impulse.x) || float.IsNaN(impulse.y) || float.IsNaN(impulse.z) ||
            float.IsInfinity(impulse.x) || float.IsInfinity(impulse.y) ||
            float.IsInfinity(impulse.z) || float.IsNaN(contactTimeout) ||
            float.IsInfinity(contactTimeout) || contactTimeout <= 0f ||
            !source.isActiveAndEnabled || !source.gameObject.activeInHierarchy ||
            source.IsSentOff || source.IsRecoveringBalance ||
            !IsFiniteVector(source.transform.position) || !IsFiniteVector(ball.position) ||
            restartDelay > 0f || matchEnded ||
            (setPieceActive && (source != setPieceTaker || source.home != setPieceTeamHome)) ||
            IsBallContactPending || source.IsWaitingForBallContact)
            return;
        if (TryWhistleOffsideInvolvement(source, 3.85f))
            return;

        // The caller's flag is a request, not proof of career ownership.
        // Only the currently controlled home player may earn shot/pass credit.
        registerCareerStat = registerCareerStat && source.home && IsControlled(source);
        if (source != null)
            source.NotifyBallActionReleased();

        FootballerAnimationDriver animation = source != null
            ? source.GetComponent<FootballerAnimationDriver>()
            : null;
        if (animation == null && source != null)
            animation = source.GetComponentInChildren<FootballerAnimationDriver>(true);

        FootballerAnimationEventRelay relay = source != null
            ? source.GetComponentInChildren<FootballerAnimationEventRelay>(true)
            : null;

        bool hasContactFoot = relay != null && relay.HasContactFoot;
        bool sourceInActionRange = source != null &&
            Vector3.Distance(source.transform.position, ball.position) <=
                MaximumAnimatedBallActionDistance;

        // Only play a foot-contact animation when the player is close enough to
        // make a believable contact. Plant and face the player before queuing the
        // event; distant requests retain the existing gameplay impulse fallback.
        if (sourceInActionRange && animation != null && hasContactFoot)
        {
            if (source.QueuePendingBallContact(impulse, shot, registerCareerStat, contactTimeout))
            {
                source.PrepareForBallAction(impulse);
                if (animation.TryPlayAction(action))
                {
                    pendingBallContactOwner = source;
                    ball.velocity = Vector3.zero;
                    ball.angularVelocity = Vector3.zero;
                    return;
                }

                source.CancelPendingBallContactFromMatch();
            }
        }

        string fallbackReason = source == null ? "no action owner" :
            !sourceInActionRange ? "outside the 1.85m animated-contact window" :
            animation == null ? "Animator unavailable" :
            !hasContactFoot ? "right-foot contact relay unavailable" :
            "animation trigger or contact queue unavailable";
        string actionName = shot ? "Shoot" : "Pass";
        string fallbackMessage = "[Be A Legend] " + actionName +
            " used the gameplay impulse fallback: " + fallbackReason + ".";
        if (source != null)
            Debug.Log(fallbackMessage, source);
        else
            Debug.Log(fallbackMessage);

        RecordBallTouch(source);
        MarkOffsideCandidates(source);
        if (registerCareerStat) RecordControlledPlayerAction(source, shot ? "SHOT" : "PASS");
        ApplyBallImpulse(impulse, shot, registerCareerStat, !shot);
    }

    public bool PlayDribbleContactAction(
        FootballerAgent source,
        Vector3 targetVelocity,
        float blend,
        float contactTimeout,
        bool registerCareerStat)
    {
        if (ball == null || source == null || source.match != this ||
            float.IsNaN(targetVelocity.x) || float.IsNaN(targetVelocity.y) ||
            float.IsNaN(targetVelocity.z) || float.IsInfinity(targetVelocity.x) ||
            float.IsInfinity(targetVelocity.y) || float.IsInfinity(targetVelocity.z) ||
            float.IsNaN(blend) || float.IsInfinity(blend) ||
            float.IsNaN(contactTimeout) || float.IsInfinity(contactTimeout) || contactTimeout <= 0f ||
            !source.isActiveAndEnabled || !source.gameObject.activeInHierarchy ||
            source.IsSentOff || restartDelay > 0f || matchEnded ||
            IsBallContactPending || source.IsWaitingForBallContact)
            return false;
        if (TryWhistleOffsideInvolvement(source))
            return false;

        if (!IsFiniteVector(source.transform.position) || !IsFiniteVector(ball.position))
            return false;
        Vector3 initialBallOffset = ball.position - source.transform.position;
        initialBallOffset.y = 0f;
        if (initialBallOffset.sqrMagnitude > 1.75f * 1.75f ||
            ball.position.y > 1.2f)
            return false;

        FootballerAnimationDriver animation = source.GetComponent<FootballerAnimationDriver>();
        if (animation == null)
            animation = source.GetComponentInChildren<FootballerAnimationDriver>(true);

        if (animation == null)
        {
            Debug.LogWarning("[Be A Legend] Dribble used the immediate gameplay fallback because the Animator was unavailable.", source);
            return ApplyDribbleTouch(source, targetVelocity, blend, registerCareerStat);
        }

        if (!source.QueuePendingDribbleContact(
            targetVelocity, blend, registerCareerStat, contactTimeout))
            return false;

        if (animation.TryPlayAction("Dribble"))
        {
            pendingBallContactOwner = source;
            return true;
        }

        source.CancelPendingBallContactFromMatch();
        Debug.LogWarning("[Be A Legend] Dribble used the immediate gameplay fallback because the generated Dribble action could not start.", source);
        return ApplyDribbleTouch(source, targetVelocity, blend, registerCareerStat);
    }

    public void ResolveAnimationDribbleContact(
        FootballerAgent source,
        Vector3 targetVelocity,
        float blend,
        bool registerCareerStat,
        bool timeoutFallback,
        Vector3 contactPoint,
        bool hasContactFoot)
    {
        if (source == null || ball == null || pendingBallContactOwner != source)
            return;

        // Release this request even if play state changed while its animation
        // was waiting; otherwise a stale owner can keep ball contact locked.
        pendingBallContactOwner = null;
        if (!IsFiniteVector(targetVelocity) || !IsFiniteValue(blend) ||
            (hasContactFoot && !IsFiniteVector(contactPoint)) ||
            !IsFiniteVector(source.transform.position) || !IsFiniteVector(ball.position) ||
            restartDelay > 0f || matchEnded ||
            (setPieceActive && (source != setPieceTaker || source.home != setPieceTeamHome)) ||
            !IsEligibleRestartPlayer(source))
            return;

        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Dribble applied a range-checked safety touch because its AnimationEvent did not arrive.", source);

        ApplyDribbleTouch(source, targetVelocity, blend, registerCareerStat, contactPoint, hasContactFoot);
    }

    bool ApplyDribbleTouch(
        FootballerAgent source,
        Vector3 targetVelocity,
        float blend,
        bool registerCareerStat,
        Vector3 contactPoint = default,
        bool hasContactFoot = false)
    {
        // Final dribble-touch boundary: reject stale callers before changing ball physics.
        if (source == null || source.match != this ||
            float.IsNaN(targetVelocity.x) || float.IsNaN(targetVelocity.y) ||
            float.IsNaN(targetVelocity.z) || float.IsInfinity(targetVelocity.x) ||
            float.IsInfinity(targetVelocity.y) || float.IsInfinity(targetVelocity.z) ||
            float.IsNaN(blend) || float.IsInfinity(blend) ||
            (hasContactFoot && (float.IsNaN(contactPoint.x) || float.IsNaN(contactPoint.y) ||
                float.IsNaN(contactPoint.z) || float.IsInfinity(contactPoint.x) ||
                float.IsInfinity(contactPoint.y) || float.IsInfinity(contactPoint.z))) ||
            !source.isActiveAndEnabled || !source.gameObject.activeInHierarchy || source.IsSentOff ||
            source.IsRecoveringBalance || ball == null ||
            restartDelay > 0f || matchEnded)
            return false;

        if (!IsFiniteVector(source.transform.position) || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(ball.velocity) ||
            !IsFiniteVector(source.CurrentPlanarMovementVelocity))
            return false;
        Vector3 playerToBall = ball.position - source.transform.position;
        playerToBall.y = 0f;
        Vector3 intendedDirection = targetVelocity;
        intendedDirection.y = 0f;
        if (playerToBall.magnitude > 1.75f || ball.position.y > 1.2f ||
            intendedDirection.sqrMagnitude < 0.01f)
        {
            Debug.LogWarning("[Be A Legend] Dribble touch was cancelled because the player or ball left the close-control window.", source);
            return false;
        }

        // When the authored AnimationEvent supplies a real rig foot position,
        // require the ball to be near that foot at the actual contact frame.
        // Timeout/immediate fallbacks keep the existing root-distance safety check.
        if (hasContactFoot)
        {
            Vector3 footToBall = ball.position - contactPoint;
            // Dribble contacts need tighter timing than generic kick contacts:
            // reject a visibly late foot event instead of applying a remote touch.
            if (footToBall.magnitude > 1.05f)
            {
                Debug.LogWarning("[Be A Legend] Dribble touch was cancelled because the ball was outside the tightened animated foot-contact window.", source);
                return false;
            }
        }

        intendedDirection.Normalize();
        float ballAhead = Vector3.Dot(playerToBall, intendedDirection);
        float ballLateral = Mathf.Abs(Vector3.Dot(
            playerToBall, Vector3.Cross(Vector3.up, intendedDirection)));
        if (ballAhead < -0.25f || ballLateral > 1.15f)
        {
            Debug.LogWarning("[Be A Legend] Dribble touch was cancelled because the ball was outside the player's touch lane.", source);
            return false;
        }

        // Dribbling does not establish a new offside phase; only a deliberate
        // pass, shot or header can put teammates into an offside position.
        RecordBallTouch(source);
        Vector3 currentVelocity = ball.velocity;
        Vector3 horizontalVelocity = new Vector3(currentVelocity.x, 0f, currentVelocity.z);
        Vector3 controlledVelocity = Vector3.Lerp(
            horizontalVelocity, new Vector3(targetVelocity.x, 0f, targetVelocity.z),
            Mathf.Clamp01(blend));

        // Preserve a small part of the receiver's existing run only when it
        // agrees with the dribble direction. This bridges reception into the
        // first carry touch without dragging the ball through a sharp turn.
        Vector3 receiverMovement = source.CurrentPlanarMovementVelocity;
        float receiverSpeed = receiverMovement.magnitude;
        if (receiverSpeed > 1.0f)
        {
            float movementAlignment = Vector3.Dot(
                receiverMovement.normalized, intendedDirection);
            float carryBlend = Mathf.InverseLerp(1.0f, 6.0f, receiverSpeed) *
                Mathf.Clamp01(Mathf.InverseLerp(0.10f, 0.85f, movementAlignment)) * 0.12f;
            controlledVelocity += receiverMovement * carryBlend;
        }

        controlledVelocity = Vector3.ClampMagnitude(controlledVelocity, 4.1f);
        ball.velocity = new Vector3(controlledVelocity.x, currentVelocity.y, controlledVelocity.z);

        // Career dribble credit belongs only to the currently controlled home player.
        // Animation callbacks and public gameplay entry points can outlive or bypass
        // the original input owner, so enforce ownership at the final successful-touch boundary.
        if (registerCareerStat && source.home && IsControlled(source))
        {
            RecordControlledPlayerAction(source, "DRIBBLE");
            CareerProgression.RegisterDribble();
        }
        return true;
    }

    public void PlayHeaderContactAction(
        FootballerAgent source,
        Vector3 impulse,
        float contactTimeout)
    {
        if (ball == null || restartDelay > 0f || halfTimeActive || matchEnded || IsBallContactPending ||
            !IsFiniteVector(ball.position) || !IsFiniteVector(impulse) ||
            !IsFiniteValue(contactTimeout) || contactTimeout <= 0f)
            return;
        // A null source is retained for non-player scripted headers; real players must still be eligible.
        if (source != null && (source.match != this ||
            !IsEligibleRestartPlayer(source) ||
            !IsFiniteVector(source.transform.position)))
            return;
        if (TryWhistleOffsideInvolvement(source))
            return;

        if (source == null)
        {
            ApplyBallImpulse(impulse, false, false);
            return;
        }

        if (source.IsWaitingForBallContact)
            return;

        FootballerAnimationDriver animation = source.GetComponent<FootballerAnimationDriver>();
        if (animation == null)
            animation = source.GetComponentInChildren<FootballerAnimationDriver>(true);

        if (animation == null)
        {
            Debug.LogWarning("[Be A Legend] Header used the immediate gameplay fallback because the Animator was unavailable.", source);
            RecordBallTouch(source);
            MarkOffsideCandidates(source);
            ApplyBallImpulse(impulse, false, false);
            return;
        }

        if (!source.QueuePendingHeaderContact(impulse, contactTimeout))
            return;

        source.PrepareForBallAction(impulse);
        if (animation.TryPlayAction("Header"))
        {
            pendingBallContactOwner = source;
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            return;
        }

        source.CancelPendingBallContactFromMatch();
        Debug.LogWarning("[Be A Legend] Header used the immediate gameplay fallback because the generated Header action could not start.", source);
        RecordBallTouch(source);
        MarkOffsideCandidates(source);
        ApplyBallImpulse(impulse, false, false);
    }

    public void ResolveAnimationHeaderContact(
        FootballerAgent source,
        Vector3 impulse,
        bool timeoutFallback)
    {
        if (source == null || ball == null || pendingBallContactOwner != source)
            return;

        // Release the request before checking state that may have changed
        // during the header animation, including a newly active set piece.
        pendingBallContactOwner = null;
        if (!IsFiniteVector(impulse) || !IsFiniteVector(ball.position))
            return;
        if (restartDelay > 0f || matchEnded ||
            (setPieceActive && (source != setPieceTaker || source.home != setPieceTeamHome)) ||
            !IsEligibleRestartPlayer(source) ||
            !IsFiniteVector(source.transform.position))
            return;

        Vector3 horizontalOffset = ball.position - source.transform.position;
        horizontalOffset.y = 0f;
        float horizontalDistance = horizontalOffset.magnitude;
        if (horizontalDistance > MaximumAnimatedBallActionDistance + 0.25f ||
            ball.position.y < 1.0f || ball.position.y > 3.9f)
        {
            Debug.LogWarning("[Be A Legend] Header contact was rejected because the ball left the aerial contact window (horizontal distance " +
                horizontalDistance.ToString("F2") + "m, height " + ball.position.y.ToString("F2") + "m).", source);
            return;
        }

        // The player may move into an offside candidate's involvement range
        // while the header animation is pending; recheck at actual contact.
        if (TryWhistleOffsideInvolvement(source))
            return;

        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Header used the range-checked safety fallback because its AnimationEvent did not arrive.", source);

        RecordBallTouch(source);
        MarkOffsideCandidates(source);
        ApplyBallImpulse(impulse, false, false);
    }

    public void ResolveAnimationBallContact(
        FootballerAgent source,
        Vector3 contactPoint,
        bool hasContactFoot,
        Vector3 impulse,
        bool shot,
        bool registerCareerStat,
        bool timeoutFallback)
    {
        if (source == null || ball == null || pendingBallContactOwner != source)
            return;

        // Capture the kickoff state, then release the request before checking
        // mutable match state so a cancelled late event cannot strand the lock.
        bool isKickoffPass = kickoffPending && IsKickoffPlayer(source);
        pendingBallContactOwner = null;
        if (restartDelay > 0f || matchEnded ||
            (setPieceActive && (source != setPieceTaker || source.home != setPieceTeamHome)) ||
            !source.isActiveAndEnabled || source.IsSentOff ||
            !source.gameObject.activeInHierarchy || source.match != this ||
            !IsCurrentMatchRosterPlayer(source) || source.IsRecoveringBalance ||
            !IsFiniteVector(source.transform.position) || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(impulse) || (hasContactFoot && !IsFiniteVector(contactPoint)))
            return;

        if (timeoutFallback)
        {
            if (Vector3.Distance(source.transform.position, ball.position) >
                MaximumAnimatedBallActionDistance + 0.25f)
            {
                Debug.LogWarning("[Be A Legend] Safety fallback was ignored because player " +
                    source.number + " moved outside the short kick-contact window.", source);
                return;
            }
        }
        else
        {
            if (!hasContactFoot)
            {
                Debug.LogWarning("[Be A Legend] Animation contact was ignored because the right-foot bone could not be resolved.", source);
                if (!isKickoffPass)
                    return;
            }

            Vector3 footToBall = ball.position - contactPoint;
            float footHorizontalDistance = new Vector2(footToBall.x, footToBall.z).magnitude;
            float footVerticalDistance = Mathf.Abs(footToBall.y);
            if (footHorizontalDistance > MaximumFootContactDistance || footVerticalDistance > 1.15f)
            {
                float safeFallbackDistance = MaximumAnimatedBallActionDistance + 0.25f;
                Vector3 playerToBall = ball.position - source.transform.position;
                float playerHorizontalDistance = new Vector2(playerToBall.x, playerToBall.z).magnitude;
                if (playerHorizontalDistance > safeFallbackDistance || footVerticalDistance > 1.65f)
                {
                    Debug.LogWarning("[Be A Legend] Animation contact was rejected: foot horizontal distance was " +
                        footHorizontalDistance.ToString("F2") + "m, vertical separation was " +
                        footVerticalDistance.ToString("F2") + "m, and player horizontal distance was " +
                        playerHorizontalDistance.ToString("F2") + "m.", source);
                    return;
                }

                // Measure foot contact on the pitch plane. A full 3D distance
                // over-penalizes the normal vertical offset between the shoe and
                // a ground ball, while separate vertical bounds still reject
                // implausible high/low contacts.
                Debug.LogWarning("[Be A Legend] " + (shot ? "Shoot" : "Pass") +
                    " used the range-checked contact fallback: foot horizontal distance was " +
                    footHorizontalDistance.ToString("F2") + "m (limit " +
                    MaximumFootContactDistance.ToString("F2") + "m).", source);
            }
        }

        // A kickoff is consumed only after the animation contact has passed
        // every foot/player distance check; rejected callbacks must leave the
        // restart pending so the taker can retry without a stranded ball.
        if (isKickoffPass)
        {
            kickoffPending = false;
            ClearVirtualMovementInput();
        }

        RecordBallTouch(source);
        MarkOffsideCandidates(source);
        // Control may have changed while the animation was pending; revalidate
        // ownership at the actual contact frame before awarding career credit.
        bool careerStatStillOwned = registerCareerStat && source.home && IsControlled(source);
        if (careerStatStillOwned) RecordControlledPlayerAction(source, shot ? "SHOT" : "PASS");
        ApplyBallImpulse(impulse, shot, careerStatStillOwned, !shot);
        if (setPieceActive && setPieceTaker == source)
            CompleteSetPieceLaunch();
    }

    public void CancelPendingBallContact(FootballerAgent source)
    {
        if (source == null || pendingBallContactOwner != source)
            return;

        bool cancellingThrowIn = setPieceActive &&
            setPieceKind == SetPieceKind.ThrowIn && setPieceTaker == source;

        if (pendingGoalkeeperContact)
            ClearPendingGoalkeeperContactState();
        else
            pendingBallContactOwner = null;

        // A disabled thrower may never deliver its AnimationEvent. End the
        // restart immediately so the held ball cannot remain kinematic.
        if (cancellingThrowIn)
            CompleteSetPieceLaunch();
    }

    public bool QueueSlideTackleContact(
        FootballerAgent source,
        Transform target,
        Vector3 direction,
        bool cleanWin,
        bool poke,
        float attack,
        float timeout)
    {
        if (source == null || source.match != this ||
            !IsCurrentMatchRosterPlayer(source) ||
            !source.isActiveAndEnabled || source.IsSentOff ||
            !source.gameObject.activeInHierarchy || target == null ||
            !target.gameObject.activeInHierarchy || ball == null || IsRestarting ||
            IsKickoffPending || IsSetPiecePending || IsBallContactPending ||
            timeout <= 0f || float.IsNaN(timeout) || float.IsInfinity(timeout) ||
            float.IsNaN(direction.x) || float.IsNaN(direction.y) ||
            float.IsNaN(direction.z) || float.IsInfinity(direction.x) ||
            float.IsInfinity(direction.y) || float.IsInfinity(direction.z) ||
            float.IsNaN(attack) || float.IsInfinity(attack) ||
            direction.sqrMagnitude < 0.001f)
            return false;

        FootballerAgent targetAgent = target.GetComponent<FootballerAgent>();
        if (targetAgent == null || targetAgent.match != this ||
            !IsCurrentMatchRosterPlayer(targetAgent) ||
            !targetAgent.isActiveAndEnabled || targetAgent.IsSentOff ||
            !targetAgent.gameObject.activeInHierarchy || targetAgent.home == source.home ||
            !IsFiniteVector(source.transform.position) ||
            !IsFiniteVector(target.position) || !IsFiniteVector(ball.position))
            return false;

        pendingSlideTackleOwner = source;
        pendingSlideTackleTarget = target;
        pendingSlideTackleDirection = direction.normalized;
        pendingSlideTackleCleanWin = cleanWin;
        pendingSlideTacklePoke = poke;
        pendingSlideTackleAttack = attack;
        pendingSlideTackleExpiresAt = Time.time + Mathf.Clamp(timeout, 0.35f, 1.6f);
        return true;
    }

    public void ResolveSlideTackleContact(FootballerAgent source)
    {
        ResolveSlideTackleContact(source,
            source != null ? source.transform.position + source.transform.forward * 0.65f : Vector3.zero,
            false);
    }

    public void ResolveSlideTackleContact(
        FootballerAgent source,
        Vector3 contactPoint,
        bool hasContactFoot)
    {
        if (source == null || source != pendingSlideTackleOwner)
            return;

        Transform target = pendingSlideTackleTarget;
        Vector3 direction = pendingSlideTackleDirection;
        bool cleanWin = pendingSlideTackleCleanWin;
        bool poke = pendingSlideTacklePoke;
        float attack = pendingSlideTackleAttack;
        ClearPendingSlideTackleContactState();

        // The target may have been substituted, disabled or sent off while
        // this animation contact was waiting. Never resolve a stale duel against
        // a player who is no longer an active participant.
        if (IsRestarting || IsKickoffPending || IsSetPiecePending || ball == null ||
            (hasContactFoot && (float.IsNaN(contactPoint.x) ||
                float.IsNaN(contactPoint.y) || float.IsNaN(contactPoint.z) ||
                float.IsInfinity(contactPoint.x) || float.IsInfinity(contactPoint.y) ||
                float.IsInfinity(contactPoint.z))) ||
            source.match != this || !IsEligibleRestartPlayer(source) ||
            target == null || !target.gameObject.activeInHierarchy ||
            !IsFiniteVector(source.transform.position) ||
            !IsFiniteVector(target.position) || !IsFiniteVector(ball.position))
            return;

        FootballerAgent targetAgentAtContact = target.GetComponent<FootballerAgent>();
        if (targetAgentAtContact == null || targetAgentAtContact.match != this ||
            !IsCurrentMatchRosterPlayer(targetAgentAtContact) ||
            !targetAgentAtContact.isActiveAndEnabled || targetAgentAtContact.IsSentOff ||
            !targetAgentAtContact.gameObject.activeInHierarchy ||
            targetAgentAtContact.home == source.home)
            return;

        Vector3 ballToTarget = target.position - ball.position;
        ballToTarget.y = 0f;
        Vector3 ballToTackler = source.transform.position - ball.position;
        ballToTackler.y = 0f;
        float targetDistance = ballToTarget.magnitude;
        float tacklerDistance = ballToTackler.magnitude;
        Vector3 footToBall = contactPoint - ball.position;
        footToBall.y = 0f;
        float footBallDistance = footToBall.magnitude;

        // Re-check the live geometry at the animation's actual contact frame.
        // A slide cannot win a ball that has already left the carrier, and a
        // stale animation event cannot award a remote tackle.
        float maximumCarrierBallDistance = cleanWin ? 1.55f : 1.85f;
        if (targetDistance > maximumCarrierBallDistance || tacklerDistance > 2.65f ||
            (hasContactFoot && footBallDistance > 1.65f))
        {
            Debug.Log("[Be A Legend] Slide tackle contact was cancelled because the ball, foot or carrier left the live contact window.", source);
            return;
        }

        // A clean win needs a genuinely close ball touch at the contact frame.
        // If the carrier still has the ball within a wider poke range, downgrade
        // the result to a loose-ball challenge rather than a guaranteed turnover.
        bool confirmedCleanWin = cleanWin && targetDistance <= 1.28f &&
            (!hasContactFoot || footBallDistance <= 1.12f);
        bool confirmedPoke = poke || (cleanWin && !confirmedCleanWin);

        if (TryAwardFoul(source, target, direction, confirmedCleanWin, contactPoint, hasContactFoot))
            return;

        if (confirmedCleanWin)
        {
            RecordBallTouch(source, false);
            Vector3 release = new Vector3(attack, 0f,
                Mathf.Clamp(direction.z * 0.28f, -0.35f, 0.35f)).normalized;
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            ball.AddForce(release * 6.8f + Vector3.up * 0.45f, ForceMode.VelocityChange);

            FootballerAgent targetAgent = target.GetComponent<FootballerAgent>();
            if (targetAgent != null) targetAgent.ApplyDuelContact(-direction, 0.82f);
            else target.position -= direction * 0.18f;

            // Career progression belongs to the manually controlled home player;
            // AI tackles still resolve gameplay but must not credit the user profile.
            if (source.home && IsControlled(source))
            {
                RecordControlledPlayerAction(source, "TACKLE");
                CareerProgression.RegisterSuccessfulTackle();
            }
        }
        else if (confirmedPoke)
        {
            RecordBallTouch(source, false);
            Vector3 looseDirection = ball.position - target.position;
            looseDirection.y = 0f;
            if (looseDirection.sqrMagnitude < 0.01f) looseDirection = direction;
            looseDirection = (looseDirection.normalized + new Vector3(attack * 0.35f, 0f, 0f)).normalized;
            ball.AddForce(looseDirection * 3.1f + Vector3.up * 0.22f, ForceMode.VelocityChange);

            FootballerAgent targetAgent = target.GetComponent<FootballerAgent>();
            if (targetAgent != null) targetAgent.ApplyDuelContact(-direction, 0.28f);
        }
    }

    public void CancelPendingSlideTackleContact(FootballerAgent source)
    {
        if (source != null && pendingSlideTackleOwner == source)
            ClearPendingSlideTackleContactState();
    }

    void ClearPendingSlideTackleContactState()
    {
        pendingSlideTackleOwner = null;
        pendingSlideTackleTarget = null;
        pendingSlideTackleDirection = Vector3.zero;
        pendingSlideTackleCleanWin = false;
        pendingSlideTacklePoke = false;
        pendingSlideTackleAttack = 0f;
        pendingSlideTackleExpiresAt = 0f;
    }

    void ApplyBallImpulse(Vector3 impulse, bool shot, bool registerCareerStat,
        bool trackPassOutcome = false)
    {
        if (ball == null || restartDelay > 0f || matchEnded ||
            float.IsNaN(impulse.x) || float.IsNaN(impulse.y) || float.IsNaN(impulse.z) ||
            float.IsInfinity(impulse.x) || float.IsInfinity(impulse.y) ||
            float.IsInfinity(impulse.z) || impulse.sqrMagnitude > 2500f) return;

        ball.velocity = Vector3.zero;
        ball.angularVelocity = Vector3.zero;
        ball.AddForce(impulse, ForceMode.VelocityChange);

        if (trackPassOutcome && registerCareerStat && !shot &&
            lastBallTouchPlayer != null && lastBallTouchPlayer.home &&
            IsControlled(lastBallTouchPlayer) &&
            !string.IsNullOrWhiteSpace(lastBallTouchPlayer.StablePlayerId) &&
            FindTrackedPlayerStats(lastBallTouchPlayer.StablePlayerId) != null)
            pendingPassPlayerId = lastBallTouchPlayer.StablePlayerId;
        else if (shot)
        {
            pendingPassPlayerId = null;
            pendingShotPlayerId = registerCareerStat && lastBallTouchPlayer != null &&
                lastBallTouchPlayer.home && IsControlled(lastBallTouchPlayer) &&
                !string.IsNullOrWhiteSpace(lastBallTouchPlayer.StablePlayerId) &&
                FindTrackedPlayerStats(lastBallTouchPlayer.StablePlayerId) != null
                ? lastBallTouchPlayer.StablePlayerId : null;
        }

        if (registerCareerStat)
        {
            if (shot) CareerProgression.RegisterShot();
            else CareerProgression.RegisterPass();
        }
    }
    bool IsEligiblePassReceiver(FootballerAgent passer, Transform candidate)
    {
        if (passer == null || passer.match != this ||
            !IsCurrentMatchRosterPlayer(passer) ||
            !passer.isActiveAndEnabled || !passer.gameObject.activeInHierarchy ||
            !IsFiniteVector(passer.transform.position) ||
            candidate == null || candidate == passer.transform ||
            !candidate.gameObject.activeInHierarchy || !IsFiniteVector(candidate.position))
            return false;

        FootballerAgent receiver = candidate.GetComponent<FootballerAgent>();
        return receiver != null && receiver.match == this &&
            IsCurrentMatchRosterPlayer(receiver) &&
            receiver.isActiveAndEnabled && receiver.gameObject.activeInHierarchy &&
            !receiver.IsSentOff && !receiver.IsRecoveringBalance &&
            receiver.home == passer.home && !receiver.IsGoalkeeper &&
            !IsOffsideCandidate(receiver);
    }

    bool IsEligiblePassOpponent(FootballerAgent passer, Transform candidate)
    {
        if (passer == null || passer.match != this ||
            !IsCurrentMatchRosterPlayer(passer) ||
            !passer.isActiveAndEnabled || !passer.gameObject.activeInHierarchy ||
            !IsFiniteVector(passer.transform.position) ||
            candidate == null || !candidate.gameObject.activeInHierarchy ||
            !IsFiniteVector(candidate.position))
            return false;

        FootballerAgent opponent = candidate.GetComponent<FootballerAgent>();
        return opponent != null && opponent.match == this &&
            IsCurrentMatchRosterPlayer(opponent) &&
            opponent.isActiveAndEnabled && opponent.gameObject.activeInHierarchy &&
            !opponent.IsSentOff && !opponent.IsRecoveringBalance &&
            opponent.home != passer.home;
    }

    Vector3 ThroughPassDirection(Transform p)
    {
        Vector3 direction = PassDirection(p);
        FootballerAgent passer = p != null ? p.GetComponent<FootballerAgent>() : null;
        if (passer == null) return direction;

        Transform[] teammates = passer.home ? home : away;
        Transform[] opponents = passer.home ? away : home;
        float attack = GetAttackDirection(passer.home);
        Transform best = null;
        float bestScore = float.MaxValue;
        Vector3 origin = p.position;

        if (teammates == null) return direction;
        foreach (Transform mate in teammates)
        {
            if (!IsEligiblePassReceiver(passer, mate)) continue;

            Vector3 lane = mate.position - origin;
            lane.y = 0f;
            float distance = lane.magnitude;
            float forward = lane.x * attack;
            if (distance < 5f || distance > 30f || forward < 2f) continue;

            // Lead the runner into open grass; do not target a teammate already
            // standing behind the passer or tightly surrounded by defenders.
            Vector3 leadPoint = mate.position + lane.normalized * Mathf.Clamp(distance * 0.16f, 1.5f, 4.5f);
            leadPoint.x = Mathf.Clamp(leadPoint.x, -49f, 49f);
            leadPoint.z = Mathf.Clamp(leadPoint.z, -31f, 31f);
            float pressure = 0f;
            if (opponents != null)
            {
                foreach (Transform opponent in opponents)
                {
                    if (!IsEligiblePassOpponent(passer, opponent)) continue;
                    Vector3 offset = opponent.position - leadPoint;
                    offset.y = 0f;
                    float d = offset.magnitude;
                    if (d < 4.5f) pressure += (4.5f - d) * 1.8f;
                }
            }
            float score = distance * 0.24f + pressure - Mathf.Clamp(forward, 0f, 22f) * 0.24f;
            if (score < bestScore) { bestScore = score; best = mate; }
        }
        if (best == null) return direction;
        Vector3 target = best.position + (best.position - origin).normalized *
            Mathf.Clamp(Vector3.Distance(origin, best.position) * 0.16f, 1.5f, 4.5f);
        target.y = origin.y;
        return target - origin;
    }

    Vector3 CrossDirection(Transform p)
    {
        FootballerAgent passer = p != null ? p.GetComponent<FootballerAgent>() : null;
        if (passer == null) return PassDirection(p);
        float attack = GetAttackDirection(passer.home);
        Transform[] teammates = passer.home ? home : away;
        Transform[] opponents = passer.home ? away : home;
        Vector3 origin = p.position;
        Vector3 requested = new Vector3(ReadMoveInput().x, 0f, ReadMoveInput().y);
        bool hasRequested = requested.sqrMagnitude > 0.16f;
        if (hasRequested) requested.Normalize();

        // Aim toward the central attacking corridor, adjusted by the movement
        // stick when the player deliberately chooses the far or near post lane.
        float targetZ = hasRequested ? Mathf.Clamp(origin.z + requested.z * 13f, -15f, 15f) :
            Mathf.Clamp(-origin.z * 0.28f, -8f, 8f);
        Vector3 target = new Vector3(attack * 43f, 1.2f, targetZ);

        // Prefer a teammate occupying the penalty-area channel, but preserve a
        // useful central delivery if no runner is available.
        float bestScore = float.MaxValue;
        if (teammates != null)
        {
            foreach (Transform mate in teammates)
            {
                if (!IsEligiblePassReceiver(passer, mate)) continue;
                Vector3 candidate = mate.position;
                if ((candidate.x * attack) < 31f) continue;
                float score = Mathf.Abs(candidate.x - attack * 43f) * 0.8f +
                    Mathf.Abs(candidate.z - targetZ) * 0.65f;
                if (opponents != null)
                {
                    foreach (Transform opponent in opponents)
                    {
                        if (!IsEligiblePassOpponent(passer, opponent)) continue;
                        Vector3 offset = opponent.position - candidate;
                        offset.y = 0f;
                        float d = offset.magnitude;
                        if (d < 3.5f) score += (3.5f - d) * 1.4f;
                    }
                }
                if (score < bestScore) { bestScore = score; target = candidate; }
            }
        }
        Vector3 cross = target - origin;
        cross.y = 0f;
        return cross.sqrMagnitude > 0.01f ? cross.normalized : new Vector3(attack, 0f, 0f);
    }

    Vector3 PassDirection(Transform p)
    {
        if (p == null) return Vector3.forward;
        FootballerAgent passer = p.GetComponent<FootballerAgent>();
        float attack = passer != null ? GetAttackDirection(passer.home) : 1f;

        Transform[] teammates = passer != null && !passer.home ? away : home;
        Transform[] opponents = passer != null && !passer.home ? home : away;
        if (teammates == null) return new Vector3(attack, 0f, 0f);

        Transform best = null;
        float bestScore = float.MaxValue;
        Vector3 origin = p.position;

        // A deliberate movement direction also acts as a pass-direction request.
        // Match the same world X/Z mapping used by FootballerAgent.MoveUser.
        Vector2 moveInput = ReadMoveInput();
        Vector3 requestedDirection = new Vector3(moveInput.x, 0f, moveInput.y);
        bool hasRequestedDirection = passer != null && passer.home && IsControlled(passer) &&
            requestedDirection.sqrMagnitude >= 0.16f;
        if (hasRequestedDirection)
            requestedDirection.Normalize();

        foreach (Transform mate in teammates)
        {
            if (!IsEligiblePassReceiver(passer, mate)) continue;

            Vector3 receiverPoint = mate.position;
            Vector3 passVector = receiverPoint - origin;
            passVector.y = 0f;
            float distance = passVector.magnitude;
            if (distance < 2.5f || distance > 24f) continue;

            float forwardProgress = passVector.x * attack;
            if (forwardProgress < -5f) continue;

            // Penalize a receiver who is already tightly marked.
            float receiverPressure = 0f;
            float passingLanePressure = 0f;
            if (opponents != null)
            {
                foreach (Transform opponent in opponents)
                {
                    if (!IsEligiblePassOpponent(passer, opponent)) continue;
                    Vector3 defenderOffset = opponent.position - receiverPoint;
                    defenderOffset.y = 0f;
                    float defenderDistance = defenderOffset.magnitude;
                    if (defenderDistance < 5f)
                        receiverPressure += (5f - defenderDistance) * 2.0f;

                    Vector3 fromPasserToDefender = opponent.position - origin;
                    fromPasserToDefender.y = 0f;
                    float alongPass = Mathf.Clamp(Vector3.Dot(fromPasserToDefender, passVector.normalized), 0f, distance);
                    Vector3 closestLanePoint = origin + passVector.normalized * alongPass;
                    float laneDistance = Vector3.Distance(
                        new Vector3(opponent.position.x, 0f, opponent.position.z),
                        new Vector3(closestLanePoint.x, 0f, closestLanePoint.z));

                    // Defenders near the flight corridor make the passing option risky.
                    if (alongPass > 0.8f && alongPass < distance - 0.8f && laneDistance < 2.4f)
                        passingLanePressure += (2.4f - laneDistance) * 3.0f;
                }
            }

            // Prefer useful forward options, but do not force a risky long pass.
            float forwardBonus = Mathf.Clamp(forwardProgress, 0f, 12f) * 0.32f;
            float distancePenalty = distance * 0.42f;
            float directionPenalty = 0f;
            if (hasRequestedDirection)
            {
                float directionAlignment = Vector3.Dot(
                    passVector.normalized, requestedDirection);
                // Keep a broad cone so slight stick imprecision does not remove
                // all receivers, while strongly preferring the requested lane.
                directionPenalty = (1f - Mathf.Clamp01(
                    (directionAlignment + 0.15f) / 1.15f)) * 8f;
            }
            float score = distancePenalty + receiverPressure +
                passingLanePressure + directionPenalty - forwardBonus;
            if (score < bestScore)
            {
                bestScore = score;
                best = mate;
            }
        }

        if (best != null)
        {
            Vector3 direction = best.position - origin;
            direction.y = 0f;
            return direction.sqrMagnitude > 0.01f ? direction.normalized : new Vector3(attack, 0f, 0f);
        }

        // If the user explicitly aimed the pass but no teammate occupies that lane,
        // send the ball into the requested space instead of overriding the input.
        if (hasRequestedDirection)
            return requestedDirection;

        // No safe teammate or directional request: retain a simple forward outlet.
        return new Vector3(attack, 0f, 0f);
    }
    void SelectNearestHomeOutfieldPlayer(bool excludeCurrent = false)
    {
        if (home == null || home.Length == 0 || ball == null)
        {
            // A temporarily unavailable roster/ball must not leave virtual
            // movement, sprint, or shield input latched after control is lost.
            controlledIndex = -1;
            ClearVirtualMovementInput();
            return;
        }

        // Automatic nearest-player selection is only a fallback. Preserve a
        // valid manual choice across kickoffs and routine refreshes; explicit
        // SwitchPlayer remains the only normal way to change control.
        if (!excludeCurrent && controlledIndex >= 0 &&
            controlledIndex < home.Length &&
            IsEligibleManualControlPlayer(home[controlledIndex]))
            return;

        int best = -1;
        float nearest = float.MaxValue;
        for (int i = 0; i < home.Length; i++)
        {
            if (excludeCurrent && i == controlledIndex) continue;
            Transform candidate = home[i];
            if (!CanSelectManualControlPlayer(candidate)) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();

            Vector2 candidateGroundPosition = new Vector2(candidate.position.x, candidate.position.z);
            Vector2 ballGroundPosition = new Vector2(ball.position.x, ball.position.z);
            float distance = (candidateGroundPosition - ballGroundPosition).sqrMagnitude;
            if (distance < nearest)
            {
                nearest = distance;
                best = i;
            }
        }

        if (best < 0)
        {
            for (int i = 0; i < home.Length; i++)
            {
                Transform fallback = home[i];
                if (!CanSelectManualControlPlayer(fallback)) continue;
                best = i;
                break;
            }
        }

        if (best >= 0)
        {
            int previousIndex = controlledIndex;
            if (previousIndex != best)
            {
                // Automatic recovery is still a control handoff: do not let
                // held sprint/shield actions from an unavailable player leak
                // into the newly selected teammate. Preserve the live stick.
                sprintHeld = false;
                shieldHeld = false;
                if (previousIndex >= 0 && previousIndex < home.Length &&
                    home[previousIndex] != null)
                {
                    FootballerAgent previous = home[previousIndex].GetComponent<FootballerAgent>();
                    if (previous != null)
                        previous.NotifyManualControlChanged();
                }
            }

            controlledIndex = best;
            FootballerAgent selected = home[best].GetComponent<FootballerAgent>();
            if (previousIndex != best && selected != null)
                selected.NotifyManualControlChanged(true);

            Debug.Log("[Be A Legend] Manual control assigned to Home #" +
                selected.number.ToString() +
                " — nearest available outfield player to the ball.", home[best]);
        }
        else
        {
            // Never leave a stale index pointing at a dismissed or inactive player.
            if (controlledIndex >= 0 && controlledIndex < home.Length &&
                home[controlledIndex] != null)
            {
                FootballerAgent previous = home[controlledIndex].GetComponent<FootballerAgent>();
                if (previous != null)
                    previous.NotifyManualControlChanged();
            }
            controlledIndex = -1;
            ClearVirtualMovementInput();
        }
    }

    int FindNextAvailableBenchNumber(List<Transform> bench, int startIndex, bool expectedHome)
    {
        if (bench == null || bench.Count == 0) return -1;
        Transform[] activeTeam = expectedHome ? home : away;
        for (int step = 0; step < bench.Count; step++)
        {
            int index = (startIndex + step) % bench.Count;
            Transform candidate = bench[index];
            if (candidate == null) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            // Substituted-out players are intentionally inactive GameObjects.
            // Their component must remain enabled, but activeInHierarchy is not
            // an eligibility requirement for a reserve waiting on the bench.
            if (agent == null || agent.match != this || !agent.enabled ||
                agent.gameObject.activeInHierarchy ||
                agent.home != expectedHome || agent.number == 1 || agent.IsGoalkeeper || agent.IsSentOff ||
                substitutedOutPlayers.Contains(agent))
                continue;

            bool alreadyOnPitch = false;
            if (activeTeam != null)
            {
                for (int active = 0; active < activeTeam.Length; active++)
                {
                    if (activeTeam[active] == candidate)
                    {
                        alreadyOnPitch = true;
                        break;
                    }
                }
            }
            if (alreadyOnPitch) continue;

            // The execution path rejects ambiguous shirt numbers. Do not show
            // such a number as the next available substitute in the UI.
            int matchingEligibleReserves = 0;
            for (int reserve = 0; reserve < bench.Count; reserve++)
            {
                Transform other = bench[reserve];
                FootballerAgent otherAgent = other != null
                    ? other.GetComponent<FootballerAgent>() : null;
                if (otherAgent == null || otherAgent.match != this || !otherAgent.enabled ||
                    otherAgent.gameObject.activeInHierarchy ||
                    otherAgent.number != agent.number ||
                    otherAgent.home != expectedHome || otherAgent.number == 1 || otherAgent.IsGoalkeeper ||
                    otherAgent.IsSentOff || substitutedOutPlayers.Contains(otherAgent))
                    continue;

                bool otherAlreadyOnPitch = false;
                if (activeTeam != null)
                {
                    for (int active = 0; active < activeTeam.Length; active++)
                    {
                        if (activeTeam[active] == other)
                        {
                            otherAlreadyOnPitch = true;
                            break;
                        }
                    }
                }
                if (!otherAlreadyOnPitch)
                    matchingEligibleReserves++;
            }
            if (matchingEligibleReserves == 1)
                return agent.number;
        }
        return -1;
    }

    public bool SubstituteControlledPlayer()
    {
        if (matchEnded || kickoffPending || setPieceActive || IsRestarting || IsBallContactPending ||
            home == null || controlledIndex < 0 || controlledIndex >= home.Length)
            return false;

        Transform outgoing = home[controlledIndex];
        FootballerAgent outgoingAgent = outgoing != null ? outgoing.GetComponent<FootballerAgent>() : null;
        if (outgoingAgent == null || outgoingAgent.number == 1 || outgoingAgent.IsGoalkeeper || outgoingAgent.IsSentOff ||
            outgoingAgent.IsWaitingForBallContact)
        {
            ShowRefereeStatus("SELECT AN AVAILABLE OUTFIELD PLAYER BEFORE SUBSTITUTING");
            return false;
        }

        int incomingNumber = NextHomeSubstituteNumber;
        if (incomingNumber < 0)
        {
            ShowRefereeStatus("NO HOME SUBSTITUTES AVAILABLE");
            return false;
        }
        bool success = SubstitutePlayer(true, outgoingAgent.number, incomingNumber);
        if (success)
            ShowRefereeStatus("SUBSTITUTION: HOME #" + outgoingAgent.number + " OFF — #" + incomingNumber + " ON", 3f);
        return success;
    }

    public bool SubstitutePlayer(bool teamHome, int outgoingNumber, int incomingNumber)
    {
        if (matchEnded || kickoffPending || setPieceActive || IsRestarting || IsBallContactPending)
            return false;

        Transform[] activeTeam = teamHome ? home : away;
        List<Transform> bench = teamHome ? homeBench : awayBench;
        if (activeTeam == null || bench == null) return false;
        int substitutionsUsed = teamHome ? homeSubstitutionsUsed : awaySubstitutionsUsed;
        if (substitutionsUsed >= MaximumSubstitutionsPerTeam)
        {
            ShowRefereeStatus((teamHome ? "HOME" : "AWAY") + " SUBSTITUTION LIMIT REACHED");
            return false;
        }

        int activeIndex = -1;
        int outgoingNumberMatches = 0;
        FootballerAgent outgoingAgent = null;
        for (int i = 0; i < activeTeam.Length; i++)
        {
            FootballerAgent candidate = activeTeam[i] != null
                ? activeTeam[i].GetComponent<FootballerAgent>() : null;
            if (candidate != null && candidate.number == outgoingNumber)
            {
                activeIndex = i;
                outgoingAgent = candidate;
                outgoingNumberMatches++;
            }
        }
        // Shirt numbers are identifiers in the substitution UI. Refuse an
        // ambiguous outgoing number instead of silently replacing the first match.
        if (outgoingNumberMatches != 1)
            return false;

        int benchIndex = -1;
        int incomingNumberMatches = 0;
        FootballerAgent incomingAgent = null;
        for (int i = 0; i < bench.Count; i++)
        {
            Transform benchPlayer = bench[i];
            FootballerAgent candidate = benchPlayer != null
                ? benchPlayer.GetComponent<FootballerAgent>() : null;
            if (candidate == null || candidate.match != this ||
                candidate.number != incomingNumber || !candidate.enabled ||
                candidate.gameObject.activeInHierarchy || candidate.home != teamHome ||
                candidate.number == 1 || candidate.IsGoalkeeper || candidate.IsSentOff ||
                substitutedOutPlayers.Contains(candidate))
                continue;

            // A player already present in the active array is not a valid
            // substitute candidate, even if a stale bench reference remains.
            bool alreadyOnPitch = false;
            for (int active = 0; active < activeTeam.Length; active++)
            {
                if (activeTeam[active] == benchPlayer)
                {
                    alreadyOnPitch = true;
                    break;
                }
            }
            if (alreadyOnPitch)
                continue;

            incomingNumberMatches++;
            benchIndex = i;
            incomingAgent = candidate;
        }

        // A jersey number must identify exactly one eligible reserve. Also
        // reject a number already worn by another active teammate.
        if (incomingNumberMatches != 1 || incomingAgent == null)
            return false;
        for (int i = 0; i < activeTeam.Length; i++)
        {
            if (i == activeIndex || activeTeam[i] == null)
                continue;
            FootballerAgent activeAgent = activeTeam[i].GetComponent<FootballerAgent>();
            if (activeAgent != null && activeAgent.number == incomingNumber)
                return false;
        }

        if (activeIndex < 0 || outgoingAgent == null || outgoingAgent.match != this ||
            !outgoingAgent.isActiveAndEnabled ||
            !outgoingAgent.gameObject.activeInHierarchy ||
            outgoingAgent.number == 1 || outgoingAgent.IsGoalkeeper || outgoingAgent.IsSentOff ||
            outgoingAgent.IsWaitingForBallContact ||
            benchIndex < 0 || incomingAgent == null || incomingAgent.match != this ||
            incomingAgent.number == 1 || incomingAgent.IsGoalkeeper ||
            incomingAgent.home != teamHome || outgoingAgent.home != teamHome)
            return false;

        Vector3 entryPosition = outgoingAgent.transform.position;
        Vector3 entryFacing = outgoingAgent.transform.forward;
        if (!IsFiniteVector(entryPosition) || !IsFiniteVector(entryFacing) ||
            !IsFiniteVector(incomingAgent.transform.position))
            return false;
        Vector3 savedFormationPosition = outgoingAgent.FormationPosition;
        Quaternion savedFormationRotation = outgoingAgent.FormationRotation;
        FootballerTacticalRole savedTacticalRole = outgoingAgent.TacticalRole;
        bool outgoingWasControlled = teamHome && activeIndex == controlledIndex;

        // Retire the outgoing player's input history before deactivation. This
        // also covers substitutions of a non-controlled teammate, so a later
        // re-entry cannot revive an old dribble session.
        outgoingAgent.NotifyManualControlChanged();
        outgoingAgent.CancelPendingBallContactFromMatch();
        // Keep the MatchRuntime reference until OnDisable has canceled every
        // owner-bound contact and restored a goalkeeper-held ball's physics.
        outgoingAgent.gameObject.SetActive(false);
        outgoingAgent.match = null;
        substitutedOutPlayers.Add(outgoingAgent);

        incomingAgent.transform.position = entryPosition;
        incomingAgent.transform.rotation = Quaternion.LookRotation(
            entryFacing.sqrMagnitude > 0.001f ? entryFacing : (teamHome ? Vector3.right : Vector3.left),
            Vector3.up);
        incomingAgent.match = this;
        incomingAgent.SetSubstitutionEntry(entryPosition, entryFacing,
            savedFormationPosition, savedFormationRotation);
        incomingAgent.SetTacticalRole(savedTacticalRole);
        incomingAgent.gameObject.SetActive(true);
        // Awake/OnEnable may only initialize the animation driver after the
        // substitute is activated. Clear any old action triggers after that
        // initialization so a previous appearance cannot resume mid-action.
        incomingAgent.ResetSubstitutionAnimationState();
        activeTeam[activeIndex] = incomingAgent.transform;

        // Swap roster references atomically: the incoming player leaves the
        // bench list and the outgoing player takes that exact bench slot.
        // Without this swap, a later substitution could select an active
        // player still referenced by the bench and duplicate them on the pitch.
        bench[benchIndex] = outgoingAgent.transform;
        if (teamHome)
            homeSubstitutionsUsed++;
        else
            awaySubstitutionsUsed++;

        // Offside candidates are captured as player instances at the moment of
        // the pass. A substituted-out player must not remain in that snapshot;
        // the incoming teammate must not inherit the outgoing player's flag.
        offsideCandidates.Remove(outgoingAgent);
        // A reserve may still be present in an offside snapshot captured during
        // an earlier appearance. It must re-enter as a fresh player instance,
        // not inherit an offence from the previous stint.
        offsideCandidates.Remove(incomingAgent);
        if (offsideCandidates.Count == 0)
            ClearOffsideState();

        if (teamHome)
            nextHomeBenchIndex = (benchIndex + 1) % bench.Count;
        else
            nextAwayBenchIndex = (benchIndex + 1) % bench.Count;

        if (outgoingWasControlled)
        {
            // Keep the same squad slot under manual control; its occupant is
            // now the incoming player. Validate the handoff after activation so
            // Controlled can never silently keep an inactive outgoing object.
            controlledIndex = activeIndex;
            FootballerAgent selectedAgent = Controlled != null
                ? Controlled.GetComponent<FootballerAgent>() : null;
            if (Controlled != incomingAgent.transform ||
                !incomingAgent.isActiveAndEnabled || selectedAgent != incomingAgent ||
                incomingAgent.IsSentOff)
                SelectNearestHomeOutfieldPlayer();
        }

        Debug.Log("[Be A Legend] " + (teamHome ? "Home" : "Away") +
            " substitution completed: #" + outgoingNumber + " off, #" +
            incomingNumber + " on.", incomingAgent);
        return true;
    }

    public void SwitchPlayer()
    {
        // Use the shared stoppage gate so post-goal restart delay is treated
        // consistently with kickoff, set pieces and full-time input locks.
        if (IsPlayerInputLocked)
            return;

        // A switch button is an explicit manual request: cycle predictably
        // through the outfield squad instead of repeatedly toggling between
        // whichever two players happen to be closest to the ball.
        if (home == null || home.Length == 0)
            return;

        int start = controlledIndex >= 0 && controlledIndex < home.Length
            ? controlledIndex
            : -1;
        Transform previousPlayer = Controlled;
        FootballerAgent previousAgent = previousPlayer != null
            ? previousPlayer.GetComponent<FootballerAgent>()
            : null;

        for (int step = 1; step <= home.Length; step++)
        {
            int candidateIndex = (start + step) % home.Length;
            Transform candidate = home[candidateIndex];
            if (!CanSelectManualControlPlayer(candidate))
                continue;

            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();

            // Clear per-player stick/dribble history on both sides of the
            // handoff. Keep the shared mobile stick value intact so a held
            // joystick can immediately drive the newly selected player.
            // Sprint and shield are action buttons, not directional input:
            // never carry a held action from the outgoing player to the next one.
            if (previousAgent != null)
                previousAgent.NotifyManualControlChanged();
            sprintHeld = false;
            shieldHeld = false;
            controlledIndex = candidateIndex;
            if (agent != null)
                agent.NotifyManualControlChanged(true);

            Debug.Log("[Be A Legend] Manual control switched to Home #" +
                (agent != null ? agent.number.ToString() : (candidateIndex + 1).ToString()) +
                " — manual squad cycle.", candidate);
            return;
        }
    }
    public bool IsNearestTeammate(FootballerAgent p)
    {
        if (p == null || p.match != this || ball == null ||
            !p.isActiveAndEnabled || !p.gameObject.activeInHierarchy ||
            p.IsSentOff || p.IsRecoveringBalance || p.IsGoalkeeper ||
            IsOffsideCandidate(p))
            return false;
        Transform[] team = p.home ? home : away;
        if (team == null) return false;

        Vector3 ballPosition = ball.position;
        Vector3 playerPosition = p.transform.position;
        if (!IsFiniteVector(ballPosition) || !IsFiniteVector(playerPosition))
            return false;
        Vector2 playerToBall = new Vector2(
            playerPosition.x - ballPosition.x,
            playerPosition.z - ballPosition.z);
        float myDistanceSquared = playerToBall.sqrMagnitude;

        // The queried agent must be an actual member of its declared team;
        // stale or foreign references must never win the nearest-player test.
        bool playerBelongsToTeam = false;

        // Goalkeepers hold their own tactical lane and must not prevent an
        // outfield player from being selected to contest a loose ball.
        foreach (Transform other in team)
        {
            if (other == p.transform)
            {
                playerBelongsToTeam = true;
                continue;
            }
            if (other == null || !other.gameObject.activeInHierarchy) continue;
            FootballerAgent otherAgent = other.GetComponent<FootballerAgent>();
            if (otherAgent == null || otherAgent.match != this ||
                !otherAgent.isActiveAndEnabled || otherAgent.home != p.home ||
                otherAgent.IsSentOff || otherAgent.IsRecoveringBalance ||
                otherAgent.IsGoalkeeper || IsOffsideCandidate(otherAgent)) continue;

            Vector3 otherPosition = other.position;
            if (!IsFiniteVector(otherPosition)) continue;
            float dx = otherPosition.x - ballPosition.x;
            float dz = otherPosition.z - ballPosition.z;
            float otherDistanceSquared = dx * dx + dz * dz;
            if (otherDistanceSquared + 0.10f < myDistanceSquared)
                return false;
        }
        return playerBelongsToTeam;
    }
    static int IncrementMatchScore(int currentScore)
    {
        if (currentScore < 0)
            return 0;
        return currentScore == int.MaxValue ? int.MaxValue : currentScore + 1;
    }

    public bool IsHomeScoringAtLeftGoal => teamsSwitchedEnds;

    public void GoalAtGoalLine(bool isLeftGoal)
    {
        Goal(isLeftGoal == teamsSwitchedEnds);
    }

    public void Goal(bool homeScored)
    {
        if (matchEnded || halfTimeActive || restartDelay > 0f) return;
        if (advantageActive)
        {
            if (homeScored != advantageTeamHome)
            {
                EndAdvantage(false);
                return;
            }
            advantageActive = false;
            advantageTeamTouched = false;
            advantageOpponentTouched = false;
            ShowRefereeStatus("ADVANTAGE - GOAL", 2f);
        }
        ClearOffsideState();
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);
        CancelPendingGoalkeeperContact(pendingBallContactOwner);
        if (pendingBallContactOwner != null)
        {
            // A queued animation event must not kick the reset ball during
            // the goal celebration or leak into the next kickoff.
            FootballerAgent pendingContactOwner = pendingBallContactOwner;
            pendingBallContactOwner = null;
            pendingContactOwner.CancelPendingBallContactFromMatch();
        }

        if (homeScored) homeScore = IncrementMatchScore(homeScore);
        else awayScore = IncrementMatchScore(awayScore);
        // The home side is the user's career team. Opponent goals update
        // the match score only and must not inflate the user's career totals.
        // The team that conceded restarts play.
        kickoffTeamHome = !homeScored;
        if (homeScored)
        {
            ResolvePendingShotAsGoal();
            CareerProgression.RegisterGoal();
            // A player may be switched out after the shot but before the ball
            // crosses the line. Credit the tracked shooter by stable identity,
            // not by whichever teammate happens to be controlled at goal time.
            RecordGoalForTrackedPlayer(lastBallTouchPlayer);
        }
        else
            pendingShotPlayerId = null;

        // Trigger only real celebration clips present in the imported GLB.
        Transform[] celebratingTeam = homeScored ? home : away;
        if (celebratingTeam != null)
        {
            for (int i = 0; i < celebratingTeam.Length; i++)
            {
                Transform player = celebratingTeam[i];
                if (player == null) continue;

                FootballerAgent celebrant = player.GetComponent<FootballerAgent>();
                // A goal celebration is a gameplay animation event too: never
                // trigger it on a disabled, inactive, or dismissed participant.
                if (celebrant == null || !celebrant.isActiveAndEnabled ||
                    !celebrant.gameObject.activeInHierarchy || celebrant.IsSentOff)
                    continue;
                FootballerAnimationDriver animation = player.GetComponent<FootballerAnimationDriver>();
                if (animation == null)
                    animation = player.GetComponentInChildren<FootballerAnimationDriver>(true);

                if (animation != null)
                    animation.PlayAction(i % 4 == 0 ? "Clap" : "Cheer");
            }
        }

        if (ball)
        {
            // Keep the ball fully frozen throughout the post-goal pause;
            // otherwise gravity and player collisions can move it before kickoff.
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            ball.useGravity = false;
            ball.detectCollisions = false;
            ball.isKinematic = true;
            ball.position = new Vector3(0f, .35f, 0f);
        }
        restartDelay = 2.5f;
        if (scoreText) scoreText.text = $"GOAL!   {homeScore} - {awayScore}";
    }
    void ResetForKickoff()
    {
        // A new phase of play must never inherit held virtual movement from
        // the previous phase, including after a goal or half restart.
        ClearVirtualMovementInput();
        ClearOffsideState();
        advantageActive = false;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        setPieceIsIndirectFreeKick = false;
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);
        CancelPendingGoalkeeperContact(pendingBallContactOwner);
        CancelGoalkeeperBallHold(false);
        if (pendingBallContactOwner != null)
        {
            FootballerAgent owner = pendingBallContactOwner;
            pendingBallContactOwner = null;
            owner.CancelPendingBallContactFromMatch();
        }
        if (ball)
        {
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            ball.position = new Vector3(0f, .35f, 0f);
            ball.isKinematic = false;
            ball.detectCollisions = true;
            ball.useGravity = true;
        }

        // A goal ends the previous phase of play: restore every player to the
        // original formation before placing the two kickoff players around the ball.
        if (home != null)
        {
            foreach (Transform player in home)
            {
                if (player == null) continue;
                FootballerAgent agent = player.GetComponent<FootballerAgent>();
                if (player.gameObject.activeInHierarchy &&
                    agent != null && agent.isActiveAndEnabled && !agent.IsSentOff &&
                    agent.home)
                    agent.ResetToFormation();
            }
        }
        if (away != null)
        {
            foreach (Transform player in away)
            {
                if (player == null) continue;
                FootballerAgent agent = player.GetComponent<FootballerAgent>();
                if (player.gameObject.activeInHierarchy &&
                    agent != null && agent.isActiveAndEnabled && !agent.IsSentOff &&
                    !agent.home)
                    agent.ResetToFormation();
            }
        }

        PositionKickoffPlayers();
        SelectNearestHomeOutfieldPlayer();
    }

    void RecoverInvalidBallState()
    {
        if (ball == null)
            return;

        bool invalidPosition = !IsFiniteVector(ball.position);
        bool invalidVelocity = !IsFiniteVector(ball.velocity);
        bool invalidAngularVelocity = !IsFiniteVector(ball.angularVelocity);
        if (!invalidPosition && !invalidVelocity && !invalidAngularVelocity)
            return;

        // Recover the ball at its last known valid position instead of allowing
        // NaN/Infinity to spread through AI movement, goal sensors and restarts.
        if (invalidPosition)
        {
            Vector3 safePosition = hasPreviousBallPosition &&
                IsFiniteVector(previousBallPosition)
                ? previousBallPosition : new Vector3(0f, 0.35f, 0f);
            ball.position = safePosition;
        }
        if (invalidVelocity)
            ball.velocity = Vector3.zero;
        if (invalidAngularVelocity)
            ball.angularVelocity = Vector3.zero;

        // Retire animation callbacks calculated from the corrupted physics
        // snapshot; they must not apply a stale impulse after recovery.
        if (pendingGoalkeeperContact)
            ClearPendingGoalkeeperContactState();
        else if (pendingBallContactOwner != null)
        {
            FootballerAgent owner = pendingBallContactOwner;
            pendingBallContactOwner = null;
            owner.CancelPendingBallContactFromMatch();
        }
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);

        previousBallPosition = ball.position;
        hasPreviousBallPosition = IsFiniteVector(previousBallPosition);
        Debug.LogWarning("[Be A Legend] Invalid ball physics state was recovered; pending animation contacts were cancelled.", this);
    }

    void DetectBallOutOfPlay()
    {
        if (ball == null || ball.isKinematic || matchEnded)
            return;
        Vector3 position = ball.position;
        if (!IsFiniteVector(position) ||
            (hasPreviousBallPosition && !IsFiniteVector(previousBallPosition)))
            return;
        bool crossedTouchline = Mathf.Abs(position.z) > 34.18f;
        bool crossedGoalLine = Mathf.Abs(position.x) > 52.68f;
        if (crossedTouchline && crossedGoalLine && hasPreviousBallPosition)
        {
            float touchBoundary = Mathf.Sign(position.z) * 34.18f;
            float goalBoundary = Mathf.Sign(position.x) * 52.68f;
            float touchFraction = BoundaryCrossingFraction(
                previousBallPosition.z, position.z, touchBoundary);
            float goalFraction = BoundaryCrossingFraction(
                previousBallPosition.x, position.x, goalBoundary);
            // At a diagonal corner crossing, award the restart from the boundary
            // the ball crossed first rather than always preferring the sideline.
            if (goalFraction < touchFraction)
                crossedTouchline = false;
            else
                crossedGoalLine = false;
        }

        // Place restarts at the actual first boundary-crossing point, not
        // at the ball's later overshot position. This matters at high speed and
        // especially when the ball exits near a corner.
        Vector3 crossingPosition = position;
        if (hasPreviousBallPosition)
        {
            if (crossedTouchline)
            {
                float touchBoundary = Mathf.Sign(position.z) * 34.18f;
                float fraction = BoundaryCrossingFraction(
                    previousBallPosition.z, position.z, touchBoundary);
                crossingPosition.x = Mathf.Lerp(
                    previousBallPosition.x, position.x, fraction);
            }
            else if (crossedGoalLine)
            {
                float goalBoundary = Mathf.Sign(position.x) * 52.68f;
                float fraction = BoundaryCrossingFraction(
                    previousBallPosition.x, position.x, goalBoundary);
                crossingPosition.z = Mathf.Lerp(
                    previousBallPosition.z, position.z, fraction);
            }
        }

        if (crossedTouchline)
        {
            int side = position.z >= 0f ? 1 : -1;
            bool awardedHome = !lastTouchHome;
            BeginSetPiece(SetPieceKind.ThrowIn, awardedHome,
                new Vector3(Mathf.Clamp(crossingPosition.x, -50.9f, 50.9f), 0.22f, side * 34.02f),
                side, 0);
            return;
        }

        int cornerSide = crossingPosition.z >= 0f ? 1 : -1;
        if (position.x > 52.68f)
        {
            // The right goal belongs to AWAY in the first half and HOME
            // after the teams switch ends at halftime.
            bool rightDefendingHome = teamsSwitchedEnds;
            if (lastTouchHome != rightDefendingHome)
                BeginSetPiece(SetPieceKind.GoalKick, rightDefendingHome,
                    new Vector3(47.1f, 0.22f, 0f), 0, 1);
            else
                BeginSetPiece(SetPieceKind.Corner, !rightDefendingHome,
                    new Vector3(52.25f, 0.22f, cornerSide * 33.78f), cornerSide, 1);
        }
        else if (position.x < -52.68f)
        {
            // The left goal belongs to HOME in the first half and AWAY
            // after the teams switch ends at halftime.
            bool leftDefendingHome = !teamsSwitchedEnds;
            if (lastTouchHome != leftDefendingHome)
                BeginSetPiece(SetPieceKind.GoalKick, leftDefendingHome,
                    new Vector3(-47.1f, 0.22f, 0f), 0, -1);
            else
                BeginSetPiece(SetPieceKind.Corner, !leftDefendingHome,
                    new Vector3(-52.25f, 0.22f, cornerSide * 33.78f), cornerSide, -1);
        }
    }

    static float BoundaryCrossingFraction(float previous, float current, float boundary)
    {
        if (float.IsNaN(previous) || float.IsNaN(current) || float.IsNaN(boundary) ||
            float.IsInfinity(previous) || float.IsInfinity(current) ||
            float.IsInfinity(boundary))
            return 1f;
        float delta = current - previous;
        if (Mathf.Abs(delta) < 0.0001f)
            return 1f;
        return Mathf.Clamp01((boundary - previous) / delta);
    }



    void ClearOffsideState()
    {
        offsideCheckActive = false;
        offsideCandidates.Clear();
    }

    void MarkOffsideCandidates(FootballerAgent passer)
    {
        // A delayed pass callback from another match must not erase this
        // match's existing offside phase before its ownership is validated.
        if (passer == null || passer.match != this ||
            !IsCurrentMatchRosterPlayer(passer) || !passer.isActiveAndEnabled ||
            !passer.gameObject.activeInHierarchy || passer.IsSentOff)
            return;

        ClearOffsideState();
        if (ball == null ||
            float.IsNaN(ball.position.x) || float.IsInfinity(ball.position.x) ||
            float.IsNaN(passer.transform.position.x) || float.IsInfinity(passer.transform.position.x))
            return;
        if (setPieceActive &&
            (setPieceKind == SetPieceKind.ThrowIn ||
             setPieceKind == SetPieceKind.Corner ||
             setPieceKind == SetPieceKind.GoalKick))
            return;

        float attackSign = GetAttackDirection(passer.home);
        Transform[] defenders = passer.home ? away : home;
        Transform[] attackers = passer.home ? home : away;
        if (defenders == null || attackers == null) return;

        offsideDefenderProgressCache.Clear();
        List<float> defenderProgress = offsideDefenderProgressCache;
        foreach (Transform defender in defenders)
        {
            if (defender == null || !defender.gameObject.activeInHierarchy) continue;
            FootballerAgent defenderAgent = defender.GetComponent<FootballerAgent>();
            if (defenderAgent == null || defenderAgent.match != this ||
                !defenderAgent.isActiveAndEnabled || defenderAgent.IsSentOff ||
                defenderAgent.home == passer.home || !IsFiniteVector(defender.position)) continue;
            defenderProgress.Add(attackSign * defender.position.x);
        }
        if (defenderProgress.Count < 2) return;

        defenderProgress.Sort((left, right) => right.CompareTo(left));
        float offsideLine = Mathf.Max(defenderProgress[1], attackSign * ball.position.x);
        foreach (Transform attacker in attackers)
        {
            if (attacker == null || attacker == passer.transform ||
                !attacker.gameObject.activeInHierarchy) continue;
            FootballerAgent attackerAgent = attacker.GetComponent<FootballerAgent>();
            if (attackerAgent == null || attackerAgent.match != this ||
                !attackerAgent.isActiveAndEnabled || attackerAgent.IsSentOff ||
                attackerAgent.home != passer.home || !IsFiniteVector(attacker.position)) continue;
            float progress = attackSign * attacker.position.x;
            if (progress > 0.05f && progress > offsideLine + 0.05f)
                offsideCandidates.Add(attackerAgent);
        }

        if (offsideCandidates.Count > 0)
        {
            offsideCheckActive = true;
            offsideTeamHome = passer.home;
        }
    }

    public bool TryWhistleOffsideInvolvement(
        FootballerAgent player,
        float involvementRadius = 2.55f)
    {
        // Revalidate ownership at the whistle boundary as well as in the
        // candidate query; delayed callbacks must never award this match's FK
        // for a player belonging to another MatchRuntime.
        if (player == null || player.match != this ||
            !IsOffsideCandidate(player) || ball == null ||
            float.IsNaN(involvementRadius) || float.IsInfinity(involvementRadius) ||
            involvementRadius <= 0f)
            return false;
        Vector3 playerPosition = player.transform.position;
        Vector3 ballPosition = ball.position;
        if (!IsFiniteVector(playerPosition) || !IsFiniteVector(ballPosition) ||
            float.IsNaN(ballPosition.x) || float.IsNaN(ballPosition.z) ||
            float.IsInfinity(ballPosition.x) || float.IsInfinity(ballPosition.z))
            return false;
        Vector3 horizontalToBall = playerPosition - ballPosition;
        horizontalToBall.y = 0f;
        if (horizontalToBall.magnitude > involvementRadius)
            return false;

        bool offendingTeamHome = offsideTeamHome;
        Vector3 offenceSpot = player.transform.position;
        offenceSpot.y = 0.22f;
        offenceSpot.x = Mathf.Clamp(offenceSpot.x, -49.8f, 49.8f);
        offenceSpot.z = Mathf.Clamp(offenceSpot.z, -32.8f, 32.8f);
        ClearOffsideState();

        bool awardedHome = !offendingTeamHome;
        int attackSign = Mathf.RoundToInt(GetAttackDirection(awardedHome));
        ShowRefereeStatus("OFFSIDE - " + (offendingTeamHome ? "HOME" : "AWAY"), 2.7f);
        Debug.Log("[Be A Legend] Offside offence by " +
            (offendingTeamHome ? "Home" : "Away") + " #" + player.number +
            "; indirect free kick awarded to the opponents.", player);
        BeginSetPiece(SetPieceKind.FreeKick, awardedHome, offenceSpot, 0, attackSign, true);
        return true;
    }

    bool ShouldPlayAdvantage(FootballerAgent fouledPlayer)
    {
        if (fouledPlayer == null || fouledPlayer.match != this ||
            !IsCurrentMatchRosterPlayer(fouledPlayer) || ball == null ||
            !IsFiniteVector(fouledPlayer.transform.position) || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(ball.velocity) || ball.position.y > 2.8f)
            return false;
        Vector3 carrierToBall = ball.position - fouledPlayer.transform.position;
        carrierToBall.y = 0f;
        if (carrierToBall.magnitude > 2.5f)
            return false;
        float attackSign = GetAttackDirection(fouledPlayer.home);
        float forwardSpeed = ball.velocity.x * attackSign;
        return forwardSpeed > -1.25f || ball.velocity.sqrMagnitude < 4f;
    }

    void BeginAdvantage(bool awardedHome, Vector3 foulPosition, string disciplinaryNotice = "")
    {
        if (matchEnded || setPieceActive || !IsFiniteVector(foulPosition)) return;
        advantageActive = true;
        advantageTeamHome = awardedHome;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        advantageFoulPosition = foulPosition;
        advantageExpiresAt = Time.time + 1.85f;
        string message = "ADVANTAGE - " + (awardedHome ? "HOME" : "AWAY");
        if (!string.IsNullOrEmpty(disciplinaryNotice))
            message += "  |  " + disciplinaryNotice;
        ShowRefereeStatus(message, 2.8f);
        Debug.Log("[Be A Legend] Advantage is being played for " +
            (awardedHome ? "Home" : "Away") + ".");
    }

    bool IsTeamClosestToBall(bool teamHome)
    {
        if (ball == null || !IsFiniteVector(ball.position)) return false;
        Transform[] ownTeam = teamHome ? home : away;
        Transform[] opponents = teamHome ? away : home;
        Vector2 ballPosition = new Vector2(ball.position.x, ball.position.z);
        float ownDistance = float.MaxValue;
        float opponentDistance = float.MaxValue;
        if (ownTeam != null)
        {
            foreach (Transform member in ownTeam)
            {
                if (member == null || !member.gameObject.activeInHierarchy ||
                    !IsFiniteVector(member.position)) continue;
                FootballerAgent agent = member.GetComponent<FootballerAgent>();
                // Advantage belongs to an active participant actually registered
                // on the awarded side; ball height must not distort ground proximity.
                if (agent == null || agent.match != this ||
                    !agent.isActiveAndEnabled || agent.IsSentOff ||
                    agent.IsRecoveringBalance || agent.home != teamHome)
                    continue;
                Vector2 playerPosition = new Vector2(member.position.x, member.position.z);
                ownDistance = Mathf.Min(ownDistance, Vector2.Distance(playerPosition, ballPosition));
            }
        }
        if (opponents != null)
        {
            foreach (Transform member in opponents)
            {
                if (member == null || !member.gameObject.activeInHierarchy ||
                    !IsFiniteVector(member.position)) continue;
                FootballerAgent agent = member.GetComponent<FootballerAgent>();
                if (agent == null || agent.match != this ||
                    !agent.isActiveAndEnabled || agent.IsSentOff ||
                    agent.IsRecoveringBalance || agent.home == teamHome)
                    continue;
                Vector2 playerPosition = new Vector2(member.position.x, member.position.z);
                opponentDistance = Mathf.Min(opponentDistance, Vector2.Distance(playerPosition, ballPosition));
            }
        }
        return ownDistance < 2.9f && ownDistance <= opponentDistance + 0.65f;
    }

    void UpdateAdvantage()
    {
        if (!advantageActive) return;
        if (advantageOpponentTouched)
        {
            EndAdvantage(false);
            return;
        }
        if (Time.time < advantageExpiresAt) return;
        EndAdvantage(advantageTeamTouched || IsTeamClosestToBall(advantageTeamHome));
    }

    void EndAdvantage(bool advantagePlayed)
    {
        if (!advantageActive) return;
        bool awardedHome = advantageTeamHome;
        Vector3 foulPosition = advantageFoulPosition;
        advantageActive = false;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        if (advantagePlayed)
        {
            ShowRefereeStatus("ADVANTAGE PLAYED", 1.8f);
            Debug.Log("[Be A Legend] Advantage was retained; play continues.");
            return;
        }
        ShowRefereeStatus("FOUL - FREE KICK", 2.2f);
        BeginSetPiece(SetPieceKind.FreeKick, awardedHome, foulPosition, 0,
            awardedHome ? 1 : -1);
    }

    bool IsDenialOfObviousGoalScoringOpportunity(FootballerAgent offender, Transform attacker)
    {
        if (offender == null || offender.match != this ||
            !IsCurrentMatchRosterPlayer(offender) ||
            !offender.isActiveAndEnabled || !offender.gameObject.activeInHierarchy ||
            offender.IsSentOff || offender.IsRecoveringBalance ||
            attacker == null || !attacker.gameObject.activeInHierarchy ||
            !IsFiniteVector(offender.transform.position) ||
            !IsFiniteVector(attacker.position)) return false;
        FootballerAgent attackerAgent = attacker.GetComponent<FootballerAgent>();
        if (attackerAgent == null || attackerAgent.match != this ||
            !IsCurrentMatchRosterPlayer(attackerAgent) ||
            !attackerAgent.isActiveAndEnabled || attackerAgent.IsSentOff ||
            attackerAgent.IsRecoveringBalance || attackerAgent.home == offender.home)
            return false;
        float attackSign = GetAttackDirection(attackerAgent.home);
        float goalDistance = 52.5f - attackSign * attacker.position.x;
        if (goalDistance < 0f || goalDistance > 22f || Mathf.Abs(attacker.position.z) > 19f)
            return false;

        Transform[] defendingTeam = offender.home ? home : away;
        if (defendingTeam == null) return false;
        float attackerProgress = attackSign * attacker.position.x;
        int coveringOutfieldDefenders = 0;
        foreach (Transform defender in defendingTeam)
        {
            if (defender == null || defender == offender.transform ||
                !defender.gameObject.activeInHierarchy) continue;
            FootballerAgent defenderAgent = defender.GetComponent<FootballerAgent>();
            // Only an available, active outfield defender from this match can
            // count as covering the attacker. A recovering player cannot cover
            // the lane, and a stale roster object must not suppress a DOGSO red.
            if (defenderAgent == null || defenderAgent.match != this ||
                !IsCurrentMatchRosterPlayer(defenderAgent) ||
                !defenderAgent.isActiveAndEnabled || defenderAgent.IsSentOff ||
                defenderAgent.IsRecoveringBalance || defenderAgent.home != offender.home ||
                !IsFiniteVector(defender.position))
                continue;
            float defenderProgress = attackSign * defender.position.x;
            if (defenderProgress > attackerProgress + 0.6f &&
                defenderProgress < 52f &&
                Mathf.Abs(defender.position.z - attacker.position.z) < 10f)
                coveringOutfieldDefenders++;
        }
        return coveringOutfieldDefenders == 0;
    }

    void IssueDisciplinaryCard(FootballerAgent offender, bool straightRed, string reason)
    {
        if (offender == null || offender.match != this ||
            !IsCurrentMatchRosterPlayer(offender) || !offender.isActiveAndEnabled ||
            !offender.gameObject.activeInHierarchy || offender.IsSentOff ||
            sentOffPlayers.Contains(offender))
            return;
        int previousYellows = GetYellowCardCount(offender);
        bool dismissed = straightRed || previousYellows >= 1;
        if (dismissed)
        {
            // A second caution is still a yellow-card event; retain the full
            // count before dismissing the player. A straight red adds no yellow.
            if (!straightRed)
                yellowCards[offender] = previousYellows + 1;
            // Capture ownership before SendOff: eligibility correctly rejects
            // dismissed players, so querying IsControlled afterwards is false.
            bool offenderWasControlled = offender.home && IsControlled(offender);
            sentOffPlayers.Add(offender);
            // A dismissed player must not remain in a previously captured
            // offside snapshot after leaving active play.
            offsideCandidates.Remove(offender);
            if (offsideCandidates.Count == 0)
                ClearOffsideState();
            offender.SendOff();
            // Select a replacement controller first so the user's newly
            // controlled player is not reassigned during the tactical reshuffle.
            if (offenderWasControlled)
                SelectNearestHomeOutfieldPlayer();
            RebalanceTeamAfterDismissal(offender);

            string cardText = straightRed ? "RED CARD" : "SECOND YELLOW / RED CARD";
            ShowRefereeStatus(cardText + " - " +
                (offender.home ? "HOME" : "AWAY") + " #" + offender.number, 3.5f);
            Debug.Log("[Be A Legend] " + cardText + " for " +
                (offender.home ? "Home" : "Away") + " #" + offender.number +
                ". Reason: " + reason, offender);
            CheckMinimumPlayersAfterDismissal();
            return;
        }
        yellowCards[offender] = previousYellows + 1;
        ShowRefereeStatus("YELLOW CARD - " +
            (offender.home ? "HOME" : "AWAY") + " #" + offender.number, 3.1f);
        Debug.Log("[Be A Legend] Yellow card for " +
            (offender.home ? "Home" : "Away") + " #" + offender.number +
            ". Reason: " + reason, offender);
    }

    public bool TryAwardFoul(
        FootballerAgent tackler,
        Transform carrier,
        Vector3 tackleDirection,
        bool cleanWin)
    {
        Vector3 approximateFoot = tackler != null
            ? tackler.transform.position + tackler.transform.forward * 0.65f
            : Vector3.zero;
        return TryAwardFoul(tackler, carrier, tackleDirection, cleanWin,
            approximateFoot, false);
    }

    public bool TryAwardFoul(
        FootballerAgent tackler,
        Transform carrier,
        Vector3 tackleDirection,
        bool cleanWin,
        Vector3 contactPoint,
        bool hasContactFoot)
    {
        // A delayed tackle callback must not award a foul or card after
        // either participant has left active play.
        if (tackler == null || tackler.match != this ||
            !IsCurrentMatchRosterPlayer(tackler) ||
            float.IsNaN(tackleDirection.x) || float.IsNaN(tackleDirection.y) ||
            float.IsNaN(tackleDirection.z) || float.IsInfinity(tackleDirection.x) ||
            float.IsInfinity(tackleDirection.y) || float.IsInfinity(tackleDirection.z) ||
            (hasContactFoot && (float.IsNaN(contactPoint.x) || float.IsNaN(contactPoint.y) ||
                float.IsNaN(contactPoint.z) || float.IsInfinity(contactPoint.x) ||
                float.IsInfinity(contactPoint.y) || float.IsInfinity(contactPoint.z))) ||
            !tackler.isActiveAndEnabled || !tackler.gameObject.activeInHierarchy ||
            tackler.IsSentOff || tackler.IsRecoveringBalance ||
            carrier == null || !carrier.gameObject.activeInHierarchy ||
            !IsFiniteVector(tackler.transform.position) || !IsFiniteVector(carrier.position) ||
            ball == null || setPieceActive || matchEnded)
            return false;
        FootballerAgent fouledPlayer = carrier.GetComponent<FootballerAgent>();
        if (fouledPlayer == null || !IsEligibleRestartPlayer(fouledPlayer) ||
            fouledPlayer.home == tackler.home)
            return false;

        Vector3 carrierToTackler = tackler.transform.position - carrier.position;
        carrierToTackler.y = 0f;
        float bodyDistance = carrierToTackler.magnitude;
        if (bodyDistance > 1.35f || bodyDistance < 0.01f)
            return false;

        Vector3 targetForward = carrier.forward;
        targetForward.y = 0f;
        if (targetForward.sqrMagnitude < 0.01f)
            return false;
        targetForward.Normalize();
        Vector3 fromCarrierToDefender = carrierToTackler / bodyDistance;
        float behindDot = Vector3.Dot(targetForward, fromCarrierToDefender);

        Vector3 carrierBall = carrier.position - ball.position;
        carrierBall.y = 0f;
        Vector3 footToBall = contactPoint - ball.position;
        footToBall.y = 0f;
        float ballContactDistance = footToBall.magnitude;
        float clearBallTouchRadius = hasContactFoot ? 0.55f : 0.65f;
        bool playedBallFirst = ballContactDistance <= clearBallTouchRadius ||
            ballContactDistance + 0.15f < carrierBall.magnitude;

        bool cleanChallengeConfirmed = cleanWin && playedBallFirst;
        bool recklessRearChallenge = behindDot < -0.12f && bodyDistance <= 1.35f;
        bool dangerousContact = bodyDistance <= 0.78f;
        if (playedBallFirst || cleanChallengeConfirmed ||
            (!recklessRearChallenge && !dangerousContact))
            return false;

        Vector3 foulPosition = ball.position;
        foulPosition.y = 0.22f;
        foulPosition.x = Mathf.Clamp(foulPosition.x, -49.8f, 49.8f);
        foulPosition.z = Mathf.Clamp(foulPosition.z, -32.8f, 32.8f);
        int attackSign = -Mathf.RoundToInt(GetAttackDirection(tackler.home));
        bool dogso = IsDenialOfObviousGoalScoringOpportunity(tackler, carrier);
        bool excessiveForce = bodyDistance <= 0.48f && behindDot < -0.78f;
        bool directRed = dogso || excessiveForce;
        IssueDisciplinaryCard(tackler, directRed,
            dogso ? "denial of an obvious goal-scoring opportunity" :
            excessiveForce ? "excessive force from behind" : "reckless slide tackle");

        // A dismissal can end the match when it leaves a team below seven.
        // Do not continue into advantage/free-kick setup after full time.
        if (matchEnded)
            return true;

        if (fouledPlayer != null)
            fouledPlayer.ApplyDuelContact(-tackleDirection, 0.78f);

        Debug.Log("[Be A Legend] Foul awarded for a reckless slide challenge. Free kick to " +
            (tackler.home ? "Away" : "Home") + ".", tackler);
        bool awardedHome = !tackler.home;
        // A straight red remains a straight-red notice even if the player
        // already had a yellow; only dismissal caused by a second yellow uses
        // the combined second-yellow/red wording.
        string cardNotice = directRed ? "RED CARD"
            : tackler.IsSentOff ? "SECOND YELLOW / RED"
            : (GetYellowCardCount(tackler) > 0 ? "YELLOW CARD" : "");
        if (!string.IsNullOrEmpty(cardNotice))
            cardNotice += " - " + (tackler.home ? "HOME" : "AWAY") + " #" + tackler.number;
        if (ShouldPlayAdvantage(fouledPlayer))
            BeginAdvantage(awardedHome, foulPosition, cardNotice);
        else
            BeginSetPiece(SetPieceKind.FreeKick, awardedHome, foulPosition, 0, attackSign);
        return true;
    }

    void PositionFreeKickWall(Vector3 ballPosition, bool defendingHome, int attackSign)
    {
        Transform[] defenders = defendingHome ? home : away;
        if (defenders == null)
            return;

        Vector3 goalDirection = new Vector3(attackSign, 0f, 0f);
        Vector3 lateral = new Vector3(0f, 0f, 1f);
        Vector3 wallCenter = ballPosition + goalDirection * 9.2f;
        // On very close free kicks the defensive line stays on the pitch-side
        // goal line instead of being pushed beyond the end line.
        wallCenter.x = Mathf.Clamp(wallCenter.x, -52.25f, 52.25f);
        // Keep the entire four-player wall inside the touchlines so edge
        // clamping cannot collapse two different slots onto the same point.
        wallCenter.z = Mathf.Clamp(wallCenter.z, -31.35f, 31.35f);
        wallCenter.y = 0.9f;
        float[] offsets = FreeKickWallOffsets;
        HashSet<Transform> chosenPlayers = freeKickWallChosenPlayers;
        chosenPlayers.Clear();

        for (int wallIndex = 0; wallIndex < offsets.Length; wallIndex++)
        {
            int bestIndex = -1;
            float bestDistance = float.MaxValue;
            for (int i = 0; i < defenders.Length; i++)
            {
                Transform defender = defenders[i];
                if (defender == null || chosenPlayers.Contains(defender) ||
                    !defender.gameObject.activeInHierarchy)
                    continue;
                FootballerAgent candidate = defender.GetComponent<FootballerAgent>();
                if (!IsEligibleRestartPlayer(candidate) || candidate.home != defendingHome ||
                    candidate.IsGoalkeeper || !IsFiniteVector(defender.position))
                    continue;
                Vector2 defenderGroundPosition = new Vector2(defender.position.x, defender.position.z);
                Vector2 wallGroundPosition = new Vector2(wallCenter.x, wallCenter.z);
                float distance = (defenderGroundPosition - wallGroundPosition).sqrMagnitude;
                if (distance < bestDistance)
                {
                    bestDistance = distance;
                    bestIndex = i;
                }
            }
            if (bestIndex < 0)
                break;

            Transform wallPlayer = defenders[bestIndex];
            chosenPlayers.Add(wallPlayer);
            wallPlayer.position = wallCenter + lateral * offsets[wallIndex];
            wallPlayer.position = new Vector3(
                wallPlayer.position.x, 0.9f, wallPlayer.position.z);
            wallPlayer.rotation = Quaternion.LookRotation(-goalDirection, Vector3.up);
        }
    }

    void BeginSetPiece(
        SetPieceKind kind,
        bool awardedHome,
        Vector3 ballPosition,
        int sideSign,
        int goalSign,
        bool indirectFreeKick = false)
    {
        if (setPieceActive || matchEnded || ball == null ||
            kind == SetPieceKind.None || !System.Enum.IsDefined(typeof(SetPieceKind), kind) ||
            (sideSign != -1 && sideSign != 0 && sideSign != 1) ||
            (goalSign != -1 && goalSign != 0 && goalSign != 1) ||
            float.IsNaN(ballPosition.x) || float.IsNaN(ballPosition.y) || float.IsNaN(ballPosition.z) ||
            float.IsInfinity(ballPosition.x) || float.IsInfinity(ballPosition.y) ||
            float.IsInfinity(ballPosition.z)) return;
        ClearOffsideState();
        advantageActive = false;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);
        CancelPendingGoalkeeperContact(pendingBallContactOwner);
        CancelGoalkeeperBallHold(false);
        if (pendingBallContactOwner != null)
        {
            FootballerAgent owner = pendingBallContactOwner;
            pendingBallContactOwner = null;
            owner.CancelPendingBallContactFromMatch();
        }

        // A pass ending out of play or in a whistle cannot be credited by the
        // restart taker's touch; close its pending outcome before the restart.
        if (!string.IsNullOrWhiteSpace(pendingPassPlayerId))
        {
            CareerMatchPlayerStats pendingPassStats =
                FindTrackedPlayerStats(pendingPassPlayerId);
            if (pendingPassStats != null)
                pendingPassStats.failedPasses = pendingPassStats.failedPasses == int.MaxValue
                    ? int.MaxValue : pendingPassStats.failedPasses + 1;
            pendingPassPlayerId = null;
        }
        pendingShotPlayerId = null;
        setPieceKind = kind;
        setPieceActive = true;
        setPieceTeamHome = awardedHome;
        setPieceIsIndirectFreeKick = kind == SetPieceKind.FreeKick && indirectFreeKick;
        setPieceSideSign = sideSign;
        setPieceGoalSign = goalSign;
        setPieceReadyAt = Time.time + 3f;
        ClearVirtualMovementInput();

        ball.velocity = Vector3.zero;
        ball.angularVelocity = Vector3.zero;
        ball.useGravity = false;
        ball.detectCollisions = false;
        ball.isKinematic = true;
        ball.position = ballPosition;

        Transform[] team = awardedHome ? home : away;
        setPieceTaker = FindSetPieceTaker(team, ballPosition, kind == SetPieceKind.GoalKick, awardedHome);
        if (setPieceTaker == null)
        {
            Debug.LogError("[Be A Legend] " + kind + " restart cancelled because no eligible taker was available.");
            setPieceActive = false;
            setPieceKind = SetPieceKind.None;
            setPieceIsIndirectFreeKick = false;
            setPieceReadyAt = 0f;
            ball.isKinematic = false;
            ball.detectCollisions = true;
            ball.useGravity = true;
            if (broadcastCamera != null)
                broadcastCamera.ReturnToBallView(ball.transform);
            return;
        }

        if (!IsFiniteVector(setPieceTaker.transform.position) ||
            !IsFiniteVector(setPieceTaker.transform.forward))
        {
            Debug.LogWarning("[Be A Legend] Set piece cancelled because its assigned taker has invalid transform data.", setPieceTaker);
            setPieceActive = false;
            setPieceKind = SetPieceKind.None;
            setPieceIsIndirectFreeKick = false;
            setPieceTaker = null;
            setPieceReadyAt = 0f;
            ball.isKinematic = false;
            ball.detectCollisions = true;
            ball.useGravity = true;
            if (broadcastCamera != null)
                broadcastCamera.ReturnToBallView(ball.transform);
            return;
        }

        Vector3 takerPosition;
        Vector3 facing;
        if (kind == SetPieceKind.ThrowIn)
        {
            takerPosition = new Vector3(ballPosition.x, 0.9f, sideSign * 34.58f);
            facing = new Vector3(0f, 0f, -sideSign);
        }
        else if (kind == SetPieceKind.Corner)
        {
            // Stand just beyond both boundary lines, behind the ball, and face
            // diagonally into the pitch as a real corner taker would.
            takerPosition = new Vector3(goalSign * 52.95f, 0.9f, sideSign * 34.65f);
            facing = new Vector3(-goalSign * 0.55f, 0f, -sideSign * 0.84f).normalized;
        }
        else if (kind == SetPieceKind.FreeKick)
        {
            Vector3 directionToGoal = new Vector3(goalSign, 0f, 0f);
            takerPosition = ballPosition - directionToGoal * 1.35f;
            takerPosition.y = 0.9f;
            facing = directionToGoal;
        }
        else
        {
            takerPosition = new Vector3(goalSign * 48.0f, 0.9f, 0f);
            facing = new Vector3(-goalSign, 0f, 0f);
        }

        setPieceTaker.transform.position = takerPosition;
        setPieceTaker.transform.rotation = Quaternion.LookRotation(facing, Vector3.up);
        if (awardedHome && home != null)
            for (int i = 0; i < home.Length; i++)
                if (home[i] == setPieceTaker.transform) { controlledIndex = i; break; }

        Vector3 behind = -facing;
        if (kind == SetPieceKind.FreeKick)
            PositionFreeKickWall(ballPosition, !awardedHome, goalSign);
        if (broadcastCamera != null)
            broadcastCamera.SetRestartView(ballPosition, behind.normalized * 9.5f + Vector3.up * 5.3f);

        Debug.Log("[Be A Legend] " + kind + " awarded to " +
            (awardedHome ? "Home" : "Away") + "; players wait 3 seconds before the restart.", setPieceTaker);
    }

    FootballerAgent FindSetPieceTaker(
        Transform[] team, Vector3 reference, bool goalkeeper, bool expectedHome)
    {
        if (team == null || !IsFiniteVector(reference)) return null;
        FootballerAgent best = null;
        float bestDistance = float.MaxValue;
        FootballerAgent outfieldGoalKickFallback = null;
        float fallbackDistance = float.MaxValue;
        for (int i = 0; i < team.Length; i++)
        {
            Transform candidate = team[i];
            if (candidate == null || !candidate.gameObject.activeInHierarchy ||
                !IsFiniteVector(candidate.position)) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            if (!IsEligibleRestartPlayer(agent) || agent.home != expectedHome) continue;
            if (goalkeeper && agent.IsGoalkeeper)
                return agent;

            if (agent.IsGoalkeeper) continue;
            Vector2 candidateGroundPosition = new Vector2(candidate.position.x, candidate.position.z);
            Vector2 referenceGroundPosition = new Vector2(reference.x, reference.z);
            float distance = (candidateGroundPosition - referenceGroundPosition).sqrMagnitude;
            if (goalkeeper)
            {
                // A goal kick remains playable after the goalkeeper is dismissed
                // or unavailable; prefer the keeper, otherwise use the nearest
                // eligible outfield teammate instead of cancelling the restart.
                if (distance < fallbackDistance)
                {
                    fallbackDistance = distance;
                    outfieldGoalKickFallback = agent;
                }
                continue;
            }
            if (distance < bestDistance) { bestDistance = distance; best = agent; }
        }
        return goalkeeper ? outfieldGoalKickFallback : best;
    }

    bool TryReassignSetPieceTaker()
    {
        if (!setPieceActive || ball == null || !IsFiniteVector(ball.position))
            return false;

        Transform[] team = setPieceTeamHome ? home : away;
        FootballerAgent replacement = FindSetPieceTaker(
            team, ball.position, setPieceKind == SetPieceKind.GoalKick, setPieceTeamHome);
        if (replacement == null)
            return false;

        Vector3 takerPosition;
        Vector3 facing;
        if (setPieceKind == SetPieceKind.ThrowIn)
        {
            takerPosition = new Vector3(ball.position.x, 0.9f, setPieceSideSign * 34.58f);
            facing = new Vector3(0f, 0f, -setPieceSideSign);
        }
        else if (setPieceKind == SetPieceKind.Corner)
        {
            takerPosition = new Vector3(
                setPieceGoalSign * 52.95f, 0.9f, setPieceSideSign * 34.65f);
            facing = new Vector3(
                -setPieceGoalSign * 0.55f, 0f, -setPieceSideSign * 0.84f).normalized;
        }
        else if (setPieceKind == SetPieceKind.FreeKick)
        {
            Vector3 directionToGoal = new Vector3(setPieceGoalSign, 0f, 0f);
            takerPosition = ball.position - directionToGoal * 1.35f;
            takerPosition.y = 0.9f;
            facing = directionToGoal;
        }
        else
        {
            takerPosition = new Vector3(setPieceGoalSign * 48.0f, 0.9f, 0f);
            facing = new Vector3(-setPieceGoalSign, 0f, 0f);
        }

        if (!IsFiniteVector(takerPosition) || !IsFiniteVector(facing) ||
            facing.sqrMagnitude < 0.001f)
            return false;
        setPieceTaker = replacement;
        replacement.transform.position = takerPosition;
        replacement.transform.rotation = Quaternion.LookRotation(facing, Vector3.up);
        if (setPieceTeamHome && home != null)
        {
            for (int i = 0; i < home.Length; i++)
                if (home[i] == replacement.transform)
                {
                    controlledIndex = i;
                    break;
                }
        }

        Debug.LogWarning("[Be A Legend] Set-piece taker was replaced with active " +
            (setPieceTeamHome ? "Home #" : "Away #") + replacement.number + ".");
        return true;
    }

    void UpdateSetPiece()
    {
        if (!setPieceActive || Time.time < setPieceReadyAt) return;
        if (ball == null || !IsFiniteVector(ball.position))
        {
            Debug.LogWarning("[Be A Legend] Set piece cancelled because the match ball is unavailable or has an invalid position.");
            CompleteSetPieceLaunch();
            return;
        }
        if (!IsEligibleRestartPlayer(setPieceTaker) ||
            setPieceTaker.home != setPieceTeamHome)
        {
            if (!TryReassignSetPieceTaker())
            {
                Debug.LogWarning("[Be A Legend] Set piece cancelled because no eligible replacement taker was available.");
                CompleteSetPieceLaunch();
                return;
            }
        }
        if (!setPieceTeamHome)
        {
            float attackingGoalX = GetAttackDirection(setPieceTeamHome) * 52.5f;
            bool directFreeKick = setPieceKind == SetPieceKind.FreeKick &&
                !setPieceIsIndirectFreeKick && ball != null &&
                Mathf.Abs(attackingGoalX - ball.position.x) <= 27f;
            TryExecuteSetPiece(setPieceTaker, directFreeKick);
        }
    }

    void TryExecuteSetPiece(FootballerAgent taker, bool directShot = false)
    {
        if (!setPieceActive || !IsEligibleRestartPlayer(taker) ||
            taker.match != this || taker != setPieceTaker ||
            taker.home != setPieceTeamHome || Time.time < setPieceReadyAt ||
            ball == null || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(ball.velocity) ||
            !IsFiniteVector(taker.transform.position) ||
            !IsFiniteVector(taker.transform.forward) || IsBallContactPending) return;

        float attack = GetAttackDirection(setPieceTeamHome);
        Vector3 impulse;
        if (setPieceKind == SetPieceKind.ThrowIn)
        {
            Vector3 direction = new Vector3(attack, 0f, -setPieceSideSign * 0.28f).normalized;
            taker.transform.rotation = Quaternion.LookRotation(direction, Vector3.up);
            impulse = direction * 8.1f + Vector3.up * 3.55f;
            if (TryPlayThrowInContactAction(taker, impulse)) return;
            LaunchThrowInBall(taker, impulse);
            return;
        }

        bool isFreeKick = setPieceKind == SetPieceKind.FreeKick;
        bool isShot = isFreeKick && directShot && !setPieceIsIndirectFreeKick;
        if (setPieceKind == SetPieceKind.Corner)
        {
            Vector3 direction = new Vector3(-setPieceGoalSign * 0.34f, 0f,
                -setPieceSideSign * 0.94f).normalized;
            taker.transform.rotation = Quaternion.LookRotation(direction, Vector3.up);
            impulse = direction * 10.8f + Vector3.up * 4.5f;
        }
        else if (isFreeKick)
        {
            Vector3 goal = new Vector3(attack * 52.5f, 0.15f, 0f);
            Vector3 goalDirection = goal - ball.position;
            goalDirection.y = 0f;
            if (goalDirection.sqrMagnitude < 0.01f)
                goalDirection = new Vector3(attack, 0f, 0f);
            goalDirection.Normalize();

            Vector3 direction = isShot ? goalDirection : PassDirection(taker.transform);
            direction.y = 0f;
            if (direction.sqrMagnitude < 0.01f)
                direction = goalDirection;
            direction.Normalize();

            taker.transform.rotation = Quaternion.LookRotation(direction, Vector3.up);
            impulse = isShot
                ? goalDirection * 24f + Vector3.up * 4.25f
                : direction * 10.8f + Vector3.up * 1.65f;
        }
        else
        {
            Vector3 direction = new Vector3(attack, 0f, 0.10f).normalized;
            taker.transform.rotation = Quaternion.LookRotation(direction, Vector3.up);
            impulse = direction * 15.2f + Vector3.up * 4.2f;
        }

        ball.isKinematic = false;
        ball.detectCollisions = true;
        ball.useGravity = true;
        PlayBallContactAction(taker, isShot ? "Shoot" : "Pass", impulse, isShot,
            setPieceTeamHome && IsControlled(taker), 1.15f);
        if (pendingBallContactOwner != taker) CompleteSetPieceLaunch();
    }

    bool TryPlayThrowInContactAction(FootballerAgent taker, Vector3 impulse)
    {
        if (!setPieceActive || setPieceKind != SetPieceKind.ThrowIn ||
            taker == null || taker != setPieceTaker || taker.match != this ||
            !IsEligibleRestartPlayer(taker) || taker.home != setPieceTeamHome ||
            ball == null || !IsFiniteVector(impulse) ||
            !IsFiniteVector(taker.transform.position) ||
            !IsFiniteVector(taker.transform.forward) || IsBallContactPending)
            return false;
        FootballerAnimationDriver animation = taker.GetComponent<FootballerAnimationDriver>();
        if (animation == null) animation = taker.GetComponentInChildren<FootballerAnimationDriver>(true);
        if (animation != null)
        {
            if (taker.QueuePendingThrowInContact(impulse, 1.2f))
            {
                taker.PrepareForBallAction(impulse);
                if (animation.TryPlayAction("ThrowIn"))
                {
                    pendingBallContactOwner = taker;
                    ball.isKinematic = true;
                    ball.detectCollisions = false;
                    ball.useGravity = false;
                    ball.position = taker.transform.position + Vector3.up * 1.78f +
                        taker.transform.forward * 0.38f;
                    ball.velocity = Vector3.zero;
                    ball.angularVelocity = Vector3.zero;
                    return true;
                }
                taker.CancelPendingBallContactFromMatch();
            }
        }
        Debug.LogWarning("[Be A Legend] Throw-in animation was unavailable; using the timed gameplay release.", taker);
        return false;
    }

    void LaunchThrowInBall(FootballerAgent taker, Vector3 impulse)
    {
        // The no-animation fallback is a separate ball-launch boundary; do not
        // assume the earlier TryExecuteSetPiece validation still owns this taker.
        if (!setPieceActive || ball == null || !IsEligibleRestartPlayer(taker) ||
            taker.match != this || taker != setPieceTaker ||
            taker.home != setPieceTeamHome || Time.time < setPieceReadyAt ||
            !IsFiniteVector(impulse) || IsBallContactPending) return;
        Vector3 launchPosition = taker.transform.position + Vector3.up * 2.05f + taker.transform.forward * 0.48f;
        if (!IsFiniteVector(launchPosition)) return;
        pendingBallContactOwner = null;
        ball.isKinematic = false;
        ball.detectCollisions = true;
        ball.useGravity = true;
        ball.position = launchPosition;
        RecordBallTouch(taker);
        ApplyBallImpulse(impulse, false, setPieceTeamHome && IsControlled(taker));
        CompleteSetPieceLaunch();
    }

    public void ResolveAnimationThrowInContact(FootballerAgent source, Vector3 impulse, bool timeoutFallback)
    {
        if (source == null || ball == null || !setPieceActive ||
            setPieceKind != SetPieceKind.ThrowIn || setPieceTaker != source ||
            source.home != setPieceTeamHome || pendingBallContactOwner != source) return;
        if (!IsFiniteVector(impulse) || !IsFiniteVector(ball.position) ||
            !IsFiniteVector(ball.velocity) || !IsFiniteVector(ball.angularVelocity))
        {
            pendingBallContactOwner = null;
            CompleteSetPieceLaunch();
            return;
        }
        pendingBallContactOwner = null;
        // If the thrower left play while the restart animation was pending,
        // cancel the restart cleanly instead of launching from a stale transform.
        // Revalidate the same restart eligibility used when choosing the taker.
        // A player can enter balance recovery or become detached from this match
        // after the throw animation was queued but before its contact event arrives.
        if (source.match != this || !IsEligibleRestartPlayer(source) ||
            !IsFiniteVector(source.transform.position) ||
            !IsFiniteVector(source.transform.forward))
        {
            CompleteSetPieceLaunch();
            return;
        }

        if (timeoutFallback)
            Debug.LogWarning("[Be A Legend] Throw-in used its range-checked timing fallback because the AnimationEvent did not arrive.", source);
        ball.isKinematic = false;
        ball.detectCollisions = true;
        ball.useGravity = true;
        Vector3 releasePosition = source.transform.position + Vector3.up * 2.05f + source.transform.forward * 0.48f;
        if (!IsFiniteVector(releasePosition))
        {
            CompleteSetPieceLaunch();
            return;
        }
        ball.position = releasePosition;
        RecordBallTouch(source);
        ApplyBallImpulse(impulse, false, setPieceTeamHome && IsControlled(source));
        CompleteSetPieceLaunch();
    }

    void ClearVirtualMovementInput()
    {
        mobileMove = Vector2.zero;
        sprintHeld = false;
        shieldHeld = false;
    }

    void CompleteSetPieceLaunch()
    {
        if (!setPieceActive) return;
        ClearVirtualMovementInput();
        setPieceActive = false;
        setPieceKind = SetPieceKind.None;
        setPieceIsIndirectFreeKick = false;
        setPieceTaker = null;
        setPieceReadyAt = 0f;
        if (ball != null)
        {
            ball.isKinematic = false;
            ball.detectCollisions = true;
            ball.useGravity = true;
        }
        if (broadcastCamera != null && ball != null)
            broadcastCamera.ReturnToBallView(ball.transform);
    }

    void FinishMatch()
    {
        if(matchEnded)return;
        // Full time is terminal: discard held mobile/keyboard action state immediately.
        ClearVirtualMovementInput();
        lastSprintUseTime = 0f;
        CancelPendingSlideTackleContact(pendingSlideTackleOwner);
        // Stop player-owned root movement and recovery timers before the match
        // update loop ends; this includes keepers already moving through a dive.
        if (home != null)
        {
            for (int i = 0; i < home.Length; i++)
            {
                FootballerAgent agent = home[i] != null ? home[i].GetComponent<FootballerAgent>() : null;
                if (agent != null)
                    agent.StopTransientMovementAtMatchEnd();
            }
        }
        if (away != null)
        {
            for (int i = 0; i < away.Length; i++)
            {
                FootballerAgent agent = away[i] != null ? away[i].GetComponent<FootballerAgent>() : null;
                if (agent != null)
                    agent.StopTransientMovementAtMatchEnd();
            }
        }
        FootballerAgent pendingContactOwner = pendingBallContactOwner;
        if (pendingGoalkeeperContact)
        {
            CancelPendingGoalkeeperContact(pendingContactOwner);
            // Clear the keeper's local animation queue synchronously as well;
            // its Update will stop running once the match has ended.
            if (pendingContactOwner != null)
                pendingContactOwner.CancelPendingBallContactFromMatch();
        }
        else if (pendingContactOwner != null)
        {
            // Full time stops MatchRuntime.Update immediately, so do not leave
            // a regular animation contact waiting for its event or timeout.
            pendingBallContactOwner = null;
            pendingContactOwner.CancelPendingBallContactFromMatch();
        }
        CancelGoalkeeperBallHold(false);
        // Full time may occur during a restart. Restore the ball's physics and
        // clear kickoff/set-piece ownership before the match stops updating.
        if (setPieceActive)
            CompleteSetPieceLaunch();
        kickoffPending = false;
        kickoffTaker = null;
        ClearOffsideState();
        advantageActive = false;
        advantageTeamTouched = false;
        advantageOpponentTouched = false;
        advantageExpiresAt = 0f;
        advantageFoulPosition = Vector3.zero;
        ClearVirtualMovementInput();
        restartDelay = 0f;
        nextTackleTime = 0f;
        nextDribbleTime = 0f;
        refereeStatusText = null;
        refereeStatusUntil = 0f;
        if (!string.IsNullOrWhiteSpace(pendingPassPlayerId))
        {
            CareerMatchPlayerStats pendingPassStats =
                FindTrackedPlayerStats(pendingPassPlayerId);
            if (pendingPassStats != null)
                pendingPassStats.failedPasses = pendingPassStats.failedPasses == int.MaxValue
                    ? int.MaxValue : pendingPassStats.failedPasses + 1;
            pendingPassPlayerId = null;
        }
        pendingShotPlayerId = null;
        matchEnded = true;
        if (string.IsNullOrWhiteSpace(CurrentMatchId))
            CurrentMatchId = System.Guid.NewGuid().ToString("N");
        CareerProgression.RegisterCompletedMatch(CurrentMatchId,
            CurrentMatchId, homeTeamName, awayTeamName, homeScore, awayScore);
        CareerProgression.RegisterMatchPlayerStats(CurrentMatchId, matchPlayerStats);
        if(scoreText)scoreText.text=$"FULL TIME   {homeScore} - {awayScore}";
        if (ball != null)
        {
            // Freeze the match ball at full time so gravity cannot keep moving
            // it (or pull the broadcast camera) after gameplay has stopped.
            ball.velocity = Vector3.zero;
            ball.angularVelocity = Vector3.zero;
            ball.useGravity = false;
            ball.detectCollisions = false;
            ball.isKinematic = true;
        }
        // Full time is a terminal presentation state; stop the match clock,
        // physics simulation and animations after the final score is displayed.
        Time.timeScale = 0f;
    }
}