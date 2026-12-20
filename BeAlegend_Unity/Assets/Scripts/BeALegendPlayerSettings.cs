using UnityEngine;

/// <summary>
/// Small persistent settings store for the runtime-generated match menu.
/// Values are bounded before they are applied to Unity components.
/// </summary>
public static class BeALegendPlayerSettings
{
    static bool hasPendingContinuousChanges;
    public const string VersionKey = "BE_A_LEGEND_SETTINGS_VERSION";
    const int CurrentVersion = 2;

    public const string SelectedHomeTeamKey = "BE_A_LEGEND_SETTINGS_HOME_TEAM";
    public const string SelectedAwayTeamKey = "BE_A_LEGEND_SETTINGS_AWAY_TEAM";
    public const string HomeFormationKey = "BE_A_LEGEND_SETTINGS_HOME_FORMATION";
    public const string AwayFormationKey = "BE_A_LEGEND_SETTINGS_AWAY_FORMATION";
    public const string MatchDurationMinutesKey = "BE_A_LEGEND_SETTINGS_MATCH_DURATION_MINUTES";

    public const int DefaultHomeTeam = 0;
    public const int DefaultAwayTeam = 1;
    public const int DefaultHomeFormation = 0;
    public const int DefaultAwayFormation = 0;
    public const float DefaultMatchDurationMinutes = 5f;
    public const float MinimumMatchDurationMinutes = 2f;
    public const float MaximumMatchDurationMinutes = 90f;

    public const string MasterVolumeKey = "BE_A_LEGEND_SETTINGS_MASTER_VOLUME";
    public const string CameraHeightKey = "BE_A_LEGEND_SETTINGS_CAMERA_HEIGHT";
    public const string CameraSidelineKey = "BE_A_LEGEND_SETTINGS_CAMERA_SIDELINE";

    public const float DefaultMasterVolume = 1f;
    public const float DefaultCameraHeight = 20f;
    public const float DefaultCameraSideline = -48f;

    public static int SelectedHomeTeam =>
        Mathf.Clamp(PlayerPrefs.GetInt(SelectedHomeTeamKey, DefaultHomeTeam),
            0, BeALegendTeamCatalog.MatchTeamCount - 1);

    public static int SelectedAwayTeam
    {
        get
        {
            int home = SelectedHomeTeam;
            int away = Mathf.Clamp(PlayerPrefs.GetInt(SelectedAwayTeamKey, DefaultAwayTeam),
                0, BeALegendTeamCatalog.MatchTeamCount - 1);
            return away == home ? (home + 1) % BeALegendTeamCatalog.MatchTeamCount : away;
        }
    }

    public static int HomeFormation =>
        Mathf.Clamp(PlayerPrefs.GetInt(HomeFormationKey, DefaultHomeFormation),
            0, BeALegendTeamCatalog.FormationCount - 1);

    public static int AwayFormation =>
        Mathf.Clamp(PlayerPrefs.GetInt(AwayFormationKey, DefaultAwayFormation),
            0, BeALegendTeamCatalog.FormationCount - 1);

    public static float MatchDurationMinutes =>
        Normalize(PlayerPrefs.GetFloat(MatchDurationMinutesKey, DefaultMatchDurationMinutes),
            DefaultMatchDurationMinutes, MinimumMatchDurationMinutes, MaximumMatchDurationMinutes);

    public static float MasterVolume =>
        Normalize(PlayerPrefs.GetFloat(MasterVolumeKey, DefaultMasterVolume),
            DefaultMasterVolume, 0f, 1f);

    public static float CameraHeight =>
        Normalize(PlayerPrefs.GetFloat(CameraHeightKey, DefaultCameraHeight),
            DefaultCameraHeight, 12f, 35f);

    public static float CameraSidelineOffset =>
        Normalize(PlayerPrefs.GetFloat(CameraSidelineKey, DefaultCameraSideline),
            DefaultCameraSideline, -70f, -30f);

    static bool IsFinite(float value)
    {
        return !float.IsNaN(value) && !float.IsInfinity(value);
    }

    static float Normalize(float value, float fallback, float minimum, float maximum)
    {
        if (!IsFinite(value))
            return fallback;
        return Mathf.Clamp(value, minimum, maximum);
    }

    /// <summary>
    /// Creates missing preference values and repairs invalid/out-of-range data.
    /// Existing valid user preferences are retained.
    /// </summary>
    public static void Load()
    {
        bool changed = false;
        changed |= NormalizeStoredInt(SelectedHomeTeamKey, DefaultHomeTeam, 0,
            BeALegendTeamCatalog.MatchTeamCount - 1);
        changed |= NormalizeStoredInt(SelectedAwayTeamKey, DefaultAwayTeam, 0,
            BeALegendTeamCatalog.MatchTeamCount - 1);
        changed |= NormalizeStoredInt(HomeFormationKey, DefaultHomeFormation, 0,
            BeALegendTeamCatalog.FormationCount - 1);
        changed |= NormalizeStoredInt(AwayFormationKey, DefaultAwayFormation, 0,
            BeALegendTeamCatalog.FormationCount - 1);
        changed |= NormalizeStoredFloat(MatchDurationMinutesKey, DefaultMatchDurationMinutes,
            MinimumMatchDurationMinutes, MaximumMatchDurationMinutes);
        if (PlayerPrefs.GetInt(SelectedHomeTeamKey, DefaultHomeTeam) ==
            PlayerPrefs.GetInt(SelectedAwayTeamKey, DefaultAwayTeam))
        {
            int nextAway = (PlayerPrefs.GetInt(SelectedHomeTeamKey, DefaultHomeTeam) + 1) %
                BeALegendTeamCatalog.MatchTeamCount;
            PlayerPrefs.SetInt(SelectedAwayTeamKey, nextAway);
            changed = true;
        }

        changed |= NormalizeStoredFloat(MasterVolumeKey, DefaultMasterVolume, 0f, 1f);
        changed |= NormalizeStoredFloat(CameraHeightKey, DefaultCameraHeight, 12f, 35f);
        changed |= NormalizeStoredFloat(CameraSidelineKey, DefaultCameraSideline, -70f, -30f);

        if (PlayerPrefs.GetInt(VersionKey, 0) != CurrentVersion)
        {
            PlayerPrefs.SetInt(VersionKey, CurrentVersion);
            changed = true;
        }

        if (changed)
            PlayerPrefs.Save();
    }

    static bool NormalizeStoredInt(string key, int fallback, int minimum, int maximum)
    {
        if (!PlayerPrefs.HasKey(key))
        {
            PlayerPrefs.SetInt(key, fallback);
            return true;
        }

        int stored = PlayerPrefs.GetInt(key, fallback);
        int normalized = Mathf.Clamp(stored, minimum, maximum);
        if (stored == normalized)
            return false;

        PlayerPrefs.SetInt(key, normalized);
        return true;
    }

    public static void SetSelectedTeams(int homeIndex, int awayIndex)
    {
        int home = Mathf.Clamp(homeIndex, 0, BeALegendTeamCatalog.MatchTeamCount - 1);
        int away = Mathf.Clamp(awayIndex, 0, BeALegendTeamCatalog.MatchTeamCount - 1);
        if (away == home)
            away = (home + 1) % BeALegendTeamCatalog.MatchTeamCount;
        PlayerPrefs.SetInt(SelectedHomeTeamKey, home);
        PlayerPrefs.SetInt(SelectedAwayTeamKey, away);
        PlayerPrefs.Save();
    }

    public static void SetFormations(int homeIndex, int awayIndex)
    {
        PlayerPrefs.SetInt(HomeFormationKey,
            Mathf.Clamp(homeIndex, 0, BeALegendTeamCatalog.FormationCount - 1));
        PlayerPrefs.SetInt(AwayFormationKey,
            Mathf.Clamp(awayIndex, 0, BeALegendTeamCatalog.FormationCount - 1));
        PlayerPrefs.Save();
    }

    public static void SetMatchDurationMinutes(float value)
    {
        if (!IsFinite(value))
            return;
        PlayerPrefs.SetFloat(MatchDurationMinutesKey,
            Mathf.Clamp(value, MinimumMatchDurationMinutes, MaximumMatchDurationMinutes));
        hasPendingContinuousChanges = true;
    }

    static bool NormalizeStoredFloat(string key, float fallback, float minimum, float maximum)
    {
        if (!PlayerPrefs.HasKey(key))
        {
            PlayerPrefs.SetFloat(key, fallback);
            return true;
        }

        float stored = PlayerPrefs.GetFloat(key, fallback);
        float normalized = Normalize(stored, fallback, minimum, maximum);
        if (stored.Equals(normalized))
            return false;

        PlayerPrefs.SetFloat(key, normalized);
        return true;
    }

    public static void SavePendingChanges()
    {
        if (!hasPendingContinuousChanges)
            return;
        PlayerPrefs.Save();
        hasPendingContinuousChanges = false;
    }

    public static void SetMasterVolume(float value)
    {
        if (!IsFinite(value))
            return;
        PlayerPrefs.SetFloat(MasterVolumeKey, Mathf.Clamp(value, 0f, 1f));
        hasPendingContinuousChanges = true;
    }

    public static void SetCameraHeight(float value)
    {
        if (!IsFinite(value))
            return;
        PlayerPrefs.SetFloat(CameraHeightKey, Mathf.Clamp(value, 12f, 35f));
        hasPendingContinuousChanges = true;
    }

    public static void SetCameraSidelineOffset(float value)
    {
        if (!IsFinite(value))
            return;
        PlayerPrefs.SetFloat(CameraSidelineKey, Mathf.Clamp(value, -70f, -30f));
        hasPendingContinuousChanges = true;
    }
}
