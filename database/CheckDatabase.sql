USE OneCircleDB;
GO

-- KIEM TRA CAC BANG

SELECT TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE';
GO

-- KIEM TRA TAI KHOAN

SELECT
    id,
    fullName,
    phone,
    email,
    role
FROM dbo.Users;
GO

-- KIEM TRA MON THE THAO

SELECT * FROM dbo.Sports;
GO

-- KIEM TRA SAN

SELECT * FROM dbo.Fields;
GO

-- KIEM TRA DON DAT SAN

SELECT * FROM dbo.Bookings;
GO

-- KIEM TRA YEU CAU DAT LAI MAT KHAU

SELECT
    id,
    userId,
    expiresAt,
    used,
    createdAt
FROM dbo.PasswordResets;
GO

-- THONG KE HE THONG

SELECT
    (SELECT COUNT(*) FROM dbo.Users)
        AS TongTaiKhoan,

    (SELECT COUNT(*) FROM dbo.Users
     WHERE role = 'customer')
        AS TongKhachHang,

    (SELECT COUNT(*) FROM dbo.Sports)
        AS TongMonTheThao,

    (SELECT COUNT(*) FROM dbo.Fields)
        AS TongSan,

    (SELECT COUNT(*) FROM dbo.Bookings)
        AS TongDonDatSan;
GO