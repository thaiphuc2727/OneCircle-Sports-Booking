USE OneCircleDB;
GO

IF OBJECT_ID('dbo.PasswordResets', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.PasswordResets (
        id INT IDENTITY(1,1) PRIMARY KEY,

        userId INT NOT NULL,

        tokenHash VARCHAR(64) NOT NULL UNIQUE,

        expiresAt DATETIME2 NOT NULL,

        used BIT NOT NULL DEFAULT 0,

        createdAt DATETIME2 NOT NULL
        DEFAULT SYSUTCDATETIME(),

        FOREIGN KEY (userId)
        REFERENCES dbo.Users(id)
        ON DELETE CASCADE
    );
END;
GO

PRINT N'Khoi tao PasswordResets thanh cong!';
GO