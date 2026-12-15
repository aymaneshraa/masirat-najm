using UnityEngine;

public class FootballerAgent : MonoBehaviour
{
    public bool home; public int number; public MatchRuntime match;
    float speed=5.2f;
    void Update()
    {
        if(!match||!match.ball)return;
        bool userControlled=home&&number==10;
        if(userControlled)
        {
            Vector3 input=new Vector3(Input.GetAxisRaw("Horizontal"),0,Input.GetAxisRaw("Vertical"));
            if(input.sqrMagnitude>.01f)
            {
                float s=Input.GetKey(KeyCode.LeftShift)?speed*1.45f:speed;
                transform.position+=input.normalized*s*Time.deltaTime;
                transform.position=new Vector3(Mathf.Clamp(transform.position.x,-51,51),1,Mathf.Clamp(transform.position.z,-33,33));
                transform.rotation=Quaternion.LookRotation(input);
            }
            return;
        }
        Vector3 ballPos=match.ball.position; Vector3 target;
        if(home) target=ballPos+new Vector3(-5,0,Mathf.Sign(transform.position.z-ballPos.z)*4);
        else target=ballPos+new Vector3(5,0,Mathf.Sign(transform.position.z-ballPos.z)*4);
        if(number==1)target=new Vector3(home?-47:47,0,Mathf.Clamp(ballPos.z*.45f,-12,12));
        else target+=new Vector3(home?-10:10,0,(number%3-1)*8);
        target.y=1;
        Vector3 delta=target-transform.position;delta.y=0;
        if(delta.magnitude>.7f)
        {
            transform.position+=delta.normalized*speed*.62f*Time.deltaTime;
            transform.rotation=Quaternion.Slerp(transform.rotation,Quaternion.LookRotation(delta),8*Time.deltaTime);
        }
    }
}
