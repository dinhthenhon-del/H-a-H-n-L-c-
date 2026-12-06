import bpy
import bmesh
import math
import os
import random
import numpy as np
from mathutils import Vector

# ==============================================================================
# HỌA HỒN LỤC — THẠCH KIỀU YÊN VŨ V3 (ART DIRECTION REFINEMENT)
# Traditional Chinese Mineral Ink-Wash Painting (Sơn Thủy Thủy Mặc Màu Khoáng)
#
# Preserves V2 completely! Saves to:
#   - Scene:  d:/CUNG ĐÌNH/blender_scenes/thach_kieu_yen_vu_v3.blend
#   - Layers: d:/CUNG ĐÌNH/public/assets/environments/thach_kieu_yen_vu_v3/
#             (background.png, midground.png, battlefield_ground.png,
#              foreground.png, environment_effects.png, composite.png,
#              composited_layers_check.png) — all 1920x1080, identical camera!
# ==============================================================================

random.seed(2026112403)

OUT_DIR = r"d:/CUNG ĐÌNH/public/assets/environments/thach_kieu_yen_vu_v3"
BLEND_DIR = r"d:/CUNG ĐÌNH/blender_scenes"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(BLEND_DIR, exist_ok=True)

SCENE_NAME = "ThachKieuYenVu_V3_InkWash"
if SCENE_NAME in bpy.data.scenes:
    bpy.data.scenes.remove(bpy.data.scenes[SCENE_NAME])
scene = bpy.data.scenes.new(SCENE_NAME)
if bpy.context.window:
    bpy.context.window.scene = scene

for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
    try:
        scene.render.engine = eng
        break
    except Exception:
        pass

scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.compression = 15

try:
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
except Exception:
    pass

try:
    scene.eevee.taa_render_samples = 64
except Exception:
    pass

world = bpy.data.worlds.new("World_ThachKieu_V3")
scene.world = world
world.use_nodes = True
w_bg = world.node_tree.nodes.get("Background")
if w_bg:
    w_bg.inputs[0].default_value = (0.825, 0.758, 0.625, 1.0)
    w_bg.inputs[1].default_value = 1.0

def make_col(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col

COL_SHARED = make_col("COL_00_CAMERA_LIGHTS")
COL_BG     = make_col("COL_01_BACKGROUND")
COL_MID    = make_col("COL_02_MIDGROUND")
COL_GROUND = make_col("COL_03_BATTLEFIELD_GROUND")
COL_FG     = make_col("COL_04_FOREGROUND")
COL_FX     = make_col("COL_05_ENVIRONMENT_EFFECTS")

# ==============================================================================
# TACTICAL CAMERA & SOFT NATURAL LIGHTING
# Balanced Composition:
#   - Lower ~43%: Spacious organic antique stone courtyard for Player & Enemy teams
#   - Mid ~27%: Recessed Thạch Kiều stone arch bridge, refined pavilion, archway, waterfall, pines & bamboo
#   - Upper ~30%: Layered 3-tier Shan-Shui ink mountains, misty valleys, moon & Warm Xuan sky
# ==============================================================================
cam_data = bpy.data.cameras.new("Cam_ThachKieu_V3")
cam_data.lens = 33.0
cam_data.clip_start = 0.1
cam_data.clip_end = 280.0
cam_obj = bpy.data.objects.new("Cam_ThachKieu_V3", cam_data)
COL_SHARED.objects.link(cam_obj)
cam_obj.location = (0.0, -14.2, 4.55)
aim_dir = Vector((0.0, 3.2, 2.15)) - cam_obj.location
cam_obj.rotation_euler = aim_dir.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam_obj

sun_data = bpy.data.lights.new("Sun_InkMain", type='SUN')
sun_data.energy = 2.65
sun_data.angle = math.radians(11.0)
sun_obj = bpy.data.objects.new("Sun_InkMain", sun_data)
COL_SHARED.objects.link(sun_obj)
sun_obj.rotation_euler = (math.radians(42), math.radians(26), math.radians(-42))

fill_data = bpy.data.lights.new("Sun_InkFill", type='SUN')
fill_data.energy = 0.72
fill_obj = bpy.data.objects.new("Sun_InkFill", fill_data)
COL_SHARED.objects.link(fill_obj)
fill_obj.rotation_euler = (math.radians(66), math.radians(-22), math.radians(144))

# ==============================================================================
# V3 MINERAL INK-WASH SHADER LIBRARY (RICH TONAL DEPTH, CUNFA STROKES & MIST FADE)
# ==============================================================================
def make_shanshui_mountain_mat(name, crest_rgb, mid_rgb, ink_shadow_rgb, mist_base_rgb, z_mist_low, z_mist_high, stroke_scale=4.5):
    """
    Authentic Traditional Chinese Shan-Shui Ink-Wash Mountain Shader:
    - Stretched directional 'axe-cut' brushstroke rock texture (Cunfa / Thuấn pháp)
    - Rich Mineral Pigment + Charcoal Ink contrast on upper crags & ridges
    - Smooth vertical atmospheric mist fade at the mountain base blending seamlessly into Xuan valley mist!
    """
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")

    # Lighting base
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bsdf.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    nt.links.new(bsdf.outputs[0], s2rgb.inputs[0])

    # Anisotropic brushstroke rock grain (stretched slightly vertically for painted cliff strokes)
    map_brush = nt.nodes.new("ShaderNodeMapping")
    map_brush.inputs["Scale"].default_value = (1.2, 1.2, 3.6)
    nt.links.new(tc.outputs["Object"], map_brush.inputs["Vector"])

    noise_brush = nt.nodes.new("ShaderNodeTexNoise")
    noise_brush.inputs["Scale"].default_value = stroke_scale
    noise_brush.inputs["Detail"].default_value = 10.0
    noise_brush.inputs["Roughness"].default_value = 0.74
    nt.links.new(map_brush.outputs["Vector"], noise_brush.inputs["Vector"])

    mix_shade = nt.nodes.new("ShaderNodeMix")
    mix_shade.data_type = 'RGBA'
    mix_shade.inputs[0].default_value = 0.34
    nt.links.new(s2rgb.outputs[0], mix_shade.inputs[6])
    nt.links.new(noise_brush.outputs["Fac"], mix_shade.inputs[7])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[0].color = (*ink_shadow_rgb, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (*crest_rgb, 1.0)
    em = ramp.color_ramp.elements.new(0.46)
    em.color = (*mid_rgb, 1.0)
    nt.links.new(mix_shade.outputs[2], ramp.inputs[0])

    # Vertical Height-Based Valley Mist Fade (World Z -> blends mountain feet into Xuan mist!)
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep_z = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Position"], sep_z.inputs[0])

    # Add gentle cloud turbulence to mist height boundary so the fog edge is organic, not a straight line!
    mist_turb = nt.nodes.new("ShaderNodeTexNoise")
    mist_turb.inputs["Scale"].default_value = 0.14
    mist_turb.inputs["Detail"].default_value = 4.0
    nt.links.new(geom.outputs["Position"], mist_turb.inputs["Vector"])

    add_turb = nt.nodes.new("ShaderNodeMath")
    add_turb.operation = 'MULTIPLY_ADD'
    add_turb.inputs[1].default_value = 2.6
    nt.links.new(mist_turb.outputs["Fac"], add_turb.inputs[0])
    nt.links.new(sep_z.outputs["Z"], add_turb.inputs[2])

    map_z = nt.nodes.new("ShaderNodeMapRange")
    map_z.interpolation_type = 'SMOOTHSTEP'
    map_z.clamp = True
    map_z.inputs["From Min"].default_value = z_mist_low
    map_z.inputs["From Max"].default_value = z_mist_high
    map_z.inputs["To Min"].default_value = 0.0   # 0 = pure mist at valley floor
    map_z.inputs["To Max"].default_value = 1.0   # 1 = rich painted mineral ink on upper peaks
    nt.links.new(add_turb.outputs[0], map_z.inputs["Value"])

    mix_mist = nt.nodes.new("ShaderNodeMix")
    mix_mist.data_type = 'RGBA'
    mix_mist.inputs[6].default_value = (*mist_base_rgb, 1.0)
    nt.links.new(map_z.outputs["Result"], mix_mist.inputs[0])
    nt.links.new(ramp.outputs[0], mix_mist.inputs[7])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(mix_mist.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_mineral_ink_mat(
    name,
    light_rgb,
    mid_rgb,
    shadow_rgb,
    noise_scale=9.0,
    grain_amt=0.22,
    ao_dark=0.44,
    moss_mix=0.0,
    wood_stretch=False,
    ink_rim=0.0,
):
    """Rich textured mineral ink-wash shader with AO crevices, paper grain, optional wood grain, moss & subtle ink edge."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")

    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bsdf.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    nt.links.new(bsdf.outputs[0], s2rgb.inputs[0])

    map_n = nt.nodes.new("ShaderNodeMapping")
    if wood_stretch:
        map_n.inputs["Scale"].default_value = (1.0, 1.0, 6.5)
    nt.links.new(tc.outputs["Object"], map_n.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 9.0
    noise.inputs["Roughness"].default_value = 0.72
    nt.links.new(map_n.outputs["Vector"], noise.inputs["Vector"])

    mix_grain = nt.nodes.new("ShaderNodeMix")
    mix_grain.data_type = 'RGBA'
    mix_grain.inputs[0].default_value = grain_amt
    nt.links.new(s2rgb.outputs[0], mix_grain.inputs[6])
    nt.links.new(noise.outputs["Fac"], mix_grain.inputs[7])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.15
    ramp.color_ramp.elements[0].color = (*shadow_rgb, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (*light_rgb, 1.0)
    em = ramp.color_ramp.elements.new(0.47)
    em.color = (*mid_rgb, 1.0)
    nt.links.new(mix_grain.outputs[2], ramp.inputs[0])

    color_out = ramp.outputs[0]

    if ao_dark > 0.01:
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.samples = 10
        ao.inputs["Distance"].default_value = 0.85
        ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
        ao_ramp.color_ramp.elements[0].position = 0.20
        ao_ramp.color_ramp.elements[0].color = (1.0 - ao_dark, 1.0 - ao_dark, 1.0 - ao_dark, 1.0)
        ao_ramp.color_ramp.elements[1].position = 0.90
        ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
        nt.links.new(ao.outputs["AO"], ao_ramp.inputs[0])

        mul_ao = nt.nodes.new("ShaderNodeMix")
        mul_ao.data_type = 'RGBA'
        mul_ao.blend_type = 'MULTIPLY'
        mul_ao.inputs[0].default_value = 1.0
        nt.links.new(color_out, mul_ao.inputs[6])
        nt.links.new(ao_ramp.outputs[0], mul_ao.inputs[7])
        color_out = mul_ao.outputs[2]

    if moss_mix > 0.01:
        moss_n = nt.nodes.new("ShaderNodeTexNoise")
        moss_n.inputs["Scale"].default_value = 2.1
        moss_n.inputs["Detail"].default_value = 8.0
        moss_n.inputs["Roughness"].default_value = 0.74
        nt.links.new(tc.outputs["Object"], moss_n.inputs["Vector"])

        moss_r = nt.nodes.new("ShaderNodeValToRGB")
        moss_r.color_ramp.elements[0].position = 0.54
        moss_r.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        moss_r.color_ramp.elements[1].position = 0.72
        moss_r.color_ramp.elements[1].color = (moss_mix, moss_mix, moss_mix, 1.0)
        nt.links.new(moss_n.outputs["Fac"], moss_r.inputs[0])

        mix_m = nt.nodes.new("ShaderNodeMix")
        mix_m.data_type = 'RGBA'
        mix_m.inputs[7].default_value = (0.10, 0.21, 0.17, 1.0)  # Deep mineral moss green
        nt.links.new(moss_r.outputs[0], mix_m.inputs[0])
        nt.links.new(color_out, mix_m.inputs[6])
        color_out = mix_m.outputs[2]

    if ink_rim > 0.01:
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.35
        rim_r = nt.nodes.new("ShaderNodeValToRGB")
        rim_r.color_ramp.elements[0].position = 0.65
        rim_r.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        rim_r.color_ramp.elements[1].position = 0.88
        rim_r.color_ramp.elements[1].color = (ink_rim, ink_rim, ink_rim, 1.0)
        nt.links.new(lw.outputs["Facing"], rim_r.inputs[0])

        mix_rim = nt.nodes.new("ShaderNodeMix")
        mix_rim.data_type = 'RGBA'
        mix_rim.inputs[7].default_value = (0.03, 0.035, 0.03, 1.0)
        nt.links.new(rim_r.outputs[0], mix_rim.inputs[0])
        nt.links.new(color_out, mix_rim.inputs[6])
        color_out = mix_rim.outputs[2]

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(color_out, emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_carved_masonry_mat(name, light_rgb, mid_rgb, shadow_rgb, brick_scale=3.2, moss_mix=0.45):
    """Carved ancient ashlar stone masonry shader with weathered mortar courses, ink patina & waterline moss."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")

    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bsdf.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    nt.links.new(bsdf.outputs[0], s2rgb.inputs[0])

    # Map horizontal perimeter (X+Y) -> Brick U and vertical height (Z) -> Brick V so courses sit HORIZONTALLY!
    sep_m = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep_m.inputs[0])
    add_xy = nt.nodes.new("ShaderNodeMath")
    add_xy.operation = 'ADD'
    nt.links.new(sep_m.outputs["X"], add_xy.inputs[0])
    nt.links.new(sep_m.outputs["Y"], add_xy.inputs[1])
    comb_m = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(add_xy.outputs[0], comb_m.inputs["X"])
    nt.links.new(sep_m.outputs["Z"], comb_m.inputs["Y"])

    # Aged ashlar brick seams distorted slightly for hand-chiseled ancient stonework
    noise_w = nt.nodes.new("ShaderNodeTexNoise")
    noise_w.inputs["Scale"].default_value = 3.8
    noise_w.inputs["Detail"].default_value = 8.0
    noise_w.inputs["Roughness"].default_value = 0.72
    nt.links.new(tc.outputs["Object"], noise_w.inputs["Vector"])

    dist_v = nt.nodes.new("ShaderNodeMix")
    dist_v.data_type = 'VECTOR'
    dist_v.inputs[0].default_value = 0.035
    nt.links.new(comb_m.outputs["Vector"], dist_v.inputs[4])
    nt.links.new(noise_w.outputs["Color"], dist_v.inputs[5])

    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.5
    brick.inputs["Scale"].default_value = brick_scale
    brick.inputs["Mortar Size"].default_value = 0.022
    brick.inputs["Mortar Smooth"].default_value = 0.50
    brick.inputs["Color1"].default_value = (0.94, 0.92, 0.88, 1.0)
    brick.inputs["Color2"].default_value = (0.78, 0.75, 0.69, 1.0)
    brick.inputs["Mortar"].default_value = (0.42, 0.39, 0.34, 1.0)
    nt.links.new(dist_v.outputs[1], brick.inputs["Vector"])

    mix_grain = nt.nodes.new("ShaderNodeMix")
    mix_grain.data_type = 'RGBA'
    mix_grain.inputs[0].default_value = 0.28
    nt.links.new(s2rgb.outputs[0], mix_grain.inputs[6])
    nt.links.new(noise_w.outputs["Fac"], mix_grain.inputs[7])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.16
    ramp.color_ramp.elements[0].color = (*shadow_rgb, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (*light_rgb, 1.0)
    em = ramp.color_ramp.elements.new(0.48)
    em.color = (*mid_rgb, 1.0)
    nt.links.new(mix_grain.outputs[2], ramp.inputs[0])

    mul_br = nt.nodes.new("ShaderNodeMix")
    mul_br.data_type = 'RGBA'
    mul_br.blend_type = 'MULTIPLY'
    mul_br.inputs[0].default_value = 0.72
    nt.links.new(ramp.outputs[0], mul_br.inputs[6])
    nt.links.new(brick.outputs["Color"], mul_br.inputs[7])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 10
    ao.inputs["Distance"].default_value = 0.9
    ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.20
    ao_ramp.color_ramp.elements[0].color = (0.45, 0.42, 0.36, 1.0)
    ao_ramp.color_ramp.elements[1].position = 0.90
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(ao.outputs["AO"], ao_ramp.inputs[0])

    mul_ao = nt.nodes.new("ShaderNodeMix")
    mul_ao.data_type = 'RGBA'
    mul_ao.blend_type = 'MULTIPLY'
    mul_ao.inputs[0].default_value = 1.0
    nt.links.new(mul_br.outputs[2], mul_ao.inputs[6])
    nt.links.new(ao_ramp.outputs[0], mul_ao.inputs[7])

    # Creeping waterline mineral moss (stronger lower down near river Z < 0.4)
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    sep_z = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Position"], sep_z.inputs[0])
    map_mz = nt.nodes.new("ShaderNodeMapRange")
    map_mz.clamp = True
    map_mz.inputs["From Min"].default_value = -0.5
    map_mz.inputs["From Max"].default_value = 1.25
    map_mz.inputs["To Min"].default_value = moss_mix
    map_mz.inputs["To Max"].default_value = 0.08
    nt.links.new(sep_z.outputs["Z"], map_mz.inputs["Value"])

    moss_n = nt.nodes.new("ShaderNodeTexNoise")
    moss_n.inputs["Scale"].default_value = 1.9
    moss_n.inputs["Detail"].default_value = 7.0
    nt.links.new(tc.outputs["Object"], moss_n.inputs["Vector"])

    mul_m = nt.nodes.new("ShaderNodeMath")
    mul_m.operation = 'MULTIPLY'
    nt.links.new(map_mz.outputs["Result"], mul_m.inputs[0])
    nt.links.new(moss_n.outputs["Fac"], mul_m.inputs[1])

    mix_m = nt.nodes.new("ShaderNodeMix")
    mix_m.data_type = 'RGBA'
    mix_m.inputs[7].default_value = (0.12, 0.24, 0.19, 1.0)
    nt.links.new(mul_m.outputs[0], mix_m.inputs[0])
    nt.links.new(mul_ao.outputs[2], mix_m.inputs[6])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(mix_m.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_antique_courtyard_stone_mat(name, tone_shift=0.0, cool_tint=0.0, moss_strength=0.42, wear_strength=0.35):
    """
    Centuries-Old Courtyard Stone Shader:
    - Multi-octave Xuan paper & weathered sandstone pigment wash
    - Subtle organic irregular cracks & worn hollow spots
    - Ambient Occlusion darkened stone crevices + creeping mineral-green moss!
    """
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")

    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bsdf.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
    s2rgb = nt.nodes.new("ShaderNodeShaderToRGB")
    nt.links.new(bsdf.outputs[0], s2rgb.inputs[0])

    # Large watercolor wash blotches (aged stone patina)
    noise_wash = nt.nodes.new("ShaderNodeTexNoise")
    noise_wash.inputs["Scale"].default_value = 1.15
    noise_wash.inputs["Detail"].default_value = 9.0
    noise_wash.inputs["Roughness"].default_value = 0.72
    nt.links.new(tc.outputs["Object"], noise_wash.inputs["Vector"])

    # Fine paper/sandstone mineral grain
    noise_fine = nt.nodes.new("ShaderNodeTexNoise")
    noise_fine.inputs["Scale"].default_value = 14.0
    noise_fine.inputs["Detail"].default_value = 8.0
    noise_fine.inputs["Roughness"].default_value = 0.68
    nt.links.new(tc.outputs["Object"], noise_fine.inputs["Vector"])

    # Sparse organic cracks using distorted Voronoi
    mix_distort = nt.nodes.new("ShaderNodeMix")
    mix_distort.data_type = 'VECTOR'
    mix_distort.inputs[0].default_value = 0.16
    nt.links.new(tc.outputs["Object"], mix_distort.inputs[4])
    nt.links.new(noise_wash.outputs["Color"], mix_distort.inputs[5])

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs["Scale"].default_value = 0.56
    nt.links.new(mix_distort.outputs[1], vor.inputs["Vector"])

    crack_ramp = nt.nodes.new("ShaderNodeValToRGB")
    crack_ramp.color_ramp.elements[0].position = 0.0
    crack_ramp.color_ramp.elements[0].color = (0.56, 0.52, 0.45, 1.0)
    crack_ramp.color_ramp.elements[1].position = 0.018
    crack_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(vor.outputs["Distance"], crack_ramp.inputs[0])

    mix_g1 = nt.nodes.new("ShaderNodeMix")
    mix_g1.data_type = 'RGBA'
    mix_g1.inputs[0].default_value = wear_strength
    nt.links.new(s2rgb.outputs[0], mix_g1.inputs[6])
    nt.links.new(noise_wash.outputs["Fac"], mix_g1.inputs[7])

    mix_g2 = nt.nodes.new("ShaderNodeMix")
    mix_g2.data_type = 'RGBA'
    mix_g2.inputs[0].default_value = 0.14
    nt.links.new(mix_g1.outputs[2], mix_g2.inputs[6])
    nt.links.new(noise_fine.outputs["Fac"], mix_g2.inputs[7])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.14
    ramp.color_ramp.elements[0].color = (0.28 + tone_shift - cool_tint * 0.4, 0.25 + tone_shift, 0.19 + tone_shift + cool_tint * 0.5, 1.0)
    ramp.color_ramp.elements[1].position = 0.84
    ramp.color_ramp.elements[1].color = (0.71 + tone_shift - cool_tint * 0.5, 0.64 + tone_shift, 0.50 + tone_shift + cool_tint * 0.6, 1.0)
    em = ramp.color_ramp.elements.new(0.48)
    em.color = (0.54 + tone_shift - cool_tint * 0.4, 0.49 + tone_shift, 0.37 + tone_shift + cool_tint * 0.5, 1.0)
    nt.links.new(mix_g2.outputs[2], ramp.inputs[0])

    mul_cr = nt.nodes.new("ShaderNodeMix")
    mul_cr.data_type = 'RGBA'
    mul_cr.blend_type = 'MULTIPLY'
    mul_cr.inputs[0].default_value = 0.55
    nt.links.new(ramp.outputs[0], mul_cr.inputs[6])
    nt.links.new(crack_ramp.outputs[0], mul_cr.inputs[7])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 10
    ao.inputs["Distance"].default_value = 0.55
    ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.18
    ao_ramp.color_ramp.elements[0].color = (0.38, 0.35, 0.29, 1.0)
    ao_ramp.color_ramp.elements[1].position = 0.90
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(ao.outputs["AO"], ao_ramp.inputs[0])

    mul_ao = nt.nodes.new("ShaderNodeMix")
    mul_ao.data_type = 'RGBA'
    mul_ao.blend_type = 'MULTIPLY'
    mul_ao.inputs[0].default_value = 1.0
    nt.links.new(mul_cr.outputs[2], mul_ao.inputs[6])
    nt.links.new(ao_ramp.outputs[0], mul_ao.inputs[7])

    # Mineral-green moss concentrated in weathered patches & along joints
    moss_n = nt.nodes.new("ShaderNodeTexNoise")
    moss_n.inputs["Scale"].default_value = 0.82
    moss_n.inputs["Detail"].default_value = 8.0
    moss_n.inputs["Roughness"].default_value = 0.74
    nt.links.new(tc.outputs["Object"], moss_n.inputs["Vector"])

    moss_r = nt.nodes.new("ShaderNodeValToRGB")
    moss_r.color_ramp.elements[0].position = 0.57
    moss_r.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    moss_r.color_ramp.elements[1].position = 0.74
    moss_r.color_ramp.elements[1].color = (moss_strength, moss_strength, moss_strength, 1.0)
    nt.links.new(moss_n.outputs["Fac"], moss_r.inputs[0])

    mix_moss = nt.nodes.new("ShaderNodeMix")
    mix_moss.data_type = 'RGBA'
    mix_moss.inputs[7].default_value = (0.12, 0.24, 0.19, 1.0)  # Authentic Mineral Green moss
    nt.links.new(moss_r.outputs[0], mix_moss.inputs[0])
    nt.links.new(mul_ao.outputs[2], mix_moss.inputs[6])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(mix_moss.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_xuan_sky_mat(name):
    """Warm antique Xuan paper sky with delicate paper fiber & warm moonlit zenith."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.06
    ramp.color_ramp.elements[0].color = (0.76, 0.70, 0.57, 1.0)  # Warm misty horizon
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (0.85, 0.79, 0.65, 1.0)  # Warm Aged Xuan upper sky
    em = ramp.color_ramp.elements.new(0.45)
    em.color = (0.88, 0.83, 0.71, 1.0)                           # Soft pale glow band
    nt.links.new(sep.outputs["Z"], ramp.inputs[0])

    # Aged paper blotches + fine paper fiber
    blotch = nt.nodes.new("ShaderNodeTexNoise")
    blotch.inputs["Scale"].default_value = 4.5
    blotch.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Generated"], blotch.inputs["Vector"])

    fiber = nt.nodes.new("ShaderNodeTexNoise")
    fiber.inputs["Scale"].default_value = 65.0
    fiber.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Generated"], fiber.inputs["Vector"])

    mix1 = nt.nodes.new("ShaderNodeMix")
    mix1.data_type = 'RGBA'
    mix1.inputs[0].default_value = 0.08
    nt.links.new(ramp.outputs[0], mix1.inputs[6])
    nt.links.new(blotch.outputs["Fac"], mix1.inputs[7])

    mix2 = nt.nodes.new("ShaderNodeMix")
    mix2.data_type = 'RGBA'
    mix2.inputs[0].default_value = 0.05
    nt.links.new(mix1.outputs[2], mix2.inputs[6])
    nt.links.new(fiber.outputs["Fac"], mix2.inputs[7])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(mix2.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_ink_water_mat(name):
    """Deep reflective ink-wash river with horizontal watercolor waves & misty reflection."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.1, 15.0, 1.0)
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.0
    noise.inputs["Detail"].default_value = 7.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.18, 0.28, 0.32, 1.0)  # Deep mineral river ripple
    ramp.color_ramp.elements[1].position = 0.74
    ramp.color_ramp.elements[1].color = (0.78, 0.73, 0.62, 1.0)  # Xuan sky shimmer
    em = ramp.color_ramp.elements.new(0.48)
    em.color = (0.42, 0.49, 0.49, 1.0)                           # Mist-blue jade midtone
    nt.links.new(noise.outputs["Fac"], ramp.inputs[0])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(ramp.outputs[0], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_soft_feathered_fx_mat(name, rgba, max_alpha=0.58, noise_scale=2.8, edge_tight=1.18, vertical_stretch=1.0):
    """Organic cloud/mist/waterfall shader with guaranteed 0.0 feathered alpha before mesh edges."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")

    tc = nt.nodes.new("ShaderNodeTexCoord")
    map_g = nt.nodes.new("ShaderNodeMapping")
    map_g.inputs["Location"].default_value = (-edge_tight, -edge_tight, -edge_tight)
    map_g.inputs["Scale"].default_value = (edge_tight * 2.0, edge_tight * 2.0, edge_tight * 2.0)
    nt.links.new(tc.outputs["Generated"], map_g.inputs["Vector"])

    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = 'SPHERICAL'
    nt.links.new(map_g.outputs["Vector"], grad.inputs["Vector"])

    map_n = nt.nodes.new("ShaderNodeMapping")
    map_n.inputs["Scale"].default_value = (1.0, 1.0, vertical_stretch)
    nt.links.new(tc.outputs["Generated"], map_n.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 6.0
    noise.inputs["Roughness"].default_value = 0.62
    nt.links.new(map_n.outputs["Vector"], noise.inputs["Vector"])

    pow_g = nt.nodes.new("ShaderNodeMath")
    pow_g.operation = 'POWER'
    pow_g.inputs[1].default_value = 1.75
    nt.links.new(grad.outputs["Fac"], pow_g.inputs[0])

    mul1 = nt.nodes.new("ShaderNodeMath")
    mul1.operation = 'MULTIPLY'
    nt.links.new(pow_g.outputs[0], mul1.inputs[0])
    nt.links.new(noise.outputs["Fac"], mul1.inputs[1])

    mul2 = nt.nodes.new("ShaderNodeMath")
    mul2.operation = 'MULTIPLY'
    mul2.inputs[1].default_value = max_alpha
    nt.links.new(mul1.outputs[0], mul2.inputs[0])

    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[0].default_value = (*rgba, 1.0)
    emit.inputs[1].default_value = 1.0

    mix_s = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mul2.outputs[0], mix_s.inputs[0])
    nt.links.new(transp.outputs[0], mix_s.inputs[1])
    nt.links.new(emit.outputs[0], mix_s.inputs[2])
    nt.links.new(mix_s.outputs[0], out.inputs[0])
    return mat

# Instantiate V3 Rich Mineral Ink-Wash Materials (Authentic Tonal Range — Never Bleached!)
MAT_SKY          = make_xuan_sky_mat("V3_XuanSky")
MAT_MOON         = make_soft_feathered_fx_mat("V3_PaleMoon", (0.99, 0.96, 0.87), max_alpha=0.95, noise_scale=0.6, edge_tight=1.08)
MAT_MOON_HALO    = make_soft_feathered_fx_mat("V3_MoonHalo", (0.96, 0.91, 0.78), max_alpha=0.45, noise_scale=1.2, edge_tight=1.15)
MAT_WATER        = make_ink_water_mat("V3_MistyRiver")

# 3-Tier Shan-Shui Mountains (Rich Song-Dynasty Ink Ridges & Mineral Washes fading into Xuan mist!)
MAT_MTN_FAR      = make_shanshui_mountain_mat("V3_MtnFar",  (0.38, 0.47, 0.55), (0.24, 0.33, 0.42), (0.13, 0.20, 0.28), (0.83, 0.77, 0.65), z_mist_low=2.4, z_mist_high=10.8, stroke_scale=3.2)
MAT_MTN_MID      = make_shanshui_mountain_mat("V3_MtnMid",  (0.24, 0.39, 0.35), (0.11, 0.23, 0.21), (0.04, 0.09, 0.09), (0.82, 0.76, 0.64), z_mist_low=1.4, z_mist_high=7.8,  stroke_scale=4.8)
MAT_MTN_NEAR     = make_shanshui_mountain_mat("V3_MtnNear", (0.29, 0.25, 0.20), (0.13, 0.12, 0.10), (0.025, 0.028, 0.025), (0.79, 0.74, 0.62), z_mist_low=0.4, z_mist_high=5.2, stroke_scale=6.4)

MAT_STONE_ARCH   = make_mineral_ink_mat("V3_StoneArch", (0.63, 0.56, 0.44), (0.38, 0.33, 0.25), (0.14, 0.12, 0.09), noise_scale=7.5, grain_amt=0.26, ao_dark=0.52, moss_mix=0.35, ink_rim=0.22)
MAT_STONE_DARK   = make_mineral_ink_mat("V3_StoneDark", (0.42, 0.37, 0.29), (0.22, 0.20, 0.15), (0.065, 0.06, 0.048), noise_scale=8.5, grain_amt=0.28, ao_dark=0.56, moss_mix=0.48, ink_rim=0.24)
MAT_MASONRY_WALL = make_carved_masonry_mat("V3_MasonryWall", (0.46, 0.40, 0.32), (0.26, 0.23, 0.18), (0.085, 0.075, 0.06), brick_scale=2.0, moss_mix=0.55)
MAT_ROOF_INK     = make_mineral_ink_mat("V3_RoofInk",   (0.24, 0.27, 0.26), (0.10, 0.12, 0.12), (0.025, 0.028, 0.026), noise_scale=12.0, grain_amt=0.22, ao_dark=0.48, ink_rim=0.28)
MAT_ROOF_RIDGE   = make_mineral_ink_mat("V3_RoofRidge", (0.42, 0.38, 0.31), (0.22, 0.20, 0.16), (0.06, 0.055, 0.05), noise_scale=9.0, grain_amt=0.20, ao_dark=0.42)
MAT_WOOD_CINN    = make_mineral_ink_mat("V3_WoodCinn",  (0.36, 0.11, 0.09), (0.21, 0.055, 0.045), (0.075, 0.022, 0.018), noise_scale=11.0, grain_amt=0.24, ao_dark=0.46, wood_stretch=True)
MAT_WOOD_DARK    = make_mineral_ink_mat("V3_WoodDark",  (0.26, 0.18, 0.12), (0.13, 0.09, 0.06), (0.04, 0.03, 0.02), noise_scale=11.0, grain_amt=0.22, ao_dark=0.45, wood_stretch=True)
MAT_GOLD_MUTE    = make_mineral_ink_mat("V3_GoldMute",  (0.62, 0.48, 0.24), (0.36, 0.27, 0.12), (0.12, 0.08, 0.04), noise_scale=8.0, grain_amt=0.16, ao_dark=0.30)
MAT_BARK_INK     = make_mineral_ink_mat("V3_BarkInk",   (0.26, 0.20, 0.15), (0.11, 0.09, 0.07), (0.025, 0.022, 0.018), noise_scale=14.0, grain_amt=0.28, ao_dark=0.48, wood_stretch=True)
MAT_PINE_LEAF    = make_mineral_ink_mat("V3_PineLeaf",  (0.16, 0.28, 0.24), (0.07, 0.15, 0.13), (0.018, 0.045, 0.04), noise_scale=16.0, grain_amt=0.26, ao_dark=0.45, ink_rim=0.25)
MAT_BAMBOO_CULM  = make_mineral_ink_mat("V3_BambooSt",  (0.28, 0.40, 0.33), (0.13, 0.23, 0.19), (0.04, 0.09, 0.075), noise_scale=9.0, grain_amt=0.18, ao_dark=0.32)
MAT_BAMBOO_LEAF  = make_mineral_ink_mat("V3_BambooLf",  (0.20, 0.34, 0.28), (0.085, 0.18, 0.15), (0.022, 0.06, 0.05), noise_scale=14.0, grain_amt=0.22, ao_dark=0.30)
MAT_MOSS_CUSHION = make_mineral_ink_mat("V3_MossCush",  (0.20, 0.32, 0.24), (0.09, 0.18, 0.14), (0.03, 0.07, 0.055), noise_scale=16.0, grain_amt=0.26, ao_dark=0.35)
MAT_GRASS_INK    = make_mineral_ink_mat("V3_GrassInk",  (0.20, 0.34, 0.25), (0.09, 0.18, 0.14), (0.028, 0.065, 0.05), noise_scale=12.0, grain_amt=0.22, ao_dark=0.25)

# Multi-tone Antique Courtyard Flagstones (Warm Limestone, Aged Sandstone, Worn Patina, Cool Celadon Slate!)
MAT_SLAB_WARM    = make_antique_courtyard_stone_mat("V3_SlabWarm",   tone_shift=0.03,  cool_tint=0.0,  moss_strength=0.20, wear_strength=0.32)
MAT_SLAB_AGED    = make_antique_courtyard_stone_mat("V3_SlabAged",   tone_shift=-0.02, cool_tint=0.0,  moss_strength=0.38, wear_strength=0.40)
MAT_SLAB_WORN    = make_antique_courtyard_stone_mat("V3_SlabWorn",   tone_shift=-0.07, cool_tint=0.0,  moss_strength=0.52, wear_strength=0.48)
MAT_SLAB_COOL    = make_antique_courtyard_stone_mat("V3_SlabCool",   tone_shift=-0.03, cool_tint=0.08, moss_strength=0.44, wear_strength=0.42)
MAT_CREVICE_SOIL = make_mineral_ink_mat("V3_CreviceSoil", (0.17, 0.24, 0.18), (0.08, 0.14, 0.10), (0.028, 0.042, 0.035), noise_scale=12.0, grain_amt=0.28, ao_dark=0.55, moss_mix=0.68)

MAT_LANTERN_GLOW = make_mineral_ink_mat("V3_LanGlow",   (0.98, 0.85, 0.52), (0.82, 0.62, 0.28), (0.48, 0.32, 0.14), noise_scale=6.0, grain_amt=0.10, ao_dark=0.0)
MAT_WATERFALL    = make_soft_feathered_fx_mat("V3_Waterfall",  (0.98, 0.96, 0.91), max_alpha=0.95, noise_scale=7.5, edge_tight=1.10, vertical_stretch=0.18)
MAT_MIST_VALLEY  = make_soft_feathered_fx_mat("V3_MistValley", (0.91, 0.87, 0.77), max_alpha=0.72, noise_scale=2.2, edge_tight=1.16)
MAT_MIST_RIVER   = make_soft_feathered_fx_mat("V3_MistRiver",  (0.92, 0.88, 0.79), max_alpha=0.44, noise_scale=2.6, edge_tight=1.16)
MAT_SUNBEAM      = make_soft_feathered_fx_mat("V3_Sunbeam",    (0.98, 0.92, 0.78), max_alpha=0.22, noise_scale=1.5, edge_tight=1.18)
MAT_PETAL_PINK   = make_mineral_ink_mat("V3_PetalPink", (0.82, 0.58, 0.56), (0.60, 0.38, 0.38), (0.34, 0.20, 0.20), noise_scale=8.0, grain_amt=0.1, ao_dark=0.0)

# ==============================================================================
# ORGANIC BMESH BUILDERS
# ==============================================================================
def link_mesh(col, name, bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = smooth
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = scl
    return obj

def add_box(col, name, mat, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
    return link_mesh(col, name, bm, mat, loc, rot, scl, smooth=False)

def add_cyl(col, name, r1, r2, depth, segs, mat, loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    return link_mesh(col, name, bm, mat, loc, rot, scl, smooth=smooth)

def add_organic_stone_slab(col, name, w, d, h, mat, loc=(0, 0, 0), rot_z=0.0, worn_dip=0.0, seed=1):
    """
    Creates an authentic hand-cut, centuries-old weathered stone slab!
    - Subdivided perimeter edges with organic jitter (no machine-straight rectangles!)
    - Gently beveled & chipped corners
    - Optional worn shallow center dip simulating centuries of footsteps!
    """
    rng = random.Random(seed)
    bm = bmesh.new()
    # 5x5 top/bottom grid for organic edge irregularity and gentle surface wear
    nx, ny = 4, 4
    top_grid = []
    bot_grid = []
    for iy in range(ny + 1):
        t_row = []
        b_row = []
        vy = -0.5 + iy / ny
        for ix in range(nx + 1):
            vx = -0.5 + ix / nx
            is_edge = (ix == 0 or ix == nx or iy == 0 or iy == ny)
            is_corner = ((ix == 0 or ix == nx) and (iy == 0 or iy == ny))
            # Jitter outer silhouette organically so slabs feel hand-hewn & weathered
            jx = rng.uniform(-0.048, 0.048) if is_edge else rng.uniform(-0.015, 0.015)
            jy = rng.uniform(-0.048, 0.048) if is_edge else rng.uniform(-0.015, 0.015)
            px = (vx + jx) * w
            py = (vy + jy) * d
            if is_corner:
                # Slight ancient chipped/rounded corner
                px *= rng.uniform(0.91, 0.97)
                py *= rng.uniform(0.91, 0.97)
            dist_center = math.hypot(vx * 2.0, vy * 2.0)
            # Subtle footstep wear depression near center + chipped edge drop
            tz = h * 0.5 - worn_dip * max(0.0, 1.0 - dist_center * dist_center)
            if is_edge:
                tz -= rng.uniform(0.008, 0.022)
            else:
                tz += rng.uniform(-0.006, 0.008)
            bz = -h * 0.5
            t_row.append(bm.verts.new((px, py, tz)))
            b_row.append(bm.verts.new((px * 1.02, py * 1.02, bz)))
        top_grid.append(t_row)
        bot_grid.append(b_row)

    # Top faces
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((top_grid[iy][ix], top_grid[iy][ix+1], top_grid[iy+1][ix+1], top_grid[iy+1][ix]))
    # Side skirt faces
    for ix in range(nx):
        bm.faces.new((bot_grid[0][ix], bot_grid[0][ix+1], top_grid[0][ix+1], top_grid[0][ix]))
        bm.faces.new((top_grid[ny][ix], top_grid[ny][ix+1], bot_grid[ny][ix+1], bot_grid[ny][ix]))
    for iy in range(ny):
        bm.faces.new((top_grid[iy][0], top_grid[iy+1][0], bot_grid[iy+1][0], bot_grid[iy][0]))
        bm.faces.new((bot_grid[iy][nx], bot_grid[iy+1][nx], top_grid[iy+1][nx], top_grid[iy][nx]))

    return link_mesh(col, name, bm, mat, loc, (rng.uniform(-0.012, 0.012), rng.uniform(-0.012, 0.012), rot_z), (1, 1, 1), smooth=True)

def add_curved_leaf(col, name, length, width, droop, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Soft gracefully arching 3-segment bamboo leaf (natural ink-brush droop, never stiff spikes!)."""
    bm = bmesh.new()
    v_root = bm.verts.new((0.0, 0.0, 0.0))
    v_m1l  = bm.verts.new((length * 0.30,  width * 0.48,  droop * 0.06))
    v_m1r  = bm.verts.new((length * 0.30, -width * 0.48,  droop * 0.06))
    v_m2l  = bm.verts.new((length * 0.68,  width * 0.32, -droop * 0.32))
    v_m2r  = bm.verts.new((length * 0.68, -width * 0.32, -droop * 0.32))
    v_tip  = bm.verts.new((length,         0.0,          -droop))
    bm.faces.new((v_root, v_m1l, v_m1r))
    bm.faces.new((v_m1l, v_m2l, v_m2r, v_m1r))
    bm.faces.new((v_m2l, v_tip, v_m2r))
    return link_mesh(col, name, bm, mat, loc, rot, (1, 1, 1), smooth=True)

def add_rock(col, name, radius, mat, loc=(0, 0, 0), scl=(1, 1, 1), seed=1):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=radius)
    rng = random.Random(seed)
    for v in bm.verts:
        p = v.co
        n = 1.0 + 0.26 * math.sin(p.x * 3.2 + seed) * math.cos(p.y * 2.9 - seed) + 0.16 * math.sin(p.z * 4.5 + seed * 1.7)
        n += rng.uniform(-0.05, 0.05)
        v.co *= n
        if v.co.z < -radius * 0.25:
            v.co.z *= 0.42
    return link_mesh(col, name, bm, mat, loc, (0, 0, rng.uniform(0, 6.28)), scl, smooth=True)

def add_quad_fx(col, name, width, height, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new()
    hw, hh = width * 0.5, height * 0.5
    v0 = bm.verts.new((-hw, 0, -hh))
    v1 = bm.verts.new((hw, 0, -hh))
    v2 = bm.verts.new((hw, 0, hh))
    v3 = bm.verts.new((-hw, 0, hh))
    bm.faces.new((v0, v1, v2, v3))
    return link_mesh(col, name, bm, mat, loc, rot, (1, 1, 1), smooth=False)

# ==============================================================================
# 1. COL_01_BACKGROUND: XUAN SKY, LUMINOUS MOON, 3-TIER SHAN-SHUI MOUNTAINS, RIVER
# ==============================================================================
add_quad_fx(COL_BG, "BG_XuanSkyBackdrop", 160.0, 82.0, MAT_SKY, loc=(0.0, 68.0, 26.0))
# Luminous Pale Ink Moon & Soft Warm Sky Halo nestled above the central misty valley
add_quad_fx(COL_BG, "BG_MoonHalo", 22.0, 22.0, MAT_MOON_HALO, loc=(-0.8, 63.0, 18.2))
add_quad_fx(COL_BG, "BG_PaleMoon", 6.8,  6.8,  MAT_MOON,      loc=(-0.8, 61.5, 18.2))

# Expansive Misty River / Lake plane
bm_water = bmesh.new()
bmesh.ops.create_grid(bm_water, x_segments=28, y_segments=18, size=1.0)
for v in bm_water.verts:
    v.co.x *= 58.0
    v.co.y = 1.0 + (v.co.y + 1.0) * 32.0
    v.co.z = -0.88
link_mesh(COL_BG, "BG_MistyRiver", bm_water, MAT_WATER, smooth=True)

def create_shanshui_mountain(name, y_center, width, depth, peak_specs, mat, base_z=-1.4, crag_amp=0.65):
    """High-resolution sculpted Shan-Shui karst/ink mountain range with sharp painted ridges."""
    bm = bmesh.new()
    nx, ny = 110, 28
    grid = []
    for iy in range(ny + 1):
        row = []
        ty = iy / ny
        y = y_center - depth * 0.5 + ty * depth
        for ix in range(nx + 1):
            tx = ix / nx
            x = -width * 0.5 + tx * width
            z = base_z
            for px, ph, rx, ry, sharp in peak_specs:
                dx = (x - px) / rx
                dy = (y - y_center) / ry
                d2 = dx * dx + dy * dy
                z += ph * math.exp(-(d2 ** sharp))
            if z > base_z + 0.5:
                # Craggy ridged Shan-Shui karst facets (sharp ink-painting rock planes, never smooth cones!)
                ridge1 = 1.0 - abs(math.sin(x * 0.48 + y * 0.22))
                ridge2 = 1.0 - abs(math.cos(x * 1.25 - y * 0.45))
                fold = (
                    crag_amp * 1.45 * (ridge1 - 0.5)
                    + (crag_amp * 0.72) * (ridge2 - 0.5)
                    + (crag_amp * 0.35) * math.sin(x * 2.8 + y * 1.3)
                )
                z += fold * min(1.0, (z - base_z) / 3.8)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((grid[iy][ix], grid[iy][ix+1], grid[iy+1][ix+1], grid[iy+1][ix]))
    return link_mesh(COL_BG, name, bm, mat, smooth=True)

# Tier 1: Far Mist-Blue Mountain Peaks (Tall graceful East Asian peaks with wide central valley)
create_shanshui_mountain(
    "BG_Mtn_Far_MistBlue", y_center=52.0, width=116.0, depth=15.0,
    peak_specs=[
        (-42, 16.5, 9.0, 6.2, 0.92), (-25, 20.5, 8.2, 6.0, 0.88), (-13, 13.0, 6.8, 5.5, 0.95),
        (11, 18.8, 8.5, 6.0, 0.90),  (27, 21.5, 8.6, 6.2, 0.86),  (42, 16.0, 9.2, 6.0, 0.94),
    ],
    mat=MAT_MTN_FAR, crag_amp=0.72
)

# Tier 2: Mid Mineral-Green Karst Mountain Range
create_shanshui_mountain(
    "BG_Mtn_Mid_MineralGreen", y_center=36.0, width=92.0, depth=13.0,
    peak_specs=[
        (-32, 13.8, 7.2, 5.2, 0.90), (-17, 15.8, 6.4, 4.8, 0.85), (-6.8, 10.2, 4.8, 4.4, 0.92),
        (14.5, 13.5, 6.2, 5.0, 0.88), (29, 16.2, 7.0, 5.2, 0.86),
    ],
    mat=MAT_MTN_MID, crag_amp=0.62
)

# Tier 3: Near Charcoal-Ink Cliffs flanking the waterfall & riverbanks (strong tonal anchor!)
create_shanshui_mountain(
    "BG_Mtn_Near_WaterfallCliff", y_center=23.5, width=64.0, depth=9.5,
    peak_specs=[
        (-19.0, 9.8, 5.4, 4.0, 0.88), (-5.2, 10.2, 4.2, 3.6, 0.84), (20.5, 8.8, 5.2, 3.8, 0.90),
    ],
    mat=MAT_MTN_NEAR, crag_amp=0.55
)

# Rich Layered Valley Clouds nestled between the 3 mountain tiers
add_quad_fx(COL_BG, "BG_CloudValley_L", 40.0, 8.5, MAT_MIST_VALLEY, loc=(-16.0, 44.0, 6.8))
add_quad_fx(COL_BG, "BG_CloudValley_R", 42.0, 9.0, MAT_MIST_VALLEY, loc=(17.0,  42.0, 7.4))
add_quad_fx(COL_BG, "BG_CloudMid_C",    34.0, 7.0, MAT_MIST_VALLEY, loc=(-1.0,  29.5, 4.8))
add_quad_fx(COL_BG, "BG_CloudNear_L",   26.0, 5.8, MAT_MIST_RIVER,  loc=(-12.0, 18.0, 3.2))

# ==============================================================================
# 2. COL_02_MIDGROUND: RECESSED THẠCH KIỀU BRIDGE, REFINED PAVILION, ARCHWAY, PINES, BAMBOO
# ==============================================================================
# 2A. Thạch Kiều Stone Arch Bridge — gracefully recessed into the midground (Y = 8.6)!
BRIDGE_Y = 8.6
BRIDGE_SPAN = 11.4
BRIDGE_STEPS = 26
for i in range(BRIDGE_STEPS):
    t = -1.0 + 2.0 * (i / (BRIDGE_STEPS - 1))
    bx = t * (BRIDGE_SPAN * 0.5)
    arch_z = -0.10 + (1.0 - t * t) * 1.48
    rot_y = -math.atan(-2.0 * t * 1.48 / (BRIDGE_SPAN * 0.5))

    # Stone arch deck block + dark carved stone voussoir underside arch
    add_box(COL_MID, f"BridgeDeck_{i}", MAT_STONE_ARCH,
            loc=(bx, BRIDGE_Y, arch_z), rot=(0, rot_y, 0),
            scl=(0.50, 2.05, 0.24), bevel=0.025)
    add_box(COL_MID, f"BridgeVoussoir_{i}", MAT_STONE_DARK,
            loc=(bx, BRIDGE_Y, arch_z - 0.18), rot=(0, rot_y, 0),
            scl=(0.48, 1.92, 0.20), bevel=0.02)

    # Lower balustrade stone plinth curb
    for side_y in (-0.94, 0.94):
        add_box(COL_MID, f"BridgeCurb_{i}_{side_y:.1f}", MAT_STONE_DARK,
                loc=(bx, BRIDGE_Y + side_y, arch_z + 0.18), rot=(0, rot_y, 0),
                scl=(0.50, 0.16, 0.18), bevel=0.015)

    # Slender openwork stone balusters between main posts!
    if i % 3 != 0 and i > 0 and i < BRIDGE_STEPS - 1:
        for side_y in (-0.94, 0.94):
            add_cyl(COL_MID, f"BridgeBaluster_{i}_{side_y:.1f}", 0.036, 0.032, 0.44, 8, MAT_STONE_ARCH,
                    loc=(bx, BRIDGE_Y + side_y, arch_z + 0.45))

    # Main Carved Pillar Posts with Lotus-Bud Stone Finials
    if i % 3 == 0:
        for side_y in (-0.94, 0.94):
            add_box(COL_MID, f"BridgePost_{i}_{side_y:.1f}", MAT_STONE_ARCH,
                    loc=(bx, BRIDGE_Y + side_y, arch_z + 0.48), scl=(0.15, 0.15, 0.72), bevel=0.018)
            add_cyl(COL_MID, f"BridgeLotusBase_{i}_{side_y:.1f}", 0.10, 0.08, 0.08, 10, MAT_STONE_DARK,
                    loc=(bx, BRIDGE_Y + side_y, arch_z + 0.88))
            add_cyl(COL_MID, f"BridgeLotusBud_{i}_{side_y:.1f}", 0.085, 0.02, 0.16, 10, MAT_GOLD_MUTE,
                    loc=(bx, BRIDGE_Y + side_y, arch_z + 0.98))

    # Twin-tier sculpted curved stone handrails
    if i < BRIDGE_STEPS - 1:
        t2 = -1.0 + 2.0 * ((i + 1) / (BRIDGE_STEPS - 1))
        bx2 = t2 * (BRIDGE_SPAN * 0.5)
        az2 = -0.10 + (1.0 - t2 * t2) * 1.48
        mx, mz = 0.5 * (bx + bx2), 0.5 * (arch_z + az2)
        slen = math.hypot(bx2 - bx, az2 - arch_z)
        sang = -math.atan2(az2 - arch_z, bx2 - bx)
        for side_y in (-0.94, 0.94):
            add_box(COL_MID, f"BridgeRailTop_{i}_{side_y:.1f}", MAT_STONE_ARCH,
                    loc=(mx, BRIDGE_Y + side_y, mz + 0.68), rot=(0, sang, 0),
                    scl=(slen + 0.04, 0.10, 0.09), bevel=0.01)
            add_box(COL_MID, f"BridgeRailMid_{i}_{side_y:.1f}", MAT_STONE_DARK,
                    loc=(mx, BRIDGE_Y + side_y, mz + 0.36), rot=(0, sang, 0),
                    scl=(slen + 0.04, 0.07, 0.06), bevel=0.01)

# Sculpted tapered stone piers with carved base plinths & subtle dark waterline stones (no green lilypad discs!)
for pier_x in (-5.2, -2.6, 2.6, 5.2):
    t = pier_x / (BRIDGE_SPAN * 0.5)
    top_z = -0.10 + (1.0 - t * t) * 1.48 - 0.24
    ph = top_z + 1.25
    add_box(COL_MID, f"BridgePier_{pier_x:.1f}", MAT_STONE_DARK,
            loc=(pier_x, BRIDGE_Y, -1.25 + ph * 0.5), scl=(0.64, 2.18, ph), bevel=0.04)
    add_box(COL_MID, f"BridgePierCap_{pier_x:.1f}", MAT_STONE_ARCH,
            loc=(pier_x, BRIDGE_Y, top_z - 0.05), scl=(0.76, 2.30, 0.14), bevel=0.02)
    add_box(COL_MID, f"BridgePierFoot_{pier_x:.1f}", MAT_STONE_DARK,
            loc=(pier_x, BRIDGE_Y, -0.78), scl=(0.82, 2.42, 0.24), bevel=0.03)

# 2B. Refined Classical East Asian Pavilion with Real Ribbed Roof Tiles (Ngói Âm Dương) & Curved Eaves!
def build_classical_tiled_roof(col, name, cx, cy, base_z, r_bottom, r_top, height, sides, mat_roof, mat_ridge):
    """Builds a sculpted upturned curved roof PLUS proportionally scaled 3D corner ridge beams & radial roof tile ribs!"""
    bm = bmesh.new()
    rings = 9
    ring_verts = []
    # Scale eave upturned curl & rib thickness proportionally so BOTH pavilions AND small stone lanterns look crisp!
    lift_amp = height * 0.28
    ridge_r0 = max(0.016, r_bottom * 0.017)
    ridge_r1 = max(0.012, r_bottom * 0.014)
    rib_r0   = max(0.009, r_bottom * 0.0075)
    rib_r1   = max(0.007, r_bottom * 0.0060)

    for ir in range(rings):
        t = ir / (rings - 1)
        r = r_bottom * ((1.0 - t) ** 1.18) + r_top * (t ** 1.18)
        z = base_z + height * (t ** 0.72)
        verts = []
        for s in range(sides):
            ang = 2.0 * math.pi * s / sides + math.pi / sides
            corner_lift = lift_amp * ((1.0 - t) ** 2.5)
            rx = r * (1.0 + 0.12 * ((1.0 - t) ** 2.2))
            verts.append(bm.verts.new((cx + math.cos(ang) * rx, cy + math.sin(ang) * rx, z + corner_lift)))
            for sub in (0.25, 0.5, 0.75):
                ang_next = ang + (2.0 * math.pi / sides)
                p0 = Vector((math.cos(ang) * rx, math.sin(ang) * rx))
                p1 = Vector((math.cos(ang_next) * rx, math.sin(ang_next) * rx))
                pm = p0.lerp(p1, sub)
                sag = (height * 0.055) * math.sin(sub * math.pi) * ((1.0 - t) ** 1.8)
                verts.append(bm.verts.new((cx + pm.x, cy + pm.y, z + corner_lift * ((1.0 - math.sin(sub * math.pi)) ** 1.6) - sag)))
        ring_verts.append(verts)

    n_pts = sides * 4
    for ir in range(rings - 1):
        for s in range(n_pts):
            sn = (s + 1) % n_pts
            bm.faces.new((ring_verts[ir][s], ring_verts[ir][sn], ring_verts[ir+1][sn], ring_verts[ir+1][s]))
    if r_top > 0.05:
        bm.faces.new(ring_verts[-1])
    link_mesh(col, name, bm, mat_roof, smooth=False)

    # Add sculpted 3D corner ridge spines (đao góc mái) + radial roof tile ribs (sống ngói)!
    for s in range(sides):
        ang = 2.0 * math.pi * s / sides + math.pi / sides
        for ir in range(rings - 1):
            t0 = ir / (rings - 1)
            t1 = (ir + 1) / (rings - 1)
            r0 = (r_bottom * ((1.0 - t0) ** 1.18) + r_top * (t0 ** 1.18)) * (1.0 + 0.12 * ((1.0 - t0) ** 2.2))
            r1 = (r_bottom * ((1.0 - t1) ** 1.18) + r_top * (t1 ** 1.18)) * (1.0 + 0.12 * ((1.0 - t1) ** 2.2))
            z0 = base_z + height * (t0 ** 0.72) + lift_amp * ((1.0 - t0) ** 2.5) + ridge_r0 * 0.6
            z1 = base_z + height * (t1 ** 0.72) + lift_amp * ((1.0 - t1) ** 2.5) + ridge_r0 * 0.6
            v0 = Vector((cx + math.cos(ang) * r0, cy + math.sin(ang) * r0, z0))
            v1 = Vector((cx + math.cos(ang) * r1, cy + math.sin(ang) * r1, z1))
            vec = v1 - v0
            mid = (v0 + v1) * 0.5
            rot = vec.to_track_quat('Z', 'Y').to_euler()
            add_cyl(col, f"{name}_Ridge_{s}_{ir}", ridge_r0, ridge_r1, vec.length * 1.05, 6, mat_ridge, loc=mid, rot=rot, smooth=False)

        ang_next = ang + (2.0 * math.pi / sides)
        for sub in (0.25, 0.5, 0.75):
            b0 = Vector((cx + math.cos(ang) * r_bottom, cy + math.sin(ang) * r_bottom, base_z + rib_r0))
            b1 = Vector((cx + math.cos(ang_next) * r_bottom, cy + math.sin(ang_next) * r_bottom, base_z + rib_r0))
            t0p = Vector((cx + math.cos(ang) * r_top, cy + math.sin(ang) * r_top, base_z + height + rib_r0))
            t1p = Vector((cx + math.cos(ang_next) * r_top, cy + math.sin(ang_next) * r_top, base_z + height + rib_r0))
            pb = b0.lerp(b1, sub)
            pt = t0p.lerp(t1p, sub)
            vec = pt - pb
            mid = (pb + pt) * 0.5
            rot = vec.to_track_quat('Z', 'Y').to_euler()
            add_cyl(col, f"{name}_TileRib_{s}_{sub:.2f}", rib_r0, rib_r1, vec.length, 5, mat_roof, loc=mid, rot=rot, smooth=False)

PAV_X, PAV_Y, PAV_Z = 9.0, 10.6, -0.25
# Layered octagonal carved stone plinth (horizontal masonry courses!) + organic mossy river boulders
add_cyl(COL_MID, "Pav_RockBase",   3.95, 3.60, 1.35, 8, MAT_MASONRY_WALL, loc=(PAV_X, PAV_Y, PAV_Z + 0.55), smooth=False)
add_cyl(COL_MID, "Pav_UpperTerr",  3.35, 3.22, 0.34, 8, MAT_STONE_ARCH, loc=(PAV_X, PAV_Y, PAV_Z + 1.36), smooth=False)
for pr in range(4):
    ang = pr * 1.1 - 2.4
    add_rock(COL_MID, f"PavShoreRock_{pr}", 0.75, MAT_STONE_DARK,
             loc=(PAV_X + math.cos(ang) * 3.5, PAV_Y + math.sin(ang) * 3.5, -0.55),
             scl=(1.4, 0.9, 0.65), seed=400 + pr)

# 8 Weathered Cinnabar Columns + Wooden Lattice Balustrade + Bracket Eaves (Đấu Củng)
for p in range(8):
    a = 2.0 * math.pi * p / 8.0 + math.pi / 8.0
    px = PAV_X + math.cos(a) * 2.30
    py = PAV_Y + math.sin(a) * 2.30
    add_cyl(COL_MID, f"PavPillar_{p}", 0.135, 0.125, 2.75, 14, MAT_WOOD_CINN, loc=(px, py, PAV_Z + 2.85))
    add_cyl(COL_MID, f"PavPlinth_{p}", 0.21, 0.16, 0.24, 8, MAT_STONE_ARCH, loc=(px, py, PAV_Z + 1.62), smooth=False)
    # Bracket capital (đấu củng)
    add_box(COL_MID, f"PavBracket_{p}", MAT_WOOD_DARK, loc=(px, py, PAV_Z + 4.18), rot=(0, 0, a), scl=(0.48, 0.26, 0.24), bevel=0.02)
    # Wooden balustrade railing connecting pillars (except entrance facing bridge)
    if p != 4:
        a2 = 2.0 * math.pi * ((p + 1) % 8) / 8.0 + math.pi / 8.0
        px2, py2 = PAV_X + math.cos(a2) * 2.30, PAV_Y + math.sin(a2) * 2.30
        mx, my = 0.5 * (px + px2), 0.5 * (py + py2)
        seg_l = math.hypot(px2 - px, py2 - py)
        seg_a = math.atan2(py2 - py, px2 - px)
        add_box(COL_MID, f"PavRailTop_{p}", MAT_WOOD_DARK, loc=(mx, my, PAV_Z + 2.20), rot=(0, 0, seg_a), scl=(seg_l, 0.08, 0.08))
        add_box(COL_MID, f"PavRailBot_{p}", MAT_WOOD_DARK, loc=(mx, my, PAV_Z + 1.72), rot=(0, 0, seg_a), scl=(seg_l, 0.08, 0.08))
        for b_i in (-0.28, 0.0, 0.28):
            bx_r = mx + math.cos(seg_a) * seg_l * b_i
            by_r = my + math.sin(seg_a) * seg_l * b_i
            add_box(COL_MID, f"PavSpindle_{p}_{b_i:.2f}", MAT_WOOD_CINN, loc=(bx_r, by_r, PAV_Z + 1.96), rot=(0, 0, seg_a), scl=(0.06, 0.06, 0.44))

add_cyl(COL_MID, "Pav_FriezeBeam", 2.42, 2.42, 0.36, 8, MAT_WOOD_DARK, loc=(PAV_X, PAV_Y, PAV_Z + 4.22), smooth=False)
build_classical_tiled_roof(COL_MID, "Pav_Roof1", PAV_X, PAV_Y, PAV_Z + 4.25, 4.15, 1.90, 1.38, 8, MAT_ROOF_INK, MAT_ROOF_RIDGE)
add_cyl(COL_MID, "Pav_UpperCore", 1.68, 1.60, 0.85, 8, MAT_WOOD_CINN, loc=(PAV_X, PAV_Y, PAV_Z + 5.65), smooth=False)
build_classical_tiled_roof(COL_MID, "Pav_Roof2", PAV_X, PAV_Y, PAV_Z + 5.95, 2.95, 0.20, 1.48, 8, MAT_ROOF_INK, MAT_ROOF_RIDGE)
add_cyl(COL_MID, "Pav_Finial", 0.16, 0.03, 0.68, 12, MAT_GOLD_MUTE, loc=(PAV_X, PAV_Y, PAV_Z + 7.68))

# 2C. Left Bank Refined Ancient Stone Memorial Archway ("Cổ Môn")
GATE_X, GATE_Y, GATE_Z = -9.2, 9.8, -0.35
add_box(COL_MID, "Gate_Base", MAT_MASONRY_WALL, loc=(GATE_X, GATE_Y, GATE_Z + 0.58), scl=(5.0, 2.5, 1.35), bevel=0.06)
add_box(COL_MID, "Gate_UpperStep", MAT_STONE_ARCH, loc=(GATE_X, GATE_Y, GATE_Z + 1.32), scl=(4.2, 2.0, 0.22), bevel=0.03)
for gx_off in (-1.38, 1.38):
    add_box(COL_MID, f"GatePlinth_{gx_off:.1f}", MAT_STONE_DARK, loc=(GATE_X + gx_off, GATE_Y, GATE_Z + 1.62), scl=(0.56, 0.56, 0.42), bevel=0.03)
    add_box(COL_MID, f"GatePillar_{gx_off:.1f}", MAT_STONE_ARCH, loc=(GATE_X + gx_off, GATE_Y, GATE_Z + 3.25), scl=(0.36, 0.36, 3.25), bevel=0.03)
add_box(COL_MID, "Gate_BeamLow",  MAT_STONE_DARK, loc=(GATE_X, GATE_Y, GATE_Z + 4.30), scl=(4.0, 0.44, 0.28), bevel=0.03)
add_box(COL_MID, "Gate_Plaque",   MAT_WOOD_CINN,  loc=(GATE_X, GATE_Y - 0.10, GATE_Z + 4.65), scl=(1.15, 0.14, 0.72), bevel=0.02)
add_box(COL_MID, "Gate_BeamHigh", MAT_WOOD_DARK,  loc=(GATE_X, GATE_Y, GATE_Z + 5.02), scl=(4.65, 0.64, 0.32), bevel=0.03)
build_classical_tiled_roof(COL_MID, "Gate_CapRoof", GATE_X, GATE_Y, GATE_Z + 5.12, 2.70, 0.52, 0.78, 4, MAT_ROOF_INK, MAT_ROOF_RIDGE)

# 2D. Gnarled Ancient Ink Pine Trees (Organic Multi-Branch Trunks & Layered Foliage)
def build_ancient_pine(col, name, bx, by, bz, scale=1.0, lean_x=0.6, seed=10):
    rng = random.Random(seed)
    segs = 7
    cx, cy, cz = bx, by, bz
    branch_anchors = []
    for i in range(segs):
        t = i / segs
        nx = cx + lean_x * 0.40 * scale * (1.0 - t * 0.25) + rng.uniform(-0.18, 0.18) * scale
        ny = cy + rng.uniform(-0.12, 0.12) * scale
        nz = cz + 0.74 * scale
        r1 = (0.34 - t * 0.19) * scale
        r2 = (0.28 - t * 0.17) * scale
        vec = Vector((nx - cx, ny - cy, nz - cz))
        mid = Vector((cx, cy, cz)) + vec * 0.5
        rot = vec.to_track_quat('Z', 'Y').to_euler()
        add_cyl(col, f"{name}_Trunk_{i}", r1, r2, vec.length * 1.14, 10, MAT_BARK_INK, loc=mid, rot=rot)
        if i >= 3:
            branch_anchors.append((nx, ny, nz))
        cx, cy, cz = nx, ny, nz

    # Secondary gnarled limb extending outward
    if branch_anchors:
        ax, ay, az = branch_anchors[0]
        bx2, by2, bz2 = ax + lean_x * 1.55 * scale, ay - 0.35 * scale, az + 0.45 * scale
        vec = Vector((bx2 - ax, by2 - ay, bz2 - az))
        add_cyl(col, f"{name}_Limb", 0.13 * scale, 0.06 * scale, vec.length, 8, MAT_BARK_INK,
                loc=(Vector((ax, ay, az)) + vec * 0.5), rot=vec.to_track_quat('Z', 'Y').to_euler())
        add_rock(col, f"{name}_LimbPad", 0.92 * scale, MAT_PINE_LEAF,
                 loc=(bx2, by2, bz2 + 0.18 * scale), scl=(1.85, 1.25, 0.42), seed=seed + 99)

    for k, (ox, oy, oz, sx, sy, sz) in enumerate([
        (0.0, 0.0, 0.28, 2.25, 1.55, 0.48),
        (-1.40 * lean_x, -0.30, -0.52, 1.80, 1.30, 0.42),
        (1.30 * lean_x, 0.25, -0.22, 1.90, 1.35, 0.45),
        (0.35 * lean_x, -0.18, 0.78, 1.40, 1.10, 0.38),
    ]):
        add_rock(col, f"{name}_Pad_{k}", 0.98 * scale, MAT_PINE_LEAF,
                 loc=(cx + ox * scale, cy + oy * scale, cz + oz * scale),
                 scl=(sx, sy, sz), seed=seed + k * 7)

build_ancient_pine(COL_MID, "Pine_LeftBank",  -12.5, 11.4, -0.35, scale=1.22, lean_x=0.88, seed=11)
build_ancient_pine(COL_MID, "Pine_RightBank",  13.2, 12.8, -0.25, scale=1.18, lean_x=-0.78, seed=22)
build_ancient_pine(COL_MID, "Pine_MidWaterfall", -6.8, 16.5, -0.4, scale=0.95, lean_x=0.60, seed=33)

# 2E. Soft Curved Midground Bamboo Groves (with natural drooping 3-segment leaves)
def build_bamboo_cluster(col, name, cx, cy, bz, count=7, height_range=(5.4, 8.0), seed=50):
    rng = random.Random(seed)
    for b in range(count):
        bx = cx + rng.uniform(-1.9, 1.9)
        by = cy + rng.uniform(-1.5, 1.5)
        bh = rng.uniform(*height_range)
        lean_y = rng.uniform(-0.14, 0.14)
        lean_x = rng.uniform(-0.18, 0.18)
        sx, sy, sz = bx, by, bz
        seg_h = bh / 5.0
        for seg in range(5):
            nx = sx + lean_x * (seg + 1) * 0.25
            ny = sy + lean_y * (seg + 1) * 0.20
            nz = sz + seg_h
            vec = Vector((nx - sx, ny - sy, nz - sz))
            mid = Vector((sx, sy, sz)) + vec * 0.5
            rot = vec.to_track_quat('Z', 'Y').to_euler()
            add_cyl(col, f"{name}_Stalk_{b}_{seg}", 0.062 - seg * 0.007, 0.056 - seg * 0.007,
                    vec.length * 1.04, 8, MAT_BAMBOO_CULM, loc=mid, rot=rot)
            if seg >= 2:
                for lf in range(5):
                    ang = rng.uniform(0, 6.28)
                    add_curved_leaf(col, f"{name}_Leaf_{b}_{seg}_{lf}",
                                    rng.uniform(0.55, 0.85), rng.uniform(0.11, 0.16), rng.uniform(0.14, 0.26),
                                    MAT_BAMBOO_LEAF,
                                    loc=(nx, ny, nz - rng.uniform(0.0, 0.35)),
                                    rot=(rng.uniform(-0.2, 0.3), rng.uniform(-0.25, 0.25), ang))
            sx, sy, sz = nx, ny, nz

build_bamboo_cluster(COL_MID, "Bamboo_LeftGrove",  -6.8, 12.2, -0.35, count=9, height_range=(5.8, 8.5), seed=101)
build_bamboo_cluster(COL_MID, "Bamboo_RightGrove",  5.2, 12.8, -0.35, count=8, height_range=(5.4, 7.8), seed=202)
build_bamboo_cluster(COL_MID, "Bamboo_FarRight",   12.0, 8.8,  -0.25, count=7, height_range=(5.2, 7.4), seed=303)

# ==============================================================================
# 3. COL_03_BATTLEFIELD_GROUND: ORGANIC CENTURIES-OLD IRREGULAR STONE COURTYARD!
# (HIGHEST PRIORITY: Varied sizes, hand-cut jittered edges, worn dipped stones,
#  recessed mossy crevices, organic moss cushions & grass tufts in stone joints!)
# ==============================================================================
# Dark mossy weathered crevice subfloor visible inside every irregular stone joint
add_box(COL_GROUND, "Arena_MossySubfloor", MAT_CREVICE_SOIL,
        loc=(0.0, -4.4, -0.34), scl=(26.0, 12.8, 0.56))

rng_st = random.Random(202633)
# Build organic multi-sized irregular hand-cut stone paving across X: [-11.5..+11.5], Y: [-9.8..+1.4]
y_cursor = -9.8
r_idx = 0
crevice_points = []  # Track natural crevice junctions for moss cushions & delicate grass tufts!

while y_cursor < 1.35:
    row_h = rng_st.uniform(0.95, 1.55)
    cy = y_cursor + row_h * 0.5
    if cy > 1.35:
        break
    x_cursor = -11.4 + rng_st.uniform(-0.35, 0.45)
    c_idx = 0
    while x_cursor < 11.4:
        # Mix large ancient slabs, medium blocks, and occasional paired smaller stones!
        is_center_path = abs(x_cursor) < 1.85
        slab_w = rng_st.uniform(1.65, 2.35) if is_center_path else rng_st.uniform(1.15, 2.25)
        cx = x_cursor + slab_w * 0.5
        if cx > 11.4:
            break

        # Occasionally split a wide cell into two stacked worn half-slabs for authentic antique mosaic!
        split_vert = (not is_center_path) and (row_h > 1.28) and (rng_st.random() < 0.28)
        sub_specs = (
            [(cx, cy - row_h * 0.25, slab_w, row_h * 0.5), (cx, cy + row_h * 0.25, slab_w, row_h * 0.5)]
            if split_vert
            else [(cx, cy, slab_w, row_h)]
        )

        for si, (sx, sy, sw, sd) in enumerate(sub_specs):
            # Pick weathered mineral tone + worn footstep depression on old stones (4 mineral pigments!)
            r_tone = rng_st.random()
            if is_center_path:
                mat_s = MAT_SLAB_WARM if r_tone < 0.62 else MAT_SLAB_AGED
                worn_dip = rng_st.uniform(0.015, 0.032)  # Worn smooth by centuries of footsteps!
            elif r_tone < 0.22:
                mat_s = MAT_SLAB_WORN
                worn_dip = rng_st.uniform(0.018, 0.038)
            elif r_tone < 0.44:
                mat_s = MAT_SLAB_COOL
                worn_dip = rng_st.uniform(0.010, 0.026)
            elif r_tone < 0.76:
                mat_s = MAT_SLAB_AGED
                worn_dip = rng_st.uniform(0.008, 0.022)
            else:
                mat_s = MAT_SLAB_WARM
                worn_dip = rng_st.uniform(0.005, 0.016)

            # Organic joint gap (0.085–0.135m) lets mossy dark soil & grass peek naturally!
            gap = rng_st.uniform(0.085, 0.135)
            dz = rng_st.uniform(-0.024, 0.022) + (0.014 if is_center_path else 0.0)
            rot_z = rng_st.uniform(-0.038, 0.038)

            add_organic_stone_slab(
                COL_GROUND,
                f"OldSlab_{r_idx}_{c_idx}_{si}",
                max(0.55, sw - gap),
                max(0.50, sd - gap),
                0.15,
                mat_s,
                loc=(sx, sy, -0.05 + dz),
                rot_z=rot_z,
                worn_dip=worn_dip,
                seed=r_idx * 100 + c_idx * 7 + si,
            )

        # Record peripheral crevice coordinates for organic moss & grass (keeping central fighting spots calm!)
        if abs(x_cursor) > 2.8 or y_cursor > -0.6 or y_cursor < -6.4:
            if rng_st.random() < 0.42:
                crevice_points.append((x_cursor, y_cursor))

        x_cursor += slab_w
        c_idx += 1
    y_cursor += row_h
    r_idx += 1

# Delicate Ink-Wash Grass Tufts sprouting UPWARD out of peripheral stone crevices (no round moss discs!)
for ci, (mx, my) in enumerate(crevice_points):
    if abs(mx) > 8.4:
        continue
    # Keep central left/right character zones calm; sprout fine grass tufts along edges & rear parapet!
    if (my > -1.8 or my < -6.4 or abs(mx) > 4.2) and rng_st.random() < 0.78:
        n_blades = rng_st.randint(4, 7)
        for gb in range(n_blades):
            add_curved_leaf(
                COL_GROUND, f"CreviceGrass_{ci}_{gb}",
                rng_st.uniform(0.28, 0.48), rng_st.uniform(0.036, 0.058), rng_st.uniform(0.10, 0.22),
                MAT_GRASS_INK,
                loc=(mx + rng_st.uniform(-0.14, 0.14), my + rng_st.uniform(-0.14, 0.14), 0.01),
                rot=(rng_st.uniform(-0.18, 0.18), -math.radians(rng_st.uniform(48, 74)), rng_st.uniform(0, 6.28)),
            )

# Weathered Carved Stone Terrace Retaining Wall & Balustrade overlooking the misty river (Y = +1.68)
for wi in range(16):
    wx = -12.0 + wi * 1.6
    if abs(wx) < 1.65:
        continue
    add_box(COL_GROUND, f"TerraceWall_{wi}", MAT_MASONRY_WALL,
            loc=(wx, 1.68, -0.36), scl=(1.54, 0.56, 1.14), bevel=0.035)
    add_organic_stone_slab(COL_GROUND, f"TerraceCoping_{wi}", 1.56, 0.68, 0.16, MAT_STONE_ARCH,
                           loc=(wx, 1.68, 0.24), rot_z=rng_st.uniform(-0.015, 0.015), worn_dip=0.012, seed=900 + wi)
    if wi % 3 == 0:
        add_box(COL_GROUND, f"TerracePost_{wi}", MAT_STONE_ARCH,
                loc=(wx, 1.68, 0.56), scl=(0.32, 0.32, 0.56), bevel=0.03)
        add_cyl(COL_GROUND, f"TerracePostCap_{wi}", 0.16, 0.08, 0.14, 8, MAT_STONE_DARK,
                loc=(wx, 1.68, 0.90), smooth=False)

# Worn Central Stone Steps leading down toward the misty river & Thạch Kiều
for st in range(3):
    add_organic_stone_slab(COL_GROUND, f"CenterStep_{st}", 3.55, 0.50, 0.16, MAT_SLAB_WARM,
                           loc=(0.0, 1.82 + st * 0.46, -0.04 - st * 0.14), worn_dip=0.025, seed=950 + st)

# Weathered Mossy Boulders & Fine Ink Grass Clumps framing rear courtyard wall edges
for k, (rx, ry, rs) in enumerate([
    (-8.8, 1.24, 0.65), (-5.4, 1.36, 0.42), (5.5, 1.34, 0.44), (8.9, 1.22, 0.62),
]):
    add_rock(COL_GROUND, f"ArenaEdgeRock_{k}", rs, MAT_STONE_DARK, loc=(rx, ry, 0.12), scl=(1.35, 0.9, 0.58), seed=500 + k)
    for g in range(9):
        ang = g * 0.72 + k
        add_curved_leaf(COL_GROUND, f"ArenaEdgeGrass_{k}_{g}", rng_st.uniform(0.36, 0.62), 0.055, 0.18, MAT_GRASS_INK,
                        loc=(rx + math.cos(ang) * (rs * 0.70), ry - 0.16, 0.02),
                        rot=(rng_st.uniform(-0.2, 0.2), -math.radians(rng_st.uniform(46, 72)), ang))

# ==============================================================================
# 4. COL_04_FOREGROUND: DELICATE FRAMING ONLY (ZERO ENEMY OR ALLY OBSTRUCTION!)
# Exact Camera Frustum Calibration (33mm at (0, -14.2, 4.55) aiming (0, 3.2, 2.15)):
#   - At Y = -5.20 (d=9.0m): visible X in [-4.91..+4.91], visible Z in [0.55..6.08]
#   - At Y = -6.20 (d=8.0m): visible X in [-4.36..+4.36], visible Z in [0.99..5.91]
# ==============================================================================
# 4A. Refined Antique Stone Lantern cleanly visible in extreme Bottom-Left corner!
LX, LY, LZ = -4.22, -5.20, 0.24
add_cyl(COL_FG, "FG_LanternBase",   0.38, 0.29, 0.24, 6, MAT_STONE_DARK, loc=(LX, LY, LZ + 0.12), smooth=False)
add_cyl(COL_FG, "FG_LanternShaft",  0.14, 0.11, 0.72, 6, MAT_STONE_ARCH, loc=(LX, LY, LZ + 0.58), smooth=False)
add_cyl(COL_FG, "FG_LanternPlat",   0.34, 0.24, 0.14, 6, MAT_STONE_ARCH, loc=(LX, LY, LZ + 1.00), smooth=False)
add_cyl(COL_FG, "FG_LanternCore",   0.17, 0.17, 0.34, 12, MAT_LANTERN_GLOW, loc=(LX, LY, LZ + 1.24))
for i in range(6):
    a = 2.0 * math.pi * i / 6.0
    add_cyl(COL_FG, f"FG_LPost_{i}", 0.024, 0.024, 0.36, 6, MAT_ROOF_INK,
            loc=(LX + math.cos(a) * 0.19, LY + math.sin(a) * 0.19, LZ + 1.24), smooth=False)
build_classical_tiled_roof(COL_FG, "FG_LanternRoof", LX, LY, LZ + 1.42, 0.48, 0.07, 0.28, 6, MAT_ROOF_INK, MAT_ROOF_RIDGE)
add_cyl(COL_FG, "FG_LanternFinial", 0.060, 0.015, 0.14, 10, MAT_GOLD_MUTE, loc=(LX, LY, LZ + 1.76))
add_rock(COL_FG, "FG_RockLeft1", 0.40, MAT_STONE_DARK, loc=(LX - 0.36, LY + 0.18, LZ + 0.22), scl=(1.3, 0.9, 0.62), seed=801)
for lg in range(7):
    add_curved_leaf(COL_FG, f"FG_LanternGrass_{lg}", 0.42, 0.048, 0.16, MAT_GRASS_INK,
                    loc=(LX + 0.24 + lg * 0.04, LY - 0.05, LZ + 0.34),
                    rot=(rng_st.uniform(-0.15, 0.15), -math.radians(rng_st.uniform(45, 70)), lg * 0.85))

# 4B. Graceful Twin Arching Bamboo Branches tucked HIGH in extreme Top-Right Corner!
rng_fg = random.Random(939)
for b_idx, (sx, sy, sz, segs, dx_s, dz_s) in enumerate([
    (4.62, -6.20, 5.88, 5, -0.36, -0.095),
    (4.55, -6.10, 5.46, 4, -0.28, -0.075),
]):
    bx, by, bz = sx, sy, sz
    for s in range(segs):
        nx = bx + dx_s
        ny = by + 0.06
        nz = bz + dz_s - s * 0.028
        vec = Vector((nx - bx, ny - by, nz - bz))
        mid = Vector((bx, by, bz)) + vec * 0.5
        rot = vec.to_track_quat('Z', 'Y').to_euler()
        add_cyl(COL_FG, f"FG_BambooTwig_{b_idx}_{s}", 0.024 - s * 0.003, 0.019 - s * 0.003,
                vec.length * 1.06, 8, MAT_BAMBOO_CULM, loc=mid, rot=rot)
        for lf in range(5):
            ang = rng_fg.uniform(2.3, 4.5)
            add_curved_leaf(
                COL_FG, f"FG_SoftLeaf_{b_idx}_{s}_{lf}",
                rng_fg.uniform(0.36, 0.58), rng_fg.uniform(0.068, 0.105), rng_fg.uniform(0.16, 0.28),
                MAT_BAMBOO_LEAF,
                loc=(nx + rng_fg.uniform(-0.08, 0.08), ny + rng_fg.uniform(-0.06, 0.06), nz - rng_fg.uniform(0.0, 0.08)),
                rot=(rng_fg.uniform(0.05, 0.22), rng_fg.uniform(-0.15, 0.18), ang),
            )
        bx, by, bz = nx, ny, nz

# 4C. Subtle Bottom-Right Mossy Corner Stone & Grass Accent
add_rock(COL_FG, "FG_RockRight", 0.36, MAT_STONE_DARK, loc=(4.42, -5.25, 0.62), scl=(1.35, 0.88, 0.52), seed=808)
for rg in range(7):
    add_curved_leaf(COL_FG, f"FG_RightGrass_{rg}", 0.40, 0.048, 0.15, MAT_GRASS_INK,
                    loc=(4.12 + rg * 0.05, -5.22, 0.65),
                    rot=(rng_st.uniform(-0.15, 0.15), -math.radians(rng_st.uniform(45, 72)), 1.9 + rg * 0.55))

# ==============================================================================
# 5. COL_05_ENVIRONMENT_EFFECTS: WATERFALL, LAYERED VALLEY & RIVER MIST, SUNBEAMS, PETALS
# (100% excluded from Freestyle -> zero rectangular border lines!)
# ==============================================================================
# Misty Cascading Waterfall down the near cliff into the river
for w_i, (wx, ww, wh, wz) in enumerate([
    (-4.2, 2.3, 10.2, 4.3),
    (-3.2, 1.4, 9.4,  3.9),
    (-5.0, 1.1, 8.8,  3.6),
]):
    add_quad_fx(COL_FX, f"FX_Waterfall_{w_i}", ww, wh, MAT_WATERFALL,
                loc=(wx, 18.8 - w_i * 0.25, wz), rot=(math.radians(7), 0, math.radians(-3)))
add_quad_fx(COL_FX, "FX_WaterfallMistBase", 7.8, 4.4, MAT_MIST_VALLEY, loc=(-4.1, 17.5, 0.65))

# Layered Natural Mist Curtains drifting over the river & bridge base
add_quad_fx(COL_FX, "FX_MistRiverL",   17.0, 5.2, MAT_MIST_RIVER, loc=(-6.8, 4.2, 1.05))
add_quad_fx(COL_FX, "FX_MistRiverR",   17.5, 5.4, MAT_MIST_RIVER, loc=(7.0,  4.6, 1.15))
add_quad_fx(COL_FX, "FX_MistBridge",   15.0, 4.4, MAT_MIST_RIVER, loc=(0.0, 10.5, 1.45))

# Soft Diagonal Warm Xuan Sunbeams slanting gently from upper-right
add_quad_fx(COL_FX, "FX_Sunbeam_1", 9.0, 18.0, MAT_SUNBEAM, loc=(5.0, 5.5, 7.2), rot=(0, math.radians(-28), 0))
add_quad_fx(COL_FX, "FX_Sunbeam_2", 6.5, 16.0, MAT_SUNBEAM, loc=(-0.5, 6.5, 7.6), rot=(0, math.radians(-26), 0))

# Delicate Drifting Curved Bamboo Leaves & Pale Blossom Petals
rng_fx = random.Random(3030)
for p in range(18):
    px = rng_fx.uniform(-5.4, 5.4)
    py = rng_fx.uniform(-6.2, 3.2)
    pz = rng_fx.uniform(0.95, 4.3)
    is_leaf = (p % 2 == 0)
    add_curved_leaf(
        COL_FX, f"FX_Drifter_{p}",
        0.26 if is_leaf else 0.14,
        0.065 if is_leaf else 0.095,
        0.07 if is_leaf else 0.03,
        MAT_BAMBOO_LEAF if is_leaf else MAT_PETAL_PINK,
        loc=(px, py, pz),
        rot=(rng_fx.uniform(0, 3.14), rng_fx.uniform(0, 3.14), rng_fx.uniform(0, 3.14)),
    )

# ==============================================================================
# CALLIGRAPHIC FREESTYLE INK LINEART (Varied Brush Thickness + Distance Attenuation!)
# Strictly Excludes COL_FX so mist/waterfall/sunbeam quads NEVER get box lines!
# ==============================================================================
scene.render.use_freestyle = True
scene.render.line_thickness = 1.25
vl = scene.view_layers[0]
vl.use_freestyle = True
if len(vl.freestyle_settings.linesets) == 0:
    ls = vl.freestyle_settings.linesets.new("CalligraphicInkLines")
else:
    ls = vl.freestyle_settings.linesets[0]
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
ls.select_contour = True
ls.select_by_collection = True
ls.collection = COL_FX
ls.collection_negation = 'EXCLUSIVE'

style = ls.linestyle
style.color = (0.055, 0.048, 0.038)  # Warm Deep Pine-Soot Ink (#26221c)
style.thickness = 1.28
style.alpha = 0.64

# Add organic calligraphic thickness variation along strokes & distance-from-camera fade!
try:
    mod_noise = style.thickness_modifiers.new("InkBrushPressure", 'NOISE')
    mod_noise.amplitude = 0.65
    mod_noise.period = 16.0
    mod_noise.blend = 'ADD'

    mod_dist = style.thickness_modifiers.new("InkDepthAtten", 'DISTANCE_FROM_CAMERA')
    mod_dist.range_min = 5.5
    mod_dist.range_max = 34.0
    mod_dist.value_min = 0.58
    mod_dist.value_max = 1.55
    mod_dist.invert = True  # Closer = confident brush stroke, midground = finer delicate ink line!
    mod_dist.blend = 'MULTIPLY'
except Exception:
    pass

# Save V3 editable .blend scene (NEVER touches V2 blend file!)
blend_path = os.path.join(BLEND_DIR, "thach_kieu_yen_vu_v3.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print(f"SAVED V3 BLEND SCENE: {blend_path}")

# ==============================================================================
# SYNCHRONIZED 5-LAYER + COMPOSITE 1920x1080 RENDER PIPELINE
# ==============================================================================
ALL_LAYER_COLS = [COL_BG, COL_MID, COL_GROUND, COL_FG, COL_FX]

def render_layer(filename, active_cols, transparent, use_freestyle):
    for c in ALL_LAYER_COLS:
        c.hide_render = (c not in active_cols)
    scene.render.film_transparent = transparent
    scene.render.use_freestyle = use_freestyle
    vl.use_freestyle = use_freestyle
    out_path = os.path.join(OUT_DIR, filename)
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True, scene=scene.name)
    print(f"RENDERED V3 LAYER: {out_path}")
    return out_path

p_bg  = render_layer("background.png",          [COL_BG],         transparent=False, use_freestyle=False)
p_mid = render_layer("midground.png",           [COL_MID],        transparent=True,  use_freestyle=True)
p_gnd = render_layer("battlefield_ground.png",  [COL_GROUND],     transparent=True,  use_freestyle=True)
p_fg  = render_layer("foreground.png",          [COL_FG],         transparent=True,  use_freestyle=True)
p_fx  = render_layer("environment_effects.png", [COL_FX],         transparent=True,  use_freestyle=False)
p_cmp = render_layer("composite.png",           ALL_LAYER_COLS,   transparent=False, use_freestyle=True)

for c in ALL_LAYER_COLS:
    c.hide_render = False
scene.render.use_freestyle = True
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

# Programmatic Xuan Paper Grain Harmonization + Alpha-Over Verification (Layers 1 -> 5)
def load_rgba_np(path):
    img = bpy.data.images.load(path)
    w, h = img.size[0], img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    bpy.data.images.remove(img)
    return arr.reshape((h, w, 4))

def save_rgba_np(arr, path, name="OutImg"):
    h, w = arr.shape[0], arr.shape[1]
    img = bpy.data.images.new(name, width=w, height=h, alpha=True)
    img.pixels.foreach_set(np.clip(arr, 0.0, 1.0).ravel())
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)

# Weave delicate authentic Xuan rice-paper fiber & soft antique vignette into background.png!
bg_arr = load_rgba_np(p_bg)
H, W = bg_arr.shape[0], bg_arr.shape[1]
rng_np = np.random.default_rng(202633)
# Multi-scale Xuan paper fiber texture (fine fibers + delicate horizontal laid rice-paper streaks, zero blocks!)
fine_grain = rng_np.normal(0.0, 0.011, (H, W, 1)).astype(np.float32)
yy = np.linspace(-1.0, 1.0, H, dtype=np.float32)[:, None, None]
xx = np.linspace(-1.0, 1.0, W, dtype=np.float32)[None, :, None]
# Smooth organic watercolor paper wash clouds (pure smooth harmonics, zero grid artifacts!)
wash_cloud = (
    0.014 * np.sin(xx * 5.2 + yy * 3.1) * np.cos(xx * 2.7 - yy * 4.4)
    + 0.009 * np.cos(xx * 11.5 - yy * 7.8)
).astype(np.float32)
laid_lines = (0.004 * np.sin(yy * 420.0)).astype(np.float32)
# Subtle warm antique parchment vignette around outer margins
r2 = np.clip(xx * xx * 0.72 + yy * yy * 0.85, 0.0, 1.5)
vignette = (1.0 - 0.085 * (r2 ** 1.65)).astype(np.float32)
bg_arr[:, :, 0:3] = np.clip((bg_arr[:, :, 0:3] + fine_grain + wash_cloud + laid_lines) * vignette, 0.0, 1.0)
save_rgba_np(bg_arr, p_bg, "BgXuanV3")

# Composite all 5 final synchronized layers (Layers 1 -> 5) and weave gentle paper grain into composite check
canvas = bg_arr.copy()
for lp in (p_mid, p_gnd, p_fg, p_fx):
    ov = load_rgba_np(lp)
    a = ov[:, :, 3:4]
    canvas[:, :, 0:3] = ov[:, :, 0:3] * a + canvas[:, :, 0:3] * (1.0 - a)
    canvas[:, :, 3:4] = np.clip(a + canvas[:, :, 3:4] * (1.0 - a), 0.0, 1.0)

# Save exact 5-layer in-game composited view (composited_layers_check.png)
chk_path = os.path.join(OUT_DIR, "composited_layers_check.png")
save_rgba_np(canvas, chk_path, "CheckCompositeV3")
print("THACH KIEU YEN VU V3 COMPLETE!")
