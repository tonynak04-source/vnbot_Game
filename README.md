# VNBot: Mộ Trăng · Kỷ Nguyên Tàn Nguyệt

![Kinh Thành Tro dựng trong game](docs/that-vuc-kinh-thanh.png)

**Mộ Trăng là game nhập vai hành động 3D chơi offline trên máy tính.** Chưng đi tìm nguyên nhân đèn tắt trên bảy vùng. Bản trên nhánh này là **Thất Vực**, từ Đầm Vọng tới Nguyệt Đài. Nhánh `main` giữ bản Đầm Vọng cũ.

**Chơi trên Windows:** vào [GitHub Actions](https://github.com/tonynak04-source/vnbot_Game/actions/workflows/windows.yml), mở lần chạy xanh của nhánh `feature/tan-nguyet`, tải artifact `VNBot-Mo-Trang-Windows-x64.zip`. Giải nén và chạy `VNBot-Mo-Trang.exe` (Windows 10/11 x64, WebView2 Evergreen). EXE chưa ký số.

**Chơi bằng trình duyệt:** [tải bản offline](release/VNBot-Mo-Trang-That-Vuc-Offline.zip?raw=1), giải nén và mở `Mo-Trang.html` trong Chrome hoặc Edge. Không cần tài khoản, máy chủ hay kết nối mạng. Dùng **Xuất bản lưu** ở bản cũ rồi **Nhập bản lưu** ở bản mới để mang tiến độ sang.

## Chương I · Đầm Vọng Reforged

- Khám phá Đầm Vọng, Hang Keng và Hậu Lăng. Hai nhánh ngoài mặt đất đưa Chưng đến Nón, Rằn và Lăng Hồi Nguyệt. Sau trận Sen, nước rút và để lộ đường xuống lòng lăng.
- Nhặt quặng, đổi vũ khí ở **Túi đồ**, nâng vũ khí ở **Lò Chênh**. Vũ khí có Nguyệt thức riêng: tầm đánh, phá thế, hồi sức hoặc đánh nhiều mục tiêu.
- Theo dõi 10 mục chính/phụ trong nhật ký. Lựa chọn với Chuông Tưởng Niệm đổi cả phần thưởng lẫn địa hình sử dụng được.
- Có 5 boss gồm Nón, Rằn, Sen, Hộ Chuông và Triều Ngầm, bên cạnh mob nhỏ. Hai độ khó, cảnh boss có thể bỏ qua, lưu tự động tại các mốc.

## Chương II · Rừng Chuông Mù

- Từ bản lưu đã hoàn thành Đầm Vọng, chọn **Đi Rừng Chuông Mù** hoặc qua cửa phía xa Giếng Triều. Giữ vũ khí và tiến độ. Người mới có thể chơi từ đầu.
- Gõ chuông để đổi đường tây/đông. Đi mặt đất, leo tán tre, hoặc xuống đáy giếng. Có 15 mục trong nhật ký chương này.
- Ba cách lấy chuông từ Bà Lựu có hậu quả khác nhau. Có thể cứu thợ rèn, trả nợ, mở đường tắt hoặc tạo thêm địch ở Đầm Vọng.
- Phán quyết với Nón Khuyết ảnh hưởng đồ nhận được; tha thì có thể gọi hộ vệ bằng **T** khi giao chiến. Chương kết ở trận Mẫu Chuông; cuối rừng có đường sang Kinh Thành Tro.

## Các chương sau · Thất Vực

- **Kinh Thành Tro:** hai phe giữ hai lối lên núi; lựa chọn đổi vũ khí được học và nơi tiếp tế.
- **Thiên Sơn Vỡ:** vượt cầu treo và các dốc khác cao độ; có đường mây để quay lại và một người hành hương có thể đồng hành.
- **Biển Gương:** lần theo thủy triều và lối dưới mặt nước, có thể bỏ qua hoặc khám phá **Địa Cung Vô Danh**.
- **Nguyệt Đài:** đánh boss theo nhiều phase. Ba kết thúc phụ thuộc vào những việc đã làm và lựa chọn ở đúng nơi, không phải ba nút chọn trên màn hình. Sau kết thúc có thể quay về Bến Đèn bắt đầu **New Game+**.
- Mở thêm họ vũ khí, giáp, bùa và điểm chỉ số. Thử đòn mới, chọn đồng hành và cân nhắc dùng nguyên liệu để rèn vũ khí hay chế giáp.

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
python3 scripts/pack_offline.py . dist --archive VNBot-Mo-Trang-That-Vuc-Offline.zip
```

Mở <http://localhost:4173>. Thêm `?cpu` nếu cần buộc dùng bộ vẽ 3D CPU dự phòng. Nhìn chất liệu và hình khối không đồng nghĩa với đo FPS trên máy Windows của người chơi.

## Nguồn

[UI của VNBot gốc](docs/vnbot-interface.md), [NOTICE](NOTICE), [AGPL-3.0-only](LICENSE), [Three.js](game/THREE-LICENSE.txt) và [Lucide](game/LUCIDE-LICENSE.txt). Cảnh và hình khối 3D dựng cho game, lấy thiết kế mascot từ VNBot gốc theo NOTICE. Không dùng tài nguyên của ELDEN RING.

[Đóng gói và kiểm thử Windows x64](docs/windows-build.md).
