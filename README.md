# One Circle – Hệ thống đặt sân thể thao trực tuyến

## 1. Giới thiệu

One Circle là website hỗ trợ đặt sân thể thao trực tuyến và quản lý cụm sân tại TP. Cam Ranh, Khánh Hòa.

Website giúp khách hàng xem danh sách sân, kiểm tra lịch trống, đặt sân theo khung giờ và thanh toán tiền cọc 50% qua mã QR. Ngoài ra, nhân viên và quản trị viên có thể quản lý đơn đặt sân, xác nhận thanh toán và quản lý thông tin sân.

## 2. Công nghệ sử dụng

- **Frontend:** HTML5, CSS3, JavaScript (ES6+), Fetch API.
- **Backend:** Node.js, Express 4.
- **Cơ sở dữ liệu:** Microsoft SQL Server.
- **Xác thực và bảo mật:** express-session, bcryptjs, express-rate-limit.
- **Gửi email:** Nodemailer.
- **Cấu hình môi trường:** dotenv.
- **Kết nối database:** mssql (Connection Pool).

## 3. Chức năng chính

**Khách hàng (Customer)**

- Đăng ký, đăng nhập, đăng xuất và đổi mật khẩu.
- Quên mật khẩu và đặt lại mật khẩu qua email.
- Xem danh sách sân, lọc theo môn thể thao.
- Kiểm tra lịch trống theo ngày.
- Đặt sân và chọn hình thức thanh toán.
- Thanh toán tiền cọc 50% qua mã QR.
- Xem lịch sử và hủy đơn khi đủ điều kiện.

**Nhân viên (Staff)**

- Xem và xử lý đơn đặt sân.
- Xác nhận đơn và xác nhận thanh toán.
- Hủy đơn đặt sân.

**Quản trị viên (Admin)**

- Có các quyền của nhân viên.
- Quản lý môn thể thao và sân.
- Thêm, sửa và ẩn sân.
- Xem danh sách người dùng và phân quyền tài khoản.

## 4. Cấu trúc thư mục

```text
OneCircle/
├── backend/
│   ├── tests/
│   ├── .env.example
│   ├── createAdmin.js
│   ├── createCustomer.js
│   ├── package.json
│   └── server.js
│
├── database/
│   ├── OneCircleDB.sql
│   ├── PasswordResets.sql
│   ├── SeedData.sql
│   ├── CheckDatabase.sql
│   └── CheckUsers.sql
│
├── frontend/
│   ├── images/
│   ├── các trang HTML
│   ├── các file JavaScript
│   └── style.css
│
└── README.md
```

- `backend`: Xử lý API, đăng nhập, đặt sân và kết nối cơ sở dữ liệu.
- `frontend`: Chứa giao diện website và các chức năng phía người dùng.
- `database`: Chứa các file SQL để tạo và kiểm tra cơ sở dữ liệu.

## 5. Cơ sở dữ liệu

Dự án sử dụng Microsoft SQL Server với 5 bảng chính:

- `Users`: Lưu thông tin tài khoản và vai trò người dùng.
- `Sports`: Lưu danh sách môn thể thao.
- `Fields`: Lưu thông tin sân.
- `Bookings`: Lưu thông tin đặt sân và thanh toán.
- `PasswordResets`: Lưu thông tin đặt lại mật khẩu.

Cơ sở dữ liệu có các ràng buộc về email, vai trò tài khoản, thời gian đặt sân và liên kết giữa các bảng để hạn chế dữ liệu không hợp lệ.

## 6. Cài đặt và chạy chương trình

### Yêu cầu

- Node.js 18 trở lên.
- Microsoft SQL Server.
- SQL Server Management Studio (SSMS).

### Bước 1: Tạo cơ sở dữ liệu

Mở SSMS và chạy lần lượt các file:

1. `database/OneCircleDB.sql`
2. `database/PasswordResets.sql`
3. `database/SeedData.sql`

Trước khi chạy `SeedData.sql`, hãy thay mật khẩu mẫu bằng mật khẩu riêng.

### Bước 2: Cấu hình Backend

Mở Terminal tại thư mục dự án:

```bash
cd backend
```

Tạo file `.env` từ file mẫu:

```bash
Copy-Item .env.example .env
```

Mở `.env` và điền thông tin kết nối SQL Server, cấu hình session và SMTP gửi email.

### Bước 3: Cài đặt và khởi động

```bash
npm install
node createAdmin.js
node createCustomer.js
npm start
```

Sau khi server khởi động, truy cập:

- Website: http://localhost:3000
- Trang quản trị: http://localhost:3000/admin.html

## 7. Tài khoản dùng thử

**Admin**
- Tài khoản được tạo bằng `createAdmin.js`.
- Thông tin đăng nhập xem trong file tương ứng.

**Customer**
- Email: `customer@onecircle.vn`
- Mật khẩu: `Customer@123`

Đây là tài khoản mẫu dùng để kiểm tra các chức năng của hệ thống. Nên thay đổi mật khẩu trước khi triển khai thực tế.

## 8. Thông tin dự án

- **Tên dự án:** One Circle – Hệ thống đặt sân thể thao trực tuyến.
- **Mục đích:** Xây dựng website đặt sân trực tuyến và quản lý hoạt động của cụm sân thể thao.
- **Tác giả:** Đồ án năm 2 – Sinh viên thực hiện: [Nguyễn Thái Phúc-2474801030045], [Đặng Nguyễn Đăng Khoa-2474801030031] .
