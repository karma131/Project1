import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiCalendar, FiClock, FiMapPin, FiStar } from "react-icons/fi";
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
    return ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"][jsDay] || "";
}

function matchDayOfWeek(slotDayOfWeek, jsDay) {
    const normalized = Number(slotDayOfWeek) % 7;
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
    return DOCTOR_IMAGES[keys[((n || 1) - 1) % keys.length]];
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

function Section({ title, children }) {
    return (
        <section className="border-t border-slate-100 pt-7 first:border-t-0 first:pt-0">
            <h2 className="text-base font-bold uppercase tracking-wide text-sky-600">{title}</h2>
            <div className="mt-3 text-sm leading-7 text-slate-600">{children}</div>
        </section>
    );
}

function BulletList({ items }) {
    return (
        <ul className="space-y-2 pl-5">
            {items.map((item) => (
                <li key={item} className="list-disc text-slate-700">
                    {item}
                </li>
            ))}
        </ul>
    );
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
    const [busyRanges, setBusyRanges] = useState([]);
    const [loadingBusy, setLoadingBusy] = useState(false);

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
                const ws = Array.isArray(data?.workingSlots) ? data.workingSlots : [];
                const today = new Date();
                let picked = "";

                for (let i = 0; i < 14; i += 1) {
                    const d = new Date(today);
                    d.setDate(today.getDate() + i);
                    const has = ws.some((s) => matchDayOfWeek(s.dayOfWeek, d.getDay()) && s.isActive !== false);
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
    const years = Number(doctor?.experienceYears || 0);

    const availableDates = useMemo(() => {
        const out = [];
        const today = new Date();

        for (let i = 0; i < 14; i += 1) {
            const d = new Date(today);
            d.setDate(today.getDate() + i);
            const has = workingSlots.some((s) => matchDayOfWeek(s.dayOfWeek, d.getDay()) && s.isActive !== false);
            if (has) {
                out.push({
                    label: `${viDayLabel(d.getDay())} • ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`,
                    value: toYMD(d),
                });
            }
        }

        return out;
    }, [workingSlots]);

    const workingWindows = useMemo(() => {
        if (!date) return [];
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const jsDay = d.getDay();
        const slotsToday = workingSlots.filter((s) => matchDayOfWeek(s.dayOfWeek, jsDay) && s.isActive !== false);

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

    const times = useMemo(() => {
        if (!date) return [];
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const list = buildTimesForDate(d, workingSlots);
        const now = new Date();
        return toYMD(now) === date ? list.filter((x) => new Date(x.value).getTime() > now.getTime()) : list;
    }, [date, workingSlots]);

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

    const isTimeDisabled = (iso) => {
        if (!iso || !date) return true;
        const startMs = new Date(iso).getTime();
        const endMs = startMs + 30 * 60000;
        const fitsWindow = workingWindows.some((w) => startMs >= w.startMs && endMs <= w.endMs);
        if (!fitsWindow) return true;
        return busyRanges.some((r) => overlaps(startMs, endMs, r.startMs, r.endMs));
    };

    useEffect(() => {
        if (timeISO && isTimeDisabled(timeISO)) setTimeISO("");
    }, [busyRanges, workingWindows, timeISO]);

    const canBook = Boolean(date && timeISO && reason.trim());

    const onBook = async () => {
        if (!doctor || !canBook) return;

        try {
            setSubmitting(true);
            await api.post("/appointments", {
                doctorId: Number(doctor.id),
                clinicId: clinic?.id ? Number(clinic.id) : undefined,
                scheduledAt: timeISO,
                reason: reason.trim(),
            });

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
            <div className="mx-auto max-w-6xl rounded-[28px] border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-400">
                Đang tải hồ sơ bác sĩ...
            </div>
        );
    }

    if (!doctor) {
        return (
            <div className="mx-auto max-w-6xl space-y-4">
                <div className="rounded-[28px] border border-slate-200 bg-white p-6">
                    <p className="text-lg font-bold text-slate-900">Không có dữ liệu bác sĩ</p>
                    <button
                        onClick={() => navigate(-1)}
                        className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    >
                        Quay lại
                    </button>
                </div>
                {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
            </div>
        );
    }

    const avatar = getDoctorImageById(Number(doctor.id));
    const education = [
        `Tốt nghiệp chuyên ngành ${specialtyName}.`,
        "Tham gia đào tạo liên tục và cập nhật phác đồ điều trị hiện đại.",
        years ? `${years} năm kinh nghiệm khám và điều trị lâm sàng.` : "Có kinh nghiệm khám và tư vấn điều trị cho bệnh nhân.",
    ];
    const experience = [
        `Khám, tư vấn và theo dõi bệnh nhân chuyên khoa ${specialtyName}.`,
        "Phối hợp đa chuyên khoa trong chẩn đoán và điều trị.",
        "Xây dựng kế hoạch điều trị cá nhân hóa theo tình trạng bệnh nhân.",
    ];
    const strengths = [
        `Tư vấn và điều trị các vấn đề thuộc chuyên khoa ${specialtyName}.`,
        "Theo dõi tiến triển sau khám và hỗ trợ tái khám khi cần.",
        "Giao tiếp rõ ràng, ưu tiên an toàn và trải nghiệm của người bệnh.",
    ];

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                    <FiArrowLeft className="h-4 w-4" />
                    Quay lại
                </button>
                <button
                    type="button"
                    onClick={() => navigate("/patient/doctors")}
                    className="rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-2.5 text-sm font-extrabold text-cyan-700 transition hover:bg-cyan-100"
                >
                    Danh sách bác sĩ
                </button>
            </div>

            {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

            <div className="rounded-[34px] border border-cyan-100 bg-white p-6 shadow-[0_26px_90px_rgba(15,118,110,0.09)] md:p-9">
                <div className="text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-100">
                        Bác sĩ chuyên khoa
                    </p>
                    <h1 className="mx-auto mt-2 max-w-5xl text-2xl font-bold uppercase tracking-wide text-cyan-800 md:text-3xl">
                        {specialtyName}
                    </h1>
                    <div className="mx-auto mt-5 h-px w-80 max-w-full bg-slate-200" />
                </div>

                <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[360px_minmax(0,1fr)]">
                    <aside>
                        <div className="overflow-hidden rounded-t-[28px] bg-gradient-to-br from-cyan-50 to-white">
                            <div className="flex h-[460px] items-end justify-center px-4 pt-8">
                                <img
                                    src={avatar}
                                    alt={fullName}
                                    className="h-full w-full object-contain object-bottom drop-shadow-[0_24px_24px_rgba(15,23,42,0.12)]"
                                />
                            </div>
                        </div>
                        <div className="bg-cyan-700 px-5 py-5 text-center">
                            <p className="text-sm font-bold uppercase text-white">{formatDoctorNameWithDegree(doctor)}</p>
                        </div>
                        <div className="rounded-b-[28px] border border-t-0 border-cyan-100 bg-white px-5 py-6 text-center">
                            <p className="text-sm font-bold uppercase leading-6 text-cyan-800">
                                {specialtyName}
                            </p>
                            <div className="mt-5 grid grid-cols-2 gap-3">
                                <div className="rounded-2xl bg-cyan-50 p-3">
                                    <p className="text-xs font-bold text-cyan-700">Kinh nghiệm</p>
                                    <p className="mt-1 font-bold text-slate-900">{years || 0} năm</p>
                                </div>
                                <div className="rounded-2xl bg-amber-50 p-3">
                                    <p className="text-xs font-bold text-amber-700">Đánh giá</p>
                                    <p className="mt-1 inline-flex items-center justify-center gap-1 font-bold text-slate-900">
                                        <FiStar className="h-4 w-4 fill-amber-400 text-amber-400" />
                                        {avgRating.toFixed(1)} ({ratingCount})
                                    </p>
                                </div>
                            </div>
                        </div>
                    </aside>

                    <main className="space-y-8">
                        <div>
                            <p className="text-base font-bold uppercase text-cyan-700">
                                {formatDoctorNameWithDegree(doctor)}
                            </p>
                            <p className="mt-2 max-w-3xl text-sm font-medium leading-7 text-cyan-700">
                                {doctor?.bio || `Bác sĩ chuyên khoa ${specialtyName}, phụ trách thăm khám, tư vấn và điều trị cho người bệnh.`}
                            </p>
                        </div>

                        <Section title="Chức vụ">
                            <p>
                                Bác sĩ chuyên khoa {specialtyName}
                                {clinic?.name ? ` tại ${clinic.name}` : ""}.
                            </p>
                            {clinic?.address ? (
                                <p className="mt-2 inline-flex items-center gap-2 text-slate-600">
                                    <FiMapPin className="h-4 w-4 text-cyan-600" />
                                    {clinic.address}
                                </p>
                            ) : null}
                        </Section>

                        <Section title="Chuyên ngành">
                            <p>{specialtyName}</p>
                        </Section>

                        <Section title="Quá trình đào tạo">
                            <BulletList items={education} />
                        </Section>

                        <Section title="Kinh nghiệm">
                            <BulletList items={experience} />
                        </Section>

                        <Section title="Thế mạnh chuyên môn">
                            <BulletList items={strengths} />
                        </Section>
                    </main>
                </div>
            </div>

            <div id="booking" className="grid grid-cols-1 gap-6 rounded-[34px] border border-slate-200 bg-white p-6 shadow-[0_20px_70px_rgba(15,23,42,0.06)] lg:grid-cols-[320px_minmax(0,1fr)]">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">Đặt lịch khám</p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900">Chọn ngày và khung giờ</h2>
                    <p className="mt-3 text-sm leading-6 text-slate-500">
                        Các khung giờ xám đã được đặt hoặc không còn khả dụng trong ca làm việc.
                    </p>

                    <div className="mt-5 space-y-3 rounded-[24px] bg-slate-50 p-4 text-sm text-slate-600">
                        <p className="flex items-center gap-2 font-bold text-slate-800">
                            <FiCalendar className="h-4 w-4 text-blue-600" />
                            {date || "Chưa chọn ngày"}
                        </p>
                        <p className="flex items-center gap-2 font-bold text-slate-800">
                            <FiClock className="h-4 w-4 text-blue-600" />
                            {timeISO ? new Date(timeISO).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "Chưa chọn giờ"}
                        </p>
                    </div>
                </div>

                <div className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <label className="block">
                            <span className="text-sm font-bold text-slate-700">Ngày khám</span>
                            <select
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-100"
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
                        </label>

                    </div>

                    <div>
                        <div className="text-sm font-bold text-slate-700">
                            Giờ khám {loadingBusy ? <span className="text-xs text-slate-400">(đang tải slot bận...)</span> : null}
                        </div>
                        {times.length === 0 ? (
                            <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-500">
                                Không có khung giờ trống cho ngày này.
                            </div>
                        ) : (
                            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                                {times.map((t) => {
                                    const disabled = isTimeDisabled(t.value);
                                    const active = t.value === timeISO;
                                    return (
                                        <button
                                            key={t.value}
                                            onClick={() => setTimeISO(t.value)}
                                            type="button"
                                            disabled={submitting || disabled}
                                            className={[
                                                "rounded-2xl border px-3 py-3 text-xs font-bold transition",
                                                active
                                                    ? "border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                                                disabled ? "cursor-not-allowed bg-slate-100 text-slate-400 opacity-60 hover:bg-slate-100" : "",
                                            ].join(" ")}
                                        >
                                            {t.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <label className="block">
                        <span className="text-sm font-bold text-slate-700">Lý do khám</span>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            rows={3}
                            placeholder="Ví dụ: Khám định kỳ / Đau dạ dày / Ho sốt..."
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-100"
                            disabled={submitting}
                        />
                    </label>

                    <button
                        onClick={onBook}
                        disabled={!canBook || submitting || availableDates.length === 0 || isTimeDisabled(timeISO)}
                        className={[
                            "w-full rounded-2xl px-5 py-3.5 text-sm font-bold transition",
                            !canBook || submitting || availableDates.length === 0 || isTimeDisabled(timeISO)
                                ? "cursor-not-allowed bg-slate-200 text-slate-500"
                                : "bg-blue-600 text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700",
                        ].join(" ")}
                    >
                        {submitting ? "Đang đặt lịch..." : "Xác nhận đặt lịch"}
                    </button>
                </div>
            </div>
        </div>
    );
}
