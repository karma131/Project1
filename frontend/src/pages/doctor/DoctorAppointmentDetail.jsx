// src/pages/doctor/DoctorAppointmentDetail.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    TextField,
    Typography,
    FormControlLabel,
    Switch,
} from "@mui/material";
import {
    FiArrowLeft,
    FiCalendar,
    FiRefreshCw,
    FiCheckCircle,
    FiFileText,
} from "react-icons/fi";

import MedicalRecordForm from "../../components/doctor/MedicalRecordForm";
import MedicalRecordServices from "../../components/doctor/MedicalRecordServices";

import {
    getDoctorAppointmentDetail,
    rescheduleDoctorAppointment,
    createFollowUpAppointment,
    completeAppointment,
    upsertMedicalRecordByAppointment,
    addMedicalRecordService,
} from "../../services/doctorApi";

/* =========================
   Utils
========================= */
function formatDateTime(dt) {
    if (!dt) return "-";
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleString("vi-VN");
}

function toDatetimeLocalValue(dt) {
    if (!dt) return "";
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const mi = pad(d.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

function statusLabel(s) {
    const x = String(s || "").toUpperCase();
    if (x === "PENDING") return "Chờ xác nhận";
    if (x === "CONFIRMED") return "Đã xác nhận";
    if (x === "CHECKED_IN" || x === "CHECKED-IN") return "Đã check-in";
    if (x === "COMPLETED") return "Đã khám";
    if (x === "CANCELLED_BY_DOCTOR") return "BS hủy";
    if (x === "CANCELLED_BY_PATIENT") return "BN hủy";
    if (x === "NO_SHOW") return "Không đến";
    return x || "-";
}

function statusBadgeClass(s) {
    const x = String(s || "").toUpperCase();
    if (x === "PENDING") return "bg-amber-50 text-amber-700 border-amber-200";
    if (x === "CONFIRMED") return "bg-sky-50 text-sky-700 border-sky-200";
    if (x === "CHECKED_IN" || x === "CHECKED-IN") {
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
    }
    if (x === "COMPLETED") {
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
    }
    if (x.includes("CANCELLED")) {
        return "bg-rose-50 text-rose-700 border-rose-200";
    }
    if (x === "NO_SHOW") {
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
    return "bg-slate-50 text-slate-700 border-slate-200";
}

/* =========================
   Page
========================= */
export default function DoctorAppointmentDetail() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [appt, setAppt] = useState(null);

    const [rescheduleOpen, setRescheduleOpen] = useState(false);
    const [followUpOpen, setFollowUpOpen] = useState(false);
    const [recordOpen, setRecordOpen] = useState(false);

    const [recordSubmitting, setRecordSubmitting] = useState(false);
    const [draftServices, setDraftServices] = useState([]);

    const [activeRecordId, setActiveRecordId] = useState(null);

    const [rescheduleDraft, setRescheduleDraft] = useState({
        scheduledAt: "",
        cancelReason: "",
    });

    const [followUpDraft, setFollowUpDraft] = useState({
        scheduledAt: "",
        durationMinutes: "",
        reason: "Tái khám",
        clinicId: "",
    });

    const [reuseMedicalRecord, setReuseMedicalRecord] = useState(true);

    const upperStatus = useMemo(() => String(appt?.status || "").toUpperCase(), [appt]);

    const patientProfileId = useMemo(
        () => appt?.patientProfileId ?? appt?.patient?.id ?? null,
        [appt]
    );

    const canAction = useMemo(() => {
        const s = upperStatus;
        return !["COMPLETED", "CANCELLED_BY_DOCTOR", "CANCELLED_BY_PATIENT", "NO_SHOW"].includes(s);
    }, [upperStatus]);

    const canComplete = useMemo(() => {
        const s = upperStatus;
        if (["COMPLETED", "CANCELLED_BY_DOCTOR", "CANCELLED_BY_PATIENT", "NO_SHOW"].includes(s)) {
            return false;
        }
        return ["CONFIRMED", "CHECKED_IN", "CHECKED-IN"].includes(s);
    }, [upperStatus]);

    const fetchDetail = useCallback(async () => {
        try {
            setLoading(true);
            const res = await getDoctorAppointmentDetail(id);
            setAppt(res);

            setRescheduleDraft((p) => ({
                ...p,
                scheduledAt: toDatetimeLocalValue(res?.scheduledAt),
            }));

            setActiveRecordId(res?.medicalRecordId ?? null);
        } catch (e) {
            console.error("fetch appointment detail error:", e);
            setAppt(null);
            setActiveRecordId(null);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchDetail();
    }, [fetchDetail]);

    const doReschedule = async () => {
        try {
            if (!appt?.id) return;

            const dtStr = rescheduleDraft.scheduledAt;
            if (!dtStr) {
                alert("Vui lòng chọn thời gian mới");
                return;
            }

            const dt = new Date(dtStr);
            if (Number.isNaN(dt.getTime())) {
                alert("Thời gian không hợp lệ");
                return;
            }

            setRescheduleOpen(false);

            await rescheduleDoctorAppointment(appt.id, {
                scheduledAt: dt.toISOString(),
                cancelReason: rescheduleDraft.cancelReason?.trim() || null,
            });

            await fetchDetail();
            alert("Đổi lịch thành công");
        } catch (e) {
            console.error("reschedule error:", e);
            alert("Đổi lịch thất bại");
        }
    };

    const doFollowUp = async () => {
        try {
            if (!patientProfileId) {
                alert("Thiếu patientProfileId");
                return;
            }

            const dtStr = followUpDraft.scheduledAt;
            if (!dtStr) {
                alert("Vui lòng chọn lịch tái khám");
                return;
            }

            const dt = new Date(dtStr);
            if (Number.isNaN(dt.getTime())) {
                alert("Thời gian không hợp lệ");
                return;
            }

            setFollowUpOpen(false);

            await createFollowUpAppointment({
                patientProfileId: patientProfileId,
                clinicId: followUpDraft.clinicId ? Number(followUpDraft.clinicId) : null,
                scheduledAt: dt.toISOString(),
                durationMinutes: followUpDraft.durationMinutes ? Number(followUpDraft.durationMinutes) : null,
                reason: followUpDraft.reason?.trim() || "Tái khám",
                ...(reuseMedicalRecord ? { fromAppointmentId: appt.id } : {}),
            });

            alert(
                reuseMedicalRecord
                    ? "Tạo lịch tái khám thành công (đã gắn bệnh án hiện tại)"
                    : "Tạo lịch tái khám thành công (không gắn bệnh án cũ)"
            );

            navigate("/doctor/appointments");
        } catch (e) {
            console.error("follow-up error:", e);
            alert("Tạo tái khám thất bại");
        }
    };

    const doComplete = async () => {
        try {
            if (!appt?.id) return;
            const ok = window.confirm("Xác nhận hoàn thành lịch khám này?");
            if (!ok) return;

            await completeAppointment(appt.id);
            await fetchDetail();
            alert("Đã cập nhật: Hoàn thành");
        } catch (e) {
            console.error("complete error:", e);
            alert("Hoàn thành thất bại");
        }
    };

    const openRecordDialog = () => {
        setDraftServices([]);
        setActiveRecordId(appt?.medicalRecordId ?? null);
        setRecordOpen(true);
    };

    const closeRecordDialog = () => {
        if (recordSubmitting) return;
        setRecordOpen(false);
        setDraftServices([]);
    };

    const doSaveRecord = async (payloadFromForm) => {
        try {
            if (!appt?.id) return;

            setRecordSubmitting(true);

            const payload = {
                diagnosis: payloadFromForm?.diagnosis ?? null,
                treatmentPlan: payloadFromForm?.treatmentPlan ?? null,
                note: payloadFromForm?.note ?? null,
                followupDate: payloadFromForm?.followupDate
                    ? new Date(payloadFromForm.followupDate).toISOString()
                    : null,
            };

            const result = await upsertMedicalRecordByAppointment(Number(appt.id), payload);

            const recordId = result?.medicalRecord?.id ?? null;

            if (!recordId) {
                alert("Lưu bệnh án thành công nhưng không nhận được recordId.");
                closeRecordDialog();
                await fetchDetail();
                return;
            }

            setActiveRecordId(Number(recordId));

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

            closeRecordDialog();
            await fetchDetail();
            alert(appt.medicalRecordId ? "Đã cập nhật bệnh án" : "Đã tạo bệnh án");
        } catch (e) {
            console.error("save record error:", e);
            alert("Lưu bệnh án thất bại");
        } finally {
            setRecordSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="max-w-4xl mx-auto py-10 text-center text-slate-400">
                Đang tải.
            </div>
        );
    }

    if (!appt) {
        return (
            <div className="max-w-4xl mx-auto py-10">
                <button
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
                >
                    <FiArrowLeft /> Quay lại
                </button>
                <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-6">
                    Không tìm thấy lịch hẹn.
                </div>
            </div>
        );
    }

    const mr = appt?.medicalRecord || appt?.record || null;

    return (
        <div className="max-w-4xl mx-auto py-8">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <button
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
                    >
                        <FiArrowLeft /> Quay lại
                    </button>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <div className="text-2xl font-extrabold text-slate-900">
                            Chi tiết lịch hẹn #{appt.id}
                        </div>
                        <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(appt.status)}`}
                        >
                            {statusLabel(appt.status)}
                        </span>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                    <button
                        onClick={doComplete}
                        disabled={!canComplete}
                        className={[
                            "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold border",
                            canComplete
                                ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
                                : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed",
                        ].join(" ")}
                    >
                        <FiCheckCircle /> Hoàn thành
                    </button>

                    <button
                        onClick={openRecordDialog}
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold bg-white border border-slate-200 text-slate-900 hover:bg-slate-50"
                    >
                        <FiFileText /> {appt.medicalRecordId ? "Cập nhật bệnh án" : "Tạo bệnh án"}
                    </button>
                </div>
            </div>

            <div className="mt-6 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-slate-200 p-4">
                        <div className="text-xs font-semibold uppercase text-slate-500">Bệnh nhân</div>
                        <div className="mt-1 text-base font-semibold text-slate-900">
                            {appt?.patient?.user?.fullName || appt?.patientName || "-"}
                        </div>
                        <div className="mt-1 text-sm text-slate-600">
                            SĐT: {appt?.patient?.user?.phone || "-"} · Email: {appt?.patient?.user?.email || "-"}
                        </div>
                        <div className="mt-2 text-xs text-slate-500">
                            Hồ sơ bệnh nhân:{" "}
                            <span className="font-semibold text-slate-700">{patientProfileId ?? "-"}</span>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-4">
                        <div className="text-xs font-semibold uppercase text-slate-500">Thời gian</div>
                        <div className="mt-1 text-base font-semibold text-slate-900">
                            {formatDateTime(appt.scheduledAt)}
                        </div>
                        <div className="mt-1 text-sm text-slate-600">
                            Thời lượng: {appt.durationMinutes ?? 30} phút
                        </div>
                    </div>
                </div>

                <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                    <div className="text-xs font-semibold uppercase text-slate-500">Lý do khám</div>
                    <div className="mt-1 text-sm text-slate-800 whitespace-pre-wrap">
                        {appt.reason || "-"}
                    </div>
                </div>

                {appt.cancelReason ? (
                    <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
                        <div className="text-xs font-semibold uppercase text-rose-700">Lý do hủy</div>
                        <div className="mt-1 text-sm text-rose-800 whitespace-pre-wrap">
                            {appt.cancelReason}
                        </div>
                    </div>
                ) : null}

                <div className="mt-5 flex flex-col md:flex-row gap-3 justify-end">
                    <button
                        onClick={() => setRescheduleOpen(true)}
                        disabled={!canAction}
                        className={[
                            "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold border",
                            canAction
                                ? "bg-white text-slate-900 border-slate-200 hover:bg-slate-50"
                                : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed",
                        ].join(" ")}
                    >
                        <FiCalendar /> Đổi lịch hẹn
                    </button>

                    <button
                        onClick={() => setFollowUpOpen(true)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800"
                    >
                        <FiRefreshCw /> Tạo tái khám
                    </button>
                </div>
            </div>

            {/* Dialog: Reschedule */}
            <Dialog open={rescheduleOpen} onClose={() => setRescheduleOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle fontWeight={900}>Đổi lịch hẹn</DialogTitle>
                <DialogContent dividers>
                    <div className="grid grid-cols-1 gap-3">
                        <TextField
                            label="Thời gian mới"
                            type="datetime-local"
                            value={rescheduleDraft.scheduledAt}
                            onChange={(e) =>
                                setRescheduleDraft((p) => ({ ...p, scheduledAt: e.target.value }))
                            }
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />
                        <TextField
                            label="Lý do đổi lịch (tuỳ chọn)"
                            value={rescheduleDraft.cancelReason}
                            onChange={(e) =>
                                setRescheduleDraft((p) => ({ ...p, cancelReason: e.target.value }))
                            }
                            fullWidth
                        />
                    </div>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button variant="outlined" onClick={() => setRescheduleOpen(false)}>
                        Hủy
                    </Button>
                    <Button variant="contained" onClick={doReschedule}>
                        Lưu
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Dialog: Follow-up */}
            <Dialog open={followUpOpen} onClose={() => setFollowUpOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle fontWeight={900}>Tạo lịch tái khám</DialogTitle>
                <DialogContent dividers>
                    <div className="grid grid-cols-1 gap-3">
                        <TextField
                            label="Thời gian tái khám"
                            type="datetime-local"
                            value={followUpDraft.scheduledAt}
                            onChange={(e) =>
                                setFollowUpDraft((p) => ({ ...p, scheduledAt: e.target.value }))
                            }
                            InputLabelProps={{ shrink: true }}
                            fullWidth
                        />

                        <TextField
                            label="Thời lượng (phút)"
                            value={followUpDraft.durationMinutes}
                            onChange={(e) =>
                                setFollowUpDraft((p) => ({ ...p, durationMinutes: e.target.value }))
                            }
                            fullWidth
                        />

                        <TextField
                            label="Lý do"
                            value={followUpDraft.reason}
                            onChange={(e) => setFollowUpDraft((p) => ({ ...p, reason: e.target.value }))}
                            fullWidth
                        />

                        <FormControlLabel
                            control={
                                <Switch
                                    checked={reuseMedicalRecord}
                                    onChange={(e) => setReuseMedicalRecord(e.target.checked)}
                                />
                            }
                            label={
                                <div>
                                    <div className="text-sm font-semibold text-slate-900">Gắn bệnh án hiện tại</div>
                                    <div className="text-xs text-slate-500">
                                        Bật để tái khám dùng lại bệnh án của lịch #{appt.id}.
                                    </div>
                                </div>
                            }
                        />
                    </div>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button variant="outlined" onClick={() => setFollowUpOpen(false)}>
                        Hủy
                    </Button>
                    <Button variant="contained" onClick={doFollowUp}>
                        Tạo
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Dialog: Medical record + services */}
            <Dialog open={recordOpen} onClose={closeRecordDialog} maxWidth="md" fullWidth>
                <DialogTitle fontWeight={700}>
                    {appt.medicalRecordId ? "Cập nhật bệnh án" : "Tạo bệnh án"}
                </DialogTitle>

                <DialogContent dividers>
                    <Typography variant="body2" color="text.secondary">
                        Bệnh nhân:{" "}
                        <b>{appt?.patient?.user?.fullName || appt?.patientName || "-"}</b>
                    </Typography>

                    <div className="mt-4 grid gap-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4">
                            <div className="text-sm font-extrabold text-slate-900">
                                Thông tin bệnh án
                            </div>
                            <div className="mt-1 text-sm text-slate-500">
                                Nhập chẩn đoán và hướng điều trị.
                            </div>

                            <div className="mt-4">
                                <MedicalRecordForm
                                    key={`${appt.id}-${appt.medicalRecordId || "new"}`}
                                    submitting={recordSubmitting}
                                    onSubmit={doSaveRecord}
                                    hidePatientField
                                    patientProfileId={patientProfileId ?? ""}
                                    initialValues={{
                                        diagnosis: mr?.diagnosis || "",
                                        treatmentPlan: mr?.treatmentPlan || "",
                                        note: mr?.note || "",
                                        symptoms: mr?.symptoms || "",
                                        followupDate: mr?.followupDate
                                            ? toDatetimeLocalValue(mr.followupDate)
                                            : "",
                                    }}
                                />
                            </div>
                        </div>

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
                            </div>

                            <div className="mt-4">
                                <MedicalRecordServices
                                    medicalRecordId={activeRecordId}
                                    draftItems={draftServices}
                                    onDraftChange={setDraftServices}
                                />

                                {!activeRecordId ? (
                                    <div className="mt-2 text-xs text-slate-500">
                                        Khi bấm <b>Lưu bệnh án</b>, hệ thống sẽ lưu bệnh án và các dịch vụ đã chọn cùng lúc.
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button variant="outlined" onClick={closeRecordDialog} disabled={recordSubmitting}>
                        Đóng
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
