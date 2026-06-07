import React, { useEffect, useMemo, useState } from "react";
import {
    FiCheck,
    FiGrid,
    FiHome,
    FiLayers,
    FiPlus,
    FiRefreshCw,
    FiSearch,
} from "react-icons/fi";
import {
    createBed,
    createDepartment,
    createRoom,
    createWard,
    getBeds,
    getDepartments,
    updateBed,
} from "../../services/hospitalApi";

const bedStatusLabels = {
    AVAILABLE: "Trống",
    OCCUPIED: "Đang dùng",
    CLEANING: "Cần vệ sinh",
    MAINTENANCE: "Bảo trì",
    RESERVED: "Giữ chỗ",
};

function statusClass(status) {
    if (status === "AVAILABLE") return "border-emerald-200 bg-emerald-50 text-emerald-700";
    if (status === "OCCUPIED") return "border-sky-200 bg-sky-50 text-sky-700";
    if (status === "CLEANING") return "border-amber-200 bg-amber-50 text-amber-700";
    if (status === "MAINTENANCE") return "border-rose-200 bg-rose-50 text-rose-700";
    return "border-slate-200 bg-slate-100 text-slate-600";
}

function Field({ label, children }) {
    return (
        <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600">{label}</span>
            {children}
        </label>
    );
}

const inputClass = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400";

export default function HospitalManagementPage() {
    const [loading, setLoading] = useState(true);
    const [departments, setDepartments] = useState([]);
    const [beds, setBeds] = useState([]);
    const [q, setQ] = useState("");
    const [departmentForm, setDepartmentForm] = useState({ name: "", description: "" });
    const [wardForm, setWardForm] = useState({ departmentId: "", name: "", floor: "" });
    const [roomForm, setRoomForm] = useState({ wardId: "", name: "", roomType: "" });
    const [bedForm, setBedForm] = useState({ roomId: "", code: "" });
    const [submitting, setSubmitting] = useState(false);

    const rooms = useMemo(
        () => departments.flatMap((d) => (d.wards || []).flatMap((w) => (w.rooms || []).map((r) => ({ ...r, ward: w, department: d })))),
        [departments],
    );

    const wards = useMemo(
        () => departments.flatMap((d) => (d.wards || []).map((w) => ({ ...w, department: d }))),
        [departments],
    );

    const filteredDepartments = useMemo(() => {
        const keyword = q.trim().toLowerCase();
        if (!keyword) return departments;
        return departments.filter((item) => item.name?.toLowerCase().includes(keyword));
    }, [departments, q]);

    const stats = useMemo(() => {
        const totalBeds = beds.length;
        const available = beds.filter((b) => b.status === "AVAILABLE").length;
        const occupied = beds.filter((b) => b.status === "OCCUPIED").length;
        return { totalBeds, available, occupied, departments: departments.length };
    }, [beds, departments]);

    const load = async () => {
        try {
            setLoading(true);
            const [departmentItems, bedItems] = await Promise.all([getDepartments(), getBeds()]);
            setDepartments(departmentItems);
            setBeds(bedItems);
        } catch (err) {
            console.error("load hospital management error:", err);
            alert("Không tải được dữ liệu bệnh viện");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const submitDepartment = async () => {
        if (!departmentForm.name.trim()) return;
        try {
            setSubmitting(true);
            await createDepartment({
                name: departmentForm.name.trim(),
                description: departmentForm.description.trim() || null,
            });
            setDepartmentForm({ name: "", description: "" });
            await load();
        } finally {
            setSubmitting(false);
        }
    };

    const submitWard = async () => {
        if (!wardForm.departmentId || !wardForm.name.trim()) return;
        try {
            setSubmitting(true);
            await createWard({
                departmentId: Number(wardForm.departmentId),
                name: wardForm.name.trim(),
                floor: wardForm.floor.trim() || null,
            });
            setWardForm({ departmentId: "", name: "", floor: "" });
            await load();
        } finally {
            setSubmitting(false);
        }
    };

    const submitRoom = async () => {
        if (!roomForm.wardId || !roomForm.name.trim()) return;
        try {
            setSubmitting(true);
            await createRoom({
                wardId: Number(roomForm.wardId),
                name: roomForm.name.trim(),
                roomType: roomForm.roomType.trim() || null,
            });
            setRoomForm({ wardId: "", name: "", roomType: "" });
            await load();
        } finally {
            setSubmitting(false);
        }
    };

    const submitBed = async () => {
        if (!bedForm.roomId || !bedForm.code.trim()) return;
        try {
            setSubmitting(true);
            await createBed({
                roomId: Number(bedForm.roomId),
                code: bedForm.code.trim(),
            });
            setBedForm({ roomId: "", code: "" });
            await load();
        } finally {
            setSubmitting(false);
        }
    };

    const markBedAvailable = async (bed) => {
        await updateBed(bed.id, { status: "AVAILABLE" });
        await load();
    };

    return (
        <div className="mx-auto max-w-6xl space-y-4">
            <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">Khoa phòng và giường bệnh</h1>
                </div>
                <button
                    onClick={load}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <FiRefreshCw />
                    Làm mới
                </button>
            </div>

            <div className="grid gap-3 md:grid-cols-4">
                <Stat icon={FiLayers} label="Khoa" value={stats.departments} />
                <Stat icon={FiHome} label="Tổng giường" value={stats.totalBeds} />
                <Stat icon={FiCheck} label="Giường trống" value={stats.available} />
                <Stat icon={FiGrid} label="Đang sử dụng" value={stats.occupied} />
            </div>

            <section className="grid gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h2 className="font-semibold text-slate-950">Thêm khoa</h2>
                    <div className="mt-3 space-y-3">
                        <Field label="Tên khoa">
                            <input className={inputClass} value={departmentForm.name} onChange={(e) => setDepartmentForm((p) => ({ ...p, name: e.target.value }))} />
                        </Field>
                        <Field label="Mô tả">
                            <textarea className={inputClass} rows={3} value={departmentForm.description} onChange={(e) => setDepartmentForm((p) => ({ ...p, description: e.target.value }))} />
                        </Field>
                        <SubmitButton disabled={submitting || !departmentForm.name.trim()} onClick={submitDepartment}>Thêm khoa</SubmitButton>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h2 className="font-semibold text-slate-950">Thêm khu điều trị</h2>
                    <div className="mt-3 space-y-3">
                        <Field label="Khoa">
                            <select className={inputClass} value={wardForm.departmentId} onChange={(e) => setWardForm((p) => ({ ...p, departmentId: e.target.value }))}>
                                <option value="">Chọn khoa</option>
                                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                        </Field>
                        <Field label="Tên khu">
                            <input className={inputClass} value={wardForm.name} onChange={(e) => setWardForm((p) => ({ ...p, name: e.target.value }))} />
                        </Field>
                        <Field label="Tầng">
                            <input className={inputClass} value={wardForm.floor} onChange={(e) => setWardForm((p) => ({ ...p, floor: e.target.value }))} />
                        </Field>
                        <SubmitButton disabled={submitting || !wardForm.departmentId || !wardForm.name.trim()} onClick={submitWard}>Thêm khu</SubmitButton>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h2 className="font-semibold text-slate-950">Thêm phòng</h2>
                    <div className="mt-3 space-y-3">
                        <Field label="Khu điều trị">
                            <select className={inputClass} value={roomForm.wardId} onChange={(e) => setRoomForm((p) => ({ ...p, wardId: e.target.value }))}>
                                <option value="">Chọn khu</option>
                                {wards.map((w) => <option key={w.id} value={w.id}>{w.department?.name} - {w.name}</option>)}
                            </select>
                        </Field>
                        <Field label="Tên phòng">
                            <input className={inputClass} value={roomForm.name} onChange={(e) => setRoomForm((p) => ({ ...p, name: e.target.value }))} />
                        </Field>
                        <Field label="Loại phòng">
                            <input className={inputClass} value={roomForm.roomType} onChange={(e) => setRoomForm((p) => ({ ...p, roomType: e.target.value }))} />
                        </Field>
                        <SubmitButton disabled={submitting || !roomForm.wardId || !roomForm.name.trim()} onClick={submitRoom}>Thêm phòng</SubmitButton>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h2 className="font-semibold text-slate-950">Thêm giường</h2>
                    <div className="mt-3 space-y-3">
                        <Field label="Phòng">
                            <select className={inputClass} value={bedForm.roomId} onChange={(e) => setBedForm((p) => ({ ...p, roomId: e.target.value }))}>
                                <option value="">Chọn phòng</option>
                                {rooms.map((r) => <option key={r.id} value={r.id}>{r.department?.name} - {r.ward?.name} - {r.name}</option>)}
                            </select>
                        </Field>
                        <Field label="Mã giường">
                            <input className={inputClass} value={bedForm.code} onChange={(e) => setBedForm((p) => ({ ...p, code: e.target.value }))} />
                        </Field>
                        <SubmitButton disabled={submitting || !bedForm.roomId || !bedForm.code.trim()} onClick={submitBed}>Thêm giường</SubmitButton>
                    </div>
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
                    <h2 className="font-semibold text-slate-950">Cấu trúc khoa phòng</h2>
                    <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400 md:w-72" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm khoa..." />
                    </div>
                </div>

                <div className="p-4">
                    {loading ? (
                        <p className="py-8 text-center text-sm text-slate-500">Đang tải dữ liệu...</p>
                    ) : filteredDepartments.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500">Chưa có khoa phòng.</p>
                    ) : (
                        <div className="space-y-4">
                            {filteredDepartments.map((department) => (
                                <div key={department.id} className="rounded-xl border border-slate-200 p-4">
                                    <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                                        <div>
                                            <p className="font-semibold text-slate-950">{department.name}</p>
                                            <p className="text-sm text-slate-500">{department.description || "Chưa có mô tả"}</p>
                                        </div>
                                        <p className="text-xs text-slate-500">{department.wards?.length || 0} khu điều trị</p>
                                    </div>
                                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                                        {(department.wards || []).map((ward) => (
                                            <div key={ward.id} className="rounded-lg bg-slate-50 p-3">
                                                <p className="text-sm font-semibold text-slate-900">{ward.name}{ward.floor ? ` - ${ward.floor}` : ""}</p>
                                                <div className="mt-2 space-y-2">
                                                    {(ward.rooms || []).map((room) => (
                                                        <div key={room.id} className="rounded-lg border border-slate-200 bg-white p-3">
                                                            <div className="flex items-center justify-between gap-3">
                                                                <p className="text-sm font-medium text-slate-900">{room.name}</p>
                                                                <span className="text-xs text-slate-500">{room.beds?.length || 0} giường</span>
                                                            </div>
                                                            <div className="mt-2 flex flex-wrap gap-2">
                                                                {(room.beds || []).map((bed) => (
                                                                    <span key={bed.id} className={`rounded-full border px-2 py-1 text-xs font-semibold ${statusClass(bed.status)}`}>
                                                                        {bed.code} · {bedStatusLabels[bed.status] || bed.status}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="font-semibold text-slate-950">Danh sách giường</h2>
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Giường</th>
                                <th className="px-4 py-3">Vị trí</th>
                                <th className="px-4 py-3">Trạng thái</th>
                                <th className="px-4 py-3 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {beds.map((bed) => (
                                <tr key={bed.id}>
                                    <td className="px-4 py-3 font-semibold text-slate-950">{bed.code}</td>
                                    <td className="px-4 py-3 text-slate-600">
                                        {bed.room?.ward?.department?.name || "-"} / {bed.room?.ward?.name || "-"} / {bed.room?.name || "-"}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(bed.status)}`}>{bedStatusLabels[bed.status] || bed.status}</span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {bed.status === "CLEANING" || bed.status === "MAINTENANCE" ? (
                                            <button onClick={() => markBedAvailable(bed)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                                Chuyển trống
                                            </button>
                                        ) : (
                                            <span className="text-xs text-slate-400">-</span>
                                        )}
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

function Stat({ icon: Icon, label, value }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="mt-1 text-2xl font-semibold text-slate-950">{value}</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                    <Icon />
                </div>
            </div>
        </div>
    );
}

function SubmitButton({ children, disabled, onClick }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
            <FiPlus />
            {children}
        </button>
    );
}
