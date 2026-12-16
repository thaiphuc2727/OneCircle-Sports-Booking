USE master;
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'onecircle_app')
BEGIN
    -- DOI MAT KHAU NAY va dat giong DB_PASSWORD trong backend/.env
    CREATE LOGIN onecircle_app
        WITH PASSWORD = N'ChangeMe@12345',
             CHECK_POLICY = ON;
END;
GO

USE OneCircleDB;
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'onecircle_app')
BEGIN
    CREATE USER onecircle_app FOR LOGIN onecircle_app;
END;
GO

-- Chi cap quyen doc/ghi du lieu, KHONG cap quyen sua cau truc bang
ALTER ROLE db_datareader ADD MEMBER onecircle_app;
ALTER ROLE db_datawriter ADD MEMBER onecircle_app;
GO

-- ---------- PHAN 2: BO MON THE THAO ----------
MERGE dbo.Sports AS t
USING (VALUES
    ('caulong', N'Cầu lông'),
    ('bongro',  N'Bóng rổ'),
    ('dabanh',  N'Đá bóng')
) AS s(code, name)
ON t.code = s.code
WHEN NOT MATCHED THEN INSERT (code, name) VALUES (s.code, s.name);
GO

-- ---------- PHAN 3: SAN MAU (chi them khi bang Fields dang rong) ----------
IF NOT EXISTS (SELECT 1 FROM dbo.Fields)
BEGIN
    INSERT INTO dbo.Fields (name, sport, price, image, location, active) VALUES
    (N'Sân cầu lông One Circle 01', 'caulong',  70000,
     N'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),
    (N'Sân cầu lông One Circle 02', 'caulong',  80000,
     N'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),
    (N'Sân cầu lông One Circle 03', 'caulong',  90000,
     N'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),

    (N'Sân bóng rổ One Circle 01',  'bongro',  100000,
     N'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),
    (N'Sân bóng rổ One Circle 02',  'bongro',  120000,
     N'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),
    (N'Sân bóng rổ One Circle 03',  'bongro',  160000,
     N'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),

    (N'Sân bóng đá One Circle 01',  'dabanh',  180000,
     N'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),
    (N'Sân bóng đá One Circle 02',  'dabanh',  200000,
     N'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1),
    (N'Sân bóng đá One Circle 03',  'dabanh',  220000,
     N'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=900&q=85', N'Cam Ranh, Khánh Hòa', 1);
END;
GO

SELECT s.name AS MonTheThao, COUNT(f.id) AS SoSan
FROM dbo.Sports s LEFT JOIN dbo.Fields f ON f.sport = s.code
GROUP BY s.name;
GO

PRINT N'Seed du lieu thanh cong! Nho: tai khoan admin/customer tao bang node createAdmin.js va createCustomer.js';
GO
