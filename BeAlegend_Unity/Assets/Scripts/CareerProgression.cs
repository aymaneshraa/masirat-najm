using UnityEngine;
using System;

[Serializable]
public class CareerSaveData
{
    public int level = 1, experience, appearances, wins, draws, losses, goals, coins, shots, passes, successfulTackles, dribbles;
}

public static class CareerProgression
{
    const string SaveKey = "BE_A_LEGEND_CAREER_V1";
    static CareerSaveData data;
    public static CareerSaveData Data { get { Load(); NormalizeData(); return data; } }
    public static void Load()
    {
        if (data != null) return;
        string json = PlayerPrefs.GetString(SaveKey, "");
        try
        {
            data = string.IsNullOrEmpty(json)
                ? new CareerSaveData()
                : JsonUtility.FromJson<CareerSaveData>(json);
        }
        catch (Exception exception)
        {
            Debug.LogWarning("[Be A Legend] Career save could not be parsed; a clean career was created. " + exception.Message);
            data = new CareerSaveData();
        }

        if (data == null)
            data = new CareerSaveData();
        NormalizeData();
    }
    static void NormalizeData()
    {
        if (data == null) data = new CareerSaveData();
        data.level = Mathf.Clamp(data.level, 1, 1000000);
        data.experience = Mathf.Max(0, data.experience);
        data.appearances = Mathf.Max(0, data.appearances);
        data.wins = Mathf.Max(0, data.wins);
        data.draws = Mathf.Max(0, data.draws);
        data.losses = Mathf.Max(0, data.losses);
        data.goals = Mathf.Max(0, data.goals);
        data.coins = Mathf.Max(0, data.coins);
        data.shots = Mathf.Max(0, data.shots);
        data.passes = Mathf.Max(0, data.passes);
        data.successfulTackles = Mathf.Max(0, data.successfulTackles);
        data.dribbles = Mathf.Max(0, data.dribbles);
    }
    public static void RegisterGoal()
    {
        Load(); data.goals++; data.experience += 35; data.coins += 10; RecalculateLevel(); Save();
    }
    public static void RegisterShot()
    {
        Load(); data.shots++; Save();
    }
    public static void RegisterPass()
    {
        Load(); data.passes++; Save();
    }
    public static void RegisterDribble()
    {
        Load(); data.dribbles++; Save();
    }
    public static void RegisterSuccessfulTackle()
    {
        Load(); data.successfulTackles++; data.experience += 5; RecalculateLevel(); Save();
    }
    public static void RegisterMatch(int homeGoals, int awayGoals)
    {
        Load(); data.appearances++; data.experience += 100; data.coins += 25;
        if (homeGoals > awayGoals) { data.wins++; data.experience += 100; data.coins += 50; }
        else if (homeGoals == awayGoals) { data.draws++; data.experience += 40; data.coins += 20; }
        else data.losses++;
        RecalculateLevel(); Save();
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
    public static void Save()
    {
        Load();
        NormalizeData();
        PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(data));
        PlayerPrefs.Save();
    }
    public static void ResetCareer() { data = new CareerSaveData(); Save(); }
}