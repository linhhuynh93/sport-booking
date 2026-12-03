# SanGo – Nền tảng kết nối & quản lý sân thể thao

### Tài liệu phân tích hệ thống (bản đầy đủ)

---

## 1. Tổng quan

**Ý tưởng**: giống Grab kết nối tài xế – hành khách, SanGo kết nối **chủ sân** (bên cung) với **người chơi** (bên cầu). Ngoài sàn đặt sân, chủ sân được dùng miễn phí/thu phí một **phần mềm quản lý sân** – đây là “móc giữ chân”: chủ sân quản lý toàn bộ lịch trên SanGo thì lịch trống hiển thị cho người chơi luôn chính xác.

**Mục tiêu đo được (KPI)**

| Chỉ số                           | Ý nghĩa                          |
| -------------------------------- | -------------------------------- |
| Số lượt đặt online / tháng (GMV) | Sức khoẻ sàn                     |
| Tỉ lệ lấp đầy sân (occupancy)    | Giá trị mang lại cho chủ sân     |
| Tỉ lệ huỷ / bùng (no-show)       | Chất lượng người chơi            |
| Thời gian từ mở app → đặt xong   | Trải nghiệm (mục tiêu < 60 giây) |
| Số chủ sân hoạt động hàng tuần   | Độ phủ bên cung                  |

---

## 2. Vai trò người dùng

| Vai trò              | Mô tả                                                                                        | Giao diện                     |
| -------------------- | -------------------------------------------------------------------------------------------- | ----------------------------- |
| **Khách vãng lai**   | Chưa đăng nhập, xem/tìm sân                                                                  | Web người chơi                |
| **Người chơi**       | Đặt sân, thanh toán, ghép kèo, đánh giá                                                      | Web người chơi (mobile-first) |
| **Chủ sân**          | Sở hữu 1..n cụm sân, toàn quyền                                                              | Web quản lý sân               |
| **Nhân viên sân**    | Chủ sân cấp quyền: xem lịch, nhập khách, check-in, thu tiền; **không** xem doanh thu/sửa giá | Web quản lý sân (giới hạn)    |
| **Quản trị (admin)** | Duyệt sân, xử lý khiếu nại, cấu hình phí, đối soát                                           | Web admin                     |

---

## 3. Chức năng chi tiết

Mức ưu tiên: **P0** = bắt buộc để ra mắt, **P1** = nên có sớm, **P2** = mở rộng.

### 3.1. Người chơi

| #   | Chức năng                                                                                             | Ưu tiên                             |
| --- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 1   | Đăng ký/đăng nhập bằng SĐT + mật khẩu (sau: OTP, Google, Zalo)                                        | P0                                  |
| 2   | Tìm sân theo **môn, khu vực, ngày, khung giờ, khoảng giá**, từ khoá                                   | P0                                  |
| 3   | “**Sân gần tôi**” – định vị, sắp theo khoảng cách; xem trên **bản đồ**                                | P0                                  |
| 4   | Trang cụm sân: ảnh, địa chỉ, tiện ích (gửi xe, căng tin, phòng thay đồ, đèn đêm…), bảng giá, đánh giá | P0                                  |
| 5   | **Lưới giờ trống** theo từng sân con, chọn nhiều giờ liên tiếp, thấy tổng tiền ngay                   | P0                                  |
| 6   | Đặt sân: thông tin liên hệ, ghi chú, chọn thanh toán (tại sân / chuyển khoản / ví)                    | P0                                  |
| 7   | **Giữ chỗ tạm 10 phút** trong lúc thanh toán                                                          | P1                                  |
| 8   | Mã giảm giá (voucher)                                                                                 | P1                                  |
| 9   | Lịch sử đơn, huỷ đơn theo chính sách, xem mã đặt/QR check-in                                          | P0                                  |
| 10  | **Đặt lịch cố định** (vd. mọi tối thứ 3 trong 8 tuần)                                                 | P1                                  |
| 11  | Đánh giá sao + bình luận sau khi đá xong                                                              | P0                                  |
| 12  | Sân yêu thích                                                                                         | P1                                  |
| 13  | Thông báo: đơn được xác nhận, nhắc trước giờ đá 1 tiếng, đơn bị huỷ                                   | P0 (trong app) / P1 (Zalo/SMS/push) |
| 14  | **Ghép kèo**: đăng tin tìm đối / tìm thêm người, trình độ, chia tiền sân; người khác xin tham gia     | P1                                  |
| 15  | Hồ sơ cá nhân, điểm uy tín (giảm khi bùng sân)                                                        | P1                                  |

### 3.2. Chủ sân

| #   | Chức năng                                                                                          | Ưu tiên |
| --- | -------------------------------------------------------------------------------------------------- | ------- |
| 1   | Đăng ký chủ sân, tạo cụm sân (chờ admin duyệt)                                                     | P0      |
| 2   | Quản lý cụm sân: thông tin, giờ mở cửa, tiện ích, ảnh, vị trí bản đồ, tạm ngưng                    | P0      |
| 3   | Quản lý sân con: tên, môn, loại mặt sân, bật/tắt bảo trì                                           | P0      |
| 4   | **Bảng giá linh hoạt**: giá thường, giá cao điểm (khung giờ tuỳ chỉnh), giá cuối tuần              | P0      |
| 5   | **Lịch sân dạng lưới** (sân × giờ) theo ngày, màu theo trạng thái                                  | P0      |
| 6   | Bấm ô trống → nhập **khách vãng lai/khách quen** (để chặn lịch, không thu phí sàn)                 | P0      |
| 7   | Xử lý đơn: xác nhận / từ chối / check-in / hoàn tất / đánh dấu **bùng**                            | P0      |
| 8   | Tự động xác nhận đơn (tuỳ chọn)                                                                    | P1      |
| 9   | Khoá lịch (bảo trì, giải đấu)                                                                      | P1      |
| 10  | **Dashboard**: doanh thu hôm nay/tháng, số đơn, tỉ lệ lấp đầy, biểu đồ, giờ cao điểm, sân bán chạy | P0      |
| 11  | Khách hàng: danh sách khách, số lần đặt, tổng chi, khách bùng                                      | P1      |
| 12  | Tạo voucher riêng cho sân, “giờ vàng” giảm giá giờ thấp điểm                                       | P1      |
| 13  | Quản lý nhân viên & phân quyền                                                                     | P1      |
| 14  | Bán kèm dịch vụ: nước, thuê bóng/vợt, trọng tài                                                    | P2      |
| 15  | Đối soát: tiền thu qua sàn, phí hoa hồng, số tiền được chuyển về                                   | P1      |
| 16  | Trả lời đánh giá                                                                                   | P1      |

### 3.3. Admin

| #   | Chức năng                                                           | Ưu tiên |
| --- | ------------------------------------------------------------------- | ------- |
| 1   | Dashboard toàn sàn: GMV, số đơn, người dùng mới, doanh thu hoa hồng | P0      |
| 2   | Duyệt / khoá cụm sân, duyệt chủ sân                                 | P0      |
| 3   | Quản lý người dùng (khoá tài khoản vi phạm)                         | P0      |
| 4   | Cấu hình tỉ lệ hoa hồng, chính sách huỷ mặc định                    | P1      |
| 5   | Voucher toàn sàn, banner khuyến mãi                                 | P1      |
| 6   | Xử lý khiếu nại, ẩn đánh giá xấu/spam                               | P1      |
| 7   | Đối soát & chi trả cho chủ sân theo kỳ                              | P1      |

---

## 4. Nghiệp vụ cốt lõi

### 4.1. Cấu trúc sân

- **Cụm sân (venue)** = 1 địa điểm. Mỗi cụm có nhiều **sân con (court)**.
- Mỗi sân con thuộc 1 môn: ⚽ bóng đá 5 / 7 / 11, 🏸 cầu lông, 🎾 tennis, 🏓 pickleball, 🏀 bóng rổ, 🏐 bóng chuyền, 🏓 bóng bàn.
- _(P2)_ **Sân ghép**: 1 sân 7 = 2 sân 5 ghép lại → đặt sân 7 thì khoá cả 2 sân 5 và ngược lại.

### 4.2. Đơn vị thời gian & giá

- Đặt theo **slot 1 giờ** (đủ cho đa số môn; cầu lông/pickleball có thể mở rộng slot 30 phút ở GĐ 2).
- Giờ đặt phải nằm trong giờ mở cửa, không đặt giờ đã qua, tối đa trước **30 ngày**.
- **Giá** = Σ giá từng giờ, mỗi giờ lấy theo quy tắc:
  1. Cuối tuần (T7, CN) → giá cuối tuần (nếu có)
  2. Giờ cao điểm (mặc định 17h–22h, chủ sân chỉnh) → giá cao điểm
  3. Còn lại → giá thường
- Voucher trừ sau cùng; phí sàn tính trên giá trị thực thu.

### 4.3. Vòng đời đơn đặt

```
           ┌─ chủ sân từ chối / người chơi huỷ / hết hạn giữ chỗ ─► CANCELLED
PENDING ───┤
           └─ chủ sân xác nhận (hoặc tự động) ─► CONFIRMED ─┬─ check-in / qua giờ ─► COMPLETED ─► (đánh giá)
                                                             ├─ huỷ theo chính sách ─► CANCELLED
                                                             └─ không đến ─► NO_SHOW (trừ uy tín)
```

### 4.4. Chống trùng lịch (quan trọng nhất)

- Ràng buộc: cùng sân con, cùng ngày, các đơn **khác** `cancelled` không được giao nhau về giờ.
- Kiểm tra + ghi trong **cùng một transaction** ở server (bản production: Postgres `EXCLUDE USING gist` hoặc khoá dòng) → hai người bấm đặt cùng lúc chỉ một người thành công, người kia nhận lỗi “giờ vừa có người đặt”.
- Lịch khoá (bảo trì) cũng là một loại đơn đặc biệt → dùng chung luật.

### 4.5. Chính sách huỷ (mặc định, chủ sân có thể chỉnh)

| Thời điểm huỷ      | Kết quả                                                   |
| ------------------ | --------------------------------------------------------- |
| ≥ 24h trước giờ đá | Hoàn 100% cọc                                             |
| 2h – 24h           | Hoàn 50% cọc                                              |
| < 2h               | Không được huỷ trên app, liên hệ sân                      |
| Không đến          | Đánh dấu bùng, trừ điểm uy tín; 3 lần bùng → bắt buộc cọc |

### 4.6. Thanh toán

- **P0**: trả tại sân / chuyển khoản thủ công (hiện số TK + mã đơn làm nội dung CK).
- **P1**: cổng VNPay / MoMo / ZaloPay; đặt cọc 30% hoặc trả 100%; webhook cập nhật trạng thái; hoàn tiền tự động.
- **Đối soát**: sàn thu tiền → trừ hoa hồng → chi trả chủ sân theo tuần.

### 4.7. Mô hình doanh thu

1. **Hoa hồng 5–10%** trên đơn online (đơn walk-in chủ sân tự nhập **miễn phí** → khuyến khích dùng app làm công cụ chính).
2. **Gói Pro** chủ sân (thu theo tháng): nhiều cụm sân, nhân viên, báo cáo nâng cao, nhắc lịch Zalo/SMS.
3. **Quảng cáo**: đẩy sân lên đầu kết quả, banner.

### 4.8. Ghép kèo (điểm khác biệt)

- Người đã đặt sân đăng tin: môn, trình độ (yếu/TB/khá/giỏi), cần thêm _n_ người hoặc tìm đội đối, chia tiền/người.
- Người khác xin vào → chủ tin duyệt → khi đủ người tin đóng lại.
- Tạo cộng đồng, tăng tần suất quay lại app.

---

## 5. Mô hình dữ liệu

```
users          (id, name, phone UNIQUE, email, password_hash, role[player|owner|staff|admin],
                status, reputation, created_at)
venues         (id, owner_id, name, slug, address, district, city, lat, lng, description,
                amenities JSON, images JSON, open_hour, close_hour, peak_start, peak_end,
                phone, bank_info, auto_confirm, status[pending|active|suspended], created_at)
courts         (id, venue_id, name, sport, surface, price, peak_price, weekend_price, active)
bookings       (id, code, court_id, user_id NULL, customer_name, customer_phone,
                date, start_hour, end_hour, subtotal, discount, total, commission,
                status, source[online|walkin|block], payment_method, payment_status,
                recurring_group, voucher_id, note, created_at, updated_at)
vouchers       (id, venue_id NULL=toàn sàn, code, type[percent|fixed], value, max_discount,
                min_order, uses_left, valid_from, valid_to)
reviews        (id, venue_id, user_id, booking_id UNIQUE, rating, comment, reply, created_at)
favorites      (user_id, venue_id)
matches        (id, booking_id, host_id, sport, level, slots_needed, price_per_person, note, status)
match_requests (id, match_id, user_id, status[pending|accepted|rejected])
notifications  (id, user_id, title, body, link, read, created_at)
staff          (venue_id, user_id, permissions)
payouts        (id, owner_id, period_from, period_to, gross, commission, net, status)
sessions       (token, user_id, created_at)
settings       (key, value)  -- tỉ lệ hoa hồng, chính sách…
```

Chỉ mục quan trọng: `bookings(court_id, date)`, `venues(district, status)`, `courts(sport)`.

---

## 6. Sơ đồ màn hình

**Web người chơi** (`/`)

- Trang chủ: ô tìm kiếm lớn, chọn môn bằng icon, “Sân gần tôi”, sân nổi bật, kèo đang tìm người
- Kết quả tìm kiếm: danh sách + bản đồ, bộ lọc
- Chi tiết cụm sân: ảnh, thông tin, bảng giá, lưới giờ, đánh giá → hộp thoại đặt sân
- Đơn của tôi (sắp tới / đã qua / đã huỷ) → chi tiết đơn, huỷ, đánh giá, tạo kèo
- Ghép kèo: danh sách kèo, đăng kèo, xin tham gia
- Thông báo, Yêu thích, Tài khoản

**Web chủ sân** (`/owner`)

- Tổng quan (dashboard) · Lịch sân · Đơn đặt · Cụm sân & sân con · Bảng giá · Voucher · Khách hàng · Đánh giá · Nhân viên · Đối soát

**Web admin** (`/admin`)

- Tổng quan sàn · Duyệt sân · Người dùng · Đơn đặt · Voucher · Cấu hình

---

## 7. Yêu cầu phi chức năng

| Nhóm          | Yêu cầu                                                                                                                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Giao diện** | Mobile-first (80% người chơi dùng điện thoại), tải trang < 2s trên 4G, có thể cài như app (PWA)                                                                                           |
| **Đồng thời** | Không bao giờ trùng lịch (transaction / ràng buộc DB)                                                                                                                                     |
| **Thời gian** | Lưu theo múi giờ Asia/Ho_Chi_Minh, tránh lệch ngày                                                                                                                                        |
| **Bảo mật**   | Băm mật khẩu (scrypt/bcrypt), token hết hạn, phân quyền ở server cho **mọi** API (chủ sân A không xem/sửa được sân B), giới hạn tần suất đăng nhập, chống XSS (escape dữ liệu người dùng) |
| **Riêng tư**  | SĐT người chơi chỉ hiện cho chủ sân có đơn liên quan                                                                                                                                      |
| **SEO**       | Trang cụm sân có URL đẹp, render phía server ở bản production để lên Google (“sân bóng quận 7”)                                                                                           |
| **Vận hành**  | Sao lưu DB hàng ngày, log lỗi, giám sát                                                                                                                                                   |

---

## 8. Kiến trúc kỹ thuật

### Bản production đề xuất

```
[Web người chơi / chủ sân / admin – Next.js (React), PWA]
                │ HTTPS REST + WebSocket (lịch realtime)
[API – NestJS hoặc Next.js API routes]
   ├─ PostgreSQL (dữ liệu chính, ràng buộc chống trùng lịch)
   ├─ Redis (giữ chỗ tạm 10 phút, cache tìm kiếm, hàng đợi)
   ├─ Lưu ảnh: S3 / Cloudflare R2
   ├─ Cổng thanh toán: VNPay, MoMo, ZaloPay (webhook)
   ├─ Thông báo: Zalo OA / SMS / Web Push / Email
   └─ Bản đồ: Google Maps hoặc OpenStreetMap
Triển khai: Vercel + Supabase/Neon, hoặc VPS Docker
```

### Bản demo sẽ build ngay (chạy được trên máy bạn, không cần cài gì thêm)

- Node.js 22 thuần (`node:http` + SQLite có sẵn) – không phụ thuộc thư viện → `node server.js` là chạy.
- Frontend HTML/CSS/JS thuần, 3 giao diện: người chơi, chủ sân, admin. Bản đồ dùng Leaflet + OpenStreetMap.
- Thiết kế API & dữ liệu giống bản production → sau này chuyển sang Next.js/Postgres không phải nghĩ lại nghiệp vụ.
- Thanh toán online và SMS/Zalo **mô phỏng** (cần tài khoản doanh nghiệp thật mới tích hợp được).

---

## 9. Rủi ro & cách xử lý

| Rủi ro                                                    | Giải pháp                                                                                           |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Chủ sân không cập nhật lịch → người chơi đến sân bị trùng | Miễn phí công cụ quản lý + nhập walk-in nhanh 2 chạm; phạt/ẩn sân bị khiếu nại trùng lịch nhiều lần |
| Người chơi bùng sân                                       | Điểm uy tín, bắt cọc với người hay bùng                                                             |
| Giao dịch “ngoài sàn” (gặp rồi tự gọi chủ sân)            | Phí thấp, lợi ích giữ lại trên app: voucher, tích điểm, ghép kèo, đánh giá                          |
| Bài toán con gà – quả trứng lúc đầu                       | Đi từ 1 quận, onboard chủ sân trước bằng công cụ quản lý miễn phí                                   |
| Đánh giá ảo                                               | Chỉ người có đơn **completed** mới được đánh giá                                                    |

---

## 10. Lộ trình

| Giai đoạn | Thời gian (ước lượng, 1–2 dev) | Nội dung                                                                                        |
| --------- | ------------------------------ | ----------------------------------------------------------------------------------------------- |
| **MVP**   | 6–8 tuần                       | Toàn bộ P0: tìm/đặt sân, lưới giờ, quản lý sân/giá/đơn, dashboard, admin duyệt sân, đánh giá    |
| **GĐ 2**  | +6 tuần                        | Thanh toán online + cọc, giữ chỗ tạm, OTP, thông báo Zalo/SMS, voucher, lịch cố định, nhân viên |
| **GĐ 3**  | +8 tuần                        | Ghép kèo, đối soát tự động, app di động, sân ghép, bán kèm dịch vụ                              |

---

## 11. Các điểm cần bạn chốt

1. **Phạm vi bản build đầu tiên** – chỉ P0, hay P0 + P1 (voucher, lịch cố định, ghép kèo, nhân viên…)?
2. **Công nghệ** – bản demo chạy ngay (Node thuần) hay dựng thẳng stack production (Next.js + PostgreSQL)?
3. Thị trường bắt đầu: thành phố nào (để làm dữ liệu mẫu & khu vực)?
4. Hoa hồng bao nhiêu %, có bắt buộc đặt cọc không?
5. Tên thương hiệu (tạm gọi **SanGo**).
