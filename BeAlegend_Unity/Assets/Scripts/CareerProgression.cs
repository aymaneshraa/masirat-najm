using UnityEngine;
using System;
using System.Collections.Generic;

[Serializable]
public class CareerMatchPlayerStats
{
    public string playerId;
    public string playerName;
    public bool isHome;
    public int goals;
    public int shots;
    public int shotsOnTarget;
    public int interceptions;
    public int ballRecoveries;
    public int passes;
    public int completedPasses;
    public int failedPasses;
    public int successfulTackles;
    public int dribbles;
}

[Serializable]
public class CareerPlayerCareerStats
{
    public string playerId;
    public string playerName;
    public int matchesTracked;
    public int goals;
    public int shots;
    public int shotsOnTarget;
    public int passes;
    public int completedPasses;
    public int failedPasses;
    public int successfulTackles;
    public int interceptions;
    public int ballRecoveries;
    public int dribbles;
}

[Serializable]
public class CareerMatchResult
{
    public string matchId;
    public string homeTeamName;
    public string awayTeamName;
    public int homeGoals;
    public int awayGoals;
    public long completedUtcTicks;
    public bool careerPlayerTotalsApplied;
    public List<CareerMatchPlayerStats> playerStats = new List<CareerMatchPlayerStats>();
}

[Serializable]
public class CareerSeasonFixture
{
    public string fixtureId;
    public int round;
    public string homeTeamId;
    public string awayTeamId;
    public bool played;
    public int homeGoals;
    public int awayGoals;
    public string matchId;
}

[Serializable]
public class CareerSeasonArchive
{
    public int seasonNumber;
    public string teamId;
    public string championId;
    public string runnerUpId;
    public string relegatedId;
    public List<string> finalTable = new List<string>();
    public List<CareerSeasonFixture> fixtures = new List<CareerSeasonFixture>();
    public List<CareerSeasonFixture> secondDivisionFixtures = new List<CareerSeasonFixture>();
    public List<string> secondDivisionFinalTable = new List<string>();
    public string promotedId;
    public List<string> firstDivisionTeamIds = new List<string>();
    public List<string> secondDivisionTeamIdsSnapshot = new List<string>();
}

[Serializable]
public class CareerScoutingTarget
{
    public string playerId;
    public string playerName;
    public string clubId;
    public int shirtNumber;
    // 0 = unobserved, 1 = identity checked, 2 = roster context checked,
    // 3 = report completed. No ability/potential score is invented.
    public int scoutingStage;
}

[Serializable]
public class CareerTransferOffer
{
    public string playerId;
    public string playerName;
    public string sellingClubId;
    public string buyingClubId;
    public int transferFee;
    public int weeklyWage;
    public int contractSeasons;
    // 0 = pending, 1 = accepted, 2 = rejected.
    public int status;
}

[Serializable]
public class CareerPlayerContract
{
    public string playerId;
    public string playerName;
    public string previousClubId;
    public string clubId;
    public int transferFee;
    public int weeklyWage;
    public int remainingSeasons;
    public bool active;
}

[Serializable]
public class CareerRosterAssignment
{
    public string playerId;
    public string playerName;
    public string originalClubId;
    public string currentClubId;
    public int originalShirtNumber;
    public int preferredShirtNumber;
    public bool active;
}

[Serializable]
public class CareerClubSquadSelection
{
    public string clubId;
    public List<string> startingXI = new List<string>();
    public List<string> substitutes = new List<string>();
    // -1 keeps the role supplied by the active formation; otherwise this stores
    // a FootballerTacticalRole enum value for the player at the matching XI index.
    public List<int> startingRoles = new List<int>();
    public List<int> substituteRoles = new List<int>();
    // Positions follow stable player IDs, so swaps do not detach a player's spot.
    public List<CareerFormationPlayerPosition> formationPositions =
        new List<CareerFormationPlayerPosition>();
}

[Serializable]
public class CareerFormationPlayerPosition
{
    public string playerId;
    // Positive longitudinal values point toward the player's own goal.
    public float localX;
    public float lateralZ;
}

[Serializable]
public class CareerSaveData
{
    public int level = 1, experience, appearances, wins, draws, losses, goals, coins, shots, passes, successfulTackles, dribbles;
    public List<CareerMatchResult> recentMatches = new List<CareerMatchResult>();
    public List<CareerPlayerCareerStats> playerCareerStats = new List<CareerPlayerCareerStats>();
    public List<CareerScoutingTarget> scoutingTargets = new List<CareerScoutingTarget>();
    // Separate club transfer funds from the player's personal reward coins.
    public int clubTransferBudget = 5000;
    public List<CareerTransferOffer> transferOffers = new List<CareerTransferOffer>();
    public List<CareerPlayerContract> playerContracts = new List<CareerPlayerContract>();
    public List<CareerRosterAssignment> rosterAssignments = new List<CareerRosterAssignment>();
    public List<CareerClubSquadSelection> clubSquadSelections = new List<CareerClubSquadSelection>();
    public List<string> registeredMatchIds = new List<string>();
    public string seasonTeamId;
    public int seasonCurrentRound = 1;
    public int seasonNumber = 1;
    public bool seasonComplete;
    public List<CareerSeasonFixture> seasonFixtures = new List<CareerSeasonFixture>();
    public List<CareerSeasonFixture> secondDivisionFixtures = new List<CareerSeasonFixture>();
    public string pendingPromotedTeamId;
    public string pendingRelegatedTeamId;
    public List<string> firstDivisionTeamIds = new List<string>();
    public List<string> secondDivisionTeamIds = new List<string>();
    public string lastPromotedTeamId;
    public string lastRelegatedTeamId;
    public int movementAppliedSeasonNumber;
    public List<CareerSeasonArchive> completedSeasons = new List<CareerSeasonArchive>();
}

public static class CareerProgression
{
    /// <summary>
    /// Returns a transparent event-based estimate (5.0 base, capped at 10.0).
    /// Returns -1 when the row contains no recorded performance events.
    /// This is not a minutes-adjusted or official match rating.
    /// </summary>
    public static float CalculatePerformanceRating(CareerMatchPlayerStats stats)
    {
        if (stats == null) return -1f;
        int goals = Mathf.Max(0, stats.goals);
        int shotsOnTarget = Mathf.Max(0, stats.shotsOnTarget);
        int attempts = Mathf.Max(0, stats.completedPasses) + Mathf.Max(0, stats.failedPasses);
        int completed = Mathf.Max(0, stats.completedPasses);
        int tackles = Mathf.Max(0, stats.successfulTackles);
        int interceptions = Mathf.Max(0, stats.interceptions);
        int recoveries = Mathf.Max(0, stats.ballRecoveries);
        int dribbles = Mathf.Max(0, stats.dribbles);
        if (goals + shotsOnTarget + attempts + tackles + interceptions +
            recoveries + dribbles == 0)
            return -1f;
        float score = 5f + goals * 1.2f + shotsOnTarget * 0.25f +
            tackles * 0.25f + interceptions * 0.3f +
            recoveries * 0.2f + dribbles * 0.25f;
        if (attempts > 0)
            score += 0.75f * Mathf.Clamp01(completed / (float)attempts);
        return Mathf.Clamp(score, 5f, 10f);
    }

    /// <summary>
    /// Returns up to maxMatches valid ratings for one stable player ID, newest first.
    /// Matches without that player's recorded events are skipped, not treated as zero.
    /// </summary>
    public static List<float> GetRecentPlayerRatings(string playerId,
        IList<CareerMatchResult> matches, int maxMatches)
    {
        List<float> ratings = new List<float>();
        if (string.IsNullOrWhiteSpace(playerId) || matches == null || maxMatches <= 0)
            return ratings;
        for (int i = 0; i < matches.Count && ratings.Count < maxMatches; i++)
        {
            CareerMatchResult match = matches[i];
            if (match == null || match.playerStats == null) continue;
            CareerMatchPlayerStats player = match.playerStats.Find(x =>
                x != null && string.Equals(x.playerId, playerId, StringComparison.Ordinal));
            float rating = CalculatePerformanceRating(player);
            if (rating >= 0f) ratings.Add(rating);
        }
        return ratings;
    }

    public static float CalculateAverageRating(IList<float> ratings)
    {
        if (ratings == null || ratings.Count == 0) return -1f;
        float total = 0f;
        for (int i = 0; i < ratings.Count; i++)
            if (ratings[i] >= 0f) total += ratings[i];
            else return -1f;
        return total / ratings.Count;
    }

    /// <summary>Returns the highest-rated eligible player; ties prefer goals then shots on target.</summary>
    public static CareerMatchPlayerStats GetBestRatedPlayer(
        IList<CareerMatchPlayerStats> playerStats, out int eligibleCount)
    {
        eligibleCount = 0;
        if (playerStats == null) return null;
        CareerMatchPlayerStats best = null;
        float bestRating = -1f;
        for (int i = 0; i < playerStats.Count; i++)
        {
            CareerMatchPlayerStats candidate = playerStats[i];
            float rating = CalculatePerformanceRating(candidate);
            if (rating < 0f) continue;
            eligibleCount++;
            if (best == null || rating > bestRating ||
                (Mathf.Approximately(rating, bestRating) &&
                    (candidate.goals > best.goals ||
                    (candidate.goals == best.goals &&
                        candidate.shotsOnTarget > best.shotsOnTarget))))
            {
                best = candidate;
                bestRating = rating;
            }
        }
        return best;
    }

    const string SaveKey = "BE_A_LEGEND_CAREER_V1";
    const string BackupKey = "BE_A_LEGEND_CAREER_V1_BACKUP";
    static CareerSaveData data;
    static bool recoveredFromBackup;
    public static CareerSaveData Data { get { Load(); NormalizeData(); return data; } }
    public static bool WasRecoveredFromBackup => recoveredFromBackup;

    public static void Load()
    {
        if (data != null) return;
        recoveredFromBackup = false;

        string primaryJson = PlayerPrefs.GetString(SaveKey, "");
        CareerSaveData loaded;
        if (TryParseSave(primaryJson, out loaded))
        {
            data = loaded;
        }
        else
        {
            string backupJson = PlayerPrefs.GetString(BackupKey, "");
            if (TryParseSave(backupJson, out loaded))
            {
                data = loaded;
                recoveredFromBackup = true;
                Debug.LogWarning("[Be A Legend] The primary career save was invalid. The previous valid backup was restored.");
            }
            else
            {
                data = new CareerSaveData();
                if (!string.IsNullOrEmpty(primaryJson) || !string.IsNullOrEmpty(backupJson))
                    Debug.LogWarning("[Be A Legend] Both career save slots were invalid. A new career was created without modifying the stored slots until the next save.");
            }
        }

        NormalizeData();
    }

    static bool HasRequiredSaveFields(string json)
    {
        // Validate actual top-level property names. A substring search can be
        // fooled by a save containing the field names only inside a string value.
        string[] requiredFields =
        {
            "level", "experience", "appearances", "wins", "draws", "losses",
            "goals", "coins", "shots", "passes", "successfulTackles", "dribbles"
        };
        bool[] found = new bool[requiredFields.Length];
        int foundCount = 0;
        int index = 1; // The caller has already verified the opening object brace.

        while (index < json.Length - 1)
        {
            while (index < json.Length - 1 &&
                (char.IsWhiteSpace(json[index]) || json[index] == ','))
                index++;
            if (index >= json.Length - 1 || json[index] == '}')
                break;
            if (json[index] != '"')
                return false;

            int keyStart = ++index;
            bool escaped = false;
            while (index < json.Length)
            {
                char current = json[index];
                if (escaped)
                    escaped = false;
                else if (current == '\\')
                    escaped = true;
                else if (current == '"')
                    break;
                index++;
            }
            if (index >= json.Length || json[index] != '"')
                return false;

            string key = escaped ? string.Empty : json.Substring(keyStart, index - keyStart);
            index++;
            while (index < json.Length && char.IsWhiteSpace(json[index]))
                index++;
            if (index >= json.Length || json[index] != ':')
                return false;
            index++;

            for (int field = 0; field < requiredFields.Length; field++)
            {
                if (!found[field] && key == requiredFields[field])
                {
                    found[field] = true;
                    foundCount++;
                    break;
                }
            }

            // Skip the complete property value, respecting quoted strings and
            // nested arrays/objects so commas inside them cannot mimic siblings.
            int nestedDepth = 0;
            bool inString = false;
            escaped = false;
            while (index < json.Length)
            {
                char current = json[index];
                if (inString)
                {
                    if (escaped)
                        escaped = false;
                    else if (current == '\\')
                        escaped = true;
                    else if (current == '"')
                        inString = false;
                }
                else if (current == '"')
                    inString = true;
                else if (current == '{' || current == '[')
                    nestedDepth++;
                else if (current == '}' || current == ']')
                {
                    if (nestedDepth == 0)
                        break;
                    nestedDepth--;
                }
                else if (current == ',' && nestedDepth == 0)
                    break;
                index++;
            }
            if (inString || nestedDepth != 0)
                return false;
        }

        return foundCount == requiredFields.Length;
    }

    static bool TryParseSave(string json, out CareerSaveData parsed)
    {
        parsed = null;
        if (string.IsNullOrEmpty(json))
            return false;

        string trimmed = json.Trim();
        if (trimmed.Length < 2 || trimmed[0] != '{' || trimmed[trimmed.Length - 1] != '}' ||
            !HasRequiredSaveFields(trimmed))
            return false;

        try
        {
            parsed = JsonUtility.FromJson<CareerSaveData>(trimmed);
            if (parsed == null)
                return false;
            NormalizeData(parsed);
            return true;
        }
        catch (Exception)
        {
            parsed = null;
            return false;
        }
    }

    static void NormalizeData()
    {
        if (data == null)
            data = new CareerSaveData();
        NormalizeData(data);
    }

    static void NormalizeData(CareerSaveData target)
    {
        if (target == null) return;
        target.level = Mathf.Clamp(target.level, 1, 1000000);
        target.experience = Mathf.Max(0, target.experience);
        target.appearances = Mathf.Max(0, target.appearances);
        target.wins = Mathf.Max(0, target.wins);
        target.draws = Mathf.Max(0, target.draws);
        target.losses = Mathf.Max(0, target.losses);

        // A career cannot contain more recorded results than appearances.
        // Keep the earliest stored categories in priority order and cap later
        // counters to the remaining appearance budget without integer overflow.
        int unassignedResults = target.appearances;
        target.wins = Mathf.Min(target.wins, unassignedResults);
        unassignedResults -= target.wins;
        target.draws = Mathf.Min(target.draws, unassignedResults);
        unassignedResults -= target.draws;
        target.losses = Mathf.Min(target.losses, unassignedResults);

        target.goals = Mathf.Max(0, target.goals);
        target.coins = Mathf.Max(0, target.coins);
        target.shots = Mathf.Max(0, target.shots);
        target.passes = Mathf.Max(0, target.passes);
        target.successfulTackles = Mathf.Max(0, target.successfulTackles);
        target.dribbles = Mathf.Max(0, target.dribbles);
        if (target.recentMatches == null)
            target.recentMatches = new List<CareerMatchResult>();
        if (target.playerCareerStats == null)
            target.playerCareerStats = new List<CareerPlayerCareerStats>();
        if (target.scoutingTargets == null)
            target.scoutingTargets = new List<CareerScoutingTarget>();
        bool legacyTransferSave = target.transferOffers == null && target.playerContracts == null;
        if (legacyTransferSave) target.clubTransferBudget = 5000;
        target.clubTransferBudget = Mathf.Clamp(target.clubTransferBudget, 0, 100000000);
        if (target.transferOffers == null)
            target.transferOffers = new List<CareerTransferOffer>();
        if (target.playerContracts == null)
            target.playerContracts = new List<CareerPlayerContract>();
        if (target.rosterAssignments == null)
            target.rosterAssignments = new List<CareerRosterAssignment>();
        if (target.clubSquadSelections == null)
            target.clubSquadSelections = new List<CareerClubSquadSelection>();
        HashSet<string> seenSquadClubs = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.clubSquadSelections.Count;)
        {
            CareerClubSquadSelection selection = target.clubSquadSelections[i];
            if (selection == null || !BeALegendTeamCatalog.IsKnownMatchTeamId(selection.clubId) ||
                !seenSquadClubs.Add(selection.clubId))
            {
                target.clubSquadSelections.RemoveAt(i);
                continue;
            }
            if (selection.startingXI == null) selection.startingXI = new List<string>();
            if (selection.substitutes == null) selection.substitutes = new List<string>();
            if (selection.startingRoles == null) selection.startingRoles = new List<int>();
            while (selection.startingRoles.Count < selection.startingXI.Count)
                selection.startingRoles.Add(-1);
            while (selection.startingRoles.Count > selection.startingXI.Count)
                selection.startingRoles.RemoveAt(selection.startingRoles.Count - 1);
            for (int roleIndex = 0; roleIndex < selection.startingRoles.Count; roleIndex++)
                if (selection.startingRoles[roleIndex] < -1 ||
                    selection.startingRoles[roleIndex] >= Enum.GetValues(typeof(FootballerTacticalRole)).Length ||
                    (roleIndex == 0 && selection.startingRoles[roleIndex] >= 0 &&
                        selection.startingRoles[roleIndex] != (int)FootballerTacticalRole.Goalkeeper) ||
                    (roleIndex > 0 && selection.startingRoles[roleIndex] ==
                        (int)FootballerTacticalRole.Goalkeeper))
                    selection.startingRoles[roleIndex] = -1;
            if (selection.formationPositions == null)
                selection.formationPositions = new List<CareerFormationPlayerPosition>();
            HashSet<string> seenFormationPlayers = new HashSet<string>(StringComparer.Ordinal);
            for (int positionIndex = 0; positionIndex < selection.formationPositions.Count;)
            {
                CareerFormationPlayerPosition savedPosition = selection.formationPositions[positionIndex];
                if (savedPosition == null || string.IsNullOrWhiteSpace(savedPosition.playerId) ||
                    !seenFormationPlayers.Add(savedPosition.playerId.Trim()) ||
                    float.IsNaN(savedPosition.localX) || float.IsInfinity(savedPosition.localX) ||
                    float.IsNaN(savedPosition.lateralZ) || float.IsInfinity(savedPosition.lateralZ))
                {
                    selection.formationPositions.RemoveAt(positionIndex);
                    continue;
                }
                savedPosition.playerId = savedPosition.playerId.Trim();
                savedPosition.localX = Mathf.Clamp(savedPosition.localX, -44f, 49f);
                savedPosition.lateralZ = Mathf.Clamp(savedPosition.lateralZ, -33.5f, 33.5f);
                positionIndex++;
            }
            if (selection.substituteRoles == null) selection.substituteRoles = new List<int>();
            while (selection.substituteRoles.Count < selection.substitutes.Count)
                selection.substituteRoles.Add(-1);
            while (selection.substituteRoles.Count > selection.substitutes.Count)
                selection.substituteRoles.RemoveAt(selection.substituteRoles.Count - 1);
            for (int roleIndex = 0; roleIndex < selection.substituteRoles.Count; roleIndex++)
                if (selection.substituteRoles[roleIndex] < -1 ||
                    selection.substituteRoles[roleIndex] >= Enum.GetValues(typeof(FootballerTacticalRole)).Length)
                    selection.substituteRoles[roleIndex] = -1;
            NormalizeSquadSelectionIds(selection.startingXI, selection.substitutes, selection.startingRoles, selection.substituteRoles);
            HashSet<string> retainedFormationPlayers = new HashSet<string>(
                selection.startingXI, StringComparer.Ordinal);
            for (int substituteIndex = 0; substituteIndex < selection.substitutes.Count; substituteIndex++)
                retainedFormationPlayers.Add(selection.substitutes[substituteIndex]);
            for (int positionIndex = selection.formationPositions.Count - 1;
                positionIndex >= 0; positionIndex--)
                if (!retainedFormationPlayers.Contains(
                    selection.formationPositions[positionIndex].playerId))
                    selection.formationPositions.RemoveAt(positionIndex);
            i++;
        }
        HashSet<string> seenOffers = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.transferOffers.Count;)
        {
            CareerTransferOffer offer = target.transferOffers[i];
            if (offer == null || string.IsNullOrWhiteSpace(offer.playerId) ||
                string.IsNullOrWhiteSpace(offer.sellingClubId) ||
                string.IsNullOrWhiteSpace(offer.buyingClubId) ||
                offer.sellingClubId == offer.buyingClubId ||
                !seenOffers.Add(offer.playerId.Trim()))
            {
                target.transferOffers.RemoveAt(i);
                continue;
            }
            offer.playerId = offer.playerId.Trim();
            offer.playerName = string.IsNullOrWhiteSpace(offer.playerName)
                ? offer.playerId : offer.playerName.Trim();
            offer.transferFee = Mathf.Clamp(offer.transferFee, 0, 100000000);
            offer.weeklyWage = Mathf.Clamp(offer.weeklyWage, 0, 10000000);
            offer.contractSeasons = Mathf.Clamp(offer.contractSeasons, 1, 10);
            offer.status = Mathf.Clamp(offer.status, 0, 2);
            i++;
        }
        HashSet<string> seenContracts = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.playerContracts.Count;)
        {
            CareerPlayerContract contract = target.playerContracts[i];
            if (contract == null || string.IsNullOrWhiteSpace(contract.playerId) ||
                string.IsNullOrWhiteSpace(contract.clubId) ||
                !seenContracts.Add(contract.playerId.Trim()))
            {
                target.playerContracts.RemoveAt(i);
                continue;
            }
            contract.playerId = contract.playerId.Trim();
            contract.playerName = string.IsNullOrWhiteSpace(contract.playerName)
                ? contract.playerId : contract.playerName.Trim();
            contract.previousClubId = contract.previousClubId == null
                ? string.Empty : contract.previousClubId.Trim();
            contract.clubId = contract.clubId.Trim();
            contract.transferFee = Mathf.Clamp(contract.transferFee, 0, 100000000);
            contract.weeklyWage = Mathf.Clamp(contract.weeklyWage, 0, 10000000);
            contract.remainingSeasons = Mathf.Clamp(contract.remainingSeasons, 0, 10);
            i++;
        }
        HashSet<string> seenRosterAssignments = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.rosterAssignments.Count;)
        {
            CareerRosterAssignment assignment = target.rosterAssignments[i];
            if (assignment == null || string.IsNullOrWhiteSpace(assignment.playerId) ||
                string.IsNullOrWhiteSpace(assignment.originalClubId) ||
                string.IsNullOrWhiteSpace(assignment.currentClubId) ||
                assignment.originalClubId == assignment.currentClubId ||
                !seenRosterAssignments.Add(assignment.playerId.Trim()))
            {
                target.rosterAssignments.RemoveAt(i);
                continue;
            }
            assignment.playerId = assignment.playerId.Trim();
            assignment.playerName = string.IsNullOrWhiteSpace(assignment.playerName)
                ? assignment.playerId : assignment.playerName.Trim();
            assignment.originalClubId = assignment.originalClubId.Trim();
            assignment.currentClubId = assignment.currentClubId.Trim();
            assignment.originalShirtNumber = Mathf.Clamp(assignment.originalShirtNumber, 1,
                BeALegendTeamCatalog.SquadSize);
            assignment.preferredShirtNumber = Mathf.Clamp(assignment.preferredShirtNumber, 1,
                BeALegendTeamCatalog.SquadSize);
            i++;
        }
        HashSet<string> seenScoutingPlayers = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.scoutingTargets.Count;)
        {
            CareerScoutingTarget prospect = target.scoutingTargets[i];
            if (prospect == null || string.IsNullOrWhiteSpace(prospect.playerId) ||
                string.IsNullOrWhiteSpace(prospect.clubId) ||
                !seenScoutingPlayers.Add(prospect.playerId.Trim()))
            {
                target.scoutingTargets.RemoveAt(i);
                continue;
            }
            prospect.playerId = prospect.playerId.Trim();
            prospect.playerName = string.IsNullOrWhiteSpace(prospect.playerName)
                ? prospect.playerId : prospect.playerName.Trim();
            prospect.clubId = prospect.clubId.Trim();
            prospect.shirtNumber = Mathf.Clamp(prospect.shirtNumber, 1, BeALegendTeamCatalog.SquadSize);
            prospect.scoutingStage = Mathf.Clamp(prospect.scoutingStage, 0, 3);
            i++;
        }
        HashSet<string> seenCareerPlayers = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.playerCareerStats.Count;)
        {
            CareerPlayerCareerStats player = target.playerCareerStats[i];
            if (player == null || string.IsNullOrWhiteSpace(player.playerId) ||
                !seenCareerPlayers.Add(player.playerId.Trim()))
            {
                target.playerCareerStats.RemoveAt(i);
                continue;
            }
            player.playerId = player.playerId.Trim();
            player.playerName = string.IsNullOrWhiteSpace(player.playerName)
                ? player.playerId : player.playerName.Trim();
            player.matchesTracked = Mathf.Max(0, player.matchesTracked);
            player.goals = Mathf.Max(0, player.goals);
            player.shots = Mathf.Max(0, player.shots);
            player.shotsOnTarget = Mathf.Clamp(player.shotsOnTarget, 0, player.shots);
            player.passes = Mathf.Max(0, player.passes);
            player.completedPasses = Mathf.Clamp(player.completedPasses, 0, player.passes);
            player.failedPasses = Mathf.Clamp(player.failedPasses, 0,
                player.passes - player.completedPasses);
            player.successfulTackles = Mathf.Max(0, player.successfulTackles);
            player.interceptions = Mathf.Max(0, player.interceptions);
            player.ballRecoveries = Mathf.Max(0, player.ballRecoveries);
            player.dribbles = Mathf.Max(0, player.dribbles);
            i++;
        }
        HashSet<string> seenMatchIds = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.recentMatches.Count;)
        {
            CareerMatchResult result = target.recentMatches[i];
            if (result == null || string.IsNullOrWhiteSpace(result.matchId) ||
                result.homeGoals < 0 || result.awayGoals < 0 ||
                !seenMatchIds.Add(result.matchId))
                target.recentMatches.RemoveAt(i);
            else
                i++;
        }
        if (target.recentMatches.Count > 25)
            target.recentMatches.RemoveRange(25, target.recentMatches.Count - 25);
        if (target.registeredMatchIds == null)
            target.registeredMatchIds = new List<string>();
        HashSet<string> registeredIds = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < target.registeredMatchIds.Count;)
        {
            string id = target.registeredMatchIds[i];
            if (string.IsNullOrWhiteSpace(id) || !registeredIds.Add(id))
                target.registeredMatchIds.RemoveAt(i);
            else
                i++;
        }
        // Keep every completed match ID, even when its detailed history row
        // ages out of the 25-result presentation window.
        if (target.seasonTeamId == null) target.seasonTeamId = string.Empty;
        target.seasonCurrentRound = Mathf.Clamp(target.seasonCurrentRound, 1, 11);
        target.seasonNumber = Mathf.Max(1, target.seasonNumber);
        if (target.completedSeasons == null) target.completedSeasons = new List<CareerSeasonArchive>();
        if (target.seasonFixtures == null) target.seasonFixtures = new List<CareerSeasonFixture>();
        if (target.secondDivisionFixtures == null) target.secondDivisionFixtures = new List<CareerSeasonFixture>();
        if (target.pendingPromotedTeamId == null) target.pendingPromotedTeamId = string.Empty;
        if (target.pendingRelegatedTeamId == null) target.pendingRelegatedTeamId = string.Empty;
        if (target.lastPromotedTeamId == null) target.lastPromotedTeamId = string.Empty;
        if (target.lastRelegatedTeamId == null) target.lastRelegatedTeamId = string.Empty;
        NormalizeDivisionMembership(target);
        NormalizeFixtureList(target.seasonFixtures, 10);
        NormalizeFixtureList(target.secondDivisionFixtures, SecondDivisionRoundCount);
    }

    const int SecondDivisionRoundCount = 10;

    static void NormalizeFixtureList(List<CareerSeasonFixture> fixtures, int maximumRound)
    {
        HashSet<string> fixtureIds = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < fixtures.Count;)
        {
            CareerSeasonFixture fixture = fixtures[i];
            if (fixture == null || string.IsNullOrWhiteSpace(fixture.fixtureId) ||
                string.IsNullOrWhiteSpace(fixture.homeTeamId) ||
                string.IsNullOrWhiteSpace(fixture.awayTeamId) ||
                fixture.homeTeamId == fixture.awayTeamId || fixture.round < 1 ||
                fixture.round > maximumRound || (fixture.played &&
                (fixture.homeGoals < 0 || fixture.awayGoals < 0)) ||
                !fixtureIds.Add(fixture.fixtureId))
                fixtures.RemoveAt(i);
            else i++;
        }
    }
    static void NormalizeDivisionMembership(CareerSaveData target)
    {
        bool valid = target.firstDivisionTeamIds != null &&
            target.secondDivisionTeamIds != null &&
            target.firstDivisionTeamIds.Count == BeALegendTeamCatalog.TeamCount &&
            target.secondDivisionTeamIds.Count == BeALegendTeamCatalog.SecondDivisionTeamCount;
        HashSet<string> ids = new HashSet<string>(StringComparer.Ordinal);
        if (valid)
        {
            foreach (string id in target.firstDivisionTeamIds)
                if (string.IsNullOrWhiteSpace(id) ||
                    !BeALegendTeamCatalog.IsKnownMatchTeamId(id) || !ids.Add(id))
                    valid = false;
            foreach (string id in target.secondDivisionTeamIds)
                if (string.IsNullOrWhiteSpace(id) ||
                    !BeALegendTeamCatalog.IsKnownMatchTeamId(id) || !ids.Add(id))
                    valid = false;
        }
        if (valid && ids.Count == BeALegendTeamCatalog.MatchTeamCount) return;

        target.firstDivisionTeamIds = new List<string>();
        target.secondDivisionTeamIds = new List<string>();
        for (int i = 0; i < BeALegendTeamCatalog.TeamCount; i++)
            target.firstDivisionTeamIds.Add(BeALegendTeamCatalog.GetTeamStableId(i));
        for (int i = 0; i < BeALegendTeamCatalog.SecondDivisionTeamCount; i++)
            target.secondDivisionTeamIds.Add(BeALegendTeamCatalog.GetSecondDivisionTeamStableId(i));
    }

    public static List<string> GetFirstDivisionTeamIds()
    {
        Load();
        return new List<string>(data.firstDivisionTeamIds);
    }

    public static List<string> GetSecondDivisionTeamIds()
    {
        Load();
        return new List<string>(data.secondDivisionTeamIds);
    }

    public static int GetMatchTeamIndexById(string teamId)
    {
        for (int i = 0; i < BeALegendTeamCatalog.MatchTeamCount; i++)
            if (BeALegendTeamCatalog.GetMatchTeamStableId(i) == teamId) return i;
        return -1;
    }

    public static bool IsFirstDivisionTeam(string teamId)
    {
        Load();
        return data.firstDivisionTeamIds.Contains(teamId);
    }

    public static bool IsSecondDivisionTeam(string teamId)
    {
        Load();
        return data.secondDivisionTeamIds.Contains(teamId);
    }

    static int AddSaturated(int current, int amount)
    {
        long total = (long)Math.Max(0, current) + Math.Max(0, amount);
        return total >= int.MaxValue ? int.MaxValue : (int)total;
    }

    public static void RegisterGoal()
    {
        Load();
        data.goals = AddSaturated(data.goals, 1);
        data.experience = AddSaturated(data.experience, 35);
        data.coins = AddSaturated(data.coins, 10);
        RecalculateLevel();
        Save();
    }
    public static void RegisterShot()
    {
        Load(); data.shots = AddSaturated(data.shots, 1); Save();
    }
    public static void RegisterPass()
    {
        Load(); data.passes = AddSaturated(data.passes, 1); Save();
    }
    public static void RegisterDribble()
    {
        Load(); data.dribbles = AddSaturated(data.dribbles, 1); Save();
    }
    public static void RegisterSuccessfulTackle()
    {
        Load();
        data.successfulTackles = AddSaturated(data.successfulTackles, 1);
        data.experience = AddSaturated(data.experience, 5);
        RecalculateLevel();
        Save();
    }
    public static bool EnsureSeason(string playerTeamId)
    {
        Load();
        if (string.IsNullOrWhiteSpace(playerTeamId)) return false;
        if (!IsFirstDivisionTeam(playerTeamId) && !IsSecondDivisionTeam(playerTeamId))
            return false;
        if (data.seasonTeamId == playerTeamId && data.seasonFixtures != null &&
            data.seasonFixtures.Count == data.firstDivisionTeamIds.Count *
                (data.firstDivisionTeamIds.Count - 1))
        {
            if (MigrateSecondDivisionSchedule())
                Save();
            return data.secondDivisionFixtures.Count == SecondDivisionRoundCount;
        }

        // Never replace an existing club season implicitly. The team selector can
        // change outside Career Hub; silently rebuilding here would discard the
        // active season state and make relegation/promotion decisions impossible
        // to apply safely. A future explicit club-transfer flow must archive or
        // resolve the current season before changing this identity.
        if (!string.IsNullOrWhiteSpace(data.seasonTeamId) &&
            !string.Equals(data.seasonTeamId, playerTeamId, StringComparison.Ordinal) &&
            data.seasonFixtures != null && data.seasonFixtures.Count > 0)
            return false;

        data.seasonTeamId = playerTeamId;
        data.seasonCurrentRound = 1;
        data.seasonComplete = false;
        data.seasonFixtures = BuildDoubleRoundRobin();
        data.secondDivisionFixtures = BuildSecondDivisionFixtures();
        Save();
        return data.seasonFixtures.Count ==
            data.firstDivisionTeamIds.Count * (data.firstDivisionTeamIds.Count - 1) &&
            data.secondDivisionFixtures.Count == SecondDivisionRoundCount;
    }

    static List<CareerSeasonFixture> BuildSecondDivisionFixtures()
    {
        List<CareerSeasonFixture> fixtures = new List<CareerSeasonFixture>();
        if (data.secondDivisionTeamIds == null || data.secondDivisionTeamIds.Count != 2)
            return fixtures;
        string first = data.secondDivisionTeamIds[0];
        string second = data.secondDivisionTeamIds[1];
        for (int round = 1; round <= SecondDivisionRoundCount; round++)
        {
            string home = round % 2 == 1 ? first : second;
            string away = round % 2 == 1 ? second : first;
            fixtures.Add(new CareerSeasonFixture {
                fixtureId = "season-" + data.seasonNumber.ToString("00") +
                    "-div2-r" + round.ToString("00") + "-" + home + "-vs-" + away,
                round = round, homeTeamId = home, awayTeamId = away
            });
        }
        return fixtures;
    }

    // Upgrade saves from the original two-match lower-tier schedule without
    // discarding results already played in rounds one and two.
    static bool MigrateSecondDivisionSchedule()
    {
        if (data.secondDivisionTeamIds == null || data.secondDivisionTeamIds.Count != 2)
            return false;
        List<CareerSeasonFixture> expected = BuildSecondDivisionFixtures();
        Dictionary<int, CareerSeasonFixture> playedByRound =
            new Dictionary<int, CareerSeasonFixture>();
        if (data.secondDivisionFixtures != null)
            foreach (CareerSeasonFixture oldFixture in data.secondDivisionFixtures)
                if (oldFixture != null && oldFixture.played &&
                    oldFixture.round >= 1 && oldFixture.round <= SecondDivisionRoundCount &&
                    oldFixture.homeGoals >= 0 && oldFixture.awayGoals >= 0 &&
                    oldFixture.homeTeamId != oldFixture.awayTeamId)
                    playedByRound[oldFixture.round] = oldFixture;

        bool alreadyCurrent = data.secondDivisionFixtures != null &&
            data.secondDivisionFixtures.Count == expected.Count;
        if (alreadyCurrent)
            for (int i = 0; i < expected.Count; i++)
                if (data.secondDivisionFixtures[i] == null ||
                    data.secondDivisionFixtures[i].fixtureId != expected[i].fixtureId ||
                    data.secondDivisionFixtures[i].round != expected[i].round ||
                    data.secondDivisionFixtures[i].homeTeamId != expected[i].homeTeamId ||
                    data.secondDivisionFixtures[i].awayTeamId != expected[i].awayTeamId)
                {
                    alreadyCurrent = false;
                    break;
                }
        if (alreadyCurrent) return false;

        for (int i = 0; i < expected.Count; i++)
        {
            CareerSeasonFixture oldFixture;
            if (playedByRound.TryGetValue(expected[i].round, out oldFixture) &&
                oldFixture.homeTeamId == expected[i].homeTeamId &&
                oldFixture.awayTeamId == expected[i].awayTeamId)
            {
                expected[i].played = true;
                expected[i].homeGoals = oldFixture.homeGoals;
                expected[i].awayGoals = oldFixture.awayGoals;
                expected[i].matchId = oldFixture.matchId;
            }
        }
        data.secondDivisionFixtures = expected;
        return true;
    }

    static List<CareerSeasonFixture> BuildDoubleRoundRobin()
    {
        List<string> rotation = new List<string>();
        foreach (string teamId in data.firstDivisionTeamIds)
            rotation.Add(teamId);
        if (rotation.Count % 2 != 0) rotation.Add("BYE");
        int teams = rotation.Count, rounds = rotation.Count - 1;
        List<CareerSeasonFixture> fixtures = new List<CareerSeasonFixture>();
        for (int leg = 0; leg < 2; leg++)
        {
            List<string> order = new List<string>(rotation);
            for (int round = 0; round < rounds; round++)
            {
                for (int pair = 0; pair < teams / 2; pair++)
                {
                    string first = order[pair], second = order[teams - 1 - pair];
                    if (first == "BYE" || second == "BYE") continue;
                    bool swap = ((round + pair + leg) % 2) == 1;
                    string home = swap ? second : first, away = swap ? first : second;
                    if (leg == 1) { string temp = home; home = away; away = temp; }
                    int roundNumber = leg * rounds + round + 1;
                    fixtures.Add(new CareerSeasonFixture {
                        fixtureId = "season-" + data.seasonNumber.ToString("00") + "-div1-" + roundNumber.ToString("00") + "-" + home + "-vs-" + away,
                        round = roundNumber, homeTeamId = home, awayTeamId = away
                    });
                }
                string last = order[teams - 1];
                order.RemoveAt(teams - 1); order.Insert(1, last);
            }
        }
        return fixtures;
    }

    public static bool RegisterSeasonFixtureResult(string fixtureId, string matchId,
        int homeGoals, int awayGoals)
    {
        Load();
        if (string.IsNullOrWhiteSpace(fixtureId) ||
            string.IsNullOrWhiteSpace(matchId) ||
            !string.Equals(fixtureId, matchId, StringComparison.Ordinal))
            return false;
        CareerSeasonFixture fixture = null;
        foreach (CareerSeasonFixture candidate in data.seasonFixtures)
            if (candidate != null && string.Equals(candidate.fixtureId, fixtureId,
                StringComparison.Ordinal))
            {
                fixture = candidate;
                break;
            }
        if (fixture == null && data.secondDivisionFixtures != null)
            foreach (CareerSeasonFixture candidate in data.secondDivisionFixtures)
                if (candidate != null && string.Equals(candidate.fixtureId, fixtureId,
                    StringComparison.Ordinal))
                {
                    fixture = candidate;
                    break;
                }
        if (fixture == null || fixture.played ||
            homeGoals < 0 || awayGoals < 0 ||
            !data.registeredMatchIds.Contains(matchId))
            return false;
        fixture.homeGoals = homeGoals;
        fixture.awayGoals = awayGoals;
        fixture.matchId = matchId;
        fixture.played = true;
        CompleteSeasonRound(fixture.round);
        Save();
        return true;
    }

    static int StableFixtureValue(string value, int salt)
    {
        unchecked
        {
            int hash = 17 + salt * 31;
            if (value == null) return hash & 0x7fffffff;
            for (int i = 0; i < value.Length; i++)
                hash = hash * 31 + value[i];
            return hash & 0x7fffffff;
        }
    }

    static void SimulateDivisionRound(List<CareerSeasonFixture> fixtures, int round, int salt)
    {
        if (fixtures == null) return;
        foreach (CareerSeasonFixture item in fixtures)
        {
            if (item == null || item.round != round || item.played) continue;
            int seed = StableFixtureValue(item.fixtureId, data.seasonNumber * salt + round);
            item.homeGoals = seed % 4;
            item.awayGoals = (seed / 7) % 4;
            item.matchId = "sim-" + item.fixtureId;
            item.played = true;
        }
    }

    static bool HasUnplayedDivisionFixture(List<CareerSeasonFixture> fixtures, int round)
    {
        if (fixtures == null) return false;
        foreach (CareerSeasonFixture item in fixtures)
            if (item != null && item.round == round && !item.played) return true;
        return false;
    }

    static void CompleteSeasonRound(int round)
    {
        if (data.seasonComplete || round != data.seasonCurrentRound) return;
        // The player's fixture is the trigger. Remaining fixtures are simulated
        // exactly once and their scores are reproducible after save/load.
        SimulateDivisionRound(data.seasonFixtures, round, 97);
        SimulateDivisionRound(data.secondDivisionFixtures, round, 193);
        if (HasUnplayedDivisionFixture(data.seasonFixtures, round) ||
            HasUnplayedDivisionFixture(data.secondDivisionFixtures, round))
            return;

        if (round >= 10)
        {
            ArchiveCompletedSeason();
            data.seasonComplete = true;
            data.seasonCurrentRound = 11;
        }
        else data.seasonCurrentRound = round + 1;
    }

    static void ArchiveCompletedSeason()
    {
        List<string> table = BuildStandings();
        List<string> ids = new List<string>();
        ids.AddRange(data.firstDivisionTeamIds);
        ids.Sort((x, y) => {
            int[] a = GetTeamTotals(x), b = GetTeamTotals(y);
            int points = b[6].CompareTo(a[6]);
            if (points != 0) return points;
            int gd = (b[4] - b[5]).CompareTo(a[4] - a[5]);
            return gd != 0 ? gd : string.CompareOrdinal(GetTeamNameById(x), GetTeamNameById(y));
        });
        CareerSeasonArchive archive = new CareerSeasonArchive
        {
            seasonNumber = data.seasonNumber,
            teamId = data.seasonTeamId,
            championId = ids.Count > 0 ? ids[0] : string.Empty,
            runnerUpId = ids.Count > 1 ? ids[1] : string.Empty,
            relegatedId = ids.Count > 0 ? ids[ids.Count - 1] : string.Empty,
            promotedId = GetSecondDivisionLeaderId(),
            firstDivisionTeamIds = new List<string>(data.firstDivisionTeamIds),
            secondDivisionTeamIdsSnapshot = new List<string>(data.secondDivisionTeamIds),
            finalTable = new List<string>(table),
            secondDivisionFinalTable = BuildSecondDivisionStandings(),
            fixtures = new List<CareerSeasonFixture>(),
            secondDivisionFixtures = new List<CareerSeasonFixture>()
        };
        foreach (CareerSeasonFixture fixture in data.seasonFixtures)
            if (fixture != null)
                archive.fixtures.Add(JsonUtility.FromJson<CareerSeasonFixture>(
                    JsonUtility.ToJson(fixture)));
        foreach (CareerSeasonFixture fixture in data.secondDivisionFixtures)
            if (fixture != null)
                archive.secondDivisionFixtures.Add(JsonUtility.FromJson<CareerSeasonFixture>(
                    JsonUtility.ToJson(fixture)));
        data.pendingPromotedTeamId = archive.promotedId;
        data.pendingRelegatedTeamId = archive.relegatedId;
        data.completedSeasons.Add(archive);
    }

    static string GetSecondDivisionLeaderId()
    {
        List<string> ids = new List<string>(data.secondDivisionTeamIds);
        ids.Sort((x, y) => {
            int[] a = GetSecondDivisionTotals(x), b = GetSecondDivisionTotals(y);
            int points = b[6].CompareTo(a[6]);
            if (points != 0) return points;
            int gd = (b[4] - b[5]).CompareTo(a[4] - a[5]);
            return gd != 0 ? gd : string.CompareOrdinal(x, y);
        });
        return ids.Count > 0 ? ids[0] : string.Empty;
    }

    static int[] GetSecondDivisionTotals(string teamId)
    {
        int[] totals = new int[7];
        foreach (CareerSeasonFixture f in data.secondDivisionFixtures)
        {
            if (f == null || !f.played) continue;
            if (f.homeTeamId == teamId)
            {
                totals[0]++; totals[4] += f.homeGoals; totals[5] += f.awayGoals;
                if (f.homeGoals > f.awayGoals) { totals[1]++; totals[6] += 3; }
                else if (f.homeGoals == f.awayGoals) { totals[2]++; totals[6]++; }
                else totals[3]++;
            }
            else if (f.awayTeamId == teamId)
            {
                totals[0]++; totals[4] += f.awayGoals; totals[5] += f.homeGoals;
                if (f.awayGoals > f.homeGoals) { totals[1]++; totals[6] += 3; }
                else if (f.awayGoals == f.homeGoals) { totals[2]++; totals[6]++; }
                else totals[3]++;
            }
        }
        return totals;
    }

    public static List<string> BuildSecondDivisionStandings()
    {
        Load();
        List<string> ids = new List<string>(data.secondDivisionTeamIds);
        ids.Sort((x, y) => {
            int[] a = GetSecondDivisionTotals(x), b = GetSecondDivisionTotals(y);
            int points = b[6].CompareTo(a[6]);
            if (points != 0) return points;
            int gd = (b[4] - b[5]).CompareTo(a[4] - a[5]);
            return gd != 0 ? gd : string.CompareOrdinal(x, y);
        });
        List<string> rows = new List<string>();
        for (int i = 0; i < ids.Count; i++)
        {
            int[] v = GetSecondDivisionTotals(ids[i]);
            string name = GetTeamNameById(ids[i]);
            rows.Add((i + 1).ToString("00") + " " + name +
                "  P:" + v[0] + " W:" + v[1] + " D:" + v[2] + " L:" + v[3] +
                " GD:" + (v[4] - v[5]) + " PTS:" + v[6]);
        }
        return rows;
    }

    static int[] GetTeamTotals(string teamId)
    {
        int[] totals = new int[7];
        foreach (CareerSeasonFixture f in data.seasonFixtures)
        {
            if (f == null || !f.played) continue;
            if (f.homeTeamId == teamId)
            {
                totals[0]++; totals[4] += f.homeGoals; totals[5] += f.awayGoals;
                if (f.homeGoals > f.awayGoals) { totals[1]++; totals[6] += 3; }
                else if (f.homeGoals == f.awayGoals) { totals[2]++; totals[6]++; }
                else totals[3]++;
            }
            else if (f.awayTeamId == teamId)
            {
                totals[0]++; totals[4] += f.awayGoals; totals[5] += f.homeGoals;
                if (f.awayGoals > f.homeGoals) { totals[1]++; totals[6] += 3; }
                else if (f.awayGoals == f.homeGoals) { totals[2]++; totals[6]++; }
                else totals[3]++;
            }
        }
        return totals;
    }

    public static bool StartNewSeason(string playerTeamId)
    {
        Load();
        if (!data.seasonComplete || string.IsNullOrWhiteSpace(playerTeamId) ||
            data.seasonTeamId != playerTeamId) return false;
        if (data.movementAppliedSeasonNumber < data.seasonNumber)
        {
            string promoted = data.pendingPromotedTeamId;
            string relegated = data.pendingRelegatedTeamId;
            int firstIndex = data.firstDivisionTeamIds.IndexOf(relegated);
            int secondIndex = data.secondDivisionTeamIds.IndexOf(promoted);
            if (firstIndex < 0 || secondIndex < 0 ||
                string.IsNullOrWhiteSpace(promoted) || string.IsNullOrWhiteSpace(relegated))
                return false;
            data.firstDivisionTeamIds[firstIndex] = promoted;
            data.secondDivisionTeamIds[secondIndex] = relegated;
            data.lastPromotedTeamId = promoted;
            data.lastRelegatedTeamId = relegated;
            data.movementAppliedSeasonNumber = data.seasonNumber;
        }
        if (!data.firstDivisionTeamIds.Contains(playerTeamId) &&
            !data.secondDivisionTeamIds.Contains(playerTeamId)) return false;
        data.seasonNumber = AddSaturated(data.seasonNumber, 1);
        data.seasonCurrentRound = 1;
        data.seasonComplete = false;
        data.seasonFixtures = BuildDoubleRoundRobin();
        data.secondDivisionFixtures = BuildSecondDivisionFixtures();
        data.pendingPromotedTeamId = string.Empty;
        data.pendingRelegatedTeamId = string.Empty;
        Save();
        return data.seasonFixtures.Count == data.firstDivisionTeamIds.Count *
            (data.firstDivisionTeamIds.Count - 1) &&
            data.secondDivisionFixtures.Count == SecondDivisionRoundCount;
    }

    public static string GetTeamNameById(string teamId)
    {
        for (int i = 0; i < BeALegendTeamCatalog.MatchTeamCount; i++)
            if (BeALegendTeamCatalog.GetMatchTeamStableId(i) == teamId)
                return BeALegendTeamCatalog.GetMatchTeamName(i);
        return "UNKNOWN CLUB";
    }

    public static List<string> BuildStandings()
    {
        Load();
        List<string> ids = new List<string>();
        Dictionary<string, int[]> table = new Dictionary<string, int[]>();
        foreach (string id in data.firstDivisionTeamIds)
        {
            ids.Add(id); table[id] = new int[7]; // P W D L GF GA PTS
        }
        foreach (CareerSeasonFixture f in data.seasonFixtures)
        {
            if (f == null || !f.played || !table.ContainsKey(f.homeTeamId) ||
                !table.ContainsKey(f.awayTeamId)) continue;
            int[] h = table[f.homeTeamId], a = table[f.awayTeamId];
            h[0]++; a[0]++; h[4] += f.homeGoals; h[5] += f.awayGoals;
            a[4] += f.awayGoals; a[5] += f.homeGoals;
            if (f.homeGoals > f.awayGoals) { h[1]++; a[3]++; h[6] += 3; }
            else if (f.homeGoals < f.awayGoals) { a[1]++; h[3]++; a[6] += 3; }
            else { h[2]++; a[2]++; h[6]++; a[6]++; }
        }
        ids.Sort((x,y) => {
            int pts = table[y][6].CompareTo(table[x][6]);
            if (pts != 0) return pts;
            int gdX = table[x][4] - table[x][5], gdY = table[y][4] - table[y][5];
            int gd = gdY.CompareTo(gdX);
            return gd != 0 ? gd : string.CompareOrdinal(GetTeamNameById(x), GetTeamNameById(y));
        });
        List<string> rows = new List<string>();
        for (int i=0;i<ids.Count;i++) {
            int[] v=table[ids[i]];
            rows.Add((i+1).ToString("00")+" "+GetTeamNameById(ids[i])+
                "  P:"+v[0]+" W:"+v[1]+" D:"+v[2]+" L:"+v[3]+" GD:"+(v[4]-v[5])+" PTS:"+v[6]);
        }
        return rows;
    }

    public static bool RegisterMatch(string matchId, string homeTeamName,
        string awayTeamName, int homeGoals, int awayGoals)
    {
        Load();
        if (string.IsNullOrWhiteSpace(matchId))
            return false;
        matchId = matchId.Trim();
        if (data.registeredMatchIds.Contains(matchId))
            return false;

        homeGoals = Mathf.Max(0, homeGoals);
        data.registeredMatchIds.Add(matchId);
        awayGoals = Mathf.Max(0, awayGoals);
        data.recentMatches.Insert(0, new CareerMatchResult
        {
            matchId = matchId,
            homeTeamName = string.IsNullOrWhiteSpace(homeTeamName) ? "HOME" : homeTeamName.Trim(),
            awayTeamName = string.IsNullOrWhiteSpace(awayTeamName) ? "AWAY" : awayTeamName.Trim(),
            homeGoals = homeGoals,
            awayGoals = awayGoals,
            completedUtcTicks = DateTime.UtcNow.Ticks
        });
        if (data.recentMatches.Count > 25)
            data.recentMatches.RemoveRange(25, data.recentMatches.Count - 25);

        data.appearances = AddSaturated(data.appearances, 1);
        data.experience = AddSaturated(data.experience, 100);
        data.coins = AddSaturated(data.coins, 25);

        if (homeGoals > awayGoals)
        {
            data.wins = AddSaturated(data.wins, 1);
            data.experience = AddSaturated(data.experience, 100);
            data.coins = AddSaturated(data.coins, 50);
        }
        else if (homeGoals == awayGoals)
        {
            data.draws = AddSaturated(data.draws, 1);
            data.experience = AddSaturated(data.experience, 40);
            data.coins = AddSaturated(data.coins, 20);
        }
        else
        {
            data.losses = AddSaturated(data.losses, 1);
        }
        RecalculateLevel();
        Save();
        return true;
    }

    /// <summary>
    /// Commits the match history, player rewards, and an optional season fixture
    /// in one career-save write. Also repairs saves produced by the former
    /// two-step flow, where RegisterMatch succeeded but the fixture write did not.
    /// </summary>
    public static bool RegisterCompletedMatch(string matchId, string fixtureId,
        string homeTeamName, string awayTeamName, int homeGoals, int awayGoals)
    {
        Load();
        if (string.IsNullOrWhiteSpace(matchId))
            return false;
        matchId = matchId.Trim();

        CareerSeasonFixture fixture = null;
        if (!string.IsNullOrWhiteSpace(fixtureId))
        {
            fixtureId = fixtureId.Trim();
            if (!string.Equals(fixtureId, matchId, StringComparison.Ordinal) ||
                homeGoals < 0 || awayGoals < 0)
                return false;
            foreach (CareerSeasonFixture candidate in data.seasonFixtures)
                if (candidate != null && string.Equals(candidate.fixtureId, fixtureId,
                    StringComparison.Ordinal))
                {
                    fixture = candidate;
                    break;
                }
            if (fixture == null && data.secondDivisionFixtures != null)
                foreach (CareerSeasonFixture candidate in data.secondDivisionFixtures)
                    if (candidate != null && string.Equals(candidate.fixtureId, fixtureId,
                        StringComparison.Ordinal))
                    {
                        fixture = candidate;
                        break;
                    }
            if (fixture != null && fixture.played)
                return false;
        }

        bool alreadyRegistered = data.registeredMatchIds.Contains(matchId);
        if (alreadyRegistered)
        {
            // Recover the old split-save failure without granting appearance,
            // XP, coins, or result rewards a second time.
            if (fixture == null)
                return false;
            fixture.homeGoals = homeGoals;
            fixture.awayGoals = awayGoals;
            fixture.matchId = matchId;
            fixture.played = true;
            CompleteSeasonRound(fixture.round);
            Save();
            return true;
        }

        homeGoals = Mathf.Max(0, homeGoals);
        awayGoals = Mathf.Max(0, awayGoals);
        data.registeredMatchIds.Add(matchId);
        data.recentMatches.Insert(0, new CareerMatchResult
        {
            matchId = matchId,
            homeTeamName = string.IsNullOrWhiteSpace(homeTeamName) ? "HOME" : homeTeamName.Trim(),
            awayTeamName = string.IsNullOrWhiteSpace(awayTeamName) ? "AWAY" : awayTeamName.Trim(),
            homeGoals = homeGoals,
            awayGoals = awayGoals,
            completedUtcTicks = DateTime.UtcNow.Ticks
        });
        if (data.recentMatches.Count > 25)
            data.recentMatches.RemoveRange(25, data.recentMatches.Count - 25);

        data.appearances = AddSaturated(data.appearances, 1);
        data.experience = AddSaturated(data.experience, 100);
        data.coins = AddSaturated(data.coins, 25);
        // League rewards belong to the career club, not automatically to the
        // home side. Friendly matches keep the established home-side fallback.
        bool careerClubIsAway = fixture != null &&
            !string.IsNullOrWhiteSpace(data.seasonTeamId) &&
            string.Equals(fixture.awayTeamId, data.seasonTeamId, StringComparison.Ordinal);
        int careerGoals = careerClubIsAway ? awayGoals : homeGoals;
        int opponentGoals = careerClubIsAway ? homeGoals : awayGoals;
        if (careerGoals > opponentGoals)
        {
            data.wins = AddSaturated(data.wins, 1);
            data.experience = AddSaturated(data.experience, 100);
            data.coins = AddSaturated(data.coins, 50);
        }
        else if (careerGoals == opponentGoals)
        {
            data.draws = AddSaturated(data.draws, 1);
            data.experience = AddSaturated(data.experience, 40);
            data.coins = AddSaturated(data.coins, 20);
        }
        else
        {
            data.losses = AddSaturated(data.losses, 1);
        }

        if (fixture != null)
        {
            fixture.homeGoals = homeGoals;
            fixture.awayGoals = awayGoals;
            fixture.matchId = matchId;
            fixture.played = true;
            CompleteSeasonRound(fixture.round);
        }

        RecalculateLevel();
        Save();
        return true;
    }

    /// <summary>
    /// Replaces a match's player-stat snapshot by stable player identity.
    /// Repeated full-time callbacks are safe and cannot duplicate a player's row.
    /// </summary>
    public static bool RegisterMatchPlayerStats(string matchId,
        IList<CareerMatchPlayerStats> playerStats)
    {
        Load();
        if (string.IsNullOrWhiteSpace(matchId) || playerStats == null)
            return false;
        CareerMatchResult result = data.recentMatches.Find(x =>
            x != null && string.Equals(x.matchId, matchId.Trim(), StringComparison.Ordinal));
        if (result == null)
            return false;

        Dictionary<string, CareerMatchPlayerStats> previous =
            new Dictionary<string, CareerMatchPlayerStats>(StringComparer.Ordinal);
        if (result.playerStats != null)
            for (int i = 0; i < result.playerStats.Count; i++)
            {
                CareerMatchPlayerStats old = result.playerStats[i];
                if (old != null && !string.IsNullOrWhiteSpace(old.playerId))
                    previous[old.playerId.Trim()] = old;
            }

        List<CareerMatchPlayerStats> replacement = new List<CareerMatchPlayerStats>();
        HashSet<string> seen = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < playerStats.Count; i++)
        {
            CareerMatchPlayerStats source = playerStats[i];
            if (source == null || string.IsNullOrWhiteSpace(source.playerId) ||
                !seen.Add(source.playerId.Trim()))
                continue;
            replacement.Add(new CareerMatchPlayerStats
            {
                playerId = source.playerId.Trim(),
                playerName = string.IsNullOrWhiteSpace(source.playerName)
                    ? source.playerId.Trim() : source.playerName.Trim(),
                isHome = source.isHome,
                goals = Mathf.Max(0, source.goals),
                shots = Mathf.Max(0, source.shots),
                shotsOnTarget = Mathf.Clamp(source.shotsOnTarget, 0, Mathf.Max(0, source.shots)),
                interceptions = Mathf.Max(0, source.interceptions),
                ballRecoveries = Mathf.Max(0, source.ballRecoveries),
                passes = Mathf.Max(0, source.passes),
                completedPasses = Mathf.Clamp(source.completedPasses, 0, Mathf.Max(0, source.passes)),
                failedPasses = Mathf.Clamp(source.failedPasses, 0, Mathf.Max(0, source.passes) - Mathf.Clamp(source.completedPasses, 0, Mathf.Max(0, source.passes))),
                successfulTackles = Mathf.Max(0, source.successfulTackles),
                dribbles = Mathf.Max(0, source.dribbles)
            });
        }

        HashSet<string> allPlayerIds = new HashSet<string>(previous.Keys, StringComparer.Ordinal);
        for (int i = 0; i < replacement.Count; i++)
            allPlayerIds.Add(replacement[i].playerId);
        foreach (string playerId in allPlayerIds)
        {
            CareerMatchPlayerStats oldStats;
            previous.TryGetValue(playerId, out oldStats);
            CareerMatchPlayerStats newStats = replacement.Find(x =>
                string.Equals(x.playerId, playerId, StringComparison.Ordinal));
            CareerPlayerCareerStats aggregate = data.playerCareerStats.Find(x =>
                x != null && string.Equals(x.playerId, playerId, StringComparison.Ordinal));
            if (aggregate == null)
            {
                aggregate = new CareerPlayerCareerStats { playerId = playerId };
                data.playerCareerStats.Add(aggregate);
            }
            aggregate.playerName = newStats != null ? newStats.playerName :
                (oldStats != null ? oldStats.playerName : playerId);
            if (result.careerPlayerTotalsApplied)
            {
                ApplyCareerPlayerStatDelta(aggregate, oldStats, -1);
                if (oldStats != null) aggregate.matchesTracked = Mathf.Max(0, aggregate.matchesTracked - 1);
            }
            if (newStats != null)
            {
                ApplyCareerPlayerStatDelta(aggregate, newStats, 1);
                aggregate.matchesTracked = AddSaturated(aggregate.matchesTracked, 1);
            }
        }

        result.playerStats = replacement;
        result.careerPlayerTotalsApplied = true;
        Save();
        return true;
    }

    static void ApplyCareerPlayerStatDelta(CareerPlayerCareerStats target,
        CareerMatchPlayerStats source, int direction)
    {
        if (target == null || source == null) return;
        target.goals = ApplyCareerDelta(target.goals, source.goals, direction);
        target.shots = ApplyCareerDelta(target.shots, source.shots, direction);
        target.shotsOnTarget = ApplyCareerDelta(target.shotsOnTarget, source.shotsOnTarget, direction);
        target.passes = ApplyCareerDelta(target.passes, source.passes, direction);
        target.completedPasses = ApplyCareerDelta(target.completedPasses, source.completedPasses, direction);
        target.failedPasses = ApplyCareerDelta(target.failedPasses, source.failedPasses, direction);
        target.successfulTackles = ApplyCareerDelta(target.successfulTackles, source.successfulTackles, direction);
        target.interceptions = ApplyCareerDelta(target.interceptions, source.interceptions, direction);
        target.ballRecoveries = ApplyCareerDelta(target.ballRecoveries, source.ballRecoveries, direction);
        target.dribbles = ApplyCareerDelta(target.dribbles, source.dribbles, direction);
    }

    static int ApplyCareerDelta(int current, int amount, int direction)
    {
        long value = (long)Mathf.Max(0, current) +
            (long)Mathf.Max(0, amount) * direction;
        return (int)Math.Max(0L, Math.Min((long)int.MaxValue, value));
    }

    // Compatibility entry point for older callers that do not own a match identity.
    public static void RegisterMatch(int homeGoals, int awayGoals)
    {
        RegisterMatch(Guid.NewGuid().ToString("N"), "HOME", "AWAY",
            homeGoals, awayGoals);
    }
    static void RecalculateLevel()
    {
        const int maxCareerLevel = 1000000;
        long level = Math.Max(1, Math.Min(data.level, maxCareerLevel));
        long experience = Math.Max(0, data.experience);

        while (level < maxCareerLevel)
        {
            long required = 250L + (level - 1L) * 100L;
            if (experience < required)
                break;

            experience -= required;
            level++;
        }

        data.level = (int)level;
        data.experience = (int)Math.Min(int.MaxValue, experience);
    }
    /// <summary>
    /// Builds a deterministic observation board from real catalogued players at
    /// other clubs. These are scouting targets, not free agents or transfer offers.
    /// </summary>
    public static void EnsureScoutingBoard(string currentClubId)
    {
        Load();
        NormalizeData();
        if (string.IsNullOrWhiteSpace(currentClubId) || data.scoutingTargets.Count > 0)
            return;
        for (int clubIndex = 0; clubIndex < BeALegendTeamCatalog.MatchTeamCount; clubIndex++)
        {
            string clubId = BeALegendTeamCatalog.GetMatchTeamStableId(clubIndex);
            if (string.IsNullOrWhiteSpace(clubId) ||
                string.Equals(clubId, currentClubId, StringComparison.Ordinal))
                continue;
            // Two fixed squad slots per rival club keep the initial board compact
            // and reproducible. The player ID comes from the catalog, never the list index.
            int[] observedShirts = { 9, 11 };
            for (int slot = 0; slot < observedShirts.Length; slot++)
            {
                int shirt = observedShirts[slot];
                string playerId = BeALegendTeamCatalog.GetMatchStablePlayerId(clubIndex, shirt);
                if (string.IsNullOrWhiteSpace(playerId) ||
                    data.scoutingTargets.Exists(x => x != null && x.playerId == playerId))
                    continue;
                data.scoutingTargets.Add(new CareerScoutingTarget
                {
                    playerId = playerId,
                    playerName = BeALegendTeamCatalog.GetMatchPlayerName(clubIndex, shirt),
                    clubId = clubId,
                    shirtNumber = shirt,
                    scoutingStage = 0
                });
            }
        }
        Save();
    }

    public static bool AdvanceScoutingReport(string playerId)
    {
        Load();
        NormalizeData();
        if (string.IsNullOrWhiteSpace(playerId)) return false;
        CareerScoutingTarget target = data.scoutingTargets.Find(x =>
            x != null && string.Equals(x.playerId, playerId, StringComparison.Ordinal));
        if (target == null || target.scoutingStage >= 3) return false;
        target.scoutingStage++;
        Save();
        return true;
    }

    public static string GetScoutingStageLabel(int stage)
    {
        switch (Mathf.Clamp(stage, 0, 3))
        {
            case 0: return "NOT SCOUTED";
            case 1: return "IDENTITY VERIFIED";
            case 2: return "SQUAD CONTEXT CHECKED";
            default: return "REPORT COMPLETE";
        }
    }

    public static bool CreateTransferOffer(string playerId, string buyingClubId)
    {
        Load();
        NormalizeData();
        if (string.IsNullOrWhiteSpace(playerId) || string.IsNullOrWhiteSpace(buyingClubId) ||
            !BeALegendTeamCatalog.IsKnownMatchTeamId(buyingClubId) ||
            !IsFirstDivisionTeam(buyingClubId) && !IsSecondDivisionTeam(buyingClubId))
            return false;
        CareerScoutingTarget prospect = data.scoutingTargets.Find(x =>
            x != null && x.playerId == playerId && x.scoutingStage >= 2);
        if (prospect == null || prospect.clubId == buyingClubId ||
            !BeALegendTeamCatalog.IsKnownMatchTeamId(prospect.clubId) ||
            data.transferOffers.Exists(x => x != null && x.playerId == playerId && x.status == 0) ||
            data.playerContracts.Exists(x => x != null && x.playerId == playerId && x.active))
            return false;
        // These are prototype negotiation terms, not an estimate of real player value.
        CareerTransferOffer previousOffer = data.transferOffers.Find(x =>
            x != null && x.playerId == playerId);
        if (previousOffer == null)
        {
            previousOffer = new CareerTransferOffer();
            data.transferOffers.Add(previousOffer);
        }
        previousOffer.playerId = prospect.playerId;
        previousOffer.playerName = prospect.playerName;
        previousOffer.sellingClubId = prospect.clubId;
        previousOffer.buyingClubId = buyingClubId;
        previousOffer.transferFee = 250;
        previousOffer.weeklyWage = 15;
        previousOffer.contractSeasons = 2;
        previousOffer.status = 0;
        Save();
        return true;
    }

    public static bool RespondToTransferOffer(string playerId, bool accept)
    {
        Load();
        NormalizeData();
        if (string.IsNullOrWhiteSpace(playerId)) return false;
        CareerTransferOffer offer = data.transferOffers.Find(x =>
            x != null && x.playerId == playerId && x.status == 0);
        if (offer == null) return false;
        if (accept)
        {
            CareerScoutingTarget source = data.scoutingTargets.Find(x =>
                x != null && x.playerId == playerId);
            if (data.clubTransferBudget < offer.transferFee ||
                data.playerContracts.Exists(x => x != null && x.playerId == playerId && x.active) ||
                source == null || source.clubId != offer.sellingClubId ||
                !BeALegendTeamCatalog.IsKnownMatchTeamId(offer.sellingClubId) ||
                !BeALegendTeamCatalog.IsKnownMatchTeamId(offer.buyingClubId))
                return false;
            data.clubTransferBudget -= offer.transferFee;
            data.playerContracts.Add(new CareerPlayerContract
            {
                playerId = offer.playerId,
                playerName = offer.playerName,
                previousClubId = offer.sellingClubId,
                clubId = offer.buyingClubId,
                transferFee = offer.transferFee,
                weeklyWage = offer.weeklyWage,
                remainingSeasons = offer.contractSeasons,
                active = true
            });
            CareerRosterAssignment assignment = data.rosterAssignments.Find(x =>
                x != null && x.playerId == playerId);
            if (assignment == null)
            {
                assignment = new CareerRosterAssignment
                {
                    playerId = offer.playerId,
                    playerName = offer.playerName,
                    originalClubId = offer.sellingClubId,
                    currentClubId = offer.buyingClubId,
                    originalShirtNumber = source.shirtNumber,
                    preferredShirtNumber = source.shirtNumber,
                    active = true
                };
                data.rosterAssignments.Add(assignment);
            }
            else
            {
                assignment.currentClubId = offer.buyingClubId;
                assignment.active = true;
            }
            offer.status = 1;
        }
        else
        {
            offer.status = 2;
        }
        Save();
        return true;
    }

    public static string GetRegisteredPlayerClubId(string playerId)
    {
        Load();
        if (string.IsNullOrWhiteSpace(playerId)) return string.Empty;
        CareerPlayerContract contract = data.playerContracts.Find(x =>
            x != null && x.playerId == playerId && x.active);
        return contract != null ? contract.clubId : string.Empty;
    }

    static void NormalizeSquadSelectionIds(List<string> starters, List<string> substitutes, List<int> starterRoles, List<int> substituteRoles)
    {
        HashSet<string> seen = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < starters.Count;)
        {
            string id = starters[i] == null ? string.Empty : starters[i].Trim();
            if (string.IsNullOrWhiteSpace(id) || !seen.Add(id))
            {
                starters.RemoveAt(i);
                if (i < starterRoles.Count) starterRoles.RemoveAt(i);
                continue;
            }
            starters[i] = id;
            i++;
        }
        for (int i = 0; i < substitutes.Count;)
        {
            string id = substitutes[i] == null ? string.Empty : substitutes[i].Trim();
            if (string.IsNullOrWhiteSpace(id) || !seen.Add(id))
            {
                substitutes.RemoveAt(i);
                if (i < substituteRoles.Count) substituteRoles.RemoveAt(i);
                continue;
            }
            substitutes[i] = id;
            i++;
        }
    }

    static CareerClubSquadSelection CloneSquadSelection(CareerClubSquadSelection source)
    {
        if (source == null) return null;
        CareerClubSquadSelection clone = new CareerClubSquadSelection
        {
            clubId = source.clubId,
            startingXI = source.startingXI != null
                ? new List<string>(source.startingXI) : new List<string>(),
            substitutes = source.substitutes != null
                ? new List<string>(source.substitutes) : new List<string>(),
            startingRoles = source.startingRoles != null
                ? new List<int>(source.startingRoles) : new List<int>(),
            substituteRoles = source.substituteRoles != null
                ? new List<int>(source.substituteRoles) : new List<int>(),
            formationPositions = new List<CareerFormationPlayerPosition>()
        };
        if (source.formationPositions != null)
            for (int i = 0; i < source.formationPositions.Count; i++)
            {
                CareerFormationPlayerPosition position = source.formationPositions[i];
                if (position == null) continue;
                clone.formationPositions.Add(new CareerFormationPlayerPosition
                {
                    playerId = position.playerId,
                    localX = position.localX,
                    lateralZ = position.lateralZ
                });
            }
        return clone;
    }

    public static CareerClubSquadSelection GetCareerSquadSelection(string clubId)
    {
        Load();
        NormalizeData();
        if (!BeALegendTeamCatalog.IsKnownMatchTeamId(clubId)) return null;
        int teamIndex = -1;
        for (int i = 0; i < BeALegendTeamCatalog.MatchTeamCount; i++)
            if (BeALegendTeamCatalog.GetMatchTeamStableId(i) == clubId)
            { teamIndex = i; break; }
        if (teamIndex < 0) return null;
        CareerClubSquadSelection selection = data.clubSquadSelections.Find(x =>
            x != null && x.clubId == clubId);
        if (selection == null)
        {
            selection = new CareerClubSquadSelection { clubId = clubId };
            for (int shirt = 1; shirt <= BeALegendTeamCatalog.SquadSize; shirt++)
            {
                string playerId = BeALegendTeamCatalog.GetMatchStablePlayerId(teamIndex, shirt);
                if (string.IsNullOrWhiteSpace(playerId)) continue;
                if (selection.startingXI.Count < 11)
                    selection.startingXI.Add(playerId);
                else if (selection.substitutes.Count < 5)
                    selection.substitutes.Add(playerId);
            }
            data.clubSquadSelections.Add(selection);
            Save();
        }
        bool reconciled = false;
        HashSet<string> availableIds = new HashSet<string>(StringComparer.Ordinal);
        for (int shirt = 1; shirt <= BeALegendTeamCatalog.SquadSize; shirt++)
        {
            string availableId = BeALegendTeamCatalog.GetMatchStablePlayerId(teamIndex, shirt);
            if (!string.IsNullOrWhiteSpace(availableId)) availableIds.Add(availableId);
        }
        for (int i = selection.startingXI.Count - 1; i >= 0; i--)
            if (!availableIds.Contains(selection.startingXI[i]))
            {
                selection.startingXI.RemoveAt(i);
                if (i < selection.startingRoles.Count) selection.startingRoles.RemoveAt(i);
                reconciled = true;
            }
        for (int i = selection.substitutes.Count - 1; i >= 0; i--)
            if (!availableIds.Contains(selection.substitutes[i]) ||
                selection.startingXI.Contains(selection.substitutes[i]))
            {
                selection.substitutes.RemoveAt(i);
                if (i < selection.substituteRoles.Count) selection.substituteRoles.RemoveAt(i);
                reconciled = true;
            }
        HashSet<string> selectedIds = new HashSet<string>(selection.startingXI, StringComparer.Ordinal);
        selectedIds.UnionWith(selection.substitutes);
        for (int shirt = 1; shirt <= BeALegendTeamCatalog.SquadSize; shirt++)
        {
            string availableId = BeALegendTeamCatalog.GetMatchStablePlayerId(teamIndex, shirt);
            if (string.IsNullOrWhiteSpace(availableId) || !selectedIds.Add(availableId)) continue;
            if (selection.startingXI.Count < 11)
            {
                selection.startingXI.Add(availableId);
                selection.startingRoles.Add(-1);
            }
            else if (selection.substitutes.Count < 5)
            {
                selection.substitutes.Add(availableId);
                selection.substituteRoles.Add(-1);
            }
            else
                break;
            reconciled = true;
        }
        if (reconciled) Save();
        return CloneSquadSelection(selection);
    }

    public static int GetCareerSquadRole(string clubId, int starterIndex)
    {
        CareerClubSquadSelection selection = GetCareerSquadSelection(clubId);
        if (selection == null || selection.startingRoles == null ||
            starterIndex < 0 || starterIndex >= selection.startingRoles.Count)
            return -1;
        return selection.startingRoles[starterIndex];
    }

    public static bool SetCareerSquadRole(string clubId, int starterIndex, int role)
    {
        Load();
        NormalizeData();
        if (!BeALegendTeamCatalog.IsKnownMatchTeamId(clubId) ||
            role < -1 || role >= Enum.GetValues(typeof(FootballerTacticalRole)).Length)
            return false;
        CareerClubSquadSelection selection = data.clubSquadSelections.Find(x =>
            x != null && x.clubId == clubId);
        if (selection == null)
        {
            GetCareerSquadSelection(clubId);
            selection = data.clubSquadSelections.Find(x => x != null && x.clubId == clubId);
        }
        if (selection == null || starterIndex < 0 ||
            starterIndex >= selection.startingXI.Count) return false;
        if (starterIndex == 0 && role != (int)FootballerTacticalRole.Goalkeeper)
            return false;
        if (starterIndex > 0 && role == (int)FootballerTacticalRole.Goalkeeper)
            return false;
        while (selection.startingRoles.Count < selection.startingXI.Count)
            selection.startingRoles.Add(-1);
        selection.startingRoles[starterIndex] = role;
        Save();
        return true;
    }

    public static bool GetCareerFormationPosition(string clubId, string playerId,
        out Vector3 localPosition)
    {
        localPosition = Vector3.zero;
        CareerClubSquadSelection selection = GetCareerSquadSelection(clubId);
        if (selection == null || string.IsNullOrWhiteSpace(playerId) ||
            selection.formationPositions == null) return false;
        CareerFormationPlayerPosition saved = selection.formationPositions.Find(x =>
            x != null && x.playerId == playerId);
        if (saved == null) return false;
        localPosition = new Vector3(saved.localX, 0.9f, saved.lateralZ);
        return true;
    }

    public static bool SetCareerFormationPosition(string clubId, string playerId,
        float localX, float lateralZ)
    {
        Load();
        NormalizeData();
        if (!BeALegendTeamCatalog.IsKnownMatchTeamId(clubId) ||
            string.IsNullOrWhiteSpace(playerId) ||
            float.IsNaN(localX) || float.IsInfinity(localX) ||
            float.IsNaN(lateralZ) || float.IsInfinity(lateralZ)) return false;
        CareerClubSquadSelection selection = data.clubSquadSelections.Find(x =>
            x != null && x.clubId == clubId);
        if (selection == null)
        {
            GetCareerSquadSelection(clubId);
            selection = data.clubSquadSelections.Find(x => x != null && x.clubId == clubId);
        }
        if (selection == null || selection.startingXI == null) return false;
        int starterIndex = selection.startingXI.IndexOf(playerId);
        if (starterIndex < 0) return false;
        bool goalkeeper = starterIndex == 0;
        localX = Mathf.Clamp(localX, goalkeeper ? 40f : -44f, goalkeeper ? 49f : 39f);
        lateralZ = Mathf.Clamp(lateralZ, goalkeeper ? -7.32f : -33.5f,
            goalkeeper ? 7.32f : 33.5f);
        if (selection.formationPositions == null)
            selection.formationPositions = new List<CareerFormationPlayerPosition>();
        for (int i = 0; i < selection.formationPositions.Count; i++)
        {
            CareerFormationPlayerPosition other = selection.formationPositions[i];
            if (other == null || other.playerId == playerId ||
                !selection.startingXI.Contains(other.playerId)) continue;
            float dx = other.localX - localX;
            float dz = other.lateralZ - lateralZ;
            if (dx * dx + dz * dz < 16f) return false;
        }
        CareerFormationPlayerPosition saved = selection.formationPositions.Find(x =>
            x != null && x.playerId == playerId);
        if (saved == null)
        {
            saved = new CareerFormationPlayerPosition { playerId = playerId };
            selection.formationPositions.Add(saved);
        }
        saved.localX = localX;
        saved.lateralZ = lateralZ;
        Save();
        return true;
    }

    public static bool ResetCareerFormationPosition(string clubId, string playerId)
    {
        Load();
        NormalizeData();
        CareerClubSquadSelection selection = data.clubSquadSelections.Find(x =>
            x != null && x.clubId == clubId);
        if (selection == null || selection.formationPositions == null) return false;
        int removed = selection.formationPositions.RemoveAll(x =>
            x != null && x.playerId == playerId);
        if (removed <= 0) return false;
        Save();
        return true;
    }

    public static int GetCareerSubstituteRole(string clubId, int substituteIndex)
    {
        CareerClubSquadSelection selection = GetCareerSquadSelection(clubId);
        if (selection == null || selection.substituteRoles == null ||
            substituteIndex < 0 || substituteIndex >= selection.substituteRoles.Count)
            return -1;
        return selection.substituteRoles[substituteIndex];
    }

    public static bool SetCareerSubstituteRole(string clubId, int substituteIndex, int role)
    {
        Load();
        NormalizeData();
        if (!BeALegendTeamCatalog.IsKnownMatchTeamId(clubId) ||
            role < -1 || role >= Enum.GetValues(typeof(FootballerTacticalRole)).Length ||
            role == (int)FootballerTacticalRole.Goalkeeper)
            return false;
        CareerClubSquadSelection selection = data.clubSquadSelections.Find(x =>
            x != null && x.clubId == clubId);
        if (selection == null)
        {
            GetCareerSquadSelection(clubId);
            selection = data.clubSquadSelections.Find(x => x != null && x.clubId == clubId);
        }
        if (selection == null || substituteIndex < 0 ||
            substituteIndex >= selection.substitutes.Count) return false;
        while (selection.substituteRoles.Count < selection.substitutes.Count)
            selection.substituteRoles.Add(-1);
        selection.substituteRoles[substituteIndex] = role;
        Save();
        return true;
    }

    public static bool SwapCareerSquadPlayers(string clubId, int starterIndex, int substituteIndex)
    {
        Load();
        NormalizeData();
        if (!BeALegendTeamCatalog.IsKnownMatchTeamId(clubId)) return false;
        CareerClubSquadSelection selection = data.clubSquadSelections.Find(x =>
            x != null && x.clubId == clubId);
        if (selection == null)
        {
            GetCareerSquadSelection(clubId);
            selection = data.clubSquadSelections.Find(x => x != null && x.clubId == clubId);
        }
        if (selection == null || selection.startingXI == null || selection.substitutes == null ||
            starterIndex < 0 || starterIndex >= selection.startingXI.Count ||
            substituteIndex < 0 || substituteIndex >= selection.substitutes.Count)
            return false;
        string starterId = selection.startingXI[starterIndex];
        string substituteId = selection.substitutes[substituteIndex];
        if (string.IsNullOrWhiteSpace(starterId) || string.IsNullOrWhiteSpace(substituteId) ||
            BeALegendTeamCatalog.GetMatchRosterSlotForPlayer(starterId,
                GetMatchTeamIndex(clubId)) < 0 ||
            BeALegendTeamCatalog.GetMatchRosterSlotForPlayer(substituteId,
                GetMatchTeamIndex(clubId)) < 0)
            return false;
        selection.startingXI[starterIndex] = substituteId;
        selection.substitutes[substituteIndex] = starterId;
        while (selection.startingRoles.Count < selection.startingXI.Count)
            selection.startingRoles.Add(-1);
        while (selection.substituteRoles.Count < selection.substitutes.Count)
            selection.substituteRoles.Add(-1);
        int starterRole = selection.startingRoles[starterIndex];
        selection.startingRoles[starterIndex] = selection.substituteRoles[substituteIndex];
        selection.substituteRoles[substituteIndex] = starterRole;
        Save();
        return true;
    }

    static int GetMatchTeamIndex(string clubId)
    {
        for (int i = 0; i < BeALegendTeamCatalog.MatchTeamCount; i++)
            if (BeALegendTeamCatalog.GetMatchTeamStableId(i) == clubId) return i;
        return -1;
    }

    public static List<CareerRosterAssignment> GetRosterAssignments()
    {
        Load();
        List<CareerRosterAssignment> result = new List<CareerRosterAssignment>();
        if (data.rosterAssignments == null) return result;
        foreach (CareerRosterAssignment assignment in data.rosterAssignments)
        {
            if (assignment == null || !assignment.active ||
                string.IsNullOrWhiteSpace(assignment.playerId))
                continue;
            result.Add(JsonUtility.FromJson<CareerRosterAssignment>(
                JsonUtility.ToJson(assignment)));
        }
        return result;
    }

    public static CareerRosterAssignment GetRosterAssignment(string playerId)
    {
        Load();
        if (string.IsNullOrWhiteSpace(playerId)) return null;
        CareerRosterAssignment assignment = data.rosterAssignments.Find(x =>
            x != null && x.playerId == playerId && x.active);
        return assignment == null ? null : JsonUtility.FromJson<CareerRosterAssignment>(
            JsonUtility.ToJson(assignment));
    }

    public static string GetEffectiveRosterClubId(string playerId, string fallbackClubId)
    {
        CareerRosterAssignment assignment = GetRosterAssignment(playerId);
        return assignment != null ? assignment.currentClubId : fallbackClubId;
    }

    public static string GetTransferOfferStatusLabel(int status)
    {
        switch (Mathf.Clamp(status, 0, 2))
        {
            case 0: return "OFFER PENDING";
            case 1: return "CONTRACT AGREED";
            default: return "OFFER REJECTED";
        }
    }

    public static void Save()
    {
        Load();
        NormalizeData();

        // Rotate only a readable primary save into the backup slot. A corrupt
        // primary must never overwrite the last known-good backup during recovery.
        string previousJson = PlayerPrefs.GetString(SaveKey, "");
        CareerSaveData previousData;
        if (TryParseSave(previousJson, out previousData))
            PlayerPrefs.SetString(BackupKey, JsonUtility.ToJson(previousData));

        PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(data));
        PlayerPrefs.Save();
    }

    public static void ResetCareer()
    {
        data = new CareerSaveData();
        recoveredFromBackup = false;
        // An explicit player reset must not be undone by automatic recovery.
        PlayerPrefs.DeleteKey(SaveKey);
        PlayerPrefs.DeleteKey(BackupKey);
        Save();
    }
}