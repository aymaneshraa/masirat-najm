using UnityEngine;
using System.Collections.Generic;

public class TouchMatchControls : MonoBehaviour
{
    public MatchRuntime game;
    int joystickFinger = -1;
    readonly HashSet<int> joystickEligibleFingers = new HashSet<int>();
    GUIStyle buttonStyle, labelStyle;

    void ClearHeldControls()
    {
        // Release virtual controls if a touch is interrupted by a scene or app transition.
        joystickFinger = -1;
        joystickEligibleFingers.Clear();
        if (game == null) return;
        game.SetMobileMove(Vector2.zero);
        game.SetSprint(false);
        game.SetShield(false);
    }

    void OnDisable()
    {
        ClearHeldControls();
    }

    void OnApplicationFocus(bool hasFocus)
    {
        if (!hasFocus)
            ClearHeldControls();
    }

    void OnApplicationPause(bool paused)
    {
        if (paused)
            ClearHeldControls();
    }

    void OnApplicationQuit()
    {
        ClearHeldControls();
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
        if (!game) return;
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
        if (buttonStyle == null)
        {
            buttonStyle = new GUIStyle(GUI.skin.button) { fontSize = Mathf.RoundToInt(s * .032f), fontStyle = FontStyle.Bold };
            labelStyle = new GUIStyle(GUI.skin.label) { alignment = TextAnchor.MiddleCenter, fontSize = Mathf.RoundToInt(s * .025f) };
        }
        // Only fingers that began inside the stick may ever own it. A finger
        // pressing PASS/SHOOT must not steal movement if it later slides left.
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

        // Resolve the current owner first, independent of touch-array ordering.
        for (int i = 0; i < Input.touchCount; i++)
        {
            Touch t = Input.GetTouch(i);
            if (t.fingerId != joystickFinger)
                continue;

            joystickTouchFound = true;
            if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled)
                joystickFinger = -1;
            else
            {
                Vector2 pos = new Vector2(t.position.x, Screen.height - t.position.y);
                move = Vector2.ClampMagnitude((pos - (Vector2)stick.center) / (s * .105f), 1);
            }
            break;
        }

        // A touch may vanish without an Ended/Canceled event after an interruption.
        if (joystickFinger != -1 && !joystickTouchFound)
            joystickFinger = -1;

        // Acquire a new joystick finger only after releasing the previous owner.
        // This also makes same-frame multi-touch handoffs independent of array order.
        if (joystickFinger == -1)
        {
            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch t = Input.GetTouch(i);
                Vector2 pos = new Vector2(t.position.x, Screen.height - t.position.y);
                // A second finger may have begun on the stick while another
                // finger owned it. Accept that still-held touch after ownership
                // is released, rather than requiring a new Began event.
                if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled ||
                    !joystickEligibleFingers.Contains(t.fingerId) || !stick.Contains(pos))
                    continue;

                joystickFinger = t.fingerId;
                move = Vector2.ClampMagnitude((pos - (Vector2)stick.center) / (s * .105f), 1);
                break;
            }
        }

        game.SetMobileMove(move);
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
        if (GUI.Button(substitute, nextSubNumber >= 0 ? "SUB #" + nextSubNumber : "NO SUBS", buttonStyle))
            game.SubstituteControlledPlayer();
        GUI.enabled = true;
        if (GUI.Button(shoot, "SHOOT", buttonStyle)) game.Shoot();
        if (GUI.Button(pass, "PASS", buttonStyle)) game.Pass();
        if (GUI.Button(change, "SWITCH", buttonStyle)) game.SwitchPlayer();
        if (GUI.Button(tackle, "TACKLE", buttonStyle)) game.Tackle();
        if (GUI.Button(dribble, "SKILL", buttonStyle)) game.Dribble();
        bool shieldHeld = GUI.RepeatButton(shield, "SHIELD", buttonStyle);
        bool sprintHeld = GUI.RepeatButton(run, "RUN", buttonStyle);
        // Shield has priority when both virtual buttons are held simultaneously.
        game.SetShield(shieldHeld);
        game.SetSprint(sprintHeld && !shieldHeld);
    }
}