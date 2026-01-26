import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatDoctorNameWithDegree } from "../../utils/doctorUi";
import axios from "axios";

import d1 from "../../assets/1.png";
import d2 from "../../assets/2.jpg";
import d3 from "../../assets/3.jpg";
import d4 from "../../assets/4.png";
import d5 from "../../assets/5.jpg";
import d6 from "../../assets/6.png";
import d7 from "../../assets/7.png";
import d8 from "../../assets/8.jpg";

const DOCTOR_IMAGES = {
    1: d1,
    2: d2,
    3: d3,
    4: d4,
    5: d5,
    6: d6,
    7: d7,
    8: d8,
};

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
    withCredentials: false,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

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

/**
 * dayOfWeek: thường 1..7 (Mon..Sun), JS getDay(): 0..6 (Sun..Sat)
 */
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

function getDoctorImageById(id) {
    const n = Number(id);
    if (DOCTOR_IMAGES[n]) return DOCTOR_IMAGES[n];

    const keys = Object.keys(DOCTOR_IMAGES).map(Number).sort((a, b) => a - b);
    if (!keys.length) return null;

    const idx = ((n || 1) - 1) % keys.length;
    return DOCTOR_IMAGES[keys[idx]];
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

export default function PatientDoctorDetail() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [doctor, setDoctor] = useState(null);

    const [date, setDate] = useState("");
    const [timeISO, setTimeISO] = useState("");
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [durationMinutes, setDurationMinutes] = useState(30);
    const [busyRanges, setBusyRanges] = useState([]); // [{ startMs, endMs }]
    const [loadingBusy, setLoadingBusy] = useState(false);

    // Load doctor detail
    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                setError("");

                const res = await api.get(`/doctors/${Number(id)}`);
                const data = res.data?.data ?? res.data;

                if (!mounted) return;

                setDoctor(data);

                // auto pick first available day (next 14 days)
                const ws = Array.isArray(data?.workingSlots) ? data.workingSlots : [];
                const today = new Date();
                let picked = "";

                for (let i = 0; i < 14; i += 1) {
                    const d = new Date(today);
                    d.setDate(today.getDate() + i);

                    const has = ws.some(
                        (s) => matchDayOfWeek(s.dayOfWeek, d.getDay()) && s.isActive !== false
                    );

                    if (has) {
                        picked = toYMD(d);
                        break;
                    }
                }

                setDate(picked || toYMD(today));
            } catch (e) {
                setError(e?.response?.data?.message || e?.message || "Không tải được chi tiết bác sĩ");
                setDoctor(null);
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, [id]);

    const workingSlots = useMemo(() => doctor?.workingSlots || [], [doctor]);
    const clinic = doctor?.clinic || null;
    const specialtyName = doctor?.specialty?.name || doctor?.specialty || "Chưa rõ";
    const fullName = doctor?.user?.fullName || doctor?.fullName || "Bác sĩ";
    const avgRating = Number(doctor?.avgRating || 0);
    const ratingCount = doctor?.ratingCount ?? 0;

    // duration options: dựa trên slotMinutes nhỏ nhất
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [durationOptions]);

    // Available dates next 14 days
    const availableDates = useMemo(() => {
        const out = [];
        const today = new Date();

        for (let i = 0; i < 14; i += 1) {
            const d = new Date(today);
            d.setDate(today.getDate() + i);

            const has = workingSlots.some(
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

    // Working windows for the selected date (to ensure duration fits in slot)
    const workingWindows = useMemo(() => {
        if (!date) return [];
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);

        const jsDay = d.getDay();
        const slotsToday = workingSlots.filter(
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

    // reset time when date changes
    useEffect(() => {
        setTimeISO("");
    }, [date]);

    useEffect(() => {
        if (!doctor?.id || !date) return;

        let mounted = true;

        (async () => {
            try {
                setLoadingBusy(true);
                const { from, to } = dayRangeISO(date);

                const res = await api.get("/appointments/busy-slots", {
                    params: { doctorId: Number(doctor.id), from, to },
                });

                const list = res.data?.items ?? [];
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

    // Disable logic: (1) duration must fit working window, (2) must not overlap busyRanges
    const isTimeDisabled = (iso) => {
        if (!iso || !date) return true;

        const startMs = new Date(iso).getTime();
        const endMs = startMs + Number(durationMinutes || 30) * 60000;

        // must fit in at least one working window
        const fitsWindow = workingWindows.some((w) => startMs >= w.startMs && endMs <= w.endMs);
        if (!fitsWindow) return true;

        // must not overlap booked ranges
        const blocked = busyRanges.some((r) => overlaps(startMs, endMs, r.startMs, r.endMs));
        return blocked;
    };

    // If selected time becomes invalid after changing duration/busyRanges -> clear it
    useEffect(() => {
        if (!timeISO) return;
        if (isTimeDisabled(timeISO)) setTimeISO("");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [durationMinutes, busyRanges, workingWindows]);

    const canBook = Boolean(date && timeISO && reason.trim());

    const onBook = async () => {
        if (!doctor) return;
        if (!canBook) return;

        try {
            setSubmitting(true);

            const payload = {
                doctorId: Number(doctor.id),
                clinicId: clinic?.id ? Number(clinic.id) : undefined,
                scheduledAt: timeISO,
                durationMinutes: Number(durationMinutes || 30),
                reason: reason.trim(),
            };

            await api.post("/appointments", payload);

            alert("Đặt lịch thành công!");
            navigate("/patient/appointments");
        } catch (e) {
            alert(e?.response?.data?.message || e?.message || "Đặt lịch thất bại");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-sm text-slate-500">Đang tải...</p>
                </div>
            </div>
        );
    }

    if (!doctor) {
        return (
            <div className="max-w-6xl mx-auto space-y-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between">
                    <div>
                        <p className="text-lg font-extrabold text-slate-900">Chi tiết bác sĩ</p>
                        <p className="text-sm text-slate-500">Không có dữ liệu.</p>
                    </div>
                    <button
                        onClick={() => navigate(-1)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Quay lại
                    </button>
                </div>

                {error ? (
                    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                        {error}
                    </div>
                ) : null}
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-4">
            {/* Top bar */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <p className="text-lg font-extrabold text-slate-900">Chi tiết bác sĩ</p>
                    {/* <p className="text-sm text-slate-500">Ảnh • Giới thiệu • Đặt lịch</p> */}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => navigate(-1)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Quay lại
                    </button>
                    <button
                        onClick={() => navigate("/patient/doctors")}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Danh sách bác sĩ
                    </button>
                </div>
            </div>

            {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                </div>
            ) : null}

            {/* Main layout: Image | Info | Booking */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Image column */}
                <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white overflow-hidden">
                    <div className="p-4">
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                Online
                            </span>

                            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                                <span className="text-amber-500">★</span>
                                {avgRating.toFixed(1)}
                                <span className="text-slate-400 font-semibold">({ratingCount})</span>
                            </span>
                        </div>

                        <div className="mt-3 rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden">
                            <div className="h-72 md:h-[360px] flex items-center justify-center">
                                <img
                                    src={getDoctorImageById(Number(doctor.id))}
                                    alt={fullName}
                                    className="h-full w-full object-contain p-3"
                                    loading="lazy"
                                />
                            </div>
                        </div>

                        <div className="mt-4">
                            <div className="text-lg font-extrabold text-slate-900">
                                {formatDoctorNameWithDegree(doctor)}
                            </div>
                            <div className="mt-1 text-sm text-blue-700 font-semibold">
                                {specialtyName} • {doctor?.experienceYears ?? 0} năm kinh nghiệm
                            </div>
                        </div>
                    </div>
                </div>

                {/* Info column */}
                <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <div className="text-base font-extrabold text-slate-900">Giới thiệu</div>
                            <div className="mt-1 text-sm text-slate-500">
                                Thông tin bác sĩ và phòng khám.
                            </div>
                        </div>

                        <button
                            onClick={() => {
                                const el = document.getElementById("booking");
                                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                            }}
                            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            Đặt lịch
                        </button>
                    </div>

                    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="text-sm font-semibold text-slate-800">Mô tả</div>
                        <div className="mt-1 text-sm text-slate-700 leading-relaxed">
                            {doctor?.bio || "Chưa có mô tả."}
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div className="rounded-2xl border border-slate-200 p-4">
                            <div className="text-xs font-semibold uppercase text-slate-500">Liên hệ</div>
                            <div className="mt-2 text-sm font-semibold text-slate-900">
                                {doctor?.user?.phone || "—"}
                            </div>
                            <div className="mt-1 text-sm text-slate-600">
                                {doctor?.user?.email || "—"}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 p-4">
                            <div className="text-xs font-semibold uppercase text-slate-500">Phòng khám</div>
                            <div className="mt-2 text-sm font-semibold text-slate-900">
                                {clinic?.name || "—"}
                            </div>
                            <div className="mt-1 text-sm text-slate-600">
                                {clinic?.address || "—"}
                            </div>
                        </div>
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

                {/* Booking column */}
                <div id="booking" className="lg:col-span-12 rounded-2xl border border-slate-200 bg-white p-4 h-fit">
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
                                disabled={submitting}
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
                                disabled={submitting}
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
                                <div className="mt-2 grid grid-cols-3 gap-2">
                                    {times.map((t) => {
                                        const disabled = isTimeDisabled(t.value);
                                        const active = t.value === timeISO;

                                        return (
                                            <button
                                                key={t.value}
                                                onClick={() => setTimeISO(t.value)}
                                                type="button"
                                                disabled={submitting || disabled}
                                                title={disabled ? "Khung giờ không khả dụng / đã được đặt" : ""}
                                                className={[
                                                    "rounded-xl border px-2 py-2 text-sm font-semibold transition",
                                                    active
                                                        ? "border-slate-900 bg-slate-900 text-white"
                                                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                                                    (submitting || disabled) ? "cursor-not-allowed opacity-60" : "",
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
                                disabled={submitting}
                            />
                            <div className="mt-1 text-xs text-slate-500">Bắt buộc.</div>
                        </div>

                        <button
                            onClick={onBook}
                            disabled={!canBook || submitting || availableDates.length === 0 || isTimeDisabled(timeISO)}
                            className={[
                                "w-full rounded-xl px-4 py-2.5 text-sm font-extrabold transition",
                                !canBook || submitting || availableDates.length === 0 || isTimeDisabled(timeISO)
                                    ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                                    : "bg-slate-900 text-white hover:bg-slate-800",
                            ].join(" ")}
                        >
                            {submitting ? "Đang đặt lịch..." : "Xác nhận đặt lịch"}
                        </button>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                            <div className="font-semibold text-slate-700">Tóm tắt</div>
                            <div className="mt-1">Bác sĩ: <b>{formatDoctorNameWithDegree(doctor)}</b> • {specialtyName}</div>
                            <div className="mt-1">
                                Ngày: <b>{date || "—"}</b> • Giờ:{" "}
                                <b>
                                    {timeISO
                                        ? new Date(timeISO).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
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
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
