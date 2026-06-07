// src/pages/DoctorDetailPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    FiArrowLeft,
    FiMail,
    FiPhone,
    FiMapPin,
    FiStar,
    FiBriefcase,
    FiCalendar,
    FiUsers,
    FiEdit2,
    FiSave,
    FiX,
} from "react-icons/fi";
import api from "../../services/api";
import { getDoctorAvatarById, formatDoctorNameWithDegree } from "../../utils/doctorUi";
import { confirmAction } from "../../utils/uiFeedback";
const dayLabel = (d) => {
    const map = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    return map[d] ?? `D${d}`;
};

const statusLabel = (s) => {
    const map = {
        PENDING: "Chờ xác nhận",
        SCHEDULED: "Đã lên lịch",
        CONFIRMED: "Đã xác nhận",
        CHECKED_IN: "Đã tiếp nhận",
        "CHECKED-IN": "Đã tiếp nhận",
        COMPLETED: "Hoàn thành",
        NO_SHOW: "Không đến",
        CANCELLED: "Đã hủy",
        CANCELED: "Đã hủy",
        CANCELLED_BY_PATIENT: "Bệnh nhân hủy",
        CANCELLED_BY_DOCTOR: "Bác sĩ hủy",
    };
    return map[s] || s;
};

const statusPillClass = (s) => {
    const base = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border";
    switch (s) {
        case "CONFIRMED":
            return `${base} bg-emerald-50 text-emerald-700 border-emerald-200`;
        case "COMPLETED":
            return `${base} bg-sky-50 text-sky-700 border-sky-200`;
        case "PENDING":
            return `${base} bg-amber-50 text-amber-800 border-amber-200`;
        case "CANCELLED_BY_PATIENT":
        case "CANCELLED_BY_DOCTOR":
        case "CANCELLED":
        case "CANCELED":
            return `${base} bg-rose-50 text-rose-700 border-rose-200`;
        case "NO_SHOW":
            return `${base} bg-slate-50 text-slate-700 border-slate-200`;
        default:
            return `${base} bg-slate-50 text-slate-700 border-slate-200`;
    }
};

const Input = ({ label, value, onChange, type = "text", placeholder }) => (
    <div className="space-y-1">
        <div className="text-xs font-semibold text-slate-600">{label}</div>
        <input
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
        />
    </div>
);

const Textarea = ({ label, value, onChange, rows = 4, placeholder }) => (
    <div className="space-y-1">
        <div className="text-xs font-semibold text-slate-600">{label}</div>
        <textarea
            rows={rows}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
        />
    </div>
);

const Select = ({ label, value, onChange, children }) => (
    <div className="space-y-1">
        <div className="text-xs font-semibold text-slate-600">{label}</div>
        <select
            value={value}
            onChange={onChange}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
        >
            {children}
        </select>
    </div>
);

export default function DoctorDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState(null);
    const [loading, setLoading] = useState(true);

    const [tab, setTab] = useState("overview"); // overview | schedule | appointments

    // Edit mode
    const [isEditing, setIsEditing] = useState(false);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);

    // Options for selects (optional)
    const [specialties, setSpecialties] = useState([]);
    const [clinics, setClinics] = useState([]);
    const [optionsLoading, setOptionsLoading] = useState(false);
    
    const [slotModalOpen, setSlotModalOpen] = useState(false);
    const [slotForm, setSlotForm] = useState({
        dayOfWeek: 1,
        start: "08:00",
        end: "11:30",
        slotMinutes: 30,
    });
    const [slotSaving, setSlotSaving] = useState(false);
    const [slotDeletingId, setSlotDeletingId] = useState(null);
    const createWorkingSlot = async () => {
        try {
            setSlotSaving(true);
            await api.post(`/doctors/${id}/working-slots`, {
                dayOfWeek: Number(slotForm.dayOfWeek),
                start: slotForm.start,
                end: slotForm.end,
                slotMinutes: Number(slotForm.slotMinutes),
                isActive: true,
            });

            setSlotModalOpen(false);
            await fetchDetail(); // reload doctor (workingSlots)
        } catch (err) {
            console.error(err);
            alert("Thêm lịch khám thất bại");
        } finally {
            setSlotSaving(false);
        }
    };
    const deleteWorkingSlot = async (slotId) => {
        const okConfirm = await confirmAction({
            title: "Xóa khung giờ",
            message: "Bạn có chắc muốn xóa khung giờ làm việc này?",
            confirmText: "Xóa khung giờ",
        });
        if (!okConfirm) return;

        try {
            setSlotDeletingId(slotId);
            await api.delete(`/working-slots/${slotId}`);
            await fetchDetail();
        } catch (err) {
            console.error(err);
            alert("Xóa lịch khám thất bại");
        } finally {
            setSlotDeletingId(null);
        }
    };
    const fetchDetail = async () => {
        const res = await api.get(`/doctors/${id}`);
        setDoctor(res.data);

        // init form
        setForm({
            fullName: res.data?.user?.fullName || "",
            phone: res.data?.user?.phone || "",
            email: res.data?.user?.email || "",
            status: res.data?.user?.status || "ACTIVE",

            specialtyId: res.data?.specialty?.id ? String(res.data.specialty.id) : "",
            clinicId: res.data?.clinic?.id ? String(res.data.clinic.id) : "",

            experienceYears: res.data?.experienceYears ?? 0,
            bio: res.data?.bio || "",
        });
    };

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                await fetchDetail();
            } catch (err) {
                console.error(err);
                setDoctor(null);
            } finally {
                setLoading(false);
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    useEffect(() => {
        (async () => {
            try {
                setOptionsLoading(true);

                const [spRes, clRes] = await Promise.allSettled([
                    api.get("/specialties"),
                    api.get("/clinics"),
                ]);

                if (spRes.status === "fulfilled") {
                    setSpecialties(spRes.value?.data?.data || spRes.value?.data || []);
                }
                if (clRes.status === "fulfilled") {
                    setClinics(clRes.value?.data?.data || clRes.value?.data || []);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setOptionsLoading(false);
            }
        })();
    }, []);

    const stats = useMemo(() => {
        if (!doctor) return { upcoming: 0, patients: 0 };

        const now = Date.now();

        const appts = doctor.appointments || [];

        // 1) Lịch hẹn sắp tới: chỉ tính PENDING/CONFIRMED và scheduledAt >= now
        const upcoming = appts.filter((a) => {
            const t = new Date(a.scheduledAt).getTime();
            if (Number.isNaN(t)) return false;

            const s = String(a.status || "").toUpperCase();
            return t >= now && (s === "PENDING" || s === "CONFIRMED");
        }).length;

        // 2) Bệnh nhân đang theo dõi: unique theo dependentId hoặc patientId, lọc trong N ngày và loại lịch hủy
        const DAYS = 30;
        const windowMs = DAYS * 24 * 60 * 60 * 1000;

        const trackedSet = new Set();

        appts.forEach((a) => {
            const t = new Date(a.scheduledAt).getTime();
            if (Number.isNaN(t)) return;

            // chỉ lấy trong 30 ngày gần đây
            if (now - t > windowMs) return;

            // loại các lịch đã huỷ 
            const s = String(a.status || "").toUpperCase();
            if (s.includes("CANCELLED")) return;

            const dependentKey =
                a.dependentId ??
                a.dependent?.id ??
                null;

            const patientKey =
                a.patientId ??
                a.patient?.id ??
                a.patientProfileId ??
                a.patient?.patientProfileId ??
                a.patient?.userId ??
                null;

            // Nếu có dependent => tính theo dependent, không thì tính theo patient
            const key = dependentKey != null ? `dep:${dependentKey}` : (patientKey != null ? `pat:${patientKey}` : null);
            if (!key) return;

            trackedSet.add(key);
        });

        return { upcoming, patients: trackedSet.size };
    }, [doctor]);


    const startEdit = () => {
        if (!doctor) return;
        setIsEditing(true);
        setTab("overview");
    };

    const cancelEdit = () => {
        if (!doctor) return;
        setIsEditing(false);
        setForm({
            fullName: doctor?.user?.fullName || "",
            phone: doctor?.user?.phone || "",
            email: doctor?.user?.email || "",
            status: doctor?.user?.status || "ACTIVE",
            specialtyId: doctor?.specialty?.id ? String(doctor.specialty.id) : "",
            clinicId: doctor?.clinic?.id ? String(doctor.clinic.id) : "",
            experienceYears: doctor?.experienceYears ?? 0,
            bio: doctor?.bio || "",
        });
    };

    const saveEdit = async () => {
        if (!form) return;

        try {
            setSaving(true);

            // Gọi backend update: PUT /api/doctors/:id
            await api.put(`/doctors/${id}`, {
                fullName: form.fullName,
                phone: form.phone,
                status: form.status,
                specialtyId: form.specialtyId ? Number(form.specialtyId) : null,
                clinicId: form.clinicId ? Number(form.clinicId) : null,
                experienceYears: form.experienceYears === "" ? null : Number(form.experienceYears),
                bio: form.bio,
            });

            setIsEditing(false);
            await fetchDetail();
        } catch (err) {
            console.error(err);
            alert("Cập nhật thất bại. Vui lòng thử lại.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center text-slate-500">
                Đang tải thông tin bác sĩ...
            </div>
        );
    }

    if (!doctor) {
        return (
            <div className="min-h-screen flex items-center justify-center text-rose-600">
                Không tìm thấy bác sĩ
            </div>
        );
    }

    const user = doctor.user || {};
    const clinic = doctor.clinic || null;
    const specialty = doctor.specialty || null;

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Top bar */}
            <div className="bg-white border-b border-slate-200">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-slate-600 hover:text-black"
                    >
                        <FiArrowLeft />
                        Quay lại
                    </button>

                    <div className="flex items-center gap-2">
                        {!isEditing ? (
                            <button
                                onClick={startEdit}
                                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                            >
                                <FiEdit2 />
                                Chỉnh sửa
                            </button>
                        ) : (
                            <>
                                <button
                                    onClick={cancelEdit}
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    <FiX />
                                    Huỷ
                                </button>
                                <button
                                    disabled={saving}
                                    onClick={saveEdit}
                                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                >
                                    <FiSave />
                                    {saving ? "Đang lưu..." : "Lưu"}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Tabs */}
                <div className="max-w-6xl mx-auto px-6 pb-4">
                    <div className="flex items-center gap-2 bg-slate-100 rounded-2xl p-1 w-fit">
                        <button
                            onClick={() => setTab("overview")}
                            className={`px-3 py-1.5 rounded-xl text-sm font-semibold ${
                                tab === "overview" ? "bg-white shadow-sm" : "text-slate-600"
                            }`}
                        >
                            Tổng quan
                        </button>
                        <button
                            onClick={() => setTab("schedule")}
                            className={`px-3 py-1.5 rounded-xl text-sm font-semibold ${
                                tab === "schedule" ? "bg-white shadow-sm" : "text-slate-600"
                            }`}
                        >
                            Lịch khám
                        </button>
                        <button
                            onClick={() => setTab("appointments")}
                            className={`px-3 py-1.5 rounded-xl text-sm font-semibold ${
                                tab === "appointments" ? "bg-white shadow-sm" : "text-slate-600"
                            }`}
                        >
                            Lịch hẹn
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
                {/* Hero */}
                <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center gap-6">
                    <img
                        src={getDoctorAvatarById(doctor.id)}
                        alt="Doctor avatar"
                        className="h-24 w-24 rounded-3xl object-cover border border-slate-200"
                    />


                    <div className="flex-1 space-y-2">
                        <div className="flex flex-col gap-2">
                            {!isEditing ? (
                                <h1 className="text-2xl font-bold text-slate-900">{formatDoctorNameWithDegree(doctor)}</h1>
                            ) : (
                                <Input
                                    label="Họ và tên"
                                    value={form?.fullName || ""}
                                    onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                                    placeholder="Nhập họ tên bác sĩ"
                                />
                            )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <span className="px-3 py-1 rounded-full text-sm bg-violet-100 text-violet-700">
                                {specialty?.name || "Chưa có chuyên khoa"}
                            </span>
                            <span className="px-3 py-1 rounded-full text-sm bg-emerald-100 text-emerald-700">
                                {user.status === "INACTIVE" ? "Ngừng hoạt động" : "Đang hoạt động"}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 mt-2">
                            <div className="flex items-center gap-1">
                                <FiStar />
                                {Number(doctor.avgRating || 0).toFixed(1)}
                                <span className="text-xs">({doctor.ratingCount || 0})</span>
                            </div>

                            <div className="flex items-center gap-1">
                                <FiBriefcase />
                                {doctor.experienceYears || 0} năm kinh nghiệm
                            </div>

                            <div className="flex items-center gap-1">
                                <FiCalendar />
                                {stats.upcoming} lịch hẹn sắp tới
                            </div>

                            <div className="flex items-center gap-1">
                                <FiUsers />
                                {stats.patients} bệnh nhân (gần đây)
                            </div>
                        </div>
                    </div>
                </div>

                {/* TAB: OVERVIEW */}
                {tab === "overview" && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {isEditing && (
                            <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:col-span-3">
                                <div className="flex items-center justify-between">
                                    <div className="text-sm font-semibold text-slate-900">Chỉnh sửa thông tin</div>
                                    {optionsLoading && (
                                        <div className="text-xs text-slate-500">Đang tải danh sách khoa/phòng...</div>
                                    )}
                                </div>

                                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <Input
                                        label="Số điện thoại"
                                        value={form?.phone || ""}
                                        onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                                        placeholder="Nhập SĐT"
                                    />

                                    <Select
                                        label="Trạng thái"
                                        value={form?.status || "ACTIVE"}
                                        onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                                    >
                                        <option value="ACTIVE">Hoạt động</option>
                                        <option value="INACTIVE">Ngừng hoạt động</option>
                                    </Select>

                                    {specialties.length > 0 ? (
                                        <Select
                                            label="Chuyên khoa"
                                            value={form?.specialtyId || ""}
                                            onChange={(e) => setForm((prev) => ({ ...prev, specialtyId: e.target.value }))}
                                        >
                                            <option value="">— Chọn chuyên khoa —</option>
                                            {specialties.map((s) => (
                                                <option key={s.id} value={String(s.id)}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </Select>
                                    ) : (
                                        <Input
                                            label="Specialty ID"
                                            value={form?.specialtyId || ""}
                                            onChange={(e) => setForm((prev) => ({ ...prev, specialtyId: e.target.value }))}
                                            placeholder="Nhập specialtyId (vd: 6)"
                                        />
                                    )}

                                    {clinics.length > 0 ? (
                                        <Select
                                            label="Bệnh viện"
                                            value={form?.clinicId || ""}
                                            onChange={(e) => setForm((prev) => ({ ...prev, clinicId: e.target.value }))}
                                        >
                                            <option value="">— Chọn bệnh viện —</option>
                                            {clinics.map((c) => (
                                                <option key={c.id} value={String(c.id)}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </Select>
                                    ) : (
                                        <Input
                                            label="Hospital ID"
                                            value={form?.clinicId || ""}
                                            onChange={(e) => setForm((prev) => ({ ...prev, clinicId: e.target.value }))}
                                            placeholder="Nhập clinicId (vd: 2)"
                                        />
                                    )}

                                    <Input
                                        label="Số năm kinh nghiệm"
                                        type="number"
                                        value={form?.experienceYears ?? 0}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                experienceYears: e.target.value,
                                            }))
                                        }
                                        placeholder="VD: 10"
                                    />
                                </div>

                                <div className="mt-4">
                                    <Textarea
                                        label="Giới thiệu (bio)"
                                        value={form?.bio || ""}
                                        onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                                        placeholder="Mô tả ngắn về bác sĩ"
                                        rows={4}
                                    />
                                </div>

                                <div className="mt-4 text-xs text-slate-500">
                                    * Email không chỉnh ở đây (đang lấy từ user). Nếu cần, bạn có thể làm form đổi email riêng.
                                </div>
                            </div>
                        )}

                        {/* Contact */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6">
                            <h2 className="font-semibold text-slate-900 mb-4">Thông tin liên hệ</h2>
                            <div className="space-y-3 text-sm">
                                <div className="flex items-center gap-2 text-slate-700">
                                    <FiMail />
                                    {user.email}
                                </div>
                                <div className="flex items-center gap-2 text-slate-700">
                                    <FiPhone />
                                    {!isEditing ? (user.phone || "Chưa cập nhật") : (form?.phone || "Chưa cập nhật")}
                                </div>
                            </div>
                        </div>

                        {/* Clinic */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:col-span-2">
                            <h2 className="font-semibold text-slate-900 mb-4">Bệnh viện</h2>
                            {clinic ? (
                                <div className="space-y-2 text-sm">
                                    <div className="font-medium text-slate-900">{clinic.name}</div>
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <FiMapPin />
                                        {clinic.address || "—"}
                                    </div>
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <FiPhone />
                                        {clinic.phone || "—"}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-sm text-slate-500">Chưa gán bệnh viện</div>
                            )}
                        </div>

                        {/* Bio */}
                        <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:col-span-3">
                            <h2 className="font-semibold text-slate-900 mb-4">Giới thiệu</h2>
                            {!isEditing ? (
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    {doctor.bio || "Bác sĩ chưa cập nhật phần giới thiệu cá nhân."}
                                </p>
                            ) : (
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    {form?.bio || "—"}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB: SCHEDULE */}
                {tab === "schedule" && (
                    
                    <div className="bg-white rounded-3xl border border-slate-200 p-6">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold text-slate-900">Lịch khám (khung giờ)</h2>

                            <button
                                onClick={() => setSlotModalOpen(true)}
                                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                            >
                                + Thêm khung giờ
                            </button>
                        </div>


                        {(doctor.workingSlots || []).length === 0 ? (
                            <div className="mt-4 text-sm text-slate-500">Chưa có lịch làm việc.</div>
                        ) : (
                            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                {(doctor.workingSlots || []).map((s) => (
                                    <div
                                        key={s.id}
                                        className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="font-semibold text-slate-900">
                                                {dayLabel(s.dayOfWeek)}
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="text-xs text-slate-600">
                                                    {s.slotMinutes} phút / slot
                                                </div>

                                                <button
                                                    onClick={() => deleteWorkingSlot(s.id)}
                                                    disabled={slotDeletingId === s.id}
                                                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                                                >
                                                    {slotDeletingId === s.id ? "Đang xoá..." : "Xoá"}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mt-2 text-sm text-slate-700">
                                            {String(s.startTime).slice(11, 16)} - {String(s.endTime).slice(11, 16)}
                                        </div>
                                    </div>

                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB: APPOINTMENTS */}
                {tab === "appointments" && (
                    <div className="bg-white rounded-3xl border border-slate-200 p-6">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold text-slate-900">Lịch hẹn gần đây</h2>
                            <div className="text-xs text-slate-500">
                                {doctor.appointments?.length || 0} lịch hẹn (gần nhất)
                            </div>
                        </div>

                        {(doctor.appointments || []).length === 0 ? (
                            <div className="mt-4 text-sm text-slate-500">Chưa có lịch hẹn nào.</div>
                        ) : (
                            <div className="mt-4 overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-slate-50">
                                        <tr className="text-left text-slate-600">
                                            <th className="px-4 py-3 font-semibold">Thời gian</th>
                                            <th className="px-4 py-3 font-semibold">Bệnh nhân</th>
                                            <th className="px-4 py-3 font-semibold">Lý do</th>
                                            <th className="px-4 py-3 font-semibold">Trạng thái</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {(doctor.appointments || []).map((a) => {
                                            const patientName = a.dependent?.fullName || a.patient?.fullName || "—";
                                            const reason = a.reason || a.cancelReason || "—";
                                            const dt = new Date(a.scheduledAt);

                                            return (
                                                <tr key={a.id} className="hover:bg-sky-50/40">
                                                    <td className="px-4 py-3 text-slate-700">
                                                        {dt.toLocaleString("vi-VN")}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="font-semibold text-slate-900">
                                                            {patientName}
                                                        </div>
                                                        <div className="text-xs text-slate-500">
                                                            {a.patient?.phone || a.patient?.email || ""}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-slate-700">{reason}</td>
                                                    <td className="px-4 py-3">
                                                        <span className={statusPillClass(a.status)}>
                                                            {statusLabel(a.status)}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
            {slotModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-xl border border-slate-200">
                        <div className="flex items-center justify-between">
                            <div className="text-base font-bold text-slate-900">
                                Thêm khung giờ khám
                            </div>
                            <button
                                onClick={() => setSlotModalOpen(false)}
                                className="text-slate-500 hover:text-slate-800"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="mt-4 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <div className="text-xs font-semibold text-slate-600">
                                        Thứ
                                    </div>
                                    <select
                                        value={slotForm.dayOfWeek}
                                        onChange={(e) =>
                                            setSlotForm((p) => ({ ...p, dayOfWeek: e.target.value }))
                                        }
                                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    >
                                        <option value={0}>CN</option>
                                        <option value={1}>T2</option>
                                        <option value={2}>T3</option>
                                        <option value={3}>T4</option>
                                        <option value={4}>T5</option>
                                        <option value={5}>T6</option>
                                        <option value={6}>T7</option>
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <div className="text-xs font-semibold text-slate-600">
                                        Slot (phút)
                                    </div>
                                    <input
                                        type="number"
                                        min={5}
                                        step={5}
                                        value={slotForm.slotMinutes}
                                        onChange={(e) =>
                                            setSlotForm((p) => ({ ...p, slotMinutes: e.target.value }))
                                        }
                                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <div className="text-xs font-semibold text-slate-600">
                                        Bắt đầu
                                    </div>
                                    <input
                                        type="time"
                                        value={slotForm.start}
                                        onChange={(e) =>
                                            setSlotForm((p) => ({ ...p, start: e.target.value }))
                                        }
                                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <div className="text-xs font-semibold text-slate-600">
                                        Kết thúc
                                    </div>
                                    <input
                                        type="time"
                                        value={slotForm.end}
                                        onChange={(e) =>
                                            setSlotForm((p) => ({ ...p, end: e.target.value }))
                                        }
                                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="text-xs text-slate-500">
                                Mẹo: Ví dụ 08:00–11:30 với 30 phút/slot sẽ tạo các ca 08:00, 08:30, 09:00...
                            </div>
                        </div>

                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button
                                onClick={() => setSlotModalOpen(false)}
                                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Huỷ
                            </button>
                            <button
                                disabled={slotSaving}
                                onClick={createWorkingSlot}
                                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                            >
                                {slotSaving ? "Đang lưu..." : "Thêm"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
