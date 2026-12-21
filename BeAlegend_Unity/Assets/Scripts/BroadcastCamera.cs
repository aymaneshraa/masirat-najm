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
        EnsureSingleAudioListener();
    }

    void EnsureSingleAudioListener()
    {
        // The scene may already contain a listener on Unity's Main Camera.
        // Keep exactly one listener, positioned on this broadcast camera.
        AudioListener[] listeners = FindObjectsByType<AudioListener>(FindObjectsSortMode.None);
        AudioListener primary = GetComponent<AudioListener>();
        if (primary == null)
            primary = gameObject.AddComponent<AudioListener>();

        for (int i = 0; i < listeners.Length; i++)
        {
            AudioListener listener = listeners[i];
            if (listener == null || listener == primary)
                continue;

            listener.enabled = false;
            if (Application.isPlaying)
                Destroy(listener);
            else
                DestroyImmediate(listener);
        }
    }

    static bool IsFiniteVector(Vector3 value)
    {
        return !float.IsNaN(value.x) && !float.IsInfinity(value.x) &&
            !float.IsNaN(value.y) && !float.IsInfinity(value.y) &&
            !float.IsNaN(value.z) && !float.IsInfinity(value.z);
    }

    static bool IsFiniteValue(float value)
    {
        return !float.IsNaN(value) && !float.IsInfinity(value);
    }

    internal static float GetAspectCompensation(float aspect)
    {
        if (!IsFiniteValue(aspect) || aspect <= 0.01f)
            return 1f;

        // Keep the broadcast composition close to its 16:9 framing on
        // narrower screens by moving back along the same camera direction.
        // Wide screens retain the authored distance instead of zooming in.
        const float referenceAspect = 16f / 9f;
        return Mathf.Clamp(referenceAspect / aspect, 1f, 3.5f);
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

        float aspect = cam != null ? cam.aspect : 16f / 9f;
        float aspectCompensation = GetAspectCompensation(aspect);
        Vector3 focus;
        Vector3 desired;
        if (restartViewActive)
        {
            focus = restartFocus;
            desired = focus + restartOffset * aspectCompensation;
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

        if (!IsFiniteVector(focus))
            return;

        float safeHeight = IsFiniteValue(height) ? Mathf.Clamp(height, 6f, 60f) : 20f;
        float safeSidelineOffset = IsFiniteValue(sidelineOffset)
            ? Mathf.Clamp(sidelineOffset, -120f, -8f) : -48f;
        float safeFollowSmooth = IsFiniteValue(followSmooth)
            ? Mathf.Clamp(followSmooth, 0.05f, 3f) : 0.55f;

        if (!restartViewActive)
            desired = focus + new Vector3(
                0f, safeHeight * aspectCompensation,
                safeSidelineOffset * aspectCompensation);
        if (!IsFiniteVector(desired))
            return;

        if (!IsFiniteVector(transform.position))
        {
            transform.position = desired;
            velocity = Vector3.zero;
        }
        else
        {
            transform.position = Vector3.SmoothDamp(transform.position, desired, ref velocity,
                restartViewActive ? 0.32f : safeFollowSmooth);
        }
        Vector3 lookPoint = focus + Vector3.up * .1f;
        Vector3 lookDirection = lookPoint - transform.position;
        // A restart camera can be configured with a zero offset, placing the
        // camera at its focus. Avoid feeding a zero/invalid direction to
        // LookRotation, which would emit warnings and can produce an invalid view.
        float lookDirectionSqrMagnitude = lookDirection.sqrMagnitude;
        if (IsFiniteVector(lookDirection) && IsFiniteValue(lookDirectionSqrMagnitude) &&
            lookDirectionSqrMagnitude > 0.0001f)
        {
            Vector3 forward = lookDirection / Mathf.Sqrt(lookDirectionSqrMagnitude);
            // LookRotation cannot construct a stable basis when forward and up
            // are parallel (for example, a vertically aligned restart camera).
            Vector3 up = Mathf.Abs(Vector3.Dot(forward, Vector3.up)) > 0.999f
                ? Vector3.forward : Vector3.up;
            Quaternion desiredRotation = Quaternion.LookRotation(forward, up);
            transform.rotation = Quaternion.Slerp(transform.rotation, desiredRotation,
                (restartViewActive ? 5.5f : 4f) * Time.deltaTime);
        }
    }
}