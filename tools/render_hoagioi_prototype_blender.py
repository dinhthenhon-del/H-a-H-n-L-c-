import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector

hoagioi_dir = r"d:/CUNG ĐÌNH/public/assets/hoagioi"
combat_dir = r"d:/CUNG ĐÌNH/public/assets/combat"
os.makedirs(hoagioi_dir, exist_ok=True)
os.makedirs(combat_dir, exist_ok=True)

# ==============================================================================
# PART 1: EXTRACT 100% CLEAN INTACT 2D SPRITE FOR LINH LUNG QUẬN CHÚA (16:9 Source)
# Using 16:9 media_1795446468020_19d7083e.jpg where the right roof is far from her wings/robe!
# ==============================================================================
def key_green_image(src_path, dst_path, mask_far_right_roof=False):
    if not os.path.exists(src_path):
        print(f"SKIP MISSING: {src_path}")
        return
    img = bpy.data.images.load(src_path)
    w, h = img.size[0], img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    arr = arr.reshape((h, w, 4))[::-1, :, :].copy()

    yy, xx = np.mgrid[0:h, 0:w]
    xn = xx / float(w)
    yn = yy / float(h)

    if mask_far_right_roof:
        # In 16:9 Linh Lung art, roof + hanging lanterns sit strictly at xn > 0.785, yn < 0.56
        roof_mask = (xn > 0.785) & (yn < 0.56)
        arr[roof_mask, 3] = 0.0

    # Remove Gemini sparkle watermark strictly in far bottom-right empty corner
    wm_mask = (xn > 0.87) & (yn > 0.78)
    arr[wm_mask, 3] = 0.0

    r = arr[:, :, 0]
    g = arr[:, :, 1]
    b = arr[:, :, 2]
    a = arr[:, :, 3]

    max_rb = np.maximum(r, b)
    green_excess = g - max_rb

    hard_green = ((g > 0.34) & (green_excess > 0.12)) | ((g > 0.45) & (g > r * 1.18) & (g > b * 1.18))
    a[hard_green] = 0.0

    soft_band = (~hard_green) & (a > 0.0) & (g > 0.24) & (green_excess > 0.03)
    if np.any(soft_band):
        alpha_fade = np.clip(1.0 - (green_excess[soft_band] - 0.03) / 0.11, 0.0, 1.0)
        a[soft_band] = np.minimum(a[soft_band], alpha_fade * alpha_fade)
        avg_rb = 0.5 * (r[soft_band] + b[soft_band])
        g[soft_band] = np.minimum(g[soft_band], np.maximum(max_rb[soft_band], avg_rb))

    arr[:, :, 1] = g
    arr[:, :, 3] = a

    vis = a > 0.08
    if np.any(vis):
        ys, xs = np.where(vis)
        pad = 16
        y0 = max(0, int(ys.min()) - pad)
        y1 = min(h, int(ys.max()) + pad)
        x0 = max(0, int(xs.min()) - pad)
        x1 = min(w, int(xs.max()) + pad)
        arr = arr[y0:y1, x0:x1, :].copy()
        h, w = arr.shape[0], arr.shape[1]

    out_img = bpy.data.images.new("TempOut", width=w, height=h, alpha=True)
    out_img.pixels.foreach_set(arr[::-1, :, :].ravel())
    out_img.filepath_raw = dst_path
    out_img.file_format = 'PNG'
    out_img.save()

    bpy.data.images.remove(img)
    bpy.data.images.remove(out_img)
    print(f"EXTRACTED CLEAN LINH LUNG: {dst_path} ({w}x{h})")

key_green_image(
    r"C:/Users/admin/.gemini/antigravity/brain/c3b0677a-37e1-4a5e-8a35-7b348f1d50f1/.user_uploaded/media_1795446468020_19d7083e.jpg",
    os.path.join(combat_dir, "battle_linh_lung.png"),
    mask_far_right_roof=True,
)

# ==============================================================================
# PART 2: REFINED BLENDER 5.3.0 INK-WASH PROPS WITH SMOOTH SHADING + FREESTYLE INK LINES
# ==============================================================================
scene_name = "AGY_HoaGioi_Refined_Scene"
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
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
try:
    scene.view_settings.view_transform = 'Standard'
except Exception:
    pass

# Enable Blender Freestyle for authentic hand-inked outlines (#242521) on environment props & statue!
scene.render.use_freestyle = True
scene.render.line_thickness = 1.65
vl = scene.view_layers[0]
vl.use_freestyle = True
if len(vl.freestyle_settings.linesets) == 0:
    ls = vl.freestyle_settings.linesets.new("InkOutline")
else:
    ls = vl.freestyle_settings.linesets[0]
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
ls.select_contour = True
ls.linestyle.color = (0.04, 0.042, 0.036)
ls.linestyle.thickness = 2.0
ls.linestyle.alpha = 0.88

world = bpy.data.worlds.new("HoaGioiWorldRefined")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.0, 0.0, 0.0, 1.0)
    bg.inputs[1].default_value = 0.0

light_data = bpy.data.lights.new("InkSun2", type='SUN')
light_data.energy = 2.4
light_obj = bpy.data.objects.new("InkSun2", light_data)
scene.collection.objects.link(light_obj)
light_obj.rotation_euler = (math.radians(46), math.radians(18), math.radians(-38))

cam_data = bpy.data.cameras.new("HoaGioiCam2")
cam_data.lens = 50.0
cam_obj = bpy.data.objects.new("HoaGioiCam2", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

def make_ink_wash_mat(name, light_rgb, mid_rgb, ink_rgb=(0.025, 0.027, 0.022), alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bsdf.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 18.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.7

    mix_grain = nt.nodes.new("ShaderNodeMix")
    mix_grain.data_type = 'RGBA'
    mix_grain.inputs[0].default_value = 0.16

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = 'LINEAR'
    ramp.color_ramp.elements[0].position = 0.10
    ramp.color_ramp.elements[0].color = (*ink_rgb, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (*light_rgb, 1.0)
    em = ramp.color_ramp.elements.new(0.42)
    em.color = (*mid_rgb, 1.0)

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0

    nt.links.new(bsdf.outputs[0], s2rgb.inputs[0])
    nt.links.new(s2rgb.outputs[0], mix_grain.inputs[6])
    nt.links.new(noise.outputs["Fac"], mix_grain.inputs[7])
    nt.links.new(mix_grain.outputs[2], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], emit.inputs[0])

    if alpha < 0.999:
        transp = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix_a = nt.nodes.new("ShaderNodeMixShader")
        mix_a.inputs[0].default_value = alpha
        nt.links.new(transp.outputs[0], mix_a.inputs[1])
        nt.links.new(emit.outputs[0], mix_a.inputs[2])
        nt.links.new(mix_a.outputs[0], out.inputs[0])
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

def link_bm(name, bm, mat, loc=(0,0,0), rot=(0,0,0), scl=(1,1,1), smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if smooth:
        for f in bm.faces:
            f.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scl
    return obj

def add_cyl(name, r1, r2, depth, segs, mat, loc=(0,0,0), rot=(0,0,0), scl=(1,1,1), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    return link_bm(name, bm, mat, loc, rot, scl, smooth=smooth)

def add_box(name, size, mat, loc=(0,0,0), rot=(0,0,0), scl=(1,1,1)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=size)
    return link_bm(name, bm, mat, loc, rot, scl, smooth=False)

def add_sphere(name, radius, mat, loc=(0,0,0), rot=(0,0,0), scl=(1,1,1), u=32, v=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=radius)
    return link_bm(name, bm, mat, loc, rot, scl, smooth=True)

MAT_PORCELAIN = make_ink_wash_mat("Mat2_Porcelain", (0.86, 0.81, 0.69), (0.60, 0.57, 0.49), (0.06, 0.065, 0.055))
MAT_JADE      = make_ink_wash_mat("Mat2_Jade",      (0.34, 0.50, 0.46), (0.16, 0.27, 0.24), (0.035, 0.05, 0.045))
MAT_GOLD_MUTE = make_ink_wash_mat("Mat2_GoldMute",  (0.64, 0.50, 0.25), (0.36, 0.27, 0.13), (0.06, 0.05, 0.03))
MAT_INK_DARK  = make_ink_wash_mat("Mat2_InkDark",   (0.25, 0.25, 0.22), (0.11, 0.11, 0.10), (0.02, 0.022, 0.018))
MAT_STONE     = make_ink_wash_mat("Mat2_Stone",     (0.58, 0.53, 0.45), (0.30, 0.28, 0.23), (0.04, 0.04, 0.035))
MAT_CINNABAR  = make_ink_wash_mat("Mat2_Cinnabar",  (0.58, 0.14, 0.11), (0.34, 0.07, 0.055), (0.06, 0.02, 0.02))
MAT_MIST_WASH = make_ink_wash_mat("Mat2_MistWash",  (0.76, 0.72, 0.63), (0.48, 0.52, 0.54), (0.20, 0.24, 0.26), alpha=0.52)

# 2A. REFINED TƯỢNG THẾ THÂN (Smooth Porcelain-Jade Carved Guardian with Freestyle Ink Outlines)
clear_meshes()
scene.render.resolution_x = 560
scene.render.resolution_y = 720
cam_obj.location = (0.65, -5.25, 1.85)
direction = Vector((0.0, 0.0, 1.25)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
cam_data.lens = 52.0

add_cyl("PlinthBase", 1.05, 0.95, 0.26, 12, MAT_STONE, loc=(0, 0, 0.13), smooth=False)
add_cyl("PlinthMid",  0.88, 0.78, 0.20, 32, MAT_JADE,  loc=(0, 0, 0.34), smooth=True)
for i in range(12):
    a = 2.0 * math.pi * i / 12.0
    add_sphere(f"Petal_{i}", 0.21, MAT_PORCELAIN,
               loc=(math.cos(a) * 0.78, math.sin(a) * 0.78, 0.38),
               rot=(0, math.radians(-26), a),
               scl=(1.22, 0.56, 0.32), u=24, v=16)

add_cyl("StatueLowerRobe", 0.64, 0.42, 0.92, 36, MAT_PORCELAIN, loc=(0, 0, 0.90), smooth=True)
add_cyl("StatueWaistBelt", 0.45, 0.45, 0.14, 36, MAT_GOLD_MUTE, loc=(0, 0, 1.32), smooth=True)
add_cyl("StatueChest",     0.40, 0.46, 0.66, 36, MAT_JADE,      loc=(0, 0, 1.68), smooth=True)

add_sphere("ShoulderL", 0.24, MAT_GOLD_MUTE, loc=(-0.50, 0.0, 1.90), scl=(1.15, 0.9, 0.78))
add_sphere("ShoulderR", 0.24, MAT_GOLD_MUTE, loc=(0.50, 0.0, 1.90),  scl=(1.15, 0.9, 0.78))
add_cyl("SleeveL", 0.17, 0.14, 0.56, 28, MAT_PORCELAIN, loc=(-0.48, -0.16, 1.56), rot=(math.radians(22), math.radians(-18), 0))
add_cyl("SleeveR", 0.17, 0.14, 0.56, 28, MAT_PORCELAIN, loc=(0.48, -0.16, 1.56),  rot=(math.radians(22), math.radians(18), 0))

add_box("GuardianTablet", 0.72, MAT_STONE,     loc=(0.0, -0.52, 1.25), scl=(0.95, 0.16, 1.48))
add_box("TabletInner",    0.58, MAT_JADE,      loc=(0.0, -0.57, 1.25), scl=(0.92, 0.10, 1.42))
add_box("TabletRuneTop",  0.22, MAT_GOLD_MUTE, loc=(0.0, -0.61, 1.52), scl=(1.1, 0.08, 0.30))
add_box("TabletRuneMid",  0.24, MAT_GOLD_MUTE, loc=(0.0, -0.61, 1.24), rot=(0, math.radians(45), 0), scl=(0.85, 0.08, 0.85))
add_box("TabletRuneBot",  0.22, MAT_CINNABAR,  loc=(0.0, -0.61, 0.94), scl=(0.55, 0.08, 0.65))

add_cyl("Neck", 0.14, 0.13, 0.16, 28, MAT_PORCELAIN, loc=(0, 0, 2.06))
add_sphere("Head", 0.24, MAT_PORCELAIN, loc=(0, -0.02, 2.28), scl=(0.92, 0.95, 1.12))
add_cyl("CrownBase", 0.22, 0.18, 0.20, 24, MAT_GOLD_MUTE, loc=(0, 0.0, 2.52))
add_cyl("CrownSpire", 0.08, 0.02, 0.24, 16, MAT_JADE, loc=(0, 0.0, 2.70))

bm_halo = bmesh.new()
segs = 64
in_r, out_r = 0.78, 0.90
v_in, v_out = [], []
for i in range(segs):
    ang = 2.0 * math.pi * i / segs
    v_in.append(bm_halo.verts.new((math.cos(ang) * in_r, 0.34, 1.98 + math.sin(ang) * in_r)))
    v_out.append(bm_halo.verts.new((math.cos(ang) * out_r, 0.34, 1.98 + math.sin(ang) * out_r)))
for i in range(segs):
    ni = (i + 1) % segs
    bm_halo.faces.new((v_in[i], v_out[i], v_out[ni], v_in[ni]))
link_bm("SculptureHalo", bm_halo, MAT_GOLD_MUTE, smooth=False)

for k in range(6):
    ang = k * math.pi / 3.0 + 0.3
    add_box(f"Shard_{k}", 0.12, MAT_JADE if k % 2 == 0 else MAT_GOLD_MUTE,
            loc=(math.cos(ang) * 1.12, math.sin(ang) * 0.45, 1.05 + (k % 3) * 0.45),
            rot=(math.radians(35), math.radians(25), ang),
            scl=(0.65, 0.35, 1.6))

scene.render.filepath = os.path.join(hoagioi_dir, "tuong_the_than.png")
bpy.ops.render.render(write_still=True, scene=scene.name)
print("REFINED STATUE OK")

# 2B. REFINED PAVILION & STONE BRIDGE (With Freestyle Ink Lines)
clear_meshes()
scene.render.resolution_x = 1600
scene.render.resolution_y = 640
cam_obj.location = (0.0, -14.5, 2.6)
direction = Vector((0.0, 0.0, 1.9)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
cam_data.lens = 38.0

add_cyl("CliffLeft",  3.6, 1.3, 4.9, 14, MAT_MIST_WASH, loc=(-6.5, 4.5, 2.1), rot=(0, 0, 0.4), scl=(1.4, 0.8, 1.1))
add_cyl("CliffRight", 4.0, 1.2, 5.5, 14, MAT_MIST_WASH, loc=(6.8, 5.0, 2.4),  rot=(0, 0, -0.3), scl=(1.5, 0.85, 1.15))

bridge_segs = 20
for i in range(bridge_segs):
    t = -1.0 + 2.0 * (i / (bridge_segs - 1))
    bx = t * 4.8
    bz = 0.55 + (1.0 - t * t) * 1.05
    rot_y = -math.atan(-2.0 * t * 1.05 / 4.8)
    add_box(f"BridgeDeck_{i}", 0.58, MAT_STONE, loc=(bx, 1.2, bz), rot=(0, rot_y, 0), scl=(1.1, 1.6, 0.42))
    if i % 3 == 0:
        add_cyl(f"RailPost_{i}", 0.07, 0.06, 0.72, 12, MAT_STONE, loc=(bx, 0.65, bz + 0.42))
        add_sphere(f"RailCap_{i}", 0.085, MAT_GOLD_MUTE, loc=(bx, 0.65, bz + 0.80), u=16, v=12)

px, py, pz = 4.6, 2.4, 1.35
add_cyl("PavilionBase", 2.1, 1.95, 0.55, 8, MAT_STONE, loc=(px, py, pz), smooth=False)
for p in range(6):
    a = 2.0 * math.pi * p / 6.0
    add_cyl(f"PavPillar_{p}", 0.11, 0.10, 2.1, 16, MAT_CINNABAR, loc=(px + math.cos(a) * 1.45, py + math.sin(a) * 1.45, pz + 1.3))
add_cyl("RoofTier1", 2.68, 1.15, 0.82, 8, MAT_INK_DARK, loc=(px, py, pz + 2.65), smooth=False)
add_cyl("RoofTier2", 1.78, 0.25, 0.78, 8, MAT_INK_DARK, loc=(px, py, pz + 3.45), smooth=False)
add_sphere("RoofFinial", 0.18, MAT_GOLD_MUTE, loc=(px, py, pz + 3.92))

gx, gy, gz = -4.9, 2.2, 1.25
add_cyl("GatePillarL", 0.16, 0.14, 2.8, 16, MAT_STONE, loc=(gx - 1.1, gy, gz + 1.3))
add_cyl("GatePillarR", 0.16, 0.14, 2.8, 16, MAT_STONE, loc=(gx + 1.1, gy, gz + 1.3))
add_box("GateBeam1",   0.32, MAT_INK_DARK, loc=(gx, gy, gz + 2.45), scl=(9.2, 1.0, 0.75))
add_box("GateBeam2",   0.34, MAT_INK_DARK, loc=(gx, gy, gz + 2.88), scl=(11.2, 1.3, 0.85))
add_box("GatePlaque",  0.36, MAT_CINNABAR, loc=(gx, gy - 0.12, gz + 2.62), scl=(1.4, 0.3, 1.5))

scene.render.filepath = os.path.join(hoagioi_dir, "prop_pavilion_bridge.png")
bpy.ops.render.render(write_still=True, scene=scene.name)
print("REFINED PAVILION OK")

# 2C. REFINED FOREGROUND STONE LANTERN (Smooth + Freestyle Ink Lines)
clear_meshes()
scene.render.resolution_x = 420
scene.render.resolution_y = 640
cam_obj.location = (0.0, -5.0, 1.5)
direction = Vector((0.0, 0.0, 1.35)) - cam_obj.location
cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
cam_data.lens = 48.0

add_cyl("LanternFoot",  0.58, 0.42, 0.30, 6, MAT_STONE, loc=(0, 0, 0.15), smooth=False)
add_cyl("LanternShaft", 0.22, 0.18, 1.25, 6, MAT_STONE, loc=(0, 0, 0.92), smooth=False)
add_cyl("LanternPlat",  0.48, 0.36, 0.18, 6, MAT_STONE, loc=(0, 0, 1.62), smooth=False)
add_cyl("LanternCore",  0.26, 0.26, 0.44, 16, MAT_GOLD_MUTE, loc=(0, 0, 1.92), smooth=True)
for i in range(6):
    a = 2.0 * math.pi * i / 6.0
    add_cyl(f"LPost_{i}", 0.035, 0.035, 0.46, 8, MAT_INK_DARK, loc=(math.cos(a) * 0.29, math.sin(a) * 0.29, 1.92))
add_cyl("LanternRoof",  0.66, 0.14, 0.34, 6, MAT_INK_DARK, loc=(0, 0, 2.30), smooth=False)
add_sphere("LanternTop", 0.11, MAT_GOLD_MUTE, loc=(0, 0, 2.52))
add_sphere("Rock1", 0.45, MAT_JADE,  loc=(-0.55, 0.15, 0.25), scl=(1.2, 0.85, 0.65))
add_sphere("Rock2", 0.35, MAT_STONE, loc=(0.50, -0.10, 0.20), scl=(1.1, 0.8, 0.6))

scene.render.filepath = os.path.join(hoagioi_dir, "prop_stone_lantern.png")
bpy.ops.render.render(write_still=True, scene=scene.name)
print("REFINED LANTERN OK")

bpy.data.scenes.remove(scene)
