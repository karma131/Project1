export function saveAuthSession(data, remember = true) {
  const { access_token, user } = data || {};

  if (!access_token || !user) {
    throw new Error("Invalid authentication response");
  }

  localStorage.setItem("access_token", access_token);
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("remember_login", remember ? "1" : "0");
  window.dispatchEvent(new Event("user:updated"));
}

export function getHomePath(role) {
  if (role === "ADMIN") return "/admin/users";
  if (role === "DOCTOR") return "/doctor/dashboard";
  if (role === "STAFF") return "/staff/admissions";
  return "/patient/appointments";
}
