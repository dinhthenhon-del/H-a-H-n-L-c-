import bpy,numpy as np
from pathlib import Path
root=Path('D:/CUNG ĐÌNH/public/assets')
for rel in ['cropped/cutout_ba_trieu.png','combat/battle_linh_lung.png','cropped/cutout_nguyen_du.png','cropped/cutout_tran_nhan_tong.png','hoagioi/tuong_the_than.png','cropped/cutout_dinh_bo_linh.png','combat/battle_mac_huyen_tu.png','combat/battle_ly_cong_uan_side.png','combat/battle_thien_su.png']:
 im=bpy.data.images.load(str(root/rel));w,h=im.size
 a=np.array(im.pixels[:],dtype=np.float32).reshape(h,w,4)
 print(rel, w,h,'alpha transparent',float(np.mean(a[:,:,3]<.01)),'corners',a[0,0].tolist(),a[-1,-1].tolist())
