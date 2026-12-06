"""Render comparison sheets, using exact finished preview PNGs as textures."""
import bpy, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'art_review/thach_kieu_yen_vu_v3_handpainted'
OUT=BASE/'character_first'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE'
s.render.resolution_x=1920;s.render.resolution_y=1080;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
s.view_settings.view_transform='Standard';s.view_settings.look='None'
s.world=bpy.data.worlds.new('ReviewWorld');s.world.color=(.01,.01,.01)
camd=bpy.data.cameras.new('Review_Orthographic');camd.type='ORTHO';camd.ortho_scale=1920
cam=bpy.data.objects.new('ReviewCamera',camd);s.collection.objects.link(cam)
cam.location=(960,540,10);s.camera=cam
font=bpy.data.fonts.load('C:/Windows/Fonts/segoeui.ttf')
bold=bpy.data.fonts.load('C:/Windows/Fonts/segoeuib.ttf')

def material(color=None,image=None):
    m=bpy.data.materials.new('ReviewMat');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    e=nt.nodes.new('ShaderNodeEmission')
    if image:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(image),check_existing=True)
        nt.links.new(t.outputs['Color'],e.inputs[0])
    else:e.inputs[0].default_value=(*color,1)
    o=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],o.inputs[0])
    return m

def rect(x,y,w,h,mat,z=0,uv=(0,0,1,1)):
    me=bpy.data.meshes.new('ReviewQuad')
    me.from_pydata([(x,1080-y-h,z),(x+w,1080-y-h,z),(x+w,1080-y,z),(x,1080-y,z)],[],[(0,1,2,3)])
    layer=me.uv_layers.new(name='UV');u0,v0,u1,v1=uv
    for i,p in enumerate([(u0,v0),(u1,v0),(u1,v1),(u0,v1)]):layer.data[i].uv=p
    ob=bpy.data.objects.new('ReviewQuad',me);s.collection.objects.link(ob);me.materials.append(mat)

def text(body,x,y,size,color=(.055,.065,.06),strong=False):
    cu=bpy.data.curves.new('ReviewLabel','FONT');cu.body=body;cu.font=bold if strong else font
    cu.size=size;cu.space_character=1.04
    ob=bpy.data.objects.new('ReviewLabel',cu);s.collection.objects.link(ob)
    ob.location=(x,1080-y,1);cu.materials.append(material(color=color))

paper=material(color=(.84,.818,.75));ink=material(color=(.08,.12,.105))
rect(0,0,1920,1080,paper)
text('HỌA HỒN LỤC  /  THẠCH KIỀU YÊN VŨ',48,52,20,(.21,.25,.22),True)
text('Nhân vật là trọng tâm',48,111,46,strong=True)
text('Cùng camera · cùng 9 sprite · cùng tỷ lệ và vị trí · chỉ thay mức xử lý môi trường',48,148,22)
variants=[('A_soft','A  /  Dịu nhẹ','Giữ nhiều sắc độ và chi tiết cảnh quan.'),
          ('B_balanced','B  /  Trung bình','Cân bằng cảnh quan và độ rõ nhân vật.'),
          ('C_character_focus','C  /  Tương phản thấp','Đẩy cảnh lùi xa, ưu tiên silhouette.')]
for i,(key,title,desc) in enumerate(variants):
    x=48+i*624
    text(title,x,196,27,strong=True)
    im=material(image=OUT/key/'preview_with_characters.png')
    rect(x,216,576,324,im,z=.5)
    text(desc,x,575,19)
    text('CHI TIẾT NHÂN VẬT & BÓNG TIẾP XÚC',x,618,16,(.22,.26,.23),True)
    # Identical crop, aspect ratio preserved: 840x472.5 source pixels.
    rect(x,636,576,324,im,z=.5,uv=(170/1920,1-1012.5/1080,1010/1920,1-540/1080))
text('CHỜ DUYỆT  •  Chưa tích hợp game  •  Scene V3, sprite, gameplay và Battle HUD được bảo toàn.',48,1020,21)
text('Mỗi preview gốc: 1920 × 1080. Các mức A/B/C được xuất đủ 5 lớp môi trường riêng.',48,1054,17,(.23,.27,.24))
s.render.filepath=str(OUT/'ABC_comparison.png');bpy.ops.render.render(write_still=True)

# Also keep an honest before/after proof for the initial V2 redesign request.
for ob in list(s.objects):
    if ob!=cam:bpy.data.objects.remove(ob,do_unlink=True)
rect(0,0,1920,1080,paper)
text('HỌA HỒN LỤC / KIỂM TRA HƯỚNG MỸ THUẬT',48,60,24,strong=True)
text('Từ V2 sang V3 hand-painted',48,127,44,strong=True)
text('V2 · bản cũ giữ nguyên',48,214,29,strong=True)
text('V3 · phương án B đang chờ duyệt',1008,214,29,strong=True)
rect(48,245,864,486,material(image=ROOT/'public/assets/environments/thach_kieu_yen_vu/composite.png'),z=.5)
rect(1008,245,864,486,material(image=OUT/'B_balanced/composite.png'),z=.5)
text('Khối đơn giản, nét đều, ít chiều sâu vật liệu.',48,782,23)
text('Tranh khoáng, chi tiết kiến trúc, cảnh lùi theo chiều sâu.',1008,782,23)
text('Bản B giữ nền đá tự nhiên nhưng giảm tương phản để phục vụ đội hình.',48,886,27)
text('Prototype 2.5D dùng tranh chiếu qua camera Blender cố định; chưa phải cảnh 3D tự do xoay góc nhìn.',48,933,22)
text('Chưa tích hợp game. V2 và các scene V3 trước đó không bị ghi đè.',48,1010,24,strong=True)
s.render.filepath=str(OUT/'V2_vs_V3_B.png');bpy.ops.render.render(write_still=True)
print('REVIEW_BOARDS_COMPLETE',flush=True)
