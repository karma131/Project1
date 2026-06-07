const listeners = new Set();

function emit(event) {
  listeners.forEach((listener) => listener(event));
}

export function subscribeUiFeedback(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notify(message, options = {}) {
  emit({
    kind: "toast",
    message: String(message || ""),
    type: options.type || "info",
    duration: options.duration ?? 4200,
  });
}

export function confirmAction(options) {
  const config =
    typeof options === "string" ? { message: options } : options || {};

  return new Promise((resolve) => {
    emit({
      kind: "confirm",
      title: config.title || "Xác nhận thao tác",
      message: config.message || "Bạn có chắc chắn muốn tiếp tục?",
      confirmText: config.confirmText || "Xác nhận",
      cancelText: config.cancelText || "Hủy",
      tone: config.tone || "danger",
      resolve,
    });
  });
}

export function promptAction(options) {
  const config =
    typeof options === "string" ? { message: options } : options || {};

  return new Promise((resolve) => {
    emit({
      kind: "prompt",
      title: config.title || "Nhập thông tin",
      message: config.message || "",
      label: config.label || "",
      placeholder: config.placeholder || "",
      defaultValue: config.defaultValue || "",
      confirmText: config.confirmText || "Xác nhận",
      cancelText: config.cancelText || "Hủy",
      required: config.required ?? false,
      multiline: config.multiline ?? true,
      resolve,
    });
  });
}

export function inferNotificationType(message) {
  const text = String(message || "").toLowerCase();
  if (
    text.includes("thất bại") ||
    text.includes("không ") ||
    text.includes("lỗi") ||
    text.includes("thiếu")
  ) {
    return "error";
  }
  if (
    text.includes("thành công") ||
    text.includes("đã ") ||
    text.includes("hoàn thành")
  ) {
    return "success";
  }
  if (text.includes("vui lòng") || text.includes("chưa ")) {
    return "warning";
  }
  return "info";
}
