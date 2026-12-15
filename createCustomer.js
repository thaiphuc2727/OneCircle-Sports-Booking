
require("dotenv").config();

const sql = require("mssql");
const bcrypt = require("bcryptjs");

const config = {
    server: process.env.DB_SERVER || "127.0.0.1",
    port: Number(process.env.DB_PORT || 1433),
    database: process.env.DB_DATABASE || "OneCircleDB",
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,

    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

async function createCustomer() {

    let pool;

    try {

        pool = await sql.connect(config);

        console.log("Ket noi SQL Server thanh cong!");

        const fullName = "Khách hàng One Circle";
        const phone = "0901234567";
        const email = "customer@onecircle.vn";
        const password = "Customer@123";

        const passwordHash = await bcrypt.hash(password, 10);

        await pool.request()

            .input("fullName", sql.NVarChar(100), fullName)
            .input("phone", sql.NVarChar(20), phone)
            .input("email", sql.NVarChar(150), email)
            .input("passwordHash", sql.NVarChar(255), passwordHash)

            .query(`
                IF EXISTS (
                    SELECT 1
                    FROM dbo.Users
                    WHERE email = @email
                )
                BEGIN
                    IF EXISTS (
                        SELECT 1 FROM dbo.Users
                        WHERE email = @email
                        AND role = 'customer'
                    )
                    BEGIN
                        UPDATE dbo.Users
                        SET passwordHash = @passwordHash
                        WHERE email = @email;
                    END
                    ELSE
                    BEGIN
                        THROW 50001, 'Email da thuoc tai khoan khac', 1;
                    END
                END
                ELSE
                BEGIN
                    INSERT INTO dbo.Users (
                        fullName,
                        phone,
                        email,
                        passwordHash,
                        role
                    )
                    VALUES (
                        @fullName,
                        @phone,
                        @email,
                        @passwordHash,
                        'customer'
                    );
                END
            `);

        const result = await pool.request()

            .input("email", sql.NVarChar(150), email)

            .query(`
                SELECT id, fullName, email,
                       passwordHash, role
                FROM dbo.Users
                WHERE email = @email
            `);

        const customer = result.recordset[0];

        if (!customer) {
            throw new Error("Khong tim thay khach hang");
        }

        const validPassword = await bcrypt.compare(
            password,
            customer.passwordHash
        );

        if (!validPassword || customer.role !== "customer") {
            throw new Error("Kiem tra tai khoan that bai");
        }

        console.log("==================================");
        console.log("TAO KHACH HANG THANH CONG");
        console.log("==================================");
        console.log("ID       :", customer.id);
        console.log("Ho ten   :", customer.fullName);
        console.log("Email    :", customer.email);
        console.log("Quyen    :", customer.role);
        console.log("Bcrypt   :", validPassword);
        console.log("==================================");

    } catch (error) {

        console.error("LOI:", error.message);
        process.exitCode = 1;

    } finally {

        if (pool) {
            await pool.close();
        }

    }
}

createCustomer();
