import React, { useEffect, useMemo, useState } from "react";
import {
    FiArrowLeft,
    FiActivity,
    FiCalendar,
    FiCheck,
    FiClock,
    FiCreditCard,
    FiFileText,
    FiMail,
    FiMapPin,
    FiPhone,
    FiSearch,
    FiShield,
    FiUser,
    FiCamera,
} from "react-icons/fi";

const BASE_TABS = [
    { key: "overview", label: "Thông tin" },
    { key: "appointments", label: "Lịch hẹn" },
    { key: "records", label: "Bệnh án" },
    { key: "payments", label: "Thanh toán" },
];

const EDIT_TAB = { key: "edit", label: "Cập nhật" };

function formatDate(d) {
    if (!d) return "-";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "-";
    return dt.toLocaleDateString("vi-VN");
}

function formatDateTime(d) {
    if (!d) return "-";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "-";
    return `${dt.toLocaleDateString("vi-VN")} ${dt.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
    })}`;
}

function genderLabel(gender) {
    const value = String(gender || "").toUpperCase();
    if (value === "MALE") return "Nam";
    if (value === "FEMALE") return "Nữ";
    if (value === "OTHER") return "Khác";
    return "-";
}

function statusLabel(status) {
    const value = String(status || "").toUpperCase();
    if (value === "ACTIVE") return "Đang hoạt động";
    if (value === "INACTIVE") return "Không hoạt động";
    return value || "-";
}

function appointmentStatusLabel(status) {
    const value = String(status || "").toUpperCase();
    const map = {
        PENDING: "Chờ xác nhận",
        CONFIRMED: "Đã xác nhận",
        CHECKED_IN: "Đã tiếp nhận",
        COMPLETED: "Hoàn thành",
        NO_SHOW: "Không đến",
        CANCELLED: "Đã hủy",
        CANCELED: "Đã hủy",
        CANCELLED_BY_PATIENT: "Bệnh nhân hủy",
        CANCELLED_BY_DOCTOR: "Bác sĩ hủy",
    };
    return map[value] || value || "-";
}

function paymentMethodLabel(method) {
    const value = String(method || "").toUpperCase();
    const map = {
        CASH: "Tiền mặt",
        TRANSFER: "Chuyển khoản",
        CARD: "Thẻ ngân hàng",
        E_WALLET: "Ví điện tử",
        OTHER: "Khác",
    };
    return map[value] || value || "-";
}

function paymentStatusLabel(status) {
    const value = String(status || "").toUpperCase();
    const map = {
        PENDING: "Chờ duyệt",
        SUCCESS: "Thành công",
        FAILED: "Thất bại",
        REFUNDED: "Đã hoàn tiền",
        CANCELLED: "Đã hủy",
        CANCELED: "Đã hủy",
    };
    return map[value] || value || "-";
}

function statusClasses(status) {
    const value = String(status || "").toUpperCase();
    if (value === "ACTIVE" || value === "COMPLETED") {
        return "border-emerald-200 bg-emerald-50 text-emerald-700";
    }
    if (value === "CONFIRMED" || value === "CHECKED_IN") {
        return "border-sky-200 bg-sky-50 text-sky-700";
    }
    if (value === "PENDING") {
        return "border-amber-200 bg-amber-50 text-amber-700";
    }
    if (value.includes("CANCEL") || value === "NO_SHOW") {
        return "border-rose-200 bg-rose-50 text-rose-700";
    }
    return "border-slate-200 bg-slate-100 text-slate-600";
}

function getUser(patient) {
    return patient?.user || patient || {};
}

function getPatientName(patient) {
    return getUser(patient)?.fullName || patient?.fullName || "Bệnh nhân";
}

function getDoctorName(doctor) {
    return doctor?.fullName || doctor?.user?.fullName || "Bác sĩ";
}

function getDoctorSpecialty(doctor) {
    return doctor?.specialty || doctor?.specialty?.name || "";
}

function getInitials(name) {
    const words = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "BN";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function normalizeRecords(patient) {
    if (Array.isArray(patient?.medicalRecords)) return patient.medicalRecords;
    if (Array.isArray(patient?.records)) return patient.records;
    return [];
}

function normalizeAppointments(patient) {
    return Array.isArray(patient?.appointments) ? patient.appointments : [];
}

function money(value) {
    return `${Number(value || 0).toLocaleString("vi-VN")} đ`;
}

function EmptyState({ title, desc }) {
    return (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            {desc ? <p className="mt-1 text-sm text-slate-500">{desc}</p> : null}
        </div>
    );
}

function Badge({ children, className = "" }) {
    return (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${className}`}>
            {children}
        </span>
    );
}

function InfoTile({ icon: Icon, label, value }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                {Icon ? <Icon className="text-slate-400" /> : null}
                {label}
            </div>
            <p className="mt-2 break-words text-sm font-semibold text-slate-900">{value || "-"}</p>
        </div>
    );
}

function StatTile({ icon: Icon, label, value, hint }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950">{value}</p>
                    {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                    <Icon />
                </div>
            </div>
        </div>
    );
}

function Field({ label, children, className = "" }) {
    return (
        <label className={`space-y-1.5 ${className}`}>
            <span className="text-xs font-medium text-slate-600">{label}</span>
            {children}
        </label>
    );
}

const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400 disabled:bg-slate-50 disabled:text-slate-500";

export default function PatientDetailView({
    patient,
    loading = false,
    error = "",
    mode = "admin",
    defaultTab = "overview",
    payments = [],
    paymentsLoading = false,
    canEdit = false,
    saving = false,
    avatarSaving = false,
    onBack,
    onSave,
    onAvatarChange,
}) {
    const [activeTab, setActiveTab] = useState(defaultTab);
    const [search, setSearch] = useState("");
    const [selectedRecordId, setSelectedRecordId] = useState(null);
    const [form, setForm] = useState({});

    const user = getUser(patient);
    const fullName = getPatientName(patient);
    const appointments = useMemo(() => normalizeAppointments(patient), [patient]);
    const records = useMemo(() => normalizeRecords(patient), [patient]);
    const tabs = canEdit ? [...BASE_TABS, EDIT_TAB] : BASE_TABS;

    const phone = user?.phone || patient?.phone || "-";
    const email = user?.email || patient?.email || "-";
    const status = user?.status || patient?.status || "ACTIVE";
    const dob = patient?.dob || null;
    const address = patient?.address || "-";
    const insuranceCode = patient?.insuranceCode || "-";
    const note = patient?.note || "";
    const avatarUrl = user?.avatarUrl || user?.avatar || patient?.avatarUrl || patient?.avatar || "";

    useEffect(() => {
        setSelectedRecordId(records?.[0]?.id ?? null);
    }, [records]);

    useEffect(() => {
        setForm({
            fullName: fullName === "Bệnh nhân" ? "" : fullName,
            phone: phone === "-" ? "" : phone,
            email: email === "-" ? "" : email,
            gender: patient?.gender || "",
            dob: patient?.dob ? String(patient.dob).slice(0, 10) : "",
            address: address === "-" ? "" : address,
            insuranceCode: insuranceCode === "-" ? "" : insuranceCode,
            note,
        });
    }, [patient, fullName, phone, email, address, insuranceCode, note]);

    const filteredRecords = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return records;
        return records.filter((record) => {
            const doctor = getDoctorName(record?.doctor).toLowerCase();
            const specialty = getDoctorSpecialty(record?.doctor).toLowerCase();
            const diagnosis = String(record?.diagnosis || "").toLowerCase();
            return doctor.includes(keyword) || specialty.includes(keyword) || diagnosis.includes(keyword);
        });
    }, [records, search]);

    const selectedRecord = useMemo(
        () => records.find((record) => record.id === selectedRecordId) || null,
        [records, selectedRecordId],
    );

    const stats = useMemo(() => {
        const now = Date.now();
        const thirtyDays = 30 * 24 * 60 * 60 * 1000;
        const upcoming = appointments.filter((item) => {
            const time = new Date(item?.scheduledAt || item?.startTime).getTime();
            const statusValue = String(item?.status || "").toUpperCase();
            return !Number.isNaN(time) && time >= now && ["PENDING", "CONFIRMED"].includes(statusValue);
        }).length;
        const recent = appointments.filter((item) => {
            const time = new Date(item?.scheduledAt || item?.startTime).getTime();
            return !Number.isNaN(time) && now - time <= thirtyDays;
        }).length;
        return { upcoming, recent };
    }, [appointments]);

    const updateForm = (key) => (event) => {
        setForm((prev) => ({ ...prev, [key]: event.target.value }));
    };

    const submit = async () => {
        if (!onSave) return;
        await onSave({
            fullName: form.fullName,
            phone: form.phone,
            gender: form.gender || null,
            dob: form.dob || null,
            address: form.address || null,
            insuranceCode: form.insuranceCode || null,
            note: form.note || null,
        });
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-6xl p-4 md:p-6">
                <div className="h-10 w-36 animate-pulse rounded-lg bg-slate-200" />
                <div className="mt-4 h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
                <div className="mt-4 h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            </div>
        );
    }

    if (!patient) {
        return (
            <div className="mx-auto max-w-6xl p-4 md:p-6">
                {onBack ? (
                    <button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950">
                        <FiArrowLeft />
                        Quay lại
                    </button>
                ) : null}
                <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
                    <p className="font-semibold text-slate-900">{error || "Không tìm thấy hồ sơ bệnh nhân."}</p>
                </div>
            </div>
        );
    }

    return (
        <div className={mode === "patient" ? "mx-auto max-w-6xl" : "mx-auto max-w-6xl p-4 md:p-6"}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    {onBack ? (
                        <button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950">
                            <FiArrowLeft />
                            Quay lại
                        </button>
                    ) : null}
                    {mode === "patient" ? (
                        <>
                            <h1 className="text-3xl font-extrabold text-slate-900">Hồ sơ cá nhân</h1>
                            <p className="mt-1 text-sm text-slate-500">{fullName}</p>
                        </>
                    ) : (
                        <>
                            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Hồ sơ bệnh nhân
                            </p>
                            <h1 className="mt-1 text-2xl font-semibold text-slate-950 md:text-3xl">{fullName}</h1>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <FiSearch className="text-slate-400" />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="w-full bg-transparent text-sm outline-none sm:w-72"
                        placeholder="Tìm bệnh án, bác sĩ, chuyên khoa..."
                    />
                </div>
            </div>

            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 items-start gap-4">
                        <div className="relative shrink-0">
                            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-xl font-semibold text-slate-800">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
                                ) : (
                                    getInitials(fullName)
                                )}
                            </div>
                            {onAvatarChange ? (
                                <label className="absolute -bottom-2 -right-2 grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-white bg-slate-950 text-white shadow-md transition hover:bg-slate-800">
                                    <FiCamera className="h-4 w-4" />
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        disabled={avatarSaving}
                                        onChange={onAvatarChange}
                                    />
                                </label>
                            ) : null}
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="truncate text-xl font-semibold text-slate-950">{fullName}</h2>
                                <Badge className={statusClasses(status)}>{statusLabel(status)}</Badge>
                                <Badge className="border-slate-200 bg-white text-slate-600">{genderLabel(patient.gender)}</Badge>
                            </div>
                            <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                                <span className="inline-flex min-w-0 items-center gap-2">
                                    <FiPhone className="shrink-0 text-slate-400" />
                                    <span className="truncate">{phone}</span>
                                </span>
                                <span className="inline-flex min-w-0 items-center gap-2">
                                    <FiMail className="shrink-0 text-slate-400" />
                                    <span className="truncate">{email}</span>
                                </span>
                                <span className="inline-flex min-w-0 items-center gap-2">
                                    <FiCalendar className="shrink-0 text-slate-400" />
                                    <span>Ngày sinh: {formatDate(dob)}</span>
                                </span>
                                <span className="inline-flex min-w-0 items-center gap-2">
                                    <FiShield className="shrink-0 text-slate-400" />
                                    <span className="truncate">BHYT: {insuranceCode}</span>
                                </span>
                            </div>
                            <p className="mt-3 flex items-start gap-2 text-sm text-slate-600">
                                <FiMapPin className="mt-0.5 shrink-0 text-slate-400" />
                                <span>{address}</span>
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:w-[420px]">
                        <StatTile icon={FiClock} label="Lịch sắp tới" value={stats.upcoming} />
                        <StatTile icon={FiActivity} label="Lần khám gần đây" value={stats.recent} hint="30 ngày" />
                        <StatTile icon={FiFileText} label="Bệnh án" value={records.length} />
                        <StatTile icon={FiCreditCard} label="Thanh toán" value={payments.length} />
                    </div>
                </div>

                <div className="mt-5 flex gap-2 overflow-x-auto border-t border-slate-100 pt-4">
                    {tabs.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${
                                activeTab === tab.key
                                    ? "bg-slate-950 text-white"
                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </section>

            {error ? (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
            ) : null}

            <main className="mt-4">
                {activeTab === "overview" ? (
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-base font-semibold text-slate-950">
                            <FiUser />
                            Thông tin cơ bản
                        </div>
                        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                            <InfoTile icon={FiUser} label="Họ và tên" value={fullName} />
                            <InfoTile icon={FiPhone} label="Số điện thoại" value={phone} />
                            <InfoTile icon={FiMail} label="Email" value={email} />
                            <InfoTile icon={FiCalendar} label="Ngày sinh" value={formatDate(dob)} />
                            <InfoTile icon={FiShield} label="Mã BHYT" value={insuranceCode} />
                            <InfoTile icon={FiActivity} label="Trạng thái" value={statusLabel(status)} />
                            <InfoTile icon={FiMapPin} label="Địa chỉ" value={address} />
                            <InfoTile icon={FiFileText} label="Ghi chú" value={note || "-"} />
                        </div>
                    </section>
                ) : null}

                {activeTab === "appointments" ? (
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-base font-semibold text-slate-950">Lịch hẹn</h2>
                            <span className="text-xs text-slate-500">{appointments.length} mục</span>
                        </div>
                        <div className="mt-4 space-y-3">
                            {!appointments.length ? (
                                <EmptyState title="Chưa có lịch hẹn" desc="Lịch hẹn của bệnh nhân sẽ hiển thị tại đây." />
                            ) : (
                                appointments.map((appointment) => (
                                    <div key={appointment.id} className="rounded-xl border border-slate-200 p-4">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                            <div>
                                                <p className="font-semibold text-slate-950">{getDoctorName(appointment.doctor)}</p>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    {getDoctorSpecialty(appointment.doctor) || "Chưa có chuyên khoa"}
                                                </p>
                                                <p className="mt-2 text-sm text-slate-700">{formatDateTime(appointment.scheduledAt || appointment.startTime)}</p>
                                            </div>
                                            <Badge className={statusClasses(appointment.status)}>
                                                {appointmentStatusLabel(appointment.status)}
                                            </Badge>
                                        </div>
                                        {appointment.reason ? (
                                            <p className="mt-3 text-sm text-slate-600">Lý do: {appointment.reason}</p>
                                        ) : null}
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                ) : null}

                {activeTab === "records" ? (
                    <section className="grid gap-4 lg:grid-cols-5">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-base font-semibold text-slate-950">Bệnh án</h2>
                                <span className="text-xs text-slate-500">{filteredRecords.length}/{records.length} hồ sơ</span>
                            </div>
                            <div className="mt-4 grid gap-3 md:grid-cols-2">
                                {!filteredRecords.length ? (
                                    <div className="md:col-span-2">
                                        <EmptyState title="Chưa có bệnh án" desc="Không có hồ sơ phù hợp để hiển thị." />
                                    </div>
                                ) : (
                                    filteredRecords.map((record) => {
                                        const active = record.id === selectedRecordId;
                                        return (
                                            <button
                                                key={record.id}
                                                onClick={() => setSelectedRecordId(record.id)}
                                                className={`rounded-xl border p-4 text-left transition ${
                                                    active
                                                        ? "border-slate-950 bg-slate-50"
                                                        : "border-slate-200 bg-white hover:bg-slate-50"
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-slate-950">BA-{String(record.id).padStart(2, "0")}</p>
                                                        <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                                                            {record.diagnosis || "Chưa có chẩn đoán"}
                                                        </p>
                                                    </div>
                                                    <span className="shrink-0 text-xs text-slate-500">{formatDate(record.createdAt)}</span>
                                                </div>
                                                <p className="mt-3 truncate text-xs text-slate-500">
                                                    {getDoctorName(record.doctor)} {getDoctorSpecialty(record.doctor) ? `- ${getDoctorSpecialty(record.doctor)}` : ""}
                                                </p>
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-base font-semibold text-slate-950">Chi tiết bệnh án</h2>
                                <span className="text-xs text-slate-500">{selectedRecord ? formatDate(selectedRecord.createdAt) : ""}</span>
                            </div>
                            {!selectedRecord ? (
                                <div className="mt-4">
                                    <EmptyState title="Chưa chọn bệnh án" desc="Chọn một hồ sơ bên trái để xem chi tiết." />
                                </div>
                            ) : (
                                <div className="mt-4 space-y-3">
                                    <InfoTile label="Chẩn đoán" value={selectedRecord.diagnosis || "Chưa có"} />
                                    <InfoTile label="Điều trị / chỉ định" value={selectedRecord.treatmentPlan || "Chưa có"} />
                                    <InfoTile label="Ghi chú" value={selectedRecord.note || "-"} />
                                    <InfoTile label="Tái khám" value={formatDate(selectedRecord.followupDate)} />
                                </div>
                            )}
                        </div>
                    </section>
                ) : null}

                {activeTab === "payments" ? (
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-base font-semibold text-slate-950">Thanh toán</h2>
                            <span className="text-xs text-slate-500">{payments.length} giao dịch</span>
                        </div>
                        {paymentsLoading ? (
                            <p className="mt-6 text-center text-sm text-slate-500">Đang tải thanh toán...</p>
                        ) : !payments.length ? (
                            <div className="mt-4">
                                <EmptyState title="Chưa có thanh toán" desc="Các giao dịch thanh toán sẽ hiển thị tại đây." />
                            </div>
                        ) : (
                            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                                        <tr>
                                            <th className="px-4 py-3">Ngày</th>
                                            <th className="px-4 py-3 text-right">Số tiền</th>
                                            <th className="px-4 py-3">Phương thức</th>
                                            <th className="px-4 py-3">Trạng thái</th>
                                            <th className="px-4 py-3 text-right">Bill</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {payments.map((payment) => (
                                            <tr key={payment.id} className="hover:bg-slate-50">
                                                <td className="px-4 py-3 text-slate-700">{formatDateTime(payment.createdAt || payment.paidAt)}</td>
                                                <td className="px-4 py-3 text-right font-semibold text-slate-950">{money(payment.amount)}</td>
                                                <td className="px-4 py-3 text-slate-700">{paymentMethodLabel(payment.method)}</td>
                                                <td className="px-4 py-3 text-slate-700">{paymentStatusLabel(payment.status)}</td>
                                                <td className="px-4 py-3 text-right">
                                                    {payment.billUrl ? (
                                                        <a className="text-sm font-medium text-slate-950 underline-offset-4 hover:underline" href={payment.billUrl} target="_blank" rel="noreferrer">
                                                            Xem
                                                        </a>
                                                    ) : (
                                                        <span className="text-slate-400">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                ) : null}

                {activeTab === "edit" && canEdit ? (
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2 text-base font-semibold text-slate-950">
                            <FiUser />
                            Cập nhật hồ sơ
                        </div>
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                            <Field label="Họ và tên">
                                <input className={inputClass} value={form.fullName || ""} onChange={updateForm("fullName")} />
                            </Field>
                            <Field label="Số điện thoại">
                                <input className={inputClass} value={form.phone || ""} onChange={updateForm("phone")} />
                            </Field>
                            <Field label="Email">
                                <input className={inputClass} value={form.email || ""} disabled readOnly />
                            </Field>
                            <Field label="Giới tính">
                                <select className={inputClass} value={form.gender || ""} onChange={updateForm("gender")}>
                                    <option value="">Chọn</option>
                                    <option value="MALE">Nam</option>
                                    <option value="FEMALE">Nữ</option>
                                    <option value="OTHER">Khác</option>
                                </select>
                            </Field>
                            <Field label="Ngày sinh">
                                <input className={inputClass} type="date" value={form.dob || ""} onChange={updateForm("dob")} />
                            </Field>
                            <Field label="Mã BHYT">
                                <input className={inputClass} value={form.insuranceCode || ""} onChange={updateForm("insuranceCode")} />
                            </Field>
                            <Field label="Địa chỉ" className="md:col-span-2">
                                <input className={inputClass} value={form.address || ""} onChange={updateForm("address")} />
                            </Field>
                            <Field label="Ghi chú" className="md:col-span-2">
                                <textarea className={inputClass} rows={4} value={form.note || ""} onChange={updateForm("note")} />
                            </Field>
                        </div>
                        <div className="mt-5 flex justify-end">
                            <button
                                onClick={submit}
                                disabled={saving}
                                className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <FiCheck />
                                {saving ? "Đang lưu..." : "Lưu thay đổi"}
                            </button>
                        </div>
                    </section>
                ) : null}
            </main>
        </div>
    );
}
