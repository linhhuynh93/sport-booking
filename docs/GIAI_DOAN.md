# Mở rộng theo giai đoạn (feature toggle)

Mọi chức năng mở rộng đều **tắt mặc định** và bật/tắt trong **Admin → Bật/tắt chức năng**
(quyền `features`). Có nút bật/tắt từng chức năng và nút _Bật cả giai đoạn_ / _Tắt cả_.

- Lưu trong bảng `settings`, khoá `feature.<key>` (`'1'` bật, `'0'` tắt).
- API: `GET/PUT /api/admin/features` (`{ keys: FeatureKey[], enabled: boolean }`).
- Trạng thái trả về trong `GET /api/meta` → `features`; giao diện dùng `useFeature(key)` để ẩn/hiện menu, trang, nút.
- Khi tắt, API của chức năng trả **404** (`requireFeature(key)`), dữ liệu vẫn giữ nguyên – bật lại là dùng tiếp.

## Giai đoạn 2 – tăng doanh thu trên mỗi người chơi

| Khoá          | Chức năng                  | Ở đâu                                                         | Doanh thu sàn                                 |
| ------------- | -------------------------- | ------------------------------------------------------------- | --------------------------------------------- |
| `upsell`      | Bán thêm khi đặt sân       | Chủ sân → Cụm sân → _Dịch vụ_; người chơi chọn trong form đặt | `addon_commission_rate` % trên phần bán thêm  |
| `membership`  | Hội viên SanGo+            | Người chơi → _SanGo+_                                         | `plus_price`/tháng (12 tháng tính 10)         |
| `affiliate`   | Affiliate dụng cụ thể thao | Admin → _Affiliate_; trang cụm sân                            | Hoa hồng từ sàn TMĐT (ước tính theo lượt bấm) |
| `site_themes` | Giao diện website riêng    | Chủ sân → _Tổ chức & website_                                 | Giá trị gói Pro/Doanh nghiệp                  |
| `pwa`         | Ứng dụng di động (PWA)     | Người chơi → nút _Cài ứng dụng_                               | –                                             |

Hội viên SanGo+: miễn phí tiện ích mỗi đơn online, đặt trước tối đa `plus_days_ahead` ngày.

## Giai đoạn 3 – mở rộng hệ sinh thái

| Khoá            | Chức năng               | Ở đâu                                                  | Doanh thu sàn                          |
| --------------- | ----------------------- | ------------------------------------------------------ | -------------------------------------- |
| `tournaments`   | Giải đấu & sự kiện      | Chủ sân → _Giải đấu_; người chơi → _Giải đấu_          | `tournament_commission_rate` % lệ phí  |
| `coaches`       | Huấn luyện viên         | Người chơi → _HLV_ (đăng ký làm HLV); Admin duyệt      | `coach_commission_rate` % học phí      |
| `corporate`     | Gói doanh nghiệp (B2B)  | Admin → _Doanh nghiệp_; nhân viên trả bằng quỹ công ty | `corporate_fee_rate` % mỗi lần nạp quỹ |
| `domain_verify` | Xác minh tên miền riêng | Chủ sân → _Tổ chức & website_                          | –                                      |
| `auto_payouts`  | Tự động đối soát        | Admin → _Đối soát_ (chốt kỳ, đã chuyển tiền)           | –                                      |

- **Xác minh tên miền**: chủ sân thêm bản ghi TXT `_sango-verify.<tên miền>` = `sango-verify=<mã>`, bấm _Kiểm tra_.
  Khi chức năng bật, tên miền riêng chỉ hoạt động sau khi xác minh. Đổi tên miền thì phải xác minh lại.
- **Tự động đối soát**: đầu mỗi tháng tác vụ nền chốt bảng đối soát tháng trước (bảng `payout_statements`),
  gửi thông báo cho chủ sân; admin bấm _Đã chuyển tiền_ khi chuyển khoản xong.
- **Thanh toán bằng quỹ doanh nghiệp**: `payment_method = 'corporate'`, trừ quỹ (tiền sân + phí tiện ích),
  huỷ đơn thì hoàn lại quỹ. Đơn trả bằng quỹ được tính như đơn online khi đối soát.

Mọi khoản thu mới xuất hiện trong Admin → _Doanh thu sàn_ khi chức năng bật hoặc có phát sinh.
Tỷ lệ phí chỉnh trong Admin → _Cấu hình_.
