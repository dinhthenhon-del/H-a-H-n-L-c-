import bpy, os
import numpy as np

combat_dir = r"d:/CUNG ĐÌNH/public/assets/combat"
files_to_measure = [
    ("ba-trieu", r"d:/CUNG ĐÌNH/public/assets/cropped/cutout_ba_trieu.png"),
    ("linh-lung-quan-chua", r"d:/CUNG ĐÌNH/public/assets/combat/battle_linh_lung.png"),
    ("nguyen-du", r"d:/CUNG ĐÌNH/public/assets/cropped/cutout_nguyen_du.png"),
    ("tran-nhan-tong", r"d:/CUNG ĐÌNH/public/assets/cropped/cutout_tran_nhan_tong.png"),
    ("tuong-the-than", r"d:/CUNG ĐÌNH/public/assets/hoagioi/tuong_the_than.png"),
    ("dinh-bo-linh", r"d:/CUNG ĐÌNH/public/assets/cropped/cutout_dinh_bo_linh.png"),
    ("mac-huyen-tu", r"d:/CUNG ĐÌNH/public/assets/combat/battle_mac_huyen_tu.png"),
    ("ly-cong-uan", r"d:/CUNG ĐÌNH/public/assets/combat/battle_ly_cong_uan_side.png"),
    ("lan-ong", r"d:/CUNG ĐÌNH/public/assets/combat/battle_thien_su.png"),
]

print("=== SPRITE PROPORTIONS AUDIT ===")
for cid, fpath in files_to_measure:
    if not os.path.exists(fpath):
        print(f"MISSING: {cid} -> {fpath}")
        continue
    img = bpy.data.images.load(fpath)
    w, h = img.size[0], img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    arr = arr.reshape((h, w, 4))[::-1, :, :]
    vis = arr[:, :, 3] > 0.1
    ys, xs = np.where(vis)
    vis_w = int(xs.max() - xs.min()) if len(xs) else w
    vis_h = int(ys.max() - ys.min()) if len(ys) else h
    aspect = round(w / float(h), 3)
    vis_h_ratio = round(vis_h / float(h), 3)
    print(f"{cid:22s} | img={w}x{h} (aspect={aspect}) | vis={vis_w}x{vis_h} (h_fill={vis_h_ratio})")
    bpy.data.images.remove(img)

# Crop exact face portraits from actual 2D sprites so Timeline & Target HUD match 100%!
def crop_portrait(src_path, dst_path, cx_ratio, cy_ratio, box_h_ratio):
    img = bpy.data.images.load(src_path)
    w, h = img.size[0], img.size[1]
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    arr = arr.reshape((h, w, 4))[::-1, :, :].copy()

    side = int(h * box_h_ratio)
    cx = int(w * cx_ratio)
    cy = int(h * cy_ratio)
    x0 = max(0, cx - side // 2)
    y0 = max(0, cy - side // 2)
    x1 = min(w, x0 + side)
    y1 = min(h, y0 + side)
    crop = arr[y0:y1, x0:x1, :].copy()
    ch, cw = crop.shape[0], crop.shape[1]

    # Composite cleanly onto Warm Xuan Paper (#E9E0CC) so circular portrait icons look like ink medallions
    bg_r, bg_g, bg_b = 0.914, 0.878, 0.800
    a = crop[:, :, 3:4]
    crop[:, :, 0:1] = crop[:, :, 0:1] * a + bg_r * (1.0 - a)
    crop[:, :, 1:2] = crop[:, :, 1:2] * a + bg_g * (1.0 - a)
    crop[:, :, 2:3] = crop[:, :, 2:3] * a + bg_b * (1.0 - a)
    crop[:, :, 3] = 1.0

    out = bpy.data.images.new("TempPort", width=cw, height=ch, alpha=True)
    out.pixels.foreach_set(crop[::-1, :, :].ravel())
    out.filepath_raw = dst_path
    out.file_format = 'PNG'
    out.save()
    bpy.data.images.remove(img)
    bpy.data.images.remove(out)
    print(f"SAVED PORTRAIT: {dst_path} ({cw}x{ch})")

crop_portrait(r"d:/CUNG ĐÌNH/public/assets/combat/battle_linh_lung.png", os.path.join(combat_dir, "portrait_linh_lung.png"), 0.525, 0.22, 0.26)
crop_portrait(r"d:/CUNG ĐÌNH/public/assets/combat/battle_mac_huyen_tu.png", os.path.join(combat_dir, "portrait_mac_huyen_tu.png"), 0.555, 0.16, 0.24)
crop_portrait(r"d:/CUNG ĐÌNH/public/assets/combat/battle_thien_su.png", os.path.join(combat_dir, "portrait_thien_su.png"), 0.48, 0.16, 0.24)
crop_portrait(r"d:/CUNG ĐÌNH/public/assets/hoagioi/tuong_the_than.png", os.path.join(combat_dir, "portrait_tuong_the_than.png"), 0.50, 0.28, 0.44)
