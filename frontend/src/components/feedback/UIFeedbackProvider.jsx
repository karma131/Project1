import { useEffect, useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiCheck,
  FiCheckCircle,
  FiInfo,
  FiX,
  FiXCircle,
} from "react-icons/fi";
import {
  inferNotificationType,
  subscribeUiFeedback,
} from "../../utils/uiFeedback";

const toastStyle = {
  success: {
    icon: FiCheckCircle,
    iconClass: "bg-emerald-100 text-emerald-700",
    barClass: "bg-emerald-500",
    title: "Thành công",
  },
  error: {
    icon: FiXCircle,
    iconClass: "bg-rose-100 text-rose-700",
    barClass: "bg-rose-500",
    title: "Có lỗi xảy ra",
  },
  warning: {
    icon: FiAlertTriangle,
    iconClass: "bg-amber-100 text-amber-700",
    barClass: "bg-amber-500",
    title: "Cần lưu ý",
  },
  info: {
    icon: FiInfo,
    iconClass: "bg-sky-100 text-sky-700",
    barClass: "bg-sky-500",
    title: "Thông báo",
  },
};

export default function UIFeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const originalAlert = useRef(null);

  const removeToast = (id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  useEffect(() => {
    const unsubscribe = subscribeUiFeedback((event) => {
      if (event.kind === "toast") {
        const id = `${Date.now()}-${Math.random()}`;
        const toast = { ...event, id };
        setToasts((current) => [...current.slice(-3), toast]);
        window.setTimeout(() => removeToast(id), event.duration);
        return;
      }

      setDialog(event);
      setInputValue(event.defaultValue || "");
    });

    originalAlert.current = window.alert;
    window.alert = (message) => {
      const type = inferNotificationType(message);
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((current) => [
        ...current.slice(-3),
        {
          id,
          kind: "toast",
          message: String(message || ""),
          type,
          duration: 4200,
        },
      ]);
      window.setTimeout(() => removeToast(id), 4200);
    };

    return () => {
      unsubscribe();
      if (originalAlert.current) window.alert = originalAlert.current;
    };
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        dialog.resolve(dialog.kind === "prompt" ? null : false);
        setDialog(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dialog]);

  const closeDialog = (result) => {
    dialog?.resolve(result);
    setDialog(null);
  };

  const submitDialog = () => {
    if (dialog?.kind === "prompt") {
      if (dialog.required && !inputValue.trim()) return;
      closeDialog(inputValue);
      return;
    }
    closeDialog(true);
  };

  return (
    <>
      {children}

      <div className="pointer-events-none fixed right-4 top-4 z-[10000] flex w-[min(92vw,390px)] flex-col gap-3">
        {toasts.map((toast) => {
          const style = toastStyle[toast.type] || toastStyle.info;
          const Icon = style.icon;
          return (
            <div
              key={toast.id}
              className="pointer-events-auto relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15"
              role="status"
            >
              <div className={`absolute inset-y-0 left-0 w-1 ${style.barClass}`} />
              <div className="flex gap-3 p-4 pl-5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconClass}`}>
                  <Icon size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">{style.title}</p>
                  <p className="mt-0.5 whitespace-pre-line text-sm leading-5 text-slate-600">
                    {toast.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Đóng thông báo"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {dialog && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDialog(dialog.kind === "prompt" ? null : false);
            }
          }}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl shadow-slate-950/25"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ui-dialog-title"
          >
            <div className="border-b border-slate-100 bg-gradient-to-r from-sky-50 to-emerald-50 px-6 py-5">
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    dialog.tone === "danger"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-sky-100 text-sky-700"
                  }`}
                >
                  {dialog.kind === "prompt" ? (
                    <FiInfo size={22} />
                  ) : (
                    <FiAlertTriangle size={22} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 id="ui-dialog-title" className="text-lg font-extrabold text-slate-900">
                    {dialog.title}
                  </h2>
                  {dialog.message && (
                    <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-600">
                      {dialog.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => closeDialog(dialog.kind === "prompt" ? null : false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-white hover:text-slate-700"
                  aria-label="Đóng"
                >
                  <FiX size={19} />
                </button>
              </div>
            </div>

            {dialog.kind === "prompt" && (
              <div className="px-6 pt-5">
                {dialog.label && (
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {dialog.label}
                  </label>
                )}
                {dialog.multiline ? (
                  <textarea
                    autoFocus
                    rows={5}
                    value={inputValue}
                    onChange={(event) => setInputValue(event.target.value)}
                    placeholder={dialog.placeholder}
                    className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                  />
                ) : (
                  <input
                    autoFocus
                    value={inputValue}
                    onChange={(event) => setInputValue(event.target.value)}
                    placeholder={dialog.placeholder}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                  />
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 px-6 py-5">
              <button
                type="button"
                onClick={() => closeDialog(dialog.kind === "prompt" ? null : false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                {dialog.cancelText}
              </button>
              <button
                type="button"
                onClick={submitDialog}
                disabled={dialog.kind === "prompt" && dialog.required && !inputValue.trim()}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50 ${
                  dialog.tone === "danger"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-sky-600 hover:bg-sky-700"
                }`}
              >
                <FiCheck size={17} />
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
