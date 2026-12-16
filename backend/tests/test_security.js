const { request, login, randomFutureDate, bookingBody, check, summary } = require("./helper");

(async () => {
    const fields = (await request("GET", "/api/fields")).data;
    const field = fields[0];

    console.log("KB1. Dang nhap sai mat khau");
    let r = await request("POST", "/api/login", { email: "customer@onecircle.vn", password: "SaiMatKhau!1" });
    check("Tra ve 401", r.status === 401, "ma: " + r.status);

    console.log("\nKB2. SQL Injection o form dang nhap");
    for (const payload of ["' OR 1=1 --", "admin@onecircle.vn'--", "' OR '1'='1"]) {
        r = await request("POST", "/api/login", { email: payload, password: payload });
        check("Payload [" + payload + "] bi tu choi (401)", r.status === 401 && !r.cookie, "ma: " + r.status);
    }
    r = await request("GET", "/api/availability?fieldId=1%20OR%201=1&date=2030-01-01");
    check("SQLi tren tham so fieldId bi tu choi (400)", r.status === 400, "ma: " + r.status);

    console.log("\nKB3. Truy cap khi chua dang nhap");
    r = await request("GET", "/api/bookings");
    check("GET /api/bookings -> 401", r.status === 401, "ma: " + r.status);
    r = await request("POST", "/api/bookings", bookingBody(field.id, randomFutureDate(), 8, 9));
    check("POST /api/bookings -> 401", r.status === 401, "ma: " + r.status);

    console.log("\nKB4. Phan quyen: customer goi API cua admin");
    const cookie = await login();
    r = await request("GET", "/api/users", undefined, cookie);
    check("GET /api/users -> 403", r.status === 403, "ma: " + r.status);
    r = await request("POST", "/api/users/role", { id: 1, role: "admin" }, cookie);
    check("POST /api/users/role -> 403", r.status === 403, "ma: " + r.status);
    r = await request("POST", "/api/fields", { name: "Hack", sport: "caulong", price: 1, location: "x" }, cookie);
    check("POST /api/fields -> 403", r.status === 403, "ma: " + r.status);
    r = await request("POST", "/api/bookings/1/confirm", {}, cookie);
    check("Customer xac nhan don -> 403", r.status === 403, "ma: " + r.status);

    console.log("\nKB5. Dat san trong qua khu / gio khong hop le");
    r = await request("POST", "/api/bookings", bookingBody(field.id, "2020-01-01", 8, 9), cookie);
    check("Ngay qua khu -> 400", r.status === 400, "ma: " + r.status);
    r = await request("POST", "/api/bookings", bookingBody(field.id, randomFutureDate(), 10, 9), cookie);
    check("Gio ket thuc <= gio bat dau -> 400", r.status === 400, "ma: " + r.status);
    r = await request("POST", "/api/bookings", bookingBody(field.id, randomFutureDate(), 8, 9, { paymentMethod: "Bitcoin" }), cookie);
    check("Phuong thuc thanh toan la -> 400", r.status === 400, "ma: " + r.status);
    r = await request("POST", "/api/bookings", bookingBody(field.id, randomFutureDate(), 8, 9, { customerPhone: "123" }), cookie);
    check("So dien thoai sai -> 400", r.status === 400, "ma: " + r.status);

    console.log("\nKB6. Tinh tien o server, bo qua gia tri client gui len");
    r = await request("POST", "/api/bookings",
        bookingBody(field.id, randomFutureDate(), 14, 17, { total: 1, deposit: 0, price: 1 }), cookie);
    const expectTotal = 3 * Number(field.price);
    check("Gui total=1 nhung server tinh " + expectTotal,
        r.status === 200 && Number(r.data.total) === expectTotal, "total: " + (r.data && r.data.total));
    check("Tien coc = 50% lam tron len = " + Math.ceil(expectTotal * 0.5),
        r.status === 200 && Number(r.data.deposit) === Math.ceil(expectTotal * 0.5), "deposit: " + (r.data && r.data.deposit));
    if (r.data && r.data.id) await request("POST", "/api/bookings/" + r.data.id + "/cancel", {}, cookie);

    console.log("\nKB7. Customer khong duoc xem/huy don cua nguoi khac");
    r = await request("POST", "/api/bookings/999999/cancel", {}, cookie);
    check("Huy don khong ton tai/khong thuoc ve minh -> 403 hoac 404", [403, 404].includes(r.status), "ma: " + r.status);

    console.log("\nKB8. Gioi han tan suat (rate limit)");
    if (process.argv.includes("--ratelimit")) {
        let last;
        const codes = [];
        for (let i = 0; i < 7; i++) {
            last = await request("POST", "/api/forgot-password", { email: "khongtontai" + i + "@example.com" });
            codes.push(last.status);
        }
        console.log("  Ma tra ve:", codes.join(", "));
        check("Yeu cau thu 6 tro di bi chan 429", codes.slice(5).every(c => c === 429), codes.join(","));
    } else {
        console.log("  (bo qua - them co --ratelimit de chay)");
    }
    summary();
})().catch(e => { console.error("LOI:", e.message); process.exit(1); });
