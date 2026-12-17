# VNBot: Mộ Trăng · Kỷ Nguyên Tàn Nguyệt

![Rừng Chuông Mù trong game](docs/rung-chuong.jpg)

**Bản trên nhánh này: Đầm Vọng Reforged + Rừng Chuông Mù.** Hai chương liên thông của game hành động 3D trên máy tính với mascot VNBot. Nhánh `main` giữ bản Đầm Vọng trước khi mở rộng.

[Tải bản chơi offline](release/VNBot-Mo-Trang-Rung-Chuong-Offline.zip?raw=1), giải nén rồi mở `Mo-Trang.html` trong Chrome hoặc Edge. Không cần tài khoản, máy chủ hoặc kết nối mạng. Giữ tệp lưu riêng bằng **Xuất bản lưu**, rồi có thể **Nhập bản lưu** ở bản mới.

## Chương I · Đầm Vọng Reforged

- Khám phá Đầm Vọng, Hang Keng và Hậu Lăng. Hai nhánh ngoài mặt đất đưa Chưng đến Nón, Rằn và Lăng Hồi Nguyệt. Sau trận Sen, nước rút và để lộ đường xuống lòng lăng.
- Nhặt quặng, đổi vũ khí ở **Túi đồ**, nâng vũ khí ở **Lò Chênh**. Vũ khí có Nguyệt thức riêng: tầm đánh, phá thế, hồi sức hoặc đánh nhiều mục tiêu.
- Theo dõi 10 mục chính/phụ trong nhật ký. Lựa chọn với Chuông Tưởng Niệm đổi cả phần thưởng lẫn địa hình sử dụng được.
- Có 5 boss gồm Nón, Rằn, Sen, Hộ Chuông và Triều Ngầm, bên cạnh mob nhỏ. Hai độ khó, cảnh boss có thể bỏ qua, lưu tự động tại các mốc.

## Chương II · Rừng Chuông Mù

- Từ bản lưu đã hoàn thành Đầm Vọng, chọn **Đi Rừng Chuông Mù** hoặc qua cửa phía xa Giếng Triều. Giữ vũ khí và tiến độ. Người mới có thể chơi từ đầu.
- Gõ chuông để đổi đường tây/đông. Đi mặt đất, leo tán tre, hoặc xuống đáy giếng. Có 15 mục trong nhật ký chương này.
- Ba cách lấy chuông từ Bà Lựu có hậu quả khác nhau. Có thể cứu thợ rèn, trả nợ, mở đường tắt hoặc tạo thêm địch ở Đầm Vọng.
- Phán quyết với Nón Khuyết ảnh hưởng đồ nhận được; tha thì có thể gọi hộ vệ bằng **T** khi giao chiến. Chương kết ở trận Mẫu Chuông. Đây là hai chương, chưa phải toàn bộ bảy vùng.

## Điều khiển desktop

| Phím | Hành động |
| --- | --- |
| WASD / mũi tên | Di chuyển |
| J / K / L | Chém / phản / đánh nặng |
| Space / Shift | Lăn né |
| E / R | Tương tác / uống bình |
| I / Tab | Túi đồ / bản đồ và nhật ký |
| Q / Z, X | Khóa mục tiêu / xoay góc nhìn |
| T | Gọi hộ vệ khi đã mở khóa |
| Esc | Tạm dừng hoặc đóng bảng |

## Chạy từ mã nguồn

```sh
python3 -m http.server 4173 --directory game
node --test tests/*.test.mjs
python3 scripts/pack_offline.py . dist --archive VNBot-Mo-Trang-Rung-Chuong-Offline.zip
```

Mở <http://localhost:4173>. Thêm `?cpu` nếu cần buộc dùng bộ vẽ 3D CPU dự phòng. Nhìn chất liệu và hình khối không đồng nghĩa với đo FPS trên máy Windows của người chơi.

## Nguồn

[UI của VNBot gốc](docs/vnbot-interface.md), [NOTICE](NOTICE), [AGPL-3.0-only](LICENSE), [Three.js](game/THREE-LICENSE.txt) và [Lucide](game/LUCIDE-LICENSE.txt). Dựng cảnh và mascot 3D riêng cho game; không dùng tài nguyên của ELDEN RING.

[Đóng gói và kiểm thử Windows x64](docs/windows-build.md).
