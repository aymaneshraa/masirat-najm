using UnityEngine;
using UnityEngine.UI;
using System.Collections.Generic;

public class MatchRuntime : MonoBehaviour
{
    public Rigidbody ball; public Transform[] home, away; public Text scoreText, careerText;
    public int homeScore, awayScore; public float matchLengthMinutes = 90f;
    float elapsed, restartDelay, nextTackleTime, nextDribbleTime; int controlledIndex = 9; Vector2 mobileMove; bool sprintHeld, matchEnded; float sprintStamina = 100f;
    public float SprintStaminaNormalized => sprintStamina / 100f;
    public bool IsSprintHeld => sprintStamina > 0.5f && (sprintHeld || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift));
    public bool IsControlled(FootballerAgent p) => p != null && home != null && controlledIndex >= 0 && controlledIndex < home.Length && home[controlledIndex] == p.transform;
    Transform Controlled => home != null && controlledIndex >= 0 && controlledIndex < home.Length ? home[controlledIndex] : null;
    public void Initialize(GameObject ballObject, List<Transform> h, List<Transform> a)
    {
        ball=ballObject.GetComponent<Rigidbody>(); home=h.ToArray(); away=a.ToArray();
        foreach(Transform p in home)p.GetComponent<FootballerAgent>().match=this;
        foreach(Transform p in away)p.GetComponent<FootballerAgent>().match=this;
        CareerProgression.Load();
    }
    void Update()
    {
        if(matchEnded)return;
        bool sprintRequested = (sprintHeld || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift)) && ReadMoveInput().sqrMagnitude > .04f;
        sprintStamina = Mathf.Clamp(sprintStamina + (sprintRequested ? -24f : 13f) * Time.deltaTime, 0f, 100f);
        if(restartDelay>0f){restartDelay-=Time.deltaTime;if(restartDelay<=0f)ResetForKickoff();}
        elapsed+=Time.deltaTime;
        if(scoreText){float minutes=elapsed*matchLengthMinutes/5400f;scoreText.text=$"HOME  {homeScore}  -  {awayScore}  AWAY     {Mathf.FloorToInt(minutes):00}:{Mathf.FloorToInt((minutes%1f)*60f):00}";}
        if(careerText){CareerSaveData career=CareerProgression.Data;careerText.text=$"CAREER  LV {career.level}   XP {career.experience}   G {career.goals}   SH {career.shots}   P {career.passes}   T {career.successfulTackles}   D {career.dribbles}";}
        if(Input.GetKeyDown(KeyCode.Space))Shoot(); if(Input.GetKeyDown(KeyCode.X))Pass(); if(Input.GetKeyDown(KeyCode.Tab))SwitchPlayer(); if(Input.GetKeyDown(KeyCode.C))Tackle(); if(Input.GetKeyDown(KeyCode.V))Dribble();
        if(elapsed>=5400f)FinishMatch();
    }
    public Vector2 ReadMoveInput(){Vector2 keyboard=new Vector2(Input.GetAxisRaw("Horizontal"),Input.GetAxisRaw("Vertical"));return mobileMove.sqrMagnitude>.001f?mobileMove:Vector2.ClampMagnitude(keyboard,1f);}
    public void SetMobileMove(Vector2 v){mobileMove=Vector2.ClampMagnitude(v,1f);} public void SetSprint(bool v){sprintHeld=v;}
    public void Shoot(){Kick(24f,4.2f,true);} public void Pass(){Kick(13f,1.4f,false);}
public void Dribble()
    {
        Transform player = Controlled;
        if (player == null || ball == null || restartDelay > 0f || Time.time < nextDribbleTime) return;
        if (ball.position.y > 1.2f) return;

        Vector3 toBall = ball.position - player.position;
        toBall.y = 0f;
        if (toBall.sqrMagnitude > 2.15f * 2.15f) return;

        FootballerAgent agent = player.GetComponent<FootballerAgent>();
        float attack = agent != null && !agent.home ? -1f : 1f;
        Vector2 input = ReadMoveInput();
        Vector3 direction = input.sqrMagnitude > .04f
            ? new Vector3(input.x, 0f, input.y).normalized
            : (player.forward.sqrMagnitude > .01f ? Vector3.ProjectOnPlane(player.forward, Vector3.up).normalized : new Vector3(attack, 0f, 0f));

        // A controlled touch keeps the ball close; sprinting adds distance without a fixed cannon-like kick.
        float touchSpeed = IsSprintHeld ? 4.4f : 2.9f;
        Vector3 desiredPoint = player.position + direction * (IsSprintHeld ? 1.45f : 1.05f);
        Vector3 correction = desiredPoint - ball.position;
        correction.y = 0f;
        Vector3 targetVelocity = direction * touchSpeed + correction * 1.35f;
        targetVelocity = Vector3.ClampMagnitude(targetVelocity, IsSprintHeld ? 5.8f : 4.2f);

        Vector3 currentVelocity = ball.velocity;
        Vector3 horizontalVelocity = new Vector3(currentVelocity.x, 0f, currentVelocity.z);
        Vector3 controlledVelocity = Vector3.Lerp(horizontalVelocity, targetVelocity, .62f);
        ball.velocity = new Vector3(controlledVelocity.x, currentVelocity.y, controlledVelocity.z);

        nextDribbleTime = Time.time + (IsSprintHeld ? .48f : .62f);
        CareerProgression.RegisterDribble();
        FootballerAnimationDriver dribbleAnimation = player.GetComponent<FootballerAnimationDriver>();
        if (dribbleAnimation != null) dribbleAnimation.PlayAction("Dribble");
    }

    public void Tackle()
    {
        if (Time.time < nextTackleTime || Controlled == null || ball == null || away == null) return;

        Vector3 playerToBall = ball.position - Controlled.position;
        playerToBall.y = 0f;
        if (playerToBall.sqrMagnitude > 2.8f * 2.8f || ball.position.y > 1.35f) return;

        // Find the opponent actually closest to the ball, not merely the closest body.
        Transform target = null;
        float nearestBallDistance = 1.7f;
        foreach (Transform opponent in away)
        {
            if (opponent == null) continue;
            Vector3 opponentToBall = ball.position - opponent.position;
            opponentToBall.y = 0f;
            float ballDistance = opponentToBall.magnitude;
            if (ballDistance < nearestBallDistance)
            {
                Vector3 playerToOpponent = opponent.position - Controlled.position;
                playerToOpponent.y = 0f;
                if (playerToOpponent.magnitude <= 2.65f)
                {
                    nearestBallDistance = ballDistance;
                    target = opponent;
                }
            }
        }
        if (target == null) return;

        Vector3 tackleDirection = target.position - Controlled.position;
        tackleDirection.y = 0f;
        if (tackleDirection.sqrMagnitude < .01f) return;
        tackleDirection.Normalize();

        // Reject tackles from well behind the player's facing direction.
        Vector3 facing = Controlled.forward;
        facing.y = 0f;
        if (facing.sqrMagnitude < .01f) facing = tackleDirection;
        facing.Normalize();
        if (Vector3.Dot(facing, tackleDirection) < -0.15f) return;

        nextTackleTime = Time.time + .85f;
        FootballerAgent controlledAgent = Controlled.GetComponent<FootballerAgent>();
        float attack = controlledAgent != null && !controlledAgent.home ? -1f : 1f;
        Vector3 ballDirection = new Vector3(attack, 0f, Mathf.Clamp(tackleDirection.z * .22f, -.25f, .25f)).normalized;
        ball.AddForce(ballDirection * 7.5f + Vector3.up * .8f, ForceMode.VelocityChange);
        Controlled.position += tackleDirection * .12f;
        CareerProgression.RegisterSuccessfulTackle();

        FootballerAnimationDriver tackleAnimation = Controlled.GetComponent<FootballerAnimationDriver>();
        if (tackleAnimation != null) tackleAnimation.PlayAction("Tackle");
    }
    void Kick(float power,float lift,bool shot)
    {
        Transform p=Controlled;if(!p||!ball||restartDelay>0f||Vector3.Distance(p.position,ball.position)>(shot?3.2f:3.8f))return;
        FootballerAgent actor = p.GetComponent<FootballerAgent>();
        float attackDirection = actor != null && !actor.home ? -1f : 1f;
        Vector3 targetGoal = new Vector3(attackDirection * 52.5f, 0f, 0f);
        Vector3 aim = shot ? (targetGoal - p.position).normalized : PassDirection(p);
        if (aim.sqrMagnitude < .1f) aim = p.forward;
        ball.velocity=Vector3.zero;ball.AddForce(aim.normalized*power+Vector3.up*lift,ForceMode.VelocityChange);
        FootballerAgent actorAgent = p.GetComponent<FootballerAgent>();
        FootballerAnimationDriver actionAnimation = p.GetComponent<FootballerAnimationDriver>();
        if (actionAnimation != null) actionAnimation.PlayAction(shot ? "Shoot" : "Pass");
        if (actorAgent == null || actorAgent.number != 1)
        {
            if (shot) CareerProgression.RegisterShot();
            else CareerProgression.RegisterPass();
        }
    }
    Vector3 PassDirection(Transform p)
    {
        if (p == null || home == null) return Vector3.forward;
        FootballerAgent passer = p.GetComponent<FootballerAgent>();
        float attack = passer != null && !passer.home ? -1f : 1f;
        Transform best = null;
        float bestScore = float.MaxValue;

        Transform[] teammates = passer != null && !passer.home ? away : home;
        Transform[] opponents = passer != null && !passer.home ? home : away;
        if (teammates == null) return new Vector3(attack, 0f, 0f);
        foreach (Transform mate in teammates)
        {
            if (mate == null || mate == p) continue;
            FootballerAgent agent = mate.GetComponent<FootballerAgent>();
            if (agent != null && agent.number == 1) continue;

            Vector3 delta = mate.position - p.position;
            float distance = delta.magnitude;
            if (distance < 2.5f || distance > 24f) continue;
            float forwardProgress = delta.x * attack;
            float forwardPenalty = forwardProgress < -1f ? 14f + Mathf.Abs(forwardProgress) : Mathf.Max(0f, 2f - forwardProgress) * 2f;

            float pressure = 0f;
            if (opponents != null)
            {
                foreach (Transform opponent in opponents)
                {
                    if (opponent == null) continue;
                    float opponentDistance = Vector3.Distance(opponent.position, mate.position);
                    if (opponentDistance < 5f) pressure += (5f - opponentDistance) * 1.8f;
                }
            }

            float score = distance + forwardPenalty + pressure;
            if (score < bestScore) { bestScore = score; best = mate; }
        }

        if (best != null) return (best.position - p.position).normalized;
        return new Vector3(attack, 0f, 0f);
    }
    public void SwitchPlayer()
    {
        if (home == null || home.Length == 0 || ball == null) return;
        int best = -1;
        float nearest = float.MaxValue;
        for (int i = 0; i < home.Length; i++)
        {
            Transform candidate = home[i];
            if (candidate == null) continue;
            FootballerAgent agent = candidate.GetComponent<FootballerAgent>();
            if (agent != null && agent.number == 1) continue;
            float distance = Vector3.Distance(candidate.position, ball.position);
            if (distance < nearest) { nearest = distance; best = i; }
        }
        if (best < 0)
        {
            for (int i = 0; i < home.Length; i++)
                if (home[i] != null) { best = i; break; }
        }
        if (best >= 0) controlledIndex = best;
    }
    public bool IsNearestTeammate(FootballerAgent p)
    {
        if (p == null || ball == null) return false;
        Transform[] team = p.home ? home : away;
        if (team == null) return false;
        float mine = Vector3.Distance(p.transform.position, ball.position);
        foreach (Transform other in team)
        {
            if (other == null || other == p.transform) continue;
            if (Vector3.Distance(other.position, ball.position) + .05f < mine) return false;
        }
        return true;
    }
    public void Goal(bool homeScored)
    {
        if(matchEnded||restartDelay>0f)return;if(homeScored)homeScore++;else awayScore++;CareerProgression.RegisterGoal();
        if(ball){ball.velocity=Vector3.zero;ball.angularVelocity=Vector3.zero;ball.position=new Vector3(0f,.35f,0f);}restartDelay=2.5f;
        if(scoreText)scoreText.text=$"GOAL!   {homeScore} - {awayScore}";
    }
    void ResetForKickoff()
    {
        if(ball){ball.velocity=Vector3.zero;ball.angularVelocity=Vector3.zero;ball.position=new Vector3(0f,.35f,0f);}
        if(home!=null&&home.Length>9)home[9].position=new Vector3(-2f,1f,0f);
        if(away!=null&&away.Length>9)away[9].position=new Vector3(2f,1f,0f);
    }
    void FinishMatch()
    {
        if(matchEnded)return;matchEnded=true;CareerProgression.RegisterMatch(homeScore,awayScore);
        if(scoreText)scoreText.text=$"FULL TIME   {homeScore} - {awayScore}";
        if(ball){ball.velocity=Vector3.zero;ball.angularVelocity=Vector3.zero;}
    }
}