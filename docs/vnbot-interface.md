# Giao diện VNBot trong Mộ Trăng

Cảnh 3D giữ tông đầm sen, trăng và đồng khắc. Nút, bảng nhiệm vụ, hộp thoại, thanh trạng thái dùng giao diện dark của **app VNBot**, không dùng giao diện landing.

Nguồn: [VNBot tại 74b4d36](https://github.com/aikingcorp-spec/VNBot/tree/74b4d367d3599c3913fb4fb85a16896db21b96bf), AGPL-3.0-only.

- [Bảng token gốc](https://github.com/aikingcorp-spec/VNBot/blob/74b4d367d3599c3913fb4fb85a16896db21b96bf/packages/ui-tokens/src/tokens.css): nền #161616, thẻ #1f1f1f, chữ #f5f5f5, nút xanh #93a460, màu chữ trên nút #10140a, góc nút 12 px.
- [Phông và thang chữ](https://github.com/aikingcorp-spec/VNBot/blob/74b4d367d3599c3913fb4fb85a16896db21b96bf/packages/ui-web/src/styles.css): phông hệ thống (Segoe UI trên Windows), cỡ nội dung 14/20, nhãn 12/16. Không tự tải webfont.
- [Nút gốc](https://github.com/aikingcorp-spec/VNBot/blob/74b4d367d3599c3913fb4fb85a16896db21b96bf/packages/ui-web/src/components/ui/button.tsx) và [chiều cao nút](https://github.com/aikingcorp-spec/VNBot/blob/74b4d367d3599c3913fb4fb85a16896db21b96bf/packages/ui-web/src/lib/control-size.ts): 32 px thường, 48 px cho hành động chính nổi bật, 44 px đối với cảm ứng.
- Bộ CSS được diễn đạt lại cho game tĩnh; không mang runtime React, trang đăng nhập, hay thiết lập của ứng dụng thực vào game.
