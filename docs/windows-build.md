# Mộ Trăng · Windows x64

**Chơi:** tải `VNBot-Mo-Trang-Windows-x64.zip`, giải nén rồi mở **VNBot-Mo-Trang.exe**. Không cần quyền quản trị, tài khoản, máy chủ hay trình cài game. Đây là bản thử nghiệm **chưa ký số**. Nếu Windows không cho mở, không tắt bảo vệ: dùng `Mo-Trang.html` trong bản ZIP offline với Edge hoặc Chrome.

- Windows 10/11 x64 có [.NET Framework 4.8](https://dotnet.microsoft.com/download/dotnet-framework/net48) và [Microsoft Edge WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Game không tự tải hay cài Runtime. Sau khi có hai thành phần này, không cần mạng để chơi.
- Chạy `VNBot-Mo-Trang.exe --cpu` để thử trình dựng 3D bằng CPU nếu gặp lỗi GPU. Tùy chọn này không đổi tệp lưu.
- WinForms + WebView2 hiển thị **chính bản HTML offline** nhúng trong EXE, không phải một game khác. Toàn bộ mã trò chơi chạy trong WebView, không có cầu nối thực thi lệnh hệ điều hành. Địa chỉ `https://mo-trang.invalid/index.html` được trả lời từ bộ nhớ, không có máy chủ thật, không mở cổng. Chặn truy vấn HTTP(S) khác, chuyển trang, cửa sổ bật lên và yêu cầu cấp quyền của trang.
- Bản lưu được giữ riêng trong `%LOCALAPPDATA%\VNBot\MoTrang\Profile`, không nằm cạnh EXE. Đổi máy hay chuyển giữa HTML và EXE: dùng **Xuất bản lưu** → **Nhập bản lưu**. Không xóa Profile khi cập nhật.
- Khi khởi động, game ghi ba DLL đi kèm vào `%LOCALAPPDATA%\VNBot\MoTrang\Loader` và so SHA-256 với bản nhúng trước khi nạp. Không đóng gói Chromium, không yêu cầu SDK trên máy người chơi.

## Kiểm chứng nguồn và dựng lại

Tại thư mục gốc, cần Node.js 24, Python 3.13 và trình biên dịch C# của .NET Framework trên Windows. Không có gói npm hay pip. Dùng PowerShell:

```powershell
node --test
python desktop/build.py
python tests/desktop-pack.py
./desktop/smoke.ps1
Get-FileHash dist/VNBot-Mo-Trang.exe -Algorithm SHA256
```

`desktop/build.py` gọi đúng trình đóng gói web của repo với UTF-8, biên dịch bằng `%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe`, rồi xác nhận đúng định dạng PE32+ GUI x64, dưới 8 MiB, và tài nguyên nhúng khớp từng byte. Trên Linux có thể dùng Mono `mcs` để **biên dịch chéo**; kết quả này không thay được nghiệm thu Windows. Dùng `--output THU_MUC` để đổi thư mục đích. Đầu ra:

- `dist/VNBot-Mo-Trang.exe` và `dist/VNBot-Mo-Trang-Windows-x64.zip` (EXE, hướng dẫn, giấy phép và hash).
- `dist/VNBot-Mo-Trang-Reforged-Offline.zip` cho V1, `dist/VNBot-Mo-Trang-Rung-Chuong-Offline.zip` cho V2, hoặc `dist/VNBot-Mo-Trang-That-Vuc-Offline.zip` cho V3. Bảng `RELEASES` trong `desktop/build.py` chọn theo mô-đun thực sự nhúng trong HTML; CI chỉ tải lên đúng tên của lần dựng này. Tên gói Windows không thay đổi.
- `dist/SHA256SUMS.txt` (SHA-256 của EXE và hai ZIP). So với bản băm độc lập của đúng bản dựng; checksum không thay cho chữ ký số.

**Thành phần Microsoft:** lấy [Microsoft.Web.WebView2 1.0.3650.58](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3650.58) từ NuGet, xác minh SHA-256 `911a472128c82ac8baa0c486c23342cc9dd6e7dc50d754e676726642ca065c60` trước khi mở. Có thể truyền `--sdk-package DUONG_DAN_NUPKG` để dựng không cần mạng. Gói Windows giữ `Microsoft.Web.WebView2.Core.dll` và `Microsoft.Web.WebView2.WinForms.dll` từ `lib/net462`, cùng `runtimes/win-x64/native/WebView2Loader.dll`, không sửa đổi. Hai tệp `LICENSE.txt` và `NOTICE.txt` của SDK được sao nguyên văn dưới tên `WEBVIEW2-LICENSE.txt` và `WEBVIEW2-NOTICE.txt`. Đi kèm cả giấy phép game, VNBot, Three.js và Lucide.

## Nghiệm thu trên GitHub Actions

[Windows x64](../.github/workflows/windows.yml) chạy khi đẩy lên `feature/tan-nguyet`, `main`, hoặc tạo PR tới `main`. Có thể chạy tay khi workflow đã có ở nhánh mặc định. Workflow chỉ đọc repo; không ký, không tạo Release, không đẩy commit. Nếu runner GitHub chưa có WebView2, chỉ runner tạm thời này được cài bootstrapper [Evergreen của Microsoft](https://learn.microsoft.com/microsoft-edge/webview2/concepts/distribution) sau khi xác minh chữ ký Microsoft. Máy người chơi không chạy bước cài đặt đó.

CI chạy các ca kiểm thử Node, dựng và kiểm hai ZIP, giải nén sang đường dẫn mới có khoảng trắng và chạy chính EXE trong đó bằng `--smoke`. Phép thử dùng hồ sơ tạm riêng và CPU, bấm vào trận, kiểm tra trạng thái thế giới, máu, dữ liệu lưu và màu thực trên canvas, mở/đóng túi rồi chụp lại màn hình. Không tính việc tiến trình chỉ bật lên là đạt. Sau khi thành công, tải hai ZIP ở **Actions → lần chạy → Artifacts**. `Windows-evidence` có checksum và nhật ký/ảnh nếu bước tương ứng tạo được. Artifacts giữ 7 ngày. Kiểm thử CPU không xác nhận hiệu năng GPU, tình trạng SmartScreen hay khả năng chạy trên mọi máy Windows.

V3 kiểm thêm Kinh Thành Tro. Trình dựng dùng Node để tạo tệp thử qua bộ lưu, cổng và điểm nghỉ thật của game. EXE chỉ đọc tệp thử ở chế độ `--smoke` với hồ sơ tách riêng. CI nhập bản lưu qua giao diện, kiểm mốc Đèn Bậc Thành, cảnh 3D, bản đồ và túi đồ; chỉ đạt khi có cả ảnh Đầm Vọng và ảnh Kinh Thành Tro. Đây là kiểm thử gói chơi được, không thay thế lượt chơi cả chiến dịch.
