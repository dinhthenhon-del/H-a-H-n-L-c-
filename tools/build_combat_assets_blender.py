import bpy, bmesh, math, os
from mathutils import Vector

vfx_dir = r"d:/CUNG ĐÌNH/public/assets/vfx"
combat_dir = r"d:/CUNG ĐÌNH/public/assets/combat"
os.makedirs(vfx_dir, exist_ok=True)
os.makedirs(combat_dir, exist_ok=True)

# ==============================================================================
# PART 1: BLENDER 3D RENDERER FOR DEMO TACTICAL RINGS & 3D ELEMENTAL COMBAT SWIRLS
# Matching the exact look of the user's Demo Battle screenshot (0c17d4e3-ea87...)
# ==============================================================================
scene_name = "AGY_Demo_Combat_Scene"
if scene_name in bpy.data.scenes:
    bpy.data.scenes.remove(bpy.data.scenes[scene_name])
scene = bpy.data.scenes.new(scene_name)

for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
    try:
        scene.render.engine = eng
        break
    except Exception:
        pass

scene.render.film_transparent = True
scene.render.resolution_x = 640
scene.render.resolution_y = 640
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
try:
    scene.view_settings.view_transform = 'Standard'
except Exception:
    pass

world = bpy.data.worlds.new("DemoCombatWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.0, 0.0, 0.0, 1.0)
    bg.inputs[1].default_value = 0.0

cam_data = bpy.data.cameras.new("DemoCombatCam")
cam_data.lens = 45.0
cam_obj = bpy.data.objects.new("DemoCombatCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

def make_emit_mat(name, rgba, strength=1.2, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[0].default_value = rgba
    emit.inputs[1].default_value = strength
    if alpha < 0.999:
        transp = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader")
        mix.inputs[0].default_value = alpha
        nt.links.new(transp.outputs[0], mix.inputs[1])
        nt.links.new(emit.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs[0])
    else:
        nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def clear_meshes():
    for obj in list(scene.objects):
        if obj.type == 'MESH':
            m = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if m and m.users == 0:
                bpy.data.meshes.remove(m)

def link_bm(name, bm, mat):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj

def create_segmented_arc_ring(name, inner_r, outer_r, z, num_arcs, gap_ratio, mat):
    bm = bmesh.new()
    seg_per_arc = 14
    arc_span = (2.0 * math.pi / num_arcs) * (1.0 - gap_ratio)
    for a in range(num_arcs):
        start_a = a * (2.0 * math.pi / num_arcs)
        in_v = []
        out_v = []
        for s in range(seg_per_arc + 1):
            ang = start_a + arc_span * (s / seg_per_arc)
            ca, sa = math.cos(ang), math.sin(ang)
            in_v.append(bm.verts.new((inner_r * ca, inner_r * sa, z)))
            out_v.append(bm.verts.new((outer_r * ca, outer_r * sa, z)))
        for s in range(seg_per_arc):
            bm.faces.new((in_v[s], out_v[s], out_v[s+1], in_v[s+1]))
    return link_bm(name, bm, mat)

def create_spiral_ribbon(name, mat, turns=1.65, r_start=1.15, r_end=1.45, z_start=0.1, z_end=2.1, width=0.22, segs=72, phase=0.0):
    bm = bmesh.new()
    low_v = []
    high_v = []
    for i in range(segs + 1):
        t = i / segs
        ang = phase + t * turns * 2.0 * math.pi
        r = r_start + (r_end - r_start) * math.sin(t * math.pi)
        z = z_start + (z_end - z_start) * t
        # Taper ribbon width at both ends
        w = width * math.sin(t * math.pi)
        ca, sa = math.cos(ang), math.sin(ang)
        low_v.append(bm.verts.new((r * ca, r * sa, z - w * 0.5)))
        high_v.append(bm.verts.new(((r + w * 0.35) * ca, (r + w * 0.35) * sa, z + w * 0.5)))
    for i in range(segs):
        bm.faces.new((low_v[i], high_v[i], high_v[i+1], low_v[i+1]))
    return link_bm(name, bm, mat)

# 1A. Render the 3 Demo Tactical Floor Rings (640x320)
scene.render.resolution_x = 640
scene.render.resolution_y = 320
cam_obj.location = (0.0, -5.6, 3.6)
direction = Vector((0.0, 0.0, 0.05)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

ring_configs = [
    ("ring_demo_ally_blue",   (0.02, 0.25, 0.65, 1.0), (0.08, 0.68, 1.0, 1.0), (0.55, 0.94, 1.0, 1.0)),
    ("ring_demo_enemy_red",   (0.45, 0.02, 0.02, 1.0), (0.96, 0.12, 0.08, 1.0), (1.0, 0.58, 0.35, 1.0)),
    ("ring_demo_active_gold", (0.45, 0.24, 0.02, 1.0), (1.0, 0.72, 0.06, 1.0),  (1.0, 0.96, 0.55, 1.0)),
]

for r_name, col_dark, col_mid, col_bright in ring_configs:
    clear_meshes()
    m_dark   = make_emit_mat(f"{r_name}_dark",   col_dark,   strength=0.9,  alpha=0.45)
    m_mid    = make_emit_mat(f"{r_name}_mid",    col_mid,    strength=1.25, alpha=0.92)
    m_bright = make_emit_mat(f"{r_name}_bright", col_bright, strength=1.45, alpha=1.0)

    # Soft inner shadow/glow base disc
    create_segmented_arc_ring(f"{r_name}_base",  0.15, 1.85, 0.0,  1, 0.0,  m_dark)
    # Outer segmented tactical ring (4 curved brackets just like demo screenshot!)
    create_segmented_arc_ring(f"{r_name}_outer", 1.72, 1.98, 0.02, 4, 0.14, m_bright)
    # Inner continuous ring
    create_segmented_arc_ring(f"{r_name}_inner", 1.38, 1.54, 0.03, 1, 0.0,  m_mid)
    # Inner 8-segment tactical ticks
    create_segmented_arc_ring(f"{r_name}_ticks", 1.12, 1.24, 0.02, 8, 0.35, m_bright)

    out_p = os.path.join(vfx_dir, f"{r_name}.png")
    scene.render.filepath = out_p
    bpy.ops.render.render(write_still=True, scene=scene.name)
    print(f"RENDERED RING: {out_p}")

# 1B. Render 5 3D Elemental Combat Aura Swirls (640x640) that wrap around characters in combat
# Just like the 3D water swirl & 3D flame vortex in the user's demo screenshot!
scene.render.resolution_x = 640
scene.render.resolution_y = 640
cam_obj.location = (0.0, -5.8, 2.35)
direction = Vector((0.0, 0.0, 1.05)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

swirl_configs = [
    ("hoa",  (0.96, 0.20, 0.03, 1.0), (1.0, 0.78, 0.15, 1.0)),
    ("thuy", (0.04, 0.48, 0.98, 1.0), (0.55, 0.95, 1.0, 1.0)),
    ("kim",  (0.94, 0.68, 0.08, 1.0), (1.0, 0.95, 0.58, 1.0)),
    ("moc",  (0.05, 0.76, 0.38, 1.0), (0.78, 0.98, 0.38, 1.0)),
    ("tho",  (0.84, 0.44, 0.06, 1.0), (1.0, 0.82, 0.28, 1.0)),
]

for slug, col_main, col_acc in swirl_configs:
    clear_meshes()
    m_main = make_emit_mat(f"Swirl_{slug}_main", col_main, strength=1.2, alpha=0.88)
    m_acc  = make_emit_mat(f"Swirl_{slug}_acc",  col_acc,  strength=1.4, alpha=0.96)
    m_soft = make_emit_mat(f"Swirl_{slug}_soft", col_main, strength=0.95, alpha=0.38)

    # Twin 3D helical energy ribbons wrapping around the character's waist/shoulders
    create_spiral_ribbon(f"Rib1_{slug}", m_main, turns=1.35, r_start=1.35, r_end=1.55, z_start=0.15, z_end=2.15, width=0.28, segs=64, phase=0.0)
    create_spiral_ribbon(f"Rib2_{slug}", m_acc,  turns=1.35, r_start=1.28, r_end=1.48, z_start=0.10, z_end=2.05, width=0.16, segs=64, phase=math.pi)
    create_spiral_ribbon(f"Rib3_{slug}", m_soft, turns=1.15, r_start=1.42, r_end=1.62, z_start=0.05, z_end=1.85, width=0.38, segs=48, phase=math.pi * 0.5)

    # Orbiting elemental shards / droplets / embers along the 3D helix
    for k in range(10):
        t = k / 10.0
        ang = t * math.pi * 2.4
        rad = 1.48 + (k % 2) * 0.16
        px = math.cos(ang) * rad
        py = math.sin(ang) * rad
        pz = 0.25 + t * 1.95
        bm = bmesh.new()
        if slug in ("kim", "hoa"):
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=5, radius1=0.10, radius2=0.0, depth=0.38)
        else:
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.11)
        obj = link_bm(f"Part_{slug}_{k}", bm, m_acc if k % 2 == 0 else m_main)
        obj.location = (px, py, pz)
        obj.rotation_euler = (math.radians(35), math.radians(20), ang)

    out_p = os.path.join(vfx_dir, f"aura_combat_{slug}.png")
    scene.render.filepath = out_p
    bpy.ops.render.render(write_still=True, scene=scene.name)
    print(f"RENDERED AURA SWIRL: {out_p}")
