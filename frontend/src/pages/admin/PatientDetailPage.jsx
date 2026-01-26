// src/pages/admin/PatientDetailPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    FiArrowLeft,
    FiSearch,
    FiFileText,
    FiUser,
    FiPhone,
    FiMail,
    FiMapPin,
    FiCalendar,
    FiShield,
    FiClock,
    FiChevronRight,
    FiActivity,
    FiCreditCard,
} from "react-icons/fi";
import api from "../../services/api";
import { formatDoctorNameWithDegree } from "../../utils/doctorUi";

const TABS = [
    { key: "overview", label: "Thông tin" },
    { key: "appointments", label: "Lịch hẹn" },
    { key: "emr", label: "Bệnh án" },
    { key: "payment", label: "Thanh toán" },
];

const formatDateVN = (d) => {
    if (!d) return "-";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "-";
    return dt.toLocaleDateString("vi-VN");
};

const formatDateTimeVN = (d) => {
    if (!d) return "-";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "-";
    return `${dt.toLocaleDateString("vi-VN")} • ${dt.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
    })}`;
};

const genderLabel = (g) => {
    if (!g) return "-";
    if (g === "MALE") return "Nam";
    if (g === "FEMALE") return "Nữ";
    return "Khác";
};

const statusMeta = (status) => {
    const s = (status || "").toUpperCase();
    if (s === "ACTIVE") {
        return {
            text: "Đang hoạt động",
            cls: "bg-emerald-50 text-emerald-700 border border-emerald-100",
            dot: "bg-emerald-500",
        };
    }
    return {
        text: "Không hoạt động",
        cls: "bg-slate-100 text-slate-600 border border-slate-200",
        dot: "bg-slate-400",
    };
};

const apptStatusLabel = (status) => {
    const s = (status || "").toUpperCase();
    const map = {
        PENDING: "Chờ xác nhận",
        CONFIRMED: "Đã xác nhận",
        COMPLETED: "Hoàn thành",
        NO_SHOW: "Không đến",
        CANCELLED_BY_PATIENT: "Bệnh nhân hủy",
        CANCELLED_BY_DOCTOR: "Bác sĩ hủy",
    };
    return map[s] || s;
};

const apptStatusPill = (status) => {
    const s = (status || "").toUpperCase();
    if (s === "CONFIRMED") return "bg-sky-50 text-sky-700 border border-sky-100";
    if (s === "PENDING") return "bg-amber-50 text-amber-700 border border-amber-100";
    if (s.includes("CANCELLED")) return "bg-rose-50 text-rose-700 border border-rose-100";
    if (s === "COMPLETED") return "bg-emerald-50 text-emerald-700 border border-emerald-100";
    if (s === "NO_SHOW") return "bg-slate-50 text-slate-700 border border-slate-200";
    return "bg-slate-100 text-slate-600 border border-slate-200";
};


function StatCard({ label, value, hint, icon: Icon, accent = "sky" }) {
    const accentMap = {
        sky: "from-sky-500/10 to-sky-500/0 ring-sky-500/10",
        emerald: "from-emerald-500/10 to-emerald-500/0 ring-emerald-500/10",
        amber: "from-amber-500/10 to-amber-500/0 ring-amber-500/10",
        violet: "from-violet-500/10 to-violet-500/0 ring-violet-500/10",
        slate: "from-slate-500/10 to-slate-500/0 ring-slate-500/10",
    };
    const cls = accentMap[accent] || accentMap.sky;

    return (
        <div className={`rounded-2xl bg-gradient-to-b ${cls} ring-1 p-4`}>
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 text-xl font-extrabold text-slate-900">{value}</p>
                    {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
                </div>
                <div className="h-10 w-10 rounded-2xl bg-white/80 border border-slate-200 flex items-center justify-center shadow-sm">
                    <Icon className="text-slate-700" />
                </div>
            </div>
        </div>
    );
}

function QuickAction({ icon: Icon, title, desc, onClick }) {
    return (
        <button
            onClick={onClick}
            className="group w-full text-left rounded-2xl border border-slate-200 bg-white/70 hover:bg-white transition-colors p-4 shadow-sm"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
                        <Icon />
                    </div>
                    <div>
                        <p className="text-sm font-extrabold text-slate-900">{title}</p>
                        <p className="mt-1 text-xs text-slate-600">{desc}</p>
                    </div>
                </div>
                <FiChevronRight className="text-slate-400 group-hover:text-slate-700 mt-1" />
            </div>
        </button>
    );
}

function EmptyState({ title, desc }) {
    return (
        <div className="rounded-3xl border border-dashed border-slate-200 p-7 text-center bg-gradient-to-b from-white to-slate-50">
            <p className="text-sm font-extrabold text-slate-900">{title}</p>
            <p className="mt-2 text-sm text-slate-600">{desc}</p>
        </div>
    );
}

export default function PatientDetailPage() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [activeTab, setActiveTab] = useState("emr");
    const [loading, setLoading] = useState(true);
    const [patient, setPatient] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedRecordId, setSelectedRecordId] = useState(null);

    const [payments, setPayments] = useState([]);
    const [paymentsLoading, setPaymentsLoading] = useState(false);
    const [paymentsLoaded, setPaymentsLoaded] = useState(false);

    const fetchPayments = async () => {
        try {
            setPaymentsLoading(true);

            const res = await api.get(`/billing/admin/payments`, {
                params: { patientProfileId: id },
            });

            const items = res?.data?.items || res?.data?.data?.items || [];
            setPayments(items);
            setPaymentsLoaded(true);
        } catch (err) {
            console.error("fetch payments error:", err);
            setPayments([]);
            setPaymentsLoaded(true);
        } finally {
            setPaymentsLoading(false);
        }
    };


    useEffect(() => {
        if (activeTab !== "payment") return;
        if (paymentsLoaded) return;
        fetchPayments();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, id, paymentsLoaded]);

    const fetchDetail = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/patients/${id}`);
            const data = res?.data?.data || null;

            setPatient(data);

            const first = data?.medicalRecords?.[0] || null;
            setSelectedRecordId(first?.id ?? null);
        } catch (err) {
            console.error("fetch patient detail error:", err);
            setPatient(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDetail();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const fullName = patient?.user?.fullName || "Bệnh nhân";
    const phone = patient?.user?.phone || "-";
    const email = patient?.user?.email || "-";
    const address = patient?.address || "-";
    const status = patient?.user?.status || "INACTIVE";
    const dob = patient?.dob || null;
    const insuranceCode = patient?.insuranceCode || "-";

    const appointments = patient?.appointments || [];
    const medicalRecords = patient?.medicalRecords || [];

    const meta = statusMeta(status);

    const upcomingCount = useMemo(() => {
        const now = Date.now();
        return appointments.filter((a) => {
            const t = new Date(a.scheduledAt).getTime();
            return !Number.isNaN(t) && t >= now && ["PENDING", "CONFIRMED"].includes((a.status || "").toUpperCase());
        }).length;
    }, [appointments]);

    const recentVisitCount = useMemo(() => {
        const now = Date.now();
        const thirty = 30 * 24 * 60 * 60 * 1000;
        return appointments.filter((a) => {
            const t = new Date(a.scheduledAt).getTime();
            return !Number.isNaN(t) && now - t <= thirty;
        }).length;
    }, [appointments]);

    const filteredRecords = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        if (!term) return medicalRecords;

        return medicalRecords.filter((r) => {
            const diag = (r.diagnosis || "").toLowerCase();
            const doc = (r.doctor?.fullName || "").toLowerCase();
            const spec = (r.doctor?.specialty || "").toLowerCase();
            return diag.includes(term) || doc.includes(term) || spec.includes(term);
        });
    }, [medicalRecords, searchTerm]);

    const selectedRecord = useMemo(() => {
        return medicalRecords.find((r) => r.id === selectedRecordId) || null;
    }, [medicalRecords, selectedRecordId]);

    const initials = useMemo(() => {
        const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return "P";
        return (parts[parts.length - 1][0] || "P").toUpperCase();
    }, [fullName]);

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto p-4 md:p-6">
                <div className="h-12 w-40 bg-slate-200/70 rounded-xl animate-pulse" />
                <div className="mt-4 h-44 bg-white rounded-3xl border border-slate-200 shadow-sm animate-pulse" />
                <div className="mt-4 h-96 bg-white rounded-3xl border border-slate-200 shadow-sm animate-pulse" />
            </div>
        );
    }

    if (!patient) {
        return (
            <div className="max-w-6xl mx-auto p-4 md:p-6">
                <button
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900"
                >
                    <FiArrowLeft />
                    Quay lại
                </button>
                <div className="mt-6 bg-white rounded-3xl border border-slate-200 p-6">
                    <p className="text-slate-700 font-semibold">Không tìm thấy hồ sơ bệnh nhân.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-6">
            {/* Top bar */}
            <div className="flex items-center justify-between gap-3">
                <button
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900"
                >
                    <FiArrowLeft />
                    Quay lại
                </button>

                <div className="flex items-center gap-2">
                    <div className="hidden md:flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-2 shadow-sm">
                        <FiSearch className="text-slate-400" />
                        <input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-72 text-sm outline-none placeholder:text-slate-400"
                            placeholder="Tìm theo chẩn đoán / bác sĩ / chuyên khoa..."
                        />
                    </div>
                </div>
            </div>

            {/* Header card */}
            <div className="mt-4 rounded-[28px] border border-slate-200 shadow-sm overflow-hidden bg-white">
                <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-sky-50 via-white to-violet-50 pointer-events-none" />
                    <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sky-200/40 blur-2xl pointer-events-none" />
                    <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-200/30 blur-2xl pointer-events-none" />

                    <div className="relative p-5 md:p-6">
                        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                            <div className="flex items-start gap-4">
                                <div className="relative">
                                    <div className="h-20 w-20 rounded-3xl bg-gradient-to-br from-sky-300 to-sky-100 flex items-center justify-center text-slate-800 text-3xl font-extrabold ring-4 ring-white shadow-sm">
                                        {initials}
                                    </div>
                                    <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-white border border-slate-200 flex items-center justify-center">
                                        <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                                    </span>
                                </div>

                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
                                            {fullName}
                                        </h1>
                                        <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${meta.cls}`}>
                                            {meta.text}
                                        </span>
                                        <span className="inline-flex items-center rounded-full bg-white/70 text-sky-700 border border-sky-100 px-3 py-1 text-xs font-semibold">
                                            {genderLabel(patient.gender)}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                                        <span className="inline-flex items-center gap-2">
                                            <FiPhone className="text-slate-400" />
                                            {phone}
                                        </span>
                                        <span className="inline-flex items-center gap-2">
                                            <FiMail className="text-slate-400" />
                                            <span className="truncate max-w-[240px]">{email}</span>
                                        </span>
                                        <span className="inline-flex items-center gap-2">
                                            <FiCalendar className="text-slate-400" />
                                            {dob ? `SN: ${formatDateVN(dob)}` : "SN: -"}
                                        </span>
                                        <span className="inline-flex items-center gap-2">
                                            <FiShield className="text-slate-400" />
                                            {insuranceCode}
                                        </span>
                                    </div>

                                    <div className="mt-3 flex items-start gap-2 text-sm text-slate-600">
                                        <FiMapPin className="text-slate-400 mt-0.5" />
                                        <span className="line-clamp-2">{address}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-[420px]">
                                <QuickAction
                                    icon={FiFileText}
                                    title="Bệnh án"
                                    desc="Xem danh sách bệnh án & chi tiết"
                                    onClick={() => setActiveTab("emr")}
                                />
                                <QuickAction
                                    icon={FiCreditCard}
                                    title="Thanh toán"
                                    desc="Xem lịch sử thanh toán của bệnh nhân"
                                    onClick={() => setActiveTab("payment")}
                                />
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <StatCard
                                label="Lịch hẹn sắp tới"
                                value={upcomingCount}
                                // hint="PENDING/CONFIRMED"
                                icon={FiClock}
                                accent="sky"
                            />
                            <StatCard
                                label="Lần khám gần đây"
                                value={recentVisitCount}
                                hint="Trong 30 ngày"
                                icon={FiActivity}
                                accent="amber"
                            />
                            <StatCard
                                label="Bệnh án"
                                value={medicalRecords.length}
                                hint="Tổng hồ sơ"
                                icon={FiFileText}
                                accent="violet"
                            />
                            <StatCard
                                label="Thanh toán"
                                value={payments.length}
                                hint="Tổng giao dịch"
                                icon={FiCreditCard}
                                accent="emerald"
                            />
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="px-5 md:px-6 pb-5">
                    <div className="flex items-center gap-2 overflow-x-auto rounded-2xl bg-white border border-slate-200 p-2 shadow-sm">
                        {TABS.map((t) => (
                            <button
                                key={t.key}
                                onClick={() => setActiveTab(t.key)}
                                className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                                    activeTab === t.key
                                        ? "bg-slate-900 text-white shadow-sm"
                                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="mt-4">
                {activeTab === "overview" && (
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
                        <div className="flex items-center gap-2 text-slate-900 font-extrabold">
                            <FiUser />
                            Thông tin bệnh nhân
                        </div>

                        <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
                            <div className="lg:col-span-2 rounded-3xl border border-slate-200 p-5 bg-gradient-to-b from-white to-slate-50">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                    <div className="rounded-2xl bg-white border border-slate-200 p-4">
                                        <p className="text-xs text-slate-500">Giới tính</p>
                                        <p className="mt-1 font-extrabold text-slate-900">
                                            {genderLabel(patient.gender)}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl bg-white border border-slate-200 p-4">
                                        <p className="text-xs text-slate-500">Ngày sinh</p>
                                        <p className="mt-1 font-extrabold text-slate-900">{formatDateVN(dob)}</p>
                                    </div>
                                    <div className="rounded-2xl bg-white border border-slate-200 p-4">
                                        <p className="text-xs text-slate-500">Bảo hiểm</p>
                                        <p className="mt-1 font-extrabold text-slate-900">{insuranceCode}</p>
                                    </div>
                                    <div className="rounded-2xl bg-white border border-slate-200 p-4">
                                        <p className="text-xs text-slate-500">Trạng thái</p>
                                        <p className="mt-1 font-extrabold text-slate-900">{meta.text}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-3xl border border-slate-200 p-5 bg-white">
                                <div className="flex items-center gap-2 font-extrabold text-slate-900">
                                    <FiMapPin className="text-slate-400" />
                                    Địa chỉ
                                </div>
                                <p className="mt-3 text-sm text-slate-700">{address}</p>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === "appointments" && (
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-slate-900 font-extrabold">
                                <FiClock />
                                Lịch hẹn
                            </div>
                            <span className="text-xs text-slate-500">{appointments.length} mục</span>
                        </div>

                        <div className="mt-4 space-y-2">
                            {appointments.length === 0 && (
                                <EmptyState
                                    title="Chưa có lịch hẹn"
                                    desc="Bệnh nhân chưa có lịch hẹn nào."
                                />
                            )}

                            {appointments.map((a) => (
                                <div
                                    key={a.id}
                                    className="rounded-2xl border border-slate-200 p-3 hover:bg-slate-50 transition-colors"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-slate-900 truncate">
                                                {formatDoctorNameWithDegree(a.doctor)}{" "}
                                                <span className="text-xs text-slate-500 font-normal">
                                                    • {a.doctor?.specialty || ""}
                                                </span>
                                            </p>
                                            <p className="mt-1 text-xs text-slate-600">
                                                {formatDateTimeVN(a.scheduledAt)}
                                            </p>
                                        </div>
                                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${apptStatusPill(a.status)}`}>
                                            {apptStatusLabel(a.status)}
                                        </span>
                                    </div>
                                    {a.reason && (
                                        <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                                            Lý do: {a.reason}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === "emr" && (
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                        <div className="lg:col-span-3">
                            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5">
                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-extrabold text-slate-900">Bệnh án</h2>
                                        <p className="text-sm text-slate-500 mt-1">
                                            Danh sách bệnh án theo từng lần khám.
                                        </p>
                                    </div>

                                    <div className="hidden md:flex items-center gap-2 rounded-full bg-slate-50 border border-slate-200 px-3 py-2">
                                        <FiSearch className="text-slate-400" />
                                        <input
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="w-56 text-sm outline-none bg-transparent placeholder:text-slate-400"
                                            placeholder="Tìm nhanh..."
                                        />
                                    </div>
                                </div>

                                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {filteredRecords.length === 0 && (
                                        <div className="md:col-span-2">
                                            <EmptyState
                                                title="Chưa có bệnh án"
                                                desc="Chưa có hồ sơ bệnh án nào."
                                            />
                                        </div>
                                    )}

                                    {filteredRecords.map((r) => {
                                        const active = r.id === selectedRecordId;
                                        return (
                                            <button
                                                key={r.id}
                                                onClick={() => setSelectedRecordId(r.id)}
                                                className={`text-left rounded-3xl border p-4 transition-all ${
                                                    active
                                                        ? "border-sky-200 bg-gradient-to-b from-sky-50 to-white shadow-sm"
                                                        : "border-slate-200 hover:bg-slate-50"
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <div className="inline-flex items-center gap-2 text-sm font-extrabold text-slate-900">
                                                            <FiFileText className="text-slate-400" />
                                                            BA-{String(r.id).padStart(2, "0")}
                                                        </div>
                                                        <p className="mt-1 text-sm text-slate-700 line-clamp-2">
                                                            {r.diagnosis || "Chưa có chẩn đoán"}
                                                        </p>
                                                    </div>

                                                    <span className="text-xs text-slate-500 whitespace-nowrap">
                                                        {formatDateVN(r.createdAt)}
                                                    </span>
                                                </div>

                                                <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                                                    <span className="font-semibold text-slate-700 truncate max-w-[180px]">
                                                        {r.doctor?.fullName || "-"}
                                                    </span>
                                                    <span className="text-slate-500 truncate max-w-[140px]">
                                                        {r.doctor?.specialty || ""}
                                                    </span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="mt-4 text-xs text-slate-500 text-right">
                                    Tổng: {medicalRecords.length} bệnh án
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-2">
                            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-extrabold text-slate-900">Chi tiết bệnh án</h3>
                                    <span className="text-xs text-slate-500">
                                        {selectedRecord?.createdAt ? formatDateVN(selectedRecord.createdAt) : ""}
                                    </span>
                                </div>

                                {!selectedRecord && (
                                    <EmptyState
                                        title="Chưa chọn bệnh án"
                                        desc="Chọn một bệnh án bên trái để xem chi tiết."
                                    />
                                )}

                                {selectedRecord && (
                                    <div className="mt-4 rounded-3xl border border-slate-200 p-4 bg-gradient-to-b from-white to-slate-50">
                                        <div>
                                            <p className="text-xs text-slate-500">Chẩn đoán</p>
                                            <p className="mt-1 text-sm font-semibold text-slate-900">
                                                {selectedRecord.diagnosis || "Chưa có"}
                                            </p>
                                        </div>

                                        <div className="mt-4 rounded-2xl bg-white border border-slate-200 p-4">
                                            <p className="text-xs text-slate-500">Điều trị / chỉ định</p>
                                            <p className="mt-1 text-sm text-slate-800 whitespace-pre-line">
                                                {selectedRecord.treatmentPlan || "Chưa có"}
                                            </p>
                                        </div>

                                        <div className="mt-3 rounded-2xl bg-white border border-slate-200 p-4">
                                            <p className="text-xs text-slate-500">Ghi chú</p>
                                            <p className="mt-1 text-sm text-slate-800 whitespace-pre-line">
                                                {selectedRecord.note || "—"}
                                            </p>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                                            <span className="inline-flex items-center gap-2">
                                                <FiCalendar className="text-slate-400" />
                                                Follow-up:{" "}
                                                <span className="font-semibold text-slate-900">
                                                    {selectedRecord.followupDate ? formatDateVN(selectedRecord.followupDate) : "—"}
                                                </span>
                                            </span>
                                            <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
                                                <FiClock className="text-slate-400" />
                                                {formatDateTimeVN(selectedRecord.createdAt)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === "payment" && (
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-slate-900 font-extrabold">
                                <FiCreditCard />
                                Thanh toán
                            </div>
                            <span className="text-xs text-slate-500">{payments.length} giao dịch</span>
                        </div>

                        <div className="mt-4">
                            {paymentsLoading && (
                                <div className="py-8 text-center text-slate-400 text-sm">
                                    Đang tải thanh toán...
                                </div>
                            )}

                            {!paymentsLoading && payments.length === 0 && (
                                <EmptyState
                                    title="Chưa có thanh toán"
                                    desc="Bệnh nhân chưa có giao dịch thanh toán."
                                />
                            )}

                            {!paymentsLoading && payments.length > 0 && (
                                <div className="overflow-hidden rounded-2xl border border-slate-200">
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-slate-50 text-slate-500">
                                            <tr className="[&>th]:py-3 [&>th]:px-4 text-left">
                                                <th className="w-[22%]">Ngày</th>
                                                <th className="w-[16%] text-right">Số tiền</th>
                                                <th className="w-[14%]">Phương thức</th>
                                                <th className="w-[14%]">Trạng thái</th>
                                                <th className="w-[14%]">Record</th>
                                                <th className="w-[20%] text-right">Bill</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {payments.map((p) => (
                                                <tr key={p.id} className="hover:bg-slate-50/60">
                                                    <td className="px-4 py-3 text-slate-700">
                                                        {formatDateTimeVN(p.createdAt || p.paidAt)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                                                        {Number(p.amount || 0).toLocaleString("vi-VN")} đ
                                                    </td>
                                                    <td className="px-4 py-3 text-slate-700">{p.method}</td>
                                                    <td className="px-4 py-3 text-slate-700">{p.status}</td>
                                                    <td className="px-4 py-3 text-slate-700">#{p.medicalRecordId}</td>
                                                    <td className="px-4 py-3 text-right">
                                                        {p.billUrl ? (
                                                            <a
                                                                href={p.billUrl}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-xs text-sky-600 hover:underline"
                                                            >
                                                                Xem bill
                                                            </a>
                                                        ) : (
                                                            <span className="text-xs text-slate-400">—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
