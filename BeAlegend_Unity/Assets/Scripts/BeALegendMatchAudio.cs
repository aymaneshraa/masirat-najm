using UnityEngine;

/// <summary>
/// Lightweight runtime match audio fallback. Generates short cues in memory so
/// match events are audible even before authored stadium recordings are added.
/// </summary>
[DisallowMultipleComponent]
public sealed class BeALegendMatchAudio : MonoBehaviour
{
    const int SampleRate = 22050;
    AudioSource ambienceSource;
    AudioSource cueSource;
    AudioClip crowdLoop;
    AudioClip whistleClip;
    AudioClip goalClip;
    MatchRuntime observedMatch;
    int lastHomeScore;
    int lastAwayScore;
    bool hadHalfTime;
    bool hadFullTime;

    void Awake()
    {
        ambienceSource = gameObject.AddComponent<AudioSource>();
        ambienceSource.playOnAwake = false;
        ambienceSource.loop = true;
        ambienceSource.spatialBlend = 0f;
        ambienceSource.volume = 0.055f;

        cueSource = gameObject.AddComponent<AudioSource>();
        cueSource.playOnAwake = false;
        cueSource.loop = false;
        cueSource.spatialBlend = 0f;
        cueSource.volume = 0.72f;

        crowdLoop = CreateCrowdLoop();
        whistleClip = CreateWhistle();
        goalClip = CreateGoalCue();
        ambienceSource.clip = crowdLoop;
        ambienceSource.Play();
    }

    public void Tick(MatchRuntime match)
    {
        if (match == null)
            return;

        if (observedMatch != match)
        {
            observedMatch = match;
            lastHomeScore = match.homeScore;
            lastAwayScore = match.awayScore;
            hadHalfTime = match.IsHalfTime;
            hadFullTime = match.IsMatchEnded;
            return;
        }

        if (match.homeScore != lastHomeScore || match.awayScore != lastAwayScore)
        {
            lastHomeScore = match.homeScore;
            lastAwayScore = match.awayScore;
            PlayCue(goalClip);
        }

        if (match.IsHalfTime && !hadHalfTime)
            PlayCue(whistleClip);
        hadHalfTime = match.IsHalfTime;

        if (match.IsMatchEnded && !hadFullTime)
            PlayCue(whistleClip);
        hadFullTime = match.IsMatchEnded;
    }

    void PlayCue(AudioClip clip)
    {
        if (cueSource != null && clip != null)
            cueSource.PlayOneShot(clip);
    }

    static AudioClip CreateWhistle()
    {
        const float duration = 0.82f;
        int count = Mathf.CeilToInt(SampleRate * duration);
        float[] samples = new float[count];
        for (int i = 0; i < count; i++)
        {
            float t = i / (float)SampleRate;
            float fadeIn = Mathf.Clamp01(t / 0.045f);
            float fadeOut = Mathf.Clamp01((duration - t) / 0.13f);
            float vibrato = Mathf.Sin(t * 2f * Mathf.PI * 7f) * 32f;
            float phase = 2f * Mathf.PI * (2350f + vibrato) * t;
            samples[i] = (Mathf.Sin(phase) * 0.22f +
                Mathf.Sin(phase * 2f) * 0.035f) * fadeIn * fadeOut;
        }
        return CreateClip("BeALegend_Referee_Whistle", samples, false);
    }

    static AudioClip CreateGoalCue()
    {
        const float duration = 1.35f;
        int count = Mathf.CeilToInt(SampleRate * duration);
        float[] samples = new float[count];
        float[] notes = { 659.25f, 783.99f, 987.77f };
        for (int i = 0; i < count; i++)
        {
            float t = i / (float)SampleRate;
            int note = Mathf.Min(2, Mathf.FloorToInt(t / 0.34f));
            float local = t - note * 0.34f;
            float envelope = Mathf.Clamp01(local / 0.025f) *
                Mathf.Clamp01((0.34f - local) / 0.055f);
            float phase = 2f * Mathf.PI * notes[note] * t;
            samples[i] = (Mathf.Sin(phase) * 0.19f +
                Mathf.Sin(phase * 2f) * 0.045f) * envelope;
        }
        return CreateClip("BeALegend_Goal_Cue", samples, false);
    }

    static AudioClip CreateCrowdLoop()
    {
        const float duration = 4f;
        int count = Mathf.CeilToInt(SampleRate * duration);
        float[] samples = new float[count];
        uint state = 0x6D2B79F5u;
        float smoothNoise = 0f;
        for (int i = 0; i < count; i++)
        {
            state ^= state << 13;
            state ^= state >> 17;
            state ^= state << 5;
            float noise = ((state & 0xFFFFu) / 32767.5f) - 1f;
            smoothNoise = Mathf.Lerp(smoothNoise, noise, 0.035f);
            float t = i / (float)SampleRate;
            float murmur = Mathf.Sin(2f * Mathf.PI * 118f * t) * 0.12f +
                Mathf.Sin(2f * Mathf.PI * 173f * t) * 0.07f;
            float edge = Mathf.Min(1f, Mathf.Min(t / 0.08f, (duration - t) / 0.08f));
            samples[i] = (smoothNoise * 0.22f + murmur) * Mathf.Clamp01(edge);
        }
        return CreateClip("BeALegend_Procedural_Stadium_Ambience", samples, true);
    }

    static AudioClip CreateClip(string clipName, float[] samples, bool loop)
    {
        AudioClip clip = AudioClip.Create(clipName, samples.Length, 1, SampleRate, false);
        clip.SetData(samples, 0);
        clip.name = clipName;
        return clip;
    }

    void OnDestroy()
    {
        if (ambienceSource != null)
            ambienceSource.Stop();
        DestroyRuntimeClip(crowdLoop);
        DestroyRuntimeClip(whistleClip);
        DestroyRuntimeClip(goalClip);
    }

    static void DestroyRuntimeClip(AudioClip clip)
    {
        if (clip == null) return;
        if (Application.isPlaying) Destroy(clip);
        else DestroyImmediate(clip);
    }
}
