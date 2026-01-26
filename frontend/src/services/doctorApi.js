// src/services/doctorApi.js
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
/* =========================
   Helpers
========================= */

function normalizeOkPayload(resData) {
    if (!resData) return resData;
    if (resData.data != null) return resData.data;
    return resData;
}

function normalizeList(resData) {
    const root = normalizeOkPayload(resData);

    if (Array.isArray(root)) {
        return {
            items: root,
            page: 1,
            limit: root.length,
            total: root.length,
            raw: resData,
        };
    }

    return {
        items: Array.isArray(root?.items) ? root.items : [],
        page: Number(root?.page || 1),
        limit: Number(root?.limit || 10),
        total: Number(root?.total || 0),
        raw: resData,
    };
}

/* =========================
   Dashboard (build from appointments)
========================= */

export async function getDoctorDashboard(params = {}) {
    const list = await getDoctorAppointments({
        page: 1,
        limit: params.limit || 200,
        status: params.status,
        from: params.from,
        to: params.to,
        keyword: params.keyword ?? params.q ?? "",
    });

    const items = list.items;

    const upper = (s) => String(s || "").toUpperCase();
    const todayStr = new Date().toDateString();

    const stats = {
        today: 0,
        pending: 0,
        confirmed: 0,
        checkedIn: 0,
        completed: 0,
        cancelled: 0,
    };

    for (const a of items) {
        const st = upper(a.status);
        if (st === "PENDING") stats.pending += 1;
        if (st === "CONFIRMED") stats.confirmed += 1;
        if (st === "CHECKED_IN" || st === "CHECKED-IN") stats.checkedIn += 1;
        if (st === "COMPLETED") stats.completed += 1;
        if (st === "CANCELLED" || st === "CANCELED") stats.cancelled += 1;

        const d = a.scheduledAt || a.startTime;
        if (d && new Date(d).toDateString() === todayStr) stats.today += 1;
    }

    return { stats, appointments: items };
}

/* =========================
   Appointments
   Backend routes:
   GET    /api/appointments
   GET    /api/appointments/:id
   PATCH  /api/appointments/:id/confirm
   PATCH  /api/appointments/:id/cancel
   PATCH  /api/appointments/:id/check-in
   PATCH  /api/appointments/:id/complete
   PATCH  /api/appointments/:id/reschedule
========================= */

export async function getDoctorAppointments(params = {}) {
    const query = {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        status: params.status,
        from: params.from,
        to: params.to,
    };

    const keyword = String(params.keyword ?? params.q ?? "").trim();
    if (keyword) {
        query.keyword = keyword;
    }

    const res = await api.get("/appointments", { params: query });
    return normalizeList(res.data, query.limit);
}


export async function getAppointmentDetail(id) {
    const res = await api.get(`/appointments/${id}`);
    return normalizeOkPayload(res.data);
}

export async function confirmAppointment(id) {
    const res = await api.patch(`/appointments/${id}/confirm`);
    return normalizeOkPayload(res.data);
}

export async function cancelAppointment(id) {
    const res = await api.patch(`/appointments/${id}/cancel`);
    return normalizeOkPayload(res.data);
}

export async function checkInAppointment(id) {
    const res = await api.patch(`/appointments/${id}/check-in`);
    return normalizeOkPayload(res.data);
}

export async function completeAppointment(id) {
    const res = await api.patch(`/appointments/${id}/complete`);
    return normalizeOkPayload(res.data);
}

export async function rescheduleAppointment(id, newSlotId) {
    const res = await api.patch(`/appointments/${id}/reschedule`, { newSlotId });
    return normalizeOkPayload(res.data);
}

export async function getDoctorAppointmentDetail(id) {
    const res = await api.get(`/appointments/${id}`);
    return res.data?.appointment;
}

export async function rescheduleDoctorAppointment(id, payload) {
    // payload: { scheduledAt, cancelReason }
    const res = await api.post(`/appointments/${id}/reschedule`, payload);
    return res.data;
}

export async function createFollowUpAppointment(payload) {
    // payload: { patientProfileId, clinicId, scheduledAt, durationMinutes, reason }
    const res = await api.post(`/appointments/follow-up`, payload);
    return res.data;
}


/**
 * Wrapper để tương thích UI cũ:
 * updateAppointmentStatus(id, statusOrPayload, reason?)
 *
 * Hỗ trợ:
 * - updateAppointmentStatus(id, { status: "CONFIRMED" })
 * - updateAppointmentStatus(id, "CONFIRMED")
 * - updateAppointmentStatus(id, "CANCELLED_BY_DOCTOR", "reason")  (sẽ map về /cancel)
 */
export async function updateAppointmentStatus(id, statusOrPayload, reason) {
    let status = "";
    let cancelReason = null;

    if (typeof statusOrPayload === "string") {
        status = statusOrPayload;
        cancelReason = reason || null;
    } else {
        status = statusOrPayload?.status || "";
        cancelReason = statusOrPayload?.cancelReason ?? null;
    }

    const st = String(status || "").toUpperCase();

    if (st === "CONFIRMED") return confirmAppointment(id);
    if (st === "CHECKED_IN" || st === "CHECKED-IN") return checkInAppointment(id);
    if (st === "COMPLETED") return completeAppointment(id);

    if (st === "CANCELLED" || st === "CANCELED" || st === "CANCELLED_BY_DOCTOR" || st === "CANCELLED_BY_PATIENT") {
        return cancelAppointment(id);
    }

    throw new Error(`Unsupported status: ${status}`);
}

/* =========================
   Patients
   Backend routes:
   GET /api/patients
   GET /api/patients/:id
========================= */

export async function getDoctorPatients(params = {}) {
    const res = await api.get("/patients", {
        params: {
            page: params.page,
            limit: params.limit,
            keyword: params.keyword ?? params.q ?? "",
        },
    });

    return res.data;
}

export async function getDoctorPatientDetail(patientId) {
    if (!patientId) {
        throw new Error("patientId is required");
    }

    const res = await api.get(`/patients/${patientId}`);
    return normalizeOkPayload(res.data);
}

export const getPatientDetail = getDoctorPatientDetail;

/* =========================
   Doctor Profile
   Backend routes:
   GET /api/doctors/:id
   PUT /api/doctors/:id
========================= */

export async function getDoctorProfile() {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const doctorId = user?.doctorId || user?.id;

    if (!doctorId) {
        throw new Error("Không xác định được doctorId từ localStorage.user (cần user.doctorId hoặc user.id)");
    }

    const res = await api.get(`/doctors/${doctorId}`);
    return normalizeOkPayload(res.data);
}

export async function updateDoctorProfile(payload) {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const doctorId = user?.doctorId || user?.id;

    if (!doctorId) {
        throw new Error("Không xác định được doctorId từ localStorage.user (cần user.doctorId hoặc user.id)");
    }

    const res = await api.put(`/doctors/${doctorId}`, payload);
    return normalizeOkPayload(res.data);
}

/* =========================
   Medical Records
========================= */

/**
 * Tạo bệnh án.
 */

export async function upsertMedicalRecordByAppointment(appointmentId, payload) {
    if (!appointmentId) {
        throw new Error("appointmentId is required");
    }

    const res = await api.put(`/appointments/${Number(appointmentId)}/medical-record`, payload);
    return normalizeOkPayload(res.data);
}

export async function getMedicalRecordByAppointment(appointmentId) {
    if (!appointmentId) {
        throw new Error("appointmentId is required");
    }

    const res = await api.get(`/appointments/${Number(appointmentId)}/medical-record`);
    return normalizeOkPayload(res.data);
}


export async function createMedicalRecord(appointmentId, payload) {
    return upsertMedicalRecordByAppointment(appointmentId, payload);
}


export async function getMedicalRecords(params = {}) {
    const res = await api.get("/medical-records", { params });
    return normalizeOkPayload(res.data);
}

export const createDoctorMedicalRecord = createMedicalRecord;
export const getDoctorMedicalRecords = getMedicalRecords;

/* =========================================================
   Feedback
   Backend routes (đề xuất):
   GET  /api/feedbacks
   GET  /api/feedbacks/:id
   POST /api/feedbacks
   GET  /api/appointments/:id/feedback   (optional)
========================================================= */

const FEEDBACK_BASE = "/feedbacks";

export async function getFeedback(params = {}) {
    const res = await api.get(FEEDBACK_BASE, {
        params: {
            page: params.page ?? 1,
            limit: params.limit ?? 10,
            keyword: params.keyword ?? params.q ?? "",
            doctorId: params.doctorId,
            patientProfileId: params.patientProfileId,
            appointmentId: params.appointmentId,
            rating: params.rating,
            from: params.from,
            to: params.to,
        },
    });

    return normalizeList(res.data, params.limit ?? 10);
}

export async function getFeedbackDetail(id) {
    if (!id) {
        throw new Error("getFeedbackDetail: id is required");
    }

    const res = await api.get(`${FEEDBACK_BASE}/${id}`);
    return normalizeOkPayload(res.data);
}

export async function createFeedback(payload) {
    const appointmentId = payload?.appointmentId;
    const rating = payload?.rating;

    if (!appointmentId) {
        throw new Error("createFeedback: appointmentId is required");
    }
    if (rating == null || Number.isNaN(Number(rating))) {
        throw new Error("createFeedback: rating is required");
    }

    const res = await api.post(FEEDBACK_BASE, {
        appointmentId: Number(appointmentId),
        rating: Number(rating),
        comment: payload?.comment ?? null,
    });

    return normalizeOkPayload(res.data);
}

export async function getAppointmentFeedback(appointmentId) {
    if (!appointmentId) {
        throw new Error("getAppointmentFeedback: appointmentId is required");
    }

    const res = await api.get(`/appointments/${appointmentId}/feedback`);
    return normalizeOkPayload(res.data);
}

export const listFeedback = getFeedback;
export const createDoctorFeedback = createFeedback;

/* =========================
   MedicalRecord Services
   Backend routes:
   GET    /api/medical-records/:id/services
   POST   /api/medical-records/:id/services
   PUT    /api/medical-records/:id/services/:serviceId
   DELETE /api/medical-records/:id/services/:serviceId
========================= */

export async function getMedicalRecordServices(medicalRecordId) {
  if (!medicalRecordId) throw new Error("medicalRecordId is required");

  const res = await api.get(`/medical-records/${medicalRecordId}/services`);
  return res.data?.services ?? [];
}

export async function addMedicalRecordService(medicalRecordId, payload) {
  const res = await api.post(
    `/medical-records/${medicalRecordId}/services`,
    payload
  );
  return res.data;
}

export async function updateMedicalRecordService(
  medicalRecordId,
  serviceId,
  payload
) {
  const res = await api.put(
    `/medical-records/${medicalRecordId}/services/${serviceId}`,
    payload
  );
  return res.data;
}

export async function removeMedicalRecordService(medicalRecordId, serviceId) {
  const res = await api.delete(
    `/medical-records/${medicalRecordId}/services/${serviceId}`
  );
  return res.data;
}

/* =========================
   Services (for dropdown)
========================= */
export async function searchServices(keyword = "") {
  const res = await api.get("/services", {
    params: { keyword },
  });
  return res.data?.items ?? [];
}
