using UnityEngine;

public class FootballerAgent : MonoBehaviour
{
    public bool home;
    public int number;
    public MatchRuntime match;
    [SerializeField] float speed = 5.2f;
    Vector3 formationPosition;
    float nextAITouchTime;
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
        UpdateUserBallControl(move);
    }
    void UpdateUserBallControl(Vector3 move)
    {
        if (move.sqrMagnitude < .0025f || match == null || match.ball == null) return;
        Rigidbody ballBody = match.ball;
        Vector3 ballPosition = ballBody.position;
        if (ballPosition.y > 1.15f) return;

        Vector3 playerToBall = ballPosition - transform.position;
        playerToBall.y = 0f;
        if (playerToBall.sqrMagnitude > 3.24f) return;

        Vector3 direction = move.normalized;
        Vector3 desiredPoint = transform.position + direction * 1.05f;
        Vector3 correction = desiredPoint - ballPosition;
        correction.y = 0f;

        Vector3 targetVelocity = direction * (match.IsSprintHeld ? 6.4f : 4.6f) + correction * 2.6f;
        targetVelocity = Vector3.ClampMagnitude(targetVelocity, 8f);
        Vector3 currentVelocity = ballBody.velocity;
        Vector3 horizontalVelocity = new Vector3(currentVelocity.x, 0f, currentVelocity.z);
        if (horizontalVelocity.magnitude > 11f) return;

        Vector3 controlledVelocity = Vector3.Lerp(horizontalVelocity, targetVelocity, Mathf.Clamp01(Time.deltaTime * 7.5f));
        ballBody.velocity = new Vector3(controlledVelocity.x, currentVelocity.y, controlledVelocity.z);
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
        if (number == 1) TryGoalkeeperSave();
        else TryAIPlayBall();
    }
    void TryAIPlayBall()
    {
        if (number == 1 || Time.time < nextAITouchTime) return;
        Vector3 toBall = match.ball.position - transform.position;
        if (toBall.magnitude > 1.65f) return;
        float attack = home ? 1f : -1f;
        float distanceToGoal = Mathf.Abs((attack * 52.5f) - transform.position.x);
        Vector3 aim;
        float power;
        float lift;
        if (distanceToGoal < 25f)
        {
            aim = new Vector3(attack, 0f, -transform.position.z * .018f).normalized;
            power = 19f;
            lift = 3.2f;
        }
        else
        {
            Transform receiver = FindAdvancedTeammate(attack);
            if (receiver != null)
            {
                aim = (receiver.position - transform.position).normalized;
                aim.y = 0f;
            }
            else aim = new Vector3(attack, 0f, 0f);
            power = 10.5f;
            lift = 1.1f;
        }
        match.ball.velocity = Vector3.zero;
        match.ball.AddForce(aim.normalized * power + Vector3.up * lift, ForceMode.VelocityChange);
        nextAITouchTime = Time.time + 1.15f;
    }
    void TryGoalkeeperSave()
    {
        if (Time.time < nextAITouchTime) return;
        Vector3 ballPosition = match.ball.position;
        Vector3 ballVelocity = match.ball.velocity;
        float ownX = home ? -49.2f : 49.2f;
        bool movingTowardGoal = home ? ballVelocity.x < -0.35f : ballVelocity.x > 0.35f;
        if (!movingTowardGoal || Mathf.Abs(ballPosition.x - ownX) > 2.8f ||
            Mathf.Abs(ballPosition.z) > 4.2f || ballPosition.y > 3.0f ||
            Vector3.Distance(transform.position, ballPosition) > 3.0f)
            return;

        float side = Mathf.Abs(ballPosition.z) < 0.45f ? (Random.value < 0.5f ? -1f : 1f) : -Mathf.Sign(ballPosition.z);
        Vector3 clearance = new Vector3(home ? 1f : -1f, 0.24f, side * 0.42f).normalized;
        match.ball.velocity = Vector3.zero;
        match.ball.angularVelocity = Vector3.zero;
        match.ball.AddForce(clearance * 9.5f, ForceMode.VelocityChange);
        nextAITouchTime = Time.time + 1.0f;
    }
    Transform FindAdvancedTeammate(float attack)
    {
        Transform best = null;
        float bestScore = float.MaxValue;
        Transform[] team = home ? match.home : match.away;
        if (team == null) return null;
        foreach (Transform mate in team)
        {
            if (mate == null || mate == transform) continue;
            FootballerAgent mateAgent = mate.GetComponent<FootballerAgent>();
            if (mateAgent == null || mateAgent.number == 1) continue;
            float progress = (mate.position.x - transform.position.x) * attack;
            if (progress < 1.5f) continue;
            float score = Vector3.Distance(transform.position, mate.position) - progress * .22f;
            if (score < bestScore) { bestScore = score; best = mate; }
        }
        return best;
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