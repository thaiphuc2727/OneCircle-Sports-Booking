USE OneCircleDB;
GO

-- DANH SACH TAI KHOAN

SELECT
    id,
    fullName,
    phone,
    email,
    role
FROM dbo.Users
ORDER BY id DESC;
GO

-- DANH SACH ADMIN

SELECT
    id,
    fullName,
    email,
    role
FROM dbo.Users
WHERE role = 'admin';
GO

-- DANH SACH KHACH HANG

SELECT
    id,
    fullName,
    phone,
    email,
    role
FROM dbo.Users
WHERE role = 'customer';
GO

-- THONG KE TAI KHOAN

SELECT
    role,
    COUNT(*) AS TongTaiKhoan
FROM dbo.Users
GROUP BY role;
GO