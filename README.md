# HỌA HỒN LỤC – Turn-Based Tactical RPG

Dự án game nhập vai chiến thuật theo lượt (**Turn-Based Tactical RPG**), phát triển theo định hướng mỹ thuật **Thủy Mặc Màu Khoáng (Traditional Chinese Mineral Ink-Wash Painting)**, kết hợp **React + TypeScript + Vite + Electron (PC tải về)** và **Blender 5.3.0** cho nền chiến trường đa lớp `1920×1080`.

> **Tài liệu truyền thừa chi tiết nhất:** Xem [`HANDOFF_FOR_CODEX.md`](./HANDOFF_FOR_CODEX.md) để nắm đầy đủ lịch sử từng phase, thông số Blender, hệ thống 4 Họa Phái và lộ trình công việc tiếp theo.

---

## 1. Công nghệ & Lệnh chạy

- **Frontend:** React `18.3.1`, TypeScript `5.6.2`, Vite `6.0.5`, Tailwind CSS `3.4.17`, Framer Motion `11.15.0`, Lucide React
- **Desktop PC (`.exe` tải về):** Electron `45.6.1` + `electron-builder` (giao thức nội bộ `hoahonluc://game/`, lưu tiến trình xuống `%APPDATA%` + `localStorage`)
- **Môi trường 3D/Render:** Blender `5.3.0` (`tools/build_thach_kieu_yen_vu_v3_blender.py`)

```powershell
# Cài dependencies
npm install

# Chạy bản Web dev (http://localhost:5173)
npm run dev

# Chạy cửa sổ Desktop Electron chế độ dev
npm run desktop:dev

# Đóng gói bản PC Windows tải về (ra release/win-unpacked/Hoa Hon Luc.exe & .zip)
npm run desktop:build
```

---

## 2. Cấu trúc thư mục chính

- `src/App.tsx` — Điều hướng 4 màn hình chính (`explore` Sảnh Khám Phá 2.5D / bản đồ bên trong, `squad`, `detail`, `combat`), tích hợp auto-save tiến trình & cầu nối Desktop.
- `src/components/ExplorationMapView.tsx` — Giao diện bản đồ 2.5D bên trong game (di chuyển, NPC, nhiệm vụ, tin đồn).
- `src/components/SemiManualCombatView.tsx` — Màn hình chiến đấu theo lượt (nơi sẽ tích hợp 5 lớp nền V3 parallax & hoàn thiện Battle HUD).
- `src/components/BattleCharacterPuppet.tsx` — Hiển thị nhân vật 2D Puppet chuẩn hóa tỷ lệ & điểm neo chân.
- `src/components/InkSkillVfxLayer.tsx` — Hiệu ứng chiêu thức nét mực thủy mặc & màu khoáng 4 Họa Phái.
- `src/data/hoaHonLucFactions.ts` — 4 Họa Phái (`Mài Sắc`: Triệu Thị Trinh, `Điêu Khắc`: Linh Lung Quận Chúa + `01. Tượng Thế Thân`, `Tơ Tằm`: Nguyễn Du, `Thảo Mộc`: Trần Nhân Tông).
- `src/components/CharacterDetailView.tsx` — **[CHỈ ĐỌC – KHÔNG SỬA]** Chuẩn giao diện giấy tuyên, mực tàu, dấu triện đã được duyệt.
- `electron/` — Mã nguồn bọc Desktop (`main.cjs`, `preload.cjs`, `dev-runner.cjs`, `icon.ico`).
- `tools/` — Script Blender 5.3.0 (`build_thach_kieu_yen_vu_v3_blender.py` tạo 5 lớp `1920×1080` V3 trong `public/assets/environments/thach_kieu_yen_vu_v3/`).

---

## 3. Trạng thái hiện tại & Quy tắc bảo tồn

### Đã hoàn thành
1. **Phase 1 & Phase 2:** Chốt Art Direction Thủy Mặc Màu Khoáng, xây 4 Họa Phái, 2D Puppet, Ink VFX, Visual Polish và pass `npm run build`.
2. **Blender Thạch Kiều Yên Vũ V3:** Render xong bộ 5 lớp PNG `1920×1080` tách biệt (`background`, `midground`, `battlefield_ground`, `foreground`, `environment_effects`) + ảnh ghép kiểm chứng (`composited_layers_check.png`).
3. **Chuyển đổi sang Game PC tải về (Electron):** Đã cấu hình xong `electron/`, hỗ trợ chạy fullscreen (`F11`), lưu save JSON vào `%APPDATA%`, và đóng gói thành công `Hoa Hon Luc.exe` + gói `.zip` trong `release/`.

### Quy tắc tuyệt đối không vi phạm
- **KHÔNG sửa:** `src/components/CharacterDetailView.tsx`, `src/data/savedLayouts.json`, thư mục `public/assets/environments/thach_kieu_yen_vu/` (V2 gốc).
- **TẠM DỪNG:** Toàn bộ việc animation/rigging nhân vật cho đến khi xong Battlefield Environment & Battle HUD Phase 3.
- **Việc tiếp theo:** Duyệt bản V3 (`public/assets/environments/thach_kieu_yen_vu_v3/composited_layers_check.png`) -> tích hợp 5 lớp V3 parallax vào `SemiManualCombatView.tsx` -> hoàn thiện Battle HUD theo chuẩn giấy tuyên – mực tàu – dấu triện.
