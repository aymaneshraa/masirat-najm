#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;
using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Security.Cryptography;

/// <summary>
/// Starts a localhost HTTP server from Unity Editor and opens the exact
/// original game source in the user's default browser. This is a reliable
/// Windows Editor preview path because Android's native WebView is not an
/// in-Editor control. The browser loads the preserved local source, not a mock.
/// </summary>
[InitializeOnLoad]
public static class OriginalGameEditorPreview
{
    static TcpListener listener;
    static Thread serverThread;
    static volatile bool running;
    static string root;
    static string previewUrl;

    static OriginalGameEditorPreview()
    {
        EditorApplication.quitting += StopServer;
        AssemblyReloadEvents.beforeAssemblyReload += StopServer;
    }

    [Serializable]
    sealed class EditorImportFile
    {
        public string path;
        public long bytes;
        public string sha256;
    }

    [Serializable]
    sealed class EditorImportManifest
    {
        public string source_archive;
        public string source_version;
        public int file_count;
        public long total_bytes;
        public EditorImportFile[] files;
    }

    [MenuItem("Tools/Masiret Nagm/Validate Original Game Source")]
    public static void ValidateOriginalGameSource()
    {
        string sourceRoot = Path.GetFullPath(Path.Combine(Application.dataPath,
            "StreamingAssets/OriginalGame"));
        string manifestPath = Path.Combine(sourceRoot, "IMPORT_SOURCE_MANIFEST.json");
        try
        {
            if (!File.Exists(manifestPath))
                throw new FileNotFoundException("Original game import manifest is missing.", manifestPath);

            EditorImportManifest manifest = JsonUtility.FromJson<EditorImportManifest>(
                File.ReadAllText(manifestPath, Encoding.UTF8));
            if (manifest == null || manifest.files == null || manifest.files.Length == 0 ||
                manifest.file_count != manifest.files.Length)
                throw new InvalidDataException("Original game import manifest is empty or inconsistent.");

            string rootPrefix = sourceRoot.TrimEnd(Path.DirectorySeparatorChar,
                Path.AltDirectorySeparatorChar) + Path.DirectorySeparatorChar;
            long totalBytes = 0;
            int verified = 0;
            int windowsLineEndingFiles = 0;

            try
            {
                for (int i = 0; i < manifest.files.Length; i++)
                {
                    EditorImportFile item = manifest.files[i];
                    if (item == null || string.IsNullOrWhiteSpace(item.path) ||
                        string.IsNullOrWhiteSpace(item.sha256))
                        throw new InvalidDataException("Invalid import-manifest entry at index " + i + ".");

                    string relative = item.path.Replace('/', Path.DirectorySeparatorChar);
                    string fullPath = Path.GetFullPath(Path.Combine(sourceRoot, relative));
                    if (!fullPath.StartsWith(rootPrefix, StringComparison.OrdinalIgnoreCase))
                        throw new InvalidDataException("Unsafe path in source manifest: " + item.path);
                    if (!File.Exists(fullPath))
                        throw new FileNotFoundException("Original game source file is missing: " + item.path, fullPath);

                    byte[] bytes = File.ReadAllBytes(fullPath);
                    byte[] canonicalBytes = bytes;
                    bool exactSize = bytes.LongLength == item.bytes;
                    bool exactHash = exactSize &&
                        string.Equals(ComputeSha256(bytes), item.sha256, StringComparison.OrdinalIgnoreCase);

                    if (!exactHash)
                    {
                        // Git for Windows may check out text files with CRLF even though
                        // the source archive and manifest were created with LF. Accept
                        // only a line-ending-only conversion: after canonicalizing CRLF
                        // to LF, both the exact byte count and SHA-256 must match.
                        if (!IsLineEndingSensitiveTextFile(item.path))
                            throw new InvalidDataException(
                                "Source size/hash mismatch (binary files must match exactly): " + item.path);

                        canonicalBytes = NormalizeTextLineEndings(bytes);
                        if (canonicalBytes.LongLength != item.bytes)
                            throw new InvalidDataException(
                                "Source size mismatch after Windows line-ending normalization: " + item.path);

                        string normalizedHash = ComputeSha256(canonicalBytes);
                        if (!string.Equals(normalizedHash, item.sha256, StringComparison.OrdinalIgnoreCase))
                            throw new InvalidDataException(
                                "Source SHA-256 mismatch after Windows line-ending normalization: " + item.path);

                        windowsLineEndingFiles++;
                    }

                    totalBytes += canonicalBytes.LongLength;
                    verified++;
                    if (i % 12 == 0 || i == manifest.files.Length - 1)
                    {
                        EditorUtility.DisplayProgressBar("Validating Original Game Source",
                            "Checking " + (i + 1) + " / " + manifest.files.Length + ": " + item.path,
                            (i + 1f) / manifest.files.Length);
                    }
                }
            }
            finally
            {
                EditorUtility.ClearProgressBar();
            }

            string webRoot = Path.Combine(sourceRoot, "www");
            string[] requiredFiles =
            {
                "index.html",
                "js/native-compat.js",
                "js/core.js",
                "js/app.js",
                "js/rig.js",
                "js/stad3d.js",
                "js/v143-menu-hero.js"
            };
            for (int i = 0; i < requiredFiles.Length; i++)
            {
                string requiredPath = Path.Combine(webRoot,
                    requiredFiles[i].Replace('/', Path.DirectorySeparatorChar));
                if (!File.Exists(requiredPath))
                    throw new FileNotFoundException("Required original gameplay file is missing: " +
                        requiredFiles[i], requiredPath);
            }

            string index = File.ReadAllText(Path.Combine(webRoot, "index.html"), Encoding.UTF8);
            if (index.IndexOf("native-compat.js", StringComparison.Ordinal) < 0 ||
                index.IndexOf("v143-menu-hero.js", StringComparison.Ordinal) < 0)
                throw new InvalidDataException("The original entry page does not load the required Unity compatibility and V143 menu scripts.");

            if (totalBytes != manifest.total_bytes)
                throw new InvalidDataException("The verified total source byte count does not match the manifest.");

            string message = "Original game source is intact.\n\n" +
                "Source: " + manifest.source_archive + "\n" +
                "Snapshot: " + manifest.source_version + "\n" +
                "Files verified: " + verified + " / " + manifest.file_count + "\n" +
                "Bytes verified (canonical LF): " + totalBytes.ToString("N0") + "\n" +
                "Windows line-ending conversions normalized: " + windowsLineEndingFiles + "\n\n" +
                "This validates the original HTML/JavaScript/WebGL game source, not the separate Unity prototype Animator rig.";
            Debug.Log("[Masiret Nagm] " + message.Replace("\n", " | "));
            EditorUtility.DisplayDialog("Original Game Source - PASS", message, "OK");
        }
        catch (Exception exception)
        {
            EditorUtility.ClearProgressBar();
            Debug.LogError("[Masiret Nagm] Original game source validation failed: " + exception);
            EditorUtility.DisplayDialog("Original Game Source - FAIL", exception.Message, "OK");
        }
    }

    static bool IsLineEndingSensitiveTextFile(string path)
    {
        string extension = Path.GetExtension(path ?? string.Empty).ToLowerInvariant();
        switch (extension)
        {
            case ".txt": case ".md": case ".mjs": case ".js": case ".cjs":
            case ".json": case ".html": case ".htm": case ".css": case ".xml":
            case ".yml": case ".yaml": case ".webmanifest": case ".svg":
            case ".csv": case ".tsv": case ".sh": case ".py": case ".cs":
            case ".gradle": case ".properties": case ".toml": case ".ini": case ".license":
                return true;
            default:
                return false;
        }
    }

    static byte[] NormalizeTextLineEndings(byte[] bytes)
    {
        if (bytes == null || bytes.Length == 0)
            return bytes ?? new byte[0];

        using (MemoryStream normalized = new MemoryStream(bytes.Length))
        {
            for (int i = 0; i < bytes.Length; i++)
            {
                byte value = bytes[i];
                if (value == 13)
                {
                    // Fold both CRLF and lone CR into the manifest's canonical LF.
                    if (i + 1 < bytes.Length && bytes[i + 1] == 10)
                        i++;
                    normalized.WriteByte(10);
                }
                else
                {
                    normalized.WriteByte(value);
                }
            }
            return normalized.ToArray();
        }
    }

    static string ComputeSha256(byte[] bytes)
    {
        using (SHA256 sha = SHA256.Create())
        {
            byte[] digest = sha.ComputeHash(bytes);
            StringBuilder result = new StringBuilder(digest.Length * 2);
            for (int i = 0; i < digest.Length; i++)
                result.Append(digest[i].ToString("x2"));
            return result.ToString();
        }
    }

    [MenuItem("Tools/Masiret Nagm/Preview Original Game in Browser")]
    public static void OpenOriginalGame()
    {
        try
        {
            string projectRoot = Path.GetFullPath(Path.Combine(Application.dataPath,
                "StreamingAssets/OriginalGame/www"));
            string[] required =
            {
                "index.html", "js/core.js", "js/app.js",
                "js/render3d.js", "js/rig.js", "js/stad3d.js"
            };

            for (int i = 0; i < required.Length; i++)
            {
                string file = Path.Combine(projectRoot,
                    required[i].Replace('/', Path.DirectorySeparatorChar));
                if (!File.Exists(file))
                    throw new FileNotFoundException("Original game file is missing: " + required[i], file);
            }

            if (!running)
                StartServer(projectRoot);

            Application.OpenURL(previewUrl);
            Debug.Log("[Masiret Nagm] Original game preview opened: " + previewUrl);
            EditorUtility.DisplayDialog(
                "Masiret Nagm - Original Game Preview",
                "The original game source is now opening in your default browser.\n\n" +
                "Keep Unity Editor open while testing.\n" +
                "The page is served from the project's StreamingAssets/OriginalGame/www folder.\n\n" +
                "This tests the real V143 HTML/JavaScript/WebGL game, not the Unity prototype scene.",
                "OK");
        }
        catch (Exception exception)
        {
            Debug.LogError("[Masiret Nagm] Could not open original game preview: " + exception);
            EditorUtility.DisplayDialog(
                "Original game preview failed",
                exception.Message,
                "OK");
        }
    }

    [MenuItem("Tools/Masiret Nagm/Stop Original Game Preview")]
    public static void StopPreviewFromMenu()
    {
        StopServer();
        Debug.Log("[Masiret Nagm] Original game preview server stopped.");
    }

    static void StartServer(string webRoot)
    {
        root = Path.GetFullPath(webRoot);
        listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start(16);
        int port = ((IPEndPoint)listener.LocalEndpoint).Port;
        previewUrl = "http://127.0.0.1:" + port + "/index.html";
        running = true;

        serverThread = new Thread(ServerLoop);
        serverThread.IsBackground = true;
        serverThread.Name = "MasiretNagmOriginalGamePreview";
        serverThread.Start();

        Debug.Log("[Masiret Nagm] Local preview server started at " + previewUrl);
    }

    static void ServerLoop()
    {
        while (running)
        {
            try
            {
                TcpClient client = listener.AcceptTcpClient();
                ThreadPool.QueueUserWorkItem(HandleClient, client);
            }
            catch (SocketException)
            {
                if (!running) break;
            }
            catch (ObjectDisposedException)
            {
                break;
            }
            catch (Exception exception)
            {
                if (running)
                    Debug.LogWarning("[Masiret Nagm] Preview server: " + exception.Message);
            }
        }
    }

    static void HandleClient(object state)
    {
        using (TcpClient client = (TcpClient)state)
        {
            try
            {
                client.ReceiveTimeout = 10000;
                client.SendTimeout = 10000;
                using (NetworkStream stream = client.GetStream())
                using (StreamReader reader = new StreamReader(stream, Encoding.ASCII, false, 4096, true))
                {
                    string requestLine = reader.ReadLine();
                    if (string.IsNullOrEmpty(requestLine)) return;

                    string[] parts = requestLine.Split(' ');
                    if (parts.Length < 2)
                    {
                        WriteResponse(stream, 400, "Bad Request", "Invalid HTTP request.", "text/plain; charset=utf-8");
                        return;
                    }

                    string method = parts[0].ToUpperInvariant();
                    string target = parts[1];
                    string header;
                    while (!string.IsNullOrEmpty(header = reader.ReadLine())) { }

                    if (method != "GET" && method != "HEAD")
                    {
                        WriteResponse(stream, 405, "Method Not Allowed", "Only GET and HEAD are supported.", "text/plain; charset=utf-8");
                        return;
                    }

                    Uri uri;
                    if (!Uri.TryCreate("http://127.0.0.1" + target, UriKind.Absolute, out uri))
                    {
                        WriteResponse(stream, 400, "Bad Request", "Invalid request URL.", "text/plain; charset=utf-8");
                        return;
                    }

                    string relative = Uri.UnescapeDataString(uri.AbsolutePath).TrimStart('/');
                    if (string.IsNullOrEmpty(relative)) relative = "index.html";
                    relative = relative.Replace('/', Path.DirectorySeparatorChar);

                    string rootPrefix = root.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
                    string filePath = Path.GetFullPath(Path.Combine(rootPrefix, relative));
                    if (!filePath.StartsWith(rootPrefix, StringComparison.OrdinalIgnoreCase))
                    {
                        WriteResponse(stream, 403, "Forbidden", "Path is outside the original game root.", "text/plain; charset=utf-8");
                        return;
                    }

                    if (!File.Exists(filePath))
                    {
                        WriteResponse(stream, 404, "Not Found", "Original game asset not found: " + relative, "text/plain; charset=utf-8");
                        return;
                    }

                    byte[] body = File.ReadAllBytes(filePath);
                    string contentType = GetContentType(Path.GetExtension(filePath));
                    string responseHeader =
                        "HTTP/1.1 200 OK\r\n" +
                        "Content-Type: " + contentType + "\r\n" +
                        "Content-Length: " + body.Length + "\r\n" +
                        "Cache-Control: no-store\r\n" +
                        "Access-Control-Allow-Origin: *\r\n" +
                        "X-Content-Type-Options: nosniff\r\n" +
                        "Connection: close\r\n\r\n";
                    byte[] headerBytes = Encoding.ASCII.GetBytes(responseHeader);
                    stream.Write(headerBytes, 0, headerBytes.Length);
                    if (method == "GET")
                        stream.Write(body, 0, body.Length);
                }
            }
            catch (IOException exception)
            {
                // Browsers routinely cancel speculative, replaced, or no-longer-needed
                // asset requests. A closed client socket is not a game-source failure.
                Debug.Log("[Masiret Nagm] Preview client closed a request before the response completed: " +
                    exception.Message);
            }
            catch (SocketException exception)
            {
                Debug.Log("[Masiret Nagm] Preview client disconnected: " + exception.Message);
            }
            catch (ObjectDisposedException)
            {
                // Unity is shutting down or the preview server is being stopped.
            }
            catch (Exception exception)
            {
                Debug.LogWarning("[Masiret Nagm] Preview request failed: " + exception.Message);
            }
        }
    }

    static void WriteResponse(NetworkStream stream, int status, string reason,
        string text, string contentType)
    {
        byte[] body = Encoding.UTF8.GetBytes(text ?? "");
        string header =
            "HTTP/1.1 " + status + " " + reason + "\r\n" +
            "Content-Type: " + contentType + "\r\n" +
            "Content-Length: " + body.Length + "\r\n" +
            "Connection: close\r\n\r\n";
        byte[] headerBytes = Encoding.ASCII.GetBytes(header);
        stream.Write(headerBytes, 0, headerBytes.Length);
        stream.Write(body, 0, body.Length);
    }

    static string GetContentType(string extension)
    {
        switch ((extension ?? "").ToLowerInvariant())
        {
            case ".html": case ".htm": return "text/html; charset=utf-8";
            case ".js": case ".mjs": return "text/javascript; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".json": return "application/json; charset=utf-8";
            case ".webmanifest": return "application/manifest+json";
            case ".svg": return "image/svg+xml";
            case ".png": return "image/png";
            case ".jpg": case ".jpeg": return "image/jpeg";
            case ".webp": return "image/webp";
            case ".gif": return "image/gif";
            case ".glb": return "model/gltf-binary";
            case ".gltf": return "model/gltf+json";
            case ".woff": return "font/woff";
            case ".woff2": return "font/woff2";
            case ".ttf": return "font/ttf";
            case ".mp3": return "audio/mpeg";
            case ".wav": return "audio/wav";
            case ".ogg": return "audio/ogg";
            case ".mp4": return "video/mp4";
            case ".txt": return "text/plain; charset=utf-8";
            case ".wasm": return "application/wasm";
            default: return "application/octet-stream";
        }
    }

    static void StopServer()
    {
        running = false;
        try { listener?.Stop(); } catch { }
        listener = null;
        previewUrl = null;
        serverThread = null;
    }
}
#endif
