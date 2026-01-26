export function formatDateTime(value) {
    if (!value) return "";
    const d = new Date(value);
    return d.toLocaleString("vi-VN");
}

export function formatDate(value) {
    if (!value) return "";
    const d = new Date(value);
    return d.toLocaleDateString("vi-VN");
}

export function safeText(s) {
    return s == null ? "" : String(s);
}
