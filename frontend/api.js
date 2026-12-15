
// ==========================================
// ONE CIRCLE - API CONNECTION
// ==========================================

async function api(url, method = "GET", body) {

    let response;

    try {

        response = await fetch("/api" + url, {

            method: method,

            credentials: "same-origin",

            cache: "no-store",

            headers: {
                "Content-Type": "application/json"
            },

            ...(body !== undefined
                ? { body: JSON.stringify(body) }
                : {})

        });

    } catch (error) {

        throw new Error(
            "Không thể kết nối máy chủ One Circle."
        );

    }

    if (response.status === 204) {

        return null;

    }

    const contentType =
        response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {

        throw new Error(
            "Không nhận được dữ liệu API. Vui lòng mở website bằng localhost:3000."
        );

    }

    const data = await response.json();

    if (!response.ok) {

        throw new Error(
            data?.error ||
            data?.message ||
            "Có lỗi xảy ra. HTTP: " + response.status
        );

    }

    return data;

}
