// src/pages/admin/AdminPaymentsPage.jsx
import { useEffect, useMemo, useState } from "react";
import {
    FiSearch,
    FiChevronLeft,
    FiChevronRight,
    FiCheck,
    FiX,
} from "react-icons/fi";
import { useSearchParams } from "react-router-dom";
import {
    getPendingPayments,
    getPaymentHistory,
    approvePayment,
    rejectPayment,
} from "../../services/adminApi";
import { confirmAction } from "../../utils/uiFeedback";

function Badge({ status }) {
    const s = String(status || "").toUpperCase();

    if (s === "PENDING") {
        return (
            <span className="inline-flex items-center rounded-full bg-amber-50 text-amber-700 text-xs font-medium px-3 py-1">
                Chờ duyệt
            </span>
        );
    }
    if (s === "SUCCESS") {
        return (
            <span className="inline-flex items-center rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium px-3 py-1">
                Thành công
            </span>
        );
    }
    if (s === "FAILED") {
        return (
            <span className="inline-flex items-center rounded-full bg-rose-50 text-rose-700 text-xs font-medium px-3 py-1">
                Từ chối
            </span>
        );
    }
    if (s === "CANCELLED" || s === "CANCELED") {
        return (
            <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-700 text-xs font-medium px-3 py-1">
                Hủy
            </span>
        );
    }

    return (
        <span className="inline-flex items-center rounded-full bg-slate-100 text-slate-700 text-xs font-medium px-3 py-1">
            {s || "—"}
        </span>
    );
}

function ActionButton({
  variant = "approve",
  children,
  className = "",
  ...props
}) {
  const base =
    "inline-flex h-10 w-10 items-center justify-center rounded-xl " +
    "text-xl transition-colors active:scale-[0.95] " +
    "disabled:opacity-60 disabled:cursor-not-allowed";

  const styles =
    variant === "approve"
      ? "bg-emerald-50 text-emerald-500 hover:bg-emerald-100"
      : "bg-rose-50 text-rose-500 hover:bg-rose-100";

  return (
    <button {...props} className={[base, styles, className].join(" ")}>
      {children}
    </button>
  );
}

export default function AdminPaymentsPage() {
    const [searchParams, setSearchParams] = useSearchParams();

    const activeTab = searchParams.get("tab") === "history" ? "history" : "pending";

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("Tất cả");

    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");

    const handleChangeTab = (tab) => {
        setSearchParams({ tab });
    };

    const load = async () => {
        setLoading(true);
        setErr("");
        try {
            const data =
                activeTab === "pending"
                    ? await getPendingPayments()
                    : await getPaymentHistory();
            setRows(Array.isArray(data) ? data : []);
        } catch (e) {
            const msg =
                e?.response?.data?.message ||
                e?.message ||
                "Không tải được danh sách thanh toán";
            setErr(msg);
            setRows([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, [activeTab]);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchTerm, statusFilter, pageSize]);

    const filtered = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();

        return (rows || [])
            .filter((p) => {
                const name = String(p?.patient?.user?.fullName || "").toLowerCase();
                const pid = String(p?.patientProfileId ?? "");
                const mid = String(p?.medicalRecordId ?? "");
                const amount = String(p?.amount ?? "");
                const st = String(p?.status || "").toUpperCase();

                const matchSearch =
                    !term ||
                    name.includes(term) ||
                    pid.includes(term) ||
                    mid.includes(term) ||
                    amount.includes(term);

                const matchStatus =
                    activeTab !== "history" ||
                    statusFilter === "Tất cả" ||
                    st === String(statusFilter).toUpperCase();

                return matchSearch && matchStatus;
            })
            .sort((a, b) => {
                const da = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
                const db = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
                return db - da;
            });
    }, [rows, searchTerm, statusFilter, activeTab]);

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

    const pageItems = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [filtered, currentPage, pageSize]);

    const onApprove = async (id) => {
        const confirmed = await confirmAction({
            title: "Duyệt thanh toán",
            message: "Xác nhận khoản thanh toán này đã hợp lệ?",
            confirmText: "Duyệt thanh toán",
            tone: "primary",
        });
        if (!confirmed) return;

        try {
            await approvePayment(id);
            await load();
        } catch (e) {
            alert(e?.response?.data?.message || e?.message || "Duyệt thất bại");
        }
    };

    const onReject = async (id) => {
        const confirmed = await confirmAction({
            title: "Từ chối thanh toán",
            message: "Bạn có chắc muốn từ chối khoản thanh toán này?",
            confirmText: "Từ chối",
        });
        if (!confirmed) return;

        try {
            await rejectPayment(id);
            await load();
        } catch (e) {
            alert(e?.response?.data?.message || e?.message || "Từ chối thất bại");
        }
    };

    return (
        <div className="max-w-6xl mx-auto">
            <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-slate-900">
                    Quản lý thanh toán
                </h1>
                <p className="mt-1 text-sm text-slate-500"></p>
            </div>

            {err ? (
                <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {err}
                </div>
            ) : null}

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
                <div className="px-6 pt-4 border-b border-slate-200">
                    <div className="flex items-center justify-between">
                        <div className="flex gap-8 text-sm font-medium">
                            <button
                                onClick={() => handleChangeTab("pending")}
                                className={`pb-3 border-b-2 transition-colors ${
                                    activeTab === "pending"
                                        ? "border-sky-500 text-sky-600"
                                        : "border-transparent text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                Chờ duyệt
                            </button>
                            <button
                                onClick={() => handleChangeTab("history")}
                                className={`pb-3 border-b-2 transition-colors ${
                                    activeTab === "history"
                                        ? "border-sky-500 text-sky-600"
                                        : "border-transparent text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                Lịch sử
                            </button>
                        </div>

                        <button
                            onClick={load}
                            className="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white text-sm font-medium px-4 py-2 hover:bg-slate-800"
                        >
                            Làm mới
                        </button>
                    </div>
                </div>

                <div className="px-6 pt-4">
                    <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
                        <div className="relative flex-1">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500"
                                placeholder="Tìm theo tên bệnh nhân / mã bệnh án / số tiền..."
                            />
                        </div>

                        {activeTab === "history" ? (
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full md:w-52 rounded-xl border border-slate-200 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500"
                            >
                                <option value="Tất cả">Tất cả</option>
                                <option value="SUCCESS">Thành công</option>
                                <option value="FAILED">Từ chối</option>
                                <option value="CANCELLED">Đã hủy</option>
                            </select>
                        ) : null}
                    </div>
                </div>

                <div className="px-6 pb-5">
                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                        <table className="min-w-full text-sm">
                            <thead className="bg-slate-50 text-slate-500">
                                <tr className="[&>th]:py-3 [&>th]:px-4 text-left">
                                    <th className="w-[10%]">Mã</th>
                                    <th className="w-[26%]">Bệnh nhân</th>
                                    <th className="w-[14%]">Bệnh án</th>
                                    <th className="w-[16%] text-right">Số tiền</th>
                                    <th className="w-[14%] text-center">Trạng thái</th>
                                    <th className="w-[20%]">Bill</th>
                                    {activeTab === "pending" ? (
                                        <th className="w-[20%] text-right whitespace-nowrap">Hành động</th>
                                    ) : null}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={activeTab === "pending" ? 7 : 6}
                                            className="py-8 text-center text-slate-400"
                                        >
                                            Đang tải dữ liệu...
                                        </td>
                                    </tr>
                                ) : pageItems.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={activeTab === "pending" ? 7 : 6}
                                            className="py-8 text-center text-slate-400"
                                        >
                                            Không có dữ liệu.
                                        </td>
                                    </tr>
                                ) : (
                                    pageItems.map((p) => (
                                        <tr
                                            key={p.id}
                                            className="hover:bg-slate-50/60 transition-colors"
                                        >
                                            <td className="px-4 py-3 font-medium text-slate-800">
                                                {p.id}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-slate-900">
                                                    {p?.patient?.user?.fullName || "—"}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    Mã bệnh nhân #{p?.patientProfileId ?? "—"}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                #{p?.medicalRecordId ?? "—"}
                                            </td>
                                            <td className="px-4 py-3 text-right font-semibold">
                                                {Number(p.amount || 0).toLocaleString()} đ
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <Badge status={p.status} />
                                            </td>
                                            <td className="px-4 py-3">
                                                {p.providerRef ? (
                                                    <a
                                                        href={p.providerRef}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-sky-600 hover:underline"
                                                    >
                                                        Xem bill
                                                    </a>
                                                ) : (
                                                    <span className="text-slate-400">—</span>
                                                )}
                                                <div className="text-xs text-slate-500 mt-1">
                                                    {p.createdAt
                                                        ? new Date(p.createdAt).toLocaleString()
                                                        : ""}
                                                </div>
                                            </td>

                                            {activeTab === "pending" ? (
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <div className="flex flex-row items-end gap-2">
                                                        <ActionButton
                                                          variant="approve"
                                                          onClick={() => onApprove(p.id)}
                                                        >
                                                          <FiCheck strokeWidth={2.5} />
                                                        </ActionButton>

                                                        <ActionButton
                                                          variant="reject"
                                                          onClick={() => onReject(p.id)}
                                                        >
                                                          <FiX strokeWidth={2.5} />
                                                        </ActionButton>
                                                      </div>

                                                    </div>
                                                </td>
                                            ) : null}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                            <span>Hiển thị:</span>
                            <select
                                value={pageSize}
                                onChange={(e) => setPageSize(Number(e.target.value))}
                                className="rounded-lg border border-slate-200 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                            >
                                {[10, 20, 50].map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-2 md:justify-end">
                            <button
                                onClick={() => setCurrentPage((p2) => Math.max(1, p2 - 1))}
                                disabled={currentPage === 1}
                                className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"
                            >
                                <FiChevronLeft size={16} />
                            </button>

                            <span className="px-3">
                                {currentPage} / {totalPages}
                            </span>

                            <button
                                onClick={() => setCurrentPage((p2) => Math.min(totalPages, p2 + 1))}
                                disabled={currentPage === totalPages}
                                className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40"
                            >
                                <FiChevronRight size={16} />
                            </button>
                        </div>
                    </div>

                    <p className="mt-2 text-xs text-slate-500 text-right">
                        Tổng: {totalItems} thanh toán
                    </p>
                </div>
            </div>
        </div>
    );
}
