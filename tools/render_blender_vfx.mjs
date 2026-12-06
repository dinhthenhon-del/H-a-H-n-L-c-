import net from 'node:net';
import fs from 'node:fs';

const BLENDER_HOST = '127.0.0.1';
const BLENDER_PORT = 9876;

function callBlender(type, params = {}) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    let buffer = '';
    client.setTimeout(180000);
    client.connect(BLENDER_PORT, BLENDER_HOST, () => {
      client.write(JSON.stringify({ type, params }) + '\n');
    });
    client.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const idx = buffer.indexOf('\n');
      if (idx !== -1) {
        const line = buffer.slice(0, idx).trim();
        client.destroy();
        resolve(JSON.parse(line));
      }
    });
    client.on('error', reject);
  });
}

const outDir = 'd:/CUNG ĐÌNH/public/assets/vfx';
fs.mkdirSync(outDir, { recursive: true });

const pythonCode = `
import bpy, bmesh, math, os
from mathutils import Matrix, Euler, Vector

out_dir = r"d:/CUNG ĐÌNH/public/assets/vfx"
os.makedirs(out_dir, exist_ok=True)

# Create a dedicated temporary scene so we don't destroy the user's current scene or addon timers
vfx_scene_name = "Antigravity_VFX_Render_Scene"
if vfx_scene_name in bpy.data.scenes:
    bpy.data.scenes.remove(bpy.data.scenes[vfx_scene_name])
scene = bpy.data.scenes.new(vfx_scene_name)

# Configure Render Engine (Eevee) with transparent film & vivid Standard color transform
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

# Pure zero-emission world
world = bpy.data.worlds.new("VfxWorld_AGY")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.0, 0.0, 0.0, 1.0)
    bg.inputs[1].default_value = 0.0

# Isometric-angled Camera looking straight at origin (0,0,0)
cam_data = bpy.data.cameras.new("VfxCam_AGY")
cam_data.lens = 42.0
cam_obj = bpy.data.objects.new("VfxCam_AGY", cam_data)
scene.collection.objects.link(cam_obj)
cam_obj.location = (0.0, -5.0, 3.35)
direction = Vector((0.0, 0.0, 0.12)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam_obj

def make_emit_mat(name, rgba, strength=3.6, alpha=1.0):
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

elements = [
    ("hoa",  (1.0, 0.22, 0.04, 1.0), (1.0, 0.85, 0.20, 1.0), "flame"),
    ("thuy", (0.04, 0.52, 1.0, 1.0), (0.68, 0.96, 1.0, 1.0), "wave"),
    ("kim",  (0.98, 0.76, 0.14, 1.0), (1.0, 0.98, 0.84, 1.0), "blade"),
    ("moc",  (0.06, 0.84, 0.42, 1.0), (0.98, 0.95, 0.35, 1.0), "lotus"),
    ("tho",  (0.90, 0.48, 0.06, 1.0), (1.0, 0.88, 0.34, 1.0), "seal"),
]

rendered = []

for slug, primary_col, accent_col, motif in elements:
    clear_scene_meshes()
    mat_main = make_emit_mat(f"Mat_{slug}_main", primary_col, strength=2.6, alpha=0.95)
    mat_acc  = make_emit_mat(f"Mat_{slug}_acc",  accent_col,  strength=4.2, alpha=1.0)
    mat_aura = make_emit_mat(f"Mat_{slug}_aura", primary_col, strength=1.5, alpha=0.32)
    mat_glow = make_emit_mat(f"Mat_{slug}_glow", accent_col,  strength=1.9, alpha=0.18)

    # 1. Soft translucent elemental floor discs (creates rich 2D magic circle glow)
    create_ring_disc_obj(f"AuraOuter_{slug}", 1.05, 1.92, 64, 0.005, mat_aura)
    create_ring_disc_obj(f"AuraInner_{slug}", 0.12, 1.02, 48, 0.008, mat_glow)

    # 2. Concentric precision formation rings (outer, mid, inner core)
    create_torus_obj(f"OuterRing_{slug}", 1.92, 0.062, 64, 12, 0.02, mat_acc)
    create_torus_obj(f"MidRing_{slug}",   1.56, 0.036, 64, 10, 0.025, mat_main)
    create_torus_obj(f"CoreRing_{slug}",  1.02, 0.028, 48, 8,  0.02, mat_acc)

    # 3. 8-point radial Đông Sơn spoke segments connecting MidRing & CoreRing
    for s in range(8):
        ang = (2.0 * math.pi * s) / 8.0 + math.pi / 8.0
        rx = math.cos(ang) * 1.29
        ry = math.sin(ang) * 1.29
        create_primitive_obj(
            f"Spoke_{slug}_{s}", "cube", mat_acc if s % 2 == 0 else mat_main,
            location=(rx, ry, 0.02),
            rotation=(0.0, 0.0, ang),
            scale=(2.4, 0.16, 0.08),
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
            # Rising phoenix flame spires
            create_primitive_obj(
                f"Flame_{i}", "cone", use_mat,
                location=(x, y, 0.34),
                rotation=(math.radians(14), 0.0, ang),
                scale=(1.0, 0.7, 1.15),
                segments=6, radius1=0.16, depth=0.72
            )
        elif motif == "wave":
            # Floating water/ice crystal droplets orbiting the ring
            create_primitive_obj(
                f"Wave_{i}", "icosphere", use_mat,
                location=(x, y, 0.20 + (i % 2) * 0.22),
                rotation=(0.0, math.radians(-18), ang + math.pi / 2),
                scale=(1.8, 0.65, 0.55),
                subdivisions=2, radius=0.13
            )
        elif motif == "blade":
            # Sharp outward-pointing golden sword/spear tips
            create_primitive_obj(
                f"Blade_{i}", "cone", use_mat,
                location=(math.cos(ang) * 1.98, math.sin(ang) * 1.98, 0.08),
                rotation=(math.radians(90), 0.0, ang - math.pi / 2),
                scale=(0.85, 0.45, 1.25),
                segments=4, radius1=0.12, depth=0.58
            )
        elif motif == "lotus":
            # Blooming jade & gold lotus petals tilted upward
            create_primitive_obj(
                f"Lotus_{i}", "uvsphere", use_mat,
                location=(math.cos(ang) * 1.68, math.sin(ang) * 1.68, 0.18),
                rotation=(0.0, math.radians(-26), ang),
                scale=(1.55, 0.62, 0.32),
                u_segments=12, v_segments=8, radius=0.24
            )
        else:
            # Ancient Đông Sơn / Imperial Earth monolith rune pillars
            create_primitive_obj(
                f"Seal_{i}", "cube", use_mat,
                location=(x, y, 0.16 + (i % 2) * 0.08),
                rotation=(0.0, 0.0, ang),
                scale=(1.2, 0.52, 1.05),
                size=0.24
            )

    out_path = os.path.join(out_dir, f"vfx_pedestal_{slug}.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True, scene=scene.name)
    rendered.append(out_path)

# Clean up temporary scene after rendering
bpy.data.scenes.remove(scene)
result = rendered
`;

const resp = await callBlender('execute_code', { code: pythonCode });
console.log(JSON.stringify(resp, null, 2));
