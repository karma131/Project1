// src/pages/admin/AdminServices.jsx
import React, { useEffect, useMemo, useState } from "react";
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiX, FiCheck, FiDollarSign, FiFileText } from "react-icons/fi";
import api from "../../services/api";
import { confirmAction } from "../../utils/uiFeedback";

function cx(...classes) {
    return classes.filter(Boolean).join(" ");
}

function moneyVN(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return "-";
    return n.toLocaleString("vi-VN");
}

function parseNumber(value) {
    if (value == null) return null;
    const s = String(value).trim();
    if (!s) return null;
    const n = Number(s);
    if (Number.isNaN(n)) return null;
    return n;
}

async function listServicesApi(keyword) {
    const res = await api.get("/services", { params: { keyword: keyword || "" } });
    // backend: ok(res, { items })
    return res.data?.data?.items ?? res.data?.items ?? [];
}

async function createServiceApi(payload) {
    const res = await api.post("/services", payload);
    return res.data?.data?.service ?? res.data?.service ?? res.data?.data ?? res.data;
}

async function updateServiceApi(id, payload) {
    const res = await api.patch(`/services/${id}`, payload);
    return res.data?.data?.service ?? res.data?.service ?? res.data?.data ?? res.data;
}

async function deleteServiceApi(id) {
    const res = await api.delete(`/services/${id}`);
    return res.data;
}

function Modal({ open, title, children, onClose }) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/30" onClick={onClose} />
            <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
                    <div className="min-w-0">
                        <div className="truncate text-base font-extrabold text-slate-900">{title}</div>
                    </div>
                    <button
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
                        aria-label="Đóng"
                        title="Đóng"
                    >
                        <FiX />
                    </button>
                </div>
                <div className="p-4">{children}</div>
            </div>
        </div>
    );
}

export default function AdminServices() {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);

    const [q, setQ] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [mode, setMode] = useState("create"); // create | edit
    const [editing, setEditing] = useState(null);

    const [form, setForm] = useState({
        name: "",
        price: "",
        description: "",
        // specialtyId: "",
        isActive: true,
    });

    const [submitting, setSubmitting] = useState(false);

    const fetchList = async (keyword = "") => {
        try {
            setLoading(true);
            const list = await listServicesApi(keyword);
            setItems(Array.isArray(list) ? list : []);
        } catch (e) {
            console.error("list services error:", e);
            setItems([]);
            alert("Không tải được danh sách dịch vụ");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchList("");
    }, []);

    const filtered = useMemo(() => {
        const keyword = String(q || "").trim().toLowerCase();
        if (!keyword) return items;
        return items.filter((x) => String(x?.name || "").toLowerCase().includes(keyword));
    }, [items, q]);

    const openCreate = () => {
        setMode("create");
        setEditing(null);
        setForm({
            name: "",
            price: "",
            description: "",
            // specialtyId: "",
            isActive: true,
        });
        setModalOpen(true);
    };

    const openEdit = (svc) => {
        setMode("edit");
        setEditing(svc);
        setForm({
            name: svc?.name ?? "",
            price: svc?.price != null ? String(svc.price) : "",
            description: svc?.description ?? "",
            // specialtyId: svc?.specialtyId != null ? String(svc.specialtyId) : "",
            isActive: svc?.isActive ?? true,
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        if (submitting) return;
        setModalOpen(false);
    };

    const onChange = (k) => (e) => {
        const v = e?.target?.value;
        setForm((p) => ({ ...p, [k]: v }));
    };

    const canSubmit = useMemo(() => {
        const nameOk = String(form.name || "").trim().length > 0;
        const priceOk = parseNumber(form.price) != null && parseNumber(form.price) >= 0;
        return nameOk && priceOk;
    }, [form.name, form.price]);

    const submit = async () => {
        try {
            if (!canSubmit) return;

            setSubmitting(true);

            const payload = {
                name: String(form.name || "").trim(),
                price: parseNumber(form.price),
                description: String(form.description || "").trim() || null,
                // specialtyId: form.specialtyId ? Number(form.specialtyId) : null,
                isActive: true, // admin create/update: mặc định active
            };

            if (mode === "create") {
                await createServiceApi(payload);
            } else {
                if (!editing?.id) return;
                // PATCH: chỉ gửi field có ý nghĩa
                await updateServiceApi(editing.id, {
                    name: payload.name,
                    price: payload.price,
                    description: payload.description,
                    // specialtyId: payload.specialtyId,
                });
            }

            setModalOpen(false);
            await fetchList(q.trim());
            alert(mode === "create" ? "Đã thêm dịch vụ" : "Đã cập nhật dịch vụ");
        } catch (e) {
            console.error("submit service error:", e);
            alert("Thao tác thất bại");
        } finally {
            setSubmitting(false);
        }
    };

    const onDelete = async (svc) => {
        try {
            const ok = await confirmAction({
                title: "Ngưng hoạt động dịch vụ",
                message: `Dịch vụ "${svc?.name || ""}" sẽ không còn được sử dụng cho lượt khám mới.`,
                confirmText: "Ngưng hoạt động",
            });
            if (!ok) return;

            await deleteServiceApi(svc.id);
            await fetchList(q.trim());
            alert("Đã xoá dịch vụ");
        } catch (e) {
            console.error("delete service error:", e);
            alert("Xoá thất bại");
        }
    };

    return (
        <div className="mx-auto max-w-6xl space-y-4">
            <div className="mb-6">
                    <div className="text-3xl font-extrabold text-slate-900">Quản lý dịch vụ</div>
                    {/* <div className="mt-1 text-sm text-slate-500">
                        Danh sách hóa đơn theo bệnh án (MedicalRecord). Không phải danh sách Payment.
                    </div> */}
                </div>
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-200 p-5 md:flex-row md:items-center md:justify-between">
                    <div>
                        {/* <div className="text-lg font-extrabold text-slate-900">Dịch vụ</div> */}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="relative">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") fetchList(e.currentTarget.value.trim());
                                }}
                                placeholder="Tìm theo tên dịch vụ..."
                                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                            />
                        </div>

                        <button
                            onClick={openCreate}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                            <FiPlus />
                            Thêm dịch vụ
                        </button>
                    </div>
                </div>

                <div className="p-5">
                    <div className="overflow-hidden rounded-2xl border border-slate-200">
                        <div className="grid grid-cols-12 bg-slate-50 px-4 py-3 text-xs font-bold uppercase text-slate-600">
                            <div className="col-span-6">Tên dịch vụ</div>
                            <div className="col-span-3 text-right">Giá</div>
                            <div className="col-span-3 text-right">Thao tác</div>
                        </div>

                        {loading ? (
                            <div className="py-10 text-center text-sm text-slate-400">
                                Đang tải dữ liệu...
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className="py-10 text-center text-sm text-slate-400">
                                Không có dịch vụ.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-200">
                                {filtered.map((svc) => (
                                    <div
                                        key={svc.id}
                                        className="grid grid-cols-12 items-center px-4 py-3"
                                    >
                                        <div className="col-span-6 min-w-0">
                                            <div className="truncate text-sm font-semibold text-slate-900">
                                                {svc.name}
                                            </div>
                                            {svc.description ? (
                                                <div className="mt-0.5 truncate text-xs text-slate-500">
                                                    <FiFileText className="mr-1 inline-block -translate-y-[1px]" />
                                                    {svc.description}
                                                </div>
                                            ) : null}
                                        </div>

                                        <div className="col-span-3 text-right">
                                            <div className="text-sm font-bold text-slate-900">
                                                {moneyVN(svc.price)} đ
                                            </div>
                                        </div>

                                        <div className="col-span-3 flex justify-end gap-2">
                                            <button
                                                onClick={() => openEdit(svc)}
                                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                            >
                                                <FiEdit2 />
                                                Sửa
                                            </button>

                                            <button
                                                onClick={() => onDelete(svc)}
                                                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                            >
                                                <FiTrash2 />
                                                Xoá
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="mt-2 text-right text-xs text-slate-500">
                        Tổng: {filtered.length} dịch vụ
                    </div>
                </div>
            </div>

            <Modal
                open={modalOpen}
                title={mode === "create" ? "Thêm dịch vụ" : `Cập nhật dịch vụ #${editing?.id ?? ""}`}
                onClose={closeModal}
            >
                <div className="space-y-4">
                    <div>
                        <div className="text-sm font-semibold text-slate-700">
                            Tên dịch vụ <span className="text-rose-500">*</span>
                        </div>
                        <input
                            value={form.name}
                            onChange={onChange("name")}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                            placeholder="Ví dụ: Khám tổng quát"
                            disabled={submitting}
                        />
                    </div>

                    <div>
                        <div className="text-sm font-semibold text-slate-700">
                            Giá (VND) <span className="text-rose-500">*</span>
                        </div>
                        <div className="relative mt-1">
                            <FiDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                value={form.price}
                                onChange={onChange("price")}
                                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                                placeholder="Ví dụ: 150000"
                                inputMode="numeric"
                                disabled={submitting}
                            />
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                            Hiển thị: <b>{moneyVN(parseNumber(form.price))}</b> đ
                        </div>
                    </div>

                    <div>
                        <div className="text-sm font-semibold text-slate-700">Mô tả</div>
                        <textarea
                            value={form.description}
                            onChange={onChange("description")}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                            placeholder="Tuỳ chọn..."
                            rows={3}
                            disabled={submitting}
                        />
                    </div>


                    <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                            onClick={closeModal}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            disabled={submitting}
                        >
                            <FiX />
                            Huỷ
                        </button>

                        <button
                            onClick={submit}
                            disabled={submitting || !canSubmit}
                            className={cx(
                                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold",
                                submitting || !canSubmit
                                    ? "cursor-not-allowed bg-slate-200 text-slate-500"
                                    : "bg-slate-900 text-white hover:bg-slate-800"
                            )}
                        >
                            <FiCheck />
                            {submitting ? "Đang lưu..." : "Lưu"}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
