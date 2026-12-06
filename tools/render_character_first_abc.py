"""A/B/C art-direction proof, with locked original sprites and camera.
No game assets or source scene are overwritten. Run with Blender --background.
"""
import bpy, json, math
import numpy as np
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'art_review/thach_kieu_yen_vu_v3_handpainted'
OUT=BASE/'character_first'
OUT.mkdir(exist_ok=True)
manifest=json.loads((BASE/'manifest.json').read_text(encoding='utf-8'))
bpy.ops.wm.open_mainfile(filepath=str(BASE/'thach_kieu_yen_vu_v3_handpainted.blend'))
scene=bpy.context.scene
scene.name='CHARACTER_FIRST_ABC_APPROVAL_ONLY'
camera=scene.camera
W,H=1920,1080
cm=camera.matrix_world.copy()
hw=camera.data.sensor_width/(2*camera.data.lens)
hh=hw*H/W
def screen(x,y,d):
    return cm@Vector(((2*x/W-1)*hw*d,(1-2*y/H)*hh*d,-d))

def mathn(nt,op,a,b=None):
    n=nt.nodes.new('ShaderNodeMath');n.operation=op
    for i,v in enumerate([a,b]):
        if v is None:continue
        if isinstance(v,(int,float)):n.inputs[i].default_value=v
        else:nt.links.new(v,n.inputs[i])
    return n.outputs[0]

def vec(nt,op,a,b=None,scale=None):
    n=nt.nodes.new('ShaderNodeVectorMath');n.operation=op
    for i,v in enumerate([a,b]):
        if v is None:continue
        if isinstance(v,tuple):n.inputs[i].default_value=v
        else:nt.links.new(v,n.inputs[i])
    if scale is not None:n.inputs[3].default_value=scale
    return n.outputs[0]

def mixcolor(nt,a,b,f):
    n=nt.nodes.new('ShaderNodeMixRGB');n.blend_type='MIX';n.inputs[0].default_value=f
    for i,v in enumerate([a,b],1):
        if isinstance(v,tuple):n.inputs[i].default_value=v
        else:nt.links.new(v,n.inputs[i])
    return n.outputs[0]

variants={
 'A_soft':{'label':'A · Dịu nhẹ','bg':(.78,.84,.10,1.2),'mid':(.86,.90,.045,.5),
           'ground':(.88,.90,.045,.45),'fg':(.83,.93,.025,.4)},
 'B_balanced':{'label':'B · Trung bình','bg':(.50,.65,.24,2.6),'mid':(.66,.75,.13,1.2),
               'ground':(.74,.74,.09,.85),'fg':(.73,.84,.05,.65)},
 'C_character_focus':{'label':'C · Ưu tiên nhân vật mạnh','bg':(.32,.48,.36,3.8),
                      'mid':(.46,.58,.23,1.9),'ground':(.60,.58,.15,1.3),
                      'fg':(.63,.75,.08,.9)},
}
material_layers={
 'PAINT_Background_Valley':'bg',
 'PAINT_Architecture_With_Real_Alpha':'mid',
 'PAINT_Handworked_Stone_Terrace':'ground',
 'PAINT_Edge_Stone_Lantern_Ferns_Bamboo':'fg',
}
grade_nodes={}
for matname,layer in material_layers.items():
    mat=bpy.data.materials[matname];nt=mat.node_tree
    texture=next(n for n in nt.nodes if n.type=='TEX_IMAGE')
    emit=next(n for n in nt.nodes if n.type=='EMISSION')
    mix=next(n for n in nt.nodes if n.type=='MIX_SHADER')
    uv=next(n for n in nt.nodes if n.type=='TEX_COORD')
    img=texture.image
    color=None;alpha=None;offsets=[]
    # Nine-tap Gaussian softening: actual layer detail is softened before grading.
    taps=[(-1,-1,1), (0,-1,2), (1,-1,1),(-1,0,2),(0,0,4),(1,0,2),
          (-1,1,1),(0,1,2),(1,1,1)]
    for dx,dy,weight in taps:
        offset=nt.nodes.new('ShaderNodeVectorMath');offset.operation='ADD'
        nt.links.new(uv.outputs['UV'],offset.inputs[0]);offsets.append((offset,dx,dy))
        tex=nt.nodes.new('ShaderNodeTexImage');tex.image=img;tex.interpolation='Linear'
        tex.extension='EXTEND' if layer=='bg' else 'CLIP'
        nt.links.new(offset.outputs[0],tex.inputs[0])
        c=vec(nt,'SCALE',tex.outputs['Color'],scale=weight/16)
        a=mathn(nt,'MULTIPLY',tex.outputs['Alpha'],weight/16)
        color=c if color is None else vec(nt,'ADD',color,c)
        alpha=a if alpha is None else mathn(nt,'ADD',alpha,a)
    hs=nt.nodes.new('ShaderNodeHueSaturation');hs.name='STYLE_Saturation'
    nt.links.new(color,hs.inputs['Color'])
    contrast=nt.nodes.new('ShaderNodeMixRGB');contrast.name='STYLE_ContrastCompression'
    contrast.inputs[1].default_value=(.39,.405,.37,1)
    nt.links.new(hs.outputs[0],contrast.inputs[2])
    haze=nt.nodes.new('ShaderNodeMixRGB');haze.name='STYLE_MineralAtmosphere'
    haze.inputs[2].default_value=(.58,.63,.60,1) if layer=='bg' else (.61,.585,.505,1)
    nt.links.new(contrast.outputs[0],haze.inputs[1])
    nt.links.new(haze.outputs[0],emit.inputs[0])
    if layer=='bg':
        for link in list(mix.inputs[0].links):nt.links.remove(link)
        mix.inputs[0].default_value=1
    else:nt.links.new(alpha,mix.inputs[0])
    grade_nodes[layer]=(hs,contrast,haze,offsets)

chars=bpy.data.collections['REVIEW_ONLY_Current_2D_Characters']
chars.hide_viewport=False
original_transforms={o.name:[list(row) for row in o.matrix_world]
                     for o in chars.objects if o.name.startswith('REVIEW_')}
for ob in list(chars.objects):
    if ob.name.startswith('Contact_Shadow_'):
        bpy.data.objects.remove(ob,do_unlink=True)

# One shared, very gentle ambient light temperature for all three previews.
# Original alpha, saturation, contours, aspect, transform, and source file persist.
for mat in bpy.data.materials:
    if not mat.name.startswith('SPRITE_ORIGINAL_'):continue
    nt=mat.node_tree
    emit=next(n for n in nt.nodes if n.type=='EMISSION')
    tex=next(n for n in nt.nodes if n.type=='TEX_IMAGE')
    tint=nt.nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY'
    tint.inputs[0].default_value=.32;tint.inputs[2].default_value=(.98,.965,.94,1)
    nt.links.new(tex.outputs['Color'],tint.inputs[1]);nt.links.new(tint.outputs[0],emit.inputs[0])

shadow_col=bpy.data.collections.new('REVIEW_Contact_And_Ambient_Shadows')
scene.collection.children.link(shadow_col)
def shadow_material(name,power,opacity):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    uv=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'],sep.inputs[0])
    x=mathn(nt,'MULTIPLY',mathn(nt,'SUBTRACT',sep.outputs[0],.5),2)
    y=mathn(nt,'MULTIPLY',mathn(nt,'SUBTRACT',sep.outputs[1],.5),2)
    r=mathn(nt,'ADD',mathn(nt,'MULTIPLY',x,x),mathn(nt,'MULTIPLY',y,y))
    a=mathn(nt,'MAXIMUM',mathn(nt,'SUBTRACT',1,r),0)
    a=mathn(nt,'MULTIPLY',mathn(nt,'POWER',a,power),opacity)
    trans=nt.nodes.new('ShaderNodeBsdfTransparent')
    e=nt.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(.034,.030,.024,1)
    mx=nt.nodes.new('ShaderNodeMixShader');nt.links.new(a,mx.inputs[0])
    nt.links.new(trans.outputs[0],mx.inputs[1]);nt.links.new(e.outputs[0],mx.inputs[2])
    out=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(mx.outputs[0],out.inputs[0])
    m.surface_render_method='DITHERED'
    return m

contact=shadow_material('Contact_Warm_Umber_Soft',1.6,.48)
ambient=shadow_material('Ambient_Warm_Umber_Broad',2,.16)
def shadow_card(name,x,y,rx,ry,d,material):
    pts=[(x-rx,y+ry),(x+rx,y+ry),(x+rx,y-ry),(x-rx,y-ry)]
    me=bpy.data.meshes.new(name);me.from_pydata([screen(a,b,d) for a,b in pts],[],[(0,1,2,3)])
    uv=me.uv_layers.new(name='UV')
    for i,co in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=co
    ob=bpy.data.objects.new(name,me);shadow_col.objects.link(ob);me.materials.append(material)

anchor_report=[]
for p in manifest['characters']:
    im=bpy.data.images.load(str(ROOT/p['source']),check_existing=True)
    iw,ih=im.size
    pix=np.empty(iw*ih*4,dtype=np.float32);im.pixels.foreach_get(pix)
    arr=pix.reshape(ih,iw,4)
    solid=arr[:,:,3]>.60
    valid=np.where(solid.sum(axis=1)>max(3,iw*.006))[0]
    low=int(valid[0]);foot_y=p['foot_px'][1]-low/ih*p['height_px']
    ys,xs=np.where(solid[low:min(ih,low+int(ih*.045))])
    u=float(np.mean(xs))/iw if len(xs) else .5
    if p['facing_left']:u=1-u
    x0,_,x1,_=p['bbox_px'];foot_x=x0+(x1-x0)*u
    d=9-(p['foot_px'][1]-700)*.002+.07
    rx=44 if p['name']!='Tuong_The_Than' else 59
    shadow_card('Contact_'+p['name'],foot_x,foot_y-1,rx,9,d,contact)
    shadow_card('Ambient_'+p['name'],foot_x+8,foot_y+1,rx*1.45,18,d+.015,ambient)
    anchor_report.append({'name':p['name'],'visible_foot_px':[foot_x,foot_y],
                          'original_bbox_unchanged':True})

bg=bpy.data.collections['01_BACKGROUND_Valley_Paint']
# Overscan only the perimeter vertices. Preserve every interior UV/pixel and
# extend edge texels so Gaussian sampling cannot create transparent canvas edges.
inverse=cm.inverted()
for ob in bg.objects:
    if ob.type!='MESH':continue
    for v in ob.data.vertices:
        q=inverse@v.co;depth=-q.z
        x=(q.x/(hw*depth)+1)*W/2;y=(1-q.y/(hh*depth))*H/2
        if abs(x)<.2:q.x-=8/W*hw*depth
        if abs(x-W)<.2:q.x+=8/W*hw*depth
        if abs(y)<.2:q.y+=8/H*hh*depth
        if abs(y-H)<.2:q.y-=8/H*hh*depth
        v.co=cm@q
    for loop in ob.data.uv_layers.active.data:
        u,v=loop.uv
        if u<.0001:u=-4/W
        if u>.9999:u=1+4/W
        if v<.0001:v=-4/H
        if v>.9999:v=1+4/H
        loop.uv=(u,v)
    ob.data.update()
mid=bpy.data.collections['02_MIDGROUND_Architecture_Paint']
ground=bpy.data.collections['03_BATTLEFIELD_GROUND_Projected_Terrace']
fg=bpy.data.collections['04_FOREGROUND_Edge_Paint']
fx=bpy.data.collections['05_ENVIRONMENT_EFFECTS_Procedural']
groups=[bg,mid,ground,fg,fx,chars,shadow_col]
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.render.film_transparent=True

def render(path,visible):
    for c in groups:c.hide_render=c not in visible
    bpy.context.view_layer.update()
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True,scene=scene.name)
    print('ABC_OUTPUT',str(path),flush=True)

for key,settings in variants.items():
    dest=OUT/key;dest.mkdir(exist_ok=True)
    for layer,(hs,contrast,haze,offsets) in grade_nodes.items():
        sat,con,fog,blur=settings[layer]
        hs.inputs['Saturation'].default_value=sat
        contrast.inputs[0].default_value=con
        haze.inputs[0].default_value=fog
        for offset,dx,dy in offsets:offset.inputs[1].default_value=(dx*blur/W,dy*blur/H,0)
    for name,c in [('background',bg),('midground',mid),('battlefield_ground',ground),
                   ('foreground',fg),('environment_effects',fx)]:
        render(dest/(name+'.png'),[c])
    render(dest/'composite.png',[bg,mid,ground,fg,fx])
    render(dest/'preview_with_characters.png',groups)
    if key=='B_balanced':
        for c in groups:c.hide_render=False
        scene['active_look']=key
        scene['status']='PROPOSAL_ONLY_PENDING_USER_APPROVAL'
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'character_first_B.blend'))

render(OUT/'characters_lighting_only.png',[chars])
render(OUT/'contact_shadows_only.png',[shadow_col])
current={o.name:[list(row) for row in o.matrix_world]
         for o in chars.objects if o.name.startswith('REVIEW_')}
assert original_transforms==current,'Character transforms changed unexpectedly'
report={'status':'awaiting_user_approval','game_integration':False,
 'variants':variants,'dimensions':[W,H],'camera':manifest['camera'],
 'character_count':len(manifest['characters']),
 'sprite_source_files_and_designs':'unchanged',
 'character_size_position_aspect_facing':'identical to preceding preview; verified transforms',
 'character_light':'shared 32% mix of multiply tint RGB=(.98,.965,.94); no saturation change',
 'contact_shadow_anchors':anchor_report,
 'notes':'Distant haze within background paint remains baked; separate live mist layer is included. No automatic perception claim: visual preference requires user review.'}
(OUT/'comparison_manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print('CHARACTER_FIRST_ABC_COMPLETE',flush=True)
