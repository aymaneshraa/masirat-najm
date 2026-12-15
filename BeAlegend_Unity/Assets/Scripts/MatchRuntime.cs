using UnityEngine;
using UnityEngine.UI;
using System.Collections.Generic;

public class MatchRuntime : MonoBehaviour
{
    public Rigidbody ball;
    public Transform[] home, away;
    public Text scoreText;
    public int homeScore, awayScore;
    public float matchLengthMinutes = 90f;
    float elapsed;
    int controlledIndex = 9;
    Vector2 mobileMove;
    bool sprintHeld;

    public bool IsSprintHeld => sprintHeld || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
    public bool IsControlled(FootballerAgent p) => p != null && home != null &&
        controlledIndex >= 0 && controlledIndex < home.Length && home[controlledIndex] == p.transform;
    Transform Controlled => home != null && controlledIndex >= 0 && controlledIndex < home.Length ? home[controlledIndex] : null;

    public void Initialize(GameObject ballObject, List<Transform> h, List<Transform> a)
    {
        ball = ballObject.GetComponent<Rigidbody>(); home = h.ToArray(); away = a.ToArray();
        foreach (Transform p in home) p.GetComponent<FootballerAgent>().match = this;
        foreach (Transform p in away) p.GetComponent<FootballerAgent>().match = this;
    }
    void Update()
    {
        elapsed += Time.deltaTime;
        if (scoreText)
        {
            float t = elapsed * matchLengthMinutes / 90f;
            scoreText.text = $"HOME  {homeScore}  -  {awayScore}  AWAY     {Mathf.FloorToInt(t):00}:{Mathf.FloorToInt((t % 1) * 60):00}";
        }
        if (Input.GetKeyDown(KeyCode.Space)) Shoot();
        if (Input.GetKeyDown(KeyCode.X)) Pass();
        if (Input.GetKeyDown(KeyCode.Tab)) SwitchPlayer();
    }
    public Vector2 ReadMoveInput()
    {
        Vector2 keyboard = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
        return mobileMove.sqrMagnitude > .001f ? mobileMove : Vector2.ClampMagnitude(keyboard, 1);
    }
    public void SetMobileMove(Vector2 v) { mobileMove = Vector2.ClampMagnitude(v, 1); }
    public void SetSprint(bool value) { sprintHeld = value; }
    public void Shoot() { Kick(24, 4.2f, true); }
    public void Pass() { Kick(13, 1.4f, false); }
    void Kick(float power, float lift, bool shot)
    {
        Transform p = Controlled;
        if (!p || !ball || Vector3.Distance(p.position, ball.position) > (shot ? 3.2f : 3.8f)) return;
        Vector3 aim = shot ? (new Vector3(52.5f, 0, 0) - p.position).normalized : PassDirection(p);
        if (aim.sqrMagnitude < .1f) aim = p.forward;
        ball.velocity = Vector3.zero;
        ball.AddForce(aim.normalized * power + Vector3.up * lift, ForceMode.VelocityChange);
    }
    Vector3 PassDirection(Transform p)
    {
        Transform best = null; float scoreBest = float.MaxValue;
        foreach (Transform mate in home)
        {
            if (mate == p) continue;
            Vector3 d = mate.position - p.position;
            float score = d.magnitude + (Vector3.Dot(p.forward, d.normalized) < 0 ? 18 : 0);
            if (score < scoreBest) { scoreBest = score; best = mate; }
        }
        return best ? (best.position - p.position).normalized : p.forward;
    }
    public void SwitchPlayer()
    {
        if (home == null || home.Length == 0 || ball == null) return;
        int best = 0; float nearest = float.MaxValue;
        for (int i = 0; i < home.Length; i++)
        {
            float d = Vector3.Distance(home[i].position, ball.position);
            if (d < nearest) { nearest = d; best = i; }
        }
        controlledIndex = best;
    }
    public bool IsNearestTeammate(FootballerAgent p)
    {
        Transform[] team = p.home ? home : away;
        float mine = Vector3.Distance(p.transform.position, ball.position);
        foreach (Transform other in team)
            if (other != p.transform && Vector3.Distance(other.position, ball.position) < mine) return false;
        return true;
    }
    public void Goal(bool homeScored)
    {
        if (homeScored) homeScore++; else awayScore++;
        if (!ball) return;
        ball.velocity = Vector3.zero; ball.angularVelocity = Vector3.zero; ball.position = Vector3.zero;
    }
}