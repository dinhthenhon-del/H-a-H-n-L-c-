"""NEW minimalist combat scenes. Old environments and game files stay read-only.

Generated paint is used as a fixed-camera backdrop and projected horizontal
floor; only these two environmental surfaces are needed for this 2.5D proof.
"""
import bpy, json, math, hashlib
import numpy as np
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'art_review/minimalist_battlefield_v1'
PRIOR=ROOT/'art_review/thach_kieu_yen_vu_v3_handpainted/manifest.json'
formation=json.loads(PRIOR.read_text(encoding='utf-8'))
W,H=1920,1080
variants={
 'A_xuan_paper':'A — Sân giấy tuyên tối giản',
 'B_side_architecture':'B — Sân đá, kiến trúc nhẹ hai bên',
 'C_wall_roof':'C — Sân cổ phong, tường và mái đình',
}
palette={'Warm Xuan Paper':'#E9E0CC','Aged Paper':'#C8B99B','Ink Black':'#242521',
         'Faded Ink':'#77766A','Cinnabar Red':'#A33A32','Mineral Green':'#607D77',
         'Mist Blue':'#8393A0','Muted Mineral Gold':'#B49A65'}

def lin(x):
    x=np.asarray(x,dtype=float)
    return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)

def mathn(nt,op,a,b=None):
    n=nt.nodes.new('ShaderNodeMath');n.operation=op
    for i,v in enumerate([a,b]):
        if v is None:continue
        if isinstance(v,(int,float)):n.inputs[i].default_value=v
        else:nt.links.new(v,n.inputs[i])
    return n.outputs[0]

def image_mat(name,path,alpha=False,grade=False):
    im=bpy.data.images.load(str(path),check_existing=True);im.alpha_mode='STRAIGHT'
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    t=nt.nodes.new('ShaderNodeTexImage');t.image=im;t.extension='EXTEND';t.interpolation='Linear'
    uv=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(uv.outputs['UV'],t.inputs[0])
    color=t.outputs['Color']
    grade_info=None
    if grade:
        iw,ih=im.size
        p=np.empty(iw*ih*4,dtype=np.float32);im.pixels.foreach_get(p)
        p=p.reshape(ih,iw,4)[::-1,:,:3]
        sky=p[int(.04*ih):int(.23*ih),int(.22*iw):int(.73*iw)].mean(axis=(0,1))
        floor=p[int(.59*ih):int(.94*ih),int(.22*iw):int(.80*iw)].mean(axis=(0,1))
        # Chromatic adaptation, not a fog/white-overlay wash: retain local contrast.
        sky_gain=np.clip(lin(np.array([233,224,204])/255)/lin(sky),.55,1.85)
        floor_gain=np.clip(lin(np.array([200,185,155])/255)/lin(floor),.55,1.85)
        sep=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(uv.outputs['UV'],sep.inputs[0])
        fac=mathn(nt,'DIVIDE',mathn(nt,'SUBTRACT',sep.outputs['Y'],.51),.19)
        fac=mathn(nt,'MINIMUM',mathn(nt,'MAXIMUM',fac,0),1)
        gain=nt.nodes.new('ShaderNodeMixRGB');nt.links.new(fac,gain.inputs[0])
        gain.inputs[1].default_value=(*floor_gain,1);gain.inputs[2].default_value=(*sky_gain,1)
        mult=nt.nodes.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1
        nt.links.new(color,mult.inputs[1]);nt.links.new(gain.outputs[0],mult.inputs[2])
        color=mult.outputs[0]
        grade_info={'source_sky_mean_srgb':sky.tolist(),'source_floor_mean_srgb':floor.tolist(),
                    'sky_linear_gain':sky_gain.tolist(),'floor_linear_gain':floor_gain.tolist(),
                    'fog_overlay':False}
    e=nt.nodes.new('ShaderNodeEmission');nt.links.new(color,e.inputs[0]);e.inputs[1].default_value=1
    o=nt.nodes.new('ShaderNodeOutputMaterial')
    if alpha:
        tr=nt.nodes.new('ShaderNodeBsdfTransparent');mix=nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(t.outputs['Alpha'],mix.inputs[0]);nt.links.new(tr.outputs[0],mix.inputs[1])
        nt.links.new(e.outputs[0],mix.inputs[2]);nt.links.new(mix.outputs[0],o.inputs[0])
        m.surface_render_method='DITHERED'
    else:nt.links.new(e.outputs[0],o.inputs[0])
    return m,im,grade_info

def shadow_mat(name,power,opacity):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    uv=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'],sep.inputs[0])
    x=mathn(nt,'MULTIPLY',mathn(nt,'SUBTRACT',sep.outputs[0],.5),2)
    y=mathn(nt,'MULTIPLY',mathn(nt,'SUBTRACT',sep.outputs[1],.5),2)
    r=mathn(nt,'ADD',mathn(nt,'MULTIPLY',x,x),mathn(nt,'MULTIPLY',y,y))
    a=mathn(nt,'MULTIPLY',mathn(nt,'POWER',mathn(nt,'MAXIMUM',mathn(nt,'SUBTRACT',1,r),0),power),opacity)
    tr=nt.nodes.new('ShaderNodeBsdfTransparent');e=nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value=(.035,.030,.022,1)
    mix=nt.nodes.new('ShaderNodeMixShader');nt.links.new(a,mix.inputs[0])
    nt.links.new(tr.outputs[0],mix.inputs[1]);nt.links.new(e.outputs[0],mix.inputs[2])
    o=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(mix.outputs[0],o.inputs[0])
    m.surface_render_method='DITHERED';return m

reports={}
for key,label in variants.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene;scene.name='NEW_MINIMAL_COMBAT_'+key
    scene.render.engine='BLENDER_EEVEE';scene.render.resolution_x=W;scene.render.resolution_y=H
    scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8'
    scene.render.image_settings.compression=35;scene.render.film_transparent=True
    scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
    scene.world=bpy.data.worlds.new('World_Minimal');scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=0
    def collection(name):
        c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
    env=collection('ENVIRONMENT_Only_Two_Necessary_Surfaces')
    chars=collection('LOCKED_Existing_2D_Formation')
    shadows=collection('Contact_And_Ambient_Shadows')
    camd=bpy.data.cameras.new('Camera_Formation_Locked');camd.lens=formation['camera']['lens_mm']
    camd.sensor_width=formation['camera']['sensor_width_mm'];camd.sensor_fit='HORIZONTAL'
    camd.clip_end=250
    cam=bpy.data.objects.new('Camera_Formation_Locked',camd);scene.collection.objects.link(cam)
    cam.location=formation['camera']['location'];cam.rotation_euler=formation['camera']['rotation_euler']
    scene.camera=cam;bpy.context.view_layer.update();cm=cam.matrix_world.copy()
    hw=camd.sensor_width/(2*camd.lens);hh=hw*H/W
    def screen(x,y,d):return cm@Vector(((2*x/W-1)*hw*d,(1-2*y/H)*hh*d,-d))
    def floorpoint(x,y):
        ray=screen(x,y,1)-cam.location
        return cam.location+ray*((.30-cam.location.z)/ray.z)
    def mesh(name,points,faces,uvs,material,col):
        me=bpy.data.meshes.new(name);me.from_pydata(points,[],faces);me.update()
        ob=bpy.data.objects.new(name,me);col.objects.link(ob);me.materials.append(material)
        uv=me.uv_layers.new(name='CameraProjectionUV')
        for p in me.polygons:
            for li in p.loop_indices:uv.data[li].uv=uvs[me.loops[li].vertex_index]
        return ob
    def card(name,box,d,mat,col,uv=(0,0,1,1)):
        x0,y0,x1,y1=box;u0,v0,u1,v1=uv
        return mesh(name,[screen(x0,y1,d),screen(x1,y1,d),screen(x1,y0,d),screen(x0,y0,d)],
          [(0,1,2,3)],[(u0,v0),(u1,v0),(u1,v1),(u0,v1)],mat,col)

    paint,paint_image,grade_info=image_mat('Mineral_Paint_Environment',OUT/'source'/(key+'.png'),grade=True)
    card('New_Minimal_Painted_Backdrop',(-4,-4,W+4,H+4),75,paint,env,
         uv=(-4/W,-4/H,1+4/W,1+4/H))
    points=[];uvs=[];faces=[];nx,ny=64,32
    for j in range(ny+1):
        y=510+(H+4-510)*j/ny
        for i in range(nx+1):
            x=-4+(W+8)*i/nx;points.append(floorpoint(x,y));uvs.append((x/W,1-y/H))
    for j in range(ny):
        for i in range(nx):
            k=j*(nx+1)+i;faces.append((k,k+1,k+nx+2,k+nx+1))
    mesh('Quiet_Horizontal_Combat_Floor_Z030',points,faces,uvs,paint,env)

    contact=shadow_mat('Contact_Umber_Soft',1.7,.50)
    ambient=shadow_mat('Ambient_Umber_Soft',2,.15)
    anchors=[];placement=[]
    for p in formation['characters']:
        name=p['name'];mat,im,_=image_mat('ORIGINAL_SPRITE_'+name,ROOT/p['source'],alpha=True)
        x0,top,x1,foot=p['bbox_px'];d=9-(p['foot_px'][1]-700)*.002
        card('LOCKED_'+name,(x0,top,x1,foot),d,mat,chars,
             uv=(1,0,0,1) if p['facing_left'] else (0,0,1,1))
        iw,ih=im.size;raw=np.empty(iw*ih*4,dtype=np.float32);im.pixels.foreach_get(raw)
        solid=raw.reshape(ih,iw,4)[:,:,3]>.6
        valid=np.where(solid.sum(axis=1)>max(3,iw*.006))[0];low=int(valid[0])
        fy=foot-low/ih*p['height_px'];_,xs=np.where(solid[low:min(ih,low+int(ih*.045))])
        u=float(np.mean(xs))/iw if len(xs) else .5
        if p['facing_left']:u=1-u
        fx=x0+(x1-x0)*u;rx=59 if name=='Tuong_The_Than' else 44
        card('Contact_'+name,(fx-rx,fy-10,fx+rx,fy+8),d+.07,contact,shadows)
        card('Ambient_'+name,(fx+8-rx*1.45,fy-17,fx+8+rx*1.45,fy+19),d+.085,ambient,shadows)
        anchors.append({'name':name,'visible_foot_px':[fx,fy]})
        placement.append({'name':name,'bbox_px':[x0,top,x1,foot],'facing_left':p['facing_left']})
    expected=[{'name':p['name'],'bbox_px':p['bbox_px'],'facing_left':p['facing_left']}
              for p in formation['characters']]
    assert placement==expected
    dest=OUT/key;dest.mkdir(exist_ok=True)
    def render(name,show_env=True,show_chars=True,show_shadows=True):
        env.hide_render=not show_env;chars.hide_render=not show_chars;shadows.hide_render=not show_shadows
        bpy.context.view_layer.update();scene.render.filepath=str(dest/name)
        bpy.ops.render.render(write_still=True,scene=scene.name)
        print('MINIMAL_OUTPUT',str(dest/name),flush=True)
    render('environment.png',show_chars=False,show_shadows=False)
    render('preview.png')
    if key=='A_xuan_paper':
        render('characters_only.png',show_env=False,show_shadows=False)
        render('contact_shadows_only.png',show_env=False,show_chars=False)
    env.hide_render=False;chars.hide_render=False;shadows.hide_render=False
    scene['status']='PENDING_USER_APPROVAL_NOT_IN_GAME'
    scene['new_independent_scene']=True
    scene['environment_geometry_count']=2
    scene['no_thach_kieu_scene_imported']=True
    scene['fixed_camera_2_5D']=True
    for scr in bpy.data.screens:
        for area in scr.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.shading.type='MATERIAL'
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/('minimal_battlefield_'+key+'.blend')))
    reports[key]={'label':label,'source_art_dimensions':list(paint_image.size),
       'environment_objects':2,'total_objects':len(scene.objects),'grade':grade_info,
       'formation':placement,'shadow_anchors':anchors}

result={'status':'awaiting_user_approval','game_integration':False,
 'art_direction':'Character-first minimalist 2.5D mineral ink-wash',
 'dimensions':[W,H],'palette':palette,'camera':formation['camera'],
 'characters':formation['characters'],'variants':reports,
 'preserved':'All previous scenes, sprites, gameplay, formation system and Battle HUD',
 'original_environment_art':'Built-in imagegen; prompts and untouched source paintings in source/',
 'blender_role':'New empty scenes, fixed perspective camera, projected horizontal floor, original sprite cards, contact and ambient shadows. Only two environmental surfaces per scene.',
 'no_fog_overlay':True,'no_character_repainting_or_recoloring':True,
 'limitation':'Fixed-camera 2.5D proof. Architecture is painted on the background, not modeled as free-camera 3D. No live HUD or skill animation integration at this stage.'}
(OUT/'manifest.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print('MINIMALIST_BATTLEFIELD_COMPLETE',flush=True)
