using UnityEngine;

/// <summary>
/// Fictional club identities and 16-player squads used by the standalone
/// Be A Legend match prototype. Shirt numbers remain stable across formations.
/// </summary>
public static class BeALegendTeamCatalog
{
    public const int TeamCount = 5;
    public const int SquadSize = 16;
    public const int FormationCount = 3;

    static readonly string[] teamNames =
    {
        "CAIRO FALCONS",
        "ALEXANDRIA MARINERS",
        "DELTA ROVERS",
        "CANAL UNITED",
        "DESERT ATHLETIC"
    };

    // These keys are persistence identifiers. Never derive them from array
    // position or display name; both may change without changing player identity.
    static readonly string[] teamStableIds =
    {
        "cairo-falcons",
        "alexandria-mariners",
        "delta-rovers",
        "canal-united",
        "desert-athletic"
    };

    static readonly Color[] teamColors =
    {
        new Color32(25, 75, 190, 255),
        new Color32(205, 45, 55, 255),
        new Color32(25, 145, 85, 255),
        new Color32(225, 165, 35, 255),
        new Color32(45, 48, 62, 255)
    };

    static readonly string[,] playerNames =
    {
        {
            "Omar Nabil", "Karim Fathy", "Hassan Samir", "Adel Mahmoud",
            "Tarek Younis", "Amr Khaled", "Ziad Mostafa", "Mina Nader",
            "Youssef Ashraf", "Seif Hany", "Malik Ibrahim", "Rami Essam",
            "Bassem Wael", "Nour Ehab", "Fares Medhat", "Hady Sherif"
        },
        {
            "Mahmoud Refaat", "Yassin Atef", "Peter Adel", "Ahmed Galal",
            "Moaz Emad", "Fady Naguib", "Ali Hamdy", "Rayan Hossam",
            "Bola Maged", "Khaled Tamer", "Ibrahim Saad", "Mazen Saber",
            "Maroan Lotfy", "Hatem Reda", "Eslam Farid", "Nader Fawzy"
        },
        {
            "Mostafa Riad", "Hussein Osama", "Ramy Kamel", "Ayman Salah",
            "Yahya Waheed", "Mina Sameh", "Othman Badr", "Fouad Nasser",
            "Bilal Hisham", "Sami Galal", "Taha Ezz", "Ragab Anwar",
            "Hossam Refky", "Alaa Saber", "Maged Nabil", "Kareem Sobhy"
        },
        {
            "Youssef Magdy", "Ahmed Fawzy", "Zaki Emad", "Nabil Tarek",
            "Rami Galal", "Ehab Samir", "Sayed Mostafa", "Mazen Adel",
            "Fares Nasser", "Hany Ibrahim", "Badr Mahmoud", "Khalil Ashraf",
            "Nour Hassan", "Tamer Wael", "Adham Saad", "Amr Medhat"
        },
        {
            "Seif Rashed", "Omar Hamdy", "Fady Ashour", "Mina Ezzat",
            "Khaled Mounir", "Ziad Farouk", "Hassan Wael", "Peter Sameh",
            "Tarek Nabil", "Ali Reda", "Yassin Hany", "Bassem Emad",
            "Rayan Atef", "Karim Maged", "Fouad Adel", "Mostafa Hossam"
        }
    };

    // Second-tier clubs are catalogued separately until the career scheduler
    // supports multiple divisions. Keeping them outside TeamCount preserves
    // legacy first-division indices and saved team selections.
    public const int SecondDivisionTeamCount = 2;

    static readonly string[] secondDivisionTeamNames =
    {
        "NILE CAPITAL FC",
        "SINAI RANGERS"
    };

    static readonly string[] secondDivisionTeamIds =
    {
        "nile-capital-fc",
        "sinai-rangers"
    };

    static readonly Color[] secondDivisionTeamColors =
    {
        new Color32(95, 55, 145, 255),
        new Color32(20, 135, 145, 255)
    };

    static readonly string[,] secondDivisionPlayerNames =
    {
        {
            "Maher Taha", "Fouad Samir", "Khaled Nasser", "Bishoy Adel",
            "Hossam Wael", "Ramy Fawzy", "Atef Galal", "Mazen Riad",
            "Saber Amin", "Yehia Emad", "Tamer Lotfy", "Nabil Ezz",
            "Ashraf Hany", "Mina Rauf", "Hady Mostafa", "Amgad Saeed"
        },
        {
            "Salem Younis", "Badr Mahmoud", "Ayman Farag", "Zein Ashour",
            "Rashad Nabil", "Taha Medhat", "Fares Kamel", "Yasser Eid",
            "Maged Soliman", "Nour ElDin Ali", "Hany Saber", "Adel Refaat",
            "Rami Saad", "Karim Anwar", "Sami Hossam", "Emad Fathy"
        }
    };

    static readonly string[] formationNames = { "4-3-3", "4-4-2", "4-2-3-1" };

    public static bool IsValidSecondDivisionTeamIndex(int index)
    {
        return index >= 0 && index < SecondDivisionTeamCount;
    }

    public static string GetSecondDivisionTeamName(int index)
    {
        return IsValidSecondDivisionTeamIndex(index)
            ? secondDivisionTeamNames[index] : "UNKNOWN SECOND DIVISION CLUB";
    }

    public static string GetSecondDivisionTeamStableId(int index)
    {
        return IsValidSecondDivisionTeamIndex(index)
            ? secondDivisionTeamIds[index] : string.Empty;
    }

    public static Color GetSecondDivisionTeamColor(int index)
    {
        return IsValidSecondDivisionTeamIndex(index)
            ? secondDivisionTeamColors[index] : Color.white;
    }

    public static string GetSecondDivisionStablePlayerId(int teamIndex, int shirtNumber)
    {
        if (!IsValidSecondDivisionTeamIndex(teamIndex) ||
            shirtNumber < 1 || shirtNumber > SquadSize) return string.Empty;
        return secondDivisionTeamIds[teamIndex] + ".player." + shirtNumber.ToString("00");
    }

    public static string GetSecondDivisionPlayerName(int teamIndex, int shirtNumber)
    {
        if (!IsValidSecondDivisionTeamIndex(teamIndex) ||
            shirtNumber < 1 || shirtNumber > SquadSize) return string.Empty;
        return secondDivisionPlayerNames[teamIndex, shirtNumber - 1];
    }

    public static bool IsSecondDivisionTeamId(string teamId)
    {
        for (int i = 0; i < SecondDivisionTeamCount; i++)
            if (secondDivisionTeamIds[i] == teamId) return true;
        return false;
    }

    public const int MatchTeamCount = TeamCount + SecondDivisionTeamCount;

    public static bool IsKnownMatchTeamId(string teamId)
    {
        for (int i = 0; i < MatchTeamCount; i++)
            if (GetMatchTeamStableId(i) == teamId) return true;
        return false;
    }

    public static bool IsValidMatchTeamIndex(int index)
    {
        return index >= 0 && index < MatchTeamCount;
    }

    public static bool AreDistinctMatchTeams(int homeIndex, int awayIndex)
    {
        return IsValidMatchTeamIndex(homeIndex) && IsValidMatchTeamIndex(awayIndex) &&
            homeIndex != awayIndex;
    }

    public static int GetNextDistinctMatchTeamIndex(int currentIndex, int otherIndex, int direction)
    {
        if (!IsValidMatchTeamIndex(currentIndex)) currentIndex = 0;
        int stepDirection = direction < 0 ? -1 : 1;
        for (int step = 1; step <= MatchTeamCount; step++)
        {
            int candidate = (currentIndex + stepDirection * step) % MatchTeamCount;
            if (candidate < 0) candidate += MatchTeamCount;
            if (candidate != otherIndex) return candidate;
        }
        return currentIndex;
    }

    public static string GetMatchTeamName(int index)
    {
        if (IsValidTeamIndex(index)) return teamNames[index];
        int secondIndex = index - TeamCount;
        return IsValidSecondDivisionTeamIndex(secondIndex)
            ? secondDivisionTeamNames[secondIndex] : "UNKNOWN CLUB";
    }

    public static string GetMatchTeamStableId(int index)
    {
        if (IsValidTeamIndex(index)) return teamStableIds[index];
        int secondIndex = index - TeamCount;
        return IsValidSecondDivisionTeamIndex(secondIndex)
            ? secondDivisionTeamIds[secondIndex] : string.Empty;
    }

    public static Color GetMatchTeamColor(int index)
    {
        if (IsValidTeamIndex(index)) return teamColors[index];
        int secondIndex = index - TeamCount;
        return IsValidSecondDivisionTeamIndex(secondIndex)
            ? secondDivisionTeamColors[secondIndex] : Color.white;
    }

    public static string GetMatchStablePlayerId(int teamIndex, int shirtNumber)
    {
        if (!IsValidMatchTeamIndex(teamIndex) || shirtNumber < 1 || shirtNumber > SquadSize)
            return string.Empty;
        return teamIndex < TeamCount
            ? GetStablePlayerId(teamIndex, shirtNumber)
            : GetSecondDivisionStablePlayerId(teamIndex - TeamCount, shirtNumber);
    }

    public static string GetMatchPlayerName(int teamIndex, int shirtNumber)
    {
        if (!IsValidMatchTeamIndex(teamIndex) || shirtNumber < 1 || shirtNumber > SquadSize)
            return "UNKNOWN PLAYER";
        return teamIndex < TeamCount
            ? GetPlayerName(teamIndex, shirtNumber)
            : GetSecondDivisionPlayerName(teamIndex - TeamCount, shirtNumber);
    }

    public static bool IsValidTeamIndex(int index)
    {
        return index >= 0 && index < TeamCount;
    }

    public static bool AreDistinctTeams(int homeIndex, int awayIndex)
    {
        return IsValidTeamIndex(homeIndex) && IsValidTeamIndex(awayIndex) &&
            homeIndex != awayIndex;
    }

    public static int GetNextDistinctTeamIndex(int currentIndex, int otherIndex, int direction)
    {
        if (!IsValidTeamIndex(currentIndex))
            currentIndex = 0;
        int stepDirection = direction < 0 ? -1 : 1;
        for (int step = 1; step <= TeamCount; step++)
        {
            int candidate = (currentIndex + stepDirection * step) % TeamCount;
            if (candidate < 0)
                candidate += TeamCount;
            if (candidate != otherIndex)
                return candidate;
        }
        return currentIndex;
    }

    public static string GetTeamName(int index)
    {
        return IsValidTeamIndex(index) ? teamNames[index] : teamNames[0];
    }

    public static Color GetTeamColor(int index)
    {
        return IsValidTeamIndex(index) ? teamColors[index] : teamColors[0];
    }

    public static string GetTeamStableId(int teamIndex)
    {
        return IsValidTeamIndex(teamIndex) ? teamStableIds[teamIndex] : string.Empty;
    }

    /// <summary>
    /// Stable roster key: explicit club key plus squad shirt slot.
    /// Shirt numbers are unique within each current 16-player catalog squad.
    /// </summary>
    public static string GetStablePlayerId(int teamIndex, int shirtNumber)
    {
        if (!IsValidTeamIndex(teamIndex) || shirtNumber < 1 || shirtNumber > SquadSize)
            return string.Empty;
        return teamStableIds[teamIndex] + ".player." + shirtNumber.ToString("00");
    }

    public static string GetPlayerName(int teamIndex, int shirtNumber)
    {
        if (!IsValidTeamIndex(teamIndex) || shirtNumber < 1 || shirtNumber > SquadSize)
            return GetTeamName(teamIndex) + " PLAYER " + Mathf.Clamp(shirtNumber, 1, SquadSize).ToString("00");
        return playerNames[teamIndex, shirtNumber - 1];
    }

    public static string GetFormationName(int formationIndex)
    {
        return formationIndex >= 0 && formationIndex < FormationCount
            ? formationNames[formationIndex]
            : formationNames[0];
    }

    public static bool IsValidFormation(int formationIndex)
    {
        return formationIndex >= 0 && formationIndex < FormationCount;
    }
}
