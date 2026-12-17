# VNBot: Mộ Trăng

![Chưng đối đầu Sen trong hồi Trăng Máu, ảnh kết xuất từ game](docs/hoi-trang-mau.jpg)

Một game hành động 3D ngắn lấy Chưng và Sen của VNBot làm nhân vật. Qua cây cầu dẫn vào lăng để đối đầu Sen, Người Giữ Đầm. Đọc động tác lấy đà, giữ thể lực để lăn né, rồi trả đòn khi đối thủ để hở. Đây là một trận boss có hai giai đoạn, không phải một game thế giới mở.

## Chơi

Tải [bản offline](release/VNBot-Mo-Trang-Offline.zip?raw=1), giải nén rồi mở `Mo-Trang.html` bằng Chrome hoặc Edge. Game không yêu cầu tài khoản hoặc kết nối mạng.

Nếu mở từ mã nguồn, cần Python 3 để phục vụ file tĩnh:

```sh
python3 -m http.server 4173 --directory game
```

Mở <http://localhost:4173>. Game ưu tiên WebGL; có bộ vẽ 3D CPU dự phòng. Nếu muốn đóng gói lại bản offline từ mã nguồn:

```sh
python3 scripts/pack_offline.py . dist
```

## Phím điều khiển

| Phím | Hành động |
| --- | --- |
| WASD / mũi tên | Di chuyển |
| J | Đánh nhẹ |
| K | Đỡ đúng nhịp |
| L | Đánh nặng, phản đòn khi boss choáng |
| Space / Shift | Lăn né |
| R | Uống bình hồi máu |
| Esc | Tạm dừng |

## Kiểm thử

```sh
node --test tests/*.test.mjs
```

Để kiểm tra hình khối mascot, mở `/?gallery=1&angle=90` và bấm ← / → để xoay. Thêm `?cpu` vào URL chơi (hoặc `&cpu` vào URL gallery) để buộc chạy bộ vẽ CPU.

## Mã nguồn

`game/` chứa phần chơi, sân đấu, bộ vẽ và âm thanh. Các hình khối 3D của Chưng và Sen được dựng cho game; SVG gốc dùng đối chiếu nằm trong `reference/`. Không dùng tài nguyên của ELDEN RING. Xem [NOTICE](NOTICE), [bản ghi nguồn VNBot](NOTICE-VNBOT), [AGPL-3.0-only](LICENSE) và [giấy phép Three.js](game/THREE-LICENSE.txt).
