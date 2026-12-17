# VNBot: Mộ Trăng — Đầm Vọng

![Bến Đèn, Rừng Nón, Ruộng Gương và cổng lăng kết xuất trong game](docs/bon-khu-dam-vong.jpg)

Chưng trở lại Bến Đèn vào một đêm không trăng. Tự chọn đi Rừng Nón hoặc Ruộng Gương trước, mang hai ấn vào Lăng Hồi Nguyệt và đánh thức Sen. Đây là **một vùng chơi tự do** với hai nhánh và đường nối, không phải một game thế giới mở cỡ AAA.

## Chơi ngay

1. Tải [VNBot-Mo-Trang-Dam-Vong-Offline.zip](release/VNBot-Mo-Trang-Dam-Vong-Offline.zip?raw=1).
2. Giải nén và mở `Mo-Trang.html` trong Chrome hoặc Edge.

Không cần cài thêm, đăng nhập hoặc kết nối mạng. Game ưu tiên WebGL và có bộ vẽ 3D CPU dự phòng. Bản đấu Sen trước khi mở rộng vẫn có ở [đây](release/VNBot-Mo-Trang-Offline.zip?raw=1).

## Lối đi và nhiệm vụ

- **Tuyến chính:** đánh Nón để lấy Ấn Lá, đánh Rằn để lấy Ấn Gương. Đủ ấn mới mở cổng lăng. Sen có đoạn mở trận bỏ qua được; hồi Trăng Máu dùng chuỗi đòn dài và vòng đỏ có vùng an toàn.
- **Ba Ngọn Đèn:** Áo Dài nhờ tìm ba đèn, mở chỗ nghỉ ở chân lăng.
- **Vò Men Lạc:** trả vò cho Đốm để mở Cầu Sậy từ Ruộng Gương lên lăng và nhận thêm một bình ngọc.

## Điều khiển

| Phím | Hành động |
| --- | --- |
| WASD / mũi tên | Đi lại |
| J / K / L | Chém / phản / đánh nặng |
| Space / Shift | Lăn né |
| R | Uống bình |
| E | Tương tác |
| Q | Khóa mục tiêu |
| Z / X | Xoay góc nhìn |
| Tab | Mở bản đồ |
| Esc | Tạm dừng |

## Chạy và kiểm thử từ mã nguồn

```sh
python3 -m http.server 4173 --directory game
node --test tests/*.test.mjs
python3 scripts/pack_offline.py . dist
```

Mở <http://localhost:4173>. Thêm `?cpu` nếu muốn thử bộ vẽ CPU, hoặc mở `/?gallery=1&angle=90` để xem mascot từ các góc.

## Nguồn và nhận diện

- [Kịch bản Đầm Vọng](docs/dam-vong.md), [nguồn bộ giao diện](docs/vnbot-interface.md).
- Mascot 3D dựng cho game, đối chiếu với SVG gốc trong `reference/`. Không dùng tài nguyên của ELDEN RING.
- [NOTICE](NOTICE), [ghi công VNBot](NOTICE-VNBOT), [AGPL-3.0-only](LICENSE), [Three.js](game/THREE-LICENSE.txt).
