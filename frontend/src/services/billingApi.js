// src/services/billingApi.js
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
    withCredentials: false,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

function unwrap(resData) {
    if (!resData) return resData;
    if (resData.data != null) return resData.data;
    return resData;
}

export async function getMyMedicalRecords(params = {}) {
    const res = await api.get("/medical-records", { params });
    const root = unwrap(res.data);
    return {
        items: Array.isArray(root?.items) ? root.items : [],
        raw: res.data,
    };
}

export async function getInvoice(recordId) {
    const res = await api.get(`/billing/medical-record/${recordId}`);
    return unwrap(res.data);
}

export async function createPayment(payload) {
    const res = await api.post("/payments", payload);
    return unwrap(res.data);
}

/**
 * ADMIN: Danh sách hóa đơn (MedicalRecord invoice)
 * GET /api/billing/admin/invoices?keyword=&status=&page=&limit=
 * status: "PAID" | "UNPAID" | ""(all)
 */
export async function listInvoicesAdmin(params = {}) {
    const res = await api.get("/billing/admin/invoices", {
        params: {
            page: params.page ?? 1,
            limit: params.limit ?? 20,
            keyword: params.keyword ?? "",
            status: params.status ?? "", // PAID / UNPAID
        },
    });

    const root = unwrap(res.data);

    return {
        items: Array.isArray(root?.items) ? root.items : [],
        page: Number(root?.page || 1),
        limit: Number(root?.limit || 20),
        total: Number(root?.total || 0),
        raw: res.data,
    };
}
