import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    FiBookOpen,
    FiCalendar,
    FiMessageCircle,
    FiSearch,
    FiSliders,
    FiStar,
} from "react-icons/fi";
import { getDoctors } from "../../services/patientApi";
import { formatDoctorNameWithDegree } from "../../utils/doctorUi";

import d1 from "../../assets/1.png";
import d2 from "../../assets/2.jpg";
import d3 from "../../assets/3.jpg";
import d4 from "../../assets/4.png";
import d5 from "../../assets/5.jpg";
import d6 from "../../assets/6.png";
import d7 from "../../assets/7.png";
import d8 from "../../assets/8.jpg";

const DEFAULT_SPECIALTIES = [
    { id: "tim-mach", name: "Tim mạch" },
    { id: "nhi-khoa", name: "Nhi khoa" },
    { id: "da-lieu", name: "Da liễu" },
    { id: "tai-mui-hong", name: "Tai Mũi Họng" },
    { id: "noi-tong-hop", name: "Nội tổng hợp" },
];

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

function initials(name = "") {
    const value = String(name).trim();
    if (!value) return "DR";
    return value
        .split(/\s+/)
        .slice(-2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
}

function getDoctorImageById(id) {
    const numericId = Number(id);
    if (DOCTOR_IMAGES[numericId]) return DOCTOR_IMAGES[numericId];
    const keys = Object.keys(DOCTOR_IMAGES).map(Number).sort((a, b) => a - b);
    if (!keys.length) return null;
    return DOCTOR_IMAGES[keys[((numericId || 1) - 1) % keys.length]];
}

function getDoctorSpecialtyName(doctor) {
    return doctor?.specialty?.name ?? doctor?.specialty ?? doctor?.specialtyName ?? "";
}

function DoctorCard({ doctor, onClick, onBook }) {
    const fullName = doctor?.user?.fullName ?? doctor?.fullName ?? "Bác sĩ";
    const avatarUrl =
        doctor?.avatarUrl ??
        doctor?.user?.avatarUrl ??
        doctor?.photoUrl ??
        getDoctorImageById(doctor?.id);
    const specialty = getDoctorSpecialtyName(doctor) || "Chuyên khoa";
    const experience = Number(doctor?.experienceYears || 0);
    const rating = doctor?.avgRating != null ? Number(doctor.avgRating || 0).toFixed(1) : "5.0";
    const ratingCount = Number(doctor?.ratingCount || 0);
    const education =
        doctor?.education ||
        doctor?.university ||
        doctor?.qualification ||
        "Đại học Y Hà Nội";
    const bio =
        doctor?.bio ||
        `Bác sĩ chuyên khoa ${specialty}, tận tâm thăm khám, tư vấn và điều trị cho người bệnh.`;

    return (
        <article
            role="button"
            tabIndex={0}
            onClick={onClick}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onClick();
                }
            }}
            className={[
                "group flex h-full cursor-pointer flex-col overflow-hidden rounded-[26px] border border-cyan-100 bg-white p-4 text-left",
                "shadow-[0_16px_45px_rgba(8,145,178,0.08)] transition-all duration-300",
                "hover:-translate-y-1 hover:border-cyan-200 hover:shadow-[0_22px_60px_rgba(8,145,178,0.15)]",
                "focus:outline-none focus:ring-4 focus:ring-cyan-100",
            ].join(" ")}
        >
            <div className="relative h-52 overflow-hidden rounded-[18px] bg-gradient-to-br from-cyan-50 via-white to-sky-50 sm:h-56">
                {avatarUrl ? (
                    <img
                        src={avatarUrl}
                        alt={fullName}
                        className="h-full w-full object-contain object-bottom transition-transform duration-500 group-hover:scale-[1.035]"
                        loading="lazy"
                    />
                ) : (
                    <div className="grid h-full place-items-center">
                        <div className="grid h-24 w-24 place-items-center rounded-full bg-white shadow-sm ring-8 ring-cyan-50">
                            <span className="text-lg font-bold text-cyan-700">{initials(fullName)}</span>
                        </div>
                    </div>
                )}

                <div className="absolute right-3 top-3 rounded-2xl bg-white/95 px-3 py-2 text-center shadow-[0_8px_24px_rgba(15,23,42,0.12)] backdrop-blur">
                    <p className="flex items-center justify-center gap-1.5 text-sm font-extrabold text-slate-700">
                        <FiStar className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {rating}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-slate-500">{ratingCount} đánh giá</p>
                </div>
            </div>

            <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
                <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-cyan-700">
                    {specialty}
                </span>
                <h3 className="mt-2 text-lg font-extrabold leading-tight text-slate-900">
                    {formatDoctorNameWithDegree(doctor)}
                </h3>
                <p className="mt-2 line-clamp-2 min-h-10 text-[13px] leading-5 text-slate-500">{bio}</p>

                <div className="mt-5 grid grid-cols-2 divide-x divide-slate-200">
                    <div className="flex min-w-0 items-start gap-2.5 pr-3">
                        <FiCalendar className="mt-0.5 h-5 w-5 shrink-0 text-cyan-500" />
                        <div>
                            <p className="text-xs font-extrabold text-slate-700">{experience || 0}+ năm</p>
                            <p className="mt-0.5 text-[10px] font-medium text-slate-500">Kinh nghiệm</p>
                        </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-2.5 pl-3">
                        <FiBookOpen className="mt-0.5 h-5 w-5 shrink-0 text-cyan-500" />
                        <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-slate-700">{education}</p>
                            <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                                {doctor?.degree ? "Trình độ chuyên môn" : "Bác sĩ chuyên khoa"}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onClick();
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-cyan-300 bg-white px-3 py-3 text-xs font-extrabold text-cyan-700 transition hover:bg-cyan-50"
                    >
                        <FiMessageCircle className="h-4 w-4" />
                        Chat tư vấn
                    </button>
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onBook();
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-teal-400 px-3 py-3 text-xs font-extrabold text-white shadow-[0_10px_22px_rgba(45,212,191,0.28)] transition hover:from-cyan-600 hover:to-teal-500"
                    >
                        <FiCalendar className="h-4 w-4" />
                        Đặt lịch khám
                    </button>
                </div>
            </div>
        </article>
    );
}

function SkeletonCard() {
    return (
        <div className="rounded-[26px] border border-cyan-100 bg-white p-4 shadow-[0_16px_45px_rgba(8,145,178,0.07)]">
            <div className="h-56 animate-pulse rounded-[18px] bg-cyan-50" />
            <div className="space-y-3 px-1 pb-1 pt-4">
                <div className="h-3 w-28 animate-pulse rounded bg-slate-100" />
                <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
                <div className="grid grid-cols-2 gap-3">
                    <div className="h-12 animate-pulse rounded-xl bg-cyan-50" />
                    <div className="h-12 animate-pulse rounded-xl bg-cyan-50" />
                </div>
            </div>
        </div>
    );
}

export default function PatientDoctors() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [q, setQ] = useState("");
    const [specialty, setSpecialty] = useState("");
    const [items, setItems] = useState([]);

    const safeItems = useMemo(() => {
        return Array.isArray(items) ? items : items?.data ?? items?.items ?? [];
    }, [items]);

    const filteredItems = useMemo(() => {
        const normalizedQuery = String(q || "").trim().toLowerCase();
        const selectedSpecialty = String(specialty || "").trim();

        return safeItems.filter((doctor) => {
            const name = String(doctor?.user?.fullName ?? doctor?.fullName ?? "").toLowerCase();
            const matchesName = normalizedQuery ? name.includes(normalizedQuery) : true;
            const doctorSpecialty = getDoctorSpecialtyName(doctor);
            const matchesSpecialty = selectedSpecialty
                ? String(doctorSpecialty || "") === selectedSpecialty
                : true;
            return matchesName && matchesSpecialty;
        });
    }, [safeItems, q, specialty]);

    const load = async (query) => {
        try {
            setLoading(true);
            setError("");
            const response = await getDoctors(query ? { q: query } : {});
            const list = response?.data ?? response?.items ?? response ?? [];
            setItems(Array.isArray(list) ? list : []);
        } catch (requestError) {
            setError(
                requestError?.response?.data?.message ||
                requestError?.message ||
                "Lỗi tải danh sách bác sĩ",
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load("");
    }, []);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <div>
                <h1 className="text-3xl font-extrabold text-slate-900">Danh sách bác sĩ</h1>
                <p className="mt-1 text-sm text-slate-500">Tìm kiếm và đặt lịch với bác sĩ phù hợp.</p>
            </div>

            <div className="overflow-hidden rounded-[32px] border border-cyan-100 bg-white shadow-[0_20px_70px_rgba(8,145,178,0.08)]">
                <div className="relative bg-gradient-to-r from-cyan-500 to-teal-400 px-6 py-8 text-white md:px-8">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(255,255,255,0.22),transparent_32%),radial-gradient(circle_at_82%_20%,rgba(255,255,255,0.16),transparent_28%)]" />
                    <div className="relative max-w-3xl">
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-50">
                            Đội ngũ chuyên gia
                        </p>
                        <p className="mt-3 text-sm font-medium leading-6 text-white/90">
                            Xem hồ sơ chuyên môn, kinh nghiệm và đặt lịch khám với bác sĩ phù hợp.
                        </p>
                    </div>
                </div>

                <div className="grid gap-3 p-5 md:grid-cols-[minmax(0,1fr)_220px]">
                    <div className="relative">
                        <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") load(q);
                            }}
                            placeholder="Tìm theo tên bác sĩ..."
                            className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm font-semibold text-slate-800 outline-none transition focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
                            disabled={loading}
                        />
                    </div>
                    <div className="relative">
                        <FiSliders className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <select
                            value={specialty}
                            onChange={(event) => setSpecialty(event.target.value)}
                            className="w-full appearance-none rounded-2xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm font-semibold text-slate-800 outline-none transition focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
                            disabled={loading}
                        >
                            <option value="">Tất cả khoa</option>
                            {DEFAULT_SPECIALTIES.map((item) => (
                                <option key={item.id} value={item.name}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                </div>
            ) : null}

            {loading ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <SkeletonCard key={index} />
                    ))}
                </div>
            ) : filteredItems.length === 0 ? (
                <div className="rounded-[28px] border border-slate-200 bg-white py-12 text-center text-sm font-semibold text-slate-500">
                    Không có bác sĩ phù hợp
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {filteredItems.map((doctor) => (
                        <DoctorCard
                            key={doctor.id}
                            doctor={doctor}
                            onClick={() => navigate(`/patient/doctors/${doctor.id}`)}
                            onBook={() => navigate(`/patient/appointments/new?doctorId=${doctor.id}`)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
