using System;
using System.Collections.Generic;
using UnityEngine;

[Serializable]
public sealed class MatchSaveData
{
    public const int CurrentSchemaVersion = 1;
    public int schemaVersion = CurrentSchemaVersion;
    public string matchId;
    public long savedUtcTicks;
    public string homeTeamId;
    public string awayTeamId;
    public string homeTeamName;
    public string awayTeamName;
    public int homeScore;
    public int awayScore;
    public float elapsedSeconds;
    public float matchLengthMinutes;
    public bool secondHalfStarted;
    public bool halfTimeActive;
    public bool matchEnded;
    public bool teamsSwitchedEnds;
    public int homeSubstitutionsUsed;
    public int awaySubstitutionsUsed;
    public List<MatchSavePlayerData> players = new List<MatchSavePlayerData>();
    public Vector3 ballPosition;
    public Vector3 ballVelocity;
    // Optional for older schema-v1 JSON saves; absent values default to zero.
    public Vector3 ballAngularVelocity;
    public bool hasBallSnapshot;
    public string controlledHomePlayerId;
    // Optional in legacy schema-v1 saves; stores the current performance snapshot.
    public List<CareerMatchPlayerStats> playerStats = new List<CareerMatchPlayerStats>();
    public string lastBallTouchPlayerId;
    public string pendingPassPlayerId;
    public string pendingShotPlayerId;

    public bool IsValid(out string reason)
    {
        if (schemaVersion != CurrentSchemaVersion) return Fail("Unsupported save schema version.", out reason);
        if (string.IsNullOrWhiteSpace(matchId)) return Fail("Missing match identifier.", out reason);
        if (string.IsNullOrWhiteSpace(homeTeamId) || string.IsNullOrWhiteSpace(awayTeamId) || homeTeamId == awayTeamId)
            return Fail("Invalid or duplicate team identifiers.", out reason);
        if (homeScore < 0 || awayScore < 0) return Fail("Negative score.", out reason);
        if (!IsFinite(elapsedSeconds) || elapsedSeconds < 0f) return Fail("Invalid elapsed time.", out reason);
        if (!IsFinite(matchLengthMinutes) || matchLengthMinutes < 2f || matchLengthMinutes > 90f)
            return Fail("Invalid match duration.", out reason);
        if (elapsedSeconds > matchLengthMinutes * 60f + 0.1f) return Fail("Elapsed time exceeds match duration.", out reason);
        if (homeSubstitutionsUsed < 0 || homeSubstitutionsUsed > MatchRuntime.MaximumSubstitutionsPerTeam ||
            awaySubstitutionsUsed < 0 || awaySubstitutionsUsed > MatchRuntime.MaximumSubstitutionsPerTeam)
            return Fail("Invalid substitution counters.", out reason);
        if (players == null || players.Count == 0) return Fail("Missing player roster.", out reason);
        HashSet<string> ids = new HashSet<string>(StringComparer.Ordinal);
        HashSet<int> homeShirtNumbers = new HashSet<int>();
        HashSet<int> awayShirtNumbers = new HashSet<int>();
        int homePlayerCount = 0;
        int awayPlayerCount = 0;
        int homeActiveCount = 0;
        int awayActiveCount = 0;
        int homeSubstitutedOutCount = 0;
        int awaySubstitutedOutCount = 0;
        for (int i = 0; i < players.Count; i++)
        {
            MatchSavePlayerData player = players[i];
            if (player == null || string.IsNullOrWhiteSpace(player.stablePlayerId) || !ids.Add(player.stablePlayerId))
                return Fail("Missing or duplicate player identity.", out reason);
            if (player.shirtNumber < 1 || player.shirtNumber > BeALegendTeamCatalog.SquadSize)
                return Fail("Invalid player shirt number.", out reason);
            HashSet<int> teamShirtNumbers = player.isHome ? homeShirtNumbers : awayShirtNumbers;
            if (!teamShirtNumbers.Add(player.shirtNumber))
                return Fail("Duplicate shirt number within the same team.", out reason);
            if (player.isHome)
            {
                homePlayerCount++;
                if (player.isActive) homeActiveCount++;
            }
            else
            {
                awayPlayerCount++;
                if (player.isActive) awayActiveCount++;
            }
            if (homePlayerCount > BeALegendTeamCatalog.SquadSize ||
                awayPlayerCount > BeALegendTeamCatalog.SquadSize)
                return Fail("A saved team exceeds the configured squad size.", out reason);
            if (homeActiveCount > 11 || awayActiveCount > 11)
                return Fail("A saved team has more than eleven active match players.", out reason);
            if (player.yellowCards < 0 || player.yellowCards > 2)
                return Fail("Invalid yellow card count.", out reason);
            if (!IsFinite(player.position.x) || !IsFinite(player.position.y) || !IsFinite(player.position.z))
                return Fail("Invalid player position.", out reason);
            if (!IsFinite(player.rotation.x) || !IsFinite(player.rotation.y) ||
                !IsFinite(player.rotation.z) || !IsFinite(player.rotation.w))
                return Fail("Invalid player rotation.", out reason);
            float rotationMagnitude = player.rotation.x * player.rotation.x +
                player.rotation.y * player.rotation.y +
                player.rotation.z * player.rotation.z +
                player.rotation.w * player.rotation.w;
            if (!IsFinite(rotationMagnitude) || rotationMagnitude < 0.0001f)
                return Fail("Player rotation quaternion has no usable direction.", out reason);
            if (player.wasSubstitutedOut && (player.isActive || player.isSentOff))
                return Fail("A substituted-out player cannot be active or dismissed.", out reason);
            if (player.wasSubstitutedOut)
            {
                if (player.isHome) homeSubstitutedOutCount++;
                else awaySubstitutedOutCount++;
            }
            if (player.isSentOff && !player.isActive)
                return Fail("A dismissed player must remain in the active match roster.", out reason);
            if (player.yellowCards == 2 && !player.isSentOff)
                return Fail("A player with two yellow cards must be dismissed.", out reason);
        }
        if (homePlayerCount == 0 || awayPlayerCount == 0)
            return Fail("Both teams must have players in the saved roster.", out reason);
        // Saves written before controlledHomePlayerId was introduced deserialize
        // this field as null/empty. Keep those schema-v1 saves loadable; runtime
        // restoration will choose a safe eligible home outfield player instead.
        if (!string.IsNullOrWhiteSpace(controlledHomePlayerId))
        {
            bool controlledPlayerFound = false;
            for (int i = 0; i < players.Count; i++)
            {
                MatchSavePlayerData player = players[i];
                if (player.stablePlayerId != controlledHomePlayerId) continue;
                controlledPlayerFound = player.isHome && player.isActive &&
                    !player.isSentOff && !player.wasSubstitutedOut;
                break;
            }
            if (!controlledPlayerFound)
                return Fail("Controlled player must be an active, eligible home player.", out reason);
        }
        if (homeSubstitutedOutCount != homeSubstitutionsUsed ||
            awaySubstitutedOutCount != awaySubstitutionsUsed)
            return Fail("Substitution counters do not match the retired players in the saved roster.", out reason);
        if (hasBallSnapshot && (!IsFinite(ballPosition.x) || !IsFinite(ballPosition.y) || !IsFinite(ballPosition.z) ||
            !IsFinite(ballVelocity.x) || !IsFinite(ballVelocity.y) || !IsFinite(ballVelocity.z) ||
            !IsFinite(ballAngularVelocity.x) || !IsFinite(ballAngularVelocity.y) || !IsFinite(ballAngularVelocity.z)))
            return Fail("Invalid ball snapshot.", out reason);

        if (playerStats != null)
        {
            if (playerStats.Count > players.Count)
                return Fail("Player-stat collection exceeds the saved roster.", out reason);
            HashSet<string> statPlayerIds = new HashSet<string>(StringComparer.Ordinal);
            for (int i = 0; i < playerStats.Count; i++)
            {
                CareerMatchPlayerStats stats = playerStats[i];
                if (stats == null || string.IsNullOrWhiteSpace(stats.playerId) ||
                    !statPlayerIds.Add(stats.playerId.Trim()))
                    return Fail("Missing or duplicate player-stat identity.", out reason);
                bool foundHomePlayer = false;
                for (int j = 0; j < players.Count; j++)
                    if (players[j].stablePlayerId == stats.playerId.Trim() && players[j].isHome)
                    {
                        foundHomePlayer = true;
                        break;
                    }
                if (!foundHomePlayer || !stats.isHome)
                    return Fail("Player statistics must reference a saved home-team player.", out reason);
                if (stats.goals < 0 || stats.shots < 0 || stats.shotsOnTarget < 0 ||
                    stats.shotsOnTarget > stats.shots || stats.passes < 0 ||
                    stats.successfulTackles < 0 || stats.interceptions < 0 ||
                    stats.ballRecoveries < 0 || stats.dribbles < 0 ||
                    stats.completedPasses < 0 || stats.failedPasses < 0 ||
                    stats.completedPasses > stats.passes ||
                    stats.failedPasses > stats.passes - stats.completedPasses)
                    return Fail("Negative player performance counter.", out reason);
            }
        }
        if (!string.IsNullOrWhiteSpace(pendingPassPlayerId))
        {
            bool pendingPassHasTrackedStats = false;
            for (int i = 0; playerStats != null && i < playerStats.Count; i++)
                if (playerStats[i] != null &&
                    playerStats[i].playerId == pendingPassPlayerId &&
                    playerStats[i].isHome)
                {
                    pendingPassHasTrackedStats = true;
                    break;
                }
            if (!pendingPassHasTrackedStats)
                return Fail("Pending pass must reference a tracked home player.", out reason);
        }
        if (!string.IsNullOrWhiteSpace(pendingShotPlayerId))
        {
            bool pendingShotHasTrackedStats = false;
            for (int i = 0; playerStats != null && i < playerStats.Count; i++)
                if (playerStats[i] != null &&
                    playerStats[i].playerId == pendingShotPlayerId &&
                    playerStats[i].isHome)
                {
                    pendingShotHasTrackedStats = true;
                    break;
                }
            if (!pendingShotHasTrackedStats)
                return Fail("Pending shot must reference a tracked home player.", out reason);
        }
        if (!string.IsNullOrWhiteSpace(lastBallTouchPlayerId))
        {
            bool touchPlayerFound = false;
            for (int i = 0; i < players.Count; i++)
                if (players[i].stablePlayerId == lastBallTouchPlayerId)
                {
                    touchPlayerFound = true;
                    break;
                }
            if (!touchPlayerFound)
                return Fail("Last ball-touch identity is absent from the saved roster.", out reason);
        }
        reason = string.Empty;
        return true;
    }

    static bool Fail(string message, out string reason) { reason = message; return false; }
    static bool IsFinite(float value) { return !float.IsNaN(value) && !float.IsInfinity(value); }
}

[Serializable]
public sealed class MatchSavePlayerData
{
    public string stablePlayerId;
    public bool isHome;
    public int shirtNumber;
    public bool isActive;
    public bool isSentOff;
    public bool wasSubstitutedOut;
    public int yellowCards;
    public Vector3 position;
    public Quaternion rotation = Quaternion.identity;
}

/// <summary>Versioned two-slot local persistence for validated match snapshots.</summary>
public static class MatchSaveStore
{
    public const string PrimaryKey = "BE_A_LEGEND_MATCH_SAVE_V1";
    public const string BackupKey = "BE_A_LEGEND_MATCH_SAVE_V1_BACKUP";
    public const string PendingKey = "BE_A_LEGEND_MATCH_SAVE_V1_PENDING";

    public static bool Save(MatchSaveData data, out string reason)
    {
        if (data == null) { reason = "Missing match save data."; return false; }
        if (!data.IsValid(out reason)) return false;
        try
        {
            data.savedUtcTicks = DateTime.UtcNow.Ticks;
            string json = JsonUtility.ToJson(data);
            if (string.IsNullOrEmpty(json))
            {
                reason = "Serialization returned empty data.";
                return false;
            }

            // Phase 1: persist and validate a recoverable candidate before touching
            // either committed slot. If the app stops here, TryLoad can inspect it.
            PlayerPrefs.SetString(PendingKey, json);
            PlayerPrefs.Save();
            MatchSaveData pendingData;
            string pendingReason;
            if (!TryParse(PlayerPrefs.GetString(PendingKey, string.Empty),
                out pendingData, out pendingReason))
            {
                reason = "Staged save could not be verified: " + pendingReason;
                return false;
            }

            // Preserve only a validated committed primary as the previous snapshot.
            string previous = PlayerPrefs.GetString(PrimaryKey, string.Empty);
            MatchSaveData previousData;
            string previousReason;
            if (TryParse(previous, out previousData, out previousReason))
                PlayerPrefs.SetString(BackupKey, previous);

            // Phase 2: commit the candidate. The pending copy remains until the
            // committed primary has been read back and validated successfully.
            PlayerPrefs.SetString(PrimaryKey, json);
            PlayerPrefs.Save();
            MatchSaveData committedData;
            string committedReason;
            if (!TryParse(PlayerPrefs.GetString(PrimaryKey, string.Empty),
                out committedData, out committedReason))
            {
                reason = "Committed save could not be verified; staged copy retained: " +
                    committedReason;
                return false;
            }

            PlayerPrefs.DeleteKey(PendingKey);
            PlayerPrefs.Save();
            reason = string.Empty;
            return true;
        }
        catch (Exception exception)
        {
            reason = "Save interrupted; a staged recovery copy may remain: " +
                exception.GetType().Name;
            return false;
        }
    }

    public static bool TryLoad(out MatchSaveData data, out string reason)
    {
        data = null;

        // A validated pending payload is newer than the committed primary:
        // it is written and flushed before Save starts changing committed slots.
        // Prefer it even when the previous primary is still valid (interruption
        // may have happened before the primary commit began).
        string pending = PlayerPrefs.GetString(PendingKey, string.Empty);
        string pendingReason;
        if (TryParse(pending, out data, out pendingReason))
        {
            try
            {
                PlayerPrefs.SetString(PrimaryKey, pending);
                PlayerPrefs.Save();
                MatchSaveData promoted;
                string promotedReason;
                if (TryParse(PlayerPrefs.GetString(PrimaryKey, string.Empty),
                    out promoted, out promotedReason))
                {
                    PlayerPrefs.DeleteKey(PendingKey);
                    PlayerPrefs.Save();
                    data = promoted;
                    reason = "Recovered and promoted the newest staged save.";
                    return true;
                }
                reason = "Newest staged save recovered in memory; promotion could not be verified.";
                return true;
            }
            catch (Exception exception)
            {
                reason = "Newest staged save recovered in memory; promotion failed: " +
                    exception.GetType().Name;
                return true;
            }
        }

        string primaryReason;
        if (TryParse(PlayerPrefs.GetString(PrimaryKey, string.Empty), out data, out primaryReason))
        {
            reason = string.Empty;
            return true;
        }

        string backupReason;
        if (TryParse(PlayerPrefs.GetString(BackupKey, string.Empty), out data, out backupReason))
        { reason = "Primary and staged saves rejected; restored validated backup."; return true; }
        reason = "No valid match save. Pending: " + pendingReason +
            " Primary: " + primaryReason + " Backup: " + backupReason;
        data = null;
        return false;
    }

    static bool TryParse(string json, out MatchSaveData data, out string reason)
    {
        data = null;
        if (string.IsNullOrEmpty(json)) { reason = "Save slot is empty."; return false; }
        try { data = JsonUtility.FromJson<MatchSaveData>(json); }
        catch (Exception exception) { reason = "Invalid JSON: " + exception.GetType().Name; data = null; return false; }
        if (data == null) { reason = "Deserialized save is empty."; return false; }
        if (!data.IsValid(out reason)) { data = null; return false; }
        return true;
    }

    public static void Delete()
    {
        PlayerPrefs.DeleteKey(PrimaryKey);
        PlayerPrefs.DeleteKey(BackupKey);
        PlayerPrefs.DeleteKey(PendingKey);
        PlayerPrefs.Save();
    }
}