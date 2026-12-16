One Circle – Hệ thống đặt sân thể thao trực tuyến

Ứng dụng web đặt sân thể thao và quản lý cụm sân tại TP. Cam Ranh, Khánh Hòa. Khách hàng xem sân, kiểm tra lịch trống, đặt sân online và thanh toán tiền cọc 50% qua QR. Nhân viên và quản trị viên duyệt đơn, xác nhận thanh toán, quản lý sân và người dùng.

Công nghệ
Thành phần	Công nghệ
Frontend	HTML5, CSS3, JavaScript (ES6+), Fetch API
Backend	Node.js, Express 4, express-session, express-rate-limit, bcryptjs, nodemailer, dotenv
Cơ sở dữ liệu	Microsoft SQL Server, thư viện mssql (connection pool)
Chức năng chính

Khách hàng (customer)

Đăng ký, đăng nhập, đăng xuất, đổi mật khẩu, quên/đặt lại mật khẩu qua email
Xem danh sách sân, lọc theo môn, xem lịch trống theo ngày
Đặt sân theo khung giờ tròn (ví dụ 18:00–20:00), chọn tiền mặt hoặc chuyển khoản
Thanh toán cọc 50% bằng mã QR, xem lịch sử đặt sân, hủy đơn chưa nhận tiền

Nhân viên (staff)

Xác nhận đơn, xác nhận thanh toán đủ, hủy đơn (kể cả đơn đã nhận tiền)

Quản trị viên (admin)

Toàn bộ quyền của staff
Quản lý loại sân (môn thể thao), thêm/sửa/ẩn sân
Xem danh sách người dùng và phân quyền (customer, staff, admin)
Cấu trúc thư mục
OneCircle/
├── backend/
│   ├── server.js            # Máy chủ Express và toàn bộ API
│   ├── createAdmin.js       # Tạo tài khoản admin mẫu
│   ├── createCustomer.js    # Tạo tài khoản customer mẫu
│   ├── tests/               # Script kiểm thử (đặt trùng giờ, bảo mật)
│   ├── .env.example         # Mẫu cấu hình
│   └── package.json
├── frontend/                # Giao diện web (14 trang HTML + api/auth/nav/manage.js, style.css)
├── database/
│   ├── OneCircleDB.sql      # Tạo CSDL và 4 bảng chính
│   ├── PasswordResets.sql   # Bảng token đặt lại mật khẩu
│   ├── SeedData.sql         # Tài khoản SQL riêng và dữ liệu mẫu
│   ├── CheckDatabase.sql    # Kiểm tra ràng buộc dữ liệu
│   └── CheckUsers.sql
└── README.md
Cơ sở dữ liệu

Gồm 5 bảng: Users, Sports, Fields, Bookings, PasswordResets.

Users.role chỉ nhận admin, staff, customer (CHECK); email là UNIQUE
Fields.sport tham chiếu Sports.code; Bookings tham chiếu Users và Fields
Bookings có CHECK: endTime > startTime, total >= 0, deposit >= 0
PasswordResets.tokenHash UNIQUE, tự xóa khi xóa người dùng (ON DELETE CASCADE)
Cài đặt và chạy

Yêu cầu: Node.js 18 trở lên, Microsoft SQL Server (bật TCP/IP, cổng 1433).

1. Cơ sở dữ liệu

Mở SQL Server Management Studio, đăng nhập bằng sa và chạy lần lượt:

database/OneCircleDB.sql
database/PasswordResets.sql
database/SeedData.sql (tạo login onecircle_app, 3 môn và 9 sân mẫu)

Trước khi chạy SeedData.sql, đổi mật khẩu ChangeMe@12345 thành mật khẩu của bạn.

2. Cấu hình
bash
cd backend
cp .env.example .env

Mở .env và điền:

Biến	Ý nghĩa
PORT, APP_URL	Cổng và địa chỉ website (mặc định 3000, http://localhost:3000)
DB_SERVER, DB_PORT, DB_DATABASE, DB_USER, DB_PASSWORD	Kết nối SQL Server (dùng onecircle_app)
SESSION_SECRET	Chuỗi ngẫu nhiên dài. Tạo bằng node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS, MAIL_FROM	SMTP gửi email khôi phục mật khẩu (Gmail dùng App Password)
3. Khởi động
bash
npm install
node createAdmin.js
node createCustomer.js
npm start

Mở trình duyệt: http://localhost:3000. Trang quản trị: http://localhost:3000/admin.html.

Tài khoản demo
Vai trò	Email	Mật khẩu
Admin	do createAdmin.js tạo (xem trong file)	xem trong file
Customer	customer@onecircle.vn	Customer@123

Đổi mật khẩu các tài khoản này trước khi triển khai thật.

Luồng đặt sân
Khách đặt sân
 ├─ Tiền mặt:     ChoXacNhan ───────────────┐
 └─ Chuyển khoản: ChoXacNhanChuyenKhoan ────┤  staff/admin xác nhận
                  (cọc 50%)                 ▼
                                        DaXacNhan ── xác nhận thanh toán đủ ──► DaThanhToan
 Hủy đơn ──► DaHuy
Trạng thái thanh toán	Ý nghĩa
ChuaThanhToan	Đặt tiền mặt, chưa thu
ChoXacNhan	Chuyển khoản, chờ nhân viên đối chiếu tiền cọc
DaDatCoc	Đã nhận cọc 50%
DaThanhToan	Đã thanh toán đủ

Quy tắc hủy đơn: khách chỉ hủy được đơn của mình khi chưa nhận tiền; đơn đã nhận cọc hoặc đã thanh toán phải do staff/admin hủy.

API

Tất cả endpoint có tiền tố /api.

Nhóm	Phương thức và đường dẫn	Quyền
Tài khoản	POST /register, POST /login, POST /logout, GET /me	Công khai
Mật khẩu	POST /forgot-password, POST /reset-password	Công khai
Hồ sơ	GET /profile, PUT /profile, POST /password	Đã đăng nhập
Loại sân	GET /sports	Công khai
	POST /sports, PUT /sports/:code, DELETE /sports/:code	Admin
Sân	GET /fields, GET /availability?fieldId=&date=	Công khai
	GET /admin/fields, POST /fields, PUT /fields/:id, DELETE /fields/:id	Admin
Đặt sân	POST /bookings	Customer
	GET /bookings	Đã đăng nhập (customer thấy đơn của mình)
	POST /bookings/:id/cancel	Customer (đơn của mình), staff, admin
	POST /bookings/:id/confirm, POST /bookings/:id/paid	Staff, admin
Người dùng	GET /users, POST /users/role	Admin
Hệ thống	GET /health	Công khai

Lỗi trả về dạng JSON { "error": "..." } kèm mã HTTP: 400 dữ liệu sai, 401 chưa đăng nhập, 403 không đủ quyền, 404 không tìm thấy, 409 xung đột (đặt trùng giờ, đổi trạng thái), 429 vượt giới hạn tần suất.

Bảo mật
Mật khẩu băm bcryptjs (salt 12); phiên đăng nhập bằng cookie httpOnly, sameSite=lax, tạo lại phiên khi đăng nhập
Truy vấn SQL dùng tham số hóa (chống SQL Injection)
Phân quyền theo vai trò ở mọi API quản trị
Giới hạn tần suất (15 phút): đăng nhập 20 lần, đăng ký 10 lần, quên/đặt lại mật khẩu 5 lần
Token đặt lại mật khẩu: 32 byte ngẫu nhiên, lưu dạng SHA-256, hiệu lực 15 phút, dùng một lần
Tiền thuê và tiền cọc luôn do server tính (cọc = Math.ceil(tổng × 50%)), bỏ qua giá trị client gửi lên
Chống đặt trùng giờ

Khi đặt sân, server mở transaction mức cô lập SERIALIZABLE, khóa bản ghi sân và các đơn cùng ngày bằng UPDLOCK, HOLDLOCK, rồi kiểm tra chồng lấn thời gian (startTime < endMoi AND endTime > startMoi, bỏ qua đơn DaHuy). Khi nhiều người đặt cùng một khung giờ cùng lúc, chỉ một yêu cầu thành công, các yêu cầu còn lại nhận mã 409.

Kiểm thử

Chạy server (npm start), mở terminal khác tại thư mục backend/:

bash
node tests/test_concurrency.js 8        # 8 yêu cầu đặt trùng giờ đồng thời
node tests/test_security.js             # đăng nhập, SQL Injection, phân quyền, dữ liệu sai, tính tiền
node tests/test_security.js --ratelimit # thêm kiểm thử giới hạn tần suất (chạy cuối, rồi khởi động lại server)

Script in [PASS] hoặc [FAIL] cho từng kiểm tra. Có thể dùng biến môi trường BASE_URL, TEST_EMAIL, TEST_PASSWORD để đổi địa chỉ server và tài khoản kiểm thử. Mỗi lần chạy test_concurrency.js dùng khoảng 8 lượt đăng nhập, trong khi giới hạn đăng nhập là 20 lượt mỗi 15 phút.

Lưu ý khi triển khai
Không đưa file .env lên GitHub (đã có trong .gitignore)
Đặt NODE_ENV=production để bật cookie secure khi chạy qua HTTPS
Dùng mật khẩu riêng, mạnh cho tài khoản SQL onecircle_app và SESSION_SECRET
Tác giả

Đồ án năm 2 – Sinh viên thực hiện: 