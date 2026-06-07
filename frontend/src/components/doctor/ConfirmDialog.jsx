import { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  FiAlertTriangle,
  FiCalendar,
  FiCheck,
  FiX,
} from "react-icons/fi";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmText = "Xác nhận",
  cancelText = "Hủy",
  onClose,
  onConfirm,
  confirmColor = "primary",
}) {
  const isDanger = confirmColor === "danger" || confirmColor === "error";

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 backdrop-blur-[3px]"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.62)" }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
      role="presentation"
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_32px_90px_rgba(2,8,23,0.48)] ring-1 ring-black/5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="appointment-confirm-title"
      >
        <div
          className={`h-1.5 w-full ${
            isDanger
              ? "bg-gradient-to-r from-rose-500 to-orange-500"
              : "bg-gradient-to-r from-sky-600 to-emerald-500"
          }`}
        />
        <div
          className="border-b border-slate-200 bg-white px-6 py-6"
        >
          <div className="flex items-start gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border shadow-sm ${
                isDanger
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-sky-200 bg-sky-50 text-sky-700"
              }`}
            >
              {isDanger ? <FiAlertTriangle size={23} /> : <FiCalendar size={23} />}
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id="appointment-confirm-title"
                className="text-xl font-extrabold tracking-tight text-slate-900"
              >
                {title}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-slate-400 transition hover:border-slate-200 hover:bg-slate-50 hover:text-slate-700"
              aria-label="Đóng"
            >
              <FiX size={19} />
            </button>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-100"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] ${
              isDanger
                ? "bg-rose-600 shadow-rose-600/20 hover:bg-rose-700"
                : "bg-sky-600 shadow-sky-600/20 hover:bg-sky-700"
            }`}
          >
            {isDanger ? <FiAlertTriangle size={17} /> : <FiCheck size={18} />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
