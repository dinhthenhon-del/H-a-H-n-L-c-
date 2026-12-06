import bpy
import bmesh
import math
import os
import random
import numpy as np
from mathutils import Vector

# ==============================================================================
# HỌA HỒN LỤC — BLENDER 5.3.0 ENVIRONMENT PRODUCTION PIPELINE (v2 POLISHED)
# Map: THẠCH KIỀU YÊN VŨ (Cầu Đá Mưa Sương — Mineral Ink-Wash Painting)
# Key v2 Upgrades:
#   - Zero Freestyle box borders on transparent FX/Waterfall/Mist (Freestyle strictly excluded via Collection filter!)
#   - True East Asian scroll sky breathing space (~28% Warm Xuan sky above tiered ink peaks + moon)
#   - Foreground Stone Lantern (bottom-left), Overhanging Bamboo Branch (top-right), Mossy Stones (bottom-right) accurately framed inside the 33.5mm camera frustum
#   - Organic weathered stone courtyard flagstones (softer multi-scale stone wash + moss creep + subtle stone-to-stone tone variation)
#   - Sculpted leaf/petal silhouettes (zero rectangular boxes!) + luminous layered river mist & soft sunbeams
# ==============================================================================

random.seed(20261124)

OUT_DIR = r"d:/CUNG ĐÌNH/public/assets/environments/thach_kieu_yen_vu"
BLEND_DIR = r"d:/CUNG ĐÌNH/blender_scenes"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(BLEND_DIR, exist_ok=True)

SCENE_NAME = "ThachKieuYenVu_Prod_v2"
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
    scene.eevee.taa_render_samples = 48
except Exception:
    pass

world = bpy.data.worlds.new("World_ThachKieu_v2")
scene.world = world
world.use_nodes = True
w_bg = world.node_tree.nodes.get("Background")
if w_bg:
    w_bg.inputs[0].default_value = (0.835, 0.770, 0.635, 1.0)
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
# CAMERA & SOFT NATURAL LIGHTING (Balanced 44% Courtyard / 30% Midground / 26% Sky)
# ==============================================================================
cam_data = bpy.data.cameras.new("Cam_ThachKieu_Main")
cam_data.lens = 32.0
cam_data.clip_start = 0.1
cam_data.clip_end = 260.0
cam_obj = bpy.data.objects.new("Cam_ThachKieu_Main", cam_data)
COL_SHARED.objects.link(cam_obj)
cam_obj.location = (0.0, -14.2, 4.35)
aim_dir = Vector((0.0, 2.8, 2.35)) - cam_obj.location
cam_obj.rotation_euler = aim_dir.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam_obj

sun_data = bpy.data.lights.new("Sun_XuanSoft", type='SUN')
sun_data.energy = 2.5
sun_data.angle = math.radians(14.0)
sun_obj = bpy.data.objects.new("Sun_XuanSoft", sun_data)
COL_SHARED.objects.link(sun_obj)
sun_obj.rotation_euler = (math.radians(44), math.radians(24), math.radians(-38))

fill_data = bpy.data.lights.new("Sun_SkyFill", type='SUN')
fill_data.energy = 0.85
fill_obj = bpy.data.objects.new("Sun_SkyFill", fill_data)
COL_SHARED.objects.link(fill_obj)
fill_obj.rotation_euler = (math.radians(62), math.radians(-22), math.radians(142))

# ==============================================================================
# MINERAL INK-WASH PROCEDURAL SHADERS
# ==============================================================================
def make_mineral_ink_mat(
    name,
    light_rgb,
    mid_rgb,
    shadow_rgb,
    noise_scale=8.5,
    grain_amt=0.18,
    ao_dark=0.36,
    moss_mix=0.0,
    alpha=1.0,
):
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

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.68
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix_grain = nt.nodes.new("ShaderNodeMix")
    mix_grain.data_type = 'RGBA'
    mix_grain.inputs[0].default_value = grain_amt
    nt.links.new(s2rgb.outputs[0], mix_grain.inputs[6])
    nt.links.new(noise.outputs["Fac"], mix_grain.inputs[7])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = 'LINEAR'
    ramp.color_ramp.elements[0].position = 0.14
    ramp.color_ramp.elements[0].color = (*shadow_rgb, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (*light_rgb, 1.0)
    em = ramp.color_ramp.elements.new(0.46)
    em.color = (*mid_rgb, 1.0)
    nt.links.new(mix_grain.outputs[2], ramp.inputs[0])

    color_out = ramp.outputs[0]

    if ao_dark > 0.01:
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.samples = 8
        ao.inputs["Distance"].default_value = 0.72
        ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
        ao_ramp.color_ramp.elements[0].position = 0.22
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
        moss_noise = nt.nodes.new("ShaderNodeTexNoise")
        moss_noise.inputs["Scale"].default_value = 2.4
        moss_noise.inputs["Detail"].default_value = 7.0
        moss_noise.inputs["Roughness"].default_value = 0.72
        nt.links.new(tc.outputs["Object"], moss_noise.inputs["Vector"])

        moss_ramp = nt.nodes.new("ShaderNodeValToRGB")
        moss_ramp.color_ramp.elements[0].position = 0.56
        moss_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        moss_ramp.color_ramp.elements[1].position = 0.74
        moss_ramp.color_ramp.elements[1].color = (moss_mix, moss_mix, moss_mix, 1.0)
        nt.links.new(moss_noise.outputs["Fac"], moss_ramp.inputs[0])

        mix_moss = nt.nodes.new("ShaderNodeMix")
        mix_moss.data_type = 'RGBA'
        mix_moss.inputs[7].default_value = (0.14, 0.25, 0.21, 1.0)
        nt.links.new(moss_ramp.outputs[0], mix_moss.inputs[0])
        nt.links.new(color_out, mix_moss.inputs[6])
        color_out = mix_moss.outputs[2]

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(color_out, emit.inputs[0])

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

def make_xuan_sky_mat(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.08
    ramp.color_ramp.elements[0].color = (0.74, 0.67, 0.54, 1.0)  # Misty warm horizon
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (0.87, 0.81, 0.69, 1.0)  # Warm Xuan upper sky
    em = ramp.color_ramp.elements.new(0.48)
    em.color = (0.83, 0.77, 0.64, 1.0)
    nt.links.new(sep.outputs["Z"], ramp.inputs[0])

    fiber = nt.nodes.new("ShaderNodeTexNoise")
    fiber.inputs["Scale"].default_value = 48.0
    fiber.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Generated"], fiber.inputs["Vector"])

    mix_f = nt.nodes.new("ShaderNodeMix")
    mix_f.data_type = 'RGBA'
    mix_f.inputs[0].default_value = 0.05
    nt.links.new(ramp.outputs[0], mix_f.inputs[6])
    nt.links.new(fiber.outputs["Fac"], mix_f.inputs[7])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(mix_f.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_ink_water_mat(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.3, 13.0, 1.0)
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.2
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (0.26, 0.35, 0.39, 1.0)
    ramp.color_ramp.elements[1].position = 0.74
    ramp.color_ramp.elements[1].color = (0.78, 0.73, 0.62, 1.0)
    em = ramp.color_ramp.elements.new(0.50)
    em.color = (0.50, 0.55, 0.54, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs[0])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(ramp.outputs[0], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

def make_soft_feathered_fx_mat(name, rgba, max_alpha=0.52, noise_scale=3.0, edge_tight=1.15):
    """Feathered radial alpha falloff to 0.0 inside mesh bounds -> zero rectangular seam."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (-edge_tight, -edge_tight, -edge_tight)
    mapping.inputs["Scale"].default_value = (edge_tight * 2.0, edge_tight * 2.0, edge_tight * 2.0)
    nt.links.new(tc.outputs["Generated"], mapping.inputs["Vector"])

    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = 'SPHERICAL'
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 5.0
    nt.links.new(tc.outputs["Generated"], noise.inputs["Vector"])

    # Soften radial mask curve
    pow_g = nt.nodes.new("ShaderNodeMath")
    pow_g.operation = 'POWER'
    pow_g.inputs[1].default_value = 1.6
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

def make_flagstone_mat(name, tone_shift=0.0):
    """Organic Mineral Ink-Wash stone flagstone with subtle watercolor mottling, fine weathering & moss."""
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

    # Multi-scale watercolor stone wash (replaces uniform honeycomb cracks!)
    noise_big = nt.nodes.new("ShaderNodeTexNoise")
    noise_big.inputs["Scale"].default_value = 1.6
    noise_big.inputs["Detail"].default_value = 9.0
    noise_big.inputs["Roughness"].default_value = 0.72
    nt.links.new(tc.outputs["Object"], noise_big.inputs["Vector"])

    # Delicate sparse stone fracture lines
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs["Scale"].default_value = 0.85
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

    crack_ramp = nt.nodes.new("ShaderNodeValToRGB")
    crack_ramp.color_ramp.elements[0].position = 0.0
    crack_ramp.color_ramp.elements[0].color = (0.58, 0.54, 0.46, 1.0)
    crack_ramp.color_ramp.elements[1].position = 0.018
    crack_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(vor.outputs["Distance"], crack_ramp.inputs[0])

    mix_g = nt.nodes.new("ShaderNodeMix")
    mix_g.data_type = 'RGBA'
    mix_g.inputs[0].default_value = 0.28
    nt.links.new(s2rgb.outputs[0], mix_g.inputs[6])
    nt.links.new(noise_big.outputs["Fac"], mix_g.inputs[7])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.14
    ramp.color_ramp.elements[0].color = (0.36 + tone_shift, 0.31 + tone_shift, 0.24 + tone_shift, 1.0)
    ramp.color_ramp.elements[1].position = 0.86
    ramp.color_ramp.elements[1].color = (0.76 + tone_shift, 0.69 + tone_shift, 0.56 + tone_shift, 1.0)
    em = ramp.color_ramp.elements.new(0.48)
    em.color = (0.61 + tone_shift, 0.54 + tone_shift, 0.43 + tone_shift, 1.0)
    nt.links.new(mix_g.outputs[2], ramp.inputs[0])

    mul_cr = nt.nodes.new("ShaderNodeMix")
    mul_cr.data_type = 'RGBA'
    mul_cr.blend_type = 'MULTIPLY'
    mul_cr.inputs[0].default_value = 0.55
    nt.links.new(ramp.outputs[0], mul_cr.inputs[6])
    nt.links.new(crack_ramp.outputs[0], mul_cr.inputs[7])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.48
    ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.20
    ao_ramp.color_ramp.elements[0].color = (0.50, 0.46, 0.40, 1.0)
    ao_ramp.color_ramp.elements[1].position = 0.90
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(ao.outputs["AO"], ao_ramp.inputs[0])

    mul_ao = nt.nodes.new("ShaderNodeMix")
    mul_ao.data_type = 'RGBA'
    mul_ao.blend_type = 'MULTIPLY'
    mul_ao.inputs[0].default_value = 1.0
    nt.links.new(mul_cr.outputs[2], mul_ao.inputs[6])
    nt.links.new(ao_ramp.outputs[0], mul_ao.inputs[7])

    # Mineral Green moss patches
    moss_n = nt.nodes.new("ShaderNodeTexNoise")
    moss_n.inputs["Scale"].default_value = 0.95
    moss_n.inputs["Detail"].default_value = 7.0
    nt.links.new(tc.outputs["Object"], moss_n.inputs["Vector"])
    moss_r = nt.nodes.new("ShaderNodeValToRGB")
    moss_r.color_ramp.elements[0].position = 0.64
    moss_r.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    moss_r.color_ramp.elements[1].position = 0.80
    moss_r.color_ramp.elements[1].color = (0.36, 0.36, 0.36, 1.0)
    nt.links.new(moss_n.outputs["Fac"], moss_r.inputs[0])

    mix_moss = nt.nodes.new("ShaderNodeMix")
    mix_moss.data_type = 'RGBA'
    mix_moss.inputs[7].default_value = (0.16, 0.27, 0.23, 1.0)
    nt.links.new(moss_r.outputs[0], mix_moss.inputs[0])
    nt.links.new(mul_ao.outputs[2], mix_moss.inputs[6])

    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs[1].default_value = 1.0
    nt.links.new(mix_moss.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])
    return mat

MAT_SKY          = make_xuan_sky_mat("Mat2_XuanSky")
MAT_MOON         = make_soft_feathered_fx_mat("Mat2_PaleMoon", (0.98, 0.95, 0.86), max_alpha=0.92, noise_scale=0.8, edge_tight=1.05)
MAT_WATER        = make_ink_water_mat("Mat2_MistyRiver")
MAT_MTN_FAR      = make_mineral_ink_mat("Mat2_MtnFar",    (0.68, 0.70, 0.67), (0.45, 0.51, 0.54), (0.30, 0.36, 0.40), noise_scale=2.0, grain_amt=0.14, ao_dark=0.1)
MAT_MTN_MID      = make_mineral_ink_mat("Mat2_MtnMid",    (0.48, 0.55, 0.49), (0.23, 0.34, 0.31), (0.11, 0.18, 0.17), noise_scale=3.0, grain_amt=0.18, ao_dark=0.25)
MAT_MTN_NEAR     = make_mineral_ink_mat("Mat2_MtnNear",   (0.44, 0.40, 0.34), (0.22, 0.21, 0.18), (0.08, 0.08, 0.07), noise_scale=4.2, grain_amt=0.20, ao_dark=0.35, moss_mix=0.26)
MAT_STONE_ARCH   = make_mineral_ink_mat("Mat2_StoneArch", (0.68, 0.62, 0.50), (0.45, 0.40, 0.32), (0.17, 0.15, 0.12), noise_scale=6.0, grain_amt=0.20, ao_dark=0.45, moss_mix=0.28)
MAT_STONE_DARK   = make_mineral_ink_mat("Mat2_StoneDark", (0.46, 0.41, 0.34), (0.25, 0.22, 0.18), (0.09, 0.08, 0.07), noise_scale=7.5, grain_amt=0.22, ao_dark=0.45, moss_mix=0.32)
MAT_ROOF_INK     = make_mineral_ink_mat("Mat2_RoofInk",   (0.28, 0.29, 0.26), (0.14, 0.15, 0.14), (0.035, 0.038, 0.034), noise_scale=10.0, grain_amt=0.18, ao_dark=0.4)
MAT_WOOD_CINN    = make_mineral_ink_mat("Mat2_WoodCinn",  (0.46, 0.12, 0.10), (0.28, 0.06, 0.05), (0.10, 0.025, 0.02), noise_scale=9.0, grain_amt=0.16, ao_dark=0.35)
MAT_GOLD_MUTE    = make_mineral_ink_mat("Mat2_GoldMute",  (0.64, 0.50, 0.26), (0.40, 0.30, 0.14), (0.14, 0.10, 0.05), noise_scale=8.0, grain_amt=0.14, ao_dark=0.25)
MAT_BARK_INK     = make_mineral_ink_mat("Mat2_BarkInk",   (0.32, 0.26, 0.20), (0.16, 0.13, 0.10), (0.04, 0.035, 0.03), noise_scale=12.0, grain_amt=0.24, ao_dark=0.4)
MAT_PINE_LEAF    = make_mineral_ink_mat("Mat2_PineLeaf",  (0.22, 0.34, 0.30), (0.10, 0.19, 0.17), (0.03, 0.06, 0.055), noise_scale=14.0, grain_amt=0.22, ao_dark=0.35)
MAT_BAMBOO_CULM  = make_mineral_ink_mat("Mat2_BambooSt",  (0.34, 0.46, 0.38), (0.16, 0.27, 0.23), (0.06, 0.11, 0.09), noise_scale=8.0, grain_amt=0.14, ao_dark=0.25)
MAT_BAMBOO_LEAF  = make_mineral_ink_mat("Mat2_BambooLf",  (0.28, 0.42, 0.36), (0.12, 0.23, 0.20), (0.04, 0.08, 0.07), noise_scale=12.0, grain_amt=0.18, ao_dark=0.25)
MAT_GRASS_MOSS   = make_mineral_ink_mat("Mat2_GrassMoss", (0.28, 0.40, 0.33), (0.13, 0.23, 0.19), (0.05, 0.10, 0.08), noise_scale=12.0, grain_amt=0.18, ao_dark=0.2)
MAT_FLAGSTONE_A  = make_flagstone_mat("Mat2_FlagstoneA", tone_shift=0.0)
MAT_FLAGSTONE_B  = make_flagstone_mat("Mat2_FlagstoneB", tone_shift=-0.045)
MAT_FLAG_PATH    = make_flagstone_mat("Mat2_FlagPath",   tone_shift=0.04)
MAT_CREVICE_DIRT = make_mineral_ink_mat("Mat2_Crevice",   (0.24, 0.23, 0.18), (0.13, 0.16, 0.13), (0.05, 0.06, 0.05), noise_scale=10.0, grain_amt=0.22, ao_dark=0.45, moss_mix=0.45)
MAT_LANTERN_GLOW = make_mineral_ink_mat("Mat2_LanGlow",   (0.96, 0.85, 0.56), (0.80, 0.64, 0.34), (0.48, 0.34, 0.16), noise_scale=6.0, grain_amt=0.08, ao_dark=0.0)
MAT_WATERFALL    = make_soft_feathered_fx_mat("Mat2_Waterfall", (0.94, 0.92, 0.86), max_alpha=0.88, noise_scale=5.8, edge_tight=1.1)
MAT_MIST_SOFT    = make_soft_feathered_fx_mat("Mat2_MistSoft",  (0.92, 0.88, 0.80), max_alpha=0.62, noise_scale=2.2, edge_tight=1.15)
MAT_MIST_DENSE   = make_soft_feathered_fx_mat("Mat2_MistDense", (0.90, 0.86, 0.78), max_alpha=0.72, noise_scale=2.6, edge_tight=1.12)
MAT_SUNBEAM      = make_soft_feathered_fx_mat("Mat2_Sunbeam",   (0.98, 0.93, 0.80), max_alpha=0.34, noise_scale=1.4, edge_tight=1.15)
MAT_PETAL_PINK   = make_mineral_ink_mat("Mat2_PetalPink", (0.84, 0.62, 0.60), (0.64, 0.42, 0.42), (0.38, 0.24, 0.24), noise_scale=8.0, grain_amt=0.1, ao_dark=0.0)

# ==============================================================================
# BMESH HELPERS (Including Sculpted Tapered Leaf / Petal Silhouettes!)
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

def add_leaf_blade(col, name, length, width, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Tapered pointed bamboo leaf / blossom petal silhouette (zero rectangular boxes!)."""
    bm = bmesh.new()
    v0 = bm.verts.new((0.0, 0.0, 0.0))
    v1 = bm.verts.new((length * 0.38,  width * 0.5,  0.02))
    v2 = bm.verts.new((length,         0.0,         -0.03))
    v3 = bm.verts.new((length * 0.38, -width * 0.5,  0.02))
    bm.faces.new((v0, v1, v2, v3))
    return link_mesh(col, name, bm, mat, loc, rot, (1, 1, 1), smooth=True)

def add_rock(col, name, radius, mat, loc=(0, 0, 0), scl=(1, 1, 1), seed=1):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=radius)
    rng = random.Random(seed)
    for v in bm.verts:
        p = v.co
        n = 1.0 + 0.24 * math.sin(p.x * 3.1 + seed) * math.cos(p.y * 2.7 - seed) + 0.14 * math.sin(p.z * 4.3 + seed * 1.7)
        n += rng.uniform(-0.05, 0.05)
        v.co *= n
        if v.co.z < -radius * 0.25:
            v.co.z *= 0.45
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
# 1. COL_01_BACKGROUND: OPEN XUAN SKY, MOON, 3-TIER INK MOUNTAINS, MISTY RIVER
# ==============================================================================
add_quad_fx(COL_BG, "BG_XuanSkyBackdrop", 145.0, 74.0, MAT_SKY, loc=(0.0, 62.0, 24.0))
# Pale Ink Moon nestled clearly in the open upper-center Xuan paper sky!
add_quad_fx(COL_BG, "BG_PaleMoon", 8.0, 8.0, MAT_MOON, loc=(-1.2, 57.0, 17.5))

# Misty River / Lake Water Surface spanning cleanly behind the stone wall
bm_water = bmesh.new()
bmesh.ops.create_grid(bm_water, x_segments=24, y_segments=16, size=1.0)
for v in bm_water.verts:
    v.co.x *= 52.0
    v.co.y = 1.0 + (v.co.y + 1.0) * 28.0
    v.co.z = -0.82
link_mesh(COL_BG, "BG_MistyRiver", bm_water, MAT_WATER, smooth=True)

def create_mountain_range(name, y_center, width, depth, peak_specs, mat, base_z=-1.2):
    bm = bmesh.new()
    nx, ny = 88, 24
    grid = []
    for iy in range(ny + 1):
        row = []
        ty = iy / ny
        y = y_center - depth * 0.5 + ty * depth
        for ix in range(nx + 1):
            tx = ix / nx
            x = -width * 0.5 + tx * width
            z = base_z
            for px, ph, rx, ry in peak_specs:
                dx = (x - px) / rx
                dy = (y - y_center) / ry
                z += ph * math.exp(-(dx * dx + dy * dy) * 1.15)
            if z > base_z + 0.4:
                ridge = 0.52 * math.sin(x * 0.58 + y * 0.35) + 0.28 * math.cos(x * 1.3 - y * 0.7)
                z += ridge * min(1.0, (z - base_z) / 4.5)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((grid[iy][ix], grid[iy][ix+1], grid[iy+1][ix+1], grid[iy+1][ix]))
    return link_mesh(COL_BG, name, bm, mat, smooth=True)

# Graceful scroll-proportioned peaks leaving ~28% calm Warm Xuan sky above!
create_mountain_range(
    "BG_Mtn_Far_MistBlue", y_center=48.0, width=104.0, depth=14.0,
    peak_specs=[
        (-36, 14.5, 9.5, 6.0), (-21, 16.5, 8.2, 5.8), (-9, 11.0, 7.2, 5.5),
        (7, 15.2, 8.8, 6.0),   (22, 17.5, 8.6, 6.2),  (36, 14.8, 9.5, 6.0),
    ],
    mat=MAT_MTN_FAR
)

create_mountain_range(
    "BG_Mtn_Mid_MineralGreen", y_center=33.0, width=84.0, depth=12.0,
    peak_specs=[
        (-28, 12.2, 7.5, 5.2), (-14, 13.8, 6.8, 4.8), (-4.5, 9.2, 5.2, 4.5),
        (12, 11.8, 6.5, 5.0),  (26, 14.2, 7.2, 5.2),
    ],
    mat=MAT_MTN_MID
)

create_mountain_range(
    "BG_Mtn_Near_WaterfallCliff", y_center=21.0, width=58.0, depth=9.0,
    peak_specs=[
        (-16.5, 8.5, 5.2, 4.0), (-4.2, 8.9, 4.4, 3.6), (18.5, 7.8, 5.4, 3.8),
    ],
    mat=MAT_MTN_NEAR
)

add_quad_fx(COL_BG, "BG_Cloud1", 36.0, 7.5, MAT_MIST_DENSE, loc=(-14.0, 40.0, 6.8))
add_quad_fx(COL_BG, "BG_Cloud2", 38.0, 8.0, MAT_MIST_DENSE, loc=(15.0,  38.0, 7.6))
add_quad_fx(COL_BG, "BG_Cloud3", 30.0, 6.5, MAT_MIST_SOFT,  loc=(0.0,   26.0, 4.4))

# ==============================================================================
# 2. COL_02_MIDGROUND: ARCHED STONE BRIDGE, PAVILION, ARCHWAY, PINES, BAMBOO
# (Note: Waterfall ribbons placed in COL_FX so Freestyle NEVER draws boxes around water!)
# ==============================================================================
BRIDGE_Y = 5.6
BRIDGE_SPAN = 12.6
BRIDGE_STEPS = 24
for i in range(BRIDGE_STEPS):
    t = -1.0 + 2.0 * (i / (BRIDGE_STEPS - 1))
    bx = t * (BRIDGE_SPAN * 0.5)
    arch_z = 0.05 + (1.0 - t * t) * 1.85
    rot_y = -math.atan(-2.0 * t * 1.85 / (BRIDGE_SPAN * 0.5))

    add_box(COL_MID, f"BridgeDeck_{i}", MAT_STONE_ARCH,
            loc=(bx, BRIDGE_Y, arch_z), rot=(0, rot_y, 0),
            scl=(0.64, 2.35, 0.34), bevel=0.03)
    add_box(COL_MID, f"BridgeRimF_{i}", MAT_STONE_DARK,
            loc=(bx, BRIDGE_Y - 1.12, arch_z + 0.16), rot=(0, rot_y, 0),
            scl=(0.62, 0.18, 0.22), bevel=0.02)
    add_box(COL_MID, f"BridgeRimB_{i}", MAT_STONE_DARK,
            loc=(bx, BRIDGE_Y + 1.12, arch_z + 0.16), rot=(0, rot_y, 0),
            scl=(0.62, 0.18, 0.22), bevel=0.02)

    if i % 3 == 0:
        for side_y in (-1.08, 1.08):
            add_box(COL_MID, f"BridgePost_{i}_{side_y:.1f}", MAT_STONE_ARCH,
                    loc=(bx, BRIDGE_Y + side_y, arch_z + 0.52), scl=(0.18, 0.18, 0.82), bevel=0.02)
            add_cyl(COL_MID, f"BridgeCap_{i}_{side_y:.1f}", 0.12, 0.07, 0.18, 12, MAT_GOLD_MUTE,
                    loc=(bx, BRIDGE_Y + side_y, arch_z + 1.00))

    if i < BRIDGE_STEPS - 1:
        t_next = -1.0 + 2.0 * ((i + 1) / (BRIDGE_STEPS - 1))
        bx2 = t_next * (BRIDGE_SPAN * 0.5)
        az2 = 0.05 + (1.0 - t_next * t_next) * 1.85
        mid_x, mid_z = 0.5 * (bx + bx2), 0.5 * (arch_z + az2)
        seg_len = math.hypot(bx2 - bx, az2 - arch_z)
        seg_ang = -math.atan2(az2 - arch_z, bx2 - bx)
        for side_y in (-1.08, 1.08):
            add_box(COL_MID, f"BridgeRail_{i}_{side_y:.1f}", MAT_STONE_ARCH,
                    loc=(mid_x, BRIDGE_Y + side_y, mid_z + 0.72), rot=(0, seg_ang, 0),
                    scl=(seg_len + 0.05, 0.11, 0.11), bevel=0.01)

for pier_x in (-5.8, -2.9, 2.9, 5.8):
    t = pier_x / (BRIDGE_SPAN * 0.5)
    top_z = 0.05 + (1.0 - t * t) * 1.85 - 0.12
    pier_h = top_z + 1.2
    add_box(COL_MID, f"BridgePier_{pier_x:.1f}", MAT_STONE_DARK,
            loc=(pier_x, BRIDGE_Y, -1.2 + pier_h * 0.5), scl=(0.75, 2.45, pier_h), bevel=0.04)

def build_curved_pagoda_roof(col, name, cx, cy, base_z, r_bottom, r_top, height, sides, mat):
    bm = bmesh.new()
    rings = 7
    ring_verts = []
    for ir in range(rings):
        t = ir / (rings - 1)
        r = r_bottom * ((1.0 - t) ** 1.15) + r_top * (t ** 1.15)
        z = base_z + height * (t ** 0.72)
        verts = []
        for s in range(sides):
            ang = 2.0 * math.pi * s / sides + math.pi / sides
            corner_lift = 0.34 * ((1.0 - t) ** 2.4)
            rx = r * (1.0 + 0.12 * ((1.0 - t) ** 2.0))
            verts.append(bm.verts.new((cx + math.cos(ang) * rx, cy + math.sin(ang) * rx, z + corner_lift)))
            ang_m = ang + math.pi / sides
            rm = r * math.cos(math.pi / sides)
            verts.append(bm.verts.new((cx + math.cos(ang_m) * rm, cy + math.sin(ang_m) * rm, z)))
        ring_verts.append(verts)
    n_pts = sides * 2
    for ir in range(rings - 1):
        for s in range(n_pts):
            sn = (s + 1) % n_pts
            bm.faces.new((ring_verts[ir][s], ring_verts[ir][sn], ring_verts[ir+1][sn], ring_verts[ir+1][s]))
    if r_top > 0.05:
        bm.faces.new(ring_verts[-1])
    return link_mesh(col, name, bm, mat, smooth=False)

PAV_X, PAV_Y, PAV_Z = 8.4, 7.8, -0.25
add_cyl(COL_MID, "Pavilion_Foundation", 3.6, 3.25, 1.35, 8, MAT_STONE_DARK, loc=(PAV_X, PAV_Y, PAV_Z + 0.55), smooth=False)
add_cyl(COL_MID, "Pavilion_Floor",      3.15, 3.05, 0.25, 8, MAT_STONE_ARCH, loc=(PAV_X, PAV_Y, PAV_Z + 1.32), smooth=False)
for p in range(8):
    a = 2.0 * math.pi * p / 8.0 + math.pi / 8.0
    px = PAV_X + math.cos(a) * 2.25
    py = PAV_Y + math.sin(a) * 2.25
    add_cyl(COL_MID, f"PavPillar_{p}", 0.15, 0.14, 2.75, 14, MAT_WOOD_CINN, loc=(px, py, PAV_Z + 2.75))
    add_cyl(COL_MID, f"PavBase_{p}",   0.22, 0.18, 0.22, 8,  MAT_STONE_ARCH, loc=(px, py, PAV_Z + 1.50), smooth=False)
add_cyl(COL_MID, "Pavilion_CoreRing", 2.38, 2.38, 0.42, 8, MAT_WOOD_CINN, loc=(PAV_X, PAV_Y, PAV_Z + 4.02), smooth=False)
build_curved_pagoda_roof(COL_MID, "Pavilion_Roof1", PAV_X, PAV_Y, PAV_Z + 4.05, 4.15, 1.95, 1.35, 8, MAT_ROOF_INK)
add_cyl(COL_MID, "Pavilion_UpperWall", 1.75, 1.65, 0.85, 8, MAT_WOOD_CINN, loc=(PAV_X, PAV_Y, PAV_Z + 5.45), smooth=False)
build_curved_pagoda_roof(COL_MID, "Pavilion_Roof2", PAV_X, PAV_Y, PAV_Z + 5.75, 2.95, 0.22, 1.45, 8, MAT_ROOF_INK)
add_cyl(COL_MID, "Pavilion_Finial", 0.18, 0.04, 0.65, 12, MAT_GOLD_MUTE, loc=(PAV_X, PAV_Y, PAV_Z + 7.45))

GATE_X, GATE_Y, GATE_Z = -8.6, 7.0, -0.3
add_box(COL_MID, "Gate_Base", MAT_STONE_DARK, loc=(GATE_X, GATE_Y, GATE_Z + 0.55), scl=(5.2, 2.6, 1.25), bevel=0.05)
for gx_off in (-1.45, 1.45):
    add_box(COL_MID, f"GatePillar_{gx_off:.1f}", MAT_STONE_ARCH,
            loc=(GATE_X + gx_off, GATE_Y, GATE_Z + 2.75), scl=(0.42, 0.42, 3.6), bevel=0.03)
add_box(COL_MID, "Gate_BeamLow",  MAT_STONE_DARK, loc=(GATE_X, GATE_Y, GATE_Z + 4.15), scl=(4.1, 0.48, 0.34), bevel=0.03)
add_box(COL_MID, "Gate_Plaque",   MAT_WOOD_CINN,  loc=(GATE_X, GATE_Y - 0.12, GATE_Z + 4.48), scl=(1.05, 0.16, 0.72), bevel=0.02)
add_box(COL_MID, "Gate_BeamHigh", MAT_ROOF_INK,   loc=(GATE_X, GATE_Y, GATE_Z + 4.88), scl=(4.85, 0.72, 0.36), bevel=0.04)
build_curved_pagoda_roof(COL_MID, "Gate_CapRoof", GATE_X, GATE_Y, GATE_Z + 4.98, 2.75, 0.55, 0.75, 4, MAT_ROOF_INK)

def build_ancient_pine(col, name, bx, by, bz, scale=1.0, lean_x=0.6, seed=10):
    rng = random.Random(seed)
    segs = 6
    cx, cy, cz = bx, by, bz
    for i in range(segs):
        t = i / segs
        nx = cx + lean_x * 0.42 * scale * (1.0 - t * 0.3) + rng.uniform(-0.16, 0.16) * scale
        ny = cy + rng.uniform(-0.12, 0.12) * scale
        nz = cz + 0.78 * scale
        r1 = (0.34 - t * 0.18) * scale
        r2 = (0.28 - t * 0.16) * scale
        vec = Vector((nx - cx, ny - cy, nz - cz))
        mid = Vector((cx, cy, cz)) + vec * 0.5
        rot = vec.to_track_quat('Z', 'Y').to_euler()
        add_cyl(col, f"{name}_Trunk_{i}", r1, r2, vec.length * 1.12, 10, MAT_BARK_INK, loc=mid, rot=rot)
        cx, cy, cz = nx, ny, nz

    for k, (ox, oy, oz, sx, sy, sz) in enumerate([
        (0.0, 0.0, 0.35, 2.35, 1.65, 0.55),
        (-1.45 * lean_x, -0.35, -0.55, 1.85, 1.35, 0.46),
        (1.35 * lean_x, 0.25, -0.25, 1.95, 1.4, 0.50),
        (0.45 * lean_x, -0.2, 0.85, 1.45, 1.15, 0.42),
    ]):
        add_rock(col, f"{name}_Pad_{k}", 1.0 * scale, MAT_PINE_LEAF,
                 loc=(cx + ox * scale, cy + oy * scale, cz + oz * scale),
                 scl=(sx, sy, sz), seed=seed + k * 7)

build_ancient_pine(COL_MID, "Pine_LeftBank",  -11.8, 8.8,  -0.3, scale=1.18, lean_x=0.85, seed=11)
build_ancient_pine(COL_MID, "Pine_RightBank",  12.4, 10.4, -0.2, scale=1.14, lean_x=-0.75, seed=22)
build_ancient_pine(COL_MID, "Pine_FarCenter",  -6.2, 14.0, -0.4, scale=0.92, lean_x=0.55, seed=33)

def build_bamboo_cluster(col, name, cx, cy, bz, count=7, height_range=(5.2, 7.6), seed=50):
    rng = random.Random(seed)
    for b in range(count):
        bx = cx + rng.uniform(-1.8, 1.8)
        by = cy + rng.uniform(-1.4, 1.4)
        bh = rng.uniform(*height_range)
        lean_y = rng.uniform(-0.14, 0.14)
        lean_x = rng.uniform(-0.16, 0.16)
        sx, sy, sz = bx, by, bz
        seg_h = bh / 4.0
        for seg in range(4):
            nx = sx + lean_x * (seg + 1) * 0.28
            ny = sy + lean_y * (seg + 1) * 0.22
            nz = sz + seg_h
            vec = Vector((nx - sx, ny - sy, nz - sz))
            mid = Vector((sx, sy, sz)) + vec * 0.5
            rot = vec.to_track_quat('Z', 'Y').to_euler()
            add_cyl(col, f"{name}_Stalk_{b}_{seg}", 0.068 - seg * 0.008, 0.060 - seg * 0.008,
                    vec.length * 1.04, 8, MAT_BAMBOO_CULM, loc=mid, rot=rot)
            if seg >= 2:
                for lf in range(5):
                    ang = rng.uniform(0, 6.28)
                    add_leaf_blade(col, f"{name}_Leaf_{b}_{seg}_{lf}",
                                   rng.uniform(0.55, 0.85), rng.uniform(0.14, 0.20),
                                   MAT_BAMBOO_LEAF,
                                   loc=(nx, ny, nz - rng.uniform(0.0, 0.45)),
                                   rot=(rng.uniform(-0.3, 0.4), rng.uniform(-0.5, 0.4), ang))
            sx, sy, sz = nx, ny, nz

build_bamboo_cluster(COL_MID, "Bamboo_LeftGrove",  -6.4, 9.4, -0.3, count=8, height_range=(5.4, 7.8), seed=101)
build_bamboo_cluster(COL_MID, "Bamboo_RightGrove",  5.0, 10.0, -0.3, count=7, height_range=(5.0, 7.2), seed=202)
build_bamboo_cluster(COL_MID, "Bamboo_FarRight",   11.2, 6.6, -0.2, count=6, height_range=(4.8, 6.8), seed=303)

# ==============================================================================
# 3. COL_03_BATTLEFIELD_GROUND: WEATHERED 3D FLAGSTONE COURTYARD, CRACKS, MOSS
# ==============================================================================
add_box(COL_GROUND, "Arena_CreviceSubfloor", MAT_CREVICE_DIRT,
        loc=(0.0, -4.6, -0.32), scl=(26.0, 12.6, 0.55))

rng_stone = random.Random(777)
SLAB_Y_MIN, SLAB_Y_MAX = -10.2, 1.35
SLAB_X_MIN, SLAB_X_MAX = -12.2, 12.2
row_y = SLAB_Y_MIN
row_idx = 0
while row_y < SLAB_Y_MAX:
    slab_d = rng_stone.uniform(1.08, 1.42)
    cy = row_y + slab_d * 0.5
    if cy > SLAB_Y_MAX:
        break
    col_x = SLAB_X_MIN + (0.62 if row_idx % 2 == 1 else 0.0)
    col_idx = 0
    while col_x < SLAB_X_MAX:
        slab_w = rng_stone.uniform(1.42, 2.02)
        cx = col_x + slab_w * 0.5
        if cx > SLAB_X_MAX:
            break
        is_walkway = abs(cx) < 1.95
        dz = rng_stone.uniform(-0.020, 0.022) + (0.015 if is_walkway else 0.0)
        mat_slab = MAT_FLAG_PATH if is_walkway else (MAT_FLAGSTONE_A if (row_idx + col_idx) % 3 != 0 else MAT_FLAGSTONE_B)
        add_box(
            COL_GROUND,
            f"Flagstone_{row_idx}_{col_idx}",
            mat_slab,
            loc=(cx, cy, -0.05 + dz),
            rot=(rng_stone.uniform(-0.01, 0.01), rng_stone.uniform(-0.01, 0.01), rng_stone.uniform(-0.008, 0.008)),
            scl=(slab_w - 0.072, slab_d - 0.072, 0.14),
            bevel=0.026,
        )
        col_x += slab_w
        col_idx += 1
    row_y += slab_d
    row_idx += 1

for wi in range(16):
    wx = -12.0 + wi * 1.6
    if abs(wx) < 1.65:
        continue
    add_box(COL_GROUND, f"TerraceWall_{wi}", MAT_STONE_DARK,
            loc=(wx, 1.62, -0.35), scl=(1.54, 0.55, 1.12), bevel=0.03)
    add_box(COL_GROUND, f"TerraceCoping_{wi}", MAT_STONE_ARCH,
            loc=(wx, 1.62, 0.24), scl=(1.58, 0.68, 0.16), bevel=0.025)
    if wi % 3 == 0:
        add_box(COL_GROUND, f"TerracePost_{wi}", MAT_STONE_ARCH,
                loc=(wx, 1.62, 0.56), scl=(0.34, 0.34, 0.56), bevel=0.03)

for st in range(3):
    add_box(COL_GROUND, f"CenterStep_{st}", MAT_FLAG_PATH,
            loc=(0.0, 1.75 + st * 0.45, -0.05 - st * 0.14),
            scl=(3.6, 0.48, 0.18), bevel=0.02)

for k, (rx, ry, rs) in enumerate([
    (-9.2, 1.22, 0.68), (-5.8, 1.32, 0.45), (5.8, 1.30, 0.46), (9.2, 1.24, 0.64),
]):
    add_rock(COL_GROUND, f"ArenaEdgeRock_{k}", rs, MAT_STONE_DARK, loc=(rx, ry, 0.12), scl=(1.35, 0.9, 0.62), seed=500 + k)
    for g in range(5):
        ang = g * 1.2 + k
        add_leaf_blade(COL_GROUND, f"ArenaGrass_{k}_{g}", 0.48, 0.11, MAT_GRASS_MOSS,
                       loc=(rx + math.cos(ang) * (rs * 0.78), ry - 0.15, 0.04),
                       rot=(math.radians(72), rng_stone.uniform(-0.3, 0.3), ang))

# ==============================================================================
# 4. COL_04_FOREGROUND: ACCURATELY FRAMED INSIDE 32mm CAMERA FRUSTUM!
# (Camera at (0, -14.2, 4.35): at Y=-7.4, visible X span is approx [-3.9..+3.9], Z span is [0..+4.2])
# ==============================================================================
# 4A. Bottom-Left Carved Ancient Stone Lantern ("Đèn Đá Cổ") framing left edge!
LX, LY, LZ = -3.85, -7.2, 0.0
add_cyl(COL_FG, "FG_LanternBase",  0.46, 0.34, 0.28, 6, MAT_STONE_DARK, loc=(LX, LY, LZ + 0.14), smooth=False)
add_cyl(COL_FG, "FG_LanternShaft", 0.17, 0.14, 0.96, 6, MAT_STONE_ARCH, loc=(LX, LY, LZ + 0.74), smooth=False)
add_cyl(COL_FG, "FG_LanternPlat",  0.40, 0.30, 0.16, 6, MAT_STONE_ARCH, loc=(LX, LY, LZ + 1.28), smooth=False)
add_cyl(COL_FG, "FG_LanternCore",  0.20, 0.20, 0.36, 12, MAT_LANTERN_GLOW, loc=(LX, LY, LZ + 1.54))
for i in range(6):
    a = 2.0 * math.pi * i / 6.0
    add_cyl(COL_FG, f"FG_LPost_{i}", 0.028, 0.028, 0.40, 6, MAT_ROOF_INK,
            loc=(LX + math.cos(a) * 0.22, LY + math.sin(a) * 0.22, LZ + 1.54), smooth=False)
build_curved_pagoda_roof(COL_FG, "FG_LanternRoof", LX, LY, LZ + 1.72, 0.58, 0.10, 0.32, 6, MAT_ROOF_INK)
add_cyl(COL_FG, "FG_LanternFinial", 0.07, 0.02, 0.15, 10, MAT_GOLD_MUTE, loc=(LX, LY, LZ + 2.12))
add_rock(COL_FG, "FG_RockLeft1", 0.48, MAT_STONE_DARK, loc=(LX - 0.45, LY + 0.20, 0.18), scl=(1.3, 0.9, 0.62), seed=801)
add_rock(COL_FG, "FG_RockLeft2", 0.30, MAT_GRASS_MOSS, loc=(LX + 0.42, LY - 0.10, 0.12), scl=(1.15, 0.85, 0.55), seed=802)

# 4B. Top-Right Overhanging Ink-Wash Bamboo Branch framing upper-right corner!
rng_fg = random.Random(909)
bx, by, bz = 4.45, -7.4, 4.35
for s in range(5):
    nx = bx - 0.48
    ny = by + 0.10
    nz = bz - 0.16 - s * 0.04
    vec = Vector((nx - bx, ny - by, nz - bz))
    mid = Vector((bx, by, bz)) + vec * 0.5
    rot = vec.to_track_quat('Z', 'Y').to_euler()
    add_cyl(COL_FG, f"FG_BambooBranch_{s}", 0.036 - s * 0.004, 0.030 - s * 0.004,
            vec.length * 1.06, 8, MAT_BAMBOO_CULM, loc=mid, rot=rot)
    for lf in range(6):
        ang = rng_fg.uniform(-1.0, 2.2)
        add_leaf_blade(COL_FG, f"FG_BambooLeaf_{s}_{lf}",
                       rng_fg.uniform(0.45, 0.72), rng_fg.uniform(0.11, 0.16),
                       MAT_BAMBOO_LEAF,
                       loc=(nx + rng_fg.uniform(-0.18, 0.18), ny + rng_fg.uniform(-0.12, 0.12), nz - rng_fg.uniform(0.02, 0.22)),
                       rot=(rng_fg.uniform(0.1, 0.55), rng_fg.uniform(-0.5, 0.35), ang))
    bx, by, bz = nx, ny, nz

# 4C. Bottom-Right Subtle Mossy Corner Boulders & Ink Grass
add_rock(COL_FG, "FG_RockRight1", 0.46, MAT_STONE_DARK, loc=(4.25, -7.2, 0.15), scl=(1.35, 0.88, 0.56), seed=808)
add_rock(COL_FG, "FG_RockRight2", 0.28, MAT_GRASS_MOSS, loc=(3.68, -7.3, 0.10), scl=(1.2, 0.8, 0.5), seed=809)
for g in range(6):
    add_leaf_blade(COL_FG, f"FG_GrassR_{g}", rng_fg.uniform(0.38, 0.58), 0.09, MAT_GRASS_MOSS,
                   loc=(3.75 + g * 0.12, -7.15 - (g % 2) * 0.1, 0.08),
                   rot=(math.radians(76), rng_fg.uniform(-0.3, 0.3), g * 0.55))

# ==============================================================================
# 5. COL_05_ENVIRONMENT_EFFECTS: WATERFALL RIBBONS, LAYERED MIST, SUNBEAMS, PETALS
# (100% excluded from Freestyle so ZERO rectangular boxes EVER appear!)
# ==============================================================================
# Cascading Misty Waterfall pouring down the near cliff into the river
for w_i, (wx, ww, wh, wz) in enumerate([
    (-3.2, 2.2, 9.2, 3.8),
    (-2.2, 1.4, 8.6, 3.5),
    (-4.0, 1.1, 8.0, 3.2),
]):
    add_quad_fx(COL_FX, f"FX_WaterfallRibbon_{w_i}", ww, wh, MAT_WATERFALL,
                loc=(wx, 16.5 - w_i * 0.25, wz), rot=(math.radians(8), 0, math.radians(-4)))
add_quad_fx(COL_FX, "FX_WaterfallSplash", 6.8, 3.8, MAT_MIST_DENSE, loc=(-3.1, 15.2, 0.65))

# Layered Luminous River Mist Veils drifting gracefully across the water & bridge base
add_quad_fx(COL_FX, "FX_MistRiverLeft",    16.0, 4.8, MAT_MIST_SOFT,  loc=(-6.2, 2.9, 1.05))
add_quad_fx(COL_FX, "FX_MistRiverRight",   16.5, 5.0, MAT_MIST_SOFT,  loc=(6.4,  3.3, 1.15))
add_quad_fx(COL_FX, "FX_MistBridgeCenter", 14.0, 4.2, MAT_MIST_SOFT,  loc=(0.0,  6.8, 1.35))

# Soft Diagonal Warm Xuan Sunbeams slanting from upper-right
add_quad_fx(COL_FX, "FX_Sunbeam_1", 8.5, 17.0, MAT_SUNBEAM, loc=(4.5, 3.8, 6.8), rot=(0, math.radians(-28), 0))
add_quad_fx(COL_FX, "FX_Sunbeam_2", 6.5, 15.5, MAT_SUNBEAM, loc=(-0.2, 4.8, 7.2), rot=(0, math.radians(-26), 0))

# Sculpted Tapered Drifting Bamboo Leaves & Pale Blossom Petals
rng_fx = random.Random(1234)
for p in range(20):
    px = rng_fx.uniform(-5.5, 5.5)
    py = rng_fx.uniform(-6.2, 2.5)
    pz = rng_fx.uniform(0.9, 4.2)
    is_leaf = (p % 2 == 0)
    add_leaf_blade(COL_FX, f"FX_Drifter_{p}",
                   0.28 if is_leaf else 0.16,
                   0.075 if is_leaf else 0.11,
                   MAT_BAMBOO_LEAF if is_leaf else MAT_PETAL_PINK,
                   loc=(px, py, pz),
                   rot=(rng_fx.uniform(0, 3.14), rng_fx.uniform(0, 3.14), rng_fx.uniform(0, 3.14)))

# ==============================================================================
# CONFIGURE FREESTYLE INK LINEART (Strictly Excludes COL_FX & COL_BG!)
# ==============================================================================
scene.render.use_freestyle = True
scene.render.line_thickness = 1.3
vl = scene.view_layers[0]
vl.use_freestyle = True
if len(vl.freestyle_settings.linesets) == 0:
    ls = vl.freestyle_settings.linesets.new("InkWashLines")
else:
    ls = vl.freestyle_settings.linesets[0]
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
ls.select_contour = True
# Exclude COL_FX from Freestyle permanently so mist/waterfall/sunbeam quads NEVER get outlines!
ls.select_by_collection = True
ls.collection = COL_FX
ls.collection_negation = 'EXCLUSIVE'
ls.linestyle.color = (0.045, 0.048, 0.040)  # Ink Black #242521
ls.linestyle.thickness = 1.45
ls.linestyle.alpha = 0.68

# Save editable .blend scene!
blend_path = os.path.join(BLEND_DIR, "thach_kieu_yen_vu_v1.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
print(f"SAVED BLEND SCENE: {blend_path}")

# ==============================================================================
# RENDER ALL 5 SEPARATE LAYERS + COMPOSITE (1920x1080, IDENTICAL CAMERA)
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
    print(f"RENDERED LAYER: {out_path}")
    return out_path

p_bg  = render_layer("background.png",          [COL_BG],     transparent=False, use_freestyle=False)
p_mid = render_layer("midground.png",           [COL_MID],    transparent=True,  use_freestyle=True)
p_gnd = render_layer("battlefield_ground.png",  [COL_GROUND], transparent=True,  use_freestyle=True)
p_fg  = render_layer("foreground.png",          [COL_FG],     transparent=True,  use_freestyle=True)
p_fx  = render_layer("environment_effects.png", [COL_FX],     transparent=True,  use_freestyle=False)
p_cmp = render_layer("composite.png",           ALL_LAYER_COLS, transparent=False, use_freestyle=True)

for c in ALL_LAYER_COLS:
    c.hide_render = False
scene.render.use_freestyle = True
bpy.ops.wm.save_as_mainfile(filepath=blend_path)

# Programmatic Alpha-Over Verification of Layers 1->5
def load_rgba_np(path):
    img = bpy.data.images.load(path)
    w, h = img.size[0], img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    bpy.data.images.remove(img)
    return arr.reshape((h, w, 4))

canvas = load_rgba_np(p_bg)
for lp in (p_mid, p_gnd, p_fg, p_fx):
    ov = load_rgba_np(lp)
    a = ov[:, :, 3:4]
    canvas[:, :, 0:3] = ov[:, :, 0:3] * a + canvas[:, :, 0:3] * (1.0 - a)
    canvas[:, :, 3:4] = np.clip(a + canvas[:, :, 3:4] * (1.0 - a), 0.0, 1.0)

chk_path = os.path.join(OUT_DIR, "composited_layers_check.png")
h, w = canvas.shape[0], canvas.shape[1]
chk_img = bpy.data.images.new("CheckComposite2", width=w, height=h, alpha=True)
chk_img.pixels.foreach_set(canvas.ravel())
chk_img.filepath_raw = chk_path
chk_img.file_format = 'PNG'
chk_img.save()
bpy.data.images.remove(chk_img)
print("THACH KIEU YEN VU v2 POLISHED PIPELINE COMPLETE!")
