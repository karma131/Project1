import api from "./api";

function unwrap(res) {
  return res?.data?.data ?? res?.data;
}

export async function getMe() {
  const res = await api.get("/me");
  return unwrap(res);
}

export async function updateMyAvatar(avatarDataUrl) {
  const res = await api.patch("/me/avatar", { avatarDataUrl });
  return unwrap(res);
}
