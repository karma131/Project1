import React, { useMemo } from "react";
import { FiChevronRight } from "react-icons/fi";

function statusMeta(raw) {
    const s = String(raw || "").toUpperCase();

    switch (s) {
        case "PENDING":
            return {
                label: "Chờ xác nhận",
                badge: "bg-amber-50 text-amber-700 border-amber-200",
            };
        case "CONFIRMED":
            return {
                label: "Đã xác nhận",
                badge: "bg-sky-50 text-sky-700 border-sky-200",
            };
        case "SCHEDULED":
            return {
                label: "Đã lên lịch",
                badge: "bg-sky-50 text-sky-700 border-sky-200",
            };
        case "CHECKED_IN":
        case "CHECKED-IN":
            return {
                label: "Đã tiếp nhận",
                badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
            };
        case "COMPLETED":
            return {
                label: "Hoàn thành",
                badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
            };
        case "CANCELLED":
        case "CANCELED":
            return {
                label: "Đã hủy",
                badge: "bg-rose-50 text-rose-700 border-rose-200",
            };
        case "CANCELLED_BY_DOCTOR":
            return {
                label: "Bác sĩ hủy",
                badge: "bg-rose-50 text-rose-700 border-rose-200",
            };
        case "CANCELLED_BY_PATIENT":
            return {
                label: "Bệnh nhân hủy",
                badge: "bg-rose-50 text-rose-700 border-rose-200",
            };
        case "NO_SHOW":
            return {
                label: "Không đến",
                badge: "bg-slate-50 text-slate-700 border-slate-200",
            };
        default:
            return {
                label: s || "-",
                badge: "bg-slate-50 text-slate-700 border-slate-200",
            };
    }
}

function fmtDateTime(dt) {
    if (!dt) return "-";
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleString("vi-VN");
}

export default function AppointmentTable({
    rows,
    onConfirm,
    onCancel,
    onCreateRecord,
    onViewPatient,
    onViewDetail,
}) {
    const hasActions = useMemo(() => {
        return Boolean(onConfirm || onCancel || onCreateRecord || onViewPatient);
    }, [onConfirm, onCancel, onCreateRecord, onViewPatient]);

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                    <tr>
                        <th className="text-left px-4 py-3 font-semibold">Mã</th>
                        <th className="text-left px-4 py-3 font-semibold">Bệnh nhân</th>
                        <th className="text-left px-4 py-3 font-semibold">Thời gian</th>
                        <th className="text-left px-4 py-3 font-semibold">Trạng thái</th>
                        <th className="text-right px-4 py-3 font-semibold">Thao tác</th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                    {rows.map((r) => {
                        const st = statusMeta(r.status);

                        return (
                            <tr
                                key={r.id}
                                onClick={() => onViewDetail?.(r)}
                                className={[
                                    "group cursor-pointer transition-colors",
                                    "hover:bg-slate-50/80",
                                    "focus-within:bg-slate-50/80",
                                ].join(" ")}
                                title="Bấm để xem chi tiết"
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") onViewDetail?.(r);
                                }}
                            >
                                {/* Mã */}
                                <td className="px-4 py-3 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-slate-900">#{r.id}</span>
                                        <FiChevronRight className="text-slate-300 group-hover:text-slate-500 transition-colors" />
                                    </div>
                                </td>

                                {/* Bệnh nhân */}
                                <td className="px-4 py-3 min-w-[240px]">
                                    <div className="font-semibold text-slate-900">
                                        {r.patientName || "-"}
                                    </div>
                                    <div className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                                        {r.reason || "—"}
                                    </div>
                                </td>

                                {/* Thời gian */}
                                <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                                    {fmtDateTime(r.scheduledAt)}
                                </td>

                                {/* Trạng thái */}
                                <td className="px-4 py-3 whitespace-nowrap">
                                    <span
                                        className={[
                                            "inline-flex items-center",
                                            "px-2.5 py-1 rounded-full border",
                                            "text-xs font-semibold",
                                            st.badge,
                                        ].join(" ")}
                                    >
                                        {st.label}
                                    </span>
                                </td>

                                {/* Thao tác */}
                                <td className="px-4 py-3">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            className={[
                                                "px-3 py-1.5 rounded-xl border",
                                                "text-xs font-semibold",
                                                "text-slate-700 border-slate-200",
                                                "hover:bg-white hover:border-slate-300",
                                                "active:scale-[0.99] transition",
                                            ].join(" ")}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onViewPatient?.(r);
                                            }}
                                        >
                                            Hồ sơ
                                        </button>

                                        <button
                                            className={[
                                                "px-3 py-1.5 rounded-xl",
                                                "text-xs font-semibold text-white",
                                                "bg-sky-600 hover:bg-sky-700",
                                                "active:scale-[0.99] transition",
                                            ].join(" ")}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onConfirm?.(r);
                                            }}
                                        >
                                            Xác nhận
                                        </button>

                                        <button
                                            className={[
                                                "px-3 py-1.5 rounded-xl",
                                                "text-xs font-semibold text-white",
                                                "bg-rose-600 hover:bg-rose-700",
                                                "active:scale-[0.99] transition",
                                            ].join(" ")}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onCancel?.(r);
                                            }}
                                        >
                                            Hủy
                                        </button>

                                        <button
                                            className={[
                                                "px-3 py-1.5 rounded-xl border",
                                                "text-xs font-semibold",
                                                "text-slate-700 border-slate-200",
                                                "hover:bg-white hover:border-slate-300",
                                                "active:scale-[0.99] transition",
                                            ].join(" ")}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onCreateRecord?.(r);
                                            }}
                                        >
                                            Bệnh án
                                        </button>
                                    </div>

                                    {!hasActions ? (
                                        <div className="text-right text-xs text-slate-400 mt-1">
                                            —
                                        </div>
                                    ) : null}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
