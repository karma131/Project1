// src/pages/patient/PatientDoctors.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
    const s = String(name).trim();
    if (!s) return "DR";
    const parts = s.split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0]?.toUpperCase()).join("");
}

function getDoctorImageById(id) {
    return DOCTOR_IMAGES[Number(id)] || null;
}

function getDoctorSpecialtyName(doctor) {
    return (
        doctor?.specialty?.name ??
        doctor?.specialty ??
        doctor?.specialtyName ??
        ""
    );
}

function SpecialtyText({ doctor }) {
    const specialty = getDoctorSpecialtyName(doctor) || "Chưa rõ";
    return <span>{specialty}</span>;
}

function DoctorCard({ doctor, onClick }) {
    const fullName = doctor?.user?.fullName ?? doctor?.fullName ?? "Bác sĩ";
    const avatarUrl =
        doctor?.avatarUrl ??
        doctor?.user?.avatarUrl ??
        doctor?.photoUrl ??
        getDoctorImageById(doctor?.id);

    const available = doctor?.isAvailable ?? true;

    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                "group w-full text-left rounded-2xl border border-slate-200 bg-white overflow-hidden",
                "transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]",
                "focus:outline-none focus:ring-4 focus:ring-slate-200",
            ].join(" ")}
        >
            {/* Image */}
            <div className="relative bg-slate-50">
                <div className="aspect-[4/3] w-full overflow-hidden">
                    {avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={fullName}
                            className="h-full w-full object-cover object-[50%_20%] transition-transform duration-300 group-hover:scale-[1.03]"
                            loading="lazy"
                        />
                    ) : (
                        <div className="h-full w-full grid place-items-center bg-gradient-to-br from-slate-100 to-slate-50">
                            <div className="h-16 w-16 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
                                <span className="text-lg font-extrabold text-slate-700">
                                    {initials(fullName)}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/70 via-transparent to-transparent" />
            </div>

            {/* Content */}
            <div className="p-4">
                <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="inline-flex items-center gap-2 text-emerald-700">
                        <span
                            className={[
                                "h-2 w-2 rounded-full",
                                available ? "bg-emerald-500" : "bg-slate-400",
                            ].join(" ")}
                        />
                        {available ? "Online" : "Offline"}
                    </span>

                    {doctor?.avgRating != null ? (
                        <span className="ml-auto text-slate-500">
                            ⭐ {Number(doctor.avgRating || 0).toFixed(1)}
                            {doctor?.ratingCount ? ` (${doctor.ratingCount})` : ""}
                        </span>
                    ) : null}
                </div>

                <div className="mt-2 text-base font-extrabold text-slate-900 line-clamp-1">
                    {formatDoctorNameWithDegree(doctor)}
                </div>

                <div className="mt-1 text-sm text-slate-600">
                    <SpecialtyText doctor={doctor} />
                </div>

                <div className="mt-4 flex items-center gap-2">
                    <span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 group-hover:bg-slate-50">
                        Xem hồ sơ
                    </span>
                    <span className="inline-flex items-center rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white group-hover:bg-slate-800">
                        Đặt lịch
                    </span>
                </div>
            </div>
        </button>
    );
}

function SkeletonCard() {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden animate-pulse">
            <div className="aspect-[4/3] bg-slate-100" />
            <div className="p-4">
                <div className="h-3 w-24 bg-slate-100 rounded" />
                <div className="mt-3 h-4 w-2/3 bg-slate-100 rounded" />
                <div className="mt-2 h-3 w-1/2 bg-slate-100 rounded" />
                <div className="mt-2 h-3 w-1/3 bg-slate-100 rounded" />
                <div className="mt-4 flex gap-2">
                    <div className="h-9 w-24 bg-slate-100 rounded-xl" />
                    <div className="h-9 w-24 bg-slate-200 rounded-xl" />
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
        const qq = String(q || "").trim().toLowerCase();
        const spec = String(specialty || "").trim();

        return safeItems.filter((d) => {
            const name = String(d?.user?.fullName ?? d?.fullName ?? "").toLowerCase();
            const matchName = qq ? name.includes(qq) : true;

            const dSpec = getDoctorSpecialtyName(d);
            const matchSpecialty = spec ? String(dSpec || "") === spec : true;

            return matchName && matchSpecialty;
        });
    }, [safeItems, q, specialty]);

    const load = async (query) => {
        try {
            setLoading(true);
            setError("");

            const res = await getDoctors(query ? { q: query } : {});
            const list = res?.data ?? res?.items ?? res ?? [];

            setItems(Array.isArray(list) ? list : []);
        } catch (e) {
            setError(e?.response?.data?.message || e?.message || "Lỗi tải danh sách bác sĩ");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load("");
    }, []);

    const onSearch = () => {
        load(q);
    };

    const onClearFilter = () => {
        setQ("");
        setSpecialty("");
        load("");
    };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="text-2xl font-semibold text-slate-800">
                            Danh sách bác sĩ
                        </p>
                        <p className="text-sm text-slate-500">
                            Tìm kiếm và lọc bác sĩ theo chuyên khoa.
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
                        <select
                            value={specialty}
                            onChange={(e) => setSpecialty(e.target.value)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
                            disabled={loading}
                        >
                            <option value="">Tất cả khoa</option>
                            {DEFAULT_SPECIALTIES.map((s) => (
                                <option key={s.id} value={s.name}>
                                    {s.name}
                                </option>
                            ))}
                        </select>

                        <input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") onSearch();
                            }}
                            placeholder="Tìm theo tên bác sĩ..."
                            className="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-300 focus:ring-4 focus:ring-slate-200"
                            disabled={loading}
                        />

                        {/* <button
                            onClick={onSearch}
                            disabled={loading}
                            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                            Tìm
                        </button> */}

                        {/* <button
                            onClick={onClearFilter}
                            disabled={loading}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        >
                            Reset
                        </button> */}
                    </div>
                </div>
            </div>

            {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                {loading ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <SkeletonCard key={i} />
                        ))}
                    </div>
                ) : filteredItems.length === 0 ? (
                    <div className="py-10 text-center">
                        <div className="text-sm text-slate-500">
                            Không có bác sĩ phù hợp
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredItems.map((d) => (
                            <DoctorCard
                                key={d.id}
                                doctor={d}
                                onClick={() => navigate(`/patient/doctors/${d.id}`)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
