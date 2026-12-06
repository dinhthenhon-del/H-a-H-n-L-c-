# Công cụ xóa nền video

Chạy `npm run dev` trong thư mục game, mở http://localhost:5173/video-matte/ . Có thể mở index.html qua máy chủ HTTP khác rồi chọn video từ máy. Công cụ không gửi video ra mạng.

1. Mở video có sẵn hoặc chọn MP4 từ máy.
2. Mặc định xóa nền trắng. Nếu nền trắng ngà, bấm “Chấm màu trên video”, rồi bấm vùng nền trong video gốc.
3. Chỉnh ngưỡng (tăng để xóa nhiều hơn), độ mềm và khử ám màu. Kiểm tra các chi tiết trang phục, tóc, vũ khí ở nhiều thời điểm.
4. Chọn ảnh nền game chưa có nhân vật; căn vị trí và kích thước trong bản xem trước.
5. Xuất sprite sheet PNG và JSON. Alpha nằm trong PNG, ảnh nền xem trước không bị gộp vào tài nguyên.

Đây là công cụ color key, không phải mô hình AI phân đoạn: không thể tự tách chính xác nhân vật khỏi phong cảnh phức tạp hoặc nền cùng màu trang phục. Để giữ rồng, hào quang và hoa rơi, dùng video đầu vào có nền màu tương phản với tất cả chi tiết cần giữ. Mặc định dùng màu trắng với ngưỡng 25 để hạn chế ăn vào vùng sáng của nhân vật. Chi tiết trắng trùng màu nền vẫn có thể bị xóa.

## Dùng trong game Canvas

Tải PNG và JSON bằng cùng tên đã xuất. Sau khi ảnh tải xong, mỗi vòng render:

```js
const t = (performance.now() - startTime) / 1000;
const localTime = t % metadata.duration;
const frame = metadata.frames[Math.min(metadata.frames.length - 1,
  Math.floor(localTime * metadata.fps))];
// Vẽ nền game trước, sau đó vẽ nhân vật. Không dùng nền màu cho lớp nhân vật.
ctx.drawImage(sheetImage, frame.x, frame.y, frame.w, frame.h,
  characterX, characterY, characterWidth, characterWidth * frame.h / frame.w);
```

Vị trí, tỉ lệ trong công cụ chỉ để xem trước; đặt lại trong game. Sprite sheet giữ đầy đủ khung video nên cần tính cả khoảng trống quanh nhân vật. PNG sequence/sprite sheet dùng được ở các engine hỗ trợ alpha. MP4 thông dụng không hỗ trợ alpha. Công cụ hiện không xuất WebM alpha hoặc âm thanh.

## Xuất video WebM có nền trong suốt

Mở terminal trong thư mục game:

```powershell
npm install
npm run video-export
```

Giữ terminal này mở. Ở terminal khác, chạy `npm run dev`, mở công cụ, chọn video, chỉnh xóa nền, bấm **Xuất video WebM trong suốt**. Nếu chưa cài bộ mã hóa, chạy `npm install --save-dev ffmpeg-static` trước.

Tệp tải xuống là `character-alpha.webm`, mã hóa VP9 có alpha, không kèm âm thanh. Giới hạn hiện tại giống sprite sheet: 240 khung và 32 triệu pixel; giảm FPS/chiều rộng nếu báo vượt giới hạn. Độ dài làm tròn lên theo khung hình (tối đa thêm một khoảng 1/FPS giây). Khung kích thước lẻ được thêm một hàng/cột trong suốt để mã hóa.

### Đưa vào game React hiện tại

Chép tệp tải xuống vào `public/characters/character-alpha.webm` và đặt video phía trên ảnh nền:

```jsx
<div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9' }}>
  <img src="/background.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  <video src="/characters/character-alpha.webm" autoPlay loop muted playsInline
    style={{ position: 'absolute', left: '5%', bottom: 0, width: '50%', pointerEvents: 'none' }} />
</div>
```

Thay `/background.png` bằng ảnh nền game của bạn. Kiểm tra trên trình duyệt/engine đích: hỗ trợ VP9 alpha phụ thuộc trình phát. Nếu trình phát hiện nền đen, kiểm tra trong game/trình duyệt có hỗ trợ alpha trước; không dùng trình xem video mặc định để kết luận alpha bị mất. Với engine không hỗ trợ WebM alpha, dùng sprite sheet PNG.

Bộ mã hóa chỉ nghe trên máy cục bộ tại cổng 5174, không cần tải video lên dịch vụ bên ngoài.
