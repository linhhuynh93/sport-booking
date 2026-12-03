# Phân quyền chi tiết

## Chủ sân (tổ chức)

Mỗi thành viên có **vai trò gốc** (chủ sở hữu / quản lý / nhân viên) và có thể được gán thêm:

1. **Vai trò tuỳ chỉnh** – bộ quyền tự chọn (VD "Thu ngân", "Kế toán"). Tạo ở _Thành viên_ → _Vai trò tuỳ chỉnh_.
2. **Phạm vi cụm sân** – chỉ thấy/thao tác trên các cụm sân được chọn (để trống = mọi cụm sân).

| Quyền              | Nhóm       | Cho phép                                     |
| ------------------ | ---------- | -------------------------------------------- |
| `schedule`         | Vận hành   | Xem lưới lịch sân                            |
| `bookings.view`    | Vận hành   | Xem đơn đặt                                  |
| `bookings.manage`  | Vận hành   | Duyệt / huỷ / đổi trạng thái đơn             |
| `bookings.walkin`  | Vận hành   | Nhập khách vãng lai                          |
| `bookings.payment` | Vận hành   | Ghi nhận đã thu tiền                         |
| `customers`        | Vận hành   | Danh sách khách hàng                         |
| `stats`            | Kinh doanh | Tổng quan, doanh thu                         |
| `venues.manage`    | Kinh doanh | Sửa cụm sân, sân, bảng giá                   |
| `addons`           | Kinh doanh | Dịch vụ bán thêm                             |
| `vouchers`         | Kinh doanh | Mã giảm giá                                  |
| `reviews`          | Kinh doanh | Trả lời đánh giá                             |
| `tournaments`      | Kinh doanh | Giải đấu                                     |
| `payouts`          | Quản trị   | Xem đối soát                                 |
| `org.settings`     | Quản trị   | Cài đặt tổ chức & website                    |
| `members`          | Quản trị   | Thành viên & phân quyền – **chỉ chủ sở hữu** |
| `billing`          | Quản trị   | Gói dịch vụ, đẩy top – **chỉ chủ sở hữu**    |

Quyền mặc định: **nhân viên** = vận hành; **quản lý** = vận hành + kinh doanh; **chủ sở hữu** = tất cả.
Vai trò tuỳ chỉnh không bao giờ có `members` / `billing`.

Kiểm tra phía API: `requirePerm(...)` trên từng route chủ sân; phạm vi cụm sân áp dụng ở `ownVenue` và
mọi truy vấn theo tổ chức. Giao diện nhận danh sách quyền từ `GET /api/owner/org` (`permissions`, `venue_scope`).

## Quản trị nền tảng

- `users.admin_role_id = NULL` → **quản trị viên chính**: toàn quyền, quản lý được admin khác.
- Có `admin_role_id` → **admin phụ**: chỉ có các quyền trong vai trò.

| Quyền       | Mục trong trang quản trị          |
| ----------- | --------------------------------- |
| `dashboard` | Tổng quan                         |
| `revenue`   | Doanh thu sàn                     |
| `invoices`  | Xác nhận hoá đơn, đổi gói tổ chức |
| `payouts`   | Đối soát, chốt kỳ                 |
| `corporate` | Gói doanh nghiệp                  |
| `ads`       | Banner nhãn hàng                  |
| `affiliate` | Affiliate                         |
| `vouchers`  | Mã giảm giá                       |
| `orgs`      | Tổ chức                           |
| `venues`    | Duyệt cụm sân                     |
| `coaches`   | Duyệt huấn luyện viên             |
| `users`     | Người dùng                        |
| `bookings`  | Đơn đặt                           |
| `reviews`   | Đánh giá                          |
| `settings`  | Cấu hình nền tảng                 |
| `features`  | Bật/tắt chức năng                 |

Mỗi API `/api/admin/<đoạn>` gắn với một quyền (`adminRouteGuard`); đoạn đường dẫn chưa khai báo bị chặn.
Chỉ quản trị viên chính mới được: phân quyền (`/admin/access`), khoá tài khoản quản trị, đăng nhập thay tổ chức.
Hệ thống luôn giữ ít nhất 1 quản trị viên chính.

Dữ liệu mẫu: vai trò "Chăm sóc khách hàng" (gán cho 0908888888) và "Kế toán"; trong tổ chức Thành Công,
nhân viên 0902222222 có vai trò "Thu ngân" chỉ ở cụm sân đầu tiên.
