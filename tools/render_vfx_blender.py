import bpy, bmesh, math, os
from mathutils import Vector

out_dir = r"d:/CUNG ĐÌNH/public/assets/vfx"
os.makedirs(out_dir, exist_ok=True)

vfx_scene_name = "Antigravity_VFX_Render_Scene"
if vfx_scene_name in bpy.data.scenes:
    bpy.data.scenes.remove(bpy.data.scenes[vfx_scene_name])
scene = bpy.data.scenes.new(vfx_scene_name)

for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
    try:
        scene.render.engine = eng
        break
    except Exception:
        pass

scene.render.film_transparent = True
scene.render.resolution_x = 640
scene.render.resolution_y = 360
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
try:
    scene.view_settings.view_transform = 'Standard'
except Exception:
    pass

world = bpy.data.worlds.new("VfxWorld_AGY")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.0, 0.0, 0.0, 1.0)
    bg.inputs[1].default_value = 0.0

# Camera pulled back slightly so the entire 2D formation circle + motifs have generous margin
cam_data = bpy.data.cameras.new("VfxCam_AGY")
cam_data.lens = 42.0
cam_obj = bpy.data.objects.new("VfxCam_AGY", cam_data)
scene.collection.objects.link(cam_obj)
cam_obj.location = (0.0, -5.95, 3.85)
direction = Vector((0.0, 0.0, 0.12)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam_obj

def make_emit_mat(name, rgba, strength=1.15, alpha=1.0):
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

def link_bmesh(name, bm, mat):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj

def create_torus_obj(name, major_r, minor_r, major_seg, minor_seg, z, mat):
    bm = bmesh.new()
    rings = []
    for i in range(major_seg):
        theta = 2.0 * math.pi * i / major_seg
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_seg):
            phi = 2.0 * math.pi * j / minor_seg
            cp, sp = math.cos(phi), math.sin(phi)
            r = major_r + minor_r * cp
            v = bm.verts.new((r * ct, r * st, z + minor_r * sp))
            ring.append(v)
        rings.append(ring)
    for i in range(major_seg):
        r1 = rings[i]
        r2 = rings[(i + 1) % major_seg]
        for j in range(minor_seg):
            jn = (j + 1) % minor_seg
            bm.faces.new((r1[j], r2[j], r2[jn], r1[jn]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return link_bmesh(name, bm, mat)

def create_ring_disc_obj(name, inner_r, outer_r, seg, z, mat):
    bm = bmesh.new()
    in_verts = []
    out_verts = []
    for i in range(seg):
        a = 2.0 * math.pi * i / seg
        ca, sa = math.cos(a), math.sin(a)
        in_verts.append(bm.verts.new((inner_r * ca, inner_r * sa, z)))
        out_verts.append(bm.verts.new((outer_r * ca, outer_r * sa, z)))
    for i in range(seg):
        ni = (i + 1) % seg
        bm.faces.new((in_verts[i], out_verts[i], out_verts[ni], in_verts[ni]))
    return link_bmesh(name, bm, mat)

def create_primitive_obj(name, kind, mat, location=(0,0,0), rotation=(0,0,0), scale=(1,1,1), **kwargs):
    bm = bmesh.new()
    if kind == 'cone':
        bmesh.ops.create_cone(
            bm, cap_ends=True, cap_tris=False,
            segments=kwargs.get('segments', 6),
            radius1=kwargs.get('radius1', 0.14),
            radius2=kwargs.get('radius2', 0.0),
            depth=kwargs.get('depth', 0.65)
        )
    elif kind == 'icosphere':
        bmesh.ops.create_icosphere(
            bm, subdivisions=kwargs.get('subdivisions', 2),
            radius=kwargs.get('radius', 0.12)
        )
    elif kind == 'uvsphere':
        bmesh.ops.create_uvsphere(
            bm, u_segments=kwargs.get('u_segments', 12),
            v_segments=kwargs.get('v_segments', 8),
            radius=kwargs.get('radius', 0.22)
        )
    else:
        bmesh.ops.create_cube(bm, size=kwargs.get('size', 0.22))
    obj = link_bmesh(name, bm, mat)
    obj.location = location
    obj.rotation_euler = rotation
    obj.scale = scale
    return obj

def clear_scene_meshes():
    for obj in list(scene.objects):
        if obj.type == 'MESH':
            mesh = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if mesh and mesh.users == 0:
                bpy.data.meshes.remove(mesh)

# Rich saturated RPG palette: (slug, dark_base, primary, bright_accent, motif)
elements = [
    ("hoa",  (0.28, 0.03, 0.01, 1.0), (0.95, 0.18, 0.03, 1.0), (1.0, 0.72, 0.10, 1.0), "flame"),
    ("thuy", (0.01, 0.10, 0.28, 1.0), (0.04, 0.45, 0.96, 1.0), (0.35, 0.90, 1.0, 1.0), "wave"),
    ("kim",  (0.26, 0.16, 0.02, 1.0), (0.92, 0.65, 0.08, 1.0), (1.0, 0.92, 0.45, 1.0), "blade"),
    ("moc",  (0.02, 0.20, 0.09, 1.0), (0.05, 0.72, 0.34, 1.0), (0.78, 0.96, 0.28, 1.0), "lotus"),
    ("tho",  (0.24, 0.12, 0.02, 1.0), (0.82, 0.42, 0.05, 1.0), (1.0, 0.78, 0.22, 1.0), "seal"),
]

for slug, dark_col, primary_col, accent_col, motif in elements:
    clear_scene_meshes()
    mat_dark = make_emit_mat(f"Mat_{slug}_dark", dark_col,    strength=0.9,  alpha=0.58)
    mat_main = make_emit_mat(f"Mat_{slug}_main", primary_col, strength=1.15, alpha=0.96)
    mat_acc  = make_emit_mat(f"Mat_{slug}_acc",  accent_col,  strength=1.35, alpha=1.0)
    mat_aura = make_emit_mat(f"Mat_{slug}_aura", primary_col, strength=0.85, alpha=0.28)

    # 1. Deep contrasting formation base disc (makes glowing rings pop on bright stone courtyard!)
    create_ring_disc_obj(f"BaseDisc_{slug}", 0.08, 1.90, 64, 0.0, mat_dark)
    create_ring_disc_obj(f"AuraRing_{slug}", 1.08, 1.56, 64, 0.01, mat_aura)

    # 2. Concentric precision formation rings (outer, mid, inner core)
    create_torus_obj(f"OuterRing_{slug}", 1.92, 0.068, 64, 12, 0.025, mat_acc)
    create_torus_obj(f"MidRing_{slug}",   1.56, 0.042, 64, 10, 0.03,  mat_main)
    create_torus_obj(f"CoreRing_{slug}",  1.02, 0.032, 48, 8,  0.025, mat_acc)

    # 3. 8-point radial Đông Sơn spoke segments connecting MidRing & CoreRing
    for s in range(8):
        ang = (2.0 * math.pi * s) / 8.0 + math.pi / 8.0
        rx = math.cos(ang) * 1.29
        ry = math.sin(ang) * 1.29
        create_primitive_obj(
            f"Spoke_{slug}_{s}", "cube", mat_acc if s % 2 == 0 else mat_main,
            location=(rx, ry, 0.03),
            rotation=(0.0, 0.0, ang),
            scale=(2.4, 0.18, 0.10),
            size=0.22
        )

    # 4. Distinct Elemental Perimeter Motifs
    num_pts = 12 if motif == "blade" else 8
    for i in range(num_pts):
        ang = (2.0 * math.pi * i) / num_pts
        x = math.cos(ang) * 1.74
        y = math.sin(ang) * 1.74
        use_mat = mat_acc if i % 2 == 0 else mat_main

        if motif == "flame":
            create_primitive_obj(
                f"Flame_{i}", "cone", use_mat,
                location=(x, y, 0.34),
                rotation=(math.radians(14), 0.0, ang),
                scale=(1.05, 0.72, 1.15),
                segments=6, radius1=0.17, depth=0.72
            )
        elif motif == "wave":
            create_primitive_obj(
                f"Wave_{i}", "icosphere", use_mat,
                location=(x, y, 0.20 + (i % 2) * 0.22),
                rotation=(0.0, math.radians(-18), ang + math.pi / 2),
                scale=(1.85, 0.68, 0.58),
                subdivisions=2, radius=0.13
            )
        elif motif == "blade":
            create_primitive_obj(
                f"Blade_{i}", "cone", use_mat,
                location=(math.cos(ang) * 2.02, math.sin(ang) * 2.02, 0.08),
                rotation=(math.radians(90), 0.0, ang - math.pi / 2),
                scale=(0.88, 0.45, 1.28),
                segments=4, radius1=0.12, depth=0.58
            )
        elif motif == "lotus":
            create_primitive_obj(
                f"Lotus_{i}", "uvsphere", use_mat,
                location=(math.cos(ang) * 1.68, math.sin(ang) * 1.68, 0.18),
                rotation=(0.0, math.radians(-26), ang),
                scale=(1.55, 0.64, 0.34),
                u_segments=12, v_segments=8, radius=0.24
            )
        else:
            create_primitive_obj(
                f"Seal_{i}", "cube", use_mat,
                location=(x, y, 0.16 + (i % 2) * 0.08),
                rotation=(0.0, 0.0, ang),
                scale=(1.2, 0.54, 1.05),
                size=0.24
            )

    out_path = os.path.join(out_dir, f"vfx_pedestal_{slug}.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True, scene=scene.name)
    print(f"RENDERED: {out_path}")
