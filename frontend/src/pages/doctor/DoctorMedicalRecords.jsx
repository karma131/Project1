import React, { useEffect, useMemo, useState } from "react";
import EmptyState from "../../components/doctor/EmptyState";
import MedicalRecordForm from "../../components/doctor/MedicalRecordForm";
import { formatDateTime } from "../../utils/format";
import { getMedicalRecords, createMedicalRecord } from "../../services/doctorApi";
import MedicalRecordServices from "../../components/doctor/MedicalRecordServices";

const appointmentStatusLabel = (status) => {
    const s = String(status || "").toUpperCase();
    const map = {
        PENDING: "Chờ xác nhận",
        SCHEDULED: "Đã lên lịch",
        CONFIRMED: "Đã xác nhận",
        CHECKED_IN: "Đã tiếp nhận",
        "CHECKED-IN": "Đã tiếp nhận",
        COMPLETED: "Hoàn thành",
        NO_SHOW: "Không đến",
        CANCELLED: "Đã hủy",
        CANCELED: "Đã hủy",
        CANCELLED_BY_PATIENT: "Bệnh nhân hủy",
        CANCELLED_BY_DOCTOR: "Bác sĩ hủy",
    };
    return map[s] || s;
};

function InfoRow({ label, value }) {
    return (
        <div className="grid grid-cols-1 gap-1 py-2 md:grid-cols-3 md:gap-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {label}
            </div>
            <div className="whitespace-pre-wrap text-sm text-slate-900 md:col-span-2">
                {value || "—"}
            </div>
        </div>
    );
}

function ModalShell({ title, desc, open, onClose, children, footer }) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center"
            role="dialog"
            aria-modal="true"
        >
            <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
            <div className="relative z-10 w-[92vw] max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl">
                <div className="p-4">
                    <div className="text-base font-extrabold text-slate-900">{title}</div>
                    {desc ? <div className="mt-1 text-sm text-slate-500">{desc}</div> : null}
                </div>

                <div className="h-px bg-slate-100" />

                <div className="max-h-[70vh] overflow-auto bg-slate-50/40 p-4">{children}</div>

                {footer ? (
                    <>
                        <div className="h-px bg-slate-100" />
                        <div className="flex items-center justify-end gap-2 p-4">{footer}</div>
                    </>
                ) : null}
            </div>
        </div>
    );
}

export default function DoctorMedicalRecords() {
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);

    const [q, setQ] = useState("");

    // create modal
    const [openCreate, setOpenCreate] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // detail modal
    const [openDetail, setOpenDetail] = useState(false);
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                setLoading(true);
                const res = await getMedicalRecords();
                if (mounted) setRows(res?.items ?? []);
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    const onCreate = async (payload) => {
        try {
            setSubmitting(true);
            const created = await createMedicalRecord(payload);
            const record = created?.item ?? created?.data ?? created;
            setRows((prev) => [record, ...prev]);
            setOpenCreate(false);
        } finally {
            setSubmitting(false);
        }
    };

    const filtered = useMemo(() => {
        const keyword = q.trim().toLowerCase();
        if (!keyword) return rows;

        return rows.filter((r) => {
            const name = String(r?.patient?.user?.fullName || "").toLowerCase();
            const diagnosis = String(r?.diagnosis || "").toLowerCase();
            const note = String(r?.note || "").toLowerCase();
            return name.includes(keyword) || diagnosis.includes(keyword) || note.includes(keyword);
        });
    }, [rows, q]);

    const onOpenDetail = (record) => {
        setSelected(record);
        setOpenDetail(true);
    };

    return (
        <div className="mx-auto flex max-w-6xl flex-col gap-4">
            {/* Header (search replaces create button) */}
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                    <div className="text-3xl font-extrabold text-slate-900">Bệnh án</div>
                    <div className="mt-1 text-sm text-slate-500">Xem và quản lý các bệnh án.</div>
                </div>

                <div className="w-full md:w-[420px]">
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Tìm theo tên / chẩn đoán / ghi chú..."
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400
                                   focus:outline-none focus:ring-4 focus:ring-slate-200 focus:border-slate-300"
                    />
                </div>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                    Đang tải...
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <EmptyState
                        title={rows.length === 0 ? "Chưa có bệnh án" : "Không có kết quả"}
                        desc={
                            rows.length === 0
                                ? "Tạo bệnh án từ lịch hẹn hoặc màn hình bệnh nhân."
                                : "Thử đổi từ khóa tìm kiếm."
                        }
                    />
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                            <tr className="[&>th]:px-4 [&>th]:py-3 text-left">
                                <th className="w-[25%]">Ngày tạo</th>
                                <th className="w-[35%]">Bệnh nhân</th>
                                <th className="w-[40%]">Chuẩn đoán</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {filtered.map((r) => (
                                <tr
                                    key={r.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => onOpenDetail(r)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") onOpenDetail(r);
                                    }}
                                    className="cursor-pointer transition-colors hover:bg-slate-50/60"
                                >
                                    <td className="px-4 py-3 text-slate-700">
                                        {formatDateTime(r.createdAt)}
                                    </td>
                                    <td className="px-4 py-3 font-medium text-slate-900">
                                        {r?.patient?.user?.fullName || "—"}
                                    </td>
                                    <td className="px-4 py-3 text-slate-700">{r?.diagnosis || "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ModalShell
                open={openCreate}
                onClose={() => (submitting ? null : setOpenCreate(false))}
                title="Tạo bệnh án"
                footer={
                    <button
                        onClick={() => setOpenCreate(false)}
                        disabled={submitting}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold
                                   text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Hủy
                    </button>
                }
            >
                <MedicalRecordForm onSubmit={onCreate} submitting={submitting} />
            </ModalShell>

            {/* Detail modal */}
            <ModalShell
                open={openDetail}
                onClose={() => setOpenDetail(false)}
                title="Chi tiết bệnh án"
                desc={
                    selected?.patient?.user?.fullName
                        ? `Bệnh nhân: ${selected.patient.user.fullName}`
                        : ""
                }
                footer={
                    <button
                        onClick={() => setOpenDetail(false)}
                        className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold
                                   text-slate-700 transition hover:bg-slate-50"
                    >
                        Đóng
                    </button>
                }
            >
                {selected ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="text-sm font-extrabold text-slate-900">
                                    #{selected.id} • {selected?.diagnosis || "Bệnh án"}
                                </div>
                                <div className="mt-1 text-xs text-slate-500">
                                    Tạo lúc: {formatDateTime(selected.createdAt)}
                                </div>
                            </div>

                            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                                Record
                            </span>
                        </div>

                        <div className="mt-4 divide-y divide-slate-100">
                            <InfoRow label="Bệnh nhân" value={selected?.patient?.user?.fullName} />
                            <InfoRow label="Bác sĩ" value={selected?.doctor?.user?.fullName} />
                            <InfoRow label="Chuẩn đoán" value={selected?.diagnosis} />
                            <InfoRow label="Hướng điều trị" value={selected?.treatmentPlan} />
                            <InfoRow label="Ghi chú" value={selected?.note} />
                            <InfoRow
                                label="Ngày tái khám"
                                value={
                                    selected?.followupDate ? formatDateTime(selected.followupDate) : "—"
                                }
                            />

                            {Array.isArray(selected?.appointment) && selected.appointment.length > 0 ? (
                                <div className="py-2">
                                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Lịch hẹn liên quan
                                    </div>

                                    <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                                        <table className="min-w-full text-sm">
                                            <thead className="bg-slate-50 text-slate-500">
                                                <tr className="[&>th]:px-3 [&>th]:py-2.5 text-left">
                                                    <th className="w-[60%]">Thời gian</th>
                                                    <th className="w-[40%]">Trạng thái</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {selected.appointment.map((a) => (
                                                    <tr key={a.id}>
                                                        <td className="px-3 py-2.5 text-slate-700">
                                                            {formatDateTime(a.scheduledAt)}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-slate-700">
                                                            {appointmentStatusLabel(a.status)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <MedicalRecordServices medicalRecordId={selected.id} />
                    </div>
                ) : null}
            </ModalShell>
        </div>
    );
}
