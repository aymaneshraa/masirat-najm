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
    public static CareerSaveData Data { get { Load(); return data; } }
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
        data.level = Mathf.Max(1, data.level);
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
        int required = 250 + (data.level - 1) * 100;
        while (data.experience >= required) { data.experience -= required; data.level++; required = 250 + (data.level - 1) * 100; }
    }
    public static void Save() { Load(); PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(data)); PlayerPrefs.Save(); }
    public static void ResetCareer() { data = new CareerSaveData(); Save(); }
}