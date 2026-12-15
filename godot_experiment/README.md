# Masirat Najm — Godot migration experiment

This is an isolated Godot 4.x test project. It does not replace or modify the Unity project.

## Setup
1. Download this repository branch as ZIP, or clone it.
2. Open the `godot_experiment` folder in Godot 4.x.
3. Ensure `Sports_Male_01_animations.glb` is copied from the repository root into this folder (same directory as `project.godot`).
4. Import, then run the project.

## Test scope
- Confirm GLB import and scene instantiation.
- Find the imported AnimationPlayer and enumerate available clips.
- Press Space to cycle through imported clips; R restarts the selected clip.

This is an import/animation smoke test only. Retargeting correctness, hand/finger deformation, root motion, and mobile performance still require visual testing in the Godot editor/device.
