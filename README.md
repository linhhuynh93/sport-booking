# SanGo – Nền tảng đặt sân thể thao

Kết nối **người chơi** với **chủ sân** (bóng đá, cầu lông, tennis, pickleball, bóng rổ, bóng chuyền…),
kèm hệ thống quản lý sân cho chủ sân và trang quản trị nền tảng.

4 tiến trình chạy **tách biệt hoàn toàn** (mỗi site một bản build, một cổng riêng, dùng chung API):

| Thành phần | Production              | Dev (Vite)              | Dành cho                                                                            |
| ---------- | ----------------------- | ----------------------- | ----------------------------------------------------------------------------------- |
| API        | `http://localhost:4000` | `http://localhost:4000` | REST `/api/*` – chỉ phục vụ dữ liệu, không phục vụ giao diện                        |
| Đặt sân    | `http://localhost:3000` | `http://localhost:5173` | Người chơi: tìm sân, đặt, huỷ, đánh giá, ghép kèo, giải đấu, HLV, SanGo+            |
| Chủ sân    | `http://localhost:3001` | `http://localhost:5174` | Lịch sân, đơn, khách vãng lai, giá, dịch vụ bán thêm, giải đấu, doanh thu, đối soát |
| Quản trị   | `http://localhost:3002` | `http://localhost:5175` | Duyệt sân, người dùng, doanh thu sàn, phân quyền admin phụ, bật/tắt chức năng       |

Mỗi site web là một máy chủ tĩnh nhỏ (`apps/web/serve.mjs`) chuyển tiếp `/api` sang API (`API_URL`).
Địa chỉ public của từng site cấu hình bằng `PLAYER_URL`, `OWNER_URL`, `ADMIN_URL` (dùng cho link chéo giữa các site).

Mở rộng theo giai đoạn (bật/tắt trong Admin → _Bật/tắt chức năng_): [docs/GIAI_DOAN.md](docs/GIAI_DOAN.md).
Phân quyền chi tiết cho admin phụ và nhân viên chủ sân: [docs/PHAN_QUYEN.md](docs/PHAN_QUYEN.md).

Phân tích nghiệp vụ đầy đủ: [docs/PHAN_TICH.md](docs/PHAN_TICH.md).

## Tổ chức & website riêng

Mỗi cụm sân thuộc một **tổ chức** (thương hiệu chủ sân). Một tổ chức có nhiều cụm sân và nhiều thành viên
với vai trò **chủ sở hữu / quản lý / nhân viên**; một người có thể thuộc nhiều tổ chức (đổi ở góc trái trang Chủ sân).
Mỗi tổ chức có website riêng dùng chung hệ thống đặt sân:

| Cách truy cập  | Ví dụ                                                                     |
| -------------- | ------------------------------------------------------------------------- |
| Đường dẫn      | `http://localhost:3000/o/thanhcong`                                       |
| Tên miền con   | `http://thanhcong.localhost:3000` (production: `thanhcong.<ROOT_DOMAIN>`) |
| Tên miền riêng | Chủ sân trỏ CNAME về máy chủ, khai báo trong _Cài đặt tổ chức_            |

Thiết kế chi tiết: [docs/TO_CHUC.md](docs/TO_CHUC.md).

## Kiếm tiền

Phân tích đầy đủ 15 nguồn thu và lộ trình: [docs/KIEM_TIEN.md](docs/KIEM_TIEN.md). Đã có sẵn:

| Nguồn thu               | Ở đâu                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| Hoa hồng đơn online     | 10% gói Miễn phí, 7% Pro, 5% Doanh nghiệp. Trừ khi đối soát                               |
| Gói dịch vụ chủ sân     | Chủ sân → _Gói dịch vụ_: Pro 299k, Doanh nghiệp 799k/tháng, trả trước 6/12 tháng giảm giá |
| Đẩy sân lên top         | Chủ sân → _Gói dịch vụ_: 7 ngày 99k, 30 ngày 299k, sân gắn nhãn "Tài trợ"                 |
| Phí tiện ích người chơi | 2.000đ/đơn online, admin chỉnh trong _Cấu hình_ (0 = tắt)                                 |
| Banner nhãn hàng        | Admin → _Banner nhãn hàng_: vị trí, nhắm theo môn, đo lượt hiển thị/bấm/CTR               |
| Báo cáo doanh thu sàn   | Admin → _Doanh thu sàn_: doanh thu theo nguồn, theo ngày, MRR, hoá đơn chờ xác nhận       |

Chưa có cổng thanh toán nên chủ sân **chuyển khoản theo mã hoá đơn** (`HD…`), admin đối chiếu sao kê rồi bấm
_Đã nhận tiền_ để kích hoạt. Số tài khoản nhận tiền chỉnh trong _Cấu hình_ của admin.

## Chạy bằng Docker (khuyên dùng)

```bash
docker compose up -d --build        # production: api :4000, player :3000, owner :3001, admin :3002
docker compose -f docker-compose.dev.yml up   # dev, hot reload: :5173 / :5174 / :5175
```

CSDL là **PostgreSQL 17** (service `postgres`, dữ liệu trong volume `sango-pg`, không mở cổng ra ngoài).
Lần đầu khởi động API tự tạo bảng và dữ liệu mẫu. Xoá toàn bộ dữ liệu: `docker compose down -v`.
Chạy thật: đặt mật khẩu CSDL bằng biến `POSTGRES_PASSWORD` trước khi `docker compose up`.
Biến môi trường `ROOT_DOMAIN` (mặc định `localhost`) là tên miền gốc cho website con của tổ chức.

## Chạy trực tiếp bằng Node (cần Node 22+ và PostgreSQL)

```bash
docker compose -f docker-compose.dev.yml up -d postgres   # PostgreSQL dev tại localhost:5432 (sango/sango)
npm install
npm run dev          # API :4000 + 3 Vite dev server :5173 (người chơi) :5174 (chủ sân) :5175 (quản trị)
npm run build && npm start   # production: API :4000 + 3 site :3000 / :3001 / :3002
# chạy riêng từng site: node apps/web/serve.mjs owner 3001  (sau khi build)
npm run db:reset     # xoá toàn bộ dữ liệu, lần chạy API sau tự tạo lại dữ liệu mẫu
```

Kết nối CSDL qua `DATABASE_URL` (mặc định `postgres://sango:sango@localhost:5432/sango`), số kết nối tối đa `DB_POOL_SIZE` (mặc định 10).

## Tài khoản demo

| Vai trò                | Số điện thoại                          | Mật khẩu  |
| ---------------------- | -------------------------------------- | --------- |
| Quản trị viên chính    | 0900000000                             | admin123  |
| Admin phụ (CSKH)       | 0908888888                             | admin123  |
| Chủ sân                | 0911111111 · 0922222222 · 0933333333   | owner123  |
| Người chơi             | 0944444444 … 0999999999                | player123 |
| Quản lý (Thành Công)   | 0901111111                             | staff123  |
| Nhân viên (Thành Công) | 0902222222 – vai trò "Thu ngân", 1 cụm | staff123  |
| HLV / hội viên SanGo+  | 0944444444                             | player123 |
| Nhân viên doanh nghiệp | 0966666666 · 0977777777                | player123 |

Mã giảm giá mẫu: `SANGO10`, `NEWUSER`, `THANHCONG20`.
Thanh toán online và SMS/OTP đang **mô phỏng** – cần tích hợp VNPay/MoMo và nhà cung cấp SMS khi chạy thật.

## Cấu trúc

```
packages/shared     Kiểu dữ liệu TypeScript dùng chung FE ↔ BE
apps/api            Node 22 + Express 5 + zod + PostgreSQL (pg)
  src/config        Biến môi trường
  src/db            Kết nối, schema, dữ liệu mẫu
  src/lib           Tiện ích: lỗi HTTP, thời gian VN, mật khẩu, validate
  src/middleware    Xác thực, phân quyền, rate limit, xử lý lỗi
  src/modules/*     Mỗi nghiệp vụ: *.routes.ts → *.service.ts → *.repository.ts
  src/jobs          Tác vụ định kỳ (tự hoàn thành / huỷ đơn quá hạn)
apps/web            React 19 + Vite + React Router + TanStack Query
  src/shared        UI dùng chung, API client, auth, layout dashboard
  src/sites/player  Site người chơi
  src/sites/owner   Site chủ sân
  src/sites/admin   Site quản trị
```

## Chất lượng mã

```bash
npm run check        # typecheck + ESLint (strict type-checked) + Prettier
npm run lint:fix
npm run format
```

## Quy tắc nghiệp vụ chính

- Giá theo giờ: cuối tuần → cao điểm → thường. Chống đặt trùng trong transaction.
- Đặt cố định hàng tuần tối đa 12 tuần.
- Huỷ trước 24h hoàn 100%, sau đó hoàn 50%; không cho huỷ khi còn dưới 2h (admin chỉnh được).
- Bỏ sân không báo: trừ 15 điểm uy tín; dưới 70 điểm phải thanh toán trước.
- Hoa hồng nền tảng 10% chỉ tính trên đơn đặt online; khách vãng lai chủ sân tự thêm không mất phí.
