# HỌA HỒN LỤC – TÀI LIỆU TRUYỀN THỪA TOÀN DIỆN CHO CODEX (HANDOFF)

> **Ngày lập:** 24/11/2026  
> **Workspace:** `d:\CUNG ĐÌNH`  
> **Công nghệ:** React `18.3.1` + TypeScript `5.6.2` + Vite `6.0.5` + Tailwind CSS `3.4.17` + Framer Motion `11.15.0` + Lucide React  
> **Công cụ 3D/Render:** Blender `5.3.0` tại `D:\blender.exe`  
> **Trạng thái hiện tại:** Đã hoàn tất **Thạch Kiều Yên Vũ V3** (Blender 5.3.0, 5 lớp PNG `1920×1080` tách biệt) và đang **chờ người dùng duyệt bản V3 trước khi tích hợp vào `SemiManualCombatView.tsx` & hoàn thiện Battle HUD**.

---

## 1. ĐỊNH HƯỚNG MỸ THUẬT ĐÃ CHỐT (ART DIRECTION – KHÔNG ĐƯỢC LỆCH)

- **Phong cách duy nhất:** **THỦY MẶC MÀU KHOÁNG (Traditional Chinese Mineral Ink-Wash Painting / Sơn Thủy Màu Khoáng)**.
- **Ngôn ngữ thị giác bắt buộc:**
  - Giấy tuyên cổ (`#f2ede2`, `#ebe3d2`, có vân sợi giấy hữu cơ).
  - Mực tàu / mực tùng yên đậm nhạt tự nhiên (`#242521`, `#26221c`, nét biến thiên áp lực, không vẽ viền vector cứng đều).
  - Màu khoáng trầm, trong, chồng lớp: lam khói (azurite), lục khổng tước / rêu khoáng (malachite), chu sa cổ (muted cinnabar), vàng thổ / son cổ, đá cổ phong hóa.
  - Thư pháp, dấu triện đỏ chu sa, họa tiết cổ thủ công, bố cục có khoảng thở (không nhồi nhét chi tiết).
  - **CẤM:** 3D fantasy bóng bẩy, kim loại vàng phủ kín HUD, neon/glow game mobile đại trà, chibi, thay tranh nhân vật 2D bằng mô hình 3D phủ bộ lọc.
- **Chuẩn tham chiếu UI đã được duyệt:** `src/components/CharacterDetailView.tsx` (giấy tuyên, mực tàu, dấu triện, tỷ lệ khoảng trắng tinh tế).

---

## 2. CÁC QUY TẮC BẢO TỒN & GIỚI HẠN PHẠM VI (TUYỆT ĐỐI TUÂN THỦ)

1. **KHÔNG xây dựng lại game từ đầu** — nâng cấp trên kiến trúc React + Vite đang chạy tốt.
2. **TUYỆT ĐỐI KHÔNG chỉnh sửa các file/thư mục sau:**
   - `src/components/CharacterDetailView.tsx` (màn hình chi tiết nhân vật đã duyệt chuẩn)
   - `src/data/savedLayouts.json`
   - `public/video/custom/`
   - Logic gameplay / combat core (không đổi luật đánh, không phá cơ chế lượt/sát thương hiện có).
3. **KHÔNG xóa hoặc ghi đè các bản Blender/Asset cũ:**
   - Giữ nguyên V2: `blender_scenes/thach_kieu_yen_vu_v1.blend`, `tools/build_thach_kieu_yen_vu_blender.py`, `public/assets/environments/thach_kieu_yen_vu/*`.
   - Giữ nguyên `public/assets/hoagioi/*`.
4. **TẠM DỪNG TOÀN BỘ VIỆC ANIMATION / RIGGING NHÂN VẬT:**
   - Người dùng đã chỉ thị rõ ở Phase 3: tạm dừng toàn bộ animation nhân vật để **ưu tiên tuyệt đối cho Battlefield Environment (môi trường chiến trường) và Battle HUD (giao diện chiến đấu)**.
5. **Chưa tích hợp V3 vào code game cho tới khi người dùng duyệt bản render V3.**

---

## 3. HỆ THỐNG 4 PHE PHÁI & ĐỘI HÌNH ĐÃ CHỐT (PHASE 2)

Đã lưu đầy đủ trong `src/data/hoaHonLucFactions.ts`:

| Phe phái (Họa Phái) | Đại diện phe ta (người dùng đã chốt) | Ghi chú đặc biệt |
| :--- | :--- | :--- |
| **Mài Sắc** | **Triệu Thị Trinh** | Sát thương / công kích sắc bén |
| **Điêu Khắc** | **Linh Lung Quận Chúa** | Có cơ chế triệu hồi / liên kết **`01. Tượng Thế Thân`** (`public/assets/hoagioi/tuong_the_than.png`) |
| **Tơ Tằm** | **Nguyễn Du** | Khống chế / liên kết mượt mà |
| **Thảo Mộc** | **Trần Nhân Tông** | Trị liệu / hộ mệnh / sinh lực |

- Đội hình địch đối ứng 4 phe cũng đã được cấu hình trong `src/data/hoaHonLucFactions.ts` và `src/components/SemiManualCombatView.tsx`.

---

## 4. TỔNG HỢP NHỮNG GÌ ĐÃ HOÀN THÀNH

### Giai đoạn 1 — Audit Kiến Trúc (Đã hoàn thành & đã duyệt)
- Khảo sát toàn bộ cấu trúc React/Vite/Tailwind, hệ thống chiến đấu `SemiManualCombatView.tsx`, hệ thống nhân vật, asset và layout chuẩn `CharacterDetailView.tsx`.

### Giai đoạn 2 — Visual Prototype (Đã hoàn thành & đã duyệt)
- **`src/data/hoaHonLucFactions.ts`** *(mới)*: Hệ thống 4 Họa Phái (Mài Sắc, Điêu Khắc, Tơ Tằm, Thảo Mộc), bảng màu khoáng, con dấu triện, liên kết 4 tướng đại diện và Tượng Thế Thân.
- **`src/components/BattleCharacterPuppet.tsx`** *(mới)*: Bộ hiển thị nhân vật 2D Puppet giữ nguyên tranh gốc của nhân vật, chuẩn hóa tỷ lệ chiều cao & điểm neo chân trên sân chiến đấu.
- **`src/components/InkSkillVfxLayer.tsx`** *(mới)*: Hiệu ứng chiêu thức nét mực thủy mặc & màu khoáng theo 4 phe phái.
- **`src/components/SemiManualCombatView.tsx`** *(nâng cấp)*: Chuyển giao diện chiến đấu sang phong cách giấy tuyên – mực tàu – dấu triện, tích hợp `BattleCharacterPuppet` và `InkSkillVfxLayer`, giữ nguyên logic chiến đấu lõi.
- **`tools/render_hoagioi_prototype_blender.py`** *(mới)*: Render các prop prototype vào `public/assets/hoagioi/` (`ink_brush_ring.png`, `prop_pavilion_bridge.png`, `prop_stone_lantern.png`, `tuong_the_than.png`).

### Vòng Visual Polish Trước Phase 3 (Đã hoàn thành)
- Chuẩn hóa tỷ lệ cơ thể và độ tương phản giữa các nhân vật 2D trong trận đấu (chạy `tools/polish_sprites_audit.py`).
- Cắt và chuẩn hóa 4 chân dung khuôn mặt đồng bộ trong `public/assets/combat/`:
  - `portrait_linh_lung.png`
  - `portrait_mac_huyen_tu.png`
  - `portrait_thien_su.png`
  - `portrait_tuong_the_than.png`
- Tinh giản nhãn tên/trạng thái trên đầu nhân vật trong `SemiManualCombatView.tsx` để chống chồng chéo, phân biệt thông tin thường trực vs thông tin khi chọn nhân vật.
- Kiểm chứng build sạch: `npm run build` (`tsc -b && vite build`) pass 0 lỗi.

### Giai đoạn 3A — Môi Trường Chiến Trường "Thạch Kiều Yên Vũ" V2 (Blender 5.3.0 — Đã duyệt kiến trúc 5 lớp)
- Script: `tools/build_thach_kieu_yen_vu_blender.py`
- Scene: `blender_scenes/thach_kieu_yen_vu_v1.blend`
- Output (`1920×1080`): `public/assets/environments/thach_kieu_yen_vu/` gồm 5 layer + `composite.png` + `composited_layers_check.png`.
- **Phát hiện kỹ thuật quan trọng (đã giải quyết triệt để từ V2 sang V3):**
  - Blender Freestyle sẽ vẽ **khung hình chữ nhật đen** quanh các tấm quad trong suốt (sương mù, thác nước, tia sáng) nếu không loại trừ!
  - **Cách xử lý chuẩn:** Đặt toàn bộ mesh hiệu ứng trong suốt vào collection `COL_05_ENVIRONMENT_EFFECTS`, cấu hình Freestyle lineset với `ls.select_by_collection = True; ls.collection = COL_FX; ls.collection_negation = 'EXCLUSIVE'`, và tắt `use_freestyle` khi render `background.png` và `environment_effects.png`.

### Giai đoạn 3B — Tinh Chỉnh Mỹ Thuật "Thạch Kiều Yên Vũ" V3 (ĐÃ RENDER XONG — CHỜ NGƯỜI DÙNG DUYỆT)
- **Script:** `tools/build_thach_kieu_yen_vu_v3_blender.py`
- **Scene Blender 5.3.0 riêng:** `blender_scenes/thach_kieu_yen_vu_v3.blend`
- **Asset đã render chuẩn `1920×1080` đồng bộ camera (`33mm` tại `(0, -14.2, 4.55)` nhìn về `(0, 3.2, 2.15)`):**
  - `public/assets/environments/thach_kieu_yen_vu_v3/background.png` (Layer 1 — Trời giấy tuyên dệt vân sợi hữu cơ, trăng mờ, 3 tầng núi karst gồ ghề kiểu thuấn pháp tan sương thung lũng, sông tĩnh)
  - `public/assets/environments/thach_kieu_yen_vu_v3/midground.png` (Layer 2 RGBA — Cầu Thạch Kiều đẩy lùi sâu vào trung cảnh `Y = 8.6` với lan can con tiện, búp sen, vòm voussoir; đình bát giác mái ngói âm dương 3D + đao góc mái cong + cột gỗ chu sa cổ + lan can gỗ; cổ môn trái; bệ đá xây mạch đá cổ nằm ngang `MAT_MASONRY_WALL` phủ rêu mép nước; tùng cổ & rừng trúc)
  - `public/assets/environments/thach_kieu_yen_vu_v3/battlefield_ground.png` (Layer 3 RGBA — Sân đá cổ đẽo tay đa kích thước, cạnh lượn tự nhiên có độ mòn, 4 sắc khoáng: vàng cổ / phong hóa / xỉn / xanh celadon, vết nứt mảnh, khe đất rêu sâu và các khóm cỏ thủy mặc vươn lên ở viền sân; vùng trung tâm đứng quân thoáng sạch)
  - `public/assets/environments/thach_kieu_yen_vu_v3/foreground.png` (Layer 4 RGBA — Đèn đá lục giác cổ nhỏ gọn phát ánh sáng ấm ở góc dưới trái, cành trúc đôi mảnh vươn cao sát mép trên phải, đá rêu + cỏ góc dưới phải; hoàn toàn không che đội hình)
  - `public/assets/environments/thach_kieu_yen_vu_v3/environment_effects.png` (Layer 5 RGBA — Thác nước ẩn sương, dải mù sông, tia sáng ấm giấy tuyên, lá trúc & cánh hoa bay; 0 viền hộp chữ nhật)
  - `public/assets/environments/thach_kieu_yen_vu_v3/composited_layers_check.png` (Ảnh ghép 5 lớp alpha-over đúng thứ tự hiển thị trong game)
  - `public/assets/environments/thach_kieu_yen_vu_v3/composite.png` (Render tổng trực tiếp từ Blender)

---

## 5. HƯỚNG DẪN CHẠY LỆNH KỸ THUẬT TRÊN MÁY NÀY (WINDOWS)

### 1. Chạy Dev Server & Build Web Game
```powershell
cd "d:\CUNG ĐÌNH"
npm run dev       # Chạy tại http://localhost:5173/
npm run build     # Kiểm tra TypeScript + Vite production build (tsc -b && vite build)
```

### 2. Chạy Blender 5.3.0 Headless để Re-render V3 (nếu cần chỉnh sửa thêm)
> **Lưu ý:** Blender cài tại `D:\blender.exe` (phiên bản 5.3.0). Blender MCP (`127.0.0.1:9876`) mặc định chưa bật trong UI, nên chạy trực tiếp qua CLI headless là nhanh và ổn định nhất (~90–110 giây cho toàn bộ 7 file PNG `1920×1080`).

```powershell
& "D:\blender.exe" --background --python "d:\CUNG ĐÌNH\tools\build_thach_kieu_yen_vu_v3_blender.py"
```

### 3. Hiệu Chỉnh Tọa Độ Camera V3 (Tham chiếu nếu cần dời vật thể tiền cảnh)
- Camera: `lens = 33mm`, `location = (0.0, -14.2, 4.55)`, nhìn tới `(0.0, 3.2, 2.15)`.
- Ở độ sâu `Y = -5.20` (`d = 9.0m`): vùng nhìn thấy `X ∈ [-4.91, +4.91]`, `Z ∈ [0.55, 6.08]`.
- Ở độ sâu `Y = -6.20` (`d = 8.0m`): vùng nhìn thấy `X ∈ [-4.36, +4.36]`, `Z ∈ [0.99, 5.91]`.

---

## 6. LỘ TRÌNH TIẾP THEO CHO CODEX (NEXT STEPS)

### Bước 1 — Xác nhận bản V3 với người dùng
- Người dùng vừa nhận báo cáo xem trước V3 (`public/assets/environments/thach_kieu_yen_vu_v3/composited_layers_check.png` và 5 lớp tách biệt).
- Nếu người dùng muốn chỉnh sửa thêm chi tiết mỹ thuật nào trên V3 → sửa `tools/build_thach_kieu_yen_vu_v3_blender.py`, chạy lại Blender 5.3.0, kiểm tra trực quan từng PNG rồi xác nhận lại.
- Nếu người dùng **duyệt V3** → chuyển sang **Bước 2**.

### Bước 2 — Tích hợp 5 lớp Thạch Kiều Yên Vũ V3 + Parallax vào `SemiManualCombatView.tsx`
- Thay thế nền chiến trường hiện tại bằng cấu trúc 5 lớp `1920×1080` xếp chồng theo đúng chiều sâu (`z-index`) trong `src/components/SemiManualCombatView.tsx`:
  1. `background.png` (parallax nhẹ nhất, ví dụ `0.15x`)
  2. `midground.png` (parallax vừa `0.35x`)
  3. `battlefield_ground.png` (neo cố định cùng hệ tọa độ sân đứng của nhân vật)
  4. **Lớp Nhân Vật 2D + Tượng Thế Thân + Đường Liên Kết + InkSkillVfxLayer** (nằm GIỮA `battlefield_ground.png` và `foreground.png` để tạo chiều sâu không gian thật!)
  5. `foreground.png` (parallax ngược nhẹ `1.0x`, `pointer-events-none`, không che đơn vị và không chặn click)
  6. `environment_effects.png` (`pointer-events-none`, có thể thêm chuyển động trôi sương nhẹ bằng CSS animation/Framer Motion tinh tế)
- Kiểm tra tỷ lệ `aspect-[16/9]` / `object-cover` và vị trí chân đứng của 4 tướng phe ta + Tượng Thế Thân + 4 địch khớp hoàn hảo lên mặt sân đá `battlefield_ground.png` ở nhiều kích thước màn hình (`1920×1080`, `1440×900`, `1280×720`).

### Bước 3 — Hoàn thiện Battle HUD Phase 3 (Giấy Tuyên – Mực Tàu – Dấu Triện)
Theo yêu cầu Phase 3 của người dùng (ưu tiên tuyệt đối song song với Battlefield, **vẫn tạm dừng animation nhân vật**):
- **Turn Order Timeline** (thanh thứ tự hành động phong cách cuộn giấy tuyên + dấu triện).
- **Bảng thông tin nhân vật đang chọn:** Chân dung, tên thư pháp, nhãn Họa Phái (Mài Sắc / Điêu Khắc / Tơ Tằm / Thảo Mộc), thanh HP & Linh Lực.
- **Thẻ kỹ năng (Skill Cards):** Bố cục giấy tuyên + viền mực + dấu triện, rõ trạng thái khả dụng / hồi chiêu / tiêu hao Linh Lực.
- **Trạng thái tăng/giảm chỉ số (Buff/Debuff)**, **thông báo sát thương & hồi phục** phong cách thư pháp mực tàu / chu sa.
- **Khu vực chọn mục tiêu** trực quan trên sân đá, **nút xác nhận xuất chiêu**, **nút kết thúc lượt**, **nút tự động / tốc độ** đồng bộ hoàn toàn với `CharacterDetailView.tsx`.
- Giảm tối đa khung trang trí thừa, tránh chồng chéo chữ ở mọi độ phân giải.

### Bước 4 — Kiểm chứng Build & Visual QA
- Chạy `npm run build` đảm bảo 0 lỗi TypeScript/Vite.
- Kiểm tra trực quan màn hình chiến đấu thực tế trên trình duyệt tại `http://localhost:5173/`.

---

## 7. BẢN ĐỒ FILE QUAN TRỌNG TRONG WORKSPACE

| Đường dẫn | Vai trò |
| :--- | :--- |
| `src/components/SemiManualCombatView.tsx` | Màn hình chiến đấu chính (nơi sẽ tích hợp 5 lớp V3 & hoàn thiện Battle HUD) |
| `src/components/BattleCharacterPuppet.tsx` | Hiển thị nhân vật 2D chuẩn hóa tỷ lệ & điểm neo chân |
| `src/components/InkSkillVfxLayer.tsx` | Hiệu ứng chiêu thức thủy mặc 4 Họa Phái |
| `src/data/hoaHonLucFactions.ts` | Dữ liệu 4 Họa Phái, bảng màu khoáng, đội hình đại diện |
| `src/components/CharacterDetailView.tsx` | **[CHỈ ĐỌC – KHÔNG SỬA]** Chuẩn mỹ thuật UI đã duyệt |
| `tools/build_thach_kieu_yen_vu_v3_blender.py` | Script Blender 5.3.0 dựng & render toàn bộ cảnh V3 |
| `blender_scenes/thach_kieu_yen_vu_v3.blend` | File Blender 5.3.0 gốc của cảnh V3 |
| `public/assets/environments/thach_kieu_yen_vu_v3/` | Trọn bộ 5 lớp PNG `1920×1080` V3 + ảnh ghép kiểm chứng |
| `tools/build_thach_kieu_yen_vu_blender.py` | **[BẢO TỒN]** Script bản V2 |
| `blender_scenes/thach_kieu_yen_vu_v1.blend` | **[BẢO TỒN]** File Blender bản V2 |
| `public/assets/environments/thach_kieu_yen_vu/` | **[BẢO TỒN]** Bộ PNG bản V2 |
