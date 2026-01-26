// src/pages/doctor/DoctorAppointments.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiChevronLeft, FiChevronRight, FiList, FiCalendar } from "react-icons/fi";
import ConfirmDialog from "../../components/doctor/ConfirmDialog";
import EmptyState from "../../components/doctor/EmptyState";
import MedicalRecordForm from "../../components/doctor/MedicalRecordForm";
import MedicalRecordServices from "../../components/doctor/MedicalRecordServices";
import {
    getDoctorAppointments,
    updateAppointmentStatus,
    createDoctorMedicalRecord,
    addMedicalRecordService,
} from "../../services/doctorApi";

import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Typography,
} from "@mui/material";

import { Calendar, dateFnsLocalizer } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { format as dfFormat } from "date-fns";
import vi from "date-fns/locale/vi";

const TAB_ITEMS = [
    { key: "all", label: "Tất cả" },
    { key: "pending", label: "Chờ xác nhận" },
    { key: "upcoming", label: "Sắp tới" },
    { key: "history", label: "Lịch sử" },
];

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

function statusEventClass(status) {
    const s = String(status || "").toUpperCase();
    if (s.includes("CANCELLED")) return "bg-rose-50 border-rose-200 text-rose-800";
    if (s === "COMPLETED") return "bg-emerald-50 border-emerald-200 text-emerald-800";
    if (s === "CONFIRMED") return "bg-sky-50 border-sky-200 text-sky-800";
    if (s === "PENDING") return "bg-amber-50 border-amber-200 text-amber-800";
    if (s === "NO_SHOW") return "bg-slate-50 border-slate-200 text-slate-800";
    return "bg-white border-slate-200 text-slate-800";
}

function DoctorRBCEvent({ event }) {
    const appt = event?.resource;
    return (
        <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold">
                {appt?.patientName || "Bệnh nhân"}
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
    const { label, onNavigate, onView, view, calView, setCalView } = props;

    return (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
                    <button
                        type="button"
                        onClick={() => {
                            setCalView("month");
                            onView("month");
                        }}
                        className={cx(
                            "rounded-full px-4 py-2 text-xs font-semibold transition",
                            (calView || view) === "month"
                                ? "bg-slate-900 text-white"
                                : "text-slate-600 hover:bg-slate-50"
                        )}
                    >
                        Tháng
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setCalView("week");
                            onView("week");
                        }}
                        className={cx(
                            "rounded-full px-4 py-2 text-xs font-semibold transition",
                            (calView || view) === "week"
                                ? "bg-slate-900 text-white"
                                : "text-slate-600 hover:bg-slate-50"
                        )}
                    >
                        Tuần
                    </button>
                </div>

                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-sm">
                    <button
                        type="button"
                        onClick={() => onNavigate("PREV")}
                        className="rounded-full p-2 transition hover:bg-slate-100"
                        title="Trước"
                        aria-label="Trước"
                    >
                        <FiChevronLeft size={16} />
                    </button>

                    <span className="px-1 text-xs font-semibold text-slate-800">{label}</span>

                    <button
                        type="button"
                        onClick={() => onNavigate("NEXT")}
                        className="rounded-full p-2 transition hover:bg-slate-100"
                        title="Sau"
                        aria-label="Sau"
                    >
                        <FiChevronRight size={16} />
                    </button>
                </div>

                <button
                    type="button"
                    onClick={() => onNavigate("TODAY")}
                    className="rounded-full bg-pink-500 px-4 py-2 text-xs font-semibold text-white shadow transition hover:bg-pink-600"
                >
                    Hôm nay
                </button>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const cfg = {
        PENDING: { label: "Đang chờ", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
        CONFIRMED: { label: "Đã xác nhận", cls: "bg-blue-50 text-blue-700 ring-blue-200" },
        COMPLETED: { label: "Hoàn thành", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
        CANCELLED_BY_DOCTOR: { label: "Đã hủy (BS)", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
        CANCELLED_BY_PATIENT: { label: "Đã hủy (BN)", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
        NO_SHOW: { label: "Không đến", cls: "bg-slate-50 text-slate-700 ring-slate-200" },
    };

    const s = cfg[String(status || "").toUpperCase()] || {
        label: status || "—",
        cls: "bg-slate-50 text-slate-700 ring-slate-200",
    };

    return (
        <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1", s.cls)}>
            {s.label}
        </span>
    );
}

function normalizeAppointment(a) {
    const patientName = a?.patient?.user?.fullName || a?.patientName || "-";
    const patientId = a?.patientProfileId ?? a?.patient?.id ?? null;

    return {
        ...a,
        patientName,
        patientId,
    };
}

function canConfirm(appt) {
    return String(appt?.status || "").toUpperCase() === "PENDING";
}

function canCancel(appt) {
    const st = String(appt?.status || "").toUpperCase();
    return ["PENDING", "CONFIRMED"].includes(st);
}

function isHistory(appt) {
    const st = String(appt?.status || "").toUpperCase();
    return ["COMPLETED", "CANCELLED_BY_DOCTOR", "CANCELLED_BY_PATIENT", "NO_SHOW"].includes(st);
}

function AppointmentDetailModal({
    open,
    appt,
    onClose,
    onConfirm,
    onCancel,
    onCreateRecord,
    onViewPatient,
    onViewDetail,
}) {
    if (!open || !appt) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/30" onClick={onClose} />

            <div className="relative w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="truncate text-lg font-semibold text-slate-900">
                            Lịch hẹn #{appt.id}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                            <StatusBadge status={appt.status} />
                            <span className="text-xs text-slate-500">
                                • {formatDateTime(appt.scheduledAt)}
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Đóng
                    </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                        <p className="text-xs font-semibold text-slate-700">Bệnh nhân</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">{appt.patientName || "-"}</p>
                        <p className="mt-1 text-xs text-slate-600">
                            ID: <span className="font-semibold">{appt.patientId ?? appt.patientProfileId ?? "-"}</span>
                        </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                        <p className="text-xs font-semibold text-slate-700">Thông tin khám</p>
                        <p className="mt-1 text-sm text-slate-700">
                            <span className="text-slate-500">Lý do:</span>{" "}
                            <span className="font-semibold text-slate-900">{appt.reason || "—"}</span>
                        </p>
                        {appt.cancelReason ? (
                            <p className="mt-1 text-sm text-rose-700">
                                <span className="text-rose-600">Lý do hủy:</span>{" "}
                                <span className="font-semibold">{appt.cancelReason}</span>
                            </p>
                        ) : null}
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                    <button
                        onClick={() => onViewDetail(appt)}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Xem chi tiết
                    </button>

                    <button
                        onClick={() => onViewPatient(appt)}
                        disabled={!appt.patientId && !appt.patientProfileId}
                        className={cx(
                            "rounded-xl border px-4 py-2 text-sm font-semibold transition",
                            appt.patientId || appt.patientProfileId
                                ? "border-slate-200 text-slate-700 hover:bg-slate-50"
                                : "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                        )}
                    >
                        Xem bệnh nhân
                    </button>

                    {!isHistory(appt) ? (
                        <button
                            onClick={() => onCreateRecord(appt)}
                            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            Tạo bệnh án
                        </button>
                    ) : null}

                    {canConfirm(appt) ? (
                        <button
                            onClick={() => onConfirm(appt)}
                            className="rounded-xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                        >
                            Xác nhận
                        </button>
                    ) : null}

                    {canCancel(appt) ? (
                        <button
                            onClick={() => onCancel(appt)}
                            className="rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                        >
                            Hủy lịch
                        </button>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

export default function DoctorAppointments() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);

    const [activeTab, setActiveTab] = useState("all");
    const [q, setQ] = useState("");

    const [viewMode, setViewMode] = useState("list"); // "list" | "calendar"

    const [detailOpen, setDetailOpen] = useState(false);
    const [selectedAppt, setSelectedAppt] = useState(null);

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [draftServices, setDraftServices] = useState([]);

    // ===== calendar state
    const [calView, setCalView] = useState("month"); // "month" | "week"
    const [calDate, setCalDate] = useState(new Date());

    // ===== medical record dialog state (NEW)
    const [recordOpen, setRecordOpen] = useState(false);
    const [recordSubmitting, setRecordSubmitting] = useState(false);
    const [createdRecordId, setCreatedRecordId] = useState(null);

    const fetchData = useCallback(async (keyword = "") => {
        try {
            setLoading(true);

            const res = await getDoctorAppointments({
                page: 1,
                limit: 200,
                keyword: keyword,
            });

            const itemsRaw = Array.isArray(res) ? res : (res.items || res.data || []);
            const items = itemsRaw.map(normalizeAppointment);

            setRows(items);
        } catch (err) {
            console.error("getDoctorAppointments error:", err);
            setRows([]);
            alert("Không tải được danh sách lịch hẹn");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData("");
    }, [fetchData]);

    const filtered = useMemo(() => {
        let list = rows;

        if (activeTab === "pending") {
            list = list.filter((x) => String(x.status).toUpperCase() === "PENDING");
        }

        if (activeTab === "upcoming") {
            list = list.filter((x) =>
                ["CONFIRMED", "PENDING"].includes(String(x.status).toUpperCase())
            );
        }

        if (activeTab === "history") {
            list = list.filter((x) =>
                ["COMPLETED", "CANCELLED_BY_DOCTOR", "CANCELLED_BY_PATIENT", "NO_SHOW"].includes(
                    String(x.status).toUpperCase()
                )
            );
        }

        const keyword = q.trim().toLowerCase();
        if (!keyword) return list;

        return list.filter((x) => {
            const name = String(x.patientName || "").toLowerCase();
            const reason = String(x.reason || "").toLowerCase();
            return name.includes(keyword) || reason.includes(keyword);
        });
    }, [rows, activeTab, q]);

    const events = useMemo(() => {
        return (filtered || [])
            .filter((a) => a?.scheduledAt)
            .map((a) => {
                const start = new Date(a.scheduledAt);
                const duration = Number(a.durationMinutes || 30);
                const end = new Date(start.getTime() + duration * 60 * 1000);

                return {
                    id: a.id,
                    title: `${a.patientName || "Bệnh nhân"} • ${String(a.status || "").toUpperCase()}`,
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
            event: "Lịch",
            noEventsInRange: "Không có lịch hẹn trong khoảng này",
            showMore: (total) => `+${total} thêm`,
        }),
        []
    );

    const openDetail = (appt) => {
        setSelectedAppt(appt);
        setDetailOpen(true);
    };

    const closeDetail = () => {
        setDetailOpen(false);
        setSelectedAppt(null);
    };

    const onConfirm = (appt) => {
        setSelectedAppt(appt);
        setConfirmOpen(true);
    };

    const onCancel = (appt) => {
        setSelectedAppt(appt);
        setCancelReason("");
        setCancelOpen(true);
    };

    const doConfirm = async () => {
        if (!selectedAppt) return;

        try {
            setConfirmOpen(false);
            await updateAppointmentStatus(selectedAppt.id, { status: "CONFIRMED" });
            await fetchData(q.trim());
        } catch (err) {
            console.error("confirm error:", err);
            alert("Xác nhận thất bại");
        }
    };

    const doCancel = async () => {
        if (!selectedAppt) return;

        try {
            const reason = cancelReason.trim();
            setCancelOpen(false);

            await updateAppointmentStatus(selectedAppt.id, {
                status: "CANCELLED_BY_DOCTOR",
                cancelReason: reason || null,
            });

            await fetchData(q.trim());

            if (detailOpen) closeDetail();
        } catch (err) {
            console.error("cancel error:", err);
            alert("Hủy thất bại");
        }
    };

    const onCreateRecord = (appt) => {
        setSelectedAppt(appt);
        setCreatedRecordId(null);
        setDraftServices([]);
        setRecordOpen(true);
    };

    const closeRecord = () => {
        if (recordSubmitting) return;
        setRecordOpen(false);
        setCreatedRecordId(null);
    };

    const doCreateRecord = async (payloadFromForm) => {
        if (!selectedAppt) return;

        try {
            setRecordSubmitting(true);

            const patientProfileId =
                selectedAppt.patientId ??
                selectedAppt.patientProfileId ??
                payloadFromForm?.patientProfileId ??
                null;
            const apptId = Number(selectedAppt.id);
            const payload = {
            ...payloadFromForm,
            patientProfileId: patientProfileId ? Number(patientProfileId) : undefined,
            };
            // const created = await createDoctorMedicalRecord(apptId, payload);
            const record = await createDoctorMedicalRecord(apptId, payload);
            const recordId = record?.id;

            if (!recordId) {
                alert("Tạo bệnh án thành công nhưng không nhận được recordId để hiển thị dịch vụ.");
                setRecordOpen(false);
                await fetchData(q.trim());
                return;
            }
            const services = Array.isArray(draftServices) ? draftServices : [];
            if (services.length > 0) {
                await Promise.all(
                    services.map((s) =>
                        addMedicalRecordService(Number(recordId), {
                            serviceId: Number(s.serviceId),
                            quantity: Number(s.quantity || 1),
                        })
                    )
                );
            }

            setCreatedRecordId(Number(recordId));
            setDraftServices([]);
            await fetchData(q.trim());
            closeRecord();
            // setDraftServices([]);
            // setCreatedRecordId(null);
        } catch (err) {
            console.error("create record error:", err);
            alert("Lưu bệnh án thất bại");
        } finally {
            setRecordSubmitting(false);
        }
    };

    const onViewPatient = (appt) => {
        const id = appt?.patientId ?? appt?.patientProfileId ?? appt?.patient?.id ?? null;
        if (!id) return;
        navigate(`/doctor/patients/${id}`);
    };

    const onViewDetail = (appt) => {
        navigate(`/doctor/appointments/${appt.id}`);
    };

    return (
        <div className="max-w-6xl mx-auto space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
                <div className="px-6 pt-4 border-b border-slate-200">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                        <div className="flex gap-8 text-sm font-medium overflow-x-auto">
                            {TAB_ITEMS.map((t) => (
                                <button
                                    key={t.key}
                                    onClick={() => setActiveTab(t.key)}
                                    className={cx(
                                        "pb-3 border-b-2 transition-colors whitespace-nowrap",
                                        activeTab === t.key
                                            ? "border-sky-500 text-sky-600"
                                            : "border-transparent text-slate-500 hover:text-slate-800"
                                    )}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <div className="flex rounded-3xl border border-slate-200 bg-white p-1 shadow-sm">
                                <button
                                    onClick={() => setViewMode("list")}
                                    className={cx(
                                        "flex items-center gap-2 rounded-3xl px-4 py-2 text-sm font-semibold transition",
                                        viewMode === "list"
                                            ? "bg-slate-900 text-white"
                                            : "text-slate-600 hover:bg-slate-50"
                                    )}
                                >
                                    <FiList />
                                    Danh sách
                                </button>

                                <button
                                    onClick={() => setViewMode("calendar")}
                                    className={cx(
                                        "flex items-center gap-2 rounded-3xl px-4 py-2 text-sm font-semibold transition",
                                        viewMode === "calendar"
                                            ? "bg-slate-900 text-white"
                                            : "text-slate-600 hover:bg-slate-50"
                                    )}
                                >
                                    <FiCalendar />
                                    Lịch
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="px-6 pt-4">
                    <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
                        <div className="relative flex-1">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") fetchData(e.currentTarget.value.trim());
                                }}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500"
                                placeholder="Tìm theo tên bệnh nhân / lý do..."
                            />
                        </div>
                    </div>
                </div>

                <div className="px-6 pb-5">
                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                        {loading ? (
                            <div className="py-10 text-center text-slate-400 text-sm">
                                Đang tải dữ liệu...
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="p-6">
                                <EmptyState
                                    title="Không có dữ liệu"
                                    desc="Thử đổi tab hoặc từ khóa tìm kiếm."
                                />
                            </div>
                        ) : viewMode === "calendar" ? (
                            <div className="p-4">
                                <div className="h-[720px]">
                                    <Calendar
                                        localizer={localizer}
                                        events={events}
                                        startAccessor="start"
                                        endAccessor="end"
                                        messages={messages}
                                        views={["month", "week"]}
                                        view={calView}
                                        date={calDate}
                                        onView={(view) => setCalView(view)}
                                        onNavigate={(date) => setCalDate(date)}
                                        defaultView="month"
                                        popup={false}
                                        selectable={false}
                                        components={{
                                            toolbar: (props) => (
                                                <RBCToolbar
                                                    {...props}
                                                    calView={calView}
                                                    setCalView={setCalView}
                                                />
                                            ),
                                            event: DoctorRBCEvent,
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
                        ) : (
                            <div className="divide-y divide-slate-200">
                                {filtered.map((a) => (
                                    <div
                                        key={a.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => openDetail(a)}
                                        onKeyDown={(e) => e.key === "Enter" && openDetail(a)}
                                        className="p-4 hover:bg-slate-50 cursor-pointer transition"
                                    >
                                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="truncate text-base font-semibold text-slate-800">
                                                        {a.patientName || "-"}
                                                    </p>
                                                    <StatusBadge status={a.status} />
                                                </div>

                                                <div className="mt-2 space-y-1">
                                                    <p className="text-sm text-slate-600">
                                                        <span className="text-slate-500">Thời gian:</span>{" "}
                                                        <span className="font-medium text-slate-800">
                                                            {formatDateTime(a.scheduledAt)}
                                                        </span>
                                                    </p>

                                                    {a.reason ? (
                                                        <p className="text-xs text-slate-500">
                                                            Lý do: <span className="font-medium">{a.reason}</span>
                                                        </p>
                                                    ) : (
                                                        <p className="text-xs text-slate-500">
                                                            Mã lịch hẹn: <span className="font-medium">{a.id}</span>
                                                        </p>
                                                    )}

                                                    {a.cancelReason ? (
                                                        <p className="text-xs text-rose-700">
                                                            Lý do hủy: <span className="font-medium">{a.cancelReason}</span>
                                                        </p>
                                                    ) : null}
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-2 md:justify-end">
                                                {canConfirm(a) ? (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onConfirm(a);
                                                        }}
                                                        className="rounded-xl border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                                    >
                                                        Xác nhận
                                                    </button>
                                                ) : null}

                                                {canCancel(a) ? (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onCancel(a);
                                                        }}
                                                        className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                                    >
                                                        Hủy
                                                    </button>
                                                ) : null}

                                                {!isHistory(a) ? (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onCreateRecord(a);
                                                        }}
                                                        className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                                    >
                                                        Tạo bệnh án
                                                    </button>
                                                ) : null}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <p className="mt-2 text-xs text-slate-500 text-right">
                        Tổng: {filtered.length} lịch hẹn
                    </p>
                </div>
            </div>

            <AppointmentDetailModal
                open={detailOpen}
                appt={selectedAppt}
                onClose={closeDetail}
                onConfirm={onConfirm}
                onCancel={onCancel}
                onCreateRecord={onCreateRecord}
                onViewPatient={onViewPatient}
                onViewDetail={onViewDetail}
            />

            <ConfirmDialog
                open={confirmOpen}
                title="Xác nhận lịch hẹn"
                description={`Xác nhận lịch hẹn #${selectedAppt?.id || ""} với bệnh nhân "${
                    selectedAppt?.patientName || selectedAppt?.patient?.user?.fullName || ""
                }"?`}
                confirmText="Xác nhận"
                confirmColor="success"
                onClose={() => setConfirmOpen(false)}
                onConfirm={doConfirm}
            />

            <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle fontWeight={900}>Hủy lịch hẹn</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary">
                        Nhập lý do hủy (tuỳ chọn).
                    </Typography>
                    <TextField
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Ví dụ: Bận lịch đột xuất..."
                        fullWidth
                        multiline
                        minRows={3}
                        sx={{ mt: 1.5 }}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button variant="outlined" onClick={() => setCancelOpen(false)}>
                        Đóng
                    </Button>
                    <Button variant="contained" color="error" onClick={doCancel}>
                        Hủy lịch
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={recordOpen}
                onClose={closeRecord}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle fontWeight={700}>
                    Tạo bệnh án
                </DialogTitle>

                <DialogContent sx={{ pt: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                        Bệnh nhân:{" "}
                        <b>{selectedAppt?.patientName || selectedAppt?.patient?.user?.fullName || "-"}</b>
                    </Typography>

                    <div className="mt-4 grid gap-4">
                        {/* 1) Form bệnh án */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-4">
                            <div className="text-sm font-extrabold text-slate-900">
                                Thông tin bệnh án
                            </div>
                            <div className="mt-1 text-sm text-slate-500">
                                Nhập chẩn đoán và hướng điều trị.
                            </div>

                            <div className="mt-4">
                                <MedicalRecordForm
                                    submitting={recordSubmitting}
                                    onSubmit={doCreateRecord}
                                    hidePatientField
                                    patientProfileId={selectedAppt?.patientId ?? selectedAppt?.patientProfileId ?? ""}
                                />
                            </div>
                        </div>

                        {/* 2) Chọn dịch vụ */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="text-sm font-extrabold text-slate-900">
                                        Dịch vụ
                                    </div>
                                    <div className="mt-1 text-sm text-slate-500">
                                        Chọn các dịch vụ áp dụng cho bệnh án này.
                                    </div>
                                </div>

                                {/* {createdRecordId ? (
                                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                        Đã tạo bệnh án
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                                        Cần lưu bệnh án
                                    </span>
                                )} */}
                            </div>

                            <div className="mt-4">
                                <MedicalRecordServices
                                    medicalRecordId={createdRecordId}
                                    draftItems={draftServices}
                                    onDraftChange={setDraftServices}
                                    />

                                    {!createdRecordId ? (
                                    <div className="mt-2 text-xs text-slate-500">
                                        Khi bấm <b>Lưu bệnh án</b>, hệ thống sẽ lưu bệnh án và các dịch vụ đã chọn cùng lúc.
                                    </div>
                                    ) : null}
                            </div>
                        </div>
                    </div>
                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button
                        variant="outlined"
                        onClick={closeRecord}
                        disabled={recordSubmitting}
                    >
                        Đóng
                    </Button>
                </DialogActions>
            </Dialog>

        </div>
    );
}
