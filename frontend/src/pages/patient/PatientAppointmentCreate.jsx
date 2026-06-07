import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
    createAppointment,
    getDoctors,
    getSpecialties,
    suggestDoctor,
} from "../../services/patientApi";

function pad2(n) {
    return String(n).padStart(2, "0");
}

function toYMD(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function viDayLabel(jsDay) {
    return ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"][jsDay] || "";
}

function matchDayOfWeek(slotDayOfWeek, jsDay) {
    return Number(slotDayOfWeek) % 7 === jsDay;
}

function extractHM(iso) {
    const d = new Date(iso);
    return { h: d.getUTCHours(), m: d.getUTCMinutes() };
}

function periodOf(label) {
    const hour = Number(label.slice(0, 2));
    if (hour < 12) return "morning";
    if (hour < 17) return "afternoon";
    return "evening";
}

function buildTimesForDate(dateObj, doctors = []) {
    const jsDay = dateObj.getDay();
    const byValue = new Map();

    for (const doctor of doctors) {
        for (const slot of doctor.workingSlots || []) {
            if (slot.isActive === false || !matchDayOfWeek(slot.dayOfWeek, jsDay)) continue;

            const step = Number(slot.slotMinutes || 30);
            const { h: sh, m: sm } = extractHM(slot.startTime);
            const { h: eh, m: em } = extractHM(slot.endTime);

            const start = new Date(dateObj);
            start.setHours(sh, sm, 0, 0);

            const end = new Date(dateObj);
            end.setHours(eh, em, 0, 0);

            for (let t = new Date(start); t < end; t = new Date(t.getTime() + step * 60000)) {
                const label = `${pad2(t.getHours())}:${pad2(t.getMinutes())}`;
                byValue.set(t.toISOString(), { label, value: t.toISOString(), stepMinutes: step });
            }
        }
    }

    const list = Array.from(byValue.values()).sort((a, b) => a.value.localeCompare(b.value));
    const now = new Date();
    return toYMD(now) === toYMD(dateObj) ? list.filter((x) => new Date(x.value) > now) : list;
}

function doctorLabel(doctor) {
    const name = doctor?.user?.fullName || doctor?.fullName || "Bác sĩ";
    const specialty = doctor?.specialty?.name || doctor?.specialty;
    return specialty ? `${name} - ${specialty}` : name;
}

export default function PatientAppointmentCreate() {
    const location = useLocation();
    const qs = useMemo(() => new URLSearchParams(location.search), [location.search]);
    const qsDoctorId = qs.get("doctorId");
    const qsRevisitFromId = qs.get("revisitFromId");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [suggesting, setSuggesting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [specialties, setSpecialties] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [specialtyId, setSpecialtyId] = useState("");
    const [symptoms, setSymptoms] = useState("");
    const [aiReply, setAiReply] = useState("");
    const [preferredDoctorId, setPreferredDoctorId] = useState("");

    const [date, setDate] = useState("");
    const [period, setPeriod] = useState("morning");
    const [timeISO, setTimeISO] = useState("");
    const [reason, setReason] = useState("");

    useEffect(() => {
        if (!qsRevisitFromId || reason.trim()) return;
        setReason(`Tái khám từ lịch #${qsRevisitFromId}`);
    }, [qsRevisitFromId, reason]);

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                setError("");

                const [specialtyList, doctorRes] = await Promise.all([
                    getSpecialties(),
                    getDoctors({ page: 1, limit: 50 }),
                ]);

                if (!mounted) return;

                const doctorList = doctorRes?.data?.items ?? doctorRes?.data ?? [];
                setSpecialties(Array.isArray(specialtyList) ? specialtyList : []);
                setDoctors(doctorList);

                const preferred = qsDoctorId
                    ? doctorList.find((doctor) => String(doctor.id) === String(qsDoctorId))
                    : null;

                if (preferred) {
                    setPreferredDoctorId(String(preferred.id));
                    const matchedSpecialty = (specialtyList || []).find(
                        (item) => item.name === (preferred.specialty?.name || preferred.specialty)
                    );
                    if (matchedSpecialty) setSpecialtyId(String(matchedSpecialty.id));
                } else if (specialtyList?.length) {
                    setSpecialtyId(String(specialtyList[0].id));
                }
            } catch (e) {
                setError(e?.response?.data?.message || e?.message || "Lỗi tải dữ liệu đặt lịch");
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, [qsDoctorId]);

    const selectedSpecialty = useMemo(
        () => specialties.find((item) => String(item.id) === String(specialtyId)) || null,
        [specialties, specialtyId]
    );

    const specialtyDoctors = useMemo(() => {
        if (!selectedSpecialty) return [];
        return doctors.filter((doctor) => {
            const doctorSpecialty = doctor.specialty?.name || doctor.specialty;
            return doctorSpecialty === selectedSpecialty.name;
        });
    }, [doctors, selectedSpecialty]);

    useEffect(() => {
        if (!preferredDoctorId) return;
        const stillValid = specialtyDoctors.some((doctor) => String(doctor.id) === String(preferredDoctorId));
        if (!stillValid) setPreferredDoctorId("");
    }, [preferredDoctorId, specialtyDoctors]);

    const availableDates = useMemo(() => {
        const out = [];
        const today = new Date();

        for (let i = 0; i < 14; i += 1) {
            const d = new Date(today);
            d.setDate(today.getDate() + i);

            const hasDoctorWorking = specialtyDoctors.some((doctor) =>
                (doctor.workingSlots || []).some(
                    (slot) => slot.isActive !== false && matchDayOfWeek(slot.dayOfWeek, d.getDay())
                )
            );

            if (hasDoctorWorking) {
                out.push({
                    label: `${viDayLabel(d.getDay())} - ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`,
                    value: toYMD(d),
                });
            }
        }

        return out;
    }, [specialtyDoctors]);

    useEffect(() => {
        setDate(availableDates[0]?.value || "");
        setTimeISO("");
    }, [specialtyId, availableDates.length]);

    const allTimes = useMemo(() => {
        if (!date) return [];
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return buildTimesForDate(d, specialtyDoctors);
    }, [date, specialtyDoctors]);

    const visibleTimes = useMemo(
        () => allTimes.filter((time) => periodOf(time.label) === period),
        [allTimes, period]
    );

    useEffect(() => {
        setTimeISO("");
    }, [date, period, specialtyId]);

    const handleSuggestSpecialty = async () => {
        if (!symptoms.trim()) {
            setError("Vui lòng nhập triệu chứng trước khi gợi ý chuyên khoa");
            return;
        }

        try {
            setSuggesting(true);
            setError("");
            const res = await suggestDoctor({ message: symptoms.trim() });
            const payload = res?.data?.data ?? res?.data;

            if (payload?.specialtyId) {
                setSpecialtyId(String(payload.specialtyId));
            }
            setAiReply(payload?.reply || "");
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Không thể gợi ý chuyên khoa");
        } finally {
            setSuggesting(false);
        }
    };

    const canBook = Boolean(specialtyId && date && timeISO && (reason.trim() || symptoms.trim()));

    const handleSubmit = async () => {
        if (!canBook) {
            setError("Vui lòng chọn chuyên khoa, ngày/buổi/giờ và nhập lý do khám");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const finalReason = [
                symptoms.trim() ? `Triệu chứng: ${symptoms.trim()}` : "",
                reason.trim() ? `Ghi chú: ${reason.trim()}` : "",
            ]
                .filter(Boolean)
                .join("\n");

            const created = await createAppointment({
                specialtyId: Number(specialtyId),
                preferredDoctorId: preferredDoctorId ? Number(preferredDoctorId) : undefined,
                scheduledAt: timeISO,
                reason: finalReason,
                revisitFromId: qsRevisitFromId ? Number(qsRevisitFromId) : undefined,
            });

            const assignedDoctor = created?.doctor?.user?.fullName || created?.doctor?.fullName || "bác sĩ phù hợp";
            setSuccess(`Đặt lịch thành công. Hệ thống đã phân công ${assignedDoctor}.`);
            setTimeISO("");
            setReason(qsRevisitFromId ? `Tái khám từ lịch #${qsRevisitFromId}` : "");
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi đặt lịch");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-lg font-semibold text-slate-800">
                    {qsRevisitFromId ? "Đặt lịch tái khám" : "Đặt lịch khám"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                    Nhập triệu chứng hoặc chọn chuyên khoa, chọn ngày/buổi/khung giờ mong muốn. Hệ thống sẽ tự phân công bác sĩ có tải phù hợp nhất.
                </p>
            </div>

            {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
            {success ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div> : null}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <section className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-2">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-slate-500">Bước 1</div>
                    <h2 className="mt-1 text-base font-bold text-slate-900">Triệu chứng và chuyên khoa</h2>

                    <div className="mt-4 space-y-4">
                        <label className="block">
                            <span className="text-sm font-semibold text-slate-700">Triệu chứng</span>
                            <textarea
                                value={symptoms}
                                onChange={(event) => setSymptoms(event.target.value)}
                                rows={3}
                                placeholder="Ví dụ: Ho sốt 2 ngày, đau ngực, đau dạ dày..."
                                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                                disabled={saving}
                            />
                        </label>

                        <div className="flex flex-col gap-3 md:flex-row">
                            <label className="block flex-1">
                                <span className="text-sm font-semibold text-slate-700">Chuyên khoa</span>
                                <select
                                    value={specialtyId}
                                    onChange={(event) => setSpecialtyId(event.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                                    disabled={loading || saving}
                                >
                                    {specialties.length ? (
                                        specialties.map((specialty) => (
                                            <option key={specialty.id} value={specialty.id}>
                                                {specialty.name}
                                            </option>
                                        ))
                                    ) : (
                                        <option value="">Không có chuyên khoa</option>
                                    )}
                                </select>
                            </label>

                            <button
                                type="button"
                                onClick={handleSuggestSpecialty}
                                disabled={suggesting || saving}
                                className="mt-6 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {suggesting ? "Đang gợi ý..." : "Gợi ý chuyên khoa"}
                            </button>
                        </div>

                        {aiReply ? (
                            <div className="rounded-xl border border-sky-100 bg-sky-50 p-3 text-sm text-sky-800">
                                {aiReply}
                            </div>
                        ) : null}
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-slate-500">Bước 3</div>
                    <h2 className="mt-1 text-base font-bold text-slate-900">Nguyện vọng bác sĩ</h2>
                    <p className="mt-2 text-sm text-slate-500">
                        Nếu bác sĩ còn lịch phù hợp, hệ thống sẽ ưu tiên. Nếu không, hệ thống tự phân công bác sĩ cùng chuyên khoa có tải hợp lý hơn.
                    </p>

                    <select
                        value={preferredDoctorId}
                        onChange={(event) => setPreferredDoctorId(event.target.value)}
                        className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                        disabled={saving || !specialtyDoctors.length}
                    >
                        <option value="">Không chọn bác sĩ cụ thể</option>
                        {specialtyDoctors.map((doctor) => (
                            <option key={doctor.id} value={doctor.id}>
                                {doctorLabel(doctor)}
                            </option>
                        ))}
                    </select>
                </section>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-sm font-extrabold uppercase tracking-wide text-slate-500">Bước 2</div>
                <h2 className="mt-1 text-base font-bold text-slate-900">Ngày, buổi và khung giờ mong muốn</h2>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className="block">
                        <span className="text-sm font-semibold text-slate-700">Ngày khám</span>
                        <select
                            value={date}
                            onChange={(event) => setDate(event.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                            disabled={saving || !availableDates.length}
                        >
                            {availableDates.length ? (
                                availableDates.map((item) => (
                                    <option key={item.value} value={item.value}>
                                        {item.label}
                                    </option>
                                ))
                            ) : (
                                <option value="">Không có lịch làm việc</option>
                            )}
                        </select>
                    </label>

                    <label className="block">
                        <span className="text-sm font-semibold text-slate-700">Buổi khám</span>
                        <select
                            value={period}
                            onChange={(event) => setPeriod(event.target.value)}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                            disabled={saving}
                        >
                            <option value="morning">Buổi sáng</option>
                            <option value="afternoon">Buổi chiều</option>
                            <option value="evening">Buổi tối</option>
                        </select>
                    </label>

                </div>

                <div className="mt-4">
                    <div className="text-sm font-semibold text-slate-700">Khung giờ</div>
                    {visibleTimes.length ? (
                        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                            {visibleTimes.map((time) => {
                                const active = time.value === timeISO;
                                return (
                                    <button
                                        key={time.value}
                                        type="button"
                                        onClick={() => setTimeISO(time.value)}
                                        disabled={saving}
                                        className={[
                                            "rounded-xl border px-3 py-2 text-sm font-bold transition",
                                            active
                                                ? "border-sky-600 bg-sky-600 text-white"
                                                : "border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50",
                                        ].join(" ")}
                                    >
                                        {time.label}
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
                            Không có khung giờ trong buổi đã chọn.
                        </div>
                    )}
                </div>

                <label className="mt-4 block">
                    <span className="text-sm font-semibold text-slate-700">Ghi chú thêm</span>
                    <textarea
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        rows={3}
                        placeholder="Ví dụ: Muốn khám nhanh, cần tư vấn tái khám, có bảo hiểm..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-100"
                        disabled={saving}
                    />
                </label>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="text-sm font-extrabold text-slate-900">Tóm tắt đặt lịch</div>
                <div className="mt-2 space-y-1 text-sm text-slate-600">
                    <div>Chuyên khoa: <b>{selectedSpecialty?.name || "Chưa chọn"}</b></div>
                    <div>Ngày: <b>{date || "Chưa chọn"}</b> - Giờ: <b>{timeISO ? new Date(timeISO).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "Chưa chọn"}</b></div>
                    <div>Nguyện vọng bác sĩ: <b>{preferredDoctorId ? doctorLabel(specialtyDoctors.find((doctor) => String(doctor.id) === String(preferredDoctorId))) : "Không có"}</b></div>
                    <div>Số bác sĩ có thể xét phân công: <b>{specialtyDoctors.length}</b></div>
                </div>

                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canBook || saving || !specialtyDoctors.length}
                    className={[
                        "mt-4 w-full rounded-xl px-4 py-3 text-sm font-extrabold transition",
                        !canBook || saving || !specialtyDoctors.length
                            ? "cursor-not-allowed bg-slate-200 text-slate-500"
                            : "bg-slate-900 text-white hover:bg-slate-800",
                    ].join(" ")}
                >
                    {saving ? "Đang tạo lịch hẹn..." : "Xác nhận đặt lịch"}
                </button>
            </section>
        </div>
    );
}
