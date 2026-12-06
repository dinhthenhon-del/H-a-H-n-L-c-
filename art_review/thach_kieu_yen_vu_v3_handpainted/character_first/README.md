# Thạch Kiều Yên Vũ — Character-first A/B/C

Trạng thái: **CHỜ NGƯỜI DÙNG DUYỆT — CHƯA TÍCH HỢP GAME**.

## Xem bản duyệt

- `ABC_comparison.png`: ba mức A/B/C đặt cạnh nhau, kèm cùng một vùng phóng lớn để kiểm tra silhouette và chân đứng.
- `A_soft/preview_with_characters.png`: A — dịu nhẹ.
- `B_balanced/preview_with_characters.png`: B — mức trung bình.
- `C_character_focus/preview_with_characters.png`: C — tương phản thấp, ưu tiên nhân vật mạnh.
- `V2_vs_V3_B.png`: đối chiếu V2 nguyên bản với cảnh V3 mức B.

Mỗi preview là PNG 1920 × 1080, dùng cùng camera 33 mm, cùng 9 sprite, cùng vị trí, kích thước, hướng nhìn và tỷ lệ ảnh. Không có Battle HUD trong ảnh duyệt.

## Những gì thay đổi

Hậu cảnh được giảm saturation, nén tương phản, làm mềm chi tiết và hòa vào màu sương khoáng. Trung cảnh được xử lý nhẹ hơn để giữ cầu, đình và rừng trúc. Mặt sân giữ kết cấu đá bất quy tắc nhưng giảm cạnh sắc và tương phản vết nứt. Tiền cảnh vẫn ở mép ảnh, không che đội hình.

Các sprite 2D và Tượng Thế Thân đọc trực tiếp từ file hiện có. Chỉ thêm một lớp hòa nhiệt độ ánh sáng rất nhẹ, giống nhau ở cả A/B/C; không thay đổi thiết kế, saturation nhận diện hoặc kích thước. Bóng tiếp xúc và bóng môi trường được neo theo alpha chân nhìn thấy của từng sprite, không theo mép khung PNG.

Theo đánh giá trực quan của người dựng, B cân bằng cảnh quan và khả năng đọc đội hình; C cho mức tách nhân vật mạnh hơn nhưng mất một phần sắc độ môi trường. Đây là đề xuất duyệt mỹ thuật, không phải lựa chọn đã được thông qua. Tượng Thế Thân vẫn giữ ngôn ngữ tạo hình của asset gốc; bản thử không sửa thiết kế đó.

## Bộ file

Mỗi thư mục A/B/C có:

1. `background.png` — nền thung lũng, opaque.
2. `midground.png` — cầu, đình, cổ môn, cây gần; RGBA.
3. `battlefield_ground.png` — mặt sân và lan can thấp; RGBA.
4. `foreground.png` — đèn đá, cỏ/đá và trúc sát mép; RGBA.
5. `environment_effects.png` — sương bổ sung và lá rơi thưa; RGBA.
6. `composite.png` — cảnh đầy đủ, chưa có nhân vật.
7. `preview_with_characters.png` — toàn cảnh với 8 tùy tùng + Tượng Thế Thân.

`characters_lighting_only.png` và `contact_shadows_only.png` được xuất riêng để kiểm tra. `comparison_manifest.json` ghi camera, tham số A/B/C và các điểm neo bóng. `verification_report.json` ghi kiểm tra độ phân giải, alpha, số liệu tương phản và bảo toàn file.

`character_first_B.blend` lưu scene mới với mức B. A và C có thể tái dựng bằng script; các tham số nằm trong `tools/render_character_first_abc.py`.

## Phương pháp và giới hạn

Đây là prototype **stylized 2.5D hand-painted mineral ink-wash**, dùng các lớp tranh được tạo bằng công cụ imagegen tích hợp, chiếu lên bề mặt có độ sâu và mặt sân ngang trong Blender. Scene Blender V3 cũ 1.644 đối tượng vẫn có trong file dưới tên `REFERENCE_ONLY_Previous_3D_V3` để chỉnh phối cảnh/kiến trúc. Scene V3 gốc trên đĩa không bị thay đổi.

Đây không phải mô hình kiến trúc mới có thể xoay camera tự do. Tranh nguồn 1672 × 941 được Blender lấy mẫu lên khung xuất 1920 × 1080. Sương xa đã có một phần trong tranh nền; lớp hiệu ứng riêng bổ sung sương và lá, không bao gồm toàn bộ sương trong tranh. Parallax hoặc thay đổi đội hình khi tích hợp vẫn cần kiểm tra riêng sau khi duyệt.

Prompt gốc và ảnh nguồn được giữ trong `../source/`. Cảnh V3 hand-painted trước vòng A/B/C ở `../thach_kieu_yen_vu_v3_handpainted.blend`; ảnh đối chiếu trước xử lý ở `../review/preview_with_characters_blender.png`.

## Tái dựng

Từ thư mục dự án, chạy bằng PowerShell:

```powershell
& 'D:\blender.exe' --background --python 'D:\CUNG ĐÌNH\tools\render_character_first_abc.py'
& 'D:\blender.exe' --background --python 'D:\CUNG ĐÌNH\tools\build_character_first_review.py'
& 'D:\blender.exe' --background --python 'D:\CUNG ĐÌNH\tools\verify_character_first.py'
```

Không tích hợp các ảnh này vào `SemiManualCombatView.tsx` trước khi có duyệt. Không thay gameplay, Battle HUD, animation, `CharacterDetailView.tsx`, `savedLayouts.json`, video hoặc sprite hiện tại.
