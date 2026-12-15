extends Node3D

const MODEL_PATH := "res://Sports_Male_01_animations.glb"
var model: Node3D
var animation_player: AnimationPlayer
var animation_names: Array[StringName] = []
var animation_index := 0
var status_label: Label

func _ready() -> void:
	_build_stage()
	_load_character()

func _build_stage() -> void:
	var floor := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(18, 18)
	floor.mesh = plane
	var floor_mat := StandardMaterial3D.new()
	floor_mat.albedo_color = Color(0.12, 0.28, 0.16)
	floor_mat.roughness = 1.0
	floor.material_override = floor_mat
	add_child(floor)

	var world_env := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.035, 0.055, 0.08)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.7, 0.75, 0.85)
	env.ambient_light_energy = 0.8
	world_env.environment = env
	add_child(world_env)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, -28, 0)
	sun.light_energy = 1.4
	add_child(sun)

	var camera := Camera3D.new()
	camera.position = Vector3(3.5, 2.4, 5.5)
	camera.look_at(Vector3(0, 1, 0), Vector3.UP)
	camera.current = true
	add_child(camera)

	var ui := CanvasLayer.new()
	add_child(ui)
	var panel := PanelContainer.new()
	panel.position = Vector2(16, 16)
	panel.custom_minimum_size = Vector2(340, 96)
	ui.add_child(panel)
	var column := VBoxContainer.new()
	panel.add_child(column)
	status_label = Label.new()
	status_label.text = "Masirat Najm | Godot import test"
	column.add_child(status_label)
	var hint := Label.new()
	hint.text = "SPACE: next animation   |   R: restart"
	column.add_child(hint)

func _load_character() -> void:
	if not ResourceLoader.exists(MODEL_PATH):
		status_label.text = "ERROR: GLB not found: " + MODEL_PATH
		return
	var packed := load(MODEL_PATH) as PackedScene
	if packed == null:
		status_label.text = "ERROR: Godot could not import the GLB."
		return
	model = packed.instantiate() as Node3D
	if model == null:
		status_label.text = "ERROR: GLB root is not Node3D."
		return
	add_child(model)
	model.position = Vector3.ZERO
	model.scale = Vector3.ONE
	animation_player = _find_animation_player(model)
	if animation_player == null:
		status_label.text = "Model loaded; no AnimationPlayer found."
		return
	for anim_name in animation_player.get_animation_list():
		animation_names.append(anim_name)
	status_label.text = "GLB loaded | animations: %d" % animation_names.size()
	if animation_names.size() > 0:
		_play_animation(0)

func _find_animation_player(root: Node) -> AnimationPlayer:
	if root is AnimationPlayer:
		return root as AnimationPlayer
	for child in root.get_children():
		var found := _find_animation_player(child)
		if found != null:
			return found
	return null

func _play_animation(index: int) -> void:
	if animation_player == null or animation_names.is_empty():
		return
	animation_index = posmod(index, animation_names.size())
	var anim_name := animation_names[animation_index]
	animation_player.play(anim_name)
	status_label.text = "Animation %d/%d: %s" % [animation_index + 1, animation_names.size(), String(anim_name)]

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE:
			_play_animation(animation_index + 1)
		elif event.keycode == KEY_R and animation_player != null and not animation_names.is_empty():
			_play_animation(animation_index)
