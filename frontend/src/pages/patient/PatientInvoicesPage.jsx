// src/pages/patient/PatientInvoicesPage.jsx
import { useEffect, useState } from "react";
import { getMyMedicalRecords, getInvoice, createPayment } from "../../services/billingApi";
import { uploadBillToCloudinary } from "../../services/cloudinary";

export default function PatientInvoicesPage() {
    const [records, setRecords] = useState([]);
    const [invoice, setInvoice] = useState(null);

    const [amount, setAmount] = useState("");
    const [file, setFile] = useState(null);

    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState("");

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                setLoading(true);
                setErr("");

                const res = await getMyMedicalRecords();
                if (!mounted) return;

                setRecords(res.items || []);
            } catch (e) {
                if (!mounted) return;
                setErr(e?.message || "Không tải được danh sách bệnh án");
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    const openInvoice = async (id) => {
        try {
            setErr("");
            const res = await getInvoice(id);
            setInvoice(res);

            const remain = Number(res?.remainingAmount ?? 0);
            setAmount(remain > 0 ? String(remain) : "");
        } catch (e) {
            setErr(e?.message || "Không tải được hóa đơn");
        }
    };

    const pay = async () => {
        try {
            setErr("");

            if (!invoice?.medicalRecordId) {
                setErr("Thiếu medicalRecordId");
                return;
            }
            if (!file) {
                setErr("Vui lòng chọn ảnh/PDF bill");
                return;
            }

            const amt = Number(amount);
            if (!Number.isFinite(amt) || amt <= 0) {
                setErr("Số tiền không hợp lệ");
                return;
            }

            const billUrl = await uploadBillToCloudinary(file);

            await createPayment({
                medicalRecordId: invoice.medicalRecordId,
                amount: amt,
                billUrl,
            });

            alert("Đã gửi thanh toán, chờ admin duyệt");

            const refreshed = await getInvoice(invoice.medicalRecordId);
            setInvoice(refreshed);

            const remain = Number(refreshed?.remainingAmount ?? 0);
            setAmount(remain > 0 ? String(remain) : "");
            setFile(null);
        } catch (e) {
            setErr(e?.message || "Thanh toán thất bại");
        }
    };

    return (
        <div className="space-y-4">
            {/* Title box giống PatientFeedback */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-2xl font-semibold text-slate-800">
                    Hóa đơn
                </p>
                <p className="text-sm text-slate-500">
                    Chọn một bệnh án để xem chi tiết hóa đơn và gửi bill thanh toán.
                </p>
            </div>

            {err ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    {err}
                </div>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Left: list records */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-sm font-bold text-slate-900 mb-3">
                        Danh sách bệnh án
                    </div>

                    {loading ? (
                        <div className="text-sm text-slate-500">Đang tải...</div>
                    ) : records.length === 0 ? (
                        <div className="text-sm text-slate-500">
                            Bạn chưa có bệnh án nào (hoặc API trả về rỗng).
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {records.map((r) => (
                                <li
                                    key={r.id}
                                    onClick={() => openInvoice(r.id)}
                                    className="cursor-pointer rounded-xl border border-slate-200 p-3 hover:bg-slate-50"
                                >
                                    <div className="font-semibold text-slate-900">
                                        Bệnh án #{r.id}
                                    </div>
                                    <div className="text-xs text-slate-500">
                                        {r.createdAt ? new Date(r.createdAt).toLocaleString("vi-VN") : ""}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Right: invoice detail */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="text-sm font-bold text-slate-900 mb-3">
                        Chi tiết hóa đơn
                    </div>

                    {!invoice ? (
                        <div className="text-sm text-slate-500">
                            Chọn một bệnh án bên trái để xem hóa đơn.
                        </div>
                    ) : (
                        <>
                            <div className="text-sm text-slate-700 mb-3">
                                Bệnh án:{" "}
                                <span className="font-semibold">#{invoice.medicalRecordId}</span>
                            </div>

                            <div className="overflow-hidden rounded-xl border border-slate-200">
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
                                                    {Number(s.unitPrice).toLocaleString()} đ
                                                </td>
                                                <td className="px-3 py-2 text-right font-semibold">
                                                    {Number(s.lineTotal).toLocaleString()} đ
                                                </td>
                                            </tr>
                                        ))}

                                        {(invoice.services || []).length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={4}
                                                    className="px-3 py-3 text-center text-slate-500"
                                                >
                                                    Chưa có dịch vụ trong bệnh án
                                                </td>
                                            </tr>
                                        ) : null}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-4 space-y-1 text-sm">
                                <div>
                                    Tổng:{" "}
                                    <span className="font-semibold">
                                        {Number(invoice.totalAmount).toLocaleString()} đ
                                    </span>
                                </div>
                                <div>
                                    Đã trả:{" "}
                                    <span className="font-semibold">
                                        {Number(invoice.paidAmount).toLocaleString()} đ
                                    </span>
                                </div>
                                <div>
                                    Còn lại:{" "}
                                    <span className="font-semibold">
                                        {Number(invoice.remainingAmount).toLocaleString()} đ
                                    </span>
                                </div>
                            </div>

                            {Number(invoice.remainingAmount) > 0 ? (
                                <div className="mt-4 rounded-xl border border-slate-200 p-3">
                                    <div className="text-sm font-semibold text-slate-900 mb-2">
                                        Gửi bill thanh toán
                                    </div>

                                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                        <input
                                            type="number"
                                            placeholder="Số tiền"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                        />

                                        <input
                                            type="file"
                                            accept="image/*,application/pdf"
                                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                        />
                                    </div>

                                    <button
                                        onClick={pay}
                                        className="mt-3 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                                    >
                                        Thanh toán
                                    </button>
                                </div>
                            ) : (
                                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                                    Hóa đơn đã thanh toán đủ.
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
