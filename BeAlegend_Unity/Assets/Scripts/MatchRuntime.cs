using UnityEngine;
using UnityEngine.UI;
using System.Collections.Generic;

public class MatchRuntime : MonoBehaviour
{
    public Rigidbody ball; public Transform[] home, away; public Text scoreText, careerText;
    public int homeScore, awayScore; public float matchLengthMinutes = 90f;
    float elapsed, restartDelay, nextTackleTime, nextDribbleTime; int controlledIndex = 9; Vector2 mobileMove; bool sprintHeld, shieldHeld, matchEnded; float sprintStamina = 100f;
    public float SprintStaminaNormalized => sprintStamina / 100f;
    public bool IsSprintHeld => !shieldHeld && sprintStamina > 0.5f && (sprintHeld || Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift));
    public bool IsShieldHeld => shieldHeld;
    public void SetShield(bool value) { shieldHeld = value; if (value) sprintHeld = false; }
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
        if (p == null) return Vector3.forward;
        FootballerAgent passer = p.GetComponent<FootballerAgent>();
        float attack = passer != null && !passer.home ? -1f : 1f;

        Transform[] teammates = passer != null && !passer.home ? away : home;
        Transform[] opponents = passer != null && !passer.home ? home : away;
        if (teammates == null) return new Vector3(attack, 0f, 0f);

        Transform best = null;
        float bestScore = float.MaxValue;
        Vector3 origin = p.position;

        foreach (Transform mate in teammates)
        {
            if (mate == null || mate == p) continue;
            FootballerAgent mateAgent = mate.GetComponent<FootballerAgent>();
            if (mateAgent != null && mateAgent.number == 1) continue;

            Vector3 receiverPoint = mate.position;
            Vector3 passVector = receiverPoint - origin;
            passVector.y = 0f;
            float distance = passVector.magnitude;
            if (distance < 2.5f || distance > 24f) continue;

            float forwardProgress = passVector.x * attack;
            if (forwardProgress < -5f) continue;

            // Penalize a receiver who is already tightly marked.
            float receiverPressure = 0f;
            float passingLanePressure = 0f;
            if (opponents != null)
            {
                foreach (Transform opponent in opponents)
                {
                    if (opponent == null) continue;
                    Vector3 defenderOffset = opponent.position - receiverPoint;
                    defenderOffset.y = 0f;
                    float defenderDistance = defenderOffset.magnitude;
                    if (defenderDistance < 5f)
                        receiverPressure += (5f - defenderDistance) * 2.0f;

                    Vector3 fromPasserToDefender = opponent.position - origin;
                    fromPasserToDefender.y = 0f;
                    float alongPass = Mathf.Clamp(Vector3.Dot(fromPasserToDefender, passVector.normalized), 0f, distance);
                    Vector3 closestLanePoint = origin + passVector.normalized * alongPass;
                    float laneDistance = Vector3.Distance(
                        new Vector3(opponent.position.x, 0f, opponent.position.z),
                        new Vector3(closestLanePoint.x, 0f, closestLanePoint.z));

                    // Defenders near the flight corridor make the passing option risky.
                    if (alongPass > 0.8f && alongPass < distance - 0.8f && laneDistance < 2.4f)
                        passingLanePressure += (2.4f - laneDistance) * 3.0f;
                }
            }

            // Prefer useful forward options, but do not force a risky long pass.
            float forwardBonus = Mathf.Clamp(forwardProgress, 0f, 12f) * 0.32f;
            float distancePenalty = distance * 0.42f;
            float score = distancePenalty + receiverPressure + passingLanePressure - forwardBonus;
            if (score < bestScore)
            {
                bestScore = score;
                best = mate;
            }
        }

        if (best != null)
        {
            Vector3 direction = best.position - origin;
            direction.y = 0f;
            return direction.sqrMagnitude > 0.01f ? direction.normalized : new Vector3(attack, 0f, 0f);
        }

        // No safe teammate found: retain a simple forward outlet rather than aim at a marked player.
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