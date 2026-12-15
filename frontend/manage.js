
// ==========================================
// ONE CIRCLE - QUAN LY HE THONG
// ==========================================

const root = document.querySelector("main");

// ==========================================
// 1. HAM HO TRO GIAO DIEN
// ==========================================

function el(tag, text, parent = root) {

    const element = document.createElement(tag);

    element.textContent = text;

    parent.appendChild(element);

    return element;

}

function btn(label, action, parent = root) {

    const button = el("button", label, parent);

    button.type = "button";

    button.onclick = async function () {

        if (button.disabled) return;

        button.disabled = true;

        try {

            await action();

        } catch (error) {

            console.error(error);

            alert(error.message);

        } finally {

            button.disabled = false;

        }

    };

    return button;

}

function money(value) {

    return Number(value || 0)
        .toLocaleString("vi-VN") + " đ";

}

function input(label, value = "", type = "text") {

    const container = el("label", label);

    const element = document.createElement("input");

    element.type = type;

    element.value = value || "";

    container.appendChild(element);

    return element;

}

function validPassword(password) {

    return typeof password === "string" &&
        password.length >= 8 &&
        new TextEncoder().encode(password).length <= 72;

}

function formatTime(value) {

    const text = String(value || "");

    const match = text.match(
        /(?:T|^)(\d{2}:\d{2})/
    );

    return match ? match[1] : text;

}

// ==========================================
// 2. DINH DANG TRANG THAI
// ==========================================

function bookingStatusText(status) {

    const statuses = {

        ChoXacNhan: "Chờ xác nhận",

        ChoXacNhanChuyenKhoan:
            "Chờ xác nhận chuyển khoản",

        DaXacNhan: "Đã xác nhận",

        DaHuy: "Đã hủy"

    };

    return statuses[status] || status;

}

function paymentStatusText(status) {

    const statuses = {

        ChuaThanhToan: "Chưa thanh toán",

        ChoXacNhan: "Chờ xác nhận",

        DaDatCoc: "Đã đặt cọc",

        DaThanhToan: "Đã thanh toán"

    };

    return statuses[status] || status;

}

function roleText(role) {

    const roles = {

        admin: "Quản trị viên",

        staff: "Nhân viên",

        customer: "Khách hàng"

    };

    return roles[role] || role;

}

// ==========================================
// 3. KIEM TRA PHAN QUYEN
// ==========================================

async function requireRole(roles = []) {

    const result = await api("/me");

    const user = result?.user || result;

    if (!user || !user.id || !user.role) {

        location.replace("dangnhap.html");

        throw new Error("Vui lòng đăng nhập");

    }

    user.role = String(user.role)
        .trim()
        .toLowerCase();

    if (
        roles.length > 0 &&
        !roles.includes(user.role)
    ) {

        throw new Error(
            "Bạn không có quyền truy cập"
        );

    }

    return user;

}

// ==========================================
// 4. QUAN LY TAI KHOAN CA NHAN
// ==========================================

async function profilePage() {

    await requireRole([
        "customer",
        "staff",
        "admin"
    ]);

    const profile = await api("/profile");

    el("p", "Email: " + profile.email);

    el("p", "Vai trò: " + roleText(profile.role));

    const fullName = input(
        "Họ và tên",
        profile.fullName
    );

    const phone = input(
        "Số điện thoại",
        profile.phone || "",
        "tel"
    );

    btn("Lưu thông tin", async function () {

        const name = fullName.value.trim();

        const phoneNumber = phone.value.trim();

        if (!name) {

            alert("Vui lòng nhập họ và tên");

            return;

        }

        if (!/^0\d{9}$/.test(phoneNumber)) {

            alert("Số điện thoại không hợp lệ");

            return;

        }

        await api("/profile", "PUT", {

            fullName: name,

            phone: phoneNumber

        });

        alert("Cập nhật thông tin thành công");

        location.reload();

    });

    // DOI MAT KHAU

    el("h2", "Đổi mật khẩu");

    const oldPassword = input(
        "Mật khẩu hiện tại",
        "",
        "password"
    );

    const newPassword = input(
        "Mật khẩu mới",
        "",
        "password"
    );

    const confirmPassword = input(
        "Xác nhận mật khẩu",
        "",
        "password"
    );

    btn("Đổi mật khẩu", async function () {

        if (!oldPassword.value) {

            alert("Vui lòng nhập mật khẩu hiện tại");

            return;

        }

        if (!validPassword(newPassword.value)) {

            alert(
                "Mật khẩu mới phải có ít nhất 8 ký tự " +
                "và không quá 72 byte"
            );

            return;

        }

        if (
            newPassword.value !==
            confirmPassword.value
        ) {

            alert("Mật khẩu xác nhận không khớp");

            return;

        }

        if (
            oldPassword.value ===
            newPassword.value
        ) {

            alert(
                "Mật khẩu mới phải khác mật khẩu hiện tại"
            );

            return;

        }

        await api("/password", "POST", {

            oldPassword: oldPassword.value,

            newPassword: newPassword.value

        });

        alert("Đổi mật khẩu thành công");

        oldPassword.value = "";

        newPassword.value = "";

        confirmPassword.value = "";

    });

}

// ==========================================
// 5. XAC NHAN DON DAT SAN
// ==========================================

async function confirmBooking(booking) {

    const message =
        booking.paymentMethod === "ChuyenKhoan"
            ? "Bạn đã kiểm tra tiền đặt cọc thực nhận?"
            : "Bạn muốn xác nhận đơn đặt sân này?";

    if (!confirm(message)) return;

    await api(
        "/bookings/" + booking.id + "/confirm",
        "POST"
    );

    alert("Xác nhận đơn đặt sân thành công");

    location.reload();

}

// ==========================================
// 6. XAC NHAN THANH TOAN
// ==========================================

async function confirmPayment(booking) {

    if (!confirm("Bạn đã nhận đủ tiền thanh toán?")) {

        return;

    }

    await api(
        "/bookings/" + booking.id + "/paid",
        "POST"
    );

    alert("Xác nhận thanh toán thành công");

    location.reload();

}

// ==========================================
// 7. HUY DON DAT SAN
// ==========================================

async function cancelBooking(booking) {

    if (!confirm("Bạn có chắc muốn hủy đơn này?")) {

        return;

    }

    await api(
        "/bookings/" + booking.id + "/cancel",
        "POST"
    );

    alert("Đã hủy đơn đặt sân");

    location.reload();

}

// ==========================================
// 8. LICH SU DAT SAN
// ==========================================

async function bookings() {

    const user = await requireRole([
        "customer",
        "staff",
        "admin"
    ]);

    const data = await api("/bookings");

    if (!data.length) {

        el("p", "Chưa có đơn đặt sân.");

        return;

    }

    for (const booking of data) {

        const card = el("section", "");

        el(
            "h3",
            "OC" + booking.id +
            " - " + booking.fieldName,
            card
        );

        el(
            "p",
            "Khách hàng: " +
            booking.customerName,
            card
        );

        el(
            "p",
            "Số điện thoại: " +
            booking.customerPhone,
            card
        );

        el(
            "p",
            "Email: " +
            (booking.customerEmail || ""),
            card
        );

        el(
            "p",
            "Ngày đặt: " +
            String(booking.date).slice(0, 10),
            card
        );

        el(
            "p",
            "Khung giờ: " +
            formatTime(booking.startTime) +
            " - " +
            formatTime(booking.endTime),
            card
        );

        el(
            "p",
            "Tổng tiền: " +
            money(booking.total),
            card
        );

        el(
            "p",
            "Tiền đặt cọc: " +
            money(booking.deposit),
            card
        );

        el(
            "p",
            "Phương thức: " +
            (
                booking.paymentMethod === "ChuyenKhoan"
                    ? "Chuyển khoản"
                    : "Tiền mặt"
            ),
            card
        );

        el(
            "p",
            "Trạng thái đơn: " +
            bookingStatusText(booking.bookingStatus),
            card
        );

        el(
            "p",
            "Thanh toán: " +
            paymentStatusText(booking.paymentStatus),
            card
        );

        el(
            "p",
            "Ghi chú: " +
            (booking.note || "Không có"),
            card
        );

        const canCancel = [

            "ChoXacNhan",

            "ChoXacNhanChuyenKhoan",

            "DaXacNhan"

        ].includes(booking.bookingStatus);

        const hasPaid = [

            "DaDatCoc",

            "DaThanhToan"

        ].includes(booking.paymentStatus);

        // KHACH HANG HUY DON

        if (
            canCancel &&
            user.role === "customer" &&
            !hasPaid
        ) {

            btn(
                "Hủy lịch",
                () => cancelBooking(booking),
                card
            );

        }

        if (
            canCancel &&
            user.role === "customer" &&
            hasPaid
        ) {

            el(
                "p",
                "Vui lòng liên hệ nhân viên nếu muốn hủy đơn đã thanh toán.",
                card
            );

        }

        // ADMIN VA NHAN VIEN

        if (
            user.role === "admin" ||
            user.role === "staff"
        ) {

            if (canCancel) {

                btn(
                    "Hủy đơn",
                    async function () {

                        if (
                            hasPaid &&
                            !confirm(
                                "Đơn đã nhận tiền. " +
                                "Cần xử lý hoàn tiền riêng nếu có."
                            )
                        ) return;

                        await cancelBooking(booking);

                    },
                    card
                );

            }

            // XAC NHAN DON TIEN MAT

            if (
                booking.bookingStatus === "ChoXacNhan" &&
                booking.paymentMethod === "TienMat"
            ) {

                btn(
                    "Xác nhận đơn tiền mặt",
                    () => confirmBooking(booking),
                    card
                );

            }

            // XAC NHAN DAT COC

            if (
                booking.bookingStatus ===
                    "ChoXacNhanChuyenKhoan" &&

                booking.paymentStatus ===
                    "ChoXacNhan"
            ) {

                btn(
                    "Xác nhận đặt cọc",
                    () => confirmBooking(booking),
                    card
                );

            }

            // XAC NHAN THANH TOAN DU

            if (
                booking.bookingStatus ===
                    "DaXacNhan" &&

                booking.paymentStatus !==
                    "DaThanhToan"
            ) {

                btn(
                    "Xác nhận thanh toán đủ",
                    () => confirmPayment(booking),
                    card
                );

            }

        }

    }

}

// ==========================================
// 9. TRANG QUAN TRI
// ==========================================

async function dashboard() {

    const user = await requireRole([
        "admin",
        "staff"
    ]);

    el("h2", "Xin chào, " + user.fullName);

    btn("Vào trang quản trị", function () {

        location.href = "admin.html";

    });

}

// ==========================================
// 10. QUAN LY LOAI SAN
// ==========================================

async function sportsPage() {

    await requireRole(["admin"]);

    btn("Thêm loại sân", async function () {

        const code = prompt(
            "Nhập mã loại sân không dấu"
        );

        if (code === null) return;

        const name = prompt(
            "Nhập tên loại sân"
        );

        if (name === null) return;

        const sportCode = code
            .trim()
            .toLowerCase();

        const sportName = name.trim();

        if (
            !/^[a-z0-9_-]+$/.test(sportCode) ||
            !sportName
        ) {

            alert("Thông tin loại sân không hợp lệ");

            return;

        }

        await api("/sports", "POST", {

            code: sportCode,

            name: sportName

        });

        alert("Thêm loại sân thành công");

        location.reload();

    });

    const sports = await api("/sports");

    if (!sports.length) {

        el("p", "Chưa có loại sân.");

        return;

    }

    for (const sport of sports) {

        const card = el("section", "");

        el("h3", sport.name, card);

        el(
            "p",
            "Mã loại sân: " + sport.code,
            card
        );

        btn("Sửa", async function () {

            const name = prompt(
                "Nhập tên mới",
                sport.name
            );

            if (!name || !name.trim()) return;

            await api(
                "/sports/" +
                encodeURIComponent(sport.code),
                "PUT",
                {
                    name: name.trim()
                }
            );

            alert("Cập nhật loại sân thành công");

            location.reload();

        }, card);

        btn("Xóa", async function () {

            if (!confirm(
                "Bạn muốn xóa loại sân này?"
            )) {

                return;

            }

            await api(
                "/sports/" +
                encodeURIComponent(sport.code),
                "DELETE"
            );

            alert("Xóa loại sân thành công");

            location.reload();

        }, card);

    }

}

// ==========================================
// 11. QUAN LY SAN THE THAO
// ==========================================

async function fieldsPage() {

    await requireRole(["admin"]);

    const sports = await api("/sports");

    async function editField(field = {}) {

        if (!sports.length) {

            alert("Vui lòng tạo loại sân trước");

            return;

        }

        const name = prompt(
            "Tên sân",
            field.name || ""
        );

        if (!name || !name.trim()) return;

        const sportList = sports.map(
            item => item.code + " - " + item.name
        ).join("\n");

        const sport = prompt(

            "Nhập mã loại sân:\n" + sportList,

            field.sport || sports[0].code

        );

        if (!sport) return;

        const sportCode = sport
            .trim()
            .toLowerCase();

        if (
            !sports.some(
                item => item.code === sportCode
            )
        ) {

            alert("Mã loại sân không tồn tại");

            return;

        }

        const price = prompt(
            "Giá thuê mỗi giờ",
            field.price || ""
        );

        if (price === null) return;

        const fieldPrice = Number(price);

        if (
            !Number.isSafeInteger(fieldPrice) ||
            fieldPrice <= 0
        ) {

            alert("Giá thuê không hợp lệ");

            return;

        }

        const image = prompt(
            "Đường dẫn hình ảnh",
            field.image || ""
        );

        if (image === null) return;

        const address = prompt(
            "Địa chỉ sân",
            field.location ||
            "Cam Ranh, Khánh Hòa"
        );

        if (address === null) return;

        if (!address.trim()) {

            alert("Vui lòng nhập địa chỉ sân");

            return;

        }

        const data = {

            name: name.trim(),

            sport: sportCode,

            price: fieldPrice,

            image: image.trim(),

            location: address.trim(),

            active: field.id
                ? Boolean(field.active)
                : true

        };

        if (field.id) {

            await api(
                "/fields/" + field.id,
                "PUT",
                data
            );

        } else {

            await api(
                "/fields",
                "POST",
                data
            );

        }

        alert("Lưu thông tin sân thành công");

        location.reload();

    }

    btn("Thêm sân mới", function () {

        return editField();

    });

    const fields = await api("/admin/fields");

    if (!fields.length) {

        el("p", "Chưa có sân thể thao.");

        return;

    }

    for (const field of fields) {

        const card = el("section", "");

        const sport = sports.find(
            item => item.code === field.sport
        );

        el("h3", field.name, card);

        el(
            "p",
            "Loại sân: " +
            (sport ? sport.name : field.sport),
            card
        );

        el(
            "p",
            "Giá thuê: " +
            money(field.price) + "/giờ",
            card
        );

        el(
            "p",
            "Địa chỉ: " + field.location,
            card
        );

        el(
            "p",
            "Trạng thái: " +
            (
                field.active
                    ? "Đang hoạt động"
                    : "Đã ẩn"
            ),
            card
        );

        btn("Sửa sân", function () {

            return editField(field);

        }, card);

        // AN SAN

        if (field.active) {

            btn("Ẩn sân", async function () {

                if (!confirm(
                    "Bạn muốn ẩn sân này?"
                )) {

                    return;

                }

                await api(
                    "/fields/" + field.id,
                    "DELETE"
                );

                alert("Đã ẩn sân thành công");

                location.reload();

            }, card);

        } else {

            // MO LAI SAN

            btn("Mở lại sân", async function () {

                if (!confirm(
                    "Bạn muốn mở lại sân này?"
                )) {

                    return;

                }

                await api(
                    "/fields/" + field.id,
                    "PUT",
                    {

                        name: field.name,

                        sport: field.sport,

                        price: Number(field.price),

                        image: field.image || "",

                        location: field.location || "",

                        active: true

                    }
                );

                alert("Sân đã hoạt động trở lại");

                location.reload();

            }, card);

        }

    }

}

// ==========================================
// 12. QUAN LY DON DAT SAN
// ==========================================

async function ordersPage() {

    await requireRole([
        "admin",
        "staff"
    ]);

    await bookings();

}

// ==========================================
// 13. QUAN LY THANH TOAN
// ==========================================

async function paymentsPage() {

    await requireRole([
        "admin",
        "staff"
    ]);

    const orders = await api("/bookings");

    if (!orders.length) {

        el("p", "Chưa có dữ liệu thanh toán.");

        return;

    }

    for (const booking of orders) {

        const card = el("section", "");

        el(
            "h3",
            "OC" + booking.id +
            " - " + booking.fieldName,
            card
        );

        el(
            "p",
            "Khách hàng: " +
            booking.customerName,
            card
        );

        el(
            "p",
            "Số điện thoại: " +
            booking.customerPhone,
            card
        );

        el(
            "p",
            "Tổng tiền: " +
            money(booking.total),
            card
        );

        el(
            "p",
            "Tiền cọc yêu cầu: " +
            money(booking.deposit),
            card
        );

        let received = 0;

        if (
            booking.paymentStatus ===
            "DaThanhToan"
        ) {

            received = Number(booking.total);

        } else if (
            booking.paymentStatus ===
            "DaDatCoc"
        ) {

            received = Number(booking.deposit);

        }

        const remaining = Math.max(
            0,
            Number(booking.total) - received
        );

        el(
            "p",
            "Tiền đã xác nhận nhận: " +
            money(received),
            card
        );

        if (booking.bookingStatus !== "DaHuy") {

            el(
                "p",
                "Còn lại: " + money(remaining),
                card
            );

        }

        el(
            "p",
            "Phương thức: " +
            (
                booking.paymentMethod === "ChuyenKhoan"
                    ? "Chuyển khoản"
                    : "Tiền mặt"
            ),
            card
        );

        el(
            "p",
            "Trạng thái đơn: " +
            bookingStatusText(booking.bookingStatus),
            card
        );

        el(
            "p",
            "Thanh toán: " +
            paymentStatusText(booking.paymentStatus),
            card
        );

        if (booking.bookingStatus === "DaHuy") {

            el(
                "p",
                "Đơn đã hủy. Kiểm tra hoàn tiền nếu đã nhận tiền.",
                card
            );

            continue;

        }

        // XAC NHAN DON TIEN MAT

        if (
            booking.bookingStatus === "ChoXacNhan" &&
            booking.paymentMethod === "TienMat"
        ) {

            btn(
                "Xác nhận đơn tiền mặt",
                () => confirmBooking(booking),
                card
            );

        }

        // XAC NHAN DAT COC

        if (
            booking.bookingStatus ===
                "ChoXacNhanChuyenKhoan" &&

            booking.paymentStatus ===
                "ChoXacNhan"
        ) {

            btn(
                "Xác nhận đã nhận cọc",
                () => confirmBooking(booking),
                card
            );

        }

        // XAC NHAN THANH TOAN DU

        if (
            booking.bookingStatus ===
                "DaXacNhan" &&

            booking.paymentStatus !==
                "DaThanhToan"
        ) {

            btn(
                "Xác nhận thanh toán đủ",
                () => confirmPayment(booking),
                card
            );

        }

    }

}

// ==========================================
// 14. QUAN LY NGUOI DUNG
// ==========================================

async function usersPage() {

    await requireRole(["admin"]);

    const users = await api("/users");

    el(
        "p",
        "Tổng số tài khoản: " + users.length
    );

    const search = input(
        "Tìm kiếm người dùng",
        "",
        "search"
    );

    search.placeholder =
        "Nhập tên, email hoặc số điện thoại";

    const filterLabel = el(
        "label",
        "Lọc theo vai trò"
    );

    const filter = document.createElement("select");

    const options = [

        ["all", "Tất cả"],

        ["customer", "Khách hàng"],

        ["staff", "Nhân viên"],

        ["admin", "Quản trị viên"]

    ];

    for (const [value, label] of options) {

        const option =
            document.createElement("option");

        option.value = value;

        option.textContent = label;

        filter.appendChild(option);

    }

    filterLabel.appendChild(filter);

    const list = el("div", "");

    function renderUsers() {

        list.replaceChildren();

        const keyword = search.value
            .trim()
            .toLowerCase();

        const selectedRole = filter.value;

        const filteredUsers = users.filter(user => {

            const text = [

                user.fullName,

                user.email,

                user.phone

            ].join(" ").toLowerCase();

            const matchKeyword =
                text.includes(keyword);

            const matchRole =
                selectedRole === "all" ||
                user.role === selectedRole;

            return matchKeyword && matchRole;

        });

        if (!filteredUsers.length) {

            el(
                "p",
                "Không tìm thấy người dùng.",
                list
            );

            return;

        }

        for (const user of filteredUsers) {

            const card = el("section", "", list);

            el("h3", user.fullName, card);

            el(
                "p",
                "Mã tài khoản: " + user.id,
                card
            );

            el(
                "p",
                "Email: " + user.email,
                card
            );

            el(
                "p",
                "Số điện thoại: " +
                (user.phone || ""),
                card
            );

            el(
                "p",
                "Vai trò: " + roleText(user.role),
                card
            );

            if (user.role !== "admin") {

                const newRole =
                    user.role === "staff"
                        ? "customer"
                        : "staff";

                const label =
                    newRole === "staff"
                        ? "Chuyển thành nhân viên"
                        : "Chuyển thành khách hàng";

                btn(label, async function () {

                    if (!confirm(
                        "Xác nhận thay đổi quyền tài khoản?"
                    )) {

                        return;

                    }

                    await api(
                        "/users/role",
                        "POST",
                        {

                            email: user.email,

                            role: newRole

                        }
                    );

                    alert("Cập nhật quyền thành công");

                    location.reload();

                }, card);

            }

        }

    }

    search.addEventListener(
        "input",
        renderUsers
    );

    filter.addEventListener(
        "change",
        renderUsers
    );

    renderUsers();

}
