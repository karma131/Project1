// src/services/adminApi.js
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: false,
});

// Gắn token cho mọi request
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

// Lấy danh sách bác sĩ
export function fetchDoctors(params) {
  // params: { page, limit, search, specialty }
  return api.get("/doctors", { params });
}

// Lấy danh sách bệnh nhân
export function fetchPatients(params) {
  // params: { page, limit, search }
  return api.get("/patients", { params });
}

export function fetchSpecialties() {
  return api.get("/specialties");
}

export async function getPendingPayments() {
    const res = await api.get("/payments/pending");
    const root = unwrap(res.data);
    return Array.isArray(root?.items) ? root.items : [];
}

export async function approvePayment(id) {
    const res = await api.post(`/payments/${id}/approve`);
    return unwrap(res.data);
}

export async function getPaymentHistory() {
    const res = await api.get("/payments/history");
    return unwrap(res.data)?.items || [];
}

export async function rejectPayment(id) {
    const res = await api.post(`/payments/${id}/reject`);
    return unwrap(res.data);
}

export async function adminListServices(keyword = "") {
    const res = await api.get("/services", { params: { keyword } });
    return res.data?.data?.items ?? res.data?.items ?? [];
}

export async function adminCreateService(payload) {
    const res = await api.post("/services", payload);
    return res.data?.data?.service ?? res.data?.service;
}

export async function adminUpdateService(id, payload) {
    const res = await api.patch(`/services/${id}`, payload);
    return res.data?.data?.service ?? res.data?.service;
}

export async function adminDeleteService(id) {
    const res = await api.delete(`/services/${id}`);
    return res.data;
}