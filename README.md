# Our Love Story - Cuốn Album Kỷ Niệm Tình Yêu

Trang web album ảnh 3D đồng bộ thời gian thực giữa hai thiết bị.

## Cấu trúc dự án
- `index.html`: Giao diện chính và các hộp thoại quản lý kỷ niệm, âm nhạc, màu nền.
- `styles.css`: Hiệu ứng lật sách 3D, gáy lò xo và các bộ màu giao diện.
- `app.js`: Kết nối Firebase Realtime Database, nén ảnh tự động trước khi lưu và điều khiển nhạc nền.

## Lưu ý vận hành Firebase
Trong tab **Rules** của Firebase Realtime Database, giữ cấu hình mở quyền cho nhánh `loveAlbumData`:
```json
{
  "rules": {
    "loveAlbumData": {
      ".read": true,
      ".write": true
    }
  }
}