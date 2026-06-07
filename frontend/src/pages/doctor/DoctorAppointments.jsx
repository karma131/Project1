import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiEye,
  FiFilter,
  FiMoreHorizontal,
  FiPlus,
  FiSearch,
} from "react-icons/fi";
import ConfirmDialog from "../../components/doctor/ConfirmDialog";
import EmptyState from "../../components/doctor/EmptyState";
import {
  createFollowUpAppointment,
  getDoctorAppointments,
  getDoctorPatients,
  updateAppointmentStatus,
} from "../../services/doctorApi";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function normalizeAppointment(appointment) {
  const patientName =
    appointment?.patient?.user?.fullName ||
    appointment?.patient?.fullName ||
    appointment?.patientName ||
    "-";
  const patientPhone =
    appointment?.patient?.user?.phone ||
    appointment?.patient?.phone ||
    appointment?.patientPhone ||
    "Chưa có SĐT";

  return {
    ...appointment,
    patientName,
    patientPhone,
    patientId: appointment?.patientProfileId ?? appointment?.patient?.id ?? null,
  };
}

function normalizePatients(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.items)) return response.items;
  return [];
}

function toDatetimeLocalValue(date) {
  const pad = (value) => String(value).padStart(2, "0");
  const d = date || new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function sameDay(a, b) {
  return a.toDateString() === b.toDateString();
}

function formatDate(date) {
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function toDateInputValue(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromDateInputValue(value) {
  const [year, month, day] = String(value).split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function formatMonth(date) {
  return date.toLocaleDateString("vi-VN", {
    month: "long",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function canConfirm(appointment) {
  return String(appointment?.status || "").toUpperCase() === "PENDING";
}

function canCancel(appointment) {
  const status = String(appointment?.status || "").toUpperCase();
  return ["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED-IN"].includes(status);
}

function statusMeta(status) {
  const value = String(status || "").toUpperCase();

  if (value === "PENDING") {
    return { label: "Sắp tới", cls: "bg-blue-50 text-blue-600" };
  }
  if (value === "CONFIRMED" || value === "CHECKED_IN" || value === "CHECKED-IN") {
    return { label: "Đang khám", cls: "bg-orange-50 text-orange-600" };
  }
  if (value === "COMPLETED") {
    return { label: "Hoàn thành", cls: "bg-emerald-50 text-emerald-600" };
  }
  if (value.includes("CANCELLED") || value === "NO_SHOW") {
    return { label: "Đã hủy", cls: "bg-rose-50 text-rose-600" };
  }

  return { label: status || "-", cls: "bg-slate-50 text-slate-600" };
}

function monthDays(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDate = new Date(year, month + 1, 0).getDate();
  const leading = (firstDay.getDay() + 6) % 7;

  return [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: lastDate }, (_, index) => new Date(year, month, index + 1)),
  ];
}

function Avatar({ name }) {
  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-100 to-blue-50 text-sm font-bold text-blue-600">
      {String(name || "?").slice(0, 1).toUpperCase()}
      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
    </div>
  );
}

export default function DoctorAppointments() {
  const navigate = useNavigate();
  const dateInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [patients, setPatients] = useState([]);
  const [createForm, setCreateForm] = useState({
    patientProfileId: "",
    scheduledAt: toDatetimeLocalValue(new Date()),
    reason: "",
    clinicId: "",
  });

  const fetchData = useCallback(async (search = "") => {
    try {
      setLoading(true);
      const response = await getDoctorAppointments({
        page: 1,
        limit: 200,
        keyword: search,
      });

      const itemsRaw = Array.isArray(response) ? response : response.items || response.data || [];
      setAppointments(itemsRaw.map(normalizeAppointment));
    } catch (error) {
      console.error("getDoctorAppointments error:", error);
      setAppointments([]);
      alert("Không tải được danh sách lịch hẹn");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData("");
  }, [fetchData]);

  const openCreateModal = async () => {
    setCreateOpen(true);
    setCreateForm((form) => ({
      ...form,
      scheduledAt: toDatetimeLocalValue(new Date()),
    }));

    if (patients.length > 0) return;

    try {
      setPatientsLoading(true);
      const response = await getDoctorPatients({ page: 1, limit: 200 });
      const list = normalizePatients(response);
      setPatients(list);
      if (list.length) {
        setCreateForm((form) => ({
          ...form,
          patientProfileId: String(list[0].id),
        }));
      }
    } catch (error) {
      console.error("getDoctorPatients error:", error);
      setPatients([]);
      alert("Không tải được danh sách bệnh nhân");
    } finally {
      setPatientsLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const term = keyword.trim().toLowerCase();

    return appointments
      .filter((appointment) => {
        const status = String(appointment.status || "").toUpperCase();
        if (statusFilter === "pending" && status !== "PENDING") return false;
        if (statusFilter === "upcoming" && !["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED-IN"].includes(status)) return false;
        if (statusFilter === "completed" && status !== "COMPLETED") return false;
        if (statusFilter === "cancelled" && !status.includes("CANCELLED") && status !== "NO_SHOW") return false;
        return true;
      })
      .filter((appointment) => {
        if (!term) return true;
        return (
          String(appointment.patientName || "").toLowerCase().includes(term) ||
          String(appointment.patientPhone || "").toLowerCase().includes(term) ||
          String(appointment.reason || "").toLowerCase().includes(term)
        );
      });
  }, [appointments, keyword, statusFilter]);

  const dayAppointments = useMemo(() => {
    return filtered
      .filter((appointment) => {
        if (!appointment.scheduledAt) return false;
        const scheduled = new Date(appointment.scheduledAt);
        if (Number.isNaN(scheduled.getTime())) return false;
        return sameDay(scheduled, selectedDate);
      })
      .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  }, [filtered, selectedDate]);

  const statusCounts = useMemo(() => {
    const counts = {
      all: appointments.length,
      upcoming: 0,
      pending: 0,
      completed: 0,
      cancelled: 0,
    };

    appointments.forEach((appointment) => {
      const status = String(appointment.status || "").toUpperCase();
      if (["PENDING", "CONFIRMED", "CHECKED_IN", "CHECKED-IN"].includes(status)) counts.upcoming += 1;
      if (status === "PENDING") counts.pending += 1;
      if (status === "COMPLETED") counts.completed += 1;
      if (status.includes("CANCELLED") || status === "NO_SHOW") counts.cancelled += 1;
    });

    return counts;
  }, [appointments]);

  const appointmentDateKeys = useMemo(() => {
    const keys = new Set();

    appointments.forEach((appointment) => {
      if (!appointment.scheduledAt) return;
      const scheduled = new Date(appointment.scheduledAt);
      if (!Number.isNaN(scheduled.getTime())) {
        keys.add(toDateInputValue(scheduled));
      }
    });

    return keys;
  }, [appointments]);

  const days = useMemo(() => monthDays(selectedDate), [selectedDate]);
  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(dayAppointments.length / pageSize));
  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return dayAppointments.slice(start, start + pageSize);
  }, [currentPage, dayAppointments]);

  useEffect(() => {
    setCurrentPage(1);
  }, [keyword, statusFilter, selectedDate]);

  const moveMonth = (delta) => {
    setSelectedDate((date) => new Date(date.getFullYear(), date.getMonth() + delta, 1));
  };

  const doConfirm = async () => {
    if (!selectedAppointment) return;

    try {
      setConfirmOpen(false);
      await updateAppointmentStatus(selectedAppointment.id, { status: "CONFIRMED" });
      await fetchData(keyword.trim());
    } catch (error) {
      console.error("confirm appointment error:", error);
      alert("Xác nhận lịch hẹn thất bại");
    }
  };

  const doCancel = async () => {
    if (!selectedAppointment) return;

    try {
      setCancelOpen(false);
      await updateAppointmentStatus(selectedAppointment.id, {
        status: "CANCELLED_BY_DOCTOR",
      });
      await fetchData(keyword.trim());
    } catch (error) {
      console.error("cancel appointment error:", error);
      alert("Hủy lịch hẹn thất bại");
    }
  };

  const doCreateAppointment = async () => {
    if (!createForm.patientProfileId || !createForm.scheduledAt) {
      alert("Vui lòng chọn bệnh nhân và thời gian hẹn");
      return;
    }

    try {
      setCreating(true);
      const scheduledAt = new Date(createForm.scheduledAt);
      if (Number.isNaN(scheduledAt.getTime())) {
        alert("Thời gian hẹn không hợp lệ");
        return;
      }

      const payload = {
        patientProfileId: Number(createForm.patientProfileId),
        scheduledAt: scheduledAt.toISOString(),
        reason: createForm.reason.trim() || "Tái khám",
      };

      if (createForm.clinicId.trim()) {
        payload.clinicId = Number(createForm.clinicId);
      }

      await createFollowUpAppointment(payload);
      setCreateOpen(false);
      setSelectedDate(scheduledAt);
      await fetchData(keyword.trim());
    } catch (error) {
      console.error("create appointment error:", error);
      alert(error?.response?.data?.message || "Tạo lịch hẹn thất bại");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Lịch hẹn</h1>
        <p className="mt-2 text-sm text-slate-500">Quản lý và theo dõi lịch hẹn của bệnh nhân.</p>
      </div>

      <div className="mb-7 grid gap-4 xl:grid-cols-[minmax(320px,1fr)_220px_270px_180px]">
        <div className="relative">
          <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={22} />
          <input
            type="text"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") fetchData(event.currentTarget.value.trim());
            }}
            className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-14 pr-4 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
            placeholder="Tìm lịch hẹn, bệnh nhân, số điện thoại..."
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (typeof dateInputRef.current?.showPicker === "function") {
                dateInputRef.current.showPicker();
              } else {
                dateInputRef.current?.click();
              }
            }}
            className="flex h-14 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 focus:outline-none focus:ring-4 focus:ring-blue-100"
          >
            <span className="inline-flex items-center gap-3">
              <FiCalendar size={19} />
              {formatDate(selectedDate)}
            </span>
            <FiChevronRight className="rotate-90 text-slate-400" size={17} />
          </button>
          <input
            ref={dateInputRef}
            type="date"
            value={toDateInputValue(selectedDate)}
            onChange={(event) => {
              const date = fromDateInputValue(event.target.value);
              if (date) setSelectedDate(date);
            }}
            className="pointer-events-none absolute bottom-0 right-0 h-px w-px opacity-0"
            tabIndex={-1}
            aria-label="Chọn ngày lịch hẹn"
          />
        </div>

        <div className="relative">
          <FiFilter className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-14 w-full appearance-none rounded-2xl border border-slate-200 bg-white pl-12 pr-10 text-sm font-semibold text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="upcoming">Sắp tới</option>
            <option value="completed">Hoàn thành</option>
            <option value="cancelled">Đã hủy</option>
          </select>
          <FiChevronRight className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 rotate-90 text-slate-400" size={17} />
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-bold text-white shadow-[0_14px_28px_rgba(37,99,235,0.28)] transition hover:bg-blue-700"
        >
          <FiPlus size={18} />
          Tạo lịch hẹn
        </button>
      </div>

      <div className="grid gap-7 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600"
              >
                <FiChevronLeft size={20} />
              </button>
              <p className="text-base font-bold text-slate-800 capitalize">{formatMonth(selectedDate)}</p>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-50 hover:text-blue-600"
              >
                <FiChevronRight size={20} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-500">
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-7 gap-2 text-center text-sm font-semibold text-slate-600">
              {days.map((day, index) => {
                const active = day && sameDay(day, selectedDate);
                const hasAppointments = day && appointmentDateKeys.has(toDateInputValue(day));
                return day ? (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => setSelectedDate(day)}
                    className={cx(
                      "relative flex h-9 items-center justify-center rounded-full pb-1 transition",
                      active
                        ? "bg-blue-600 text-white shadow-[0_10px_18px_rgba(37,99,235,0.26)]"
                        : "hover:bg-blue-50 hover:text-blue-600"
                    )}
                  >
                    {day.getDate()}
                    {hasAppointments && (
                      <span
                        className="absolute bottom-1 h-1.5 w-1.5 rounded-full bg-emerald-500"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ) : (
                  <span key={`empty-${index}`} />
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Bộ lọc</h2>
            <p className="mt-5 text-sm font-semibold text-slate-500">Trạng thái</p>
            <div className="mt-3 space-y-2">
              {[
                { key: "all", label: "Tất cả", count: statusCounts.all, cls: "bg-blue-50 text-blue-600" },
                { key: "pending", label: "Chờ xác nhận", count: statusCounts.pending, cls: "bg-blue-50 text-blue-600" },
                { key: "upcoming", label: "Sắp tới", count: statusCounts.upcoming, cls: "bg-orange-50 text-orange-600" },
                { key: "completed", label: "Hoàn thành", count: statusCounts.completed, cls: "bg-emerald-50 text-emerald-600" },
                { key: "cancelled", label: "Đã hủy", count: statusCounts.cancelled, cls: "bg-rose-50 text-rose-600" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setStatusFilter(item.key)}
                  className={cx(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition",
                    statusFilter === item.key ? item.cls : "text-slate-500 hover:bg-slate-50"
                  )}
                >
                  <span>{item.label}</span>
                  <span>{item.count}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400">Đang tải dữ liệu...</div>
          ) : dayAppointments.length === 0 ? (
            <div className="p-8">
              <EmptyState title="Không có lịch hẹn" desc="Thử chọn ngày khác hoặc thay đổi trạng thái lọc." />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-left text-slate-500">
                    <tr className="[&>th]:px-6 [&>th]:py-4 [&>th]:font-bold">
                      <th className="w-[12%]">Giờ hẹn</th>
                      <th className="w-[30%]">Bệnh nhân</th>
                      <th className="w-[25%]">Lý do khám</th>
                      <th className="w-[17%]">Trạng thái</th>
                      <th className="w-[16%] text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pageRows.map((appointment) => {
                      const meta = statusMeta(appointment.status);
                      return (
                        <tr key={appointment.id} className="transition hover:bg-slate-50/70">
                          <td className="px-6 py-5 text-base font-bold text-slate-700">
                            {formatTime(appointment.scheduledAt)}
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-4">
                              <Avatar name={appointment.patientName} />
                              <div>
                                <p className="font-bold text-slate-800">{appointment.patientName}</p>
                                <p className="mt-1 text-sm text-slate-400">{appointment.patientPhone}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 font-semibold text-slate-600">
                            {appointment.reason || "Chưa có lý do"}
                          </td>
                          <td className="px-6 py-5">
                            <span className={cx("inline-flex rounded-xl px-3 py-2 text-xs font-bold", meta.cls)}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center justify-center gap-3">
                              <button
                                type="button"
                                onClick={() => navigate(`/doctor/appointments/${appointment.id}`)}
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                                title="Xem chi tiết"
                              >
                                <FiEye size={18} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAppointment(appointment);
                                  if (canConfirm(appointment)) setConfirmOpen(true);
                                  else if (canCancel(appointment)) setCancelOpen(true);
                                  else navigate(`/doctor/appointments/${appointment.id}`);
                                }}
                                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                                title="Thao tác"
                              >
                                <FiMoreHorizontal size={19} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-4 border-t border-slate-100 px-6 py-5 md:flex-row md:items-center md:justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Hiển thị {(currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, dayAppointments.length)} trong tổng số {dayAppointments.length} lịch hẹn
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronLeft size={18} />
                  </button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={cx(
                        "flex h-11 w-11 items-center justify-center rounded-xl border text-sm font-bold transition",
                        currentPage === page
                          ? "border-blue-600 bg-blue-600 text-white shadow-[0_10px_20px_rgba(37,99,235,0.24)]"
                          : "border-slate-200 text-slate-500 hover:border-blue-200 hover:text-blue-600"
                      )}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-blue-200 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/30 backdrop-blur-sm" onClick={() => !creating && setCreateOpen(false)} />
          <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_rgba(15,23,42,0.25)]">
            <div className="border-b border-slate-200 bg-slate-50 px-6 py-5">
              <h2 className="text-xl font-bold text-slate-900">Tạo lịch hẹn</h2>
              <p className="mt-1 text-sm text-slate-500">Chọn bệnh nhân và thời gian tái khám.</p>
            </div>

            <div className="grid gap-4 p-6">
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-600">Bệnh nhân</span>
                <select
                  value={createForm.patientProfileId}
                  onChange={(event) =>
                    setCreateForm((form) => ({ ...form, patientProfileId: event.target.value }))
                  }
                  disabled={patientsLoading}
                  className="h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                >
                  {patientsLoading ? (
                    <option>Đang tải bệnh nhân...</option>
                  ) : patients.length === 0 ? (
                    <option value="">Chưa có bệnh nhân</option>
                  ) : (
                    patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.fullName || patient.user?.fullName || `Bệnh nhân #${patient.id}`}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <div className="grid gap-4">
                <label className="grid gap-2">
                  <span className="text-sm font-bold text-slate-600">Thời gian hẹn</span>
                  <input
                    type="datetime-local"
                    value={createForm.scheduledAt}
                    onChange={(event) =>
                      setCreateForm((form) => ({ ...form, scheduledAt: event.target.value }))
                    }
                    className="h-12 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  />
                </label>

                </div>

              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-600">Lý do khám</span>
                <textarea
                  value={createForm.reason}
                  onChange={(event) =>
                    setCreateForm((form) => ({ ...form, reason: event.target.value }))
                  }
                  rows={3}
                  className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  placeholder="Ví dụ: Tái khám, kiểm tra định kỳ..."
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-600">Mã bệnh viện (nếu cần)</span>
                <input
                  type="number"
                  value={createForm.clinicId}
                  onChange={(event) =>
                    setCreateForm((form) => ({ ...form, clinicId: event.target.value }))
                  }
                  className="h-12 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  placeholder="Để trống nếu backend tự xác định"
                />
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                disabled={creating}
                className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={doCreateAppointment}
                disabled={creating || patientsLoading || !createForm.patientProfileId}
                className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-[0_14px_28px_rgba(37,99,235,0.24)] transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? "Đang tạo..." : "Tạo lịch hẹn"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận lịch hẹn"
        description={`Xác nhận lịch hẹn #${selectedAppointment?.id || ""} với bệnh nhân "${selectedAppointment?.patientName || ""}"?`}
        confirmText="Xác nhận"
        confirmColor="success"
        onClose={() => setConfirmOpen(false)}
        onConfirm={doConfirm}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="Hủy lịch hẹn"
        description={`Hủy lịch hẹn #${selectedAppointment?.id || ""} với bệnh nhân "${selectedAppointment?.patientName || ""}"?`}
        confirmText="Hủy lịch"
        confirmColor="danger"
        onClose={() => setCancelOpen(false)}
        onConfirm={doCancel}
      />
    </div>
  );
}
