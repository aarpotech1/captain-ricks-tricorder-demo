extends Node3D
## Tricorder SPACE stage — the panel's live 3D window (Godot 4).
##
## Builds the SS Doober (an ORIGINAL design: long hull, brass-banded
## ring, twin engine pods) from engine primitives in code, hangs her
## in a star shell, and keeps her gently on station. When exported to
## Web, this is the WebGL stage that renders live inside the SPACE
## deck of the Tricorder panel. See MERGE-NOTES.txt.
##
## Panel hooks (called from the panel side in a later merge, via the
## Godot JavaScript bridge):
##   set_heading(degrees)   — swing the ship to a heading
##   set_engine_glow(0..2)  — engine glow level

var _t: float = 0.0
var _ship: Node3D
var _glow_mat: StandardMaterial3D
var _glow_level: float = 1.0
var _heading: float = 0.0


func _ready() -> void:
    _ship = Node3D.new()
    _ship.name = "SSDoober"
    _ship.position = Vector3(0.0, 0.0, -2.0)
    add_child(_ship)
    _build_ship()
    _build_stars()


func _process(delta: float) -> void:
    _t += delta
    _ship.position.y = sin(_t * 0.5) * 0.15
    _ship.rotation.y = _heading + sin(_t * 0.05) * 0.05
    _glow_mat.emission_energy_multiplier = _glow_level * (1.3 + 0.45 * sin(_t * 3.0))


func set_heading(degrees: float) -> void:
    _heading = deg_to_rad(degrees)


func set_engine_glow(level: float) -> void:
    _glow_level = clampf(level, 0.0, 2.0)


func _mat(albedo: Color, metallic: float, roughness: float) -> StandardMaterial3D:
    var m := StandardMaterial3D.new()
    m.albedo_color = albedo
    m.metallic = metallic
    m.roughness = roughness
    return m


func _part(mesh: Mesh, mat: Material, pos: Vector3, rot_deg := Vector3.ZERO) -> MeshInstance3D:
    var mi := MeshInstance3D.new()
    mi.mesh = mesh
    if mat != null:
        mi.material_override = mat
    mi.position = pos
    mi.rotation_degrees = rot_deg
    _ship.add_child(mi)
    return mi


func _build_ship() -> void:
    var hull_mat := _mat(Color(0.62, 0.66, 0.72), 0.6, 0.4)
    var dark_mat := _mat(Color(0.15, 0.16, 0.2), 0.4, 0.6)
    var brass_mat := _mat(Color(0.55, 0.42, 0.2), 0.85, 0.35)
    var glass_mat := _mat(Color(0.3, 0.7, 0.9), 0.1, 0.15)
    glass_mat.emission_enabled = true
    glass_mat.emission = Color(0.2, 0.75, 0.85)
    glass_mat.emission_energy_multiplier = 0.7
    _glow_mat = _mat(Color(0.25, 0.08, 0.02), 0.2, 0.5)
    _glow_mat.emission_enabled = true
    _glow_mat.emission = Color(1.0, 0.45, 0.1)
    _glow_mat.emission_energy_multiplier = 1.3

    # Long hull, lying along Z (capsule axis is Y until turned).
    var hull := CapsuleMesh.new()
    hull.radius = 0.55
    hull.height = 2.8
    hull.radial_segments = 24
    hull.rings = 8
    _part(hull, hull_mat, Vector3(0.0, 0.0, 0.3), Vector3(90.0, 0.0, 0.0))

    # Bridge dome, forward and high.
    var dome := SphereMesh.new()
    dome.radius = 0.34
    dome.height = 0.68
    dome.radial_segments = 24
    dome.rings = 12
    _part(dome, glass_mat, Vector3(0.0, 0.45, -0.7))

    # Lit window band around the forward hull.
    var band := TorusMesh.new()
    band.inner_radius = 0.5
    band.outer_radius = 0.57
    band.rings = 32
    band.ring_segments = 8
    _part(band, glass_mat, Vector3(0.0, 0.0, -0.55), Vector3(90.0, 0.0, 0.0))

    # The ring, with a brass stripe riding proud of it.
    var ring := TorusMesh.new()
    ring.inner_radius = 0.78
    ring.outer_radius = 0.98
    ring.rings = 40
    ring.ring_segments = 10
    _part(ring, hull_mat, Vector3(0.0, 0.0, 0.6), Vector3(90.0, 0.0, 0.0))
    var stripe := TorusMesh.new()
    stripe.inner_radius = 1.0
    stripe.outer_radius = 1.04
    stripe.rings = 40
    stripe.ring_segments = 6
    _part(stripe, brass_mat, Vector3(0.0, 0.0, 0.6), Vector3(90.0, 0.0, 0.0))

    # Twin engine pods aft, with shared glow caps (one material, so
    # the panel's glow hook breathes both engines together).
    for side in [-0.95, 0.95]:
        var pod := CylinderMesh.new()
        pod.top_radius = 0.2
        pod.bottom_radius = 0.24
        pod.height = 1.5
        pod.radial_segments = 20
        _part(pod, dark_mat, Vector3(side, -0.05, 1.1), Vector3(90.0, 0.0, 0.0))
        var cap := SphereMesh.new()
        cap.radius = 0.17
        cap.height = 0.34
        cap.radial_segments = 16
        cap.rings = 8
        _part(cap, _glow_mat, Vector3(side, -0.05, 1.9))

    # Tail fin with a brass tip light.
    var fin := BoxMesh.new()
    fin.size = Vector3(0.08, 0.7, 0.9)
    _part(fin, dark_mat, Vector3(0.0, 0.55, 1.55))
    var tip := SphereMesh.new()
    tip.radius = 0.06
    tip.height = 0.12
    tip.radial_segments = 10
    tip.rings = 5
    _part(tip, brass_mat, Vector3(0.0, 0.92, 1.55))


func _build_stars() -> void:
    var sphere := SphereMesh.new()
    sphere.radius = 0.07
    sphere.height = 0.14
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
    var count := 1200
    mm.instance_count = count
    var rng := RandomNumberGenerator.new()
    rng.seed = 2027
    for i in range(count):
        var dir := Vector3(
            rng.randf_range(-1.0, 1.0),
            rng.randf_range(-1.0, 1.0),
            rng.randf_range(-1.0, 1.0)
        )
        if dir.length() < 0.2:
            dir = Vector3(0.0, 0.0, -1.0)
        dir = dir.normalized()
        var dist := rng.randf_range(70.0, 110.0)
        mm.set_instance_transform(i, Transform3D(Basis(), dir * dist))
        var b := rng.randf_range(0.35, 1.0)
        mm.set_instance_color(i, Color(b, b, b * rng.randf_range(0.85, 1.0)))

    var mmi := MultiMeshInstance3D.new()
    mmi.name = "Stars"
    mmi.multimesh = mm
    add_child(mmi)
