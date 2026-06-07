import React, { useEffect, useMemo, useState } from "react";
import { FiLogOut, FiPlus, FiRefreshCw, FiUserPlus } from "react-icons/fi";
import {
    assignAdmissionBed,
    createAdmission,
    dischargeAdmission,
    getAdmissions,
    getBeds,
    getDepartments,
} from "../../services/hospitalApi";
import { promptAction } from "../../utils/uiFeedback";

const statusLabels = {
    REQUESTED: "Chờ nhận giường",
    ADMITTED: "Đang điều trị",
    TRANSFERRED: "Chuyển khoa",
    DISCHARGED: "Đã xuất viện",
    CANCELLED: "Đã hủy",
};

function statusClass(status) {
    if (status === "ADMITTED") return "border-sky-200 bg-sky-50 text-sky-700";
    if (status === "REQUESTED") return "border-amber-200 bg-amber-50 text-amber-700";
    if (status === "DISCHARGED") return "border-emerald-200 bg-emerald-50 text-emerald-700";
    return "border-slate-200 bg-slate-100 text-slate-600";
}

const inputClass = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400";

export default function AdmissionsPage() {
    const [loading, setLoading] = useState(true);
    const [admissions, setAdmissions] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [beds, setBeds] = useState([]);
    const [status, setStatus] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        patientProfileId: "",
        doctorId: "",
        departmentId: "",
        bedId: "",
        reason: "",
    });

    const availableBeds = useMemo(() => beds.filter((bed) => ["AVAILABLE", "RESERVED"].includes(bed.status)), [beds]);

    const stats = useMemo(() => {
        return {
            requested: admissions.filter((item) => item.status === "REQUESTED").length,
            admitted: admissions.filter((item) => item.status === "ADMITTED").length,
            discharged: admissions.filter((item) => item.status === "DISCHARGED").length,
        };
    }, [admissions]);

    const load = async () => {
        try {
            setLoading(true);
            const [admissionItems, departmentItems, bedItems] = await Promise.all([
                getAdmissions(status ? { status } : {}),
                getDepartments(),
                getBeds(),
            ]);
            setAdmissions(admissionItems);
            setDepartments(departmentItems);
            setBeds(bedItems);
        } catch (err) {
            console.error("load admissions error:", err);
            alert("Không tải được danh sách nhập viện");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status]);

    const submitAdmission = async () => {
        if (!form.patientProfileId) return;
        try {
            setSubmitting(true);
            await createAdmission({
                patientProfileId: Number(form.patientProfileId),
                doctorId: form.doctorId ? Number(form.doctorId) : undefined,
                departmentId: form.departmentId ? Number(form.departmentId) : undefined,
                bedId: form.bedId ? Number(form.bedId) : undefined,
                reason: form.reason.trim() || null,
            });
            setForm({ patientProfileId: "", doctorId: "", departmentId: "", bedId: "", reason: "" });
            await load();
        } catch (err) {
            console.error("create admission error:", err);
            alert(err?.response?.data?.message || "Không tạo được hồ sơ nhập viện");
        } finally {
            setSubmitting(false);
        }
    };

    const assignBed = async (admissionId, bedId) => {
        if (!bedId) return;
        try {
            await assignAdmissionBed(admissionId, Number(bedId));
            await load();
        } catch (err) {
            alert(err?.response?.data?.message || "Không phân được giường");
        }
    };

    const discharge = async (admission) => {
        const summary = await promptAction({
            title: "Xác nhận xuất viện",
            message: "Nhập tóm tắt tình trạng và hướng dẫn sau xuất viện.",
            label: "Tóm tắt xuất viện",
            placeholder: "Tình trạng bệnh nhân, thuốc và lịch tái khám...",
            defaultValue: admission.dischargeSummary || "",
            confirmText: "Xuất viện",
            required: true,
        });
        if (summary == null) return;
        try {
            await dischargeAdmission(admission.id, summary);
            await load();
        } catch (err) {
            alert(err?.response?.data?.message || "Không xuất viện được");
        }
    };

    return (
        <div className="mx-auto max-w-6xl space-y-4">
            <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">Nhập viện / xuất viện</h1>
                </div>
                <button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    <FiRefreshCw />
                    Làm mới
                </button>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
                <Stat label="Chờ nhận giường" value={stats.requested} />
                <Stat label="Đang điều trị" value={stats.admitted} />
                <Stat label="Đã xuất viện" value={stats.discharged} />
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2 font-semibold text-slate-950">
                    <FiUserPlus />
                    Tạo hồ sơ nhập viện
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-5">
                    <Field label="Mã hồ sơ bệnh nhân">
                        <input className={inputClass} value={form.patientProfileId} onChange={(e) => setForm((p) => ({ ...p, patientProfileId: e.target.value }))} inputMode="numeric" />
                    </Field>
                    <Field label="Mã bác sĩ">
                        <input className={inputClass} value={form.doctorId} onChange={(e) => setForm((p) => ({ ...p, doctorId: e.target.value }))} inputMode="numeric" />
                    </Field>
                    <Field label="Khoa">
                        <select className={inputClass} value={form.departmentId} onChange={(e) => setForm((p) => ({ ...p, departmentId: e.target.value }))}>
                            <option value="">Chọn khoa</option>
                            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </Field>
                    <Field label="Giường">
                        <select className={inputClass} value={form.bedId} onChange={(e) => setForm((p) => ({ ...p, bedId: e.target.value }))}>
                            <option value="">Chờ phân giường</option>
                            {availableBeds.map((bed) => (
                                <option key={bed.id} value={bed.id}>
                                    {bed.room?.ward?.department?.name || "-"} / {bed.room?.name || "-"} / {bed.code}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Lý do">
                        <input className={inputClass} value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} />
                    </Field>
                </div>
                <div className="mt-4 flex justify-end">
                    <button
                        onClick={submitAdmission}
                        disabled={submitting || !form.patientProfileId}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                        <FiPlus />
                        Tạo nhập viện
                    </button>
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
                    <h2 className="font-semibold text-slate-950">Danh sách hồ sơ</h2>
                    <select className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400" value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">Tất cả trạng thái</option>
                        {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Bệnh nhân</th>
                                <th className="px-4 py-3">Khoa / giường</th>
                                <th className="px-4 py-3">Bác sĩ</th>
                                <th className="px-4 py-3">Trạng thái</th>
                                <th className="px-4 py-3">Thời gian</th>
                                <th className="px-4 py-3 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Đang tải dữ liệu...</td></tr>
                            ) : admissions.length === 0 ? (
                                <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Chưa có hồ sơ nhập viện.</td></tr>
                            ) : admissions.map((admission) => (
                                <tr key={admission.id} className="align-top hover:bg-slate-50">
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-slate-950">{admission.patient?.user?.fullName || `#${admission.patientProfileId}`}</p>
                                        <p className="text-xs text-slate-500">ID hồ sơ: {admission.patientProfileId}</p>
                                        {admission.reason ? <p className="mt-1 text-xs text-slate-500">Lý do: {admission.reason}</p> : null}
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">
                                        <p>{admission.department?.name || admission.bed?.room?.ward?.department?.name || "-"}</p>
                                        <p className="text-xs text-slate-500">
                                            {admission.bed ? `${admission.bed.room?.ward?.name || "-"} / ${admission.bed.room?.name || "-"} / ${admission.bed.code}` : "Chưa phân giường"}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">{admission.doctor?.user?.fullName || "-"}</td>
                                    <td className="px-4 py-3">
                                        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(admission.status)}`}>
                                            {statusLabels[admission.status] || admission.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-500">
                                        <p>Nhập: {formatDateTime(admission.admittedAt || admission.createdAt)}</p>
                                        {admission.dischargedAt ? <p>Xuất: {formatDateTime(admission.dischargedAt)}</p> : null}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="flex flex-col items-end gap-2">
                                            {admission.status === "REQUESTED" ? (
                                                <select className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs" defaultValue="" onChange={(e) => assignBed(admission.id, e.target.value)}>
                                                    <option value="">Phân giường</option>
                                                    {availableBeds.map((bed) => (
                                                        <option key={bed.id} value={bed.id}>
                                                            {bed.room?.name || "-"} / {bed.code}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : null}
                                            {admission.status === "ADMITTED" ? (
                                                <button onClick={() => discharge(admission)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                                    <FiLogOut />
                                                    Xuất viện
                                                </button>
                                            ) : <span className="text-xs text-slate-400">-</span>}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

function Field({ label, children }) {
    return (
        <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">{label}</span>
            {children}
        </label>
    );
}

function Stat({ label, value }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
    );
}

function formatDateTime(value) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}
