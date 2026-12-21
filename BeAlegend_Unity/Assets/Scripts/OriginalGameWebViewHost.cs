using UnityEngine;
using System;
using System.Collections;

#if UNITY_ANDROID && !UNITY_EDITOR
using UnityEngine.Android;
#endif

/// <summary>
/// Boots the original, preserved Masiret Nagm web game inside the Unity Android
/// player. This is an integration host, not a rewrite of the web match engine.
/// The original HTML/JS/CSS/assets remain under StreamingAssets/OriginalGame.
/// </summary>
public sealed class OriginalGameWebViewHost : MonoBehaviour
{
#if UNITY_ANDROID && !UNITY_EDITOR
    const string EntryUrl =
        "file:///android_asset/bin/Data/StreamingAssets/OriginalGame/www/index.html";

    AndroidJavaObject activity;
    AndroidJavaObject webView;
    AndroidJavaObject decorView;
    bool attached;
    bool attachRequested;

    sealed class MainThreadRunnable : AndroidJavaProxy
    {
        readonly Action action;

        public MainThreadRunnable(Action callback) : base("java.lang.Runnable")
        {
            action = callback;
        }

        public void run()
        {
            try { action?.Invoke(); }
            catch (Exception exception) { Debug.LogException(exception); }
        }
    }
#endif

    static bool created;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
    static void InstallHost()
    {
#if UNITY_ANDROID && !UNITY_EDITOR
        if (created) return;
        created = true;
        GameObject root = new GameObject("OriginalGameWebViewHost");
        DontDestroyOnLoad(root);
        root.AddComponent<OriginalGameWebViewHost>();
#endif
    }

#if UNITY_ANDROID && !UNITY_EDITOR
    void Awake()
    {
        Screen.orientation = ScreenOrientation.LandscapeLeft;
        Screen.fullScreen = true;
        Application.runInBackground = true;
    }

    IEnumerator Start()
    {
        // UnityPlayer.currentActivity can be unavailable for a short interval
        // during cold startup. Retry without blocking the first frame.
        for (int attempt = 0; attempt < 12 && !attachRequested; attempt++)
        {
            TryRequestAttach();
            if (!attachRequested)
                yield return new WaitForSecondsRealtime(0.25f);
        }

        if (!attachRequested)
            Debug.LogError("[Masiret Original Host] Android Activity was not available; original game WebView was not attached.");
    }

    void TryRequestAttach()
    {
        try
        {
            using (AndroidJavaClass unityPlayer =
                new AndroidJavaClass("com.unity3d.player.UnityPlayer"))
            {
                AndroidJavaObject current =
                    unityPlayer.GetStatic<AndroidJavaObject>("currentActivity");
                if (current == null) return;

                activity = current;
                attachRequested = true;
                activity.Call("runOnUiThread", new MainThreadRunnable(AttachWebViewOnUiThread));
            }
        }
        catch (Exception exception)
        {
            Debug.LogWarning("[Masiret Original Host] Waiting for Android Activity: " + exception.Message);
        }
    }

    void AttachWebViewOnUiThread()
    {
        if (attached || activity == null) return;

        try
        {
            AndroidJavaObject window = activity.Call<AndroidJavaObject>("getWindow");
            // Keep the original game's landscape, full-screen mobile layout.
            window.Call("addFlags", 128); // FLAG_KEEP_SCREEN_ON

            decorView = window.Call<AndroidJavaObject>("getDecorView");
            decorView.Call("setSystemUiVisibility", 5894);
            // SYSTEM_UI_FLAG_LAYOUT_STABLE | LAYOUT_HIDE_NAVIGATION |
            // LAYOUT_FULLSCREEN | HIDE_NAVIGATION | FULLSCREEN | IMMERSIVE_STICKY.

            webView = new AndroidJavaObject("android.webkit.WebView", activity);
            AndroidJavaObject settings =
                webView.Call<AndroidJavaObject>("getSettings");

            settings.Call("setJavaScriptEnabled", true);
            settings.Call("setDomStorageEnabled", true);
            settings.Call("setDatabaseEnabled", true);
            settings.Call("setAllowFileAccess", true);
            settings.Call("setAllowContentAccess", true);
            settings.Call("setAllowFileAccessFromFileURLs", true);
            settings.Call("setAllowUniversalAccessFromFileURLs", false);
            settings.Call("setJavaScriptCanOpenWindowsAutomatically", true);
            settings.Call("setMediaPlaybackRequiresUserGesture", false);
            settings.Call("setLoadWithOverviewMode", true);
            settings.Call("setUseWideViewPort", true);
            settings.Call("setSupportZoom", false);
            settings.Call("setBuiltInZoomControls", false);
            settings.Call("setDisplayZoomControls", false);
            settings.Call("setDefaultTextEncodingName", "UTF-8");
            settings.Call("setMixedContentMode", 0); // MIXED_CONTENT_NEVER_ALLOW.

            webView.Call("setWebViewClient",
                new AndroidJavaObject("android.webkit.WebViewClient"));
            webView.Call("setWebChromeClient",
                new AndroidJavaObject("android.webkit.WebChromeClient"));
            webView.Call("setOverScrollMode", 2); // OVER_SCROLL_NEVER.
            webView.Call("setBackgroundColor", unchecked((int)0xFF0A0805));
            webView.Call("setLayerType", 2, null); // LAYER_TYPE_HARDWARE.
            webView.Call("setFocusable", true);
            webView.Call("setFocusableInTouchMode", true);

            using (AndroidJavaObject layout =
                new AndroidJavaObject("android.widget.FrameLayout$LayoutParams", -1, -1))
            {
                decorView.Call("addView", webView, layout);
            }

            webView.Call("bringToFront");
            webView.Call("requestFocus");
            webView.Call("loadUrl", EntryUrl);
            attached = true;

            Debug.Log("[Masiret Original Host] Original game loaded from " + EntryUrl);
        }
        catch (Exception exception)
        {
            Debug.LogError("[Masiret Original Host] Failed to attach original game WebView: " + exception);
            RemoveWebView();
        }
    }

    void Update()
    {
        if (!attached || webView == null) return;

        if (Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.Backspace))
        {
            try
            {
                if (webView.Call<bool>("canGoBack"))
                    webView.Call("goBack");
                else
                    webView.Call("evaluateJavascript",
                        "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));",
                        null);
            }
            catch (Exception exception)
            {
                Debug.LogWarning("[Masiret Original Host] Back-key handling failed: " + exception.Message);
            }
        }
    }

    void OnApplicationPause(bool paused)
    {
        if (webView == null) return;
        try
        {
            if (paused) webView.Call("onPause");
            else webView.Call("onResume");
        }
        catch (Exception exception)
        {
            Debug.LogWarning("[Masiret Original Host] WebView lifecycle notification failed: " + exception.Message);
        }
    }

    void OnDestroy()
    {
        RemoveWebView();
    }

    void RemoveWebView()
    {
        try
        {
            if (decorView != null && webView != null)
                decorView.Call("removeView", webView);
        }
        catch { }

        try { webView?.Call("destroy"); } catch { }
        webView?.Dispose();
        webView = null;
        decorView?.Dispose();
        decorView = null;
        attached = false;
    }
#endif
}
