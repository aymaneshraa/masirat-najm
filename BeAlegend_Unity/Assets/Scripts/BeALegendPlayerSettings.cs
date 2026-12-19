using UnityEngine;

/// <summary>
/// Small persistent settings store for the runtime-generated match menu.
/// Values are bounded before they are applied to Unity components.
/// </summary>
public static class BeALegendPlayerSettings
{
    public const string VersionKey = "BE_A_LEGEND_SETTINGS_VERSION";
    const int CurrentVersion = 1;

    public const string MasterVolumeKey = "BE_A_LEGEND_SETTINGS_MASTER_VOLUME";
    public const string CameraHeightKey = "BE_A_LEGEND_SETTINGS_CAMERA_HEIGHT";
    public const string CameraSidelineKey = "BE_A_LEGEND_SETTINGS_CAMERA_SIDELINE";

    public const float DefaultMasterVolume = 1f;
    public const float DefaultCameraHeight = 20f;
    public const float DefaultCameraSideline = -48f;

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

    public static void SetMasterVolume(float value)
    {
        if (!IsFinite(value))
            return;
        PlayerPrefs.SetFloat(MasterVolumeKey, Mathf.Clamp(value, 0f, 1f));
        PlayerPrefs.Save();
    }

    public static void SetCameraHeight(float value)
    {
        if (!IsFinite(value))
            return;
        PlayerPrefs.SetFloat(CameraHeightKey, Mathf.Clamp(value, 12f, 35f));
        PlayerPrefs.Save();
    }

    public static void SetCameraSidelineOffset(float value)
    {
        if (!IsFinite(value))
            return;
        PlayerPrefs.SetFloat(CameraSidelineKey, Mathf.Clamp(value, -70f, -30f));
        PlayerPrefs.Save();
    }
}
