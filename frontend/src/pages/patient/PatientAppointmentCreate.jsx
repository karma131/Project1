import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { createAppointment, getDoctors } from "../../services/patientApi";

function pad2(n) {
    return String(n).padStart(2, "0");
}

function toYMD(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function viDayLabel(jsDay) {
    const map = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
    return map[jsDay] || "";
}

function matchDayOfWeek(slotDayOfWeek, jsDay) {
    const normalized = Number(slotDayOfWeek) % 7; // 7 -> 0 (Sun)
    return normalized === jsDay;
}

function extractHM(iso) {
    const d = new Date(iso);
    return { h: d.getUTCHours(), m: d.getUTCMinutes() };
}

function buildTimesForDate(dateObj, workingSlots = []) {
    const jsDay = dateObj.getDay();
    const slotsToday = workingSlots.filter(
        (s) => matchDayOfWeek(s.dayOfWeek, jsDay) && s.isActive !== false
    );

    const results = [];

    for (const s of slotsToday) {
        const step = Number(s.slotMinutes || 30);

        const { h: sh, m: sm } = extractHM(s.startTime);
        const { h: eh, m: em } = extractHM(s.endTime);

        const start = new Date(dateObj);
        start.setHours(sh, sm, 0, 0);

        const end = new Date(dateObj);
        end.setHours(eh, em, 0, 0);

        for (let t = new Date(start); t < end; t = new Date(t.getTime() + step * 60000)) {
            results.push({
                label: `${pad2(t.getHours())}:${pad2(t.getMinutes())}`,
                value: t.toISOString(),
                stepMinutes: step,
            });
        }
    }

    const uniq = new Map();
    for (const x of results) uniq.set(x.value, x);

    return Array.from(uniq.values()).sort((a, b) => a.value.localeCompare(b.value));
}

function overlaps(aStart, aEnd, bStart, bEnd) {
    return Math.max(aStart, bStart) < Math.min(aEnd, bEnd);
}

function dayRangeISO(ymd) {
    const start = new Date(ymd);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { from: start.toISOString(), to: end.toISOString() };
}

/** ===== Component ===== */
export default function PatientAppointmentCreate() {
    const location = useLocation();

    const qs = useMemo(() => new URLSearchParams(location.search), [location.search]);
    const qsDoctorId = qs.get("doctorId"); // "7"
    const qsRevisitFromId = qs.get("revisitFromId"); // "95"

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [doctors, setDoctors] = useState([]);
    const [selectedDoctorId, setSelectedDoctorId] = useState("");

    const [date, setDate] = useState("");
    const [timeISO, setTimeISO] = useState("");
    const [reason, setReason] = useState("");

    const [durationMinutes, setDurationMinutes] = useState(30);
    const [busyRanges, setBusyRanges] = useState([]); 
    const [loadingBusy, setLoadingBusy] = useState(false);

    useEffect(() => {
        if (!qsRevisitFromId) return;
        if (reason.trim()) return;

        setReason(`Tái khám (mã lịch #${qsRevisitFromId})`);
    }, [qsRevisitFromId]);

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                setError("");

                const res = await getDoctors({ page: 1, limit: 50 });
                if (!mounted) return;

                const list = res?.data?.items ?? res?.data ?? [];
                setDoctors(list);

                const wantedId = qsDoctorId ? String(qsDoctorId) : "";
                const exists = wantedId && list.some((d) => String(d.id) === wantedId);

                if (exists) {
                    setSelectedDoctorId(wantedId);
                } else if (list?.length) {
                    setSelectedDoctorId(String(list[0].id));
                } else {
                    setSelectedDoctorId("");
                }
            } catch (e) {
                setError(e?.response?.data?.message || e?.message || "Lỗi tải danh sách bác sĩ");
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const doctor = useMemo(() => {
        const idNum = Number(selectedDoctorId);
        return doctors.find((d) => Number(d.id) === idNum) || null;
    }, [doctors, selectedDoctorId]);

    const workingSlots = useMemo(() => doctor?.workingSlots || [], [doctor]);
    const clinic = doctor?.clinic || null;
    const specialtyName = doctor?.specialty?.name || doctor?.specialty || "Chưa rõ";
    const fullName = doctor?.user?.fullName || doctor?.fullName || "Bác sĩ";

    const durationOptions = useMemo(() => {
        const mins = (workingSlots || []).map((s) => Number(s.slotMinutes || 30)).filter(Boolean);
        const base = mins.length ? Math.min(...mins) : 30;

        const opts = [base, base * 2, base * 3, base * 4].filter((m) => m <= 120);
        return Array.from(new Set(opts));
    }, [workingSlots]);

    useEffect(() => {
        if (!durationOptions.length) return;
        if (!durationOptions.includes(durationMinutes)) {
            setDurationMinutes(durationOptions[0]);
        }
    }, [durationOptions]);

    const availableDates = useMemo(() => {
        const out = [];
        const today = new Date();

        for (let i = 0; i < 14; i += 1) {
            const d = new Date(today);
            d.setDate(today.getDate() + i);

            const has = (workingSlots || []).some(
                (s) => matchDayOfWeek(s.dayOfWeek, d.getDay()) && s.isActive !== false
            );

            if (has) {
                out.push({
                    label: `${viDayLabel(d.getDay())} • ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`,
                    value: toYMD(d),
                });
            }
        }

        return out;
    }, [workingSlots]);

    useEffect(() => {
        const today = new Date();
        if (!availableDates.length) {
            setDate(toYMD(today));
            return;
        }
        setDate(availableDates[0].value);
    }, [selectedDoctorId, availableDates.length]);

    const workingWindows = useMemo(() => {
        if (!date) return [];
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);

        const jsDay = d.getDay();
        const slotsToday = (workingSlots || []).filter(
            (s) => matchDayOfWeek(s.dayOfWeek, jsDay) && s.isActive !== false
        );

        return slotsToday.map((s) => {
            const { h: sh, m: sm } = extractHM(s.startTime);
            const { h: eh, m: em } = extractHM(s.endTime);

            const start = new Date(d);
            start.setHours(sh, sm, 0, 0);

            const end = new Date(d);
            end.setHours(eh, em, 0, 0);

            return { startMs: start.getTime(), endMs: end.getTime() };
        });
    }, [date, workingSlots]);

    // Times for date
    const times = useMemo(() => {
        if (!date) return [];

        const d = new Date(date);
        d.setHours(0, 0, 0, 0);

        const list = buildTimesForDate(d, workingSlots);

        // remove past times if date == today
        const now = new Date();
        if (toYMD(now) === date) {
            return list.filter((x) => new Date(x.value).getTime() > now.getTime());
        }

        return list;
    }, [date, workingSlots]);

    useEffect(() => {
        setTimeISO("");
    }, [date, selectedDoctorId]);
    useEffect(() => {
        if (!doctor?.id || !date) return;

        let mounted = true;

        (async () => {
            try {
                setLoadingBusy(true);
                const { from, to } = dayRangeISO(date);

                const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
                const token = localStorage.getItem("access_token");

                const url = new URL(`${base}/appointments/busy-slots`);
                url.searchParams.set("doctorId", String(doctor.id));
                url.searchParams.set("from", from);
                url.searchParams.set("to", to);

                const res = await fetch(url.toString(), {
                    headers: token ? { Authorization: `Bearer ${token}` } : {},
                });

                const json = await res.json();
                const list = json?.items ?? [];

                const ranges = list.map((a) => {
                    const startMs = new Date(a.scheduledAt).getTime();
                    const endMs = startMs + Number(a.durationMinutes || 30) * 60000;
                    return { startMs, endMs };
                });

                if (mounted) setBusyRanges(ranges);
            } catch {
                if (mounted) setBusyRanges([]);
            } finally {
                if (mounted) setLoadingBusy(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, [doctor?.id, date]);

    const isTimeDisabled = (iso) => {
        if (!iso || !date) return true;

        const startMs = new Date(iso).getTime();
        const endMs = startMs + Number(durationMinutes || 30) * 60000;

        const fitsWindow = workingWindows.some((w) => startMs >= w.startMs && endMs <= w.endMs);
        if (!fitsWindow) return true;

        const blocked = busyRanges.some((r) => overlaps(startMs, endMs, r.startMs, r.endMs));
        return blocked;
    };

    useEffect(() => {
        if (!timeISO) return;
        if (isTimeDisabled(timeISO)) setTimeISO("");
    }, [durationMinutes, busyRanges, workingWindows]);

    const canBook = Boolean(selectedDoctorId && date && timeISO && reason.trim());

    const onSubmit = async () => {
        try {
            setSaving(true);
            setError("");

            if (!canBook) {
                setError("Vui lòng chọn bác sĩ, ngày/giờ và nhập lý do khám");
                return;
            }

            await createAppointment({
                doctorId: Number(selectedDoctorId),
                clinicId: clinic?.id ? Number(clinic.id) : undefined,
                scheduledAt: timeISO,
                durationMinutes: Number(durationMinutes || 30),
                reason: reason.trim(),
                revisitFromId: qsRevisitFromId ? Number(qsRevisitFromId) : undefined,
            });

            setTimeISO("");
            setReason(qsRevisitFromId ? `Tái khám (mã lịch #${qsRevisitFromId})` : "");
            alert("Đặt lịch thành công!");
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi đặt lịch");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-lg font-semibold text-slate-800">
                    {qsRevisitFromId ? "Đặt lịch tái khám" : "Đặt lịch"}
                </p>
                <p className="text-sm text-slate-500">
                    Chọn bác sĩ, ngày/giờ, thời lượng và lý do khám
                </p>

                {qsRevisitFromId ? (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        Bạn đang đặt <b>tái khám</b> từ lịch hẹn <b>#{qsRevisitFromId}</b>.
                    </div>
                ) : null}
            </div>

            {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                {/* Doctor select */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className="space-y-1 md:col-span-2">
                        <span className="text-xs font-medium text-slate-600">Bác sĩ</span>
                        <select
                            value={selectedDoctorId}
                            onChange={(e) => setSelectedDoctorId(e.target.value)}
                            disabled={loading}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none disabled:bg-slate-50"
                        >
                            {doctors.length === 0 ? (
                                <option value="">Không có bác sĩ</option>
                            ) : (
                                doctors.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {(d.user?.fullName || d.fullName) ?? "Bác sĩ"}{" "}
                                        {d.specialty?.name || d.specialty ? `- ${d.specialty?.name || d.specialty}` : ""}
                                    </option>
                                ))
                            )}
                        </select>
                    </label>
                </div>

                {/* Booking UI giống PatientDoctorDetail */}
                <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* Left: Info card */}
                    <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="text-base font-extrabold text-slate-900">Thông tin</div>
                        <div className="mt-1 text-sm text-slate-500">Bác sĩ & chuyên khoa</div>

                        <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <div className="text-sm font-semibold text-slate-800">{fullName}</div>
                            <div className="mt-1 text-sm text-slate-700">
                                {specialtyName} • {doctor?.experienceYears ?? 0} năm kinh nghiệm
                            </div>
                            {clinic?.name ? (
                                <div className="mt-2 text-sm text-slate-600">
                                    <span className="font-semibold text-slate-700">Phòng khám:</span> {clinic.name}
                                    {clinic?.address ? ` • ${clinic.address}` : ""}
                                </div>
                            ) : null}
                        </div>

                        <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                            <div className="text-sm font-extrabold text-slate-900">Lịch làm việc</div>
                            <div className="mt-1 text-sm text-slate-500">
                                Chọn ngày ở phần đặt lịch để xem giờ trống.
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                                {availableDates.length === 0 ? (
                                    <span className="text-sm text-slate-500">Không có lịch làm việc.</span>
                                ) : (
                                    availableDates.slice(0, 10).map((d) => (
                                        <span
                                            key={d.value}
                                            className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700"
                                        >
                                            {d.label}
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Booking card */}
                    <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="text-base font-extrabold text-slate-900">Đặt lịch</div>
                        <div className="mt-1 text-sm text-slate-500">
                            Chọn ngày, giờ, thời lượng và nhập lý do khám.
                        </div>

                        <div className="mt-4 space-y-3">
                            <div>
                                <div className="text-sm font-semibold text-slate-700">Ngày khám</div>
                                <select
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className={[
                                        "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900",
                                        "focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300",
                                    ].join(" ")}
                                    disabled={saving}
                                >
                                    {availableDates.length === 0 ? (
                                        <option value="">Không có lịch làm việc</option>
                                    ) : (
                                        availableDates.map((d) => (
                                            <option key={d.value} value={d.value}>
                                                {d.label}
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            <div>
                                <div className="text-sm font-semibold text-slate-700">Thời lượng</div>
                                <select
                                    value={durationMinutes}
                                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                                    className={[
                                        "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900",
                                        "focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300",
                                    ].join(" ")}
                                    disabled={saving}
                                >
                                    {(durationOptions.length ? durationOptions : [30, 60, 90]).map((m) => (
                                        <option key={m} value={m}>
                                            {m} phút
                                        </option>
                                    ))}
                                </select>
                                <div className="mt-1 text-xs text-slate-500">
                                    Chọn thời lượng khám (dựa trên slot của bác sĩ).
                                </div>
                            </div>

                            <div>
                                <div className="text-sm font-semibold text-slate-700">
                                    Giờ khám{" "}
                                    {loadingBusy ? (
                                        <span className="ml-1 text-xs font-semibold text-slate-400">
                                            (đang tải slot bận...)
                                        </span>
                                    ) : null}
                                </div>

                                {times.length === 0 ? (
                                    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                                        Không có khung giờ trống cho ngày này.
                                    </div>
                                ) : (
                                    <div className="mt-2 grid grid-cols-3 gap-2 md:grid-cols-4">
                                        {times.map((t) => {
                                            const disabled = isTimeDisabled(t.value);
                                            const active = t.value === timeISO;

                                            return (
                                                <button
                                                    key={t.value}
                                                    onClick={() => setTimeISO(t.value)}
                                                    type="button"
                                                    disabled={saving || disabled}
                                                    title={disabled ? "Khung giờ không khả dụng / đã được đặt" : ""}
                                                    className={[
                                                        "rounded-xl border px-2 py-2 text-sm font-semibold transition",
                                                        active
                                                            ? "border-slate-900 bg-slate-900 text-white"
                                                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                                                        saving || disabled ? "cursor-not-allowed opacity-60" : "",
                                                        disabled ? "bg-slate-100 text-slate-400 hover:bg-slate-100" : "",
                                                    ].join(" ")}
                                                >
                                                    {t.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                <div className="mt-2 text-xs text-slate-500">
                                    Khung giờ xám: đã đặt hoặc không đủ thời lượng trong ca làm việc.
                                </div>
                            </div>

                            <div>
                                <div className="text-sm font-semibold text-slate-700">Lý do khám</div>
                                <textarea
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    rows={3}
                                    placeholder="Ví dụ: Khám định kỳ / Đau dạ dày / Ho sốt..."
                                    className={[
                                        "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900",
                                        "placeholder:text-slate-400",
                                        "focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300",
                                    ].join(" ")}
                                    disabled={saving}
                                />
                                <div className="mt-1 text-xs text-slate-500">Bắt buộc.</div>
                            </div>

                            <button
                                onClick={onSubmit}
                                disabled={!canBook || saving || availableDates.length === 0 || isTimeDisabled(timeISO)}
                                className={[
                                    "w-full rounded-xl px-4 py-2.5 text-sm font-extrabold transition",
                                    !canBook || saving || availableDates.length === 0 || isTimeDisabled(timeISO)
                                        ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                                        : "bg-slate-900 text-white hover:bg-slate-800",
                                ].join(" ")}
                            >
                                {saving ? "Đang đặt lịch..." : "Xác nhận đặt lịch"}
                            </button>

                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                                <div className="font-semibold text-slate-700">Tóm tắt</div>
                                <div className="mt-1">
                                    {fullName} • {specialtyName}
                                </div>
                                <div className="mt-1">
                                    Ngày: <b>{date || "—"}</b> • Giờ:{" "}
                                    <b>
                                        {timeISO
                                            ? new Date(timeISO).toLocaleTimeString("vi-VN", {
                                                  hour: "2-digit",
                                                  minute: "2-digit",
                                              })
                                            : "—"}
                                    </b>
                                </div>
                                <div className="mt-1">
                                    Thời lượng: <b>{durationMinutes} phút</b>
                                </div>
                                {clinic?.name ? (
                                    <div className="mt-1">
                                        Clinic: <b>{clinic.name}</b>
                                    </div>
                                ) : null}
                                {qsRevisitFromId ? (
                                    <div className="mt-1">
                                        Tái khám từ lịch: <b>#{qsRevisitFromId}</b>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
