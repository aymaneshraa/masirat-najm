#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;
using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;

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
