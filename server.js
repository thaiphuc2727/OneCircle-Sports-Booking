
require("dotenv").config();

const express = require("express");
const sql = require("mssql");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const path = require("path");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = Number(process.env.PORT || 3000);

// ==========================================
// 1. CAU HINH HE THONG
// ==========================================

app.disable("x-powered-by");

app.use(express.json({
    limit: "100kb"
}));

const production =
    process.env.NODE_ENV === "production";

if (production) {
    app.set("trust proxy", 1);
}

if (!process.env.SESSION_SECRET) {
    throw new Error("Thieu SESSION_SECRET trong file .env");
}

app.use(session({

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    cookie: {

        httpOnly: true,

        secure: production,

        sameSite: "lax",

        maxAge: 24 * 60 * 60 * 1000

    }

}));

app.use("/api", (req, res, next) => {

    res.setHeader("Cache-Control", "no-store");

    next();

});

// ==========================================
// 2. KET NOI SQL SERVER
// ==========================================

const pool = new sql.ConnectionPool({

    server: process.env.DB_SERVER || "127.0.0.1",

    port: Number(process.env.DB_PORT || 1433),

    user: process.env.DB_USER,

    password: process.env.DB_PASSWORD,

    database: process.env.DB_DATABASE || "OneCircleDB",

    options: {

        encrypt: false,

        trustServerCertificate: true

    },

    pool: {

        max: 10,

        min: 0,

        idleTimeoutMillis: 30000

    }

});

pool.on("error", error => {

    console.error("SQL Server:", error.message);

});

async function q(query, params = {}, source = pool) {

    const request = new sql.Request(source);

    for (const [key, value] of Object.entries(params)) {

        request.input(key, value);

    }

    const result = await request.query(query);

    return result.recordset || [];

}

// ==========================================
// 3. HAM HO TRO
// ==========================================

function fail(message, status = 400) {

    throw Object.assign(
        new Error(message),
        { status }
    );

}

function route(method, url, fn) {

    app[method]("/api" + url, async (req, res) => {

        try {

            await fn(req, res);

        } catch (error) {

            console.error(
                req.method,
                req.path,
                error.message
            );

            if (res.headersSent) return;

            if ([2601, 2627].includes(error.number)) {

                return res.status(409).json({

                    error: "Dữ liệu đã tồn tại"

                });

            }

            if (error.number === 547) {

                return res.status(400).json({

                    error: "Dữ liệu không hợp lệ hoặc đang được sử dụng"

                });

            }

            res.status(error.status || 500).json({

                error: error.status
                    ? error.message
                    : "Lỗi xử lý dữ liệu"

            });

        }

    });

}

function text(value) {

    return String(value ?? "").trim();

}

function normalizeEmail(value) {

    return text(value).toLowerCase();

}

function validEmail(email) {

    return email.length <= 150 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

}

function validPhone(phone) {

    return /^0\d{9}$/.test(phone);

}

function validPassword(password) {

    return typeof password === "string" &&
        password.length >= 8 &&
        Buffer.byteLength(password, "utf8") <= 72;

}

function validDate(date) {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {

        return false;

    }

    const value = new Date(date + "T00:00:00Z");

    return !Number.isNaN(value.getTime()) &&
        value.toISOString().slice(0, 10) === date;

}

function validTime(time) {

    return /^(?:[01]\d|2[0-3]):00$/.test(time);

}

function validId(value) {

    const id = Number(value);

    if (
        !Number.isInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {

        fail("Mã dữ liệu không hợp lệ");

    }

    return id;

}

function timeToMinutes(time) {

    const [hour, minute] =
        time.split(":").map(Number);

    return hour * 60 + minute;

}

function vietnamNow() {

    return new Date(
        Date.now() + 7 * 60 * 60 * 1000
    ).toISOString();

}

function publicUser(user) {

    return {

        id: user.id,

        fullName: user.fullName,

        email: user.email,

        role: user.role

    };

}

// ==========================================
// 4. KIEM TRA DANG NHAP VA PHAN QUYEN
// ==========================================

async function getSessionUser(req) {

    if (!req.session.user) {

        return null;

    }

    const rows = await q(`

        SELECT id, fullName, email, role
        FROM Users
        WHERE id = @id

    `, {

        id: req.session.user.id

    });

    if (!rows.length) {

        delete req.session.user;

        return null;

    }

    const user = publicUser(rows[0]);

    req.session.user = user;

    return user;

}

async function auth(req, roles = []) {

    const user = await getSessionUser(req);

    if (!user) {

        fail("Vui lòng đăng nhập", 401);

    }

    if (
        roles.length &&
        !roles.includes(user.role)
    ) {

        fail("Bạn không có quyền truy cập", 403);

    }

    return user;

}

// ==========================================
// 5. GIOI HAN YEU CAU
// ==========================================

function createLimiter(limit) {

    return rateLimit({

        windowMs: 15 * 60 * 1000,

        limit,

        standardHeaders: true,

        legacyHeaders: false,

        message: {

            error: "Quá nhiều yêu cầu. Vui lòng thử lại sau."

        }

    });

}

app.use("/api/login", createLimiter(20));

app.use("/api/register", createLimiter(10));

app.use("/api/forgot-password", createLimiter(5));

app.use("/api/reset-password", createLimiter(5));

// ==========================================
// 6. CAU HINH EMAIL
// ==========================================

const transporter = nodemailer.createTransport({

    host: process.env.MAIL_HOST || "smtp.gmail.com",

    port: Number(process.env.MAIL_PORT || 587),

    secure: Number(process.env.MAIL_PORT || 587) === 465,

    requireTLS: true,

    auth: {

        user: process.env.MAIL_USER,

        pass: process.env.MAIL_PASS

    }

});

// ==========================================
// 7. KIEM TRA TAI KHOAN
// ==========================================

route("get", "/me", async (req, res) => {

    const user = await getSessionUser(req);

    res.json(user);

});

// ==========================================
// 8. DANG KY
// ==========================================

route("post", "/register", async (req, res) => {

    const fullName = text(req.body.fullName);

    const phone = text(req.body.phone);

    const email = normalizeEmail(req.body.email);

    const password = req.body.password;

    if (!fullName || fullName.length > 100) {

        fail("Họ tên không hợp lệ");

    }

    if (!validPhone(phone)) {

        fail("Số điện thoại không hợp lệ");

    }

    if (!validEmail(email)) {

        fail("Email không hợp lệ");

    }

    if (!validPassword(password)) {

        fail("Mật khẩu phải có ít nhất 8 ký tự và không quá 72 byte");

    }

    const existing = await q(`

        SELECT id
        FROM Users
        WHERE email = @email

    `, { email });

    if (existing.length) {

        fail("Email đã được đăng ký", 409);

    }

    const passwordHash =
        await bcrypt.hash(password, 12);

    try {

        await q(`

            INSERT INTO Users
            (
                fullName,
                phone,
                email,
                passwordHash,
                role
            )
            VALUES
            (
                @fullName,
                @phone,
                @email,
                @passwordHash,
                'customer'
            )

        `, {

            fullName,

            phone,

            email,

            passwordHash

        });

    } catch (error) {

        if ([2601, 2627].includes(error.number)) {

            fail("Email đã được đăng ký", 409);

        }

        throw error;

    }

    res.json({

        ok: true,

        message: "Đăng ký thành công"

    });

});

// ==========================================
// 9. DANG NHAP
// ==========================================

route("post", "/login", async (req, res) => {

    const email = normalizeEmail(req.body.email);

    const password = req.body.password;

    if (
        !validEmail(email) ||
        typeof password !== "string" ||
        !password ||
        Buffer.byteLength(password, "utf8") > 72
    ) {

        fail("Email hoặc mật khẩu không đúng", 401);

    }

    const rows = await q(`

        SELECT *
        FROM Users
        WHERE email = @email

    `, { email });

    const user = rows[0];

    if (
        !user ||
        !await bcrypt.compare(
            password,
            user.passwordHash
        )
    ) {

        fail("Email hoặc mật khẩu không đúng", 401);

    }

    await new Promise((resolve, reject) => {

        req.session.regenerate(error => {

            error ? reject(error) : resolve();

        });

    });

    req.session.user = publicUser(user);

    await new Promise((resolve, reject) => {

        req.session.save(error => {

            error ? reject(error) : resolve();

        });

    });

    res.json(req.session.user);

});

// ==========================================
// 10. DANG XUAT
// ==========================================

route("post", "/logout", async (req, res) => {

    await new Promise((resolve, reject) => {

        req.session.destroy(error => {

            error ? reject(error) : resolve();

        });

    });

    res.clearCookie("connect.sid", {

        path: "/",

        httpOnly: true,

        sameSite: "lax",

        secure: production

    });

    res.json({

        ok: true,

        message: "Đăng xuất thành công"

    });

});

// ==========================================
// 11. QUEN MAT KHAU
// ==========================================

route("post", "/forgot-password", async (req, res) => {

    const email = normalizeEmail(req.body.email);

    if (!validEmail(email)) {

        fail("Email không hợp lệ");

    }

    if (
        !process.env.MAIL_USER ||
        !process.env.MAIL_PASS
    ) {

        fail("Hệ thống gửi email chưa được cấu hình", 503);

    }

    const response = {

        ok: true,

        message: "Nếu email tồn tại, liên kết đặt lại mật khẩu sẽ được gửi."

    };

    const users = await q(`

        SELECT id, email, fullName
        FROM Users
        WHERE email = @email

    `, { email });

    if (!users.length) {

        return res.json(response);

    }

    const user = users[0];

    const token =
        crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const transaction = new sql.Transaction(pool);

    await transaction.begin(
        sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    try {

        await q(`

            SELECT id
            FROM Users WITH (UPDLOCK, HOLDLOCK)
            WHERE id = @userId

        `, {

            userId: user.id

        }, transaction);

        await q(`

            UPDATE PasswordResets
            SET used = 1
            WHERE userId = @userId
              AND used = 0

        `, {

            userId: user.id

        }, transaction);

        await q(`

            INSERT INTO PasswordResets
            (
                userId,
                tokenHash,
                expiresAt,
                used
            )
            VALUES
            (
                @userId,
                @tokenHash,
                DATEADD(MINUTE, 15, SYSUTCDATETIME()),
                0
            )

        `, {

            userId: user.id,

            tokenHash

        }, transaction);

        await transaction.commit();

    } catch (error) {

        await transaction.rollback().catch(() => {});

        throw error;

    }

    const appUrl = (
        process.env.APP_URL ||
        "http://localhost:" + PORT
    ).replace(/\/+$/, "");

    const resetUrl =
        appUrl +
        "/datlaimatkhau.html?token=" +
        encodeURIComponent(token);

    try {

        await transporter.sendMail({

            from: process.env.MAIL_FROM ||
                process.env.MAIL_USER,

            to: user.email,

            subject: "One Circle - Đặt lại mật khẩu",

            text:
                "Xin chào " + user.fullName + "\n\n" +
                "Bạn vừa yêu cầu đặt lại mật khẩu.\n\n" +
                resetUrl + "\n\n" +
                "Liên kết có hiệu lực trong 15 phút.\n" +
                "Nếu không yêu cầu, hãy bỏ qua email này."

        });

    } catch (error) {

        console.error(
            "Loi gui email:",
            error.message
        );

        await q(`

            UPDATE PasswordResets
            SET used = 1
            WHERE tokenHash = @tokenHash

        `, { tokenHash });

    }

    res.json(response);

});

// ==========================================
// 12. DAT LAI MAT KHAU
// ==========================================

route("post", "/reset-password", async (req, res) => {

    const token = text(req.body.token);

    const password =
        req.body.password ?? req.body.newPassword;

    if (!/^[a-f0-9]{64}$/i.test(token)) {

        fail("Liên kết không hợp lệ");

    }

    if (!validPassword(password)) {

        fail("Mật khẩu phải có ít nhất 8 ký tự và không quá 72 byte");

    }

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const passwordHash =
        await bcrypt.hash(password, 12);

    const transaction = new sql.Transaction(pool);

    await transaction.begin();

    try {

        const rows = await q(`

            UPDATE PasswordResets

            SET used = 1

            OUTPUT INSERTED.userId

            WHERE tokenHash = @tokenHash
              AND used = 0
              AND expiresAt > SYSUTCDATETIME()

        `, {

            tokenHash

        }, transaction);

        if (!rows.length) {

            fail("Liên kết đã hết hạn hoặc đã được sử dụng");

        }

        const userId = rows[0].userId;

        await q(`

            UPDATE Users
            SET passwordHash = @passwordHash
            WHERE id = @userId

        `, {

            passwordHash,

            userId

        }, transaction);

        await q(`

            UPDATE PasswordResets
            SET used = 1
            WHERE userId = @userId

        `, {

            userId

        }, transaction);

        await transaction.commit();

    } catch (error) {

        await transaction.rollback().catch(() => {});

        throw error;

    }

    res.json({

        ok: true,

        message: "Đặt lại mật khẩu thành công"

    });

});

// ==========================================
// 13. THONG TIN TAI KHOAN
// ==========================================

route("get", "/profile", async (req, res) => {

    const user = await auth(req);

    const rows = await q(`

        SELECT id, fullName, phone, email, role

        FROM Users

        WHERE id = @id

    `, {

        id: user.id

    });

    if (!rows.length) {

        fail("Không tìm thấy tài khoản", 404);

    }

    res.json(rows[0]);

});

// ==========================================
// 14. CAP NHAT TAI KHOAN
// ==========================================

route("put", "/profile", async (req, res) => {

    const user = await auth(req);

    const fullName = text(req.body.fullName);

    const phone = text(req.body.phone);

    if (!fullName || fullName.length > 100) {

        fail("Họ tên không hợp lệ");

    }

    if (!validPhone(phone)) {

        fail("Số điện thoại không hợp lệ");

    }

    await q(`

        UPDATE Users

        SET fullName = @fullName,
            phone = @phone

        WHERE id = @id

    `, {

        fullName,

        phone,

        id: user.id

    });

    req.session.user.fullName = fullName;

    res.json({

        ok: true,

        message: "Cập nhật tài khoản thành công"

    });

});

// ==========================================
// 15. DOI MAT KHAU
// ==========================================

route("post", "/password", async (req, res) => {

    const user = await auth(req);

    const oldPassword = req.body.oldPassword;

    const newPassword = req.body.newPassword;

    if (
        typeof oldPassword !== "string" ||
        Buffer.byteLength(oldPassword, "utf8") > 72 ||
        !validPassword(newPassword)
    ) {

        fail("Mật khẩu không hợp lệ");

    }

    if (oldPassword === newPassword) {

        fail("Mật khẩu mới phải khác mật khẩu hiện tại");

    }

    const rows = await q(`

        SELECT passwordHash
        FROM Users
        WHERE id = @id

    `, {

        id: user.id

    });

    if (
        !rows.length ||
        !await bcrypt.compare(
            oldPassword,
            rows[0].passwordHash
        )
    ) {

        fail("Mật khẩu hiện tại không đúng");

    }

    const passwordHash =
        await bcrypt.hash(newPassword, 12);

    const transaction = new sql.Transaction(pool);

    await transaction.begin();

    try {

        const updated = await q(`

            UPDATE Users

            SET passwordHash = @passwordHash

            OUTPUT INSERTED.id

            WHERE id = @id
              AND passwordHash = @oldHash

        `, {

            passwordHash,

            oldHash: rows[0].passwordHash,

            id: user.id

        }, transaction);

        if (!updated.length) {

            fail("Mật khẩu đã thay đổi. Vui lòng thử lại", 409);

        }

        await q(`

            UPDATE PasswordResets
            SET used = 1
            WHERE userId = @id

        `, {

            id: user.id

        }, transaction);

        await transaction.commit();

    } catch (error) {

        await transaction.rollback().catch(() => {});

        throw error;

    }

    res.json({

        ok: true,

        message: "Đổi mật khẩu thành công"

    });

});

// ==========================================
// 16. DANH SACH LOAI SAN
// ==========================================

route("get", "/sports", async (req, res) => {

    const sports = await q(`

        SELECT code, name

        FROM Sports

        ORDER BY name

    `);

    res.json(sports);

});

// ==========================================
// 17. THEM LOAI SAN
// ==========================================

route("post", "/sports", async (req, res) => {

    await auth(req, ["admin"]);

    const code = text(req.body.code).toLowerCase();

    const name = text(req.body.name);

    if (
        !/^[a-z0-9_-]{1,30}$/.test(code) ||
        !name ||
        name.length > 100
    ) {

        fail("Thông tin loại sân không hợp lệ");

    }

    const existing = await q(`

        SELECT code
        FROM Sports
        WHERE code = @code

    `, { code });

    if (existing.length) {

        fail("Mã loại sân đã tồn tại", 409);

    }

    await q(`

        INSERT INTO Sports (code, name)

        VALUES (@code, @name)

    `, {

        code,

        name

    });

    res.json({

        ok: true,

        message: "Thêm loại sân thành công"

    });

});

// ==========================================
// 18. SUA LOAI SAN
// ==========================================

route("put", "/sports/:code", async (req, res) => {

    await auth(req, ["admin"]);

    const code = text(req.params.code);

    const name = text(req.body.name);

    if (!name || name.length > 100) {

        fail("Tên loại sân không hợp lệ");

    }

    const rows = await q(`

        UPDATE Sports

        SET name = @name

        OUTPUT INSERTED.code

        WHERE code = @code

    `, {

        code,

        name

    });

    if (!rows.length) {

        fail("Không tìm thấy loại sân", 404);

    }

    res.json({

        ok: true,

        message: "Cập nhật loại sân thành công"

    });

});

// ==========================================
// 19. XOA LOAI SAN
// ==========================================

route("delete", "/sports/:code", async (req, res) => {

    await auth(req, ["admin"]);

    const code = text(req.params.code);

    const fields = await q(`

        SELECT id
        FROM Fields
        WHERE sport = @code

    `, { code });

    if (fields.length) {

        fail("Không thể xóa loại sân đang được sử dụng");

    }

    const rows = await q(`

        DELETE FROM Sports

        OUTPUT DELETED.code

        WHERE code = @code

    `, { code });

    if (!rows.length) {

        fail("Không tìm thấy loại sân", 404);

    }

    res.json({

        ok: true,

        message: "Xóa loại sân thành công"

    });

});

// ==========================================
// 20. DANH SACH SAN CHO KHACH HANG
// ==========================================

route("get", "/fields", async (req, res) => {

    const fields = await q(`

        SELECT
            f.*,
            s.name AS sportName

        FROM Fields f

        INNER JOIN Sports s
            ON f.sport = s.code

        WHERE f.active = 1

        ORDER BY f.id

    `);

    res.json(fields);

});

// ==========================================
// 21. DANH SACH SAN CHO ADMIN
// ==========================================

route("get", "/admin/fields", async (req, res) => {

    await auth(req, ["admin", "staff"]);

    const fields = await q(`

        SELECT
            f.*,
            s.name AS sportName

        FROM Fields f

        INNER JOIN Sports s
            ON f.sport = s.code

        ORDER BY f.id

    `);

    res.json(fields);

});

// ==========================================
// 22. KIEM TRA THONG TIN SAN
// ==========================================

async function validateField(body) {

    const name = text(body.name);

    const sport = text(body.sport);

    const price = Number(body.price);

    const image = text(body.image);

    const location = text(body.location);

    const active = body.active === undefined
        ? true
        : body.active;

    if (
        !name ||
        name.length > 150 ||
        !sport ||
        !Number.isInteger(price) ||
        price <= 0 ||
        price > 2147483647 ||
        !location ||
        typeof active !== "boolean"
    ) {

        fail("Thông tin sân không hợp lệ");

    }

    const sports = await q(`

        SELECT code
        FROM Sports
        WHERE code = @sport

    `, { sport });

    if (!sports.length) {

        fail("Loại sân không tồn tại");

    }

    return {

        name,

        sport,

        price,

        image,

        location,

        active

    };

}

// ==========================================
// 23. THEM SAN
// ==========================================

route("post", "/fields", async (req, res) => {

    await auth(req, ["admin"]);

    const data = await validateField(req.body);

    const rows = await q(`

        INSERT INTO Fields
        (
            name,
            sport,
            price,
            image,
            location,
            active
        )

        OUTPUT INSERTED.id

        VALUES
        (
            @name,
            @sport,
            @price,
            @image,
            @location,
            @active
        )

    `, data);

    res.json({

        ok: true,

        id: rows[0].id,

        message: "Thêm sân thành công"

    });

});

// ==========================================
// 24. SUA SAN
// ==========================================

route("put", "/fields/:id", async (req, res) => {

    await auth(req, ["admin"]);

    const id = validId(req.params.id);

    const data = await validateField(req.body);

    const rows = await q(`

        UPDATE Fields

        SET name = @name,
            sport = @sport,
            price = @price,
            image = @image,
            location = @location,
            active = @active

        OUTPUT INSERTED.id

        WHERE id = @id

    `, {

        ...data,

        id

    });

    if (!rows.length) {

        fail("Không tìm thấy sân", 404);

    }

    res.json({

        ok: true,

        message: "Cập nhật sân thành công"

    });

});

// ==========================================
// 25. AN SAN
// ==========================================

route("delete", "/fields/:id", async (req, res) => {

    await auth(req, ["admin"]);

    const id = validId(req.params.id);

    const rows = await q(`

        UPDATE Fields

        SET active = 0

        OUTPUT INSERTED.id

        WHERE id = @id

    `, { id });

    if (!rows.length) {

        fail("Không tìm thấy sân", 404);

    }

    res.json({

        ok: true,

        message: "Đã ẩn sân"

    });

});

// ==========================================
// 26. KIEM TRA LICH TRONG
// ==========================================

route("get", "/availability", async (req, res) => {

    const fieldId = validId(req.query.fieldId);

    const date = text(req.query.date);

    if (!validDate(date)) {

        fail("Ngày đặt sân không hợp lệ");

    }

    const bookings = await q(`

        SELECT
            CONVERT(VARCHAR(5), startTime, 108) AS startTime,
            CONVERT(VARCHAR(5), endTime, 108) AS endTime

        FROM Bookings

        WHERE fieldId = @fieldId
          AND date = CAST(@date AS DATE)
          AND bookingStatus <> 'DaHuy'

        ORDER BY startTime

    `, {

        fieldId,

        date

    });

    res.json(bookings);

});

// ==========================================
// 27. DAT SAN
// ==========================================

route("post", "/bookings", async (req, res) => {

    const user = await auth(req, ["customer"]);

    const fieldId = validId(req.body.fieldId);

    const date = text(req.body.date);

    const startTime = text(req.body.startTime);

    const endTime = text(req.body.endTime);

    const customerName = text(req.body.customerName);

    const customerPhone = text(req.body.customerPhone);

    const customerEmail = normalizeEmail(
        req.body.customerEmail || user.email
    );

    const note = text(req.body.note);

    const paymentMethod = text(req.body.paymentMethod);

    if (!validDate(date)) {

        fail("Ngày đặt sân không hợp lệ");

    }

    if (
        !validTime(startTime) ||
        !validTime(endTime)
    ) {

        fail("Khung giờ không hợp lệ");

    }

    const start = timeToMinutes(startTime);

    const end = timeToMinutes(endTime);

    if (end <= start) {

        fail("Giờ kết thúc phải lớn hơn giờ bắt đầu");

    }

    const now = vietnamNow();

    if (
        date + "T" + startTime + ":00" <=
        now.slice(0, 19)
    ) {

        fail("Không thể đặt sân trong quá khứ");

    }

    if (
        !customerName ||
        !validPhone(customerPhone) ||
        !validEmail(customerEmail)
    ) {

        fail("Thông tin khách hàng không hợp lệ");

    }

    if (
        !["TienMat", "ChuyenKhoan"]
            .includes(paymentMethod)
    ) {

        fail("Phương thức thanh toán không hợp lệ");

    }

    const transaction = new sql.Transaction(pool);

    await transaction.begin(
        sql.ISOLATION_LEVEL.SERIALIZABLE
    );

    let result;

    try {

        // KHOA SAN DE CHONG TRUNG LICH

        const fields = await q(`

            SELECT id, name, price, active

            FROM Fields WITH (UPDLOCK, HOLDLOCK)

            WHERE id = @fieldId

        `, {

            fieldId

        }, transaction);

        const field = fields[0];

        if (!field || !field.active) {

            fail("Sân không tồn tại hoặc đã ngừng hoạt động", 404);

        }

        // KIEM TRA TRUNG KHUNG GIO

        const existing = await q(`

            SELECT id

            FROM Bookings WITH (UPDLOCK, HOLDLOCK)

            WHERE fieldId = @fieldId

              AND date = CAST(@date AS DATE)

              AND bookingStatus <> 'DaHuy'

              AND startTime < CAST(@endTime AS TIME)

              AND endTime > CAST(@startTime AS TIME)

        `, {

            fieldId,

            date,

            startTime,

            endTime

        }, transaction);

        if (existing.length) {

            fail("Khung giờ này đã được đặt. Vui lòng chọn giờ khác", 409);

        }

        // TINH TIEN TU DATABASE

        const hours = (end - start) / 60;

        const total = hours * Number(field.price);

        if (
            !Number.isSafeInteger(total) ||
            total > 2147483647
        ) {

            fail("Tổng tiền không hợp lệ");

        }

        const transfer =
            paymentMethod === "ChuyenKhoan";

        const deposit = transfer
            ? Math.ceil(total * 0.5)
            : 0;

        const paymentStatus = transfer
            ? "ChoXacNhan"
            : "ChuaThanhToan";

        const bookingStatus = transfer
            ? "ChoXacNhanChuyenKhoan"
            : "ChoXacNhan";

        const booking = {

            userId: user.id,

            fieldId,

            fieldName: field.name,

            date,

            startTime,

            endTime,

            total,

            deposit,

            customerName,

            customerPhone,

            customerEmail,

            note,

            paymentMethod,

            paymentStatus,

            bookingStatus

        };

        const rows = await q(`

            INSERT INTO Bookings
            (
                userId,
                fieldId,
                fieldName,
                date,
                startTime,
                endTime,
                total,
                deposit,
                customerName,
                customerPhone,
                customerEmail,
                note,
                paymentMethod,
                paymentStatus,
                bookingStatus
            )

            OUTPUT INSERTED.id

            VALUES
            (
                @userId,
                @fieldId,
                @fieldName,
                CAST(@date AS DATE),
                CAST(@startTime AS TIME),
                CAST(@endTime AS TIME),
                @total,
                @deposit,
                @customerName,
                @customerPhone,
                @customerEmail,
                @note,
                @paymentMethod,
                @paymentStatus,
                @bookingStatus
            )

        `, booking, transaction);

        const id = rows[0].id;

        result = {

            ok: true,

            id,

            bookingId: "OC" + id,

            ...booking,

            message: "Đặt sân thành công"

        };

        await transaction.commit();

    } catch (error) {

        await transaction.rollback().catch(() => {});

        throw error;

    }

    res.json(result);

});

// ==========================================
// 28. LICH SU DAT SAN
// ==========================================

route("get", "/bookings", async (req, res) => {

    const user = await auth(req);

    let bookings;

    if (user.role === "customer") {

        bookings = await q(`

            SELECT *

            FROM Bookings

            WHERE userId = @userId

            ORDER BY id DESC

        `, {

            userId: user.id

        });

    } else if (
        ["admin", "staff"].includes(user.role)
    ) {

        bookings = await q(`

            SELECT *

            FROM Bookings

            ORDER BY id DESC

        `);

    } else {

        fail("Bạn không có quyền truy cập", 403);

    }

    res.json(bookings);

});

// ==========================================
// 29. HUY DON DAT SAN
// ==========================================

route("post", "/bookings/:id/cancel", async (req, res) => {

    const user = await auth(req, [

        "customer",

        "admin",

        "staff"

    ]);

    const id = validId(req.params.id);

    const rows = await q(`

        SELECT *
        FROM Bookings
        WHERE id = @id

    `, { id });

    const booking = rows[0];

    if (!booking) {

        fail("Không tìm thấy đơn đặt sân", 404);

    }

    if (
        user.role === "customer" &&
        booking.userId !== user.id
    ) {

        fail("Bạn không có quyền hủy đơn này", 403);

    }

    if (
        ![
            "ChoXacNhan",
            "ChoXacNhanChuyenKhoan",
            "DaXacNhan"
        ].includes(booking.bookingStatus)
    ) {

        fail("Không thể hủy đơn ở trạng thái hiện tại");

    }

    if (
        user.role === "customer" &&
        [
            "DaDatCoc",
            "DaThanhToan"
        ].includes(booking.paymentStatus)
    ) {

        fail("Vui lòng liên hệ nhân viên để hủy đơn đã nhận tiền");

    }

    const updated = await q(`

        UPDATE Bookings

        SET bookingStatus = 'DaHuy'

        OUTPUT INSERTED.id

        WHERE id = @id

          AND bookingStatus = @bookingStatus

          AND paymentStatus = @paymentStatus

    `, {

        id,

        bookingStatus: booking.bookingStatus,

        paymentStatus: booking.paymentStatus

    });

    if (!updated.length) {

        fail("Trạng thái đơn đã thay đổi. Vui lòng tải lại trang", 409);

    }

    res.json({

        ok: true,

        message: "Hủy đơn thành công"

    });

});

// ==========================================
// 30. XAC NHAN DON DAT SAN
// ==========================================

route("post", "/bookings/:id/confirm", async (req, res) => {

    await auth(req, ["admin", "staff"]);

    const id = validId(req.params.id);

    const updated = await q(`

        UPDATE Bookings

        SET bookingStatus = 'DaXacNhan',

            paymentStatus =
                CASE

                    WHEN paymentMethod = 'ChuyenKhoan'
                    THEN 'DaDatCoc'

                    ELSE paymentStatus

                END

        OUTPUT INSERTED.*

        WHERE id = @id

          AND
          (
              (
                  paymentMethod = 'TienMat'

                  AND bookingStatus = 'ChoXacNhan'

                  AND paymentStatus = 'ChuaThanhToan'
              )

              OR

              (
                  paymentMethod = 'ChuyenKhoan'

                  AND bookingStatus = 'ChoXacNhanChuyenKhoan'

                  AND paymentStatus = 'ChoXacNhan'
              )
          )

    `, { id });

    if (!updated.length) {

        fail("Đơn không tồn tại hoặc không thể xác nhận", 409);

    }

    res.json({

        ok: true,

        booking: updated[0],

        message: "Xác nhận đơn thành công"

    });

});

// ==========================================
// 31. XAC NHAN THANH TOAN
// ==========================================

route("post", "/bookings/:id/paid", async (req, res) => {

    await auth(req, ["admin", "staff"]);

    const id = validId(req.params.id);

    const updated = await q(`

        UPDATE Bookings

        SET paymentStatus = 'DaThanhToan'

        OUTPUT INSERTED.*

        WHERE id = @id

          AND bookingStatus = 'DaXacNhan'

          AND paymentStatus IN
          (
              'DaDatCoc',
              'ChuaThanhToan'
          )

    `, { id });

    if (!updated.length) {

        fail("Đơn không tồn tại hoặc không thể xác nhận thanh toán", 409);

    }

    res.json({

        ok: true,

        booking: updated[0],

        message: "Xác nhận thanh toán thành công"

    });

});

// ==========================================
// 32. QUAN LY NGUOI DUNG
// ==========================================

route("get", "/users", async (req, res) => {

    await auth(req, ["admin"]);

    const users = await q(`

        SELECT
            id,
            fullName,
            phone,
            email,
            role

        FROM Users

        ORDER BY id DESC

    `);

    res.json(users);

});

// ==========================================
// 33. PHAN QUYEN NGUOI DUNG
// ==========================================

route("post", "/users/role", async (req, res) => {

    await auth(req, ["admin"]);

    const email = normalizeEmail(req.body.email);

    const role = text(req.body.role).toLowerCase();

    if (!validEmail(email)) {

        fail("Email không hợp lệ");

    }

    if (!["customer", "staff"].includes(role)) {

        fail("Vai trò không hợp lệ");

    }

    const updated = await q(`

        UPDATE Users

        SET role = @role

        OUTPUT INSERTED.id

        WHERE email = @email

          AND role <> 'admin'

    `, {

        email,

        role

    });

    if (!updated.length) {

        fail("Không tìm thấy tài khoản hoặc không thể thay đổi quyền Admin");

    }

    res.json({

        ok: true,

        message: "Cập nhật quyền thành công"

    });

});

// ==========================================
// 34. KIEM TRA BACKEND
// ==========================================

route("get", "/health", async (req, res) => {

    await q("SELECT 1 AS connected");

    res.json({

        ok: true,

        server: "One Circle",

        database: "Connected"

    });

});

// ==========================================
// 35. KET NOI FRONTEND
// ==========================================

app.use(express.static(

    path.join(__dirname, "../frontend"),

    {

        index: false

    }

));

app.get("/", (req, res) => {

    res.redirect("/trangchu.html");

});

// ==========================================
// 36. XU LY API KHONG TON TAI
// ==========================================

app.use("/api", (req, res) => {

    res.status(404).json({

        error: "API không tồn tại"

    });

});

// ==========================================
// 37. XU LY LOI EXPRESS
// ==========================================

app.use((error, req, res, next) => {

    console.error(error.message);

    if (res.headersSent) {

        return next(error);

    }

    res.status(error.status || 500).json({

        error: error.type === "entity.parse.failed"
            ? "Dữ liệu JSON không hợp lệ"
            : "Lỗi hệ thống"

    });

});

// ==========================================
// 38. KHOI DONG SERVER
// ==========================================

async function startServer() {

    try {

        await pool.connect();

        console.log("");

        console.log("==========================================");

        console.log("         ONE CIRCLE SYSTEM");

        console.log("==========================================");

        console.log("[OK] SQL Server connected");

        console.log(
            "[OK] Database: " +
            (process.env.DB_DATABASE || "OneCircleDB")
        );

        const server = app.listen(PORT, () => {

            console.log("[OK] Backend started");

            console.log(
                "Website: http://localhost:" + PORT
            );

            console.log(
                "Admin: http://localhost:" +
                PORT + "/admin.html"
            );

            console.log(
                "API: http://localhost:" +
                PORT + "/api/health"
            );

            console.log("==========================================");

        });

        server.on("error", error => {

            console.error(
                "Loi khoi dong server:",
                error.message
            );

            process.exit(1);

        });

    } catch (error) {

        console.error("");

        console.error("[ERROR] Khong the ket noi SQL Server");

        console.error(error.message);

        process.exit(1);

    }

}

startServer();
