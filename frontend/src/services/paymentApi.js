// src/services/paymentApi.js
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

export async function getPendingPayments() {
  return fetch("/api/payments/pending", {
    credentials: "include",
  }).then(r => r.json());
}

export async function approvePayment(id) {
  return fetch(`/api/payments/${id}/approve`, {
    method: "POST",
    credentials: "include",
  }).then(r => r.json());
}
