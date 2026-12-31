# Kiểm tra Shopee Live

## Bản dành cho người duyệt

Chọn **Vào Shopee Live** trên màn hình đăng nhập hoặc mở trực tiếp /review.html. Bản này chạy độc lập, không cần tài khoản và chỉ dùng dữ liệu mô phỏng. Bấm **Đặt lại** để khôi phục phiên mẫu và xóa tiến độ. Tải lại trang cũng khôi phục trạng thái ban đầu.

Để gửi file mở ngoại tuyến, chạy `npm run build:review` và lấy **dist-review/Quan-Ly-Live-AI.html**. Người nhận mở file bằng Chrome hoặc Edge. Chỉ liên kết tài liệu Shopee cần Internet. Không cần gửi mã nguồn hay file cấu hình.

## Bản dành cho người vận hành
Mở **Phòng live → Kiểm tra quyền Shopee** bằng tài khoản có nền tảng Shopee trong [danh sách tài khoản mẫu](test-accounts.md). Chế độ mô phỏng chạy ngay cả khi chỉ triển khai bản build tĩnh. Mỗi nhóm có liên kết đến [tài liệu Shopee Livestream Management](https://open.shopee.com/documents/v2/v2.livestream.upload_image?module=125&type=1).

## Kịch bản kiểm tra

1. Trong **Phiên live**, chọn ảnh JPG, PNG hoặc GIF và chạy thử. Mở phần tham số để xem định dạng gửi và trường trả về. URL mẫu được điền vào bước tạo phiên.
2. Tạo phiên thử, đọc thông tin phiên để lấy domain_id rồi cập nhật và bắt đầu phát. Mô phỏng không phát video, URL mẫu chỉ minh họa. Phòng live & OBS dùng luồng điều khiển riêng.
3. Trong **Giỏ hàng**, thêm sản phẩm, đổi thứ tự, đếm và đọc danh sách. Mỗi dòng gồm item_id và shop_id. Ghim, kiểm tra sản phẩm đang ghim, bỏ ghim rồi xóa.
4. Trong **Bộ sản phẩm**, kiểm tra mục yêu thích, sản phẩm gần đây và bộ 301. Áp dụng bộ rồi xem lại giỏ.
5. Xem chỉ số phiên và hiệu suất sản phẩm. Khi còn trang tiếp theo, điền offset tiếp theo rồi chạy lại. Phản hồi JSON giữ tên trường gốc.
6. Gửi bình luận, đọc danh sách, thử chặn và bỏ chặn người dùng. Kết thúc phiên và đọc lại trạng thái. Bộ đếm ghi nhận số API khác nhau đã chạy thành công trong môi trường hiện tại. Đổi môi trường hoặc tải lại sẽ xóa tiến độ. Mô phỏng chỉ giữ một phiên và không kiểm tra quyền tài khoản.

## Chạy thử qua Shopee

Dùng Node 22.23 trở lên và npm run dev trên localhost. Điền các biến phía máy chủ trong .env.local theo phần Livestream Management của .env.example. Cần partner ID, partner key, user ID và access token còn hiệu lực của người dùng đã ủy quyền. Luồng này không tự cấp hay làm mới token. Không đưa các giá trị bí mật vào biến VITE_ hoặc gửi chúng qua chat.

Mặc định SHOPEE_ENV=test, chỉ đọc. Chọn Shopee Test trong giao diện. Để thử ghi trên tài khoản thử nghiệm, đặt SHOPEE_ALLOW_WRITE=true rồi khởi động lại. Mỗi thao tác POST cần xác nhận. SHOPEE_ENV=live dùng tài khoản thật và có thể thay đổi phiên thật. Không chia sẻ máy chủ dev ra ngoài. Gateway này chỉ hoạt động khi chạy Vite dev trên localhost. Bản build tĩnh chỉ có mô phỏng.

Các trường push_key, push_url và play_url bị che. Lỗi API và request_id hiển thị trong phản hồi. Kiểm tra tự động bằng `node --experimental-strip-types --test server/shopee-live.test.mjs` và `npm run build`.
