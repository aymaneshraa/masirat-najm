using UnityEngine;
using System.Collections.Generic;

public class TouchMatchControls : MonoBehaviour
{
    public MatchRuntime game;
    MatchRuntime lastInputGame;
    int joystickFinger = -1;
    readonly HashSet<int> joystickEligibleFingers = new HashSet<int>();
    GUIStyle buttonStyle, labelStyle;
    int cachedStyleReferenceSize = -1;
    bool hasApplicationFocus = true;
    bool applicationPaused;
    bool controlsSuspended;

    public void BindToMatch(MatchRuntime target)
    {
        if (game == target)
            return;

        ClearHeldControls();
        game = target;
        SyncInputTarget();
    }

    void ClearHeldControls()
    {
        // Release virtual controls if a touch is interrupted by a scene or app transition.
        joystickFinger = -1;
        joystickEligibleFingers.Clear();
        mobileButtonTouches.Clear();
        if (game != null)
        {
            game.SetMobileMove(Vector2.zero);
            game.SetSprint(false);
            game.SetShield(false);
        }
        if (lastInputGame != null && lastInputGame != game)
        {
            lastInputGame.SetMobileMove(Vector2.zero);
            lastInputGame.SetSprint(false);
            lastInputGame.SetShield(false);
        }
        lastInputGame = game;
    }

    void SyncInputTarget()
    {
        if (lastInputGame == game)
            return;

        // A scene or match can replace the runtime while this component survives.
        // Never leave the previous match holding a stale virtual movement vector.
        if (lastInputGame != null)
        {
            lastInputGame.SetMobileMove(Vector2.zero);
            lastInputGame.SetSprint(false);
            lastInputGame.SetShield(false);
        }
        lastInputGame = game;
        joystickFinger = -1;
        joystickEligibleFingers.Clear();
        mobileButtonTouches.Clear();
    }

    bool IsMovementInputLocked()
    {
        return game != null &&
            (game.IsSetPiecePending || game.IsKickoffPending || game.IsRestarting);
    }

    void ClearMovementButtonTouches()
    {
        List<int> movementFingers = null;
        foreach (KeyValuePair<int, MobileButton> pair in mobileButtonTouches)
        {
            if (pair.Value != MobileButton.Run && pair.Value != MobileButton.Shield)
                continue;
            if (movementFingers == null) movementFingers = new List<int>();
            movementFingers.Add(pair.Key);
        }
        if (movementFingers != null)
            for (int i = 0; i < movementFingers.Count; i++)
                mobileButtonTouches.Remove(movementFingers[i]);

        joystickFinger = -1;
        joystickEligibleFingers.Clear();
        if (game != null)
        {
            game.SetMobileMove(Vector2.zero);
            game.SetSprint(false);
            game.SetShield(false);
        }
    }

    void OnDisable()
    {
        ClearHeldControls();
    }

    void RefreshApplicationInputState()
    {
        controlsSuspended = !hasApplicationFocus || applicationPaused;
        if (controlsSuspended)
            ClearHeldControls();
    }

    void OnApplicationFocus(bool hasFocus)
    {
        hasApplicationFocus = hasFocus;
        RefreshApplicationInputState();
    }

    void OnApplicationPause(bool paused)
    {
        applicationPaused = paused;
        RefreshApplicationInputState();
    }

    void OnApplicationQuit()
    {
        ClearHeldControls();
    }

    enum MobileButton { None, Shoot, Pass, Switch, Tackle, Dribble, Run, Shield, Substitute }
    static readonly MobileButton[] MobileButtons = {
        MobileButton.Shoot, MobileButton.Pass, MobileButton.Switch,
        MobileButton.Run, MobileButton.Tackle, MobileButton.Dribble,
        MobileButton.Shield, MobileButton.Substitute
    };
    readonly Dictionary<int, MobileButton> mobileButtonTouches = new Dictionary<int, MobileButton>();

    Rect GetMobileButtonRect(MobileButton button)
    {
        float s = Mathf.Min(Screen.width, Screen.height);
        switch (button)
        {
            case MobileButton.Shoot: return new Rect(Screen.width - s * .205f, Screen.height - s * .24f, s * .17f, s * .17f);
            case MobileButton.Pass: return new Rect(Screen.width - s * .39f, Screen.height - s * .24f, s * .12f, s * .12f);
            case MobileButton.Switch: return new Rect(Screen.width - s * .19f, Screen.height - s * .42f, s * .12f, s * .12f);
            case MobileButton.Run: return new Rect(Screen.width - s * .39f, Screen.height - s * .42f, s * .12f, s * .12f);
            case MobileButton.Tackle: return new Rect(Screen.width - s * .39f, Screen.height - s * .60f, s * .12f, s * .12f);
            case MobileButton.Dribble: return new Rect(Screen.width - s * .19f, Screen.height - s * .60f, s * .12f, s * .12f);
            case MobileButton.Shield: return new Rect(Screen.width - s * .39f, Screen.height - s * .78f, s * .12f, s * .12f);
            case MobileButton.Substitute: return new Rect(Screen.width - s * .22f, s * .035f, s * .18f, s * .075f);
            default: return new Rect();
        }
    }

    MobileButton FindMobileButton(Vector2 guiPosition)
    {
        for (int i = 0; i < MobileButtons.Length; i++)
            if (GetMobileButtonRect(MobileButtons[i]).Contains(guiPosition))
                return MobileButtons[i];
        return MobileButton.None;
    }

    void Update()
    {
        SyncInputTarget();
        if (game == null)
        {
            ClearHeldControls();
            return;
        }
        if (controlsSuspended)
        {
            ClearHeldControls();
            return;
        }

        // Keep movement sampling independent from the mobile action-button path.
        // On desktop this explicitly leaves the mobile vector neutral so keyboard
        // input remains the only movement source.
        UpdateJoystickInput();
        if (!Application.isMobilePlatform)
            return;

        // Release ended fingers before processing new presses in this frame.
        // This avoids a stale owner blocking a fresh press on the same button.
        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch touch = Input.GetTouch(i);
            if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled)
                mobileButtonTouches.Remove(touch.fingerId);
        }

        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch touch = Input.GetTouch(i);
            if (touch.phase != TouchPhase.Began)
                continue;

            Vector2 guiPosition = new Vector2(touch.position.x, Screen.height - touch.position.y);
            MobileButton button = FindMobileButton(guiPosition);
            if (button == MobileButton.None)
                continue;
            if (IsMovementInputLocked() &&
                (button == MobileButton.Run || button == MobileButton.Shield))
                continue;

            bool buttonAlreadyHeld = false;
            foreach (MobileButton heldButton in mobileButtonTouches.Values)
            {
                if (heldButton == button)
                {
                    buttonAlreadyHeld = true;
                    break;
                }
            }
            mobileButtonTouches[touch.fingerId] = button;

            // One physical action per button press; distinct buttons remain
            // independently usable at the same time on multi-touch screens.
            if (buttonAlreadyHeld)
                continue;

            switch (button)
            {
                case MobileButton.Shoot: game.Shoot(); break;
                case MobileButton.Pass: game.Pass(); break;
                case MobileButton.Switch: game.SwitchPlayer(); break;
                case MobileButton.Tackle: game.Tackle(); break;
                case MobileButton.Dribble: game.Dribble(); break;
                case MobileButton.Substitute:
                    if (game.NextHomeSubstituteNumber >= 0) game.SubstituteControlledPlayer();
                    break;
            }
        }

        List<int> staleFingers = null;
        foreach (KeyValuePair<int, MobileButton> pair in mobileButtonTouches)
        {
            if (!IsTouchActive(pair.Key))
            {
                if (staleFingers == null) staleFingers = new List<int>();
                staleFingers.Add(pair.Key);
            }
        }
        if (staleFingers != null)
            for (int i = 0; i < staleFingers.Count; i++) mobileButtonTouches.Remove(staleFingers[i]);

        if (IsMovementInputLocked())
            ClearMovementButtonTouches();

        bool shield = false, sprint = false;
        foreach (MobileButton button in mobileButtonTouches.Values)
        {
            shield |= button == MobileButton.Shield;
            sprint |= button == MobileButton.Run;
        }
        game.SetShield(shield);
        game.SetSprint(sprint && !shield);
    }

    void UpdateJoystickInput()
    {
        if (game == null || controlsSuspended)
            return;
        if (IsMovementInputLocked())
        {
            ClearMovementButtonTouches();
            return;
        }
        if (!Application.isMobilePlatform)
        {
            game.SetMobileMove(Vector2.zero);
            return;
        }

        float s = Mathf.Min(Screen.width, Screen.height);
        float d = s * .35f;
        Rect stick = new Rect(18, Screen.height - d - 18, d, d);

        // Only fingers that began inside the stick may ever own it.
        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch touch = Input.GetTouch(i);
            Vector2 touchPosition = new Vector2(touch.position.x, Screen.height - touch.position.y);
            if (touch.phase == TouchPhase.Began && stick.Contains(touchPosition))
                joystickEligibleFingers.Add(touch.fingerId);
            else if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled)
                joystickEligibleFingers.Remove(touch.fingerId);
        }
        joystickEligibleFingers.RemoveWhere(fingerId => !IsTouchActive(fingerId));

        Vector2 move = Vector2.zero;
        bool joystickTouchFound = false;

        // Resolve the owner before considering a waiting finger.
        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch touch = Input.GetTouch(i);
            if (touch.fingerId != joystickFinger)
                continue;

            joystickTouchFound = true;
            if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled)
                joystickFinger = -1;
            else
            {
                Vector2 position = new Vector2(touch.position.x, Screen.height - touch.position.y);
                move = Vector2.ClampMagnitude((position - (Vector2)stick.center) / (s * .105f), 1f);
            }
            break;
        }

        // Missing touch IDs are treated as a release, never as held movement.
        if (joystickFinger != -1 && !joystickTouchFound)
            joystickFinger = -1;

        // Hand off only to a finger that originally began inside the stick.
        if (joystickFinger == -1)
        {
            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch touch = Input.GetTouch(i);
                Vector2 position = new Vector2(touch.position.x, Screen.height - touch.position.y);
                if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled ||
                    !joystickEligibleFingers.Contains(touch.fingerId) || !stick.Contains(position))
                    continue;

                joystickFinger = touch.fingerId;
                move = Vector2.ClampMagnitude((position - (Vector2)stick.center) / (s * .105f), 1f);
                break;
            }
        }

        game.SetMobileMove(move);
    }

    bool IsTouchActive(int fingerId)
    {
        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch touch = Input.GetTouch(i);
            if (touch.fingerId == fingerId &&
                touch.phase != TouchPhase.Ended && touch.phase != TouchPhase.Canceled)
                return true;
        }
        return false;
    }

    void OnGUI()
    {
        if (!game || controlsSuspended) return;
        float s = Mathf.Min(Screen.width, Screen.height);
        float d = s * .35f;
        Rect stick = new Rect(18, Screen.height - d - 18, d, d);
        Rect shoot = new Rect(Screen.width - s * .205f, Screen.height - s * .24f, s * .17f, s * .17f);
        Rect pass = new Rect(Screen.width - s * .39f, Screen.height - s * .24f, s * .12f, s * .12f);
        Rect change = new Rect(Screen.width - s * .19f, Screen.height - s * .42f, s * .12f, s * .12f);
        Rect run = new Rect(Screen.width - s * .39f, Screen.height - s * .42f, s * .12f, s * .12f);
        Rect tackle = new Rect(Screen.width - s * .39f, Screen.height - s * .60f, s * .12f, s * .12f);
        Rect dribble = new Rect(Screen.width - s * .19f, Screen.height - s * .60f, s * .12f, s * .12f);
        Rect shield = new Rect(Screen.width - s * .39f, Screen.height - s * .78f, s * .12f, s * .12f);
        Rect substitute = new Rect(Screen.width - s * .22f, s * .035f, s * .18f, s * .075f);
        int styleReferenceSize = Mathf.Max(1, Mathf.RoundToInt(s));
        if (buttonStyle == null || labelStyle == null ||
            cachedStyleReferenceSize != styleReferenceSize)
        {
            // GUIStyle instances are cached by Unity; rebuild them when the
            // reference screen dimension changes (rotation, split-screen, resize).
            cachedStyleReferenceSize = styleReferenceSize;
            buttonStyle = new GUIStyle(GUI.skin.button)
            {
                fontSize = Mathf.Max(10, Mathf.RoundToInt(s * .032f)),
                fontStyle = FontStyle.Bold,
                alignment = TextAnchor.MiddleCenter,
                wordWrap = true,
                clipping = TextClipping.Clip
            };
            labelStyle = new GUIStyle(GUI.skin.label)
            {
                alignment = TextAnchor.MiddleCenter,
                fontSize = Mathf.Max(9, Mathf.RoundToInt(s * .025f)),
                wordWrap = true,
                clipping = TextClipping.Clip
            };
        }
        GUI.color = new Color(1, 1, 1, .22f); GUI.Box(stick, "");
        GUI.color = Color.white;
        GUI.Label(new Rect(stick.x, stick.yMax - 24, stick.width, 24), "MOVE", labelStyle);
        Rect staminaBack = new Rect(Screen.width - s * .34f, Screen.height - s * .045f, s * .30f, s * .025f);
        GUI.color = new Color(0, 0, 0, .65f); GUI.Box(staminaBack, "");
        GUI.color = new Color(.2f, .85f, .35f, .95f);
        GUI.DrawTexture(new Rect(staminaBack.x + 2, staminaBack.y + 2, (staminaBack.width - 4) * game.SprintStaminaNormalized, staminaBack.height - 4), Texture2D.whiteTexture);
        GUI.color = Color.white;
        GUI.Label(new Rect(staminaBack.x, staminaBack.y - 25, staminaBack.width, 22), "STAMINA", labelStyle);
        if (game.IsSetPiecePending)
        {
            GUI.color = new Color(1f, 0.88f, 0.50f, 1f);
            GUI.Label(new Rect(Screen.width * 0.28f, Screen.height * 0.055f,
                Screen.width * 0.44f, 34f), game.SetPieceStatusText, labelStyle);
            GUI.color = Color.white;
        }
        if (!string.IsNullOrEmpty(game.RefereeStatusText))
        {
            bool redCardNotice = game.RefereeStatusText.Contains("RED CARD");
            GUI.color = redCardNotice
                ? new Color(1f, 0.28f, 0.24f, 1f)
                : new Color(1f, 0.78f, 0.28f, 1f);
            GUI.Label(new Rect(Screen.width * 0.22f, Screen.height * 0.105f,
                Screen.width * 0.56f, 34f), game.RefereeStatusText, labelStyle);
            GUI.color = Color.white;
        }
        int nextSubNumber = game.NextHomeSubstituteNumber;
        GUI.enabled = nextSubNumber >= 0;
        if (Application.isMobilePlatform)
        {
            GUI.enabled = nextSubNumber >= 0;
            GUI.Box(substitute, nextSubNumber >= 0 ? "SUB #" + nextSubNumber : "NO SUBS", buttonStyle);
            GUI.enabled = true;
            GUI.Box(shoot, "SHOOT", buttonStyle);
            GUI.Box(pass, "PASS", buttonStyle);
            GUI.Box(change, "SWITCH", buttonStyle);
            GUI.Box(tackle, "TACKLE", buttonStyle);
            GUI.Box(dribble, "SKILL", buttonStyle);
            GUI.Box(shield, "SHIELD", buttonStyle);
            GUI.Box(run, "RUN", buttonStyle);
        }
        else
        {
            if (GUI.Button(substitute, nextSubNumber >= 0 ? "SUB #" + nextSubNumber : "NO SUBS", buttonStyle))
                game.SubstituteControlledPlayer();
            GUI.enabled = true;
            if (GUI.Button(shoot, "SHOOT", buttonStyle)) game.Shoot();
            if (GUI.Button(pass, "PASS", buttonStyle)) game.Pass();
            if (GUI.Button(change, "SWITCH", buttonStyle)) game.SwitchPlayer();
            if (GUI.Button(tackle, "TACKLE", buttonStyle)) game.Tackle();
            if (GUI.Button(dribble, "SKILL", buttonStyle)) game.Dribble();
            bool movementInputLocked = IsMovementInputLocked();
            bool shieldHeld = !movementInputLocked && GUI.RepeatButton(shield, "SHIELD", buttonStyle);
            bool sprintHeld = !movementInputLocked && GUI.RepeatButton(run, "RUN", buttonStyle);
            // Shield has priority when both virtual buttons are held simultaneously.
            game.SetShield(shieldHeld);
            game.SetSprint(sprintHeld && !shieldHeld);
        }
    }
}