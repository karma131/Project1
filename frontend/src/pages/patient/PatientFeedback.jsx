// src/pages/patient/PatientFeedback.jsx
import { useEffect, useMemo, useState } from "react";
import { createFeedback, getMyFeedback, getMyAppointments } from "../../services/patientApi";

export default function PatientFeedback() {
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const [items, setItems] = useState([]);
    const [completedAppointments, setCompletedAppointments] = useState([]);

    const [form, setForm] = useState({
        appointmentId: "",
        rating: "5",
        comment: "",
    });

    const load = async () => {
        try {
            setLoading(true);
            setError("");

            const [fbRes, apptRes] = await Promise.all([
                getMyFeedback({ page: 1, limit: 20 }),
                getMyAppointments({ page: 1, limit: 200, status: "COMPLETED" }),
            ]);

            setItems(fbRes.data || []);
            setCompletedAppointments(apptRes.data || []);
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi tải dữ liệu");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const selectedAppointment = useMemo(() => {
        return completedAppointments.find(
            (a) => String(a.id) === String(form.appointmentId)
        );
    }, [completedAppointments, form.appointmentId]);

    const selectedDoctorText = useMemo(() => {
        if (!selectedAppointment?.doctor) return "";
        const name = selectedAppointment.doctor.fullName || "Bác sĩ";
        const spec = selectedAppointment.doctor.specialty ? `(${selectedAppointment.doctor.specialty})` : "";
        return `${name} ${spec}`.trim();
    }, [selectedAppointment]);

    const onChange = (key) => (e) => {
        setForm((prev) => ({
            ...prev,
            [key]: e.target.value,
        }));
    };

    const onSubmit = async () => {
        try {
            setSubmitting(true);
            setError("");

            if (!form.appointmentId) {
                setError("Vui lòng chọn lịch hẹn đã khám");
                return;
            }

            await createFeedback({
                appointmentId: Number(form.appointmentId),
                rating: Number(form.rating),
                comment: form.comment?.trim() ? form.comment.trim() : null,
            });

            setForm({
                appointmentId: "",
                rating: "5",
                comment: "",
            });

            await load();
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi gửi feedback");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-2xl font-semibold text-slate-800">
                    Feedback
                </p>
                <p className="text-sm text-slate-500">
                    Chọn bác sĩ từ các lịch hẹn đã khám để gửi đánh giá
                </p>
            </div>

            {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className="space-y-1 md:col-span-2">
                        <span className="text-xs font-medium text-slate-600">
                            Chọn lịch hẹn đã khám *
                        </span>

                        <select
                            value={form.appointmentId}
                            onChange={onChange("appointmentId")}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                            disabled={submitting}
                        >
                            <option value="">
                                -- Chọn lịch --
                            </option>

                            {completedAppointments.map((a) => {
                                const dt = a?.scheduledAt
                                    ? new Date(a.scheduledAt).toLocaleString("vi-VN")
                                    : "";
                                const doctorName = a?.doctor?.fullName || "Bác sĩ";
                                const spec = a?.doctor?.specialty ? `(${a.doctor.specialty})` : "";
                                return (
                                    <option key={a.id} value={a.id}>
                                        #{a.id} • {doctorName} {spec} • {dt}
                                    </option>
                                );
                            })}
                        </select>

                        {form.appointmentId && selectedDoctorText ? (
                            <div className="text-xs text-slate-500">
                                Bác sĩ: <span className="font-semibold text-slate-800">{selectedDoctorText}</span>
                            </div>
                        ) : null}

                        {!loading && completedAppointments.length === 0 ? (
                            <div className="text-xs text-slate-500">
                                Bạn chưa có lịch nào ở trạng thái <b>COMPLETED</b> để đánh giá.
                            </div>
                        ) : null}
                    </label>

                    <label className="space-y-1">
                        <span className="text-xs font-medium text-slate-600">Rating</span>
                        <select
                            value={form.rating}
                            onChange={onChange("rating")}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                            disabled={submitting}
                        >
                            <option value="5">5</option>
                            <option value="4">4</option>
                            <option value="3">3</option>
                            <option value="2">2</option>
                            <option value="1">1</option>
                        </select>
                    </label>

                    <label className="space-y-1 md:col-span-2">
                        <span className="text-xs font-medium text-slate-600">Nhận xét</span>
                        <textarea
                            rows={4}
                            value={form.comment}
                            onChange={onChange("comment")}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-400"
                            disabled={submitting}
                        />
                    </label>
                </div>

                <div className="mt-4 flex justify-end">
                    <button
                        onClick={onSubmit}
                        disabled={submitting || !form.appointmentId}
                        className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                    >
                        {submitting ? "Đang gửi..." : "Gửi"}
                    </button>
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="font-semibold text-slate-800 mb-3">Feedback của bạn</p>

                {loading ? (
                    <p className="text-sm text-slate-500">Đang tải...</p>
                ) : items.length === 0 ? (
                    <p className="text-sm text-slate-500">Chưa có feedback</p>
                ) : (
                    <div className="space-y-3">
                        {items.map((f) => (
                            <div key={f.id} className="rounded-xl border border-slate-200 p-3">
                                <p className="font-semibold text-slate-800">
                                    {f.doctor?.fullName || "Bác sĩ"} • Rating: {f.rating}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Chuyên khoa: {f.doctor?.specialty || "-"} • Lịch hẹn: {f.appointmentId || "-"}
                                </p>
                                <p className="mt-2 text-sm text-slate-700 whitespace-pre-wrap">
                                    {f.comment || ""}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
