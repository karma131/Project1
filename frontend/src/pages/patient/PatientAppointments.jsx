// src/pages/patient/PatientAppointments.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiCalendar, FiChevronLeft, FiChevronRight, FiList, FiSearch } from "react-icons/fi";
import { cancelAppointment, getMyAppointments } from "../../services/patientApi";
import { formatDoctorNameWithDegree } from "../../utils/doctorUi";
import { confirmAction } from "../../utils/uiFeedback";

import { Calendar, dateFnsLocalizer } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { format, parse, startOfWeek, getDay } from "date-fns";
import vi from "date-fns/locale/vi";

const locales = { vi };
const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
    getDay,
    locales,
});

function cx(...classes) {
    return classes.filter(Boolean).join(" ");
}

function formatDateTime(value) {
    if (!value) return "";
    try {
        return new Date(value).toLocaleString("vi-VN");
    } catch {
        return String(value);
    }
}

function StatusBadge({ status }) {
    const cfg = {
        PENDING: { label: "Đang chờ", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
        SCHEDULED: { label: "Đang chờ", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
        CONFIRMED: { label: "Đã xác nhận", cls: "bg-blue-50 text-blue-700 ring-blue-200" },
        CHECKED_IN: { label: "Đã tiếp nhận", cls: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
        "CHECKED-IN": { label: "Đã tiếp nhận", cls: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
        COMPLETED: { label: "Hoàn thành", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
        CANCELLED: { label: "Đã hủy", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
        CANCELED: { label: "Đã hủy", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
        CANCELLED_BY_DOCTOR: { label: "Bác sĩ hủy", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
        CANCELLED_BY_PATIENT: { label: "Bạn hủy", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
        NO_SHOW: { label: "Vắng mặt", cls: "bg-slate-50 text-slate-700 ring-slate-200" },
    };
    const s = cfg[status] || { label: status || "—", cls: "bg-slate-50 text-slate-700 ring-slate-200" };

    return (
        <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1", s.cls)}>
            {s.label}
        </span>
    );
}

function SkeletonRow() {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white/70 p-4">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-4 w-56 rounded bg-slate-100" />
                    <div className="h-3 w-72 rounded bg-slate-100" />
                    <div className="h-3 w-48 rounded bg-slate-100" />
                </div>
                <div className="h-8 w-20 rounded-xl bg-slate-100" />
            </div>
        </div>
    );
}

function AppointmentDetailModal({ open, appt, onClose, onRebook, onCancel, canceling }) {
    if (!open || !appt) return null;

    const canCancel = ["PENDING", "SCHEDULED", "CONFIRMED"].includes(appt?.status);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/30" onClick={onClose} />

            <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.18)]">
                <div className="px-5 py-4 border-b border-slate-200/70 bg-white/70 backdrop-blur flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-lg font-semibold text-slate-900 truncate">
                            {formatDoctorNameWithDegree(appt.doctor) || "Bác sĩ"}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                            <StatusBadge status={appt.status} />
                            {appt.doctor?.specialty ? (
                                <span className="text-xs text-slate-500">• {appt.doctor.specialty}</span>
                            ) : null}
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Đóng
                    </button>
                </div>

                <div className="p-5 space-y-3">
                    <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                        <p className="text-sm text-slate-700">
                            <span className="text-slate-500">Thời gian:</span>{" "}
                            <span className="font-semibold text-slate-900">{formatDateTime(appt.scheduledAt)}</span>
                        </p>

                        {appt.reason ? (
                            <p className="mt-2 text-sm text-slate-700">
                                <span className="text-slate-500">Lý do:</span>{" "}
                                <span className="font-medium text-slate-900">{appt.reason}</span>
                            </p>
                        ) : null}

                        <p className="mt-2 text-sm text-slate-700">
                            <span className="text-slate-500">Mã lịch hẹn:</span>{" "}
                            <span className="font-medium text-slate-900">{appt.id}</span>
                        </p>

                        {appt.cancelReason ? (
                            <p className="mt-2 text-sm text-rose-700">
                                <span className="text-rose-600">Lý do hủy:</span>{" "}
                                <span className="font-semibold">{appt.cancelReason}</span>
                            </p>
                        ) : null}
                    </div>

                    <div className="flex flex-wrap justify-end gap-2">
                        {canCancel ? (
                            <button
                                onClick={() => onCancel(appt.id)}
                                disabled={canceling}
                                className={cx(
                                    "rounded-full border px-4 py-2 text-sm font-semibold transition",
                                    canceling
                                        ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                                        : "border-rose-200 text-rose-700 hover:bg-rose-50"
                                )}
                            >
                                {canceling ? "Đang hủy..." : "Hủy lịch"}
                            </button>
                        ) : null}

                        <button
                            onClick={() => onRebook(appt)}
                            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-slate-800"
                        >
                            Đặt lịch tái khám
                        </button>

                        <button
                            onClick={onClose}
                            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function statusEventClass(status) {
    const s = String(status || "").toUpperCase();
    if (s.includes("CANCELLED")) return "bg-rose-50 border-rose-200 text-rose-800";
    if (s === "COMPLETED") return "bg-emerald-50 border-emerald-200 text-emerald-800";
    if (s === "CONFIRMED") return "bg-sky-50 border-sky-200 text-sky-800";
    if (s === "PENDING" || s === "SCHEDULED") return "bg-amber-50 border-amber-200 text-amber-800";
    if (s === "NO_SHOW") return "bg-slate-50 border-slate-200 text-slate-800";
    return "bg-white border-slate-200 text-slate-800";
}

function RBCEvent({ event }) {
    const appt = event?.resource;
    const doctorName = appt ? formatDoctorNameWithDegree(appt.doctor) : event?.title;
    return (
        <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold">
                {doctorName || "Lịch hẹn"}
            </p>
            {appt?.reason ? (
                <p className="truncate text-[10px] opacity-80">
                    {appt.reason}
                </p>
            ) : null}
        </div>
    );
}

function RBCToolbar(props) {
    const { label, onNavigate, onView, view } = props;

    return (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
                    <button
                        type="button"
                        onClick={() => props.onView("month")}
                        className={cx(
                            "rounded-full px-4 py-2 text-xs font-semibold transition",
                            props.view === "month" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"
                        )}
                    >
                        Tháng
                    </button>

                    <button
                        type="button"
                        onClick={() => props.onView("week")}
                        className={cx(
                            "rounded-full px-4 py-2 text-xs font-semibold transition",
                            props.view === "week" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"
                        )}
                    >
                        Tuần
                    </button>

                </div>

                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-sm">
                    <button
                        type="button"
                        onClick={() => onNavigate("PREV")}
                        className="p-2 rounded-full hover:bg-slate-100 transition"
                        title="Trước"
                        aria-label="Trước"
                    >
                        <FiChevronLeft size={16} />
                    </button>

                    <span className="text-xs font-semibold text-slate-800 px-1">
                        {label}
                    </span>

                    <button
                        type="button"
                        onClick={() => onNavigate("NEXT")}
                        className="p-2 rounded-full hover:bg-slate-100 transition"
                        title="Sau"
                        aria-label="Sau"
                    >
                        <FiChevronRight size={16} />
                    </button>
                </div>

                <button
                    type="button"
                    onClick={() => onNavigate("TODAY")}
                    className="px-4 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold shadow hover:bg-pink-600 transition"
                >
                    Hôm nay
                </button>
            </div>
        </div>
    );
}

export default function PatientAppointments() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [items, setItems] = useState([]);
    const [status, setStatus] = useState("");

    const [q, setQ] = useState("");
    const [cancelingId, setCancelingId] = useState(null);

    const [viewMode, setViewMode] = useState("list"); // list | calendar

    const [detailOpen, setDetailOpen] = useState(false);
    const [selectedAppt, setSelectedAppt] = useState(null);
    const [calView, setCalView] = useState("month"); // "week" | "month"
    const [calDate, setCalDate] = useState(new Date());

    const openDetail = (appt) => {
        setSelectedAppt(appt);
        setDetailOpen(true);
    };

    const closeDetail = () => {
        setDetailOpen(false);
        setSelectedAppt(null);
    };

    const load = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await getMyAppointments(status ? { status } : {});
            setItems(res.data || []);
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi tải lịch hẹn");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status]);

    const stats = useMemo(() => {
        const total = items.length;
        const pending = items.filter((i) => ["PENDING", "SCHEDULED"].includes(i.status)).length;
        const confirmed = items.filter((i) => i.status === "CONFIRMED").length;
        const completed = items.filter((i) => i.status === "COMPLETED").length;
        const canceled = items.filter((i) =>
            ["CANCELLED_BY_PATIENT", "CANCELLED_BY_DOCTOR", "NO_SHOW"].includes(i.status)
        ).length;
        return { total, pending, confirmed, completed, canceled };
    }, [items]);

    const filtered = useMemo(() => {
        const query = q.trim().toLowerCase();
        if (!query) return items;

        return items.filter((a) => {
            const doctorName = formatDoctorNameWithDegree(a.doctor) || "";
            return (
                String(a.id).includes(query) ||
                String(a.reason || "").toLowerCase().includes(query) ||
                String(doctorName).toLowerCase().includes(query) ||
                String(a.doctor?.specialty || "").toLowerCase().includes(query)
            );
        });
    }, [items, q]);

    const canCancel = (a) => ["PENDING", "SCHEDULED", "CONFIRMED"].includes(a?.status);

    const onCancel = async (id) => {
        const ok = await confirmAction({
            title: "Hủy lịch hẹn",
            message: "Bạn chắc chắn muốn hủy lịch hẹn này?",
            confirmText: "Hủy lịch hẹn",
        });
        if (!ok) return;

        try {
            setCancelingId(id);
            setError("");
            await cancelAppointment(id);
            await load();
            if (selectedAppt?.id === id) closeDetail();
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi hủy lịch hẹn");
        } finally {
            setCancelingId(null);
        }
    };

    const onRebook = (appt) => {
        const doctorId = appt?.doctor?.id || "";
        const revisitFromId = appt?.id || "";

        const qs = new URLSearchParams();
        if (doctorId) qs.set("doctorId", String(doctorId));
        if (revisitFromId) qs.set("revisitFromId", String(revisitFromId));

        navigate(`/patient/appointments/new?${qs.toString()}`);
    };

    // ===== RBC events
    const events = useMemo(() => {
        return (filtered || [])
            .filter((a) => a?.scheduledAt)
            .map((a) => {
                const start = new Date(a.scheduledAt);
                const duration = Number(a.durationMinutes || 30);
                const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 30;
                const end = new Date(start.getTime() + safeDuration * 60 * 1000);

                return {
                    id: a.id,
                    title: formatDoctorNameWithDegree(a.doctor) || "Lịch hẹn",
                    start,
                    end,
                    resource: a,
                };
            });
    }, [filtered]);

    const messages = useMemo(
        () => ({
            today: "Hôm nay",
            previous: "Trước",
            next: "Sau",
            month: "Tháng",
            week: "Tuần",
            day: "Ngày",
            agenda: "Danh sách",
            date: "Ngày",
            time: "Giờ",
            event: "Lịch hẹn",
            noEventsInRange: "Không có lịch hẹn trong khoảng này",
            showMore: (total) => `+${total} thêm`,
        }),
        []
    );

    return (
        <div className="mx-auto max-w-6xl">
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-slate-900">Lịch hẹn</h1>
                <p className="mt-1 text-sm text-slate-500">Quản lý và theo dõi lịch khám của bạn.</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-sky-50 via-white to-pink-50 shadow-[0_18px_45px_rgba(15,23,42,0.08)] overflow-hidden">
            {/* TOP BAR */}
            <div className="px-5 py-4 border-b border-slate-200/70 flex flex-wrap gap-4 items-center justify-between backdrop-blur-sm bg-white/60">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                    <div className="flex rounded-full border border-slate-200 bg-white px-1 py-1 shadow-sm">
                        <button
                            type="button"
                            onClick={() => setViewMode("list")}
                            className={cx(
                                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition",
                                viewMode === "list" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"
                            )}
                        >
                            <FiList />
                            Danh sách
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("calendar")}
                            className={cx(
                                "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition",
                                viewMode === "calendar" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"
                            )}
                        >
                            <FiCalendar />
                            Lịch
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate("/patient/appointments/new")}
                        className="px-4 py-2 rounded-full bg-pink-500 text-white text-xs font-semibold shadow hover:bg-pink-600 transition"
                    >
                        + Đặt lịch hẹn
                    </button>

                    {loading ? (
                        <span className="text-xs text-slate-500">Đang tải...</span>
                    ) : null}
                </div>

                <div className="flex flex-wrap gap-3 items-center">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Tìm theo bác sĩ, mã, lý do..."
                            className="pl-9 pr-3 py-2 text-xs rounded-full border border-slate-200 bg-white/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400 min-w-[220px]"
                        />
                    </div>

                    <span className="text-xs text-slate-500">
                        Tổng:{" "}
                        <span className="font-semibold text-slate-700">
                            {filtered.length}
                        </span>
                    </span>
                </div>
            </div>

            {/* STATS + FILTER */}
            <div className="px-5 py-3 border-b border-slate-200/70 bg-white/70 backdrop-blur flex flex-wrap gap-2 items-center justify-between">
                <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-slate-50 px-3 py-1 text-slate-700 ring-1 ring-slate-200">
                        Tổng: <b>{stats.total}</b>
                    </span>
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-700 ring-1 ring-amber-200">
                        Đang chờ: <b>{stats.pending}</b>
                    </span>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700 ring-1 ring-blue-200">
                        Xác nhận: <b>{stats.confirmed}</b>
                    </span>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200">
                        Hoàn thành: <b>{stats.completed}</b>
                    </span>
                    <span className="rounded-full bg-rose-50 px-3 py-1 text-rose-700 ring-1 ring-rose-200">
                        Đã hủy: <b>{stats.canceled}</b>
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-slate-600">Lọc:</label>
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs outline-none focus:ring-2 focus:ring-slate-200"
                    >
                        <option value="">Tất cả</option>
                        <option value="PENDING">Đang chờ</option>
                        <option value="CONFIRMED">Đã xác nhận</option>
                        <option value="COMPLETED">Hoàn thành</option>
                        <option value="CANCELLED_BY_PATIENT">Đã hủy (bạn)</option>
                        <option value="CANCELLED_BY_DOCTOR">Đã hủy (bác sĩ)</option>
                    </select>
                </div>
            </div>

            {error ? (
                <div className="px-5 py-3 bg-rose-50 border-b border-rose-200 text-rose-700 text-sm">
                    {error}
                </div>
            ) : null}

            {/* BODY */}
            <div className="p-5">
                {viewMode === "calendar" ? (
                    <div className="rounded-3xl border border-slate-200 bg-white/70 p-4 shadow-sm">
                        <div className="rbc-wrap">
                            <Calendar
                                localizer={localizer}
                                events={events}
                                startAccessor="start"
                                endAccessor="end"
                                messages={messages}
                                views={["month", "week"]}
                                view={calView}
                                onView={(v) => setCalView(v)}
                                date={calDate}
                                onNavigate={(d) => setCalDate(d)}
                                popup={false}
                                selectable={false}
                                components={{
                                    toolbar: RBCToolbar,
                                    event: RBCEvent,
                                }}
                                onSelectEvent={(event) => {
                                    const appt = event?.resource;
                                    if (appt) openDetail(appt);
                                }}
                                eventPropGetter={(event) => {
                                    const appt = event?.resource;
                                    const cls = statusEventClass(appt?.status);

                                    return {
                                        className: cx(
                                            "rounded-2xl border shadow-[0_8px_20px_rgba(15,23,42,0.10)] px-2 py-1",
                                            cls
                                        ),
                                        style: { cursor: "pointer", pointerEvents: "auto" },
                                    };
                                }}
                                style={{ height: 720 }}
                            />

                        </div>
                    </div>
                ) : loading ? (
                    <div className="space-y-3">
                        <SkeletonRow />
                        <SkeletonRow />
                        <SkeletonRow />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="rounded-3xl border border-slate-200 bg-white/70 p-10 text-center">
                        <p className="text-sm font-semibold text-slate-800">Chưa có lịch hẹn</p>
                        <p className="text-sm text-slate-500 mt-1">Khi bạn đặt lịch, chúng sẽ xuất hiện ở đây.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filtered.map((a) => (
                            <div
                                key={a.id}
                                onClick={() => openDetail(a)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => e.key === "Enter" && openDetail(a)}
                                className="cursor-pointer rounded-3xl border border-slate-200 bg-white/70 p-4 shadow-[0_8px_20px_rgba(15,23,42,0.10)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.16)] transition"
                            >
                                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="truncate text-base font-semibold text-slate-900">
                                                {formatDoctorNameWithDegree(a.doctor) || "Bác sĩ"}
                                            </p>
                                            <StatusBadge status={a.status} />
                                            {a.doctor?.specialty ? (
                                                <span className="text-xs text-slate-500">• {a.doctor.specialty}</span>
                                            ) : null}
                                        </div>

                                        <div className="mt-2 space-y-1">
                                            <p className="text-sm text-slate-700">
                                                <span className="text-slate-500">Thời gian:</span>{" "}
                                                <span className="font-semibold text-slate-900">{formatDateTime(a.scheduledAt)}</span>
                                            </p>

                                            {a.cancelReason ? (
                                                <p className="text-xs text-rose-700">
                                                    Lý do hủy: <span className="font-medium">{a.cancelReason}</span>
                                                </p>
                                            ) : a.reason ? (
                                                <p className="text-xs text-slate-500">
                                                    Lý do: <span className="font-medium text-slate-700">{a.reason}</span>
                                                </p>
                                            ) : (
                                                <p className="text-xs text-slate-500">
                                                    Mã lịch hẹn: <span className="font-medium text-slate-700">{a.id}</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2 md:justify-end">
                                        {canCancel(a) ? (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onCancel(a.id);
                                                }}
                                                disabled={cancelingId === a.id}
                                                className={cx(
                                                    "rounded-full border px-4 py-2 text-xs font-semibold transition",
                                                    cancelingId === a.id
                                                        ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                                                        : "border-rose-200 text-rose-700 hover:bg-rose-50"
                                                )}
                                            >
                                                {cancelingId === a.id ? "Đang hủy..." : "Hủy lịch"}
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <AppointmentDetailModal
                open={detailOpen}
                appt={selectedAppt}
                onClose={closeDetail}
                onRebook={onRebook}
                onCancel={onCancel}
                canceling={cancelingId === selectedAppt?.id}
            />
            </div>
        </div>
    );
}
