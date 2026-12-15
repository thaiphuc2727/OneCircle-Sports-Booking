
// ==========================================
// ONE CIRCLE - AUTHENTICATION
// ==========================================

// ==========================================
// 1. CHUAN HOA QUYEN TAI KHOAN
// ==========================================

function normalizeRole(role) {

    return String(role || "")
        .trim()
        .toLowerCase();

}

// ==========================================
// 2. KIEM TRA DANG NHAP
// ==========================================

async function checkAuth(roles = []) {

    try {

        const result = await api("/me");

        const user = result?.user || result;

        if (!user || !user.id || !user.role) {

            window.location.replace("dangnhap.html");

            return null;

        }

        user.role = normalizeRole(user.role);

        const allowedRoles = roles.map(normalizeRole);

        if (
            allowedRoles.length > 0 &&
            !allowedRoles.includes(user.role)
        ) {

            alert("Bạn không có quyền truy cập trang này.");

            if (isAdmin(user) || isStaff(user)) {

                window.location.replace("admin.html");

            } else {

                window.location.replace("trangchu.html");

            }

            return null;

        }

        return user;

    } catch (error) {

        console.error("Lỗi xác thực:", error);

        alert(
            "Không thể kiểm tra tài khoản: " +
            error.message
        );

        return null;

    }

}

// ==========================================
// 3. DANG XUAT
// ==========================================

async function logout() {

    try {

        await api("/logout", "POST");

        window.location.replace("dangnhap.html");

    } catch (error) {

        console.error("Lỗi đăng xuất:", error);

        alert(
            error.message ||
            "Không thể đăng xuất. Vui lòng thử lại!"
        );

    }

}

// ==========================================
// 4. KIEM TRA QUYEN ADMIN
// ==========================================

function isAdmin(user) {

    return Boolean(
        user &&
        normalizeRole(user.role) === "admin"
    );

}

// ==========================================
// 5. KIEM TRA QUYEN NHAN VIEN
// ==========================================

function isStaff(user) {

    return Boolean(
        user &&
        normalizeRole(user.role) === "staff"
    );

}

// ==========================================
// 6. KIEM TRA QUYEN KHACH HANG
// ==========================================

function isCustomer(user) {

    return Boolean(
        user &&
        normalizeRole(user.role) === "customer"
    );

}

// ==========================================
// 7. KIEM TRA QUYEN QUAN LY
// ==========================================

function isManager(user) {

    return isAdmin(user) || isStaff(user);

}
