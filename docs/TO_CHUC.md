# Thiết kế Tổ chức (Organization) – nhiều cụm sân, nhiều nhân sự, website riêng

## 1. Vấn đề

Thiết kế cũ gắn mỗi cụm sân với **1 tài khoản chủ sân** (`venues.owner_id`). Thực tế:

- Một doanh nghiệp/hộ kinh doanh có **nhiều cụm sân** ở nhiều quận, dùng chung thương hiệu, tài khoản ngân hàng, mã giảm giá.
- Mỗi cụm sân có **quản lý, nhân viên trực quầy** cần đăng nhập để xếp lịch, thu tiền – nhưng không được xem doanh thu hay sửa giá.
- Chủ sân lớn muốn **website riêng** (tên miền riêng, logo, màu thương hiệu) chỉ hiển thị sân của họ, khách vẫn dùng chung tài khoản & hệ thống đặt sân của SanGo (mô hình _white-label_).

## 2. Mô hình dữ liệu

```
organizations 1 ──< organization_members >── 1 users
      1
      │
      └──< venues 1 ──< courts
```

### `organizations`

| Cột                            | Ý nghĩa                                                     |
| ------------------------------ | ----------------------------------------------------------- |
| `id`, `name`                   | Tên thương hiệu, VD "Thành Công Sports"                     |
| `slug` (unique)                | Định danh URL: `sango.vn/o/thanhcong`, `thanhcong.sango.vn` |
| `tagline`, `description`       | Giới thiệu hiển thị trên website riêng                      |
| `logo_emoji`, `brand_color`    | Nhận diện thương hiệu (giai đoạn sau: upload logo/ảnh bìa)  |
| `phone`, `email`, `facebook`   | Liên hệ chung của tổ chức                                   |
| `bank_info`                    | Tài khoản nhận tiền mặc định (cụm sân có thể ghi đè)        |
| `custom_domain` (unique, null) | Tên miền riêng đã trỏ về SanGo, VD `datsan.thanhcong.vn`    |
| `status`                       | `active` / `suspended` (admin khoá cả tổ chức)              |

### `organization_members`

| Cột                                       | Ý nghĩa                              |
| ----------------------------------------- | ------------------------------------ |
| `organization_id`, `user_id` (unique cặp) | Một người có thể thuộc nhiều tổ chức |
| `role`                                    | `owner` · `manager` · `staff`        |

### `venues.organization_id`

Mỗi cụm sân thuộc đúng 1 tổ chức. `venues.owner_id` được giữ lại làm "người tạo" để tương thích ngược, **không còn dùng để phân quyền**.

## 3. Phân quyền trong tổ chức

| Chức năng                                        | owner | manager | staff |
| ------------------------------------------------ | :---: | :-----: | :---: |
| Lịch sân, thêm khách vãng lai, khoá sân          |   ✓   |    ✓    |   ✓   |
| Xác nhận / huỷ / hoàn thành đơn, đánh dấu đã thu |   ✓   |    ✓    |   ✓   |
| Xem khách hàng                                   |   ✓   |    ✓    |   ✓   |
| Tổng quan doanh thu, thống kê                    |   ✓   |    ✓    |       |
| Thêm/sửa cụm sân, sân con, bảng giá              |   ✓   |    ✓    |       |
| Mã giảm giá, trả lời đánh giá                    |   ✓   |    ✓    |       |
| Đối soát, thanh toán với sàn                     |   ✓   |         |       |
| Cài đặt tổ chức, website riêng, tên miền         |   ✓   |         |       |
| Mời / đổi vai trò / xoá thành viên               |   ✓   |         |       |

- Admin nền tảng có toàn quyền ở mọi tổ chức.
- Tổ chức luôn phải còn ít nhất 1 `owner`.
- Vai trò hệ thống (`users.role`) không đổi: nhân viên có thể là tài khoản `player` bình thường – được vào trang chủ sân nhờ là thành viên tổ chức.

### Ngữ cảnh tổ chức trong API

Mọi request `/api/owner/*` gửi header `X-Org-Id`. Middleware kiểm tra người dùng là thành viên, gắn `req.org` + `req.orgRole`; thiếu header thì lấy tổ chức đầu tiên. Mọi truy vấn cụm sân / đơn / voucher / thống kê đều lọc theo tổ chức đang chọn.

## 4. Website riêng (white-label)

Cùng một bản build web, nhận biết tổ chức theo thứ tự:

1. **Tên miền riêng** – `Host` khớp `organizations.custom_domain` (chủ sân trỏ CNAME về SanGo; SSL cấp tự động ở reverse proxy – Caddy/Cloudflare – giai đoạn triển khai).
2. **Tên miền con** – `<slug>.<ROOT_DOMAIN>` (VD `thanhcong.sango.vn`; khi dev: `thanhcong.localhost:3000`).
3. **Đường dẫn** – `/o/<slug>` trên site chính (luôn hoạt động, dùng để chia sẻ nhanh / xem trước).

`GET /api/meta` trả thêm `site` (thông tin công khai của tổ chức nếu đang ở tên miền riêng/tên miền con). Khi có `site`:

- Header dùng logo, tên và màu thương hiệu của tổ chức; ẩn mục "Ghép kèo" toàn sàn.
- Trang chủ = trang giới thiệu tổ chức + danh sách cụm sân của tổ chức.
- Tìm kiếm chỉ trong các cụm sân của tổ chức.
- Đặt sân, tài khoản, lịch của tôi dùng chung hệ thống SanGo (khách đăng nhập 1 lần dùng mọi nơi). Footer ghi "Vận hành bởi SanGo".

Phí nền tảng cho đơn đến từ website riêng có thể khác sàn chung (giai đoạn sau: cột `bookings.channel` = `marketplace` / `org_site` để tính hoa hồng riêng).

## 5. Đối soát

Đối soát tính theo **tổ chức** (không theo cá nhân): tiền sàn thu hộ − hoa hồng của mọi cụm sân trong tổ chức → chuyển vào `bank_info` của tổ chức.

## 6. Thông báo

Sự kiện của cụm sân (đơn mới, khách huỷ, đánh giá) gửi tới mọi thành viên tổ chức có quyền liên quan: đơn đặt → owner/manager/staff; đánh giá → owner/manager.

## 7. Chuyển đổi dữ liệu cũ

Khi khởi động, migration tự:

1. Tạo bảng `organizations`, `organization_members`, thêm cột `venues.organization_id`.
2. Với mỗi chủ sân có cụm sân chưa thuộc tổ chức → tạo 1 tổ chức (tên = tên chủ sân, slug tự sinh), gán chủ sân làm `owner`, gán các cụm sân vào tổ chức.

## 8. Lộ trình mở rộng

- Mời thành viên qua SMS khi số điện thoại chưa có tài khoản.
- Upload logo/ảnh bìa, chọn giao diện (theme) cho website riêng.
- Phân quyền nhân viên theo từng cụm sân (bảng `member_venues`).
- Hoa hồng riêng cho đơn từ website riêng; gói thuê bao cho chủ sân dùng website riêng.
- Tự động xác minh tên miền (TXT record) và cấp SSL.
