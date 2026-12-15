IF DB_ID('OneCircleDB') IS NULL
BEGIN
    CREATE DATABASE OneCircleDB;
END;
GO

USE OneCircleDB;
GO

-- ==========================================
-- 1. BANG TAI KHOAN
-- ==========================================

IF OBJECT_ID('dbo.Users', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        id INT IDENTITY(1,1) PRIMARY KEY,
        fullName NVARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        passwordHash VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'customer',

        CONSTRAINT CK_Users_Role
        CHECK (role IN ('admin', 'staff', 'customer'))
    );
END;
GO

-- ==========================================
-- 2. BANG MON THE THAO
-- ==========================================

IF OBJECT_ID('dbo.Sports', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Sports (
        code VARCHAR(50) PRIMARY KEY,
        name NVARCHAR(100) NOT NULL
    );
END;
GO

-- ==========================================
-- 3. BANG SAN THE THAO
-- ==========================================

IF OBJECT_ID('dbo.Fields', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Fields (
        id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(150) NOT NULL,
        sport VARCHAR(50) NOT NULL,
        price DECIMAL(18,2) NOT NULL,
        image NVARCHAR(500),
        location NVARCHAR(255),
        active BIT NOT NULL DEFAULT 1,

        FOREIGN KEY (sport)
        REFERENCES dbo.Sports(code),

        CHECK (price >= 0)
    );
END;
GO

-- ==========================================
-- 4. BANG DAT SAN
-- ==========================================

IF OBJECT_ID('dbo.Bookings', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Bookings (
        id INT IDENTITY(1,1) PRIMARY KEY,
        userId INT NOT NULL,
        fieldId INT NOT NULL,
        fieldName NVARCHAR(150) NOT NULL,

        date DATE NOT NULL,
        startTime TIME NOT NULL,
        endTime TIME NOT NULL,

        total DECIMAL(18,2) NOT NULL,
        deposit DECIMAL(18,2) DEFAULT 0,

        customerName NVARCHAR(100),
        customerPhone VARCHAR(20),
        customerEmail VARCHAR(150),

        note NVARCHAR(500),

        paymentMethod NVARCHAR(50),
        paymentStatus NVARCHAR(50),
        bookingStatus NVARCHAR(50),

        FOREIGN KEY (userId)
        REFERENCES dbo.Users(id),

        FOREIGN KEY (fieldId)
        REFERENCES dbo.Fields(id),

        CHECK (endTime > startTime),
        CHECK (total >= 0),
        CHECK (deposit >= 0)
    );
END;
GO

PRINT N'Khoi tao OneCircleDB thanh cong!';
GO