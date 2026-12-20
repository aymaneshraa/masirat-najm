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
    public bool hasBallSnapshot;
    public string controlledHomePlayerId;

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
            !IsFinite(ballVelocity.x) || !IsFinite(ballVelocity.y) || !IsFinite(ballVelocity.z)))
            return Fail("Invalid ball snapshot.", out reason);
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

    public static bool Save(MatchSaveData data, out string reason)
    {
        if (data == null || !data.IsValid(out reason)) return false;
        data.savedUtcTicks = DateTime.UtcNow.Ticks;
        string json = JsonUtility.ToJson(data);
        if (string.IsNullOrEmpty(json)) { reason = "Serialization returned empty data."; return false; }
        string previous = PlayerPrefs.GetString(PrimaryKey, string.Empty);
        MatchSaveData previousData;
        string previousReason;
        // Never replace a known-good backup with a corrupt or obsolete primary.
        // This matters when a new valid match is saved after a damaged slot is found.
        if (TryParse(previous, out previousData, out previousReason))
            PlayerPrefs.SetString(BackupKey, previous);
        PlayerPrefs.SetString(PrimaryKey, json);
        PlayerPrefs.Save();
        reason = string.Empty;
        return true;
    }

    public static bool TryLoad(out MatchSaveData data, out string reason)
    {
        data = null;
        string primaryReason;
        if (TryParse(PlayerPrefs.GetString(PrimaryKey, string.Empty), out data, out primaryReason))
        { reason = string.Empty; return true; }
        string backupReason;
        if (TryParse(PlayerPrefs.GetString(BackupKey, string.Empty), out data, out backupReason))
        { reason = "Primary save rejected; restored validated backup."; return true; }
        reason = "No valid match save. Primary: " + primaryReason + " Backup: " + backupReason;
        data = null;
        return false;
    }

    static bool TryParse(string json, out MatchSaveData data, out string reason)
    {
        data = null;
        if (string.IsNullOrEmpty(json)) { reason = "Save slot is empty."; return false; }
        try { data = JsonUtility.FromJson<MatchSaveData>(json); }
        catch (Exception exception) { reason = "Invalid JSON: " + exception.GetType().Name; data = null; return false; }
        if (data == null || !data.IsValid(out reason)) { data = null; return false; }
        return true;
    }

    public static void Delete()
    {
        PlayerPrefs.DeleteKey(PrimaryKey);
        PlayerPrefs.DeleteKey(BackupKey);
        PlayerPrefs.Save();
    }
}