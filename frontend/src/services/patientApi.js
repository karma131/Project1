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

/**
 * Backend portal (theo controller mình viết) thường trả:
 * - Single: { data: {...} }
 * - List:   { data: [...], pagination: {...} }
 */
function unwrap(res) {
    return res?.data?.data ?? res?.data;
}

function unwrapList(res) {
    return {
        data: res?.data?.data ?? [],
        pagination: res?.data?.pagination ?? null,
    };
}

/**
 * Patient Profile
 */
export async function getMyPatientProfile() {
    const res = await api.get("/patient/me");
    return unwrap(res);
}

export async function updateMyPatientProfile(payload) {
    const res = await api.put("/patient/me", payload);
    return unwrap(res);
}

/**
 * Dashboard / Summary
 */
export async function getMyPatientSummary() {
    const res = await api.get("/patient/me/summary");
    return unwrap(res);
}

/**
 * Appointments
 */
export async function getMyAppointments(params = {}) {
    const res = await api.get("/patient/appointments", { params });
    return unwrapList(res);
}

export async function getMyAppointmentById(appointmentId) {
    if (!appointmentId) throw new Error("appointmentId is required");
    const res = await api.get(`/patient/appointments/${appointmentId}`);
    return unwrap(res);
}

export async function createAppointment(payload) {
    const res = await api.post("/patient/appointments", payload);
    return unwrap(res);
}

export async function cancelAppointment(appointmentId, payload = {}) {
    if (!appointmentId) throw new Error("appointmentId is required");
    const res = await api.patch(`/patient/appointments/${appointmentId}/cancel`, payload);
    return unwrap(res);
}

/**
 * Doctors
 */
export async function getDoctors(params = {}) {
    const res = await api.get("/patient/doctors", { params });
    return unwrapList(res);
}

export async function getDoctorById(doctorId) {
    if (!doctorId) throw new Error("doctorId is required");
    const res = await api.get(`/patient/doctors/${doctorId}`);
    return unwrap(res);
}

export async function getSpecialties() {
    const res = await api.get("/specialties");
    return unwrap(res);
}

/**
 * Medical Records
 */
export async function getMyMedicalRecords(params = {}) {
    const res = await api.get("/patient/medical-records", { params });
    return unwrapList(res);
}

export async function getMyMedicalRecordById(recordId) {
    if (!recordId) throw new Error("recordId is required");
    const res = await api.get(`/patient/medical-records/${recordId}`);
    return unwrap(res);
}

/**
 * Feedback
 */
export async function createFeedback(payload) {
    const res = await api.post("/patient/feedback", payload);
    return unwrap(res);
}

export async function getMyFeedback(params = {}) {
    const res = await api.get("/patient/feedback", { params });
    return unwrapList(res);
}

export const suggestDoctor = (payload) =>
    api.post("/patient-chat/suggest-doctor", payload);
export default api;
