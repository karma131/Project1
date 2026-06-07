// src/pages/doctor/DoctorPatients.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import PatientTable from "../../components/doctor/PatientTable";
import EmptyState from "../../components/doctor/EmptyState";
import { getDoctorPatients } from "../../services/doctorApi";

function normalizeList(res) {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.items)) return res.items;
    return [];
}

export default function DoctorPatients() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);
    const [q, setQ] = useState("");

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                const res = await getDoctorPatients();
                const list = normalizeList(res);
                if (mounted) setRows(list);
            } catch (e) {
                console.error("getDoctorPatients error:", e);
                if (mounted) setRows([]);
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    const filtered = useMemo(() => {
        const keyword = q.trim().toLowerCase();
        if (!keyword) return rows;

        return rows.filter((p) => {
            const name = String(p.fullName || "").toLowerCase();
            const phone = String(p.phone || "").toLowerCase();
            const email = String(p.email || "").toLowerCase();
            return name.includes(keyword) || phone.includes(keyword) || email.includes(keyword);
        });
    }, [rows, q]);

    return (
        <div className="max-w-6xl mx-auto">
            {/* Title */}
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-slate-900">Bệnh nhân</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Danh sách bệnh nhân bác sĩ đang theo dõi.
                </p>
            </div>

            {/* Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
                {/* Filters */}
                <div className="px-6 pt-4">
                    <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
                        <div className="relative flex-1">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500"
                                placeholder="Tìm theo tên, email, SĐT..."
                            />
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="px-6 pb-5">
                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                        {loading ? (
                            <div className="py-10 text-center text-slate-400 text-sm">
                                Đang tải dữ liệu...
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="p-6">
                                <EmptyState
                                    title="Chưa có bệnh nhân"
                                    desc="Danh sách sẽ hiển thị khi có dữ liệu."
                                />
                            </div>
                        ) : (
                            <PatientTable
                                rows={filtered}
                                onOpen={(p) => navigate(`/doctor/patients/${p.id}`)}
                            />
                        )}
                    </div>

                    <p className="mt-2 text-xs text-slate-500 text-right">
                        Tổng: {filtered.length} bệnh nhân
                    </p>
                </div>
            </div>
        </div>
    );
}
