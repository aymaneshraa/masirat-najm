using UnityEngine;
public class BroadcastCamera : MonoBehaviour
{
    public Transform target; Vector3 velocity;
    void LateUpdate()
    {
        if(!target)return;
        Vector3 desired=target.position+new Vector3(-12,48,-62);
        transform.position=Vector3.SmoothDamp(transform.position,desired,ref velocity,0.45f);
        transform.rotation=Quaternion.Slerp(transform.rotation,Quaternion.LookRotation(target.position+new Vector3(0,0,0)-transform.position,Vector3.up),5*Time.deltaTime);
    }
}
