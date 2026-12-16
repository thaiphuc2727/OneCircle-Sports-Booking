const { request, login, randomFutureDate, bookingBody, check, summary } = require("./helper");

(async () => {
    const N = Math.min(Number(process.argv[2]) || 8, 15); // gioi han login 20 lan/15 phut
    console.log("=== TEST DAT SAN DONG THOI (" + N + " request) ===");

    const fields = (await request("GET", "/api/fields")).data;
    if (!Array.isArray(fields) || !fields.length) throw new Error("Chua co san nao. Chay SeedData.sql truoc.");
    const field = fields[0];
    const date = randomFutureDate();
    console.log("San: " + field.name + " (id " + field.id + "), ngay " + date + ", khung 18:00-20:00\n");

    // Moi request dung 1 phien dang nhap rieng
    const cookies = [];
    for (let i = 0; i < N; i++) cookies.push(await login());

    // TH1: N request CUNG KHUNG GIO, ban cung luc
    console.log("Kich ban 1: " + N + " request cung khung 18-20h");
    const results = await Promise.all(
        cookies.map(c => request("POST", "/api/bookings", bookingBody(field.id, date, 18, 20), c))
    );
    const ok = results.filter(r => r.status === 200);
    const conflict = results.filter(r => r.status === 409);
    console.log("  Ma tra ve:", results.map(r => r.status).join(", "));
    check("Dung 1 request thanh cong (200)", ok.length === 1, "thuc te: " + ok.length);
    check("Cac request con lai bi tu choi 409", conflict.length === N - 1, "thuc te: " + conflict.length);

    const av = await request("GET", "/api/availability?fieldId=" + field.id + "&date=" + date);
    const slot = (av.data || []).filter(b => b.startTime === "18:00" && b.endTime === "20:00");
    check("Database chi co 1 don o khung 18-20h", slot.length === 1, "thuc te: " + slot.length);

    // TH2: khung GIO CHONG LAN mot phan (19-21h) khi 18-20h da co
    console.log("\nKich ban 2: khung chong lan 19-21h");
    const overlap = await request("POST", "/api/bookings", bookingBody(field.id, date, 19, 21), cookies[0]);
    check("Khung chong lan bi tu choi 409", overlap.status === 409, "ma tra ve: " + overlap.status);

    // TH3: khung KE NHAU (20-22h) phai duoc phep
    console.log("\nKich ban 3: khung ke nhau 20-22h");
    const adjacent = await request("POST", "/api/bookings", bookingBody(field.id, date, 20, 22), cookies[0]);
    check("Khung ke nhau duoc dat thanh cong 200", adjacent.status === 200, "ma tra ve: " + adjacent.status);

    // Don dep: huy cac don vua tao de khong ton lich that
    for (const r of [ok[0], adjacent]) {
        if (r && r.data && r.data.id) await request("POST", "/api/bookings/" + r.data.id + "/cancel", {}, cookies[0]);
    }
    console.log("\n(Da huy cac don test vua tao)");
    summary();
})().catch(e => { console.error("LOI:", e.message); process.exit(1); });
