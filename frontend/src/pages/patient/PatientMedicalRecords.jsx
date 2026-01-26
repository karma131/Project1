// src/pages/patient/PatientMedicalRecords.jsx
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogTitle, IconButton } from "@mui/material";
import { FiX, FiFileText } from "react-icons/fi";
import { getMyMedicalRecords } from "../../services/patientApi";
import { getInvoice } from "../../services/billingApi";

function formatDateTime(value) {
    if (!value) return "";
    try {
        return new Date(value).toLocaleString("vi-VN");
    } catch {
        return String(value);
    }
}

function normalizeList(res) {
    const root = res?.data ?? res;
    if (Array.isArray(root)) return root;
    if (Array.isArray(root?.items)) return root.items;
    if (Array.isArray(root?.data)) return root.data;
    return [];
}

export default function PatientMedicalRecords() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [items, setItems] = useState([]);

    const [open, setOpen] = useState(false);
    const [selected, setSelected] = useState(null);

    const [invoiceLoading, setInvoiceLoading] = useState(false);
    const [invoice, setInvoice] = useState(null);
    const [invoiceErr, setInvoiceErr] = useState("");

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                setError("");

                const res = await getMyMedicalRecords({ page: 1, limit: 20 });
                if (!mounted) return;

                setItems(normalizeList(res));
            } catch (e) {
                setError(e?.response?.data?.message || e?.message || "Lỗi tải hồ sơ khám");
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    const openDetail = async (record) => {
        setSelected(record);
        setOpen(true);

        try {
            setInvoice(null);
            setInvoiceErr("");
            setInvoiceLoading(true);

            const inv = await getInvoice(record.id);
            setInvoice(inv);
        } catch (e) {
            setInvoiceErr(e?.response?.data?.message || e?.message || "Không tải được chi tiết hóa đơn");
        } finally {
            setInvoiceLoading(false);
        }
    };

    const closeDetail = () => {
        setOpen(false);
        setSelected(null);
        setInvoice(null);
        setInvoiceErr("");
        setInvoiceLoading(false);
    };

    const hasInvoice = useMemo(() => Boolean(invoice && invoice.medicalRecordId), [invoice]);

    return (
        <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-2xl font-semibold text-slate-800">Hồ sơ khám</p>
                <p className="text-sm text-slate-500">Danh sách bệnh án của bạn</p>
            </div>

            {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {error}
                </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                {loading ? (
                    <p className="text-sm text-slate-500">Đang tải...</p>
                ) : items.length === 0 ? (
                    <p className="text-sm text-slate-500">Chưa có bệnh án</p>
                ) : (
                    <div className="space-y-3">
                        {items.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => openDetail(m)}
                                className={[
                                    "w-full text-left rounded-xl border border-slate-200 p-3 transition",
                                    "hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200",
                                ].join(" ")}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="font-semibold text-slate-800 truncate">
                                            Chẩn đoán: {m.diagnosis || "-"}
                                        </p>
                                        <p className="text-sm text-slate-600">
                                            Bác sĩ: {m.doctor?.fullName || "-"}{" "}
                                            {m.doctor?.specialty ? `(${m.doctor.specialty})` : ""}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Ngày tạo: {formatDateTime(m.createdAt)}
                                        </p>
                                    </div>

                                    {/* <span className="shrink-0 inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                                        <FiFileText />
                                        Xem
                                    </span> */}
                                </div>

                                {m.note ? (
                                    <p className="text-sm text-slate-700 mt-2 line-clamp-2 whitespace-pre-wrap">
                                        {m.note}
                                    </p>
                                ) : null}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal detail */}
            <Dialog open={open} onClose={closeDetail} maxWidth="md" fullWidth>
                <DialogTitle sx={{ fontWeight: 700, pr: 6 }}>
                    Chi tiết bệnh án #{selected?.id ?? ""}
                    <IconButton
                        onClick={closeDetail}
                        sx={{ position: "absolute", right: 12, top: 10 }}
                        aria-label="close"
                    >
                        <FiX />
                    </IconButton>
                </DialogTitle>

                <DialogContent dividers>
                    {!selected ? (
                        <div className="text-sm text-slate-500">Không có dữ liệu.</div>
                    ) : (
                        <div className="space-y-4">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <div>
                                        <div className="text-xs font-semibold uppercase text-slate-500">Ngày tạo</div>
                                        <div className="mt-1 text-sm font-semibold text-slate-900">
                                            {formatDateTime(selected.createdAt)}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold uppercase text-slate-500">Bác sĩ</div>
                                        <div className="mt-1 text-sm font-semibold text-slate-900">
                                            {selected.doctor?.fullName || "-"}{" "}
                                            {selected.doctor?.specialty ? `(${selected.doctor.specialty})` : ""}
                                        </div>
                                    </div>

                                    <div className="md:col-span-2">
                                        <div className="text-xs font-semibold uppercase text-slate-500">Chẩn đoán</div>
                                        <div className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">
                                            {selected.diagnosis || "-"}
                                        </div>
                                    </div>

                                    {selected.treatmentPlan ? (
                                        <div className="md:col-span-2">
                                            <div className="text-xs font-semibold uppercase text-slate-500">
                                                Hướng điều trị / Chỉ định
                                            </div>
                                            <div className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">
                                                {selected.treatmentPlan}
                                            </div>
                                        </div>
                                    ) : null}

                                    {selected.symptoms ? (
                                        <div className="md:col-span-2">
                                            <div className="text-xs font-semibold uppercase text-slate-500">
                                                Triệu chứng
                                            </div>
                                            <div className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">
                                                {selected.symptoms}
                                            </div>
                                        </div>
                                    ) : null}

                                    {selected.note ? (
                                        <div className="md:col-span-2">
                                            <div className="text-xs font-semibold uppercase text-slate-500">Ghi chú</div>
                                            <div className="mt-1 text-sm text-slate-900 whitespace-pre-wrap">
                                                {selected.note}
                                            </div>
                                        </div>
                                    ) : null}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                                <div className="text-sm font-extrabold text-slate-900">Dịch vụ & hóa đơn</div>
                                <div className="mt-1 text-sm text-slate-500">
                                    Danh sách dịch vụ trong bệnh án và số tiền cần thanh toán.
                                </div>

                                {invoiceErr ? (
                                    <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                                        {invoiceErr}
                                    </div>
                                ) : invoiceLoading ? (
                                    <div className="mt-3 text-sm text-slate-500">Đang tải hóa đơn...</div>
                                ) : !hasInvoice ? (
                                    <div className="mt-3 text-sm text-slate-500">
                                        Chưa lấy được dữ liệu hóa đơn (hoặc bệnh án chưa có dịch vụ).
                                    </div>
                                ) : (
                                    <>
                                        <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                                            <table className="min-w-full text-sm">
                                                <thead className="bg-slate-50">
                                                    <tr>
                                                        <th className="px-3 py-2 text-left">Dịch vụ</th>
                                                        <th className="px-3 py-2 text-right">SL</th>
                                                        <th className="px-3 py-2 text-right">Giá</th>
                                                        <th className="px-3 py-2 text-right">Tiền</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y">
                                                    {(invoice.services || []).map((s, i) => (
                                                        <tr key={i}>
                                                            <td className="px-3 py-2">{s.name}</td>
                                                            <td className="px-3 py-2 text-right">{s.quantity}</td>
                                                            <td className="px-3 py-2 text-right">
                                                                {Number(s.unitPrice || 0).toLocaleString()} đ
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-semibold">
                                                                {Number(s.lineTotal || 0).toLocaleString()} đ
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {(invoice.services || []).length === 0 ? (
                                                        <tr>
                                                            <td colSpan={4} className="px-3 py-3 text-center text-slate-500">
                                                                Chưa có dịch vụ trong bệnh án
                                                            </td>
                                                        </tr>
                                                    ) : null}
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-3 text-sm">
                                            <div className="rounded-xl border border-slate-200 p-3">
                                                <div className="text-xs text-slate-500">Tổng</div>
                                                <div className="mt-1 font-extrabold text-slate-900">
                                                    {Number(invoice.totalAmount || 0).toLocaleString()} đ
                                                </div>
                                            </div>
                                            <div className="rounded-xl border border-slate-200 p-3">
                                                <div className="text-xs text-slate-500">Đã trả</div>
                                                <div className="mt-1 font-extrabold text-slate-900">
                                                    {Number(invoice.paidAmount || 0).toLocaleString()} đ
                                                </div>
                                            </div>
                                            <div className="rounded-xl border border-slate-200 p-3">
                                                <div className="text-xs text-slate-500">Còn lại</div>
                                                <div className="mt-1 font-extrabold text-slate-900">
                                                    {Number(invoice.remainingAmount || 0).toLocaleString()} đ
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
