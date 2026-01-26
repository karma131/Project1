import React, { useEffect, useState } from "react";
import { FiCalendar, FiCheckCircle, FiActivity, FiClock } from "react-icons/fi";
import { getMyPatientSummary } from "../../services/patientApi";

function StatCard({ label, value, hint, icon: Icon, accent = "sky" }) {
    const accentMap = {
        sky: "from-sky-500/10 to-sky-500/0 ring-sky-500/10",
        emerald: "from-emerald-500/10 to-emerald-500/0 ring-emerald-500/10",
        amber: "from-amber-500/10 to-amber-500/0 ring-amber-500/10",
        violet: "from-violet-500/10 to-violet-500/0 ring-violet-500/10",
        slate: "from-slate-500/10 to-slate-500/0 ring-slate-500/10",
    };
    const cls = accentMap[accent] || accentMap.sky;

    return (
        <div className={`rounded-2xl bg-gradient-to-b ${cls} ring-1 p-4`}>
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 text-xl font-extrabold text-slate-900">
                        {value}
                    </p>
                    {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
                </div>
                <div className="h-10 w-10 rounded-2xl bg-white/80 border border-slate-200 flex items-center justify-center shadow-sm">
                    <Icon className="text-slate-700" />
                </div>
            </div>
        </div>
    );
}

export default function PatientDashboard() {
    const [loading, setLoading] = useState(true);
    const [summary, setSummary] = useState({
        upcomingCount: 0,
        completedCount: 0,
    });

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                const res = await getMyPatientSummary();
                if (!mounted) return;

                setSummary({
                    upcomingCount: res?.upcomingCount ?? 0,
                    completedCount: res?.completedCount ?? 0,
                });
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    const upcomingValue = loading ? "..." : summary.upcomingCount;
    const completedValue = loading ? "..." : summary.completedCount;

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-6">
            <div className="rounded-[28px] border border-slate-200 shadow-sm overflow-hidden bg-white">
                <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-sky-50 via-white to-violet-50 pointer-events-none" />
                    <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-sky-200/40 blur-2xl pointer-events-none" />
                    <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-violet-200/30 blur-2xl pointer-events-none" />

                    <div className="relative p-5 md:p-6">
                        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                            <div>
                                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
                                    Dashboard
                                </h1>
                                <p className="mt-1 text-sm text-slate-600">
                                    Tổng quan dành cho bệnh nhân
                                </p>
                            </div>

                            <div className="inline-flex items-center gap-2 rounded-full bg-white/70 text-slate-700 border border-slate-200 px-3 py-2 shadow-sm">
                                <FiActivity className="text-slate-400" />
                                <span className="text-xs font-semibold">
                                    Cập nhật theo dữ liệu hệ thống
                                </span>
                            </div>
                        </div>
                        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <StatCard
                                label="Lịch hẹn sắp tới"
                                value={upcomingValue}
                                hint="ĐANG CHỜ/ĐÃ XÁC NHẬN"
                                icon={FiClock}
                                accent="sky"
                            />
                            <StatCard
                                label="Đã hoàn thành"
                                value={completedValue}
                                hint="HOÀN THÀNH"
                                icon={FiCheckCircle}
                                accent="emerald"
                            />
                            <StatCard
                                label="Nhắc lịch"
                                value="—"
                                // hint="Sắp bổ sung"
                                icon={FiCalendar}
                                accent="amber"
                            />
                            <StatCard
                                label="Hoạt động"
                                value="—"
                                // hint="Sắp bổ sung"
                                icon={FiActivity}
                                accent="violet"
                            />
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
}
