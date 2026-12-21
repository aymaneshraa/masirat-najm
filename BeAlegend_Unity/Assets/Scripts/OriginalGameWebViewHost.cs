using UnityEngine;
using UnityEngine.Networking;
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;

#if UNITY_ANDROID && !UNITY_EDITOR
using UnityEngine.Android;
#endif

/// <summary>
/// Hosts the original Masiret Nagm web game inside the Unity Android player.
/// UnityWebRequest extracts StreamingAssets from the APK to persistent storage
/// first, because Android StreamingAssets are inside the compressed APK.
/// The original HTML/JS/CSS/gameplay are preserved; this class does not replace
/// or pretend to rewrite the original match engine in C#.
/// </summary>
public sealed class OriginalGameWebViewHost : MonoBehaviour
{
    [Serializable]
    public sealed class ImportFile
    {
        public string path;
        public long bytes;
        public string sha256;
    }

    [Serializable]
    public sealed class ImportManifest
    {
        public string source_archive;
        public string source_version;
        public int file_count;
        public long total_bytes;
        public ImportFile[] files;
    }

#if UNITY_ANDROID && !UNITY_EDITOR
    const string OriginalStreamingRoot = "OriginalGame";
    const string ManifestRelativePath = "OriginalGame/IMPORT_SOURCE_MANIFEST.json";

    AndroidJavaObject activity;
    AndroidJavaObject webView;
    AndroidJavaObject decorView;
    AndroidJavaObject contentRoot;
    bool attached;
    bool attachRequested;
    string status = "Preparing original game files...";
    string errorMessage = "";
    float progress;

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
        yield return ExtractOriginalGame();

        if (!string.IsNullOrEmpty(errorMessage))
            yield break;

        string entryPath = Path.Combine(
            Application.persistentDataPath, OriginalStreamingRoot, "www", "index.html");
        if (!File.Exists(entryPath))
        {
            SetFailure("Original game entry page is missing after extraction: www/index.html.");
            yield break;
        }

        string entryUrl = "file://" + entryPath.Replace("\\", "/");
        status = "Opening original match engine...";

        for (int attempt = 0; attempt < 12 && !attachRequested; attempt++)
        {
            TryRequestAttach(entryUrl);
            if (!attachRequested)
                yield return new WaitForSecondsRealtime(0.25f);
        }

        if (!attachRequested)
            SetFailure("Android Activity was not available to open the original game.");
    }

    IEnumerator ExtractOriginalGame()
    {
        string streamingRoot = Application.streamingAssetsPath.TrimEnd('/');
        string manifestUrl = streamingRoot + "/" + ManifestRelativePath;

        status = "Reading original game manifest...";
        using (UnityWebRequest request = UnityWebRequest.Get(manifestUrl))
        {
            request.timeout = 30;
            yield return request.SendWebRequest();
            if (request.result != UnityWebRequest.Result.Success)
            {
                SetFailure("Could not read the original game manifest: " + request.error);
                yield break;
            }

            ImportManifest manifest;
            try
            {
                manifest = JsonUtility.FromJson<ImportManifest>(request.downloadHandler.text);
            }
            catch (Exception exception)
            {
                SetFailure("Original game manifest JSON is invalid: " + exception.Message);
                yield break;
            }

            if (manifest == null || manifest.files == null ||
                manifest.files.Length == 0 || manifest.file_count != manifest.files.Length)
            {
                SetFailure("Import manifest is incomplete or its file count is inconsistent.");
                yield break;
            }

            string persistentRoot = Path.Combine(
                Application.persistentDataPath, OriginalStreamingRoot);
            Directory.CreateDirectory(persistentRoot);

            int completed = 0;
            long transferredBytes = 0;

            for (int i = 0; i < manifest.files.Length; i++)
            {
                ImportFile item = manifest.files[i];
                string relative = item != null ? item.path : null;
                if (!IsSafeRelativePath(relative))
                {
                    SetFailure("Unsafe file path in the original game manifest.");
                    yield break;
                }

                string destination = Path.GetFullPath(Path.Combine(
                    persistentRoot, relative.Replace('/', Path.DirectorySeparatorChar)));
                string rootPrefix = Path.GetFullPath(persistentRoot) +
                    Path.DirectorySeparatorChar;
                if (!destination.StartsWith(rootPrefix, StringComparison.Ordinal))
                {
                    SetFailure("An extracted file path escaped the original game folder.");
                    yield break;
                }

                string directory = Path.GetDirectoryName(destination);
                if (!string.IsNullOrEmpty(directory))
                    Directory.CreateDirectory(directory);

                bool alreadyValid = false;
                if (File.Exists(destination))
                {
                    try
                    {
                        byte[] existing = File.ReadAllBytes(destination);
                        alreadyValid = existing.LongLength == item.bytes &&
                            string.Equals(Hash(existing), item.sha256,
                                StringComparison.OrdinalIgnoreCase);
                    }
                    catch { alreadyValid = false; }
                }

                if (!alreadyValid)
                {
                    string sourceUrl = BuildStreamingAssetUrl(streamingRoot,
                        OriginalStreamingRoot + "/" + relative);

                    status = "Downloading " + (i + 1) + " / " +
                        manifest.files.Length + ": " + relative;
                    progress = completed / (float)manifest.files.Length;
                    using (UnityWebRequest fileRequest = UnityWebRequest.Get(sourceUrl))
                    {
                        fileRequest.timeout = 45;
                        fileRequest.downloadHandler = new DownloadHandlerBuffer();
                        yield return fileRequest.SendWebRequest();

                        if (fileRequest.result != UnityWebRequest.Result.Success)
                        {
                            SetFailure("Could not extract " + relative + ": " + fileRequest.error);
                            yield break;
                        }

                        byte[] data = fileRequest.downloadHandler.data;
                        if (data == null || data.LongLength != item.bytes)
                        {
                            SetFailure("File size does not match the import manifest: " + relative);
                            yield break;
                        }

                        if (!string.Equals(Hash(data), item.sha256,
                            StringComparison.OrdinalIgnoreCase))
                        {
                            SetFailure("SHA-256 verification failed for: " + relative);
                            yield break;
                        }

                        string temporary = destination + ".tmp";
                        File.WriteAllBytes(temporary, data);
                        if (File.Exists(destination)) File.Delete(destination);
                        File.Move(temporary, destination);
                        transferredBytes += data.LongLength;
                    }
                }

                completed++;
                progress = completed / (float)manifest.files.Length;
                status = "Verified " + completed + " / " + manifest.files.Length +
                    " files (" + Mathf.RoundToInt(progress * 100f) + "%)";
            }

            string marker = Path.Combine(persistentRoot, ".original-game-import-complete");
            File.WriteAllText(marker, manifest.source_archive + "|" +
                manifest.source_version + "|" + manifest.file_count + "|" +
                manifest.total_bytes, Encoding.UTF8);

            Debug.Log("[Masiret Original Host] Verified original game import. Files=" +
                manifest.file_count + ", bytes=" + manifest.total_bytes +
                ", downloadedThisLaunch=" + transferredBytes);

            status = "Original game files are ready. Starting the game...";
            progress = 1f;
        }
    }

    static bool IsSafeRelativePath(string path)
    {
        if (string.IsNullOrEmpty(path) || Path.IsPathRooted(path)) return false;
        string normalized = path.Replace('\\', '/');
        if (normalized.StartsWith("/", StringComparison.Ordinal)) return false;
        string[] segments = normalized.Split('/');
        for (int i = 0; i < segments.Length; i++)
            if (segments[i] == ".." || segments[i] == "." || segments[i].Length == 0)
                return false;
        return true;
    }

    static string BuildStreamingAssetUrl(string baseUrl, string relativePath)
    {
        string[] segments = relativePath.Split('/');
        for (int i = 0; i < segments.Length; i++)
            segments[i] = Uri.EscapeDataString(segments[i]);
        return baseUrl.TrimEnd('/') + "/" + string.Join("/", segments);
    }

    static string Hash(byte[] data)
    {
        using (SHA256 sha = SHA256.Create())
        {
            byte[] digest = sha.ComputeHash(data);
            StringBuilder text = new StringBuilder(digest.Length * 2);
            for (int i = 0; i < digest.Length; i++)
                text.Append(digest[i].ToString("x2"));
            return text.ToString();
        }
    }

    void TryRequestAttach(string entryUrl)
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
                activity.Call("runOnUiThread",
                    new MainThreadRunnable(delegate { AttachWebViewOnUiThread(entryUrl); }));
            }
        }
        catch (Exception exception)
        {
            Debug.LogWarning("[Masiret Original Host] Waiting for Android Activity: " +
                exception.Message);
        }
    }

    void AttachWebViewOnUiThread(string entryUrl)
    {
        if (attached || activity == null) return;

        try
        {
            AndroidJavaObject window = activity.Call<AndroidJavaObject>("getWindow");
            window.Call("addFlags", 128); // FLAG_KEEP_SCREEN_ON

            decorView = window.Call<AndroidJavaObject>("getDecorView");
            decorView.Call("setSystemUiVisibility", 5894);

            webView = new AndroidJavaObject("android.webkit.WebView", activity);
            AndroidJavaObject settings = webView.Call<AndroidJavaObject>("getSettings");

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
            settings.Call("setMixedContentMode", 0);

            webView.Call("setWebViewClient",
                new AndroidJavaObject("android.webkit.WebViewClient"));
            webView.Call("setWebChromeClient",
                new AndroidJavaObject("android.webkit.WebChromeClient"));
            webView.Call("setOverScrollMode", 2);
            webView.Call("setBackgroundColor", unchecked((int)0xFF0A0805));
            webView.Call("setLayerType", 2, null);
            webView.Call("setFocusable", true);
            webView.Call("setFocusableInTouchMode", true);

            // Insert the WebView into android.R.id.content above UnityPlayer's
            // SurfaceView so the original game's actual UI is visible and receives touch.
            contentRoot = activity.Call<AndroidJavaObject>("findViewById", 16908290);
            if (contentRoot == null)
                throw new InvalidOperationException("Android content root (android.R.id.content) was not found.");

            using (AndroidJavaObject layout =
                new AndroidJavaObject("android.widget.FrameLayout$LayoutParams", -1, -1))
            {
                contentRoot.Call("addView", webView, layout);
            }

            webView.Call("setElevation", 100f);
            webView.Call("bringToFront");
            webView.Call("requestFocus");
            webView.Call("loadUrl", entryUrl);
            attached = true;

            Debug.Log("[Masiret Original Host] Original game loaded from persistent storage: " +
                entryUrl);
        }
        catch (Exception exception)
        {
            SetFailure("Could not open the original game WebView: " + exception.Message);
            Debug.LogError("[Masiret Original Host] WebView attach failed: " + exception);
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
                Debug.LogWarning("[Masiret Original Host] Back-key handling failed: " +
                    exception.Message);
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
            Debug.LogWarning("[Masiret Original Host] WebView lifecycle notification failed: " +
                exception.Message);
        }
    }

    void OnGUI()
    {
        if (attached || string.IsNullOrEmpty(status)) return;

        GUI.color = Color.white;
        GUIStyle titleStyle = new GUIStyle(GUI.skin.label)
        {
            alignment = TextAnchor.MiddleCenter,
            fontSize = Mathf.Clamp(Screen.height / 22, 20, 34),
            fontStyle = FontStyle.Bold
        };
        GUIStyle bodyStyle = new GUIStyle(GUI.skin.label)
        {
            alignment = TextAnchor.MiddleCenter,
            fontSize = Mathf.Clamp(Screen.height / 42, 13, 21),
            wordWrap = true
        };

        float width = Mathf.Min(Screen.width * 0.84f, 720f);
        float left = (Screen.width - width) * 0.5f;
        float top = Screen.height * 0.38f;
        GUI.Label(new Rect(left, top, width, 56f), "MASIRET NAGM", titleStyle);
        string visibleMessage = string.IsNullOrEmpty(errorMessage) ? status : "ERROR: " + errorMessage;
        GUI.Label(new Rect(left, top + 64f, width, 82f), visibleMessage, bodyStyle);

        if (string.IsNullOrEmpty(errorMessage))
        {
            GUI.Box(new Rect(left, top + 154f, width, 12f), GUIContent.none);
            GUI.Box(new Rect(left, top + 154f, width * Mathf.Clamp01(progress), 12f), GUIContent.none);
            GUI.Label(new Rect(left, top + 174f, width, 28f),
                Mathf.RoundToInt(progress * 100f) + "%", bodyStyle);
        }
    }

    void SetFailure(string message)
    {
        errorMessage = message;
        status = "Original game could not start.";
        Debug.LogError("[Masiret Original Host] " + message);
    }

    void OnDestroy()
    {
        RemoveWebView();
    }

    void RemoveWebView()
    {
        try
        {
            if (contentRoot != null && webView != null)
                contentRoot.Call("removeView", webView);
        }
        catch { }

        try { webView?.Call("destroy"); } catch { }
        webView?.Dispose();
        webView = null;
        decorView?.Dispose();
        decorView = null;
        contentRoot?.Dispose();
        contentRoot = null;
        attached = false;
    }
#endif
}
