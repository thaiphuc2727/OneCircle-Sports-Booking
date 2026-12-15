
// ==========================================
// ONE CIRCLE - NAVIGATION
// ==========================================

document.addEventListener("DOMContentLoaded", async function () {

    const menu = document.getElementById("accountMenu");

    if (!menu) return;

    // ==========================================
    // 1. TAO LIEN KET
    // ==========================================

    function addLink(name, url, className = "") {

        const link = document.createElement("a");

        link.textContent = name;
        link.href = url;

        if (className) {
            link.className = className;
        }

        menu.appendChild(link);

        return link;

    }

    // ==========================================
    // 2. MENU KHACH CHUA DANG NHAP
    // ==========================================

    function showGuest() {

        menu.replaceChildren();

        addLink(
            "Đăng nhập",
            "dangnhap.html",
            "login"
        );

        addLink(
            "Đăng ký",
            "dangky.html"
        );

    }

    // ==========================================
    // 3. MENU NGUOI DUNG DA DANG NHAP
    // ==========================================

    function showUser(user) {

        menu.replaceChildren();

        const role = String(user.role || "")
            .trim()
            .toLowerCase();

        const fullName = String(
            user.fullName || "Tài khoản"
        ).trim();

        // HIEN THI TEN NGUOI DUNG

        const accountLink = addLink(
            fullName,
            "taikhoan.html"
        );

        accountLink.title = "Thông tin tài khoản";

        // MENU KHACH HANG

        if (role === "customer") {

            addLink(
                "Lịch sử đặt sân",
                "lichsudatsan.html"
            );

        }

        // MENU ADMIN VA NHAN VIEN

        if (role === "admin" || role === "staff") {

            addLink(
                "Quản trị",
                "admin.html"
            );

        }

        // ==========================================
        // 4. NUT DANG XUAT
        // ==========================================

        const logoutButton = document.createElement("button");

        logoutButton.type = "button";

        logoutButton.textContent = "Đăng xuất";

        logoutButton.className = "login";

        logoutButton.addEventListener("click", async function () {

            if (!confirm("Bạn có muốn đăng xuất không?")) {

                return;

            }

            logoutButton.disabled = true;

            logoutButton.textContent = "Đang đăng xuất...";

            try {

                await api("/logout", "POST");

                window.location.replace("dangnhap.html");

            } catch (error) {

                console.error("Lỗi đăng xuất:", error);

                alert(
                    error.message ||
                    "Đăng xuất thất bại. Vui lòng thử lại!"
                );

                logoutButton.disabled = false;

                logoutButton.textContent = "Đăng xuất";

            }

        });

        menu.appendChild(logoutButton);

    }

    // ==========================================
    // 5. KIEM TRA TRANG THAI DANG NHAP
    // ==========================================

    async function loadNavigation() {

        try {

            const result = await api("/me");

            const user = result?.user || result;

            if (user && user.id && user.role) {

                showUser(user);

            } else {

                showGuest();

            }

        } catch (error) {

            console.error("Lỗi kiểm tra tài khoản:", error);

            menu.replaceChildren();

            const retryButton = document.createElement("button");

            retryButton.type = "button";

            retryButton.className = "login";

            retryButton.textContent = "Thử kết nối lại";

            retryButton.addEventListener(
                "click",
                loadNavigation
            );

            menu.appendChild(retryButton);

        }

    }

    await loadNavigation();

});
