using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>
/// Lightweight broadcast-stadium dressing for Be A Legend.
/// Geometry is combined per stand to keep draw calls low on Android devices.
/// Pitch dimensions remain 105 x 68 metres.
/// </summary>
public sealed class BeALegendStadiumPresentation : MonoBehaviour
{
    [Header("Stadium palette")]
    public Color standColor = new Color(0.075f, 0.105f, 0.14f);
    public Color fasciaColor = new Color(0.025f, 0.045f, 0.065f);
    public Color roofColor = new Color(0.12f, 0.16f, 0.19f);
    public Color seatAccent = new Color(0.72f, 0.12f, 0.10f);

    const float HalfLength = 52.5f;
    const float HalfWidth = 34f;
    readonly Dictionary<Color, Material> materialCache = new Dictionary<Color, Material>();
    readonly List<Mesh> generatedMeshes = new List<Mesh>();
    bool buildAttempted;

    public void Build()
    {
        if (buildAttempted)
            return;
        buildAttempted = true;

        BuildStand("North Stand", true, false);
        BuildStand("South Stand", false, false);
        BuildStand("West Stand", true, true);
        BuildStand("East Stand", false, true);
        BuildRoofAndFascia();
        BuildFloodlights();
        BuildPerimeterWalkway();
        BuildGoalNets();
        BuildAdvertisingBoards();
        BuildTechnicalAreas();
        BuildStadiumSupports();
    }

    void BuildStand(string standName, bool negativeSide, bool endStand)
    {
        var root = new GameObject(standName);
        root.transform.SetParent(transform, false);
        var pieces = new List<CombineInstance>();
        Mesh source = Resources.GetBuiltinResource<Mesh>("Cube.fbx");
        if (source == null) source = CreateCubeMesh();

        const int rows = 9;
        for (int row = 0; row < rows; row++)
        {
            float rise = 0.48f + row * 0.48f;
            float depth = 1.05f;
            float y = 0.32f + row * 0.52f;
            Vector3 position;
            Vector3 scale;
            if (!endStand)
            {
                float z = (negativeSide ? -1f : 1f) * (HalfWidth + 3.2f + row * 1.05f);
                position = new Vector3(0f, y, z);
                scale = new Vector3(101f, rise, depth);
            }
            else
            {
                float x = (negativeSide ? -1f : 1f) * (HalfLength + 3.2f + row * 1.05f);
                position = new Vector3(x, y, 0f);
                scale = new Vector3(depth, rise, 65f);
            }

            pieces.Add(new CombineInstance
            {
                mesh = source,
                transform = root.transform.worldToLocalMatrix * Matrix4x4.TRS(position, Quaternion.identity, scale)
            });
        }

        var combined = new Mesh { name = standName + " Combined Mesh" };
        generatedMeshes.Add(combined);
        combined.indexFormat = IndexFormat.UInt32;
        combined.CombineMeshes(pieces.ToArray(), true, true);
        var filter = root.AddComponent<MeshFilter>();
        filter.sharedMesh = combined;
        var renderer = root.AddComponent<MeshRenderer>();
        renderer.sharedMaterial = MakeMaterial(standColor);
        renderer.shadowCastingMode = ShadowCastingMode.On;
        renderer.receiveShadows = true;

        AddStandAccent(root.transform, endStand, negativeSide);
        BuildCrowd(root.transform, source, endStand, negativeSide, standName);
    }

    void BuildCrowd(Transform parent, Mesh cubeMesh, bool endStand, bool negativeSide, string standName)
    {
        // Crowd is represented by three combined low-poly color groups rather than
        // hundreds of individual GameObjects, keeping Android draw calls bounded.
        var groups = new List<CombineInstance>[3]
        {
            new List<CombineInstance>(),
            new List<CombineInstance>(),
            new List<CombineInstance>()
        };
        Color[] colors =
        {
            new Color(0.18f, 0.28f, 0.42f),
            new Color(0.62f, 0.16f, 0.14f),
            new Color(0.68f, 0.66f, 0.56f)
        };

        const int rows = 8;
        int columns = endStand ? 18 : 32;
        for (int row = 0; row < rows; row++)
        {
            for (int column = 0; column < columns; column++)
            {
                Vector3 position;
                if (!endStand)
                {
                    float x = Mathf.Lerp(-47f, 47f, (column + 0.5f) / columns);
                    float z = (negativeSide ? -1f : 1f) * (HalfWidth + 3.2f + row * 1.05f);
                    position = new Vector3(x, 0.92f + row * 0.76f, z);
                }
                else
                {
                    float z = Mathf.Lerp(-30f, 30f, (column + 0.5f) / columns);
                    float x = (negativeSide ? -1f : 1f) * (HalfLength + 3.2f + row * 1.05f);
                    position = new Vector3(x, 0.92f + row * 0.76f, z);
                }

                int group = (row * 7 + column * 3 + column / 4) % colors.Length;
                groups[group].Add(new CombineInstance
                {
                    mesh = cubeMesh,
                    transform = parent.worldToLocalMatrix * Matrix4x4.TRS(
                        position, Quaternion.identity, new Vector3(0.28f, 0.42f, 0.24f))
                });
            }
        }

        var crowdRoot = new GameObject(standName + " Crowd");
        crowdRoot.transform.SetParent(parent, false);
        for (int group = 0; group < groups.Length; group++)
        {
            if (groups[group].Count == 0) continue;
            var mesh = new Mesh { name = standName + " Crowd Mesh " + group };
            generatedMeshes.Add(mesh);
            mesh.indexFormat = IndexFormat.UInt32;
            mesh.CombineMeshes(groups[group].ToArray(), true, true);
            var child = new GameObject("Crowd Color " + group);
            child.transform.SetParent(crowdRoot.transform, false);
            child.AddComponent<MeshFilter>().sharedMesh = mesh;
            MeshRenderer crowdRenderer = child.AddComponent<MeshRenderer>();
            crowdRenderer.sharedMaterial = MakeMaterial(colors[group]);
            // Crowd is decorative, dense geometry. Rendering its shadows adds
            // avoidable shadow-map work on mobile without improving pitch readability.
            crowdRenderer.shadowCastingMode = ShadowCastingMode.Off;
            crowdRenderer.receiveShadows = false;
        }
    }

    void AddStandAccent(Transform parent, bool endStand, bool negativeSide)
    {
        var accent = GameObject.CreatePrimitive(PrimitiveType.Cube);
        accent.name = "Stand Accent Band";
        accent.transform.SetParent(parent, false);
        if (!endStand)
        {
            accent.transform.localPosition = new Vector3(0f, 1.05f, (negativeSide ? -1f : 1f) * 40.2f);
            accent.transform.localScale = new Vector3(100f, 0.22f, 0.35f);
        }
        else
        {
            accent.transform.localPosition = new Vector3((negativeSide ? -1f : 1f) * 58.7f, 1.05f, 0f);
            accent.transform.localScale = new Vector3(0.35f, 0.22f, 64f);
        }
        accent.GetComponent<Renderer>().sharedMaterial = MakeMaterial(seatAccent);
        Destroy(accent.GetComponent<Collider>());
    }

    void BuildGoalNets()
    {
        // Both goals share one mesh and renderer instead of 114 individual
        // LineRenderer objects, reducing hierarchy and draw-call overhead.
        var vertices = new List<Vector3>(456);
        var triangles = new List<int>(684);
        for (int side = -1; side <= 1; side += 2)
        {
            float backX = side * 55.8f;
            float goalX = side * 52.5f;
            const float halfWidth = 3.66f;
            const float height = 2.44f;
            const int verticalCount = 13;
            for (int i = 0; i < verticalCount; i++)
            {
                float z = Mathf.Lerp(-halfWidth, halfWidth, i / (float)(verticalCount - 1));
                AddNetSegment(vertices, triangles, new Vector3(goalX, 0.08f, z),
                    new Vector3(backX, 0.08f, z));
                AddNetSegment(vertices, triangles, new Vector3(backX, 0.08f, z),
                    new Vector3(backX, height, z));
                AddNetSegment(vertices, triangles, new Vector3(goalX, height, z),
                    new Vector3(backX, height, z));
            }
            for (int row = 0; row <= 5; row++)
            {
                float y = Mathf.Lerp(0.08f, height, row / 5f);
                AddNetSegment(vertices, triangles, new Vector3(backX, y, -halfWidth),
                    new Vector3(backX, y, halfWidth));
                AddNetSegment(vertices, triangles, new Vector3(goalX, y, -halfWidth),
                    new Vector3(backX, y, -halfWidth));
                AddNetSegment(vertices, triangles, new Vector3(goalX, y, halfWidth),
                    new Vector3(backX, y, halfWidth));
            }
        }

        var mesh = new Mesh { name = "Both Goals Combined Net Mesh" };
        mesh.indexFormat = IndexFormat.UInt32;
        mesh.SetVertices(vertices);
        mesh.SetTriangles(triangles, 0);
        mesh.RecalculateNormals();
        mesh.RecalculateBounds();
        generatedMeshes.Add(mesh);

        var netObject = new GameObject("Goal Nets Combined");
        netObject.transform.SetParent(transform, false);
        netObject.AddComponent<MeshFilter>().sharedMesh = mesh;
        var renderer = netObject.AddComponent<MeshRenderer>();
        renderer.sharedMaterial = MakeMaterial(new Color(0.88f, 0.91f, 0.92f));
        renderer.shadowCastingMode = ShadowCastingMode.Off;
        renderer.receiveShadows = false;
    }

    void AddNetSegment(List<Vector3> vertices, List<int> triangles, Vector3 start, Vector3 end)
    {
        Vector3 direction = end - start;
        if (direction.sqrMagnitude <= 0.000001f)
            return;

        Vector3 reference = Mathf.Abs(Vector3.Dot(direction.normalized, Vector3.up)) > 0.95f
            ? Vector3.forward
            : Vector3.up;
        Vector3 side = Vector3.Cross(direction.normalized, reference).normalized * 0.0125f;
        Vector3 a = transform.InverseTransformPoint(start - side);
        Vector3 b = transform.InverseTransformPoint(start + side);
        Vector3 c = transform.InverseTransformPoint(end - side);
        Vector3 d = transform.InverseTransformPoint(end + side);
        int first = vertices.Count;
        vertices.Add(a);
        vertices.Add(b);
        vertices.Add(c);
        vertices.Add(d);

        // Emit both windings so the fine net remains visible from either side.
        triangles.Add(first);
        triangles.Add(first + 1);
        triangles.Add(first + 2);
        triangles.Add(first + 2);
        triangles.Add(first + 1);
        triangles.Add(first + 3);
        triangles.Add(first + 2);
        triangles.Add(first + 1);
        triangles.Add(first);
        triangles.Add(first + 3);
        triangles.Add(first + 1);
        triangles.Add(first + 2);
    }

    void BuildAdvertisingBoards()
    {
        Color board = new Color(0.025f, 0.32f, 0.42f);
        Color trim = new Color(0.08f, 0.78f, 0.82f);
        MakeBlock("North LED Advertising", new Vector3(0f, 0.62f, -35.8f),
            new Vector3(99f, 1.05f, 0.42f), board);
        MakeBlock("South LED Advertising", new Vector3(0f, 0.62f, 35.8f),
            new Vector3(99f, 1.05f, 0.42f), board);
        MakeBlock("West LED Advertising", new Vector3(-53.9f, 0.62f, 0f),
            new Vector3(0.42f, 1.05f, 62f), board);
        MakeBlock("East LED Advertising", new Vector3(53.9f, 0.62f, 0f),
            new Vector3(0.42f, 1.05f, 62f), board);
        MakeBlock("North LED Accent", new Vector3(0f, 1.17f, -35.8f),
            new Vector3(99f, 0.08f, 0.44f), trim);
        MakeBlock("South LED Accent", new Vector3(0f, 1.17f, 35.8f),
            new Vector3(99f, 0.08f, 0.44f), trim);
    }

    void BuildTechnicalAreas()
    {
        Color benchColor = new Color(0.035f, 0.07f, 0.10f);
        Color seatColor = new Color(0.78f, 0.80f, 0.82f);
        for (int side = -1; side <= 1; side += 2)
        {
            float z = side * 42.2f;
            MakeBlock("Technical Area Floor", new Vector3(0f, 0.04f, z),
                new Vector3(22f, 0.12f, 3.2f), fasciaColor);
            MakeBlock("Substitute Bench Back", new Vector3(0f, 1.55f, z + side * 1.25f),
                new Vector3(18f, 2.5f, 0.25f), benchColor);
            MakeBlock("Substitute Bench Roof", new Vector3(0f, 2.85f, z),
                new Vector3(19f, 0.18f, 3.0f), roofColor);
            for (int seat = 0; seat < 10; seat++)
            {
                float x = -8.1f + seat * 1.8f;
                MakeBlock("Substitute Seat", new Vector3(x, 0.72f, z),
                    new Vector3(1.25f, 0.18f, 0.72f), seatColor);
            }
        }

        MakeBlock("Players Tunnel Floor", new Vector3(0f, 0.05f, -38.8f),
            new Vector3(5.5f, 0.12f, 5.2f), fasciaColor);
        MakeBlock("Players Tunnel Left", new Vector3(-2.6f, 1.5f, -39.2f),
            new Vector3(0.22f, 3f, 4.4f), roofColor);
        MakeBlock("Players Tunnel Right", new Vector3(2.6f, 1.5f, -39.2f),
            new Vector3(0.22f, 3f, 4.4f), roofColor);
        MakeBlock("Players Tunnel Roof", new Vector3(0f, 3f, -39.2f),
            new Vector3(5.4f, 0.22f, 4.4f), roofColor);
    }

    void BuildStadiumSupports()
    {
        for (int side = -1; side <= 1; side += 2)
        {
            for (int end = -1; end <= 1; end += 2)
            {
                MakeBlock("Roof Support", new Vector3(end * 69f, 7.8f, side * 43f),
                    new Vector3(0.65f, 15.6f, 0.65f), fasciaColor);
            }
        }
    }


    void BuildRoofAndFascia()
    {
        MakeBlock("North Roof", new Vector3(0f, 15.5f, -49f), new Vector3(108f, 0.8f, 12f), roofColor);
        MakeBlock("South Roof", new Vector3(0f, 15.5f, 49f), new Vector3(108f, 0.8f, 12f), roofColor);
        MakeBlock("West Roof", new Vector3(-67.5f, 15.5f, 0f), new Vector3(12f, 0.8f, 78f), roofColor);
        MakeBlock("East Roof", new Vector3(67.5f, 15.5f, 0f), new Vector3(12f, 0.8f, 78f), roofColor);

        MakeBlock("North Outer Fascia", new Vector3(0f, 11.8f, -56f), new Vector3(108f, 1.2f, 0.7f), fasciaColor);
        MakeBlock("South Outer Fascia", new Vector3(0f, 11.8f, 56f), new Vector3(108f, 1.2f, 0.7f), fasciaColor);
        MakeBlock("West Outer Fascia", new Vector3(-74f, 11.8f, 0f), new Vector3(0.7f, 1.2f, 78f), fasciaColor);
        MakeBlock("East Outer Fascia", new Vector3(74f, 11.8f, 0f), new Vector3(0.7f, 1.2f, 78f), fasciaColor);
    }

    void BuildFloodlights()
    {
        Vector3[] positions =
        {
            new Vector3(-58f, 20f, -43f), new Vector3(58f, 20f, -43f),
            new Vector3(-58f, 20f, 43f), new Vector3(58f, 20f, 43f)
        };
        for (int i = 0; i < positions.Length; i++)
        {
            var pole = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            pole.name = "Floodlight Mast " + (i + 1);
            pole.transform.SetParent(transform, false);
            pole.transform.position = positions[i] + Vector3.down * 2.5f;
            pole.transform.localScale = new Vector3(0.22f, 17.5f, 0.22f);
            pole.GetComponent<Renderer>().sharedMaterial = MakeMaterial(fasciaColor);
            Destroy(pole.GetComponent<Collider>());

            var lamp = new GameObject("Floodlight " + (i + 1));
            lamp.transform.SetParent(transform, false);
            lamp.transform.position = positions[i] + Vector3.up * 14f;
            var light = lamp.AddComponent<Light>();
            light.type = LightType.Spot;
            light.color = new Color(0.82f, 0.9f, 1f);
            light.intensity = 5f;
            light.range = 95f;
            light.spotAngle = 105f;
            light.shadows = LightShadows.None;
            // The directional sun already illuminates the pitch. Four overlapping
            // real-time spotlights add substantial per-pixel work on mobile GPUs.
            // Keep the stadium lamps for desktop, but disable their Light components
            // on mobile while retaining the visible masts and lamp fixtures.
            light.enabled = !Application.isMobilePlatform;
            lamp.transform.rotation = Quaternion.LookRotation(new Vector3(-positions[i].x, -20f, -positions[i].z).normalized);
        }
    }

    void BuildPerimeterWalkway()
    {
        MakeBlock("North Concourse", new Vector3(0f, -0.03f, -39f), new Vector3(108f, 0.18f, 1.4f), fasciaColor);
        MakeBlock("South Concourse", new Vector3(0f, -0.03f, 39f), new Vector3(108f, 0.18f, 1.4f), fasciaColor);
        MakeBlock("West Concourse", new Vector3(-57.5f, -0.03f, 0f), new Vector3(1.4f, 0.18f, 76f), fasciaColor);
        MakeBlock("East Concourse", new Vector3(57.5f, -0.03f, 0f), new Vector3(1.4f, 0.18f, 76f), fasciaColor);
    }

    GameObject MakeBlock(string objectName, Vector3 position, Vector3 scale, Color color)
    {
        var block = GameObject.CreatePrimitive(PrimitiveType.Cube);
        block.name = objectName;
        block.transform.SetParent(transform, false);
        block.transform.position = position;
        block.transform.localScale = scale;
        block.GetComponent<Renderer>().sharedMaterial = MakeMaterial(color);
        Destroy(block.GetComponent<Collider>());
        return block;
    }

    Material MakeMaterial(Color color)
    {
        Material cached;
        if (materialCache.TryGetValue(color, out cached) && cached != null)
            return cached;

        // Select a shader that belongs to the active render pipeline. Asking
        // for URP/Lit in a Built-in project can return a missing shader in an
        // Android player, which renders every runtime mesh bright magenta.
        bool usesScriptablePipeline =
            UnityEngine.Rendering.GraphicsSettings.currentRenderPipeline != null;
        Shader shader = usesScriptablePipeline
            ? Shader.Find("Universal Render Pipeline/Lit")
            : Shader.Find("Standard");
        if (shader == null) shader = Shader.Find("Unlit/Color");
        if (shader == null)
            shader = usesScriptablePipeline ? Shader.Find("Standard") :
                Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null) shader = Shader.Find("Hidden/InternalErrorShader");
        if (shader == null)
        {
            Debug.LogError("[Be A Legend] No compatible Shader was found for stadium materials.", this);
            return null;
        }

        Material material = new Material(shader) { color = color };
        materialCache[color] = material;
        return material;
    }

    Mesh CreateCubeMesh()
    {
        var temporary = GameObject.CreatePrimitive(PrimitiveType.Cube);
        Mesh mesh = Instantiate(temporary.GetComponent<MeshFilter>().sharedMesh);
        generatedMeshes.Add(mesh);
        Destroy(temporary);
        return mesh;
    }

    void OnDestroy()
    {
        foreach (Mesh mesh in generatedMeshes)
        {
            if (mesh == null) continue;
            if (Application.isPlaying) Destroy(mesh);
            else DestroyImmediate(mesh);
        }
        generatedMeshes.Clear();

        foreach (Material material in materialCache.Values)
        {
            if (material == null) continue;
            if (Application.isPlaying) Destroy(material);
            else DestroyImmediate(material);
        }
        materialCache.Clear();
    }
}
