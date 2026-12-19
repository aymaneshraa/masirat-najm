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
    bool restartViewActive;
    Vector3 restartFocus;
    Vector3 restartOffset;

    public void SetRestartView(Vector3 focus, Vector3 offset)
    {
        velocity = Vector3.zero;
        restartFocus = focus;
        restartOffset = offset;
        restartViewActive = true;
    }

    public void ReturnToBallView(Transform ballTarget)
    {
        velocity = Vector3.zero;
        if (ballTarget != null)
            target = ballTarget;
        restartViewActive = false;
    }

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

    static bool IsFiniteVector(Vector3 value)
    {
        return !float.IsNaN(value.x) && !float.IsInfinity(value.x) &&
            !float.IsNaN(value.y) && !float.IsInfinity(value.y) &&
            !float.IsNaN(value.z) && !float.IsInfinity(value.z);
    }

    void LateUpdate()
    {
        if (restartViewActive &&
            (!IsFiniteVector(restartFocus) || !IsFiniteVector(restartOffset)))
        {
            restartViewActive = false;
            velocity = Vector3.zero;
        }
        if (!restartViewActive && !target) return;

        Vector3 focus;
        Vector3 desired;
        if (restartViewActive)
        {
            focus = restartFocus;
            desired = focus + restartOffset;
        }
        else
        {
            focus = target.position;
            if (!IsFiniteVector(focus))
                return;
            // Follow aerial balls, but never let an out-of-play ball falling below
            // the pitch drag the broadcast camera toward the ground indefinitely.
            focus.y = Mathf.Clamp(focus.y, 0.35f, 5.0f);
            focus.x = Mathf.Clamp(focus.x * .42f, -23f, 23f);
            focus.z = Mathf.Clamp(focus.z * .22f, -8f, 8f);
            desired = focus + new Vector3(0f, height, sidelineOffset);
        }

        if (!IsFiniteVector(focus) || !IsFiniteVector(desired))
            return;

        transform.position = Vector3.SmoothDamp(transform.position, desired, ref velocity,
            restartViewActive ? 0.32f : followSmooth);
        Vector3 lookPoint = focus + Vector3.up * .1f;
        transform.rotation = Quaternion.Slerp(transform.rotation,
            Quaternion.LookRotation(lookPoint - transform.position, Vector3.up),
            (restartViewActive ? 5.5f : 4f) * Time.deltaTime);
    }
}