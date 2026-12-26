extends Node3D
## SS Doober Bridge — Tricorder Companion (Godot 4, GDScript).
##
## The companion's first room: the bridge of the SS Doober. A slow
## camera drift, a turning Earth outside the window, a breathing
## console light, and a star shell built in code at startup.
##
## Written in GDScript on purpose: GDScript is Python-family
## (indentation, dynamic typing, plain-English keywords), so the
## house's Python hand transfers straight over. See EXPORT-NOTES.txt
## for the one toolchain step this bench still owes (the Godot
## editor + export templates) before this project can be exported.

var _t: float = 0.0

@onready var _rig: Node3D = $CameraRig
@onready var _earth: MeshInstance3D = $Earth
@onready var _beacon: OmniLight3D = $ConsoleGlow


func _ready() -> void:
    _build_stars()


func _process(delta: float) -> void:
    _t += delta
    # A held breath of a camera move: sway, never a roller coaster.
    _rig.rotation.y = sin(_t * 0.10) * 0.07
    _rig.position.y = sin(_t * 0.06) * 0.12
    _earth.rotate_y(delta * 0.008)
    _beacon.light_energy = 0.8 + 0.35 * sin(_t * 2.2)


func _build_stars() -> void:
    var sphere := SphereMesh.new()
    sphere.radius = 0.06
    sphere.height = 0.12
    sphere.radial_segments = 6
    sphere.rings = 3
    var mat := StandardMaterial3D.new()
    mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    mat.vertex_color_use_as_albedo = true
    mat.albedo_color = Color(0.9, 0.95, 1.0)
    sphere.material = mat

    var mm := MultiMesh.new()
    mm.transform_format = MultiMesh.TRANSFORM_3D
    mm.use_colors = true
    mm.mesh = sphere
    var count := 700
    mm.instance_count = count
    var rng := RandomNumberGenerator.new()
    rng.seed = 420001
    for i in range(count):
        var dir := Vector3(
            rng.randf_range(-1.0, 1.0),
            rng.randf_range(-1.0, 1.0),
            rng.randf_range(-1.0, 1.0)
        )
        if dir.length() < 0.2:
            dir = Vector3(0.0, 0.0, -1.0)
        dir = dir.normalized()
        var dist := rng.randf_range(60.0, 90.0)
        mm.set_instance_transform(i, Transform3D(Basis(), dir * dist))
        var b := rng.randf_range(0.4, 1.0)
        mm.set_instance_color(i, Color(b, b, b * rng.randf_range(0.85, 1.0)))

    var mmi := MultiMeshInstance3D.new()
    mmi.name = "Stars"
    mmi.multimesh = mm
    add_child(mmi)
