import api from "./api";

function unwrap(res) {
  return res?.data?.data ?? res?.data;
}

export async function getMyNotifications(params = {}) {
  const res = await api.get("/notifications/me", { params });
  return unwrap(res);
}

export async function markNotificationRead(id) {
  const res = await api.patch(`/notifications/${id}/read`);
  return unwrap(res);
}

export async function markAllNotificationsRead() {
  const res = await api.patch("/notifications/me/read-all");
  return unwrap(res);
}
