"""Fixed-camera 2.5D painted environment. Never writes existing game assets.

Run: D:\\blender.exe --background --python tools/build_thach_kieu_yen_vu_v3_handpainted.py
The previous 3D scene remains an editable composition reference in this .blend.
Final imagery uses generated mineral-paint plates projected onto depth meshes,
an actual horizontal terrace, transparent edge art, and procedural atmosphere.
"""
import bpy
import math
import json
import random
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'art_review/thach_kieu_yen_vu_v3_handpainted'
SRC, REND, REVIEW = OUT / 'source', OUT / 'renders', OUT / 'review'
for p in (SRC, REND, REVIEW):
    p.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080
random.seed(241126)

bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender_scenes/thach_kieu_yen_vu_v3.blend'))
guide = bpy.context.scene
guide.name = 'REFERENCE_ONLY_Previous_3D_V3'
old_cam = guide.camera
scene = bpy.data.scenes.new('V3_HandPainted_APPROVAL_ONLY')
bpy.context.window.scene = scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.color_depth = '8'
scene.render.image_settings.compression = 35
scene.render.film_transparent = True
scene.render.use_freestyle = False
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.view_settings.exposure = 0
scene.view_settings.gamma = 1
scene.world = bpy.data.worlds.new('Paint_No_Relighting')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0

def col(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

shared = col('00_LOCKED_CAMERA')
bg = col('01_BACKGROUND_Valley_Paint')
mid = col('02_MIDGROUND_Architecture_Paint')
ground = col('03_BATTLEFIELD_GROUND_Projected_Terrace')
fg = col('04_FOREGROUND_Edge_Paint')
fx = col('05_ENVIRONMENT_EFFECTS_Procedural')
chars = col('REVIEW_ONLY_Current_2D_Characters')
camera = bpy.data.objects.new('LOCKED_33mm_1920x1080', old_cam.data.copy())
shared.objects.link(camera)
camera.matrix_world = old_cam.matrix_world.copy()
camera.data.sensor_fit = 'HORIZONTAL'
camera.data.clip_end = 500
scene.camera = camera
bpy.context.view_layer.update()
cm = camera.matrix_world.copy()
right = cm.to_3x3() @ Vector((1,0,0))
up = cm.to_3x3() @ Vector((0,1,0))
forward = cm.to_3x3() @ Vector((0,0,-1))
half_width = camera.data.sensor_width/(2*camera.data.lens)
half_height = half_width*H/W

def screen(x, y, d):
    return cm @ Vector(((x/W*2-1)*half_width*d, (1-y/H*2)*half_height*d, -d))

def ground_point(x, y):
    ray = screen(x,y,1)-camera.location
    d = (0.30-camera.location.z)/ray.z
    return camera.location + ray*d

def math_node(nt, op, a, b=None):
    n=nt.nodes.new('ShaderNodeMath'); n.operation=op
    for i,v in enumerate([a,b]):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: nt.links.new(v,n.inputs[i])
    return n.outputs[0]

def transparent_output(mat, color, alpha):
    nt=mat.node_tree
    e=nt.nodes.new('ShaderNodeEmission')
    if isinstance(color,tuple): e.inputs[0].default_value=color
    else: nt.links.new(color,e.inputs[0])
    e.inputs[1].default_value=1
    t=nt.nodes.new('ShaderNodeBsdfTransparent')
    mix=nt.nodes.new('ShaderNodeMixShader')
    if isinstance(alpha,(int,float)): mix.inputs[0].default_value=alpha
    else: nt.links.new(alpha,mix.inputs[0])
    nt.links.new(t.outputs[0],mix.inputs[1]);nt.links.new(e.outputs[0],mix.inputs[2])
    o=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(mix.outputs[0],o.inputs[0])
    mat.surface_render_method='DITHERED'
    return mat

def image_mat(name,path,opacity=1):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes.clear()
    nt=m.node_tree
    im=bpy.data.images.load(str(path),check_existing=True)
    im.alpha_mode='STRAIGHT'
    tex=nt.nodes.new('ShaderNodeTexImage');tex.image=im;tex.interpolation='Linear';tex.extension='CLIP'
    uv=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(uv.outputs['UV'],tex.inputs[0])
    a=tex.outputs['Alpha']
    if opacity!=1:a=math_node(nt,'MULTIPLY',a,opacity)
    transparent_output(m,tex.outputs['Color'],a)
    return m

def mesh_obj(name,verts,faces,uvs,material,collection):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);collection.objects.link(ob)
    uv=me.uv_layers.new(name='CameraProjectionUV')
    for p in me.polygons:
        for li in p.loop_indices:uv.data[li].uv=uvs[me.loops[li].vertex_index]
    me.materials.append(material)
    ob['fixed_camera_projection']=True
    return ob

def screen_grid(name,material,collection,depth,rect=(0,0,W,H),steps=(32,18),uvrect=None,terrain=False):
    x0,y0,x1,y1=rect; nx,ny=steps
    if uvrect is None:uvrect=rect
    u0,v0,u1,v1=uvrect
    verts=[];uvs=[];faces=[]
    for j in range(ny+1):
        sy=y0+(y1-y0)*j/ny
        for i in range(nx+1):
            sx=x0+(x1-x0)*i/nx
            d=depth(sx,sy) if callable(depth) else depth
            pt=ground_point(sx,sy) if terrain else screen(sx,sy,d)
            verts.append(pt)
            uvs.append(((u0+(u1-u0)*i/nx)/W,1-(v0+(v1-v0)*j/ny)/H))
    for j in range(ny):
        for i in range(nx):
            k=j*(nx+1)+i;faces.append((k,k+1,k+nx+2,k+nx+1))
    return mesh_obj(name,verts,faces,uvs,material,collection)

background_mat=image_mat('PAINT_Background_Valley',SRC/'background_paint.png')
screen_grid('Painted_Valley_Depth_Surface',background_mat,bg,
            lambda x,y:85+13*math.sin(x/W*5)+9*(1-y/H),steps=(64,36))
mid_mat=image_mat('PAINT_Architecture_With_Real_Alpha',SRC/'midground_paint.png')
screen_grid('Bridge_Pavilion_Pines_Projected_Relief',mid_mat,mid,
            lambda x,y:31+3*math.cos(x/W*7)+4*(1-y/H),steps=(128,72))

# Keep the paint's lower terrace and carved perimeter at their original screen
# coordinates. The courtyard itself is a real horizontal mesh in world space.
master=image_mat('PAINT_Handworked_Stone_Terrace',SRC/'paint_master.png')
screen_grid('Walkable_Terrace_Z030',master,ground,12,rect=(0,646,W,H),
            steps=(96,36),terrain=True)
# Skyline carefully follows lotus caps and carved balustrade; no rectangular band.
edge=[(0,590),(78,590),(83,574),(92,574),(99,557),(110,547),(121,552),
      (128,568),(139,574),(139,591),(428,591),(430,574),(437,563),
      (444,551),(453,560),(459,574),(463,591),(818,591),(820,573),
      (827,563),(834,550),(845,558),(851,573),(854,591),(1298,591),
      (1300,573),(1307,562),(1313,550),(1323,560),(1329,574),
      (1332,591),(1797,591),(1799,570),(1807,559),(1814,548),
      (1825,558),(1831,572),(1833,591),(1920,591)]
verts=[];uvs=[];faces=[]
for i,(x,y) in enumerate(edge):
    for sy in (y,646):
        verts.append(screen(x,sy,19.5));uvs.append((x/W,1-sy/H))
    if i:faces.append((2*i-2,2*i,2*i+1,2*i-1))
mesh_obj('Terrace_Carved_Railing_Painted_Profile',verts,faces,uvs,master,ground)

fore=image_mat('PAINT_Edge_Stone_Lantern_Ferns_Bamboo',SRC/'foreground_paint.png')
# Keep frame dressing strictly outside character safe region.
screen_grid('Left_Lantern_Moss_Ferns',fore,fg,5,rect=(0,865,210,H),
            uvrect=(0,800,330,H),steps=(18,16))
screen_grid('Right_Edge_Moss_Rock',fore,fg,5,rect=(1770,978,W,H),
            uvrect=(1710,970,W,H),steps=(16,8))
screen_grid('Top_Right_Bamboo',fore,fg,5,rect=(1720,0,W,188),
            uvrect=(1640,0,W,240),steps=(16,16))

def fog_mat(name,center,width,height,opacity):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    uv=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'],sp.inputs[0])
    x=math_node(nt,'DIVIDE',math_node(nt,'SUBTRACT',sp.outputs[0],center[0]),width)
    y=math_node(nt,'DIVIDE',math_node(nt,'SUBTRACT',sp.outputs[1],center[1]),height)
    r=math_node(nt,'ADD',math_node(nt,'MULTIPLY',x,x),math_node(nt,'MULTIPLY',y,y))
    shape=math_node(nt,'MAXIMUM',math_node(nt,'SUBTRACT',1,r),0)
    shape=math_node(nt,'MULTIPLY',shape,shape)
    noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=12
    noise.inputs['Detail'].default_value=4;noise.inputs['Roughness'].default_value=.68
    nt.links.new(uv.outputs['UV'],noise.inputs[0])
    a=math_node(nt,'MULTIPLY',math_node(nt,'MULTIPLY',shape,noise.outputs['Fac']),opacity)
    return transparent_output(m,(.64,.70,.69,1),a)

screen_grid('Drifting_Valley_Mist',fog_mat('Mist_BlueMineral_Soft',(.52,.51),.38,.07,.10),fx,7)
screen_grid('River_Front_Mist',fog_mat('Mist_WarmXuan_Soft',(.38,.43),.34,.045,.045),fx,6.5)

def flatmat(name,color,alpha=1):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes.clear()
    return transparent_output(m,(*color,1),alpha)

leafmat=flatmat('Floating_Leaf_Mineral_Olive',(.12,.17,.075),.68)
petalmat=flatmat('Floating_Petal_Faded_Cinnabar',(.55,.24,.17),.46)
for n in range(13):
    x=random.uniform(45,1875);y=random.uniform(140,650)
    if 440<x<1490 and y>530:continue
    length=random.uniform(4,8);wide=length*.35;ang=random.uniform(-2,2)
    pts=[(-length,0),(-length*.25,wide),(length,0),(-length*.1,-wide)]
    pts=[(x+a*math.cos(ang)-b*math.sin(ang),y+a*math.sin(ang)+b*math.cos(ang)) for a,b in pts]
    mesh_obj('Drifting_Leaf_%02d'%n,[screen(a,b,5.8) for a,b in pts],[(0,1,2,3)],
             [(0,0),(.3,1),(1,.5),(.3,0)],petalmat if n%4==0 else leafmat,fx)

# Current 2D character files are read verbatim. Their existing PNG alpha is used;
# no regeneration, repainting, new costumes, animation, or gameplay integration.
roster=[
 ('Nguyen_Du','cropped/cutout_nguyen_du.png',310,735,219,False),
 ('Linh_Lung','combat/battle_linh_lung.png',570,750,234,False),
 ('Trieu_Thi_Trinh','cropped/cutout_ba_trieu.png',500,975,265,False),
 ('Tran_Nhan_Tong','cropped/cutout_tran_nhan_tong.png',290,1002,247,False),
 ('Tuong_The_Than','hoagioi/tuong_the_than.png',790,885,220,False),
 ('Dinh_Bo_Linh','cropped/cutout_dinh_bo_linh.png',1120,765,235,True),
 ('Mac_Huyen_Tu','combat/battle_mac_huyen_tu.png',1280,970,250,True),
 ('Ly_Cong_Uan','combat/battle_ly_cong_uan_side.png',1510,742,226,True),
 ('Thien_Su','combat/battle_thien_su.png',1590,992,248,True),
]
placements=[]
for idx,(name,rel,x,foot,height,flip) in enumerate(roster):
    path=ROOT/'public/assets'/rel
    mat=image_mat('SPRITE_ORIGINAL_'+name,path)
    im=bpy.data.images.load(str(path),check_existing=True)
    width=height*im.size[0]/im.size[1]
    x0,x1=x-width/2,x+width/2;top=foot-height
    # Cards share camera projection; nearer rows take a slightly nearer depth.
    d=9-(foot-700)*.002
    uvrect=(W,0,0,H) if flip else (0,0,W,H)
    screen_grid('REVIEW_'+name,mat,chars,d,rect=(x0,top,x1,foot),steps=(1,1),uvrect=uvrect)
    shadow=fog_mat('Contact_Shadow_'+name,(.5,.5),.49,.49,.21)
    # Neutral warm shadow, below the feet. Small ellipse only, no pedestal.
    for no in shadow.node_tree.nodes:
        if no.type=='EMISSION':no.inputs[0].default_value=(.035,.032,.023,1)
    screen_grid('Contact_Shadow_'+name,shadow,chars,d+.09,
                rect=(x-46,foot-8,x+46,foot+11),steps=(1,1),uvrect=(0,0,W,H))
    placements.append({'name':name,'source':str(path.relative_to(ROOT)),
       'foot_px':[x,foot],'height_px':height,'facing_left':flip,'bbox_px':[x0,top,x1,foot]})

groups=[bg,mid,ground,fg,fx,chars]
def render(name,visible,dest=REND):
    for c in groups:c.hide_render=c not in visible
    scene.render.filepath=str(dest/name)
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True,scene=scene.name)
    print('V3_OUTPUT',scene.render.filepath,flush=True)

scene['approval_status']='PENDING_USER_APPROVAL_DO_NOT_INTEGRATE'
scene['art_pipeline']='AI-generated mineral-paint plates + Blender camera-projected 2.5D relief, horizontal terrace, procedural atmosphere; not a free-camera 3D rebuild.'
scene['reference_scene']=guide.name
scene['camera_locked']=True
scene['preview_safe_area_px']='250,650..1690,1010'
for filename,c in [('background.png',bg),('midground.png',mid),
                   ('battlefield_ground.png',ground),('foreground.png',fg),
                   ('environment_effects.png',fx)]:
    render(filename,[c])
render('composite_blender.png',[bg,mid,ground,fg,fx])
render('characters_only.png',[chars],REVIEW)
render('preview_with_characters_blender.png',[bg,mid,ground,chars,fg,fx],REVIEW)

for c in groups:c.hide_render=c==chars
chars.hide_viewport=True
for scr in bpy.data.screens:
    for area in scr.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.shading.type='MATERIAL'

manifest={
 'title':'Thạch Kiều Yên Vũ — V3 Hand-painted 2.5D',
 'status':'awaiting_user_approval', 'integrated_into_game':False,
 'canvas':{'width':W,'height':H,'origin':'top-left','x':'right','y':'down','alpha':'straight'},
 'camera':{'lens_mm':camera.data.lens,'location':list(camera.location),
           'rotation_euler':list(camera.rotation_euler),'sensor_width_mm':camera.data.sensor_width,
           'same_as_previous_v3':True},
 'layer_order':['background.png','midground.png','battlefield_ground.png',
                '[characters: preview only]','foreground.png','environment_effects.png'],
 'characters':placements,
 'pipeline':'Fixed-camera 2.5D painting projection. Prior 1644-object Blender scene retained as editable perspective/architecture reference. New painting generated with built-in imagegen. Art direction approval prototype, not arbitrary-angle reconstructed 3D.',
 'parallax':'Small screen-space offsets only; not validated for free camera movement.',
 'effects':'Independent procedural mist and sparse painted-color leaves. Distant atmospheric haze is also baked into valley paint.',
 'source_art_resolution':{n:list(bpy.data.images.load(str(SRC/n),check_existing=True).size)
   for n in ['paint_master.png','background_paint.png','midground_paint.png','foreground_paint.png']},
}
(OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'thach_kieu_yen_vu_v3_handpainted.blend'))
print('V3_HANDPAINTED_COMPLETE',flush=True)
