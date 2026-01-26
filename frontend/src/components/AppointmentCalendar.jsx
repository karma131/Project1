// src/components/AppointmentCalendar.jsx
import { useEffect, useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiSearch } from "react-icons/fi";
import api from "../services/api";
import {
  getDoctorAvatarById,
  formatDoctorNameWithDegree,
} from "../utils/doctorUi";

// ====== CONFIG TIME SLOTS ======
// Có nghỉ trưa: 12:00 - 12:45 (ko hiển thị trong calendar)
const TIME_SLOTS = [
    "07:00", "07:15", "07:30", "07:45",
    "08:00", "08:15", "08:30", "08:45",
    "09:00", "09:15", "09:30", "09:45",
    "10:00", "10:15", "10:30", "10:45",
    "11:00", "11:15", "11:30", "11:45",
    "13:00", "13:15", "13:30", "13:45",
    "14:00", "14:15", "14:30", "14:45",
    "15:00", "15:15", "15:30", "15:45",
    "16:00", "16:15", "16:30", "16:45",
    "17:00", "17:15", "17:30",
];

const SLOT_HEIGHT = 32;

function pad2(n) {
    return String(n).padStart(2, "0");
}

function formatDateLabel(d) {
    return d.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function startOfDayISO(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
}

function endOfDayISO(date) {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d.toISOString();
}

function timeToMinutes(time) {
    const [h, m] = String(time).split(":").map(Number);
    return h * 60 + m;
}

// index theo TIME_SLOTS (fix gap nghỉ trưa)
function timeToIndex(time) {
    const target = timeToMinutes(time);
    const slotMins = TIME_SLOTS.map(timeToMinutes);

    const exact = TIME_SLOTS.indexOf(time);
    if (exact !== -1) return exact;

    for (let i = 0; i < slotMins.length - 1; i++) {
        const a = slotMins[i];
        const b = slotMins[i + 1];
        if (target >= a && target <= b) {
            const step = b - a;

            if (step > 15) {
                return target < (a + b) / 2 ? i : i + 1;
            }

            const ratio = step === 0 ? 0 : (target - a) / step;
            return i + ratio;
        }
    }

    if (target < slotMins[0]) return 0;
    return slotMins.length - 1;
}

function getNowIndex(selectedDate) {
    const now = new Date();
    const isSameDay = selectedDate.toDateString() === now.toDateString();
    if (!isSameDay) return { show: false, index: 0 };

    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const slotMins = TIME_SLOTS.map(timeToMinutes);

    if (nowMinutes < slotMins[0] || nowMinutes > slotMins[slotMins.length - 1]) {
        return { show: false, index: 0 };
    }

    for (let i = 0; i < slotMins.length - 1; i++) {
        const a = slotMins[i];
        const b = slotMins[i + 1];
        if (nowMinutes >= a && nowMinutes <= b) {
            const step = b - a;
            if (step > 15) return { show: false, index: 0 }; // đang trong giờ nghỉ
            const ratio = step === 0 ? 0 : (nowMinutes - a) / step;
            return { show: true, index: i + ratio };
        }
    }

    return { show: true, index: slotMins.length - 1 };
}

function minutesToHHMM(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${pad2(h)}:${pad2(m)}`;
}
function normalizeDoctor(raw) {
  return {
    id: raw.id,
    name: formatDoctorNameWithDegree(raw),
    avatar: getDoctorAvatarById(raw.id),
    raw,
  };
}

function normalizeAppointment(raw) {
    const dt = raw.scheduledAt ? new Date(raw.scheduledAt) : null;
    const isValid = dt && !Number.isNaN(dt.getTime());

    const startMins = isValid
        ? dt.getHours() * 60 + dt.getMinutes()
        : timeToMinutes("08:00");

    const duration = Number(raw.durationMinutes ?? 30);
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 30;

    const endMins = startMins + safeDuration;

    const start = minutesToHHMM(startMins);
    const end = minutesToHHMM(endMins);

    const doctorId = raw.doctorId ?? raw.doctor?.id;

    const patientName =
        raw.dependent?.fullName ||
        raw.patient?.user?.fullName ||
        "—";

    const doctorName = raw.doctor
        ? formatDoctorNameWithDegree(raw.doctor)
        : `Bác sĩ #${doctorId}`;

    const type = raw.reason || "Lịch hẹn";

    const status = String(raw.status || "");
    let color = "bg-sky-100 border-sky-300";
    if (status.includes("CANCELLED")) color = "bg-rose-100 border-rose-300";
    else if (status === "COMPLETED") color = "bg-emerald-100 border-emerald-300";
    else if (status === "PENDING") color = "bg-amber-100 border-amber-300";
    else if (status === "NO_SHOW") color = "bg-slate-100 border-slate-300";

    return {
        id: raw.id,
        doctorId,
        doctorName,
        start,
        end,
        durationMinutes: safeDuration,
        type,
        patientName,
        code: `AP-${String(raw.id).padStart(5, "0")}`,
        color,
        raw,
    };
}

export default function AppointmentCalendar() {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [selectedDoctorId, setSelectedDoctorId] = useState("all");
    const [searchText, setSearchText] = useState("");

    const [doctors, setDoctors] = useState([]);
    const [appointments, setAppointments] = useState([]);

    const [loadingDoctors, setLoadingDoctors] = useState(false);
    const [loadingAppts, setLoadingAppts] = useState(false);
    const [error, setError] = useState("");

    const handlePrevDay = () => {
        setSelectedDate((d) => new Date(d.getTime() - 24 * 60 * 60 * 1000));
    };

    const handleNextDay = () => {
        setSelectedDate((d) => new Date(d.getTime() + 24 * 60 * 60 * 1000));
    };

    // ====== Fetch doctors ======
    useEffect(() => {
        (async () => {
            try {
                setLoadingDoctors(true);
                setError("");

                const res = await api.get("/doctors");
                const payload = res?.data?.data ?? res?.data ?? {};

                const list =
                    payload?.items ||
                    payload?.data ||
                    (Array.isArray(payload) ? payload : []) ||
                    [];

                setDoctors(Array.isArray(list) ? list.map(normalizeDoctor) : []);
            } catch (e) {
                console.error(e);
                setError("Không tải được danh sách bác sĩ.");
                setDoctors([]);
            } finally {
                setLoadingDoctors(false);
            }
        })();
    }, []);

    // ====== Fetch appointments theo listAppointments controller ======
    useEffect(() => {
        (async () => {
            try {
                setLoadingAppts(true);
                setError("");

                const params = {
                    from: startOfDayISO(selectedDate),
                    to: endOfDayISO(selectedDate),
                    page: 1,
                    limit: 500,
                    sortBy: "scheduleAt",
                    order: "asc",
                };

                if (selectedDoctorId !== "all") {
                    params.doctorId = Number(selectedDoctorId);
                }

                if (searchText.trim()) {
                    params.keyword = searchText.trim();
                }

                const res = await api.get("/appointments", { params });

                const payload = res?.data?.data ?? res?.data ?? {};
                const items = payload?.items || [];

                const normalized = Array.isArray(items) ? items.map(normalizeAppointment) : [];

                const q = searchText.trim().toLowerCase();
                const filtered = !q
                    ? normalized
                    : normalized.filter((a) => {
                        return (
                            String(a.patientName || "").toLowerCase().includes(q) ||
                            String(a.type || "").toLowerCase().includes(q) ||
                            String(a.code || "").toLowerCase().includes(q)
                        );
                    });

                setAppointments(filtered);
            } catch (e) {
                console.error(e);
                setError("Không tải được lịch hẹn.");
                setAppointments([]);
            } finally {
                setLoadingAppts(false);
            }
        })();
    }, [selectedDate, selectedDoctorId, searchText]);

    const filteredAppointments = useMemo(() => appointments, [appointments]);

    const visibleDoctors = useMemo(() => {
        if (selectedDoctorId === "all") return doctors;
        const id = Number(selectedDoctorId);
        return doctors.filter((d) => d.id === id);
    }, [doctors, selectedDoctorId]);

    const { show: isToday, index: nowIndex } = getNowIndex(selectedDate);

    const isBusy = loadingDoctors || loadingAppts;

    return (
        <div className="bg-gradient-to-br from-sky-50 via-white to-pink-50 rounded-3xl border border-slate-200 shadow-[0_18px_45px_rgba(15,23,42,0.08)] overflow-hidden">
            {/* TOP BAR */}
            <div className="px-5 py-4 border-b border-slate-200/70 flex flex-wrap gap-4 items-center justify-between backdrop-blur-sm bg-white/60">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                    <div className="flex items-center gap-2 bg-white rounded-full border border-slate-200 px-2 py-1 shadow-sm">
                        <button
                            type="button"
                            onClick={handlePrevDay}
                            className="p-1 rounded-full hover:bg-slate-100 transition"
                        >
                            <FiChevronLeft size={16} />
                        </button>

                        <span className="text-xs font-semibold text-slate-800 px-1">
                            {formatDateLabel(selectedDate)}
                        </span>

                        <button
                            type="button"
                            onClick={handleNextDay}
                            className="p-1 rounded-full hover:bg-slate-100 transition"
                        >
                            <FiChevronRight size={16} />
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSelectedDate(new Date())}
                        className="px-3 py-1.5 rounded-full bg-pink-500 text-white text-xs font-semibold shadow hover:bg-pink-600 transition"
                    >
                        Hôm nay
                    </button>

                    {isBusy && (
                        <span className="text-xs text-slate-500">
                            Đang tải...
                        </span>
                    )}
                </div>

                <div className="flex flex-wrap gap-3 items-center">
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            placeholder="Tìm theo tên, mã KH, dịch vụ..."
                            className="pl-9 pr-3 py-1.5 text-xs rounded-full border border-slate-200 bg-white/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400 min-w-[220px]"
                        />
                    </div>

                    <span className="text-xs text-slate-500">
                        Tổng lịch hẹn:{" "}
                        <span className="font-semibold text-slate-700">
                            {filteredAppointments.length}
                        </span>
                    </span>
                </div>
            </div>

            {/* DOCTOR FILTER */}
            <div className="px-5 py-3 border-b border-slate-200/70 bg-white/70 backdrop-blur flex gap-3 overflow-x-auto">
                <button
                    onClick={() => setSelectedDoctorId("all")}
                    className={`flex items-center gap-3 px-4 py-2 rounded-full text-xs font-semibold border transition whitespace-nowrap ${
                        selectedDoctorId === "all"
                            ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                    <span className="h-6 w-6 rounded-full bg-sky-100 flex items-center justify-center text-[11px] font-semibold text-sky-700">
                        All
                    </span>
                    <span>Tất cả bác sĩ</span>
                </button>

                {loadingDoctors && (
                    <div className="text-xs text-slate-500 flex items-center">
                        Đang tải bác sĩ...
                    </div>
                )}

                {!loadingDoctors && doctors.map((doc) => (
                    <button
                        key={doc.id}
                        onClick={() => setSelectedDoctorId(doc.id)}
                        className={`flex items-center gap-2 px-5 py-1.5 rounded-full text-xs font-medium border transition whitespace-nowrap ${
                            Number(selectedDoctorId) === doc.id
                                ? "bg-sky-50 text-sky-700 border-sky-300 shadow-sm"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        <img
                            src={doc.avatar}
                            alt={doc.name}
                            className="h-7 w-7 rounded-full object-cover border border-white shadow-sm"
                        />
                        <span>{doc.name}</span>
                    </button>
                ))}
            </div>

            {error && (
                <div className="px-5 py-3 bg-rose-50 border-b border-rose-200 text-rose-700 text-sm">
                    {error}
                </div>
            )}

            {/* MAIN GRID */}
            <div className="flex">
                {/* TIME COLUMN */}
                <div className="w-16 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-[11px] text-slate-100">
                    <div className="h-10 flex items-center justify-center text-[11px] font-semibold uppercase tracking-wide border-b border-slate-700/80">
                        Giờ
                    </div>
                    {TIME_SLOTS.map((t, idx) => (
                        <div
                            key={t}
                            className={`h-8 border-b border-slate-800/80 flex items-start justify-center pr-1 ${
                                idx % 4 === 0 ? "font-semibold text-slate-50" : "text-slate-400"
                            }`}
                        >
                            <span className="translate-y-[-6px]">{t}</span>
                        </div>
                    ))}
                </div>

                {/* DOCTOR COLUMNS */}
                <div className="flex-1 overflow-x-auto bg-[linear-gradient(to_bottom,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[length:100%_32px] relative">
                    {/* line hiện tại */}
                    {isToday && (
                        <div
                            className="absolute left-0 right-0 z-10 flex items-center pointer-events-none"
                            style={{ top: 40 + nowIndex * SLOT_HEIGHT }}
                        >
                            <div className="w-16 flex items-center justify-center">
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-[10px] font-semibold text-white shadow-sm">
                                    Hiện tại
                                </span>
                            </div>
                            <div className="flex-1 relative">
                                <div className="border-t border-dashed border-rose-500" />
                            </div>
                        </div>
                    )}

                    <div
                        className="grid"
                        style={{
                            gridTemplateColumns: `repeat(${Math.max(visibleDoctors.length, 1)}, minmax(220px, 1fr))`,
                        }}
                    >
                        {(visibleDoctors.length === 0 && !loadingDoctors) && (
                            <div className="p-6 text-sm text-slate-600">
                                Chưa có bác sĩ để hiển thị.
                            </div>
                        )}

                        {visibleDoctors.map((doc) => {
                            const doctorAppointments = filteredAppointments.filter((a) => a.doctorId === doc.id);

                            return (
                                <DoctorColumn
                                    key={doc.id}
                                    doctor={doc}
                                    appointments={doctorAppointments}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}

function DoctorColumn({ doctor, appointments }) {
    return (
        <div className="relative border-l border-slate-200/80 first:border-l-0">
            {/* header tên bác sĩ */}
            <div className="h-10 flex items-center justify-between px-4 border-b border-slate-200/80 bg-white/80 backdrop-blur text-xs">
                <div className="flex items-center gap-2">
                    <img
                        src={doctor.avatar}
                        alt={doctor.name}
                        className="h-7 w-7 rounded-full object-cover border border-white shadow-sm"
                    />
                    <div className="leading-tight">
                        <p className="font-semibold text-slate-800">{doctor.name}</p>
                        <p className="text-[10px] text-slate-500">{appointments.length} lịch</p>
                    </div>
                </div>
            </div>

            <div className="relative" style={{ height: TIME_SLOTS.length * SLOT_HEIGHT }}>
                {appointments.map((a) => {
                    const startIndex = timeToIndex(a.start);
                    const endIndex = timeToIndex(a.end);
                    const totalSlots = Math.max(0.75, endIndex - startIndex);

                    return (
                        <div
                            key={a.id}
                            className={`absolute left-3 right-3 rounded-2xl border shadow-[0_8px_20px_rgba(15,23,42,0.15)] bg-gradient-to-br ${a.color} text-[11px] text-slate-800 overflow-hidden cursor-pointer hover:translate-y-[1px] hover:shadow-[0_10px_28px_rgba(15,23,42,0.25)] transition`}
                            style={{
                                top: startIndex * SLOT_HEIGHT + 8,
                                height: totalSlots * SLOT_HEIGHT - 10,
                            }}
                            title={`${a.type} • ${a.patientName} • ${a.start}-${a.end}`}
                        >
                            <div className="px-3 pt-2 pb-1">
                                <p className="font-semibold truncate">{a.type}</p>
                                <p className="text-[10px] text-slate-600">
                                    Từ {a.start} - {a.end}
                                </p>
                            </div>

                            <div className="px-3 pb-2 flex items-center gap-2">
                                <div className="h-6 w-6 rounded-full bg-white/80 flex items-center justify-center text-[10px] font-semibold text-slate-700 border border-slate-200">
                                    {(a.patientName || "—").charAt(0)}
                                </div>
                                <div className="leading-tight min-w-0">
                                    <p className="text-[11px] font-medium text-slate-800 truncate">
                                        {a.patientName}
                                    </p>
                                    {!!a.code && (
                                        <p className="text-[10px] text-slate-500 truncate">
                                            Mã KH: {a.code}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="h-1 w-full bg-white/40" />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
