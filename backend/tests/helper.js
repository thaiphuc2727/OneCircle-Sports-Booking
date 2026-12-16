const BASE = process.env.BASE_URL || "http://localhost:3000";
const CUSTOMER_EMAIL = process.env.TEST_EMAIL || "customer@onecircle.vn";
const CUSTOMER_PASSWORD = process.env.TEST_PASSWORD || "Customer@123";

async function request(method, path, body, cookie) {
    const headers = { "Content-Type": "application/json" };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(BASE + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* khong co body */ }
    const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    return { status: res.status, data, cookie: setCookie[0] ? setCookie[0].split(";")[0] : null };
}

async function login(email = CUSTOMER_EMAIL, password = CUSTOMER_PASSWORD) {
    const r = await request("POST", "/api/login", { email, password });
    if (r.status !== 200 || !r.cookie) {
        throw new Error("Dang nhap that bai (" + r.status + "): " + JSON.stringify(r.data));
    }
    return r.cookie;
}

// Ngay ngau nhien trong 40-300 ngay toi, tranh dung du lieu that
function randomFutureDate() {
    const d = new Date(Date.now() + (40 + Math.floor(Math.random() * 260)) * 86400000);
    return d.toISOString().slice(0, 10);
}

const pad = h => String(h).padStart(2, "0") + ":00";

function bookingBody(fieldId, date, startH, endH, extra = {}) {
    return {
        fieldId, date,
        startTime: pad(startH), endTime: pad(endH),
        customerName: "Test Concurrency",
        customerPhone: "0901234567",
        customerEmail: CUSTOMER_EMAIL,
        paymentMethod: "ChuyenKhoan",
        note: "AUTO TEST - co the xoa",
        ...extra
    };
}

let pass = 0, failCount = 0;
function check(name, ok, detail = "") {
    if (ok) { pass++; console.log("  [PASS] " + name); }
    else { failCount++; console.log("  [FAIL] " + name + (detail ? "  -> " + detail : "")); }
}
function summary() {
    console.log("\nKet qua: " + pass + " dat, " + failCount + " khong dat");
    process.exit(failCount ? 1 : 0);
}

module.exports = { request, login, randomFutureDate, bookingBody, check, summary, BASE };
