using UnityEngine;

public class FootballerAgent : MonoBehaviour
{
    public bool home;
    public int number;
    public MatchRuntime match;
    [SerializeField] float speed = 5.2f;
    Vector3 formationPosition;
    void Start() { formationPosition = transform.position; }

    void Update()
    {
        if (match == null || match.ball == null) return;
        if (match.IsControlled(this)) { MoveUser(); return; }
        MoveAI();
    }
    void MoveUser()
    {
        Vector2 axis = match.ReadMoveInput();
        Vector3 move = new Vector3(axis.x, 0, axis.y);
        if (move.sqrMagnitude > 1) move.Normalize();
        if (move.sqrMagnitude > .0025f)
        {
            transform.position += move * speed * (match.IsSprintHeld ? 1.45f : 1f) * Time.deltaTime;
            Face(move);
        }
        ClampPitch();
    }
    void MoveAI()
    {
        Vector3 ballPos = match.ball.position;
        float attack = home ? 1f : -1f;
        Vector3 target;
        if (number == 1)
        {
            float ownX = home ? -47.5f : 47.5f;
            target = new Vector3(ownX, .9f, Mathf.Clamp(ballPos.z * .42f, -10, 10));
            if (Mathf.Abs(ballPos.x - ownX) < 12)
                target = Vector3.Lerp(target, new Vector3(ownX + attack * 2, .9f, ballPos.z), .45f);
        }
        else if (match.IsNearestTeammate(this) || (!home && Mathf.Abs(ballPos.x) < 25))
            target = ballPos + new Vector3(-attack * 1.8f, 0, Mathf.Sign(transform.position.z - ballPos.z) * 2.2f);
        else
        {
            target = formationPosition;
            target.x += Mathf.Clamp((ballPos.x - formationPosition.x) * .22f, -8, 8);
            target.z += Mathf.Clamp((ballPos.z - formationPosition.z) * .28f, -7, 7);
            if ((home && ballPos.x > 8) || (!home && ballPos.x < -8)) target.x += attack * 4;
        }
        target.y = .9f;
        Vector3 delta = target - transform.position; delta.y = 0;
        if (delta.sqrMagnitude > .12f)
        {
            float pace = number == 1 ? 4.6f : speed * (Vector3.Distance(transform.position, ballPos) < 12 ? .9f : .68f);
            transform.position += Vector3.ClampMagnitude(delta, pace * Time.deltaTime);
            Face(delta);
        }
        ClampPitch();
    }
    void Face(Vector3 dir)
    {
        dir.y = 0;
        if (dir.sqrMagnitude > .001f)
            transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(dir), 10 * Time.deltaTime);
    }
    void ClampPitch()
    {
        Vector3 p = transform.position;
        p.x = Mathf.Clamp(p.x, -51, 51); p.y = .9f; p.z = Mathf.Clamp(p.z, -33, 33);
        transform.position = p;
    }
}