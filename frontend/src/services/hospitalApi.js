import api from "./api";

function unwrapItems(res) {
    return res?.data?.items || res?.data?.data?.items || [];
}

function unwrapOne(res, key) {
    return res?.data?.[key] || res?.data?.data?.[key] || res?.data?.data || res?.data;
}

export async function getDepartments(params = {}) {
    const res = await api.get("/hospital/departments", { params });
    return unwrapItems(res);
}

export async function createDepartment(payload) {
    const res = await api.post("/hospital/departments", payload);
    return unwrapOne(res, "department");
}

export async function updateDepartment(id, payload) {
    const res = await api.patch(`/hospital/departments/${id}`, payload);
    return unwrapOne(res, "department");
}

export async function createWard(payload) {
    const res = await api.post("/hospital/wards", payload);
    return unwrapOne(res, "ward");
}

export async function createRoom(payload) {
    const res = await api.post("/hospital/rooms", payload);
    return unwrapOne(res, "room");
}

export async function getBeds(params = {}) {
    const res = await api.get("/hospital/beds", { params });
    return unwrapItems(res);
}

export async function createBed(payload) {
    const res = await api.post("/hospital/beds", payload);
    return unwrapOne(res, "bed");
}

export async function updateBed(id, payload) {
    const res = await api.patch(`/hospital/beds/${id}`, payload);
    return unwrapOne(res, "bed");
}

export async function getAdmissions(params = {}) {
    const res = await api.get("/hospital/admissions", { params });
    return unwrapItems(res);
}

export async function createAdmission(payload) {
    const res = await api.post("/hospital/admissions", payload);
    return unwrapOne(res, "admission");
}

export async function assignAdmissionBed(id, bedId) {
    const res = await api.patch(`/hospital/admissions/${id}/assign-bed`, { bedId });
    return unwrapOne(res, "admission");
}

export async function dischargeAdmission(id, dischargeSummary) {
    const res = await api.patch(`/hospital/admissions/${id}/discharge`, { dischargeSummary });
    return unwrapOne(res, "admission");
}
