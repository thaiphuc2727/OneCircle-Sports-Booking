# One Circle – Hệ thống đặt sân thể thao trực tuyến

Ứng dụng web đặt sân thể thao trực tuyến và quản lý cụm sân tại TP. Cam Ranh (Node.js, Express, SQL Server).

## Công nghệ sử dụng
- **Frontend:** HTML5, CSS3, JavaScript (ES6+), Fetch API
- **Backend:** Node.js, Express v4.22, `express-session`, `bcryptjs`, `express-rate-limit`, `nodemailer`
- **Database:** Microsoft SQL Server (`OneCircleDB`), thư viện `mssql`

## Cài đặt & Khởi chạy
1. **Database:** Chạy `database/OneCircleDB.sql` và `database/PasswordResets.sql` trên SQL Server (cổng 1433). Tạo SQL Login `onecircle_app` cấp quyền đọc/ghi vào `OneCircleDB`.
2. **Cấu hình:** Tạo file `backend/.env` gồm các biến: `PORT=3000`, `DB_SERVER`, `DB_USER`, `DB_PASSWORD`, `DB_DATABASE=OneCircleDB`, `SESSION_SECRET`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`.
3. **Chạy server:** Mở Terminal tại `backend/` và chạy:
   ```bash
   npm install
   node createAdmin.js
   node createCustomer.js
   npm start
Truy cập: http://localhost:3000
Tài khoản kiểm thử
Admin: thaiphuc.2703@gmail.com / Admin@123
Customer: customer@onecircle.vn / Customer@123
Tính năng chính (Hoàn thiện 100%)
Đăng ký, đăng nhập, phân quyền (customer, staff, admin) và khôi phục mật khẩu qua email (token SHA-256).
Tra cứu sân, kiểm tra lịch trống thời gian thực, đặt sân chống trùng giờ (SERIALIZABLE + UPDLOCK).
Thanh toán tiền mặt hoặc chuyển khoản đặt cọc 50% qua QR; quản trị duyệt đơn và quản lý danh mục sân.
