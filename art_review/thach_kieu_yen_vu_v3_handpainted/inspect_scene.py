import bpy, json
from pathlib import Path
p=Path('D:/CUNG ĐÌNH/art_review/thach_kieu_yen_vu_v3_handpainted')
bpy.ops.wm.open_mainfile(filepath='D:/CUNG ĐÌNH/blender_scenes/thach_kieu_yen_vu_v3.blend')
s=bpy.context.scene
print('SCENE',s.name,'objects',len(s.objects))
for c in s.collection.children:
 print('COLLECTION',c.name,len(c.all_objects))
print('CAMERA',s.camera.name,list(s.camera.location),list(s.camera.rotation_euler),s.camera.data.lens)
print('GEOMETRY',[o.name for o in s.objects if o.type=='MESH'][:70])
print('SPRITES')
for name in ['assets/combat/battle_linh_lung.png','assets/cropped/cutout_ba_trieu.png','assets/combat/battle_mac_huyen_tu.png']:
 im=bpy.data.images.load('D:/CUNG ĐÌNH/public/'+name)
 print(name,list(im.size),im.channels,im.alpha_mode)
