// src/pages/admin/AdminInvoicesPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import {
    FiSearch,
    FiFileText,
    FiRefreshCw,
    FiUser,
    FiDollarSign,
    FiCheckCircle,
} from "react-icons/fi";

import { getInvoice, listInvoicesAdmin } from "../../services/billingApi";

function cx(...classes) {
    return classes.filter(Boolean).join(" ");
}

function formatDateTime(dt) {
    if (!dt) return "-";
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleString("vi-VN");
}

function money(v) {
    const n = Number(v ?? 0);
    if (!Number.isFinite(n)) return "0 đ";
    return `${n.toLocaleString("vi-VN")} đ`;
}

function InvoiceStatusBadge({ remainingAmount }) {
    const remain = Number(remainingAmount ?? 0);

    if (remain <= 0) {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <FiCheckCircle />
                Đã thanh toán
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
            <FiDollarSign />
            Còn nợ
        </span>
    );
}

export default function AdminInvoicesPage() {
    const listRequestRef = useRef(0);
    const [items, setItems] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [invoice, setInvoice] = useState(null);

    const [q, setQ] = useState("");
    const [tab, setTab] = useState("all"); // all | unpaid | paid

    const [loadingList, setLoadingList] = useState(true);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [err, setErr] = useState("");

    const fetchList = async (keyword = "", activeTab = tab) => {
        const requestId = ++listRequestRef.current;

        try {
            setLoadingList(true);
            setErr("");

            const res = await listInvoicesAdmin({
                page: 1,
                limit: 200,
                keyword: keyword,
                tab: activeTab,
            });

            const list = Array.isArray(res) ? res : res?.items || res?.data?.items || [];
            if (requestId === listRequestRef.current) {
                setItems(list);
            }
        } catch (e) {
            console.error("listInvoicesAdmin error:", e);
            if (requestId === listRequestRef.current) {
                setItems([]);
                setErr(e?.message || "Không tải được danh sách hóa đơn");
            }
        } finally {
            if (requestId === listRequestRef.current) {
                setLoadingList(false);
            }
        }
    };

    const fetchDetail = async (medicalRecordId) => {
        try {
            if (!medicalRecordId) return;
            setLoadingDetail(true);
            setErr("");

            const res = await getInvoice(medicalRecordId);
            setInvoice(res);
            setSelectedId(Number(medicalRecordId));
        } catch (e) {
            console.error("getInvoice error:", e);
            setInvoice(null);
            setErr(e?.message || "Không tải được chi tiết hóa đơn");
        } finally {
            setLoadingDetail(false);
        }
    };

    useEffect(() => {
        fetchList(q.trim(), tab);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab]);

    const filtered = useMemo(() => {
        const keyword = q.trim().toLowerCase();
        if (!keyword) return items;

        return (items || []).filter((x) => {
            const patientName = String(x?.patientName || x?.patient?.user?.fullName || "").toLowerCase();
            const idStr = String(x?.medicalRecordId ?? x?.id ?? "").toLowerCase();
            return patientName.includes(keyword) || idStr.includes(keyword);
        });
    }, [items, q]);

    const activeInvoiceSummary = useMemo(() => {
        if (!invoice) return null;

        const totalAmount = Number(invoice?.totalAmount ?? 0);
        const paidAmount = Number(invoice?.paidAmount ?? 0);
        const remainingAmount = Number(invoice?.remainingAmount ?? 0);

        return { totalAmount, paidAmount, remainingAmount };
    }, [invoice]);

    return (
        <div className="mx-auto max-w-6xl space-y-4">
            <div className="mb-6 flex items-start justify-between gap-3">
                <div>
                    <div className="text-3xl font-extrabold text-slate-900">Quản lý hóa đơn</div>
                    {/* <div className="mt-1 text-sm text-slate-500">
                        Danh sách hóa đơn theo bệnh án (MedicalRecord). Không phải danh sách Payment.
                    </div> */}
                </div>

                <button
                    onClick={() => fetchList(q.trim(), tab)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    <FiRefreshCw />
                    Làm mới
                </button>
            </div>

            {err ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {err}
                </div>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                            <FiFileText />
                            Danh sách hóa đơn
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                onClick={() => setTab("all")}
                                className={cx(
                                    "rounded-full px-3 py-1 text-xs font-semibold ring-1",
                                    tab === "all"
                                        ? "bg-slate-900 text-white ring-slate-900"
                                        : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"
                                )}
                            >
                                Tất cả
                            </button>
                            <button
                                onClick={() => setTab("unpaid")}
                                className={cx(
                                    "rounded-full px-3 py-1 text-xs font-semibold ring-1",
                                    tab === "unpaid"
                                        ? "bg-amber-600 text-white ring-amber-600"
                                        : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"
                                )}
                            >
                                Còn nợ
                            </button>
                            <button
                                onClick={() => setTab("paid")}
                                className={cx(
                                    "rounded-full px-3 py-1 text-xs font-semibold ring-1",
                                    tab === "paid"
                                        ? "bg-emerald-600 text-white ring-emerald-600"
                                        : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"
                                )}
                            >
                                Đã trả
                            </button>
                        </div>
                    </div>

                    <div className="mt-3 relative">
                        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") fetchList(e.currentTarget.value.trim(), tab);
                            }}
                            placeholder="Tìm theo mã bệnh án / tên bệnh nhân..."
                            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-200"
                        />
                    </div>

                    <div className="relative mt-4 min-h-24">
                        {loadingList && items.length === 0 ? (
                            <div className="text-sm text-slate-500">Đang tải...</div>
                        ) : filtered.length === 0 ? (
                            <div className="text-sm text-slate-500">Không có hóa đơn.</div>
                        ) : (
                            <ul
                                className={cx(
                                    "space-y-2 transition-opacity duration-150",
                                    loadingList && "pointer-events-none opacity-60"
                                )}
                            >
                                {filtered.map((r) => {
                                    const mrId = r?.medicalRecordId ?? r?.id;
                                    const patientName =
                                        r?.patientName ||
                                        r?.patient?.user?.fullName ||
                                        "Bệnh nhân";
                                    const createdAt = r?.createdAt || r?.medicalRecord?.createdAt;

                                    return (
                                        <li
                                            key={mrId}
                                            onClick={() => fetchDetail(mrId)}
                                            className={cx(
                                                "cursor-pointer rounded-xl border p-3 transition",
                                                Number(selectedId) === Number(mrId)
                                                    ? "border-slate-900 bg-slate-50"
                                                    : "border-slate-200 hover:bg-slate-50"
                                            )}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="text-sm font-semibold text-slate-900 truncate">
                                                        Bệnh án #{mrId}
                                                    </div>

                                                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                                                        <span className="inline-flex items-center gap-1">
                                                            <FiUser />
                                                            {patientName}
                                                        </span>
                                                        <span className="text-slate-300">•</span>
                                                        <span>{createdAt ? formatDateTime(createdAt) : "-"}</span>
                                                    </div>

                                                    <div className="mt-1 text-xs text-slate-500">
                                                        Tổng:{" "}
                                                        <span className="font-semibold text-slate-700">
                                                            {money(r?.totalAmount)}
                                                        </span>{" "}
                                                        • Còn lại:{" "}
                                                        <span className="font-semibold text-slate-700">
                                                            {money(r?.remainingAmount)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <InvoiceStatusBadge remainingAmount={r?.remainingAmount} />
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}

                        {loadingList && items.length > 0 ? (
                            <div className="absolute right-2 top-2 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-500 shadow-sm ring-1 ring-slate-200">
                                Đang cập nhật...
                            </div>
                        ) : null}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-bold text-slate-900">Chi tiết hóa đơn</div>

                        {invoice?.medicalRecordId ? (
                            <button
                                onClick={() => fetchDetail(invoice.medicalRecordId)}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                <FiRefreshCw />
                                Làm mới
                            </button>
                        ) : null}
                    </div>

                    {!invoice ? (
                        <div className="mt-3 text-sm text-slate-500">
                            Chọn một bệnh án bên trái để xem hóa đơn.
                        </div>
                    ) : (
                        <>
                            <div className="mt-3 flex items-start justify-between gap-3">
                                <div className="text-sm text-slate-700">
                                    Bệnh án:{" "}
                                    <span className="font-semibold text-slate-900">
                                        #{invoice.medicalRecordId}
                                    </span>
                                    <div className="mt-1 text-xs text-slate-500">
                                        {invoice?.createdAt ? formatDateTime(invoice.createdAt) : ""}
                                    </div>
                                </div>

                                <InvoiceStatusBadge remainingAmount={invoice?.remainingAmount} />
                            </div>

                            {loadingDetail ? (
                                <div className="mt-4 text-sm text-slate-500">Đang tải chi tiết...</div>
                            ) : (
                                <>
                                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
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
                                                        <td className="px-3 py-2">
                                                            <div className="font-semibold text-slate-900">
                                                                {s.name}
                                                            </div>
                                                            {s.note ? (
                                                                <div className="text-xs text-slate-500">
                                                                    {s.note}
                                                                </div>
                                                            ) : null}
                                                        </td>
                                                        <td className="px-3 py-2 text-right">{s.quantity}</td>
                                                        <td className="px-3 py-2 text-right">{money(s.unitPrice)}</td>
                                                        <td className="px-3 py-2 text-right font-semibold">
                                                            {money(s.lineTotal)}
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

                                    <div className="mt-4 space-y-1 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-600">Tổng</span>
                                            <span className="font-semibold text-slate-900">
                                                {money(activeInvoiceSummary?.totalAmount)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-600">Đã trả</span>
                                            <span className="font-semibold text-slate-900">
                                                {money(activeInvoiceSummary?.paidAmount)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-600">Còn lại</span>
                                            <span className="font-semibold text-slate-900">
                                                {money(activeInvoiceSummary?.remainingAmount)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                                        Ghi chú: Trang này quản lý “hóa đơn” theo dịch vụ trong bệnh án. Phần duyệt/chấp nhận
                                        thanh toán nằm ở trang Payment riêng.
                                    </div> */}
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
