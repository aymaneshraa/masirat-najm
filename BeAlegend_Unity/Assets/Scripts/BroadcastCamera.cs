using UnityEngine;

[RequireComponent(typeof(Camera))]
public class BroadcastCamera : MonoBehaviour
{
    public Transform target;
    public float height = 20f;
    public float sidelineOffset = -48f;
    public float followSmooth = .55f;
    Camera cam;
    Vector3 velocity;

    void Awake()
    {
        cam = GetComponent<Camera>();
        cam.fieldOfView = 52f;
        cam.nearClipPlane = .3f;
        cam.farClipPlane = 220f;
        cam.clearFlags = CameraClearFlags.SolidColor;
        cam.backgroundColor = new Color(.38f,.58f,.76f);
        if (GetComponent<AudioListener>() == null) gameObject.AddComponent<AudioListener>();
    }

    void LateUpdate()
    {
        if (!target) return;
        Vector3 focus = target.position;
        // Follow aerial balls, but never let an out-of-play ball falling below
        // the pitch drag the broadcast camera toward the ground indefinitely.
        focus.y = Mathf.Clamp(focus.y, 0.35f, 5.0f);
        focus.x = Mathf.Clamp(focus.x * .42f, -23f, 23f);
        focus.z = Mathf.Clamp(focus.z * .22f, -8f, 8f);
        Vector3 desired = focus + new Vector3(0f, height, sidelineOffset);
        transform.position = Vector3.SmoothDamp(transform.position, desired, ref velocity, followSmooth);
        Vector3 lookPoint = focus + Vector3.up * .1f;
        transform.rotation = Quaternion.Slerp(transform.rotation,
            Quaternion.LookRotation(lookPoint - transform.position, Vector3.up), 4f * Time.deltaTime);
    }
}