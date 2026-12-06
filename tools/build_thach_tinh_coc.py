import bpy, json, math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'art_review/thach_tinh_coc_v1'
DEST=ROOT/'public/assets/environments/thach_tinh_coc_v1'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.name='ThachTinhCoc_Fixed40deg'
s.render.engine='BLENDER_EEVEE';s.render.resolution_x=1920;s.render.resolution_y=1080
s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard';s.view_settings.look='None'
c=bpy.data.cameras.new('Camera_40_6_degrees');c.lens=35;c.sensor_width=36;c.sensor_fit='HORIZONTAL';c.clip_end=400
cam=bpy.data.objects.new('Fixed_Camera',c);s.collection.objects.link(cam)
cam.location=(0,-18,18);cam.rotation_euler=(Vector((0,3,0))-cam.location).to_track_quat('-Z','Y').to_euler()
s.camera=cam;bpy.context.view_layer.update();cm=cam.matrix_world.copy();hw=36/70;hh=hw*1080/1920
def screen(x,y,d):return cm@Vector(((x/100*2-1)*hw*d,(1-y/100*2)*hh*d,-d))
def ground(x,y):
 ray=screen(x,y,1)-cam.location
 return cam.location+ray*(-cam.location.z/ray.z)
image=bpy.data.images.load(str(OUT/'source/terrain_paint.png'))
m=bpy.data.materials.new('HandPainted_Mineral_Stone');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
t=nt.nodes.new('ShaderNodeTexImage');t.image=image;t.extension='EXTEND'
e=nt.nodes.new('ShaderNodeEmission');nt.links.new(t.outputs['Color'],e.inputs[0])
o=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],o.inputs[0])
def mesh(name,verts,faces,uvs):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();uv=me.uv_layers.new()
 for p in me.polygons:
  for li in p.loop_indices:uv.data[li].uv=uvs[me.loops[li].vertex_index]
 ob=bpy.data.objects.new(name,me);s.collection.objects.link(ob);me.materials.append(m);return ob
mesh('Distant_Crystal_Valley_Matte',[screen(x,y,110) for x,y in [(-1,101),(101,101),(101,-1),(-1,-1)]],[(0,1,2,3)],[(-.01,-.01),(1.01,-.01),(1.01,1.01),(-.01,1.01)])
verts=[];uvs=[];faces=[];nx,ny=80,64
for j in range(ny+1):
 y=17+84*j/ny
 for i in range(nx+1):
  x=-1+102*i/nx;verts.append(ground(x,y));uvs.append((x/100,1-y/100))
for j in range(ny):
 for i in range(nx):
  k=j*(nx+1)+i;faces.append((k,k+1,k+nx+2,k+nx+1))
floor=mesh('Continuous_Walkable_Stone_Z0',verts,faces,uvs)
solid=floor.modifiers.new('Stone_Thickness','SOLIDIFY');solid.thickness=.35
specs=[('P1','front',41,60,1.02),('P2','front',62,60,1.02),
 ('P3','back',25,77,1.10),('P4','back',42,77,1.10),('P5','back',60,77,1.10),('P6','back',77,77,1.10),
 ('E1','front',42,43,.88),('E2','front',62,43,.88),
 ('E3','back',29,28,.79),('E4','back',43,28,.79),('E5','back',58,28,.79),('E6','back',72,28,.79)]
slots=[]
for id,row,x,y,scale in specs:
 p=ground(x,y);ob=bpy.data.objects.new('ANCHOR_'+id,None);s.collection.objects.link(ob);ob.location=p;ob.empty_display_type='CIRCLE';ob.empty_display_size=.5
 projected=world_to_camera_view(s,cam,p)
 assert abs(projected.x*100-x)<.001 and abs((1-projected.y)*100-y)<.001
 slots.append({'id':id,'row':row,'side':'player' if id[0]=='P' else 'enemy','groundAnchor':{'x':x,'y':y,'world':list(p)},'characterScale':scale,'facing':'back' if id[0]=='P' else 'front','shadow':{'width':.55,'opacity':.23}})
data={'camera':{'location':list(cam.location),'target':[0,3,0],'angleToGround':math.degrees(math.atan2(18,21)),'lens':35,'canvas':[1920,1080]},'positions':slots}
(ROOT/'src/data/thachTinhCocAnchors.json').write_text(json.dumps(data,indent=2),encoding='utf-8')
(OUT/'anchors.json').write_text(json.dumps(data,indent=2),encoding='utf-8')
s.render.filepath=str(DEST/'background.png');bpy.ops.render.render(write_still=True)
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'thach_tinh_coc_v1.blend'))
print('THACH_TINH_COC_READY',len(slots),'anchors')
